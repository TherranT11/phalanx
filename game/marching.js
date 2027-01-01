/*
 * Armies on the move, and what happens when enemies meet.
 *
 * Every army holds a zone around it. An enemy who comes inside has to stop, and if they are
 * still that close when the season ends there is a battle, which armies of the same side join
 * if their own zones reach it. Each side counts 1 for every 10,000 men and the value of the
 * cards its general plays. The higher wins, and a tie goes to whoever was attacked.
 * Numbers and cards are in data/battles.js.
 */
(() => {
  const {
    CONTENT, game, project, cities, provinceAt, chance, keyOf, far, note, statsOf, gainLegacy, revoltIn, inRevolt, endRevolt, timeline, atWar, allied, scored,
    onSeasonEnd, standing, armyById, changeArmy, recount, yourArmy, nearestCity, groundOf, leaderOf
  } = window.GAME;
  const RULES = CONTENT.battles;
  const KM = far(project(19, 46), project(19, 47)) / 111.2; // map units in a kilometre
  const ZONE = RULES.zone * KM;
  const many = (n) => n.toLocaleString('en-US');

  // --- Marching --------------------------------------------------------------

  const mayEnter = (nation, land) => land === nation || RULES.openTo.includes(land.id) || atWar(nation, land) || allied(nation, land);

  const STEP = 4; // how finely the ground is felt, in map units
  const ground = new Map(); // the province at a point, or null for sea and desert, as it is asked for
  function landAt(x, y) {
    const key = Math.round(x / 3) * 100000 + Math.round(y / 3);
    if (!ground.has(key)) ground.set(key, provinceAt({ x, y }));
    return ground.get(key)?.nation || null;
  }

  /** How far an army can go from now to the end of the season, in map units. */
  const marchOf = (forced) => RULES.march * KM * (game.turn % 4 === 3 ? RULES.winter : 1) * (forced ? RULES.forced : 1);

  /**
   * As far as an army gets towards a point within `range`: { x, y, whole }. It stops at the
   * sea, at deserts and at the border of a nation it may not enter. `whole` if it gets there.
   */
  function reach(army, to, range) {
    const d = Math.min(far(army, to), range);
    if (!d) return { x: army.x, y: army.y, whole: true };
    const [dx, dy] = [(to.x - army.x) / far(army, to), (to.y - army.y) / far(army, to)];
    const from = landAt(army.x, army.y);
    const allowed = new Map();
    const open = (land) => {
      if (!allowed.has(land)) allowed.set(land, land === from || mayEnter(army.nation, land));
      return allowed.get(land);
    };
    let best = 0;
    for (let s = STEP; ; s += STEP) {
      const at = Math.min(s, d);
      const [x, y] = [army.x + dx * at, army.y + dy * at];
      const land = at === d ? provinceAt({ x, y })?.nation || null : landAt(x, y);
      if (land && !open(land)) break;
      if (land) best = at;
      else if (at - best > RULES.ferry * KM) break;
      if (at === d) break;
    }
    while (best > 0 && !provinceAt({ x: army.x + dx * best, y: army.y + dy * best })) best = Math.max(0, best - 1); // landAt is only roughly right
    return { x: army.x + dx * best, y: army.y + dy * best, whole: best === d && far(army, to) <= range + 0.01 };
  }
  /** The outline of everywhere an army can march to. */
  const ringOf = (army, range) => Array.from({ length: 90 }, (_, i) => {
    const a = i * Math.PI / 45;
    return reach(army, { x: army.x + Math.cos(a) * range, y: army.y + Math.sin(a) * range }, range);
  });
  /** The city to go by when the straight way is barred, by water for instance. Null if none helps. */
  function cityOnTheWay(army, to) {
    const direct = far(army, to);
    const ways = cities.map((c) => ({ c, d: far(army, c) + far(c, to) })).filter(({ c, d }) => d < 2.2 * direct + 150 * KM && far(army, c) > STEP && far(c, to) > 0);
    const found = ways.sort((a, b) => a.d - b.d).slice(0, 50).find(({ c }) => reach({ x: c.x, y: c.y, nation: army.nation }, to, Infinity).whole && reach(army, c, Infinity).whole);
    return found ? found.c : null;
  }
  /** The best an army can do towards somewhere, going round whatever is in the way. */
  function towards(army, goal, range) {
    const to = reach(army, goal, Infinity).whole ? goal : cityOnTheWay(army, goal) || goal;
    let best = { x: army.x, y: army.y };
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) {
      const a = Math.atan2(to.y - army.y, to.x - army.x) + turn;
      const d = turn ? range : Math.min(range, far(army, to));
      const p = reach(army, { x: army.x + Math.cos(a) * d, y: army.y + Math.sin(a) * d }, range);
      if (far(p, to) < far(best, to) - 2) best = p;
      if (!turn && p.whole) break;
    }
    return best;
  }

  const rebelsFacing = (army) => inRevolt().filter((v) => v.nation === army.nation);
  /** Whoever an army would fight: [{ x, y }], armies and rebels. */
  const foesOf = (army) => [...standing().filter((a) => atWar(a.nation, army.nation)), ...rebelsFacing(army).map((v) => v.middle)];

  /** Everybody marches at once, in small steps, and stops where an enemy's zone begins. */
  function marchAll(orders) {
    const moving = new Map(orders.map(({ army, to }) => [army, { from: { x: army.x, y: army.y }, to, at: { x: army.x, y: army.y } }]));
    const now = (a) => moving.get(a)?.at || a;
    const foes = new Map([...moving.keys()].map((a) => [a, foesOf(a)]));
    const halted = new Set();
    const STEPS = 40;
    for (let i = 1; i <= STEPS; i++) {
      for (const [army, m] of moving) {
        if (halted.has(army)) continue;
        const next = { x: m.from.x + (m.to.x - m.from.x) * i / STEPS, y: m.from.y + (m.to.y - m.from.y) * i / STEPS };
        const near = foes.get(army).some((f) => far(next, now(f)) < ZONE && far(next, now(f)) < far(m.at, now(f)));
        m.at = next;
        if (near) halted.add(army);
      }
    }
    for (const [army, { from, at }] of moving) {
      // Nobody is stopped out on the water: they wait on the shore they came from
      let back = 1;
      const spot = () => ({ x: from.x + (at.x - from.x) * back, y: from.y + (at.y - from.y) * back });
      while (back > 0 && !provinceAt(spot())) back = Math.max(0, back - 0.05);
      changeArmy(army, spot());
    }
  }

  // --- Cards -----------------------------------------------------------------

  const CARDS = CONTENT.battles.cards;
  const valueOf = (card) => CARDS[card][1];
  const weight = CARDS.reduce((n, [, , often]) => n + often, 0);
  function draw(rand) {
    let n = rand() * weight;
    return CARDS.findIndex(([, , often]) => (n -= often) < 0);
  }
  const fit = (hand) => hand.sort((a, b) => valueOf(b) - valueOf(a));
  /** The cards a general holds, best first. They begin with as many as their Command. */
  function handOf(p) {
    const held = game.life.hands[keyOf(p)];
    if (held) return held;
    const rand = chance(game.life.luck + 'hand' + keyOf(p));
    return fit(Array.from({ length: statsOf(p).command }, () => draw(rand)));
  }
  /** Draw cards, up to as many as a general's Command. Returns those drawn. */
  function drawCards(p, n) {
    const hand = handOf(p).slice();
    const rand = chance(game.life.luck + 'draw' + keyOf(p) + game.turn + '/' + game.life.left + '/' + hand.length);
    const drawn = Array.from({ length: Math.max(0, Math.min(n, statsOf(p).command - hand.length)) }, () => draw(rand));
    game.life.hands[keyOf(p)] = fit([...hand, ...drawn]);
    return drawn;
  }

  // --- Battles ---------------------------------------------------------------

  const points = (men) => Math.floor(men / RULES.perMan);
  const sum = (cards) => cards.reduce((n, c) => n + valueOf(c), 0);

  /** One side of a battle, led by whichever of its generals has the most Command. */
  function sideOf(armies) {
    const lead = armies.slice().sort((a, b) => command(b) - command(a) || b.men - a.men)[0];
    const leader = leaderOf(lead);
    return { armies, lead, leader, nation: lead.nation, name: lead.name, men: armies.reduce((n, a) => n + a.men, 0), morale: lead.morale, hand: leader ? handOf(leader) : [], command: command(lead) };
  }
  const command = (army) => (leaderOf(army) ? statsOf(leaderOf(army)).command : 0);
  function rebelsOf(v) {
    const rand = chance(game.life.luck + 'rebels' + v.name + game.turn);
    const hand = fit(Array.from({ length: RULES.rebels.cards }, () => draw(rand)));
    return { armies: [], revolt: v, nation: v.nation, name: 'Rebels of ' + v.name, men: revoltIn(v), morale: RULES.rebels.morale, hand, command: RULES.rebels.cards };
  }

  /** What a general who cannot see the enemy's cards plays: enough, they hope, and nothing in a lost cause. */
  function choose(side, foe) {
    const able = side.hand.slice(0, side.morale);
    const mine = points(side.men);
    if (mine + sum(able) < points(foe.men)) return [];
    const need = points(foe.men) + 2 * Math.min(RULES.morale.first, foe.command) + 1;
    const played = [];
    for (const card of able) {
      if (mine + sum(played) >= need) break;
      played.push(card);
    }
    return played;
  }
  function played(side, foe) {
    const plan = side.leader === game.you ? game.life.plan.filter((i) => i < side.hand.length).slice(0, side.morale) : [];
    return plan.length ? plan.map((i) => side.hand[i]) : choose(side, foe);
  }

  const round = (n) => Math.round(n / 100) * 100;
  const boundMorale = (n) => Math.max(0, Math.min(RULES.morale.most, n));

  function suffer(side, cards, share, most, change) {
    const fallen = Math.min(round(side.men * share), most);
    for (const army of side.armies) {
      const left = army.men - round(fallen * army.men / side.men);
      changeArmy(army, { men: left < RULES.gone ? 0 : left, morale: boundMorale(army.morale - (army === side.lead ? cards.length : 0) + change) });
    }
    if (side.leader && cards.length) {
      const hand = side.hand.slice();
      for (const c of cards) hand.splice(hand.indexOf(c), 1);
      game.life.hands[keyOf(side.leader)] = hand;
    }
    return fallen;
  }

  /** A beaten army falls back, away from the enemy, as far as it can. */
  function retreat(army, from) {
    const away = Math.atan2(army.y - from.y, army.x - from.x);
    const d = RULES.retreat * KM;
    const ways = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].map((turn) => reach(army, { x: army.x + Math.cos(away + turn) * d, y: army.y + Math.sin(away + turn) * d }, d));
    const best = ways.reduce((a, b) => (far(b, from) > far(a, from) + 1 ? b : a));
    if (far(best, from) > far(army, from)) changeArmy(army, { x: best.x, y: best.y });
  }

  function fight(attacker, defender, place) {
    const sides = [attacker, defender];
    const cards = [played(attacker, defender), played(defender, attacker)];
    const totals = sides.map((s, i) => points(s.men) + sum(cards[i]));
    const w = totals[0] > totals[1] ? 0 : 1;
    const [winner, loser] = [sides[w], sides[1 - w]];
    const fallen = [];
    fallen[1 - w] = round(loser.men * RULES.lost.lost);
    fallen[w] = Math.min(round(winner.men * RULES.lost.won), fallen[1 - w]);
    const city = nearestCity(place);
    const line = (s, i) => (s.leader ? s.leader.name + ' with ' : s.revolt ? 'the rebels, ' : 'the ' + s.name + ' with ') + many(s.men) + (s.revolt ? ' strong' : '') + ' (' + totals[i] + ')' + (s.revolt ? ',' : '');
    const upper = (text) => text[0].toUpperCase() + text.slice(1);
    const mine = sides.findIndex((s) => s.leader === game.you);
    const report = {
      turn: game.turn, place: city.name, won: mine === w, mine,
      sides: sides.map((s, i) => ({
        name: s.name, nation: s.nation.id, leader: s.leader ? s.leader.name : s.revolt ? 'No general' : 'Nobody', with: s.armies.filter((a) => a !== s.lead).map((a) => a.name), men: s.men, points: points(s.men), cards: cards[i], total: totals[i], fallen: fallen[i]
      }))
    };

    const { won, lost } = RULES.morale;
    if (!winner.revolt) suffer(winner, cards[w], RULES.lost.won, fallen[w], won);
    if (loser.revolt) endRevolt(loser.revolt);
    else {
      suffer(loser, cards[1 - w], RULES.lost.lost, fallen[1 - w], lost);
      for (const army of loser.armies) if (army.men) retreat(army, winner.revolt ? winner.revolt.middle : winner.lead);
    }
    if (!winner.revolt && !loser.revolt) scored(winner.nation, loser.nation);
    const broken = loser.armies.filter((a) => !a.men);
    note('Battle near ' + city.name + ': ' + upper(line(winner, w)) + ' beat ' + line(loser, 1 - w).replace(/,$/, '') + '.' +
      (loser.revolt ? ' The revolt is over.' : '') + broken.map((a) => ' The ' + a.name + ' is no more.').join(''), mine < 0 ? winner.nation.id : undefined);
    if (broken.length) recount();
    const you = sides[mine];
    if (!you) return;
    if (mine === w) game.life.victory = game.turn;
    report.legacy = gainLegacy(RULES.legacy[mine === w ? 'won' : 'lost']).trim();
    report.left = you.lead.men;
    report.morale = you.lead.morale;
    game.life.battle = report;
  }

  /** Enemies who are too close to each other at the end of a season fight, each of them once. Returns who did. */
  function battles(marched) {
    const tired = new Set();
    const armies = standing();
    const pairs = [];
    for (const [i, a] of armies.entries()) {
      for (const b of armies.slice(i + 1)) if (atWar(a.nation, b.nation) && far(a, b) < ZONE) pairs.push({ a, b, d: far(a, b) });
      for (const v of rebelsFacing(a)) if (far(a, v.middle) < ZONE) pairs.push({ a, v, d: far(a, v.middle) });
    }
    for (const { a, b, v } of pairs.sort((p, q) => p.d - q.d)) {
      if (tired.has(a) || tired.has(b || v)) continue;
      const other = b || v.middle;
      const place = { x: (a.x + other.x) / 2, y: (a.y + other.y) / 2 };
      const joining = (side, foe) => armies.filter((c) => c !== side && !tired.has(c) && c.men > 0 && far(c, place) < ZONE && (v ? c.nation === side.nation : atWar(c.nation, foe.nation) && (c.nation === side.nation || allied(c.nation, side.nation))));
      const mine = [a, ...joining(a, b)];
      const theirs = b ? [b, ...joining(b, a)] : [];
      for (const c of [...mine, ...theirs, v]) tired.add(c);
      const [one, two] = [sideOf(mine), v ? rebelsOf(v) : sideOf(theirs)];
      // Whoever marched attacks. If both did, or neither, whoever is on their own land defends
      const defends = (army) => (marched.has(army) ? 0 : 2) + (groundOf(army).nation === army.nation ? 1 : 0);
      const attacks = v ? marched.has(a) : defends(a) < defends(b) || (defends(a) === defends(b) && a.men >= b.men);
      if (attacks) fight(one, two, place);
      else fight(two, one, place);
    }
    return tired;
  }

  // --- Reinforcements --------------------------------------------------------

  /** They head straight for their army. Enemies in the way scatter them. */
  function moveColumns(range) {
    const { life } = game;
    life.columns = life.columns.filter((c) => {
      const army = armyById(c.army);
      if (!army.men) {
        note('The ' + army.name + ' is no more, and its reinforcements go home.', army.nation.id);
        return false;
      }
      const d = far(c, army);
      if (d <= range + ZONE) {
        changeArmy(army, { men: army.men + c.men });
        note(many(c.men) + ' reinforcements reach the ' + army.name + '.', army.nation.id);
        return false;
      }
      c.x += (army.x - c.x) * range / d;
      c.y += (army.y - c.y) * range / d;
      const foe = standing().find((a) => atWar(a.nation, army.nation) && far(a, c) < ZONE);
      if (foe) note('The ' + foe.name + ' scatters the reinforcements on their way to the ' + army.name + '.', foe.nation.id);
      return !foe;
    });
  }
  const columnsTo = (army) => (game.life ? game.life.columns.filter((c) => c.army === army.id) : []);
  /** In how many seasons a column arrives, if nobody moves and it is not winter. */
  const seasonsAway = (c) => Math.max(1, Math.ceil((far(c, armyById(c.army)) - ZONE) / (RULES.march * KM)));

  // --- The end of a season ---------------------------------------------------

  const lately = { sieges: new Map() }; // which armies besiege which provinces, in the season just ending
  const planners = [];
  /** Have a say in what armies do: a function that returns [{ army, to }] or [{ army, siege }]. */
  const onMarching = (plan) => planners.push(plan);

  onSeasonEnd(() => {
    const { life } = game;
    game.turn--; // all this is still the season before
    const range = marchOf(false);
    const mine = yourArmy();
    const plans = planners.flatMap((plan) => plan());
    const orders = plans.filter((o) => o.to);
    lately.sieges = new Map(plans.filter((o) => o.siege).map((o) => [o.army, o.siege]));
    if (mine && life.march) orders.push({ army: mine, to: life.march });
    marchAll(orders);
    game.turn++;
    recount();
    const fought = battles(new Set(orders.map((o) => o.army)));
    // A battle in history is fought only if its armies are there to do so, and did not fight one of their own instead
    for (const e of timeline.filter((o) => o.turn === game.turn && o.armies)) {
      const [a, b] = e.armies.map(armyById);
      if (!a.men || !b.men || fought.has(a) || fought.has(b) || far(a, b) > RULES.historic * KM) life.missed.push(e.text);
    }
    moveColumns(range);
    life.march = null;
    life.plan = [];
    life.raises = 0;
    recount();
  });

  // Every event names armies that exist
  const lost = timeline.flatMap((e) => e.armies || []).filter((id) => !armyById(id));
  if (lost.length) throw new Error('No such army: ' + lost);

  Object.assign(window.GAME, {
    BATTLES: RULES, KM, ZONE, lately, marchOf, reach, ringOf, towards, foesOf, rebelsFacing, CARDS, valueOf, handOf, drawCards, points, sum,
    columnsTo, seasonsAway, onMarching, boundMorale
  });
})();

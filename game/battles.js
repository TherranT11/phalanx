/*
 * Battles. Each side counts 1 for every 10,000 men, and the value of the cards it plays.
 *
 * The attacker's general plays a card or passes, then the defender's, in turn, until both have
 * passed one after the other. Each card costs its nation 1 Morale, and at 0 none can be played.
 * These cards lie face down until then: nobody knows more than how many the other has played.
 * Then every other commander there may play one card of their own, worth no more than their
 * Command, for 1 Morale as well. The higher total wins, and a tie goes to whoever was attacked.
 *
 * Battles between the computer's generals are fought at once. Yours waits in game.life.battle,
 * all plain so that it can be saved, until you have played it. Numbers and cards are in
 * data/battles.js.
 */
(() => {
  const {
    CONTENT, game, provinces, provinceAt, chance, keyOf, personByKey, far, here, note, statsOf, learnCommand, gainLegacy, revoltIn, endRevolt, timeline, atWar, allied, scored, nationNamed, upper,
    onSeasonEnd, onLeaving, standing, armyById, changeArmy, moraleOf, addMorale, recount, nearestCity, groundOf, leaderOf, officersOf, BATTLES: RULES, KM, ZONE, lately, reach, towards, marchOf, rebelsFacing, moveColumns, many, tally, warBetween
  } = window.GAME;

  // --- Cards -----------------------------------------------------------------

  const CARDS = CONTENT.battles.cards;
  const valueOf = (card) => CARDS[card][1];
  const weight = CARDS.reduce((n, [, , often]) => n + often, 0);
  function draw(rand) {
    let n = rand() * weight;
    return CARDS.findIndex(([, , often]) => (n -= often) < 0);
  }
  const typical = CARDS.reduce((n, [, value, often]) => n + value * often, 0) / weight; // what a card face down is likely to be worth
  const inOrder = (hand) => hand.sort((a, b) => valueOf(b) - valueOf(a));
  /** The cards someone holds, best first. They begin with as many as their Command. */
  function handOf(p) {
    const held = game.life.hands[keyOf(p)];
    if (held) return held;
    const rand = chance(game.life.luck + 'hand' + keyOf(p));
    return inOrder(Array.from({ length: statsOf(p).command }, () => draw(rand)));
  }
  /** Draw cards, up to as many as someone's Command. Returns those drawn. */
  function drawCards(p, n) {
    const hand = handOf(p).slice();
    const rand = chance(game.life.luck + 'draw' + keyOf(p) + game.turn + '/' + game.life.left + '/' + hand.length);
    const drawn = Array.from({ length: Math.max(0, Math.min(n, statsOf(p).command - hand.length)) }, () => draw(rand));
    game.life.hands[keyOf(p)] = inOrder([...hand, ...drawn]);
    return drawn;
  }

  // --- Who fights ------------------------------------------------------------

  const points = (men) => Math.floor(men / RULES.perMan);
  const sum = (cards) => cards.reduce((n, c) => n + valueOf(c), 0);
  const command = (army) => (leaderOf(army) ? statsOf(leaderOf(army)).command : 0);
  /** How many more cards a side can play: the Morale of whoever leads it, or the rebels' own. */
  const moraleLeft = (side) => (side.revolt ? side.morale : moraleOf(nationNamed(side.nation)));

  /*
   * One side: { name, nation, leader, lead, armies, revolt, men, morale, officers, cards }.
   * People are keys, and armies { id, men } as they began. `cards` are those played: [card, by whom].
   * Whichever general has the most Command leads; the others, and all officers, play a card at the end.
   */
  function sideOf(armies, place) {
    const lead = armies.slice().sort((a, b) => command(b) - command(a) || b.men - a.men)[0];
    const leader = leaderOf(lead);
    const isThere = (p) => p !== game.you || armies.some((a) => leaderOf(a) === p) || far(here(), place) < RULES.near * KM;
    const officers = armies.flatMap((a) => [...(a === lead ? [] : [leaderOf(a)]), ...officersOf(a)]).filter((p) => p && statsOf(p).command > 0 && isThere(p));
    return {
      name: lead.name, nation: lead.nation.id, leader: leader && keyOf(leader), lead: lead.id, armies: armies.map((a) => ({ id: a.id, men: a.men })), revolt: null,
      men: armies.reduce((n, a) => n + a.men, 0), morale: moraleOf(lead.nation), officers: officers.sort((a, b) => statsOf(b).command - statsOf(a).command).map(keyOf), cards: []
    };
  }
  function rebelsOf(v) {
    const rand = chance(game.life.luck + 'rebels' + v.name + game.turn);
    const hand = inOrder(Array.from({ length: RULES.rebels.cards }, () => draw(rand)));
    return { name: 'Rebels of ' + v.name, nation: v.nation.id, leader: null, lead: null, armies: [], revolt: v.name, men: revoltIn(v), morale: RULES.rebels.morale, officers: [], cards: [], hand };
  }

  const totalOf = (side) => points(side.men) + sum(side.cards.map(([c]) => c));
  /** Which side would win as it stands: 0, who attacks, or 1, who wins ties. */
  const ahead = (b) => (totalOf(b.sides[0]) > totalOf(b.sides[1]) ? 0 : 1);

  function begin(attacker, defender, place) {
    const sides = [attacker, defender];
    const you = keyOf(game.you);
    const mine = sides.findIndex((s) => s.leader === you || s.officers.includes(you));
    return {
      turn: game.turn, march: lately.range, place: nearestCity(place).name, land: (provinceAt(place) || nearestCity(place).province).nation.id, sides, mine, leading: mine >= 0 && sides[mine].leader === you,
      next: 0, passes: 0, queue: null, // whose turn it is, how many have passed in a row, and the officers still to play, once generals are done
      moves: [], over: false
    };
  }

  // --- Playing ---------------------------------------------------------------

  /** Whose turn it is: { side, who, officer }. `who` is null for rebels, and where nobody leads. */
  const turnOf = (b) => (b.queue ? { side: b.queue[0][0], who: b.queue[0][1], officer: true } : { side: b.next, who: b.sides[b.next].leader, officer: false });
  const isYourTurn = (b) => !b.over && turnOf(b).who === keyOf(game.you);
  /** What whoever's turn it is holds. */
  function holding(b) {
    const { side, who } = turnOf(b);
    return who ? handOf(personByKey(who)) : b.sides[side].hand || [];
  }
  /** The cards of it that they could play now. */
  function playable(b) {
    const { side, who, officer } = turnOf(b);
    if (moraleLeft(b.sides[side]) < 1) return [];
    return holding(b).filter((c) => !officer || valueOf(c) <= statsOf(personByKey(who)).command);
  }

  /** Whether a side's cards are still face down. */
  const areHidden = (b) => !b.queue;

  /** How many cards the computer plays in one battle at most, with so much National Morale. */
  const ration = (morale) => Math.min(morale, Math.max(RULES.staff.least, Math.ceil(morale * RULES.staff.spends)));

  /** What the computer plays, without looking at cards face down: the least that puts its side ahead, if anything can. Null to pass. */
  function choose(b) {
    const { side, officer } = turnOf(b);
    const cards = playable(b).slice().sort((x, y) => valueOf(x) - valueOf(y));
    if (!cards.length) return null;
    const own = b.sides[side];
    const foe = b.sides[1 - side];
    const theirs = areHidden(b) ? Math.round(points(foe.men) + foe.cards.length * typical) : totalOf(foe);
    // Other armies of the nation will need its Morale too
    const has = moraleLeft(own) + (own.revolt ? 0 : own.cards.length);
    const able = own.revolt ? has : Math.min(moraleLeft(own), ration(has) - own.cards.length);
    if (able < 1) return null;
    const behind = theirs - totalOf(own) + (side === 0 ? 1 : 0); // what it takes to be ahead
    if (officer) {
      if (behind <= 0) return null;
      // Not if they and the officers after them could never catch up
      const best = b.queue.filter(([s]) => s === side).map(([, p]) => Math.max(0, ...handOf(personByKey(p)).map(valueOf).filter((v) => v <= statsOf(personByKey(p)).command))).sort((x, y) => y - x);
      if (best.slice(0, able).reduce((n, v) => n + v, 0) < behind) return null;
      return cards.find((c) => valueOf(c) >= behind) ?? cards.at(-1);
    }
    if (behind <= 0) return null;
    if (sum(cards.slice(-able)) < behind) return null; // a lost cause
    return cards.find((c) => valueOf(c) >= behind) ?? cards.at(-1);
  }

  /** One move: a card, or null to pass. */
  function move(b, card) {
    if (b.over) return;
    const { side, who, officer } = turnOf(b);
    const own = b.sides[side];
    const played = card !== null && playable(b).includes(card);
    if (played) {
      const hand = holding(b).slice();
      hand.splice(hand.indexOf(card), 1);
      if (who) game.life.hands[who] = hand;
      else own.hand = hand;
      own.cards.push([card, who]);
      if (!own.revolt) addMorale(nationNamed(own.nation), RULES.morale.card);
      own.morale = own.revolt ? own.morale - 1 : moraleLeft(own);
    }
    b.moves.push([side, who, played ? card : null]);
    if (officer) b.queue.shift();
    else {
      b.passes = played ? 0 : b.passes + 1;
      b.next = 1 - side;
      if (b.passes > 1) {
        // One from each side in turn
        const [a, d] = b.sides.map((s) => s.officers);
        b.queue = Array.from({ length: Math.max(a.length, d.length) }, (_, i) => [[0, a[i]], [1, d[i]]]).flat().filter(([, p]) => p);
      }
    }
    while (b.queue?.length && !playable(b).length) b.queue.shift(); // nothing they could do
    if (b.queue && !b.queue.length) settle(b);
  }
  /** Let the computer make one move, whoever's turn it is. */
  const playOne = (b) => move(b, choose(b));
  function playOut(b) {
    while (!b.over) playOne(b);
  }

  // --- What comes of it ------------------------------------------------------

  const round = (n) => Math.round(n / 100) * 100;

  /** Men fall on one side. `lost` counts them for each nation. */
  function suffer(side, share, most, lost) {
    const fallen = Math.min(round(side.men * share), most);
    for (const { id, men } of side.armies) {
      const army = armyById(id);
      let left = army.men - round(fallen * men / side.men);
      if (left < RULES.gone) left = 0;
      lost[army.nation.id] = (lost[army.nation.id] || 0) + army.men - left;
      changeArmy(army, { men: left });
    }
  }
  /** What a battle does to the Morale of every nation on one side. */
  function cheer(side, change) {
    for (const id of new Set(side.armies.map((a) => armyById(a.id).nation.id))) {
      const by = addMorale(nationNamed(id), change);
      if (id === side.nation) side.change = by;
    }
    side.morale = moraleLeft(side);
  }
  /**
   * A beaten army falls back towards a provincial capital of its own: that of the province it is
   * in, or else the nearest, but never one where the enemy is. If there is none, away from the enemy.
   */
  function retreat(army, from, range) {
    const here = groundOf(army);
    const safe = provinces.filter((v) => v.nation === army.nation && !revoltIn(v) && far(v.capital, from) > ZONE * 1.2)
      .sort((a, b) => (b === here) - (a === here) || far(a.capital, army) - far(b.capital, army));
    for (const v of safe.slice(0, 3)) {
      const to = towards(army, v.capital, range);
      if (far(to, from) > ZONE) return changeArmy(army, { x: to.x, y: to.y });
    }
    const away = Math.atan2(army.y - from.y, army.x - from.x);
    const ways = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].map((turn) => reach(army, { x: army.x + Math.cos(away + turn) * range, y: army.y + Math.sin(away + turn) * range }, range));
    const best = ways.reduce((a, b) => (far(b, from) > far(a, from) + 1 ? b : a));
    return far(best, from) > far(army, from) ? changeArmy(army, { x: best.x, y: best.y }) : null;
  }

  /** Everybody who commanded on the winning side rolls a die: [{ who, roll, gained }]. */
  function learn(b, side) {
    const rand = chance(game.life.luck + 'learn' + b.place + b.turn + side.name);
    return [side.leader, ...side.officers].filter(Boolean).map((who) => {
      const roll = 1 + Math.floor(rand() * RULES.learn.sides);
      return { who, roll, gained: roll >= (who === side.leader ? RULES.learn.commander : RULES.learn.officer) && learnCommand(personByKey(who)) };
    });
  }

  function settle(b) {
    const w = ahead(b);
    const [winner, loser] = [b.sides[w], b.sides[1 - w]];
    const provinceOf = (name) => provinces.find((v) => v.name === name);
    loser.fallen = round(loser.men * RULES.lost.lost);
    winner.fallen = Math.min(round(winner.men * RULES.lost.won), loser.fallen);
    b.over = true;
    b.winner = w;
    const { won, lost } = RULES.morale;
    const where = (s) => (s.revolt ? provinceOf(s.revolt).middle : armyById(s.lead));
    const from = { x: where(winner).x, y: where(winner).y };
    const gone = {};
    if (!winner.revolt) {
      suffer(winner, RULES.lost.won, winner.fallen, gone);
      cheer(winner, won);
    }
    if (loser.revolt) endRevolt(provinceOf(loser.revolt));
    else {
      suffer(loser, RULES.lost.lost, loser.fallen, gone);
      cheer(loser, lost);
      for (const { id } of loser.armies) if (armyById(id).men) retreat(armyById(id), from, RULES.retreat * (b.march || marchOf(false)));
    }
    if (!winner.revolt && !loser.revolt) {
      const sides = [winner, loser].map((s) => nationNamed(s.nation));
      scored(...sides);
      if (warBetween(...sides)) tally(warBetween(...sides), gone);
    }
    const broken = loser.armies.map(({ id }) => armyById(id)).filter((a) => !a.men);
    if (winner.leader) game.life.victories[winner.leader] = (game.life.victories[winner.leader] || 0) + 1;
    b.rolls = learn(b, winner);
    const line = (s) => (s.leader ? personByKey(s.leader).name + ' with ' : s.revolt ? 'the rebels, ' : 'the ' + s.name + ' with ') + many(s.men) + (s.revolt ? ' strong' : '') + ' (' + totalOf(s) + ')' + (s.revolt ? ',' : '');
    const gained = b.rolls.filter((r) => r.gained).map((r) => personByKey(r.who).name);
    note('Battle of ' + b.place + ': ' + upper(line(winner)) + ' beat ' + line(loser).replace(/,$/, '') + '.' + (loser.revolt ? ' The revolt is over.' : '') +
      broken.map((a) => ' The ' + a.name + ' is no more.').join('') + (gained.length ? ' +1 Command for ' + gained.join(' and ') + '.' : ''), b.mine < 0 ? winner.nation : undefined);
    if (broken.length) recount();
    if (!b.leading) return;
    if (b.mine === w) game.life.victory = game.turn;
    b.legacy = gainLegacy(RULES.legacy[b.mine === w ? 'won' : 'lost']).trim();
  }

  // --- The end of a season ---------------------------------------------------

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
      const [one, two] = [sideOf(mine, place), v ? rebelsOf(v) : sideOf(theirs, place)];
      // Whoever marched attacks. If both did, or neither, whoever is on their own land defends
      const defends = (army) => (marched.has(army) ? 0 : 2) + (groundOf(army).nation === army.nation ? 1 : 0);
      const attacks = v ? marched.has(a) : defends(a) < defends(b) || (defends(a) === defends(b) && a.men >= b.men);
      const battle = attacks ? begin(one, two, place) : begin(two, one, place);
      if (battle.mine < 0) {
        playOut(battle);
        if (battle.land === game.nation.id) game.life.reports.push(battle);
      } else game.life.battle = battle; // you have only one army, so there is only one
    }
    return tired;
  }

  onLeaving(() => {
    if (game.life.battle && !game.life.battle.over) playOut(game.life.battle); // your staff fought it for you
    game.life.battle = null;
    game.life.reports = [];
  });
  onSeasonEnd(() => {
    const fought = battles(lately.marched);
    // A battle in history is fought only if its armies are there to do so, and did not fight one of their own instead
    for (const e of timeline.filter((o) => o.turn === game.turn && o.armies)) {
      const [a, b] = e.armies.map(armyById);
      if (!a.men || !b.men || fought.has(a) || fought.has(b) || far(a, b) > RULES.historic * KM) game.life.missed.push(e.text);
    }
    moveColumns(lately.range);
    recount();
  });

  // Every event names armies that exist
  const lost = timeline.flatMap((e) => e.armies || []).filter((id) => !armyById(id));
  if (lost.length) throw new Error('No such army: ' + lost);

  Object.assign(window.GAME, { CARDS, valueOf, handOf, drawCards, points, sum, ration, totalOf, areHidden, turnOf, isYourTurn, playable, holding, move, playOne, playOut });
})();

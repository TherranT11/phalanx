/*
 * What generals can do, whether you or the computer: march, drill, raise troops, send out
 * patrols and ask for more men. You act as a general for as long as you lead an army.
 * Numbers are in data/battles.js.
 */
(() => {
  const {
    game, keyOf, cities, far, chance, pay, provinces, crownOf, diedOn, statsOf, addCareer, setCareerNow, inRevolt, revoltIn, standing, changeArmy, yourArmy,
    nearestCity, groundOf, leaderOf, BATTLES, KM, atWar, marchOf, reach, towards, CARDS, valueOf, handOf, drawCards, points, sum, onMarching, boundMorale,
    ZONE, siegeFor, siegeOf, siegeLength, seatOf, orderOf, goalOf, mayBesiege
  } = window.GAME;
  const many = (n) => n.toLocaleString('en-US');
  const list = (items) => (items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0]);

  // --- March -----------------------------------------------------------------

  const near = (p) => {
    const city = nearestCity(p);
    return (far(city, p) < 3 ? 'to ' : 'towards ') + city.name;
  };
  function whyNoMarch(forced) {
    if (game.life.march) return 'Your army has its orders for this season.';
    if (game.life.siege) return 'Your army is besieging this season.';
    return forced && yourArmy().morale < BATTLES.forcedMorale ? 'Your army has no Morale left for it.' : '';
  }
  /** Every city your army could be in by the end of the season, nearest first. */
  function citiesInMarch(forced) {
    const army = yourArmy();
    const range = marchOf(forced);
    return cities.filter((c) => far(c, army) <= range && far(c, army) > 1 && reach(army, c, range).whole).sort((a, b) => far(a, army) - far(b, army));
  }
  function march(to, forced) {
    const army = yourArmy();
    if (whyNoMarch(forced) || !reach(army, to, marchOf(forced)).whole) return '';
    game.life.march = { x: to.x, y: to.y, forced };
    if (forced) changeArmy(army, { morale: army.morale - BATTLES.forcedMorale });
    return 'You order ' + (forced ? 'a forced march ' : 'your army ') + near(to) + '. It sets out when the season ends.';
  }
  /** Take back the order to march, and the action. */
  function cancelMarch() {
    const { life } = game;
    if (!life.march) return;
    if (life.march.forced) changeArmy(yourArmy(), { morale: yourArmy().morale + BATTLES.forcedMorale });
    life.march = null;
    life.left++;
    const i = life.log.findLastIndex((e) => e.turn === game.turn && / sets out when the season ends\.$/.test(e.text));
    if (i >= 0) life.log.splice(i, 1);
  }

  // --- Besiege ---------------------------------------------------------------

  function whyNoSiege() {
    if (game.life.siege) return 'Your army is besieging this season.';
    if (!siegeFor(yourArmy())) return 'March to the capital of an enemy’s province first.';
    return game.life.march ? 'Your army is about to march.' : '';
  }
  function besiege() {
    if (whyNoSiege()) return '';
    const v = siegeFor(yourArmy());
    game.life.siege = true;
    return 'Your army digs in around ' + v.capital.name + '. This is season ' + ((siegeOf(v)?.by === game.nation.id ? siegeOf(v).done : 0) + 1) + ' of ' + siegeLength(v) + '.';
  }

  // --- Your army -------------------------------------------------------------

  const cardName = (c) => CARDS[c][0] + ' (' + valueOf(c) + ')';
  const whyNoMorale = () => (yourArmy().morale >= BATTLES.morale.most ? 'Morale is as high as it goes.' : '');
  const whyNoCards = () => (handOf(game.you).length >= game.life.command ? 'You hold as many cards as your Command allows.' : '');
  function train(what) {
    const army = yourArmy();
    if (what === 'morale') {
      if (whyNoMorale()) return '';
      const morale = boundMorale(army.morale + BATTLES.drill.morale);
      const gained = morale - army.morale;
      changeArmy(army, { morale });
      return 'Your army drills until it believes in itself. +' + gained + ' Morale.';
    }
    if (whyNoCards()) return '';
    game.life.plan = []; // it goes by places in your hand, which change
    return 'Your officers work out new ways to win. You draw ' + list(drawCards(game.you, BATTLES.drill.cards).map(cardName)) + '.';
  }

  const raiseCost = () => BATTLES.raise.costs[Math.min(game.life.raises, BATTLES.raise.costs.length - 1)];
  const whyNoRaise = () => (groundOf(yourArmy()).nation === game.nation ? '' : 'Your army must be in your own nation.');
  function raise() {
    const cost = raiseCost();
    if (whyNoRaise() || !pay(cost)) return '';
    game.life.raises++;
    changeArmy(yourArmy(), { men: yourArmy().men + BATTLES.raise.men });
    return many(BATTLES.raise.men) + ' recruits join your army for ' + cost + ' Wealth.';
  }

  // --- Cavalry patrols -------------------------------------------------------

  const inSight = (p) => far(p, yourArmy()) <= BATTLES.patrol * KM;
  /** Whoever patrols would find: armies of other nations, and provinces in revolt. */
  const withinSight = () => ({ armies: standing().filter((a) => a.nation !== game.nation && inSight(a)), revolts: inRevolt().filter((v) => inSight(v.middle)) });
  function patrol() {
    const { armies, revolts } = withinSight();
    if (!armies.length && !revolts.length) return '';
    for (const a of armies) game.life.seen[a.id] = game.turn;
    for (const v of revolts) game.life.seen[v.name] = game.turn;
    const cards = (n) => n + (n === 1 ? ' card' : ' cards');
    return 'Your patrols return. ' + [
      ...armies.map((a) => a.name + ' (' + a.nation.short + '): Morale ' + a.morale + ', ' + cards(leaderOf(a) ? handOf(leaderOf(a)).length : 0)),
      ...revolts.map((v) => 'Rebels of ' + v.name + ': Morale ' + BATTLES.rebels.morale + ', ' + cards(BATTLES.rebels.cards))
    ].join('; ') + '.';
  }
  const isSeen = (key) => game.life?.seen[key] === game.turn;

  // --- Reinforcements --------------------------------------------------------

  /** Your ruler, if they are in the game and alive. */
  const monarch = () => {
    const p = crownOf(game.nation);
    return p && diedOn(p) === null ? p : null;
  };
  const theirInfluence = () => (monarch() ? statsOf(monarch()).influence : BATTLES.request.nobody);
  /** How often, in 100, a request is granted. */
  function requestChance() {
    if (monarch() === game.you) return 100;
    let good = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + game.life.influence >= b + theirInfluence()) good++;
    return Math.round(good / 0.36);
  }
  const canRequest = (army) => Boolean(yourArmy()) && Boolean(seatOf(game.nation)) && army.nation === game.nation && army.men > 0;
  function request(army) {
    if (!canRequest(army)) return '';
    const { men } = BATTLES.request;
    const capital = seatOf(game.nation);
    const send = () => {
      game.life.columns.push({ army: army.id, men, x: capital.x, y: capital.y });
      return many(men) + ' men form up in ' + capital.name + ' and will march to the ' + army.name + '.';
    };
    if (monarch() === game.you) return 'You give the order. ' + send();
    const rand = chance(game.life.luck + 'request' + game.turn + '/' + game.life.left);
    const [mine, theirs] = [1, 2].map(() => 1 + Math.floor(rand() * 6));
    const [a, b] = [mine + game.life.influence, theirs + theirInfluence()];
    const who = monarch() ? monarch().name : 'the government';
    const rolls = 'You ask ' + who + ' for reinforcements: you ' + mine + ' + ' + game.life.influence + ' = ' + a + ', they ' + theirs + ' + ' + theirInfluence() + ' = ' + b + '. ';
    return rolls + (a >= b ? 'Granted! ' + send() : 'Refused.');
  }

  // --- Generals played by the computer ---------------------------------------

  const spend = (p, n) => {
    if (statsOf(p).wealth < n) return false;
    game.life.spent[keyOf(p)] = (game.life.spent[keyOf(p)] || 0) + n;
    return true;
  };
  /** What an army could bring to a battle, by its own count. */
  const might = (army) => points(army.men) + (leaderOf(army) ? sum(handOf(leaderOf(army)).slice(0, army.morale)) : 0);
  /** What others would guess: everybody can count men, and knows a general by name. */
  const repute = (army) => points(army.men) + 2 * Math.min(BATTLES.morale.first, leaderOf(army) ? statsOf(leaderOf(army)).command : 0);

  function campaigns() {
    const { staff, rebels, morale, drill, raise: raising } = BATTLES;
    const mine = yourArmy();
    const armies = standing().filter((a) => a !== mine && leaderOf(a));
    const range = marchOf(false);
    const answers = staff.answers * KM;
    const orders = [];
    const sent = new Set();
    const go = (army, to) => {
      const p = towards(army, to, range);
      if (far(p, army) < 4) return false;
      orders.push({ army, to: p });
      sent.add(army);
      return true;
    };
    // Revolts first: each is answered by the nearest army that can beat it
    const revolts = inRevolt().map((v) => ({ v, needs: points(revoltIn(v)) + 2 * rebels.cards }));
    for (const { v, needs } of revolts.sort((a, b) => b.needs - a.needs)) {
      const able = armies.filter((a) => a.nation === v.nation && !sent.has(a) && !orderOf(a) && far(a, v.middle) < answers && might(a) >= needs).sort((a, b) => far(a, v.middle) - far(b, v.middle));
      able.slice(0, 3).some((a) => go(a, v.middle));
    }
    // An army with orders does as it is told
    const told = new Map(armies.map((a) => [a, orderOf(a)]).filter(([, o]) => o));
    for (const army of armies) {
      const foes = standing().filter((a) => atWar(a.nation, army.nation)).map((a) => ({ a, d: far(a, army) })).filter(({ d }) => d < answers).sort((p, q) => p.d - q.d);
      let left = 3;
      const order = told.get(army);
      const safe = !foes.some(({ a, d }) => d < 2 * ZONE && repute(a) > might(army));
      const siege = siegeFor(army);
      const besiege = (v) => {
        orders.push({ army, siege: v });
        sent.add(army);
      };
      if (order) {
        const wanted = order.kind === 'conquer' && provinces.find((v) => v.name === order.target);
        if (wanted && mayBesiege(army, wanted)) besiege(wanted);
        else if (far(army, goalOf(order)) > 4) go(army, goalOf(order));
      } else if (siege && safe) besiege(siege);
      else if (!sent.has(army)) {
        const prey = foes.find(({ a }) => might(army) >= repute(a));
        const prize = safe && provinces.filter((v) => atWar(v.nation, army.nation) && far(v.capital, army) < answers).sort((a, b) => far(a.capital, army) - far(b.capital, army))[0];
        // Nobody to fight and nothing to take: home, if it is away
        if (!(prey && go(army, prey.a)) && !(prize && go(army, prize.capital)) && !prey && !prize && far(army, army.start) > 4) go(army, army.start);
      }
      if (sent.has(army)) left--;
      const leader = leaderOf(army);
      const drillTo = foes.length ? staff.drillAtWar : staff.drillTo;
      for (; left > 0; left--) {
        if (army.men < army.first.men * 0.9 && groundOf(army).nation === army.nation && spend(leader, 1)) changeArmy(army, { men: Math.min(army.first.men, army.men + raising.men) });
        else if (army.morale < drillTo) changeArmy(army, { morale: Math.min(morale.most, army.morale + drill.morale) });
        else if (handOf(leader).length < statsOf(leader).command) drawCards(leader, drill.cards);
        else break;
      }
    }
    return orders;
  }
  // Yours comes first, so that a city is yours if others besiege it beside you
  onMarching(() => {
    const siege = game.life.siege && yourArmy() && siegeFor(yourArmy());
    game.life.siege = false;
    return siege ? [{ army: yourArmy(), siege }] : [];
  });
  onMarching(campaigns);

  // --- You -------------------------------------------------------------------

  setCareerNow(() => (yourArmy() ? 'general' : game.you.standing.id));
  addCareer('general', { doing: { march, besiege, train, raise, patrol, request } });
  addCareer('commanders', { season() { game.life.wealth += BATTLES.pay; } });

  Object.assign(window.GAME, {
    whyNoMarch, whyNoSiege, citiesInMarch, cancelMarch, whyNoMorale, whyNoCards, raiseCost, whyNoRaise, withinSight, isSeen, monarch, theirInfluence, requestChance, canRequest
  });
})();

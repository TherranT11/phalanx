/*
 * Orders from whoever rules to their armies. A courier rides with each, and may be caught on
 * the way. Generals played by the computer do as they are told; you, if you are a general,
 * may please yourself, but your ruler keeps count. Numbers are in data/battles.js.
 */
(() => {
  const {
    game, goodwill, areNeighbours, isYours, unrestIn, armyOf, lately, dateOf, provinces, cityNamed, provinceAt, chance, lucky, far, here, note, gainLegacy, headOf, influenceOf, rulerOf, revoltIn, inRevolt, onSeasonEnd, standing, armyById,
    yourArmy, recount, nearestCity, atWar, BATTLES, KM, ZONE, points, tell, siegeLength, siegeOf, seatOf, ruledNations, twoDice, mayTake, addReserve, changeArmy, many, asManpower
  } = window.GAME;
  const { orders: RULES } = BATTLES;
  const provinceNamed = (name) => provinces.find((v) => v.name === name) || null;

  /*
   * Every kind of order: what it says, where it leads, and how it stands: 'done', 'void' when
   * it makes no sense any more, or nothing while it is still to do.
   */
  const KINDS = {
    destroy: {
      name: 'Destroy an army', find: armyById, says: (a) => 'Destroy the ' + a.name, goal: (a) => a,
      stands: (o, a, army) => (!a.men || a.men <= o.size / 2 ? 'done' : atWar(a.nation, army.nation) ? '' : 'void')
    },
    conquer: {
      name: 'Conquer a province', find: provinceNamed, says: (v) => 'Conquer ' + v.name, goal: (v) => v.capital,
      stands: (o, v, army) => (v.nation === army.nation ? 'done' : atWar(v.nation, army.nation) && mayTake(army.nation, v) ? '' : 'void')
    },
    defend: {
      name: 'Defend a province', find: provinceNamed, says: (v) => 'Defend ' + v.name, goal: (v) => v.capital,
      stands: (o, v, army) => (v.nation !== army.nation ? 'void' : game.turn - o.arrived >= RULES.patience && far(army, v.capital) < ZONE ? 'done' : '')
    },
    suppress: {
      name: 'Put down a revolt', find: provinceNamed, says: (v) => 'Put down the revolt in ' + v.name, goal: (v) => v.middle,
      stands: (o, v) => (revoltIn(v) ? '' : 'done')
    },
    march: {
      name: 'March to a city', find: cityNamed, says: (c) => 'March to ' + c.name, goal: (c) => c,
      stands: (o, c, army) => (far(army, c) < ZONE / 2 ? 'done' : '')
    },
    join: {
      name: 'Join another army', find: armyById, says: (a) => 'Join the ' + a.name, goal: (a) => a,
      stands: (o, a, army) => (!a.men ? 'void' : far(army, a) < ZONE ? 'done' : '')
    },
    disband: { name: 'Disband Army', find: () => null, says: () => 'Disband', goal: () => null, stands: () => 'done' },
    calm: {
      name: 'Keep order in a province', find: provinceNamed, says: (v) => 'Keep order in ' + v.name, goal: (v) => v.capital,
      stands: (o, v, army) => (v.nation !== army.nation || revoltIn(v) ? 'void' : unrestIn(v) <= RULES.quiet.calm ? 'done' : '')
    },
    free: { name: 'Act as you think best', find: () => null, says: () => 'Act as you think best', goal: () => null, stands: () => 'done' }
  };
  const targetOf = (o) => KINDS[o.kind].find(o.target);
  const wordsOf = (o) => KINDS[o.kind].says(targetOf(o));
  const goalOf = (o) => KINDS[o.kind].goal(targetOf(o));

  /** The order an army is carrying out, or null. */
  const orderOf = (army) => (game.life?.orders || []).find((o) => o.army === army.id && o.arrived !== null) || null;
  /** When an order has to be carried out by, in words. */
  const deadlineOf = (o) => dateOf(o.due) + (o.due <= game.turn ? ' (overdue)' : '');
  const couriers = () => (game.life?.orders || []).filter((o) => o.arrived === null);
  /** In how many seasons a courier arrives, if the army stays where it is. */
  const ridesFor = (from, army) => Math.min(RULES.longest, Math.max(1, Math.ceil((far(from, army) - ZONE) / (RULES.courier * KM))));
  const drop = (o) => { game.life.orders = game.life.orders.filter((p) => p !== o); };

  /** An army breaks up, and its men are Manpower again. Its general is free for another. */
  function disband(army) {
    addReserve(army.nation, army.men);
    note('The ' + army.name + ' is disbanded. Its ' + many(army.men) + ' men go home: +' + asManpower(army.men) + ' Manpower.', army.nation.id);
    changeArmy(army, { men: 0 });
    recount();
  }

  function arrive(o) {
    const army = armyById(o.army);
    const before = orderOf(army);
    if (before) drop(before);
    o.arrived = game.turn;
    if (o.kind === 'destroy') o.size = targetOf(o).men;
    o.due = game.turn + RULES.patience + (o.kind === 'conquer' ? siegeLength(targetOf(o)) : 0);
    if (o.kind === 'disband') {
      drop(o);
      disband(army);
      return;
    }
    if (o.yours) note('Your order reaches the ' + army.name + ': ' + wordsOf(o) + '.');
    if (o.kind === 'free') drop(o);
    if (o.yours) return;
    if (army !== yourArmy()) {
      if (army === armyOf(game.you) && o.kind !== 'free') note('Orders from ' + o.from + ' for the ' + army.name + ', in which you serve: ' + wordsOf(o) + '.');
      return;
    }
    const words = 'To the general of the ' + army.name + ': ' + wordsOf(o) + '. You have until ' + dateOf(o.due).replace(',', '') + '.';
    note('Orders from ' + o.from + '. ' + words);
    tell('Orders from ' + o.from, words + ' Obey, and you gain Influence and Legacy. Do not, and you may lose your command.');
  }

  /** Send an order with a courier from a place. */
  function send(army, kind, target, from, more) {
    const o = { army: army.id, nation: army.nation.id, kind, target, x: from.x, y: from.y, sent: game.turn, arrived: null, ...more };
    game.life.orders.push(o);
    if (far(from, army) < ZONE) arrive(o);
    return o;
  }

  // --- Yours to give ---------------------------------------------------------

  /** Armies you may order about: those of every nation you rule, except one you lead. */
  const yourArmies = () => {
    const mine = ruledNations(game.you);
    return standing().filter((a) => mine.includes(a.nation) && a !== yourArmy());
  };
  const ordersLeft = () => RULES.perSeason - game.life.given;
  /** What each kind of order could be about, for an army: [[value, name]], nearest first. */
  function choicesFor(army, kind) {
    const near = (list, at, value, name) => list.sort((a, b) => far(at(a), army) - far(at(b), army)).map((t) => [value(t), name(t)]);
    const capital = (v) => v.capital;
    const own = (list) => list.filter((v) => v.nation === army.nation);
    switch (kind) {
      case 'destroy': return near(standing().filter((a) => atWar(a.nation, army.nation)), (a) => a, (a) => a.id, (a) => a.name + ' (' + a.nation.short + ')');
      case 'conquer': return near(provinces.filter((v) => atWar(v.nation, army.nation) && mayTake(army.nation, v)), capital, (v) => v.name, (v) => v.name + ' (' + v.nation.short + ')');
      case 'defend': return near(own(provinces.slice()), capital, (v) => v.name, (v) => v.name);
      case 'calm': return near(own(provinces.filter((v) => unrestIn(v) > RULES.quiet.calm && !revoltIn(v))), capital, (v) => v.name, (v) => v.name + ': Unrest ' + unrestIn(v));
      case 'suppress': return near(own(inRevolt()), (v) => v.middle, (v) => v.name, (v) => v.name);
      case 'march': return near(provinces.filter((v) => v.nation === army.nation || atWar(v.nation, army.nation)).map(capital), (c) => c, (c) => c.id, (c) => c.name);
      case 'join': return near(standing().filter((a) => a !== army && a.nation === army.nation), (a) => a, (a) => a.id, (a) => a.name);
      default: return [['', 'No target']];
    }
  }
  /** Give an order. It costs one of the season's orders, and no action. Returns whether it was given. */
  function giveOrder(army, kind, target) {
    if (ordersLeft() < 1 || game.life.dead || !yourArmies().includes(army) || !choicesFor(army, kind).some(([value]) => value === target)) return false;
    for (const o of couriers()) if (o.army === army.id && o.sent === game.turn) drop(o); // the last word of the season stands
    game.life.given++;
    game.unsaved = true;
    const o = send(army, kind, target, here(), { yours: true, from: game.you.name });
    if (o.arrived === null) note('A courier leaves ' + here().name + ' for the ' + army.name + ': ' + wordsOf(o) + '.');
    return true;
  }

  // --- On the road -----------------------------------------------------------

  /** Whether a courier passes through danger between two points: a revolt, or an enemy's land. */
  function dangerOn(a, b, nation) {
    for (let i = 1; i <= 6; i++) {
      const v = provinceAt({ x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 });
      if (v && (revoltIn(v) || atWar(v.nation, nation))) return v;
    }
    return null;
  }
  function ride(o) {
    const army = armyById(o.army);
    if (!army.men) return drop(o);
    const d = far(o, army);
    const range = RULES.courier * KM;
    const there = d <= range + ZONE || game.turn - o.sent >= RULES.longest;
    const k = there ? 1 : range / d;
    const next = { x: o.x + (army.x - o.x) * k, y: o.y + (army.y - o.y) * k };
    const v = dangerOn(o, next, army.nation);
    const roll = 1 + Math.floor(chance(game.life.luck + 'courier' + o.army + o.sent + '/' + game.turn)() * 6);
    if (v && roll <= RULES.caughtOn) {
      drop(o);
      const enemy = atWar(v.nation, army.nation) ? v.nation : null;
      if (o.yours || army === yourArmy()) note('A courier to the ' + army.name + ' is caught in ' + v.name + (enemy ? ', and ' + enemy.short + ' reads the order: ' : '. It said: ') + wordsOf(o) + '.');
      // An enemy who knows what you want to conquer sends somebody to defend it
      const wanted = o.kind === 'conquer' && targetOf(o);
      if (enemy && wanted && wanted.nation === enemy) {
        const guard = standing().filter((a) => a.nation === enemy && a !== yourArmy()).sort((a, b) => far(a, wanted.capital) - far(b, wanted.capital))[0];
        if (guard) send(guard, 'defend', wanted.name, guard, { from: rulerOf(enemy) });
      }
      return null;
    }
    Object.assign(o, next);
    if (there) arrive(o);
    return null;
  }

  // --- Your own ruler --------------------------------------------------------

  /** Whoever you answer to: { name, influence }, or null if that is you. */
  function master() {
    const head = headOf(game.nation);
    return head === game.you ? null : { name: head ? head.name : rulerOf(game.nation), influence: influenceOf(game.nation) };
  }

  /** Now and then your ruler has something for your army to do. */
  function commandYou() {
    const army = yourArmy();
    const ruler = army && master();
    const seat = army && seatOf(army.nation);
    if (!ruler || !seat || game.life.orders.some((o) => o.army === army.id) || !lucky('ruler' + game.turn, RULES.often)) return;
    const within = (p) => far(p, army) < RULES.reach * KM;
    const nearest = (list, at) => list.filter((t) => within(at(t))).sort((a, b) => far(at(a), army) - far(at(b), army))[0];
    const capital = (v) => v.capital;
    const revolt = nearest(inRevolt().filter((v) => v.nation === army.nation), (v) => v.middle);
    const pressed = nearest(provinces.filter((v) => v.nation === army.nation && siegeOf(v)), capital);
    const foe = nearest(standing().filter((a) => atWar(a.nation, army.nation) && points(a.men) <= points(army.men) + 2), (a) => a);
    const prize = nearest(provinces.filter((v) => atWar(v.nation, army.nation) && mayTake(army.nation, v)), capital);
    const command = (kind, target) => send(army, kind, target, seat, { from: ruler.name });
    if (revolt) command('suppress', revolt.name);
    else if (pressed) command('defend', pressed.name);
    else if (foe && (!prize || lucky('foe' + game.turn, 40))) command('destroy', foe.id);
    else if (prize) command('conquer', prize.name);
    else if (peaceWork(army)) command(...peaceWork(army));
  }

  // --- Armies with no enemy near ---------------------------------------------

  /** Whether an army has a war or a revolt to see to. */
  const isNeeded = (army) => standing().some((a) => atWar(a.nation, army.nation) && far(a, army) < BATTLES.staff.answers * KM) ||
    inRevolt().some((v) => v.nation === army.nation && far(v.middle, army) < BATTLES.staff.answers * KM);
  /** What it could do instead: calm the most restless province, or watch the border with the least friendly neighbour. Returns [kind, target], or null. */
  function peaceWork(army) {
    const { unrest, reach } = RULES.quiet;
    const taken = new Set(game.life.orders.filter((o) => o.nation === army.nation.id && o.army !== army.id).map((o) => o.target));
    const own = provinces.filter((v) => v.nation === army.nation && !revoltIn(v) && !taken.has(v.name) && far(v.capital, army) < reach * KM);
    const nearer = (a, b) => far(a.capital, army) - far(b.capital, army);
    const restless = own.filter((v) => unrestIn(v) >= unrest).sort((a, b) => unrestIn(b) - unrestIn(a) || nearer(a, b))[0];
    if (restless) return ['calm', restless.name];
    const coldest = new Map(own.map((v) => [v, Math.min(...provinces.filter((o) => o.nation !== v.nation && areNeighbours(o, v)).map((o) => goodwill(o.nation, v.nation)))]).filter(([, g]) => g < 0));
    const border = [...coldest.keys()].sort((a, b) => coldest.get(a) - coldest.get(b) || nearer(a, b))[0];
    return border ? ['defend', border.name] : null;
  }
  /** The computer's rulers find something to do for armies that have nothing, and call them off when they are needed. */
  function keepBusy() {
    for (const army of standing()) {
      if (army === yourArmy() || isYours(army.nation)) continue;
      const own = game.life.orders.filter((o) => o.army === army.id);
      const quiet = !isNeeded(army);
      if (!quiet) own.filter((o) => o.quiet).forEach(drop);
      const seat = seatOf(army.nation);
      if (!quiet || own.length || !seat || !lucky('quiet' + army.id + game.turn, RULES.quiet.often)) continue;
      const work = peaceWork(army);
      if (work) send(army, ...work, seat, { from: rulerOf(army.nation), quiet: true });
    }
  }
  /** Whoever serves in an army goes where it goes, unless they were elsewhere. */
  function follow() {
    const { with: was } = lately;
    if (!was || !was.army.men || armyOf(game.you) !== was.army) return;
    const city = nearestCity(was.army);
    if (city === was.city) return;
    game.life.at = city.id;
    note('The ' + was.army.name + ' marches to ' + city.name + ', and you with it.');
  }

  /** Your time is up. You argue your case against your ruler, and a recent victory helps. */
  function answerFor(o) {
    const ruler = master();
    if (!ruler) return;
    const { life } = game;
    const [mine, theirs] = twoDice('answer' + game.turn);
    const fame = life.victory !== null && game.turn - life.victory <= RULES.fameLasts ? RULES.fame : 0;
    const [a, b] = [mine + life.influence + fame, theirs + ruler.influence];
    const name = yourArmy().name;
    const rolls = 'You did not carry out your orders (' + wordsOf(o) + '). You answer for it: you ' + mine + ' + ' + life.influence + (fame ? ' + ' + fame + ' for your victory' : '') + ' = ' + a + ', ' + ruler.name + ' ' + theirs + ' + ' + ruler.influence + ' = ' + b + '. ';
    if (a >= b) {
      note(rolls + 'You keep your command.');
      tell('You are forgiven', rolls + 'You keep your command.');
      return;
    }
    life.barred = game.turn + RULES.barred;
    life.army = '';
    life.at = nearestCity(yourArmy()).id;
    recount();
    const words = rolls + 'You are dismissed from the ' + name + '.' + gainLegacy(RULES.disgrace);
    note(words);
    tell('You are dismissed', words);
  }

  onSeasonEnd(() => {
    const { life } = game;
    for (const o of couriers()) ride(o);
    for (const o of life.orders.filter((p) => p.arrived !== null)) {
      const army = armyById(o.army);
      const stands = army.men ? KINDS[o.kind].stands(o, targetOf(o), army) : 'void';
      const you = army === yourArmy() && !o.yours;
      if (stands) {
        drop(o);
        if (stands === 'void') {
          if (o.yours || you) note('The order to the ' + army.name + ' no longer makes sense: ' + wordsOf(o) + '.');
        } else if (o.yours) note('The ' + army.name + ' has carried out your order: ' + wordsOf(o) + '.' + gainLegacy(RULES.obeyed));
        else if (you) {
          life.influence = Math.max(life.influence, Math.min(10, life.influence + 1));
          note('You have carried out your orders: ' + wordsOf(o) + '. +1 Influence.' + gainLegacy(RULES.reward));
        }
      } else if (o.yours && game.turn === o.due) {
        note('The ' + army.name + ' has not carried out your order in time: ' + wordsOf(o) + '. It is still trying.');
      } else if (you && game.turn >= o.due) {
        drop(o);
        answerFor(o);
      }
    }
    life.given = 0;
    commandYou();
    keepBusy();
    follow();
  });

  Object.assign(window.GAME, { ORDER_KINDS: KINDS, orderOf, deadlineOf, couriers, wordsOf, goalOf, ridesFor, yourArmies, ordersLeft, choicesFor, giveOrder, master });
})();

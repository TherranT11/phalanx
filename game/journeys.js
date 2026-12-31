/*
 * Characters on the move: travelling, entering cities and joining armies.
 */
(() => {
  const {
    PEOPLE, game, picked, changed, isOwn, armyById, dateOf, provinceAt, ground, remember
  } = window.PHALANX;

  /** Beside an army, and so able to join it. Further off, a character must travel. */
  const isBeside = (c, a) => Math.hypot(c.x - a.x, c.y - a.y) <= PEOPLE.JOIN_RANGE;

  /** 'the Army of Thrace', for use in a sentence. */
  const the = (a) => 'the ' + a.name;

  function whereIs(c) {
    if (c.army) return 'With ' + the(c.army);
    if (c.city) return c.city.name;
    const v = provinceAt(c);
    return v ? 'On the road in ' + v.name : 'On the road, beyond the frontier';
  }

  /** Travel, in words, if a character is on a journey. It takes up an action slot. */
  function journeyOf(c) {
    const turns = c.stops.length;
    if (!turns) return null;
    return (c.joining ? 'Travel to join ' + the(c.joining)
      : 'Travel to ' + (c.bound ? c.bound.name : 'the marked place')) + ', arriving ' + dateOf(game.turn + turns);
  }

  /** Children do nothing for themselves: no travel, no joining armies, no orders. */
  const canAct = (c) => PEOPLE.ageOf(c, game.turn).years >= PEOPLE.ADULT;
  const tooYoung = (c) => c.name + ' is too young to act before the age of ' + PEOPLE.ADULT + ', in ' +
    dateOf((PEOPLE.ADULT - c.years) * 4) + '.';

  const freeSlots = (c) => PEOPLE.ACTION_SLOTS - c.orders.length - (c.stops.length ? 1 : 0);

  /** A way there for one traveller: by land, or straight across the sea if need be. */
  const voyage = (from, to) => ground.findRoute(from, to) || [{ x: to.x, y: to.y }];

  /** `end` is what waits there, if anything: { city } to enter or { army } to join. */
  function setJourney(c, route, { city = null, army = null } = {}) {
    c.route = route;
    c.bound = city;
    c.joining = army;
    c.stops = ground.plan(c, route, PEOPLE.TRAVEL_SPEED, Boolean(city));
  }

  /** Set out for a { city } or an { army }. */
  const travelTo = (c, end) => setJourney(c, voyage(c, end.city || end.army), end);

  /** Armies of a character's own side close enough to join at once. */
  const armiesToJoin = (c) => game.armies.filter((a) =>
    canAct(c) && a.power === c.power && a !== c.army && isBeside(c, a));

  /** A character with an army is off the map, commands it, and goes where it goes. */
  function join(c, a) {
    if (c.enlisted === a.id) c.served = true;
    if (c.army !== a) remember(c, 'Joined ' + the(a) + '.');
    setJourney(c, []);
    Object.assign(c, { army: a, city: null, trail: null, x: a.x, y: a.y });
  }

  /** Why someone newly enlisted cannot go there, or null: he must report to his own army first. */
  function dutyProblem(c, army) {
    const own = c.enlisted && !c.served && armyById(c.enlisted);
    return own && army !== own ? c.name + ' must first report to the ' + own.name + '.' : null;
  }

  /** Ask before a man leaves the army he serves in. If so, `then` waits for the answer. */
  function wouldDesert(c, then) {
    if (!c.enlisted || !c.served || c.army?.id !== c.enlisted) return false;
    game.desertion = { who: c, then };
    changed();
    return true;
  }

  function joinArmy(c, a) {
    if (dutyProblem(c, a)) {
      changed({ problem: dutyProblem(c, a) });
      return;
    }
    if (wouldDesert(c, () => joinArmy(c, a))) return;
    join(c, a);
    changed();
  }

  function leaveArmy(c) {
    if (wouldDesert(c, () => leaveArmy(c))) return;
    if (c.army) remember(c, 'Left ' + the(c.army) + '.');
    c.army = null;
    changed();
  }

  const COMMANDERS = ['emperor', 'proconsul', 'magister', 'legate', 'ruler', 'captain', 'rebel'];

  /** Whether someone's title puts him in command of an army he is with, and gives him battle cards. */
  const commands = (c) => COMMANDERS.includes(c.office) && !(c.power.civil && c.office === 'emperor');

  /** Everyone with an army, the one in command first: by title, then by Command. */
  const charactersWith = (a) => game.characters.filter((c) => c.army === a)
    .sort((c, d) => PEOPLE.rankOf(c) - PEOPLE.rankOf(d) || d.command - c.command);
  /** The character commanding an army, or null if it has none. */
  const characterWith = (a) => charactersWith(a).find(commands) || null;

  /** Armies obey only someone who `leads` (see OFFICES in rules/characters.js) and is with them. */
  const hasCommand = (a) => Boolean(a.rising) || game.characters.some((c) =>
    c.army === a && PEOPLE.leads(c));

  /** Send the selected character to a point, or to a { city } or { army }. */
  function orderTravel(p, { city = null, army = null } = {}) {
    const c = picked.character;
    if (game.battle) return;
    if (!isOwn(c) || (city && city === c.city) || (army && army === c.army)) return;
    if (!canAct(c)) {
      changed({ problem: tooYoung(c) });
      return;
    }
    if (dutyProblem(c, army)) {
      changed({ problem: dutyProblem(c, army) });
      return;
    }
    game.marching = null;
    if (army && isBeside(c, army)) {
      joinArmy(c, army);
      return;
    }
    if (!c.stops.length && !freeSlots(c)) {
      changed({ problem: 'Both action slots are taken this turn.' });
      return;
    }
    const goal = city || army || p;
    let problem = city || army ? null : ground.problemAt(p);
    if (problem) problem = problem.replace('Armies', 'Travellers');
    else {
      if (wouldDesert(c, () => orderTravel(p, { city, army }))) return;
      if (c.army) remember(c, 'Left ' + the(c.army) + '.');
      c.army = null;
      setJourney(c, voyage(c, goal), { city, army });
    }
    changed({ problem });
  }

  function cancelTravel(c) {
    setJourney(c, []);
    changed();
  }

  /** One season's travel. Call once armies have moved, so characters can follow them. */
  function moveCharacters() {
    for (const c of game.characters) {
      c.trail = null;
      if (c.army) {
        Object.assign(c, { x: c.army.x, y: c.army.y });
        continue;
      }
      if (c.joining) setJourney(c, voyage(c, c.joining), { army: c.joining });
      if (c.stops.length) {
        const { bound, joining } = c;
        const { at, rest, covered } = c.stops[0];
        Object.assign(c, { trail: covered, x: at.x, y: at.y, city: rest.length ? null : bound });
        setJourney(c, rest, rest.length ? { city: bound, army: joining } : {});
        if (joining && isBeside(c, joining)) join(c, joining);
        else c.joining = joining;
        if (!rest.length && !joining) remember(c, 'Travelled to ' + (bound ? bound.name : provinceAt(c)?.name || 'lands beyond the frontier') + '.');
      }
    }
  }

  Object.assign(window.PHALANX, {
    commands, isBeside, whereIs, journeyOf, canAct, tooYoung, hasCommand, freeSlots, voyage, travelTo, setJourney, join, armiesToJoin, joinArmy, leaveArmy, charactersWith, characterWith,
    orderTravel, cancelTravel, moveCharacters
  });
})();

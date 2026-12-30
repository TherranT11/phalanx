/*
 * Characters on the move: travelling, entering cities and joining armies.
 */
(() => {
  const {
    PEOPLE, game, picked, changed, dateOf, provinceAt, ground
  } = window.PHALANX;

  const isOwn = (c) => c.power === game.player;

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

  /** What fills each action slot. Travel is the only action so far. */
  function actionsOf(c) {
    const turns = c.stops.length;
    const travel = turns
      ? [(c.joining ? 'Travel to join ' + the(c.joining)
        : 'Travel to ' + (c.bound ? c.bound.name : 'the marked place')) +
        ', arriving ' + dateOf(game.turn + turns)]
      : [];
    return Array.from({ length: PEOPLE.ACTION_SLOTS }, (_, i) => travel[i] || null);
  }

  /** `end` is what waits there, if anything: { city } to enter or { army } to join. */
  function setJourney(c, route, { city = null, army = null } = {}) {
    c.route = route;
    c.bound = city;
    c.joining = army;
    c.stops = ground.plan(c, route, PEOPLE.TRAVEL_SPEED, Boolean(city));
  }

  /** Armies of a character's own side close enough to join at once. */
  const armiesToJoin = (c) => game.armies.filter((a) =>
    a.power === c.power && a !== c.army && isBeside(c, a));

  /** A character with an army is off the map, commands it, and goes where it goes. */
  function join(c, a) {
    setJourney(c, []);
    Object.assign(c, { army: a, city: null, trail: null, x: a.x, y: a.y });
  }

  function joinArmy(c, a) {
    join(c, a);
    changed();
  }

  function leaveArmy(c) {
    c.army = null;
    changed();
  }

  /** Everyone with an army, the one in command first: by title, then by Command. */
  const charactersWith = (a) => game.characters.filter((c) => c.army === a)
    .sort((c, d) => PEOPLE.rankOf(c) - PEOPLE.rankOf(d) || d.command - c.command);
  /** The character commanding an army, or null if it has none. */
  const characterWith = (a) => charactersWith(a)[0] || null;

  /** Send the selected character to a point, or to a { city } or { army }. */
  function orderTravel(p, { city = null, army = null } = {}) {
    const c = picked.character;
    if (game.battle) return;
    if (!isOwn(c) || (city && city === c.city) || (army && army === c.army)) return;
    game.marching = null;
    if (army && isBeside(c, army)) {
      joinArmy(c, army);
      return;
    }
    const goal = city || army || p;
    let problem = city || army ? null : ground.problemAt(p);
    if (problem) problem = problem.replace('Armies', 'Travellers');
    else {
      const route = ground.findRoute(c, goal);
      if (route) {
        c.army = null;
        setJourney(c, route, { city, army });
      } else problem = 'No way there by land. That would take ships.';
    }
    changed({ problem });
  }

  function cancelTravel() {
    setJourney(picked.character, []);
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
      if (c.joining) setJourney(c, ground.findRoute(c, c.joining) || [], { army: c.joining });
      if (c.stops.length) {
        const { bound, joining } = c;
        const { at, rest, covered } = c.stops[0];
        Object.assign(c, { trail: covered, x: at.x, y: at.y, city: rest.length ? null : bound });
        setJourney(c, rest, rest.length ? { city: bound, army: joining } : {});
        if (joining && isBeside(c, joining)) join(c, joining);
        else c.joining = joining;
      }
    }
  }

  Object.assign(window.PHALANX, {
    isOwn, whereIs, actionsOf, setJourney, armiesToJoin, joinArmy, leaveArmy, charactersWith, characterWith,
    orderTravel, cancelTravel, moveCharacters
  });
})();

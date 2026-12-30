/*
 * Orders and turns: marching, travelling, requisitioning and ending a season.
 * Nothing here touches the page; it changes the game, then calls changed().
 */
(() => {
  const {
    SUPPLY, PEOPLE, CAMPAIGN, reducedMotion, game, picked, changed, provinces, farms, provinceAt,
    ground
  } = window.PHALANX;

  const isSummer = () => game.turn % 4 === 1;
  const canRequisition = (a, f) =>
    isSummer() && a.power === game.player && !f.stripped && SUPPLY.room(a) > 0;

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

  const dateOf = (t) => SEASONS[t % 4] + ', ' + (CAMPAIGN.year + Math.floor(t / 4)) + ' AD';

  function setRoute(a, route) {
    a.route = route;
    a.stops = ground.plan(a, route, SUPPLY.isSlow(a) ? SUPPLY.RULES.hungrySpeed : 1);
  }

  function requisition(a, f) {
    const { rolled, taken } = SUPPLY.requisition(a, f);
    setRoute(a, a.route); // a fed army marches faster
    changed({ notice: [a.name + ' requisitioned ' + taken + ' grain in ' + f.province.name + '.' +
      (taken < rolled ? ' It could not carry the other ' + (rolled - taken) + '.' : '')] });
  }

  function orderMarch(p) {
    if (!picked.army || picked.army.power !== game.player) return;
    game.marching = null;
    let problem = ground.problemAt(p);
    if (!problem) {
      const route = ground.findRoute(picked.army, p);
      if (route) setRoute(picked.army, route);
      else problem = 'No way there by land. That would take ships.';
    }
    changed({ problem });
  }

  function cancelMarch() {
    setRoute(picked.army, []);
    changed();
  }

  // --- Characters -----------------------------------------------------------

  const isOwn = (c) => c.power === game.player;

  function whereIs(c) {
    if (c.city) return c.city.name;
    const v = provinceAt(c);
    return v ? 'On the road in ' + v.name : 'On the road, beyond the frontier';
  }

  /** What fills each action slot. Travel is the only action so far. */
  function actionsOf(c) {
    const turns = c.stops.length;
    const travel = turns
      ? ['Travel to ' + (c.bound ? c.bound.name : 'the marked place') + ', arriving ' + dateOf(game.turn + turns)]
      : [];
    return Array.from({ length: PEOPLE.ACTION_SLOTS }, (_, i) => travel[i] || null);
  }

  function setJourney(c, route, bound) {
    c.route = route;
    c.bound = bound; // the city it ends in, if any
    c.stops = ground.plan(c, route, PEOPLE.TRAVEL_SPEED, Boolean(bound));
  }

  function orderTravel(p, city) {
    if (!isOwn(picked.character) || (city && city === picked.character.city)) return;
    game.marching = null;
    let problem = city ? null : ground.problemAt(p);
    if (problem) problem = problem.replace('Armies', 'Travellers');
    else {
      const route = ground.findRoute(picked.character, city || p);
      if (route) setJourney(picked.character, route, city);
      else problem = 'No way there by land. That would take ships.';
    }
    changed({ problem });
  }

  function cancelTravel() {
    setJourney(picked.character, [], null);
    changed();
  }

  /** One season's travel for everyone on the road. */
  function moveCharacters() {
    for (const c of game.characters) {
      c.trail = null;
      if (!c.stops.length) continue;
      const { at, rest, covered } = c.stops[0];
      c.trail = covered;
      c.x = at.x;
      c.y = at.y;
      c.city = rest.length ? null : c.bound;
      setJourney(c, rest, rest.length ? c.bound : null);
    }
  }

  // --- Advancing the turn ----------------------------------------------------

  /** The road from a farm to its provincial capital, worked out once. */
  function roadToStore(f) {
    if (!f.road) f.road = [f, ...(ground.findRoute(f, f.province.capital) || [f.province.capital])];
    return f.road;
  }

  const withRoad = ({ farm: f, army: a, grain }) => ({
    grain,
    hidden: !f.province.power.playable,
    road: a ? [f, ...(ground.findRoute(f, a) || [a])] : roadToStore(f)
  });

  function reportTurn(loads, losses) {
    const lines = [];
    const own = loads.filter((l) => l.farm.province.power === game.player);
    if (loads.length) {
      const total = (list) => list.reduce((sum, l) => sum + l.grain, 0);
      lines.push('The harvest brought in ' + total(own) + ' grain: ' + total(own.filter((l) => l.army)) +
        ' to your armies and ' + total(own.filter((l) => l.province)) + ' to your provincial capitals.');
    }
    const yours = game.armies.filter((a) => a.power === game.player);
    for (const a of yours) {
      const loss = losses.find((l) => l.army === a);
      if (loss) lines.push(a.name + ' is starving. ' + loss.lost.toLocaleString('en-US') + ' men lost.');
      else if (a.hungry) lines.push(a.name + ' ran out of food last season.');
    }
    const short = yours.filter((a) => !a.hungry && a.food < SUPPLY.need(a));
    if (short.length) lines.push('Not enough food for this season: ' + short.map((a) => a.name).join(', ') + '.');
    if (isSummer()) lines.push('The wheat is tall. Armies near a farm can requisition it.');
    return lines;
  }

  function advanceTurn() {
    for (const a of game.armies) {
      a.trail = null;
      if (!a.stops.length) continue;
      const { at, rest, covered } = a.stops[0];
      a.trail = covered;
      a.x = at.x;
      a.y = at.y;
      a.route = rest;
    }
    moveCharacters();
    const fed = game.armies.filter((a) => a.power.playable); // Parthia looks after its own
    const { loads, losses } = SUPPLY.endSeason({
      season: game.turn % 4, armies: fed, provinces, farms, player: game.player
    });
    for (const a of game.armies) setRoute(a, a.route); // hunger changes how fast they march
    game.carting = loads.length && !reducedMotion ? { t: 0, loads: loads.map(withRoad) } : null;
    if (!reducedMotion && [...game.armies, ...game.characters].some((a) => a.trail)) game.marching = { t: 0 };
    game.turn += 1;
    changed({ notice: reportTurn(loads, losses) });
  }

  Object.assign(window.PHALANX, {
    canRequisition, dateOf, setRoute, requisition, orderMarch, cancelMarch, isOwn, whereIs,
    actionsOf, setJourney, orderTravel, cancelTravel, reportTurn, advanceTurn
  });
})();

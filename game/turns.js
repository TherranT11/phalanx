/*
 * Orders to armies, and ending a turn.
 * Nothing here touches the page; it changes the game, then calls changed().
 */
(() => {
  const {
    SUPPLY, reducedMotion, game, picked, changed, isSummer, provinces, farms, ground,
    moveRebels, stirProvinces, moveCharacters
  } = window.PHALANX;

  const canRequisition = (a, f) =>
    isSummer() && a.power === game.player && !f.stripped && SUPPLY.room(a) > 0;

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

  function reportTurn(loads, losses, hungry = [], revolts = []) {
    const lines = [];
    const own = loads.filter((l) => l.farm.province.power === game.player);
    if (loads.length) {
      const total = (list) => list.reduce((sum, l) => sum + l.grain, 0);
      lines.push('The harvest brought in ' + total(own) + ' grain: ' + total(own.filter((l) => l.army)) +
        ' to your armies and ' + total(own.filter((l) => l.province)) + ' to your provincial capitals.');
    }
    for (const a of revolts) {
      const { name, power } = a.rising;
      lines.push(power === game.player
        ? 'Revolt in ' + name + '! ' + a.legions + (a.legions === 1 ? ' legion has' : ' legions have') + ' risen.'
        : 'Revolt in ' + name + ', in the ' + power.name + '.');
    }
    const restless = hungry.filter((v) => v.power === game.player);
    if (restless.length) {
      lines.push('Not enough grain for the people, so Unrest grows: ' +
        restless.map((v) => v.name + ' (' + v.unrest + ')').join(', ') + '.');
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
    moveRebels();
    moveCharacters();
    const fed = game.armies.filter((a) => a.power.playable); // Parthia looks after its own
    const { loads, losses, hungry } = SUPPLY.endSeason({
      season: game.turn % 4, armies: fed, provinces, farms, player: game.player
    });
    for (const a of game.armies) setRoute(a, a.route); // hunger changes how fast they march
    const revolts = stirProvinces(hungry);
    game.carting = loads.length && !reducedMotion ? { t: 0, loads: loads.map(withRoad) } : null;
    if (!reducedMotion && [...game.armies, ...game.characters].some((a) => a.trail)) game.marching = { t: 0 };
    game.turn += 1;
    changed({ notice: reportTurn(loads, losses, hungry, revolts) });
  }

  Object.assign(window.PHALANX, {
    canRequisition, setRoute, requisition, orderMarch, cancelMarch, reportTurn, advanceTurn
  });
})();

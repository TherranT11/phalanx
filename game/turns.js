/*
 * Orders to armies, and ending a turn.
 * Nothing here touches the page; it changes the game, then calls changed().
 */
(() => {
  const {
    SUPPLY, PEOPLE, reducedMotion, game, picked, changed, isSummer, provinces, farms, ground,
    moveRebels, stirProvinces, moveCharacters, findMeetings, fightAll,
    directArmies, carryOutOrders, moveCouriers, musterLegions,
    hasCommand, rivalsAct, setRoute, senderFor, awaitsCourier, couriersTo, courierTo, dismiss, sendOrders, takeOrders,
    masterOf, obeysYou, electConsuls, HAS_SENATE, note, holdElections, holdSessions, reviewService, growFamilies, tendAssets, roleOf, EMPIRES, rollRaids, dieOfAge, fillPosts, courtship, rebelsIn, landsChangeHands, hearPetitions, keepAgreements, record, characterWith, provinceAt, remember, openYear, tendMissions, tendAnnals, guardByColony, sack, settleLaw, endWar, endPush, blightOn, settleWars, watchCapital
  } = window.PHALANX;

  const noCommand = () => 'This army has no ' + PEOPLE.leadersOf(game.player) + ', so it takes no orders.';

  const canRequisition = (a, f) =>
    isSummer() && a.power === game.player && obeysYou(a) && hasCommand(a) && !f.stripped && SUPPLY.room(a) > 0;

  function requisition(a, f) {
    if (game.battle) return;
    const { rolled, taken } = SUPPLY.requisition(a, f);
    setRoute(a, a.route); // a fed army marches faster
    remember(characterWith(a), 'Requisitioned ' + taken + ' grain in ' + f.province.name + ' for the ' + a.name + '.');
    changed({ notice: [a.name + ' requisitioned ' + taken + ' grain in ' + f.province.name + '.' +
      (taken < rolled ? ' It could not carry the other ' + (rolled - taken) + '.' : '')] });
  }

  /**
   * March the selected army to a point, or after an enemy `target` until they meet.
   * The order goes by courier if the army has to wait for one.
   */
  function orderMarch(p, target = null) {
    if (game.battle || game.marching || !picked.army || !obeysYou(picked.army)) return;
    const { army } = picked;
    if (!hasCommand(army)) {
      changed({ problem: noCommand() });
      return;
    }
    const byCourier = awaitsCourier(army);
    if (byCourier && !senderFor(masterOf(army))) {
      changed({ problem: 'Nobody is left who can send it orders.' });
      return;
    }
    let problem = ground.problemAt(p);
    if (!problem) {
      const route = ground.findRoute(army, p);
      if (route && byCourier) sendOrders(army, { goal: p, target });
      else if (route) {
        dismiss(couriersTo(army));
        setRoute(army, route);
        army.target = target;
      } else problem = 'No way there by land. That would take ships.';
    }
    changed({ problem });
  }

  /** Halt the selected army, or call back a courier who has not left yet. */
  function cancelMarch() {
    const { army } = picked;
    if (game.battle || !obeysYou(army)) return;
    if (awaitsCourier(army)) {
      const courier = courierTo(army);
      if (courier && !courier.sent) dismiss([courier]);
      else if (senderFor(masterOf(army))) sendOrders(army, {});
    } else {
      dismiss(couriersTo(army));
      setRoute(army, []);
      army.target = null;
    }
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
    const restless = hungry.filter((v) => v.power === game.player && !rebelsIn(v));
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

  /**
   * Everyone marches; opposing armies that meet fight; then the season ends. `play`, if given,
   * shows the marches, and is told what to do once they are over.
   */
  function advanceTurn(play = null) {
    if (game.battle || game.marching || game.fallen) return;
    rivalsAct();
    const tidings = carryOutOrders();
    for (const a of game.armies) {
      Object.assign(a, { trail: null, resume: null });
      if (!hasCommand(a)) Object.assign(a, { target: null, route: [], stops: [] }); // it halts
    }
    moveRebels();
    const marches = directArmies();
    for (const line of marches) record(line, 'bad');
    tidings.unshift(...marches);
    for (const a of game.armies) {
      if (a.target) a.route = ground.findRoute(a, a.target) || []; // it may have moved
      setRoute(a, a.route);
      if (!a.stops.length) continue;
      const { at, rest, covered } = a.stops[0];
      a.trail = covered;
      a.x = at.x;
      a.y = at.y;
      a.route = rest;
      if (!rest.length && !a.target) remember(characterWith(a), 'Led the ' + a.name + ' to ' + (provinceAt(a)?.name || 'lands beyond the frontier') + '.');
    }
    const meetings = findMeetings();
    moveCharacters();
    tidings.push(...moveCouriers());
    const carryOn = () => fightAll(meetings, (battleNews) => endTurn([...battleNews, ...tidings]));
    if (play && [...game.armies, ...game.characters, ...game.couriers].some((a) => a.trail)) play(carryOn);
    else carryOn();
  }

  /** Once every battle is over: feed everyone, bring in the harvest, roll for revolts. */
  function endTurn(news) {
    for (const a of game.armies) {
      const goal = a.resume || a.target;
      if (goal) setRoute(a, ground.findRoute(a, goal) || []);
    }
    const missions = tendMissions();
    news.push(...landsChangeHands(), ...endWar(), ...endPush(), ...settleWars(), ...takeOrders(), ...missions.news);
    const capital = watchCapital();
    if (game.fallen) {
      changed({ notice: capital });
      return;
    }
    news.unshift(...capital);
    const fed = game.armies.filter((a) => !a.rising && !a.power.tribal); // the rest live off the land
    const { loads, losses, hungry } = SUPPLY.endSeason({
      season: game.turn % 4, armies: fed, provinces, farms, player: game.player, blightOn
    });
    for (const a of game.armies) setRoute(a, a.route); // hunger changes how fast they march
    const guarded = guardByColony([...rollRaids(), ...missions.raids]);
    const { raids } = guarded;
    news.push(...guarded.news, ...settleLaw());
    const revolts = stirProvinces(hungry, raids);
    game.carting = loads.length && !reducedMotion ? { t: 0, loads: loads.map(withRoad) } : null;
    game.turn += 1;
    news.push(...dieOfAge(), ...musterLegions());
    for (const { tribe, province: v } of raids.filter((r) => r.province.power === game.player)) {
      const line = 'The ' + tribe.name + ' raid ' + v.name + (rebelsIn(v) ? ', which is in revolt.' : '. Unrest there is now ' + v.unrest + '.');
      record(line, 'bad');
      news.push(line);
    }
    for (const r of raids.filter((o) => o.sack)) {
      const line = sack(r);
      if (r.province.power === game.player) news.push(line);
    }
    news.push(...keepAgreements());
    news.push(...hearPetitions());
    news.push(...tendAssets(raids.filter((r) => r.sack !== 'light')));
    for (const power of EMPIRES) {
      for (const c of electConsuls(power)) {
        if (HAS_SENATE) note(power, '**' + c.name + '** is chosen as ' + roleOf(c) + '.');
        if (power === game.player) news.push('The Senate chooses ' + c.name + ' as ' + roleOf(c) + '.');
      }
    }
    news.push(...holdElections(), ...fillPosts(), ...holdSessions(), ...reviewService(), ...courtship(), ...growFamilies(), ...tendAnnals(), ...openYear());
    changed({ notice: [...news, ...reportTurn(loads, losses, hungry, revolts)] });
  }

  Object.assign(window.PHALANX, {
    noCommand, canRequisition, requisition, orderMarch, cancelMarch, reportTurn, advanceTurn
  });
})();

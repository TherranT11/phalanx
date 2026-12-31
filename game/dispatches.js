/*
 * How armies get their marching orders. One led by the Magister Militum, or with
 * the emperor or his regent beside it, sets out at once. Any other waits for a
 * courier, who leaves from wherever the emperor or regent is, and marches on the
 * turn after he arrives. Until then it carries on with its last orders.
 *
 * A courier carries { kind: 'march', army, goal, target }: ids of the army and of
 * any enemy it is to attack. With no goal, the order is to halt.
 */
(() => {
  const {
    COURT, SUPPLY, game, ground, masterOf, isBeside, rulerOf, holderOf, inCrisis, hasCommand, courierTurns
  } = window.PHALANX;

  /** Point an army along a route, and work out where each turn will bring it. */
  function setRoute(a, route) {
    a.route = route;
    a.stops = ground.plan(a, route, SUPPLY.isSlow(a) ? SUPPLY.RULES.hungrySpeed : 1);
  }

  /** Who sends orders for an empire. With no emperor, its chief officers do. */
  const senderFor = (power) => rulerOf(power) ||
    (inCrisis(power) ? holderOf('magister', power) || holderOf('prefect', power) : null);

  /** Whether an army must wait for a courier. Only the two empires send them,
   *  to their own armies and to the hosts of peoples settled in them. */
  function awaitsCourier(a) {
    if (!COURT.RULES.ordersByCourier || !masterOf(a)) return false;
    if (game.characters.some((c) => c.army === a && c.office === 'magister')) return false;
    const sender = senderFor(masterOf(a));
    return !sender || !(sender.army === a || isBeside(sender, a));
  }

  const couriersTo = (a) => game.couriers.filter((k) =>
    !k.arrived && k.order.kind === 'march' && k.order.army === a.id);
  /** The latest courier on the way to an army with orders to march, or null. */
  const courierTo = (a) => couriersTo(a).at(-1) || null;

  function dismiss(couriers) {
    game.couriers = game.couriers.filter((k) => !couriers.includes(k));
  }

  /** Send an army orders. A courier who has not yet left takes these instead. */
  function sendOrders(a, { goal = null, target = null }) {
    dismiss(couriersTo(a).filter((k) => !k.sent));
    const power = masterOf(a);
    const { x, y } = senderFor(power);
    game.couriers.push({
      power: power.id, x, y, trail: null, name: 'the ' + a.name, sent: false,
      order: { kind: 'march', army: a.id, goal: goal && { x: goal.x, y: goal.y }, target: target && target.id }
    });
  }

  function obey(a, { goal, target }) {
    const the = 'the ' + a.name;
    if (!hasCommand(a)) return 'A courier reached ' + the + ', but it has no commander to obey him.';
    if (!goal) {
      setRoute(a, []);
      a.target = null;
      return 'A courier reached ' + the + '. It halts.';
    }
    const foe = target && game.armies.find((o) => o.id === target);
    if (target && !foe) return 'A courier reached ' + the + ', but the enemy it was sent against is gone.';
    const route = ground.findRoute(a, foe || goal);
    if (!route) return 'A courier reached ' + the + ', but there is no way there by land.';
    setRoute(a, route);
    a.target = foe || null;
    return 'A courier reached ' + the + '. It marches next turn' + (foe ? ' against ' + foe.name : '') + '.';
  }

  /** Armies take the orders brought this turn. Call once battles are over. Returns news. */
  function takeOrders() {
    const news = [];
    for (const k of game.couriers.filter((o) => o.arrived && o.order.kind === 'march')) {
      const a = game.armies.find((o) => o.id === k.order.army);
      if (!a) continue; // lost in this turn's fighting
      const line = masterOf(a)?.id === k.power ? obey(a, k.order)
        : 'A courier reached the ' + a.name + ', but it no longer takes your orders.';
      if (k.power === game.player.id) news.push(line);
      // Older orders still on the road no longer matter.
      const place = game.couriers.indexOf(k);
      dismiss(couriersTo(a).filter((o) => game.couriers.indexOf(o) < place));
    }
    return news;
  }

  /** Turns before orders sent now would reach an army. */
  const turnsToReach = (a) => courierTurns(senderFor(masterOf(a)), a);

  Object.assign(window.PHALANX, {
    setRoute, senderFor, awaitsCourier, couriersTo, courierTo, dismiss, sendOrders, takeOrders, turnsToReach
  });
})();

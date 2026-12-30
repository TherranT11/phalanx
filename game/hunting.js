/*
 * What armies run by the computer do with themselves. Those of the peoples beyond
 * the frontier attack whoever enters their land. Any other that shares a province
 * with rebels attacks them. Otherwise Parthia's look for food, and the other
 * empire's go back to their posts. Its orders go by courier, as the player's do.
 */
(() => {
  const { game, provinceAt, ground, rebelsIn, hasCommand, supplyGoal, awaitsCourier, courierTo, sendOrders, senderFor } = window.PHALANX;

  const homeward = (a) => (Math.hypot(a.x - a.post.x, a.y - a.post.y) > 1 ? a.post : null);

  /** The nearest army of anyone else's in a people's own territory. */
  const intruder = (a) => game.armies
    .filter((o) => o.power !== a.power && provinceAt(o)?.power === a.power)
    .sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y))[0] || null;

  /** Choose this turn's march for each of them. Call once rebels have moved. */
  function directArmies() {
    for (const a of game.armies.filter((o) => o.power !== game.player && !o.rising && hasCommand(o))) {
      const here = provinceAt(a);
      const foe = a.power.tribal ? intruder(a) : here && rebelsIn(here);
      const chase = foe && ground.findRoute(a, foe);
      if (awaitsCourier(a)) {
        const sent = courierTo(a)?.order;
        const idle = !sent && !a.target && !a.route.length;
        const order = chase ? { goal: foe, target: foe } : { goal: homeward(a) };
        const known = foe && (sent ? sent.target === foe.id : a.target === foe);
        if (senderFor(a.power) && order.goal && (chase ? !known : idle)) sendOrders(a, order);
        continue;
      }
      const goal = chase ? null : a.power.playable || a.power.tribal ? homeward(a) : supplyGoal(a);
      a.target = chase ? foe : null;
      a.route = chase || (goal && ground.findRoute(a, goal)) || [];
    }
  }

  Object.assign(window.PHALANX, { directArmies });
})();

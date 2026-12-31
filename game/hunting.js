/*
 * What armies run by the computer do with themselves. Those of the peoples beyond
 * the frontier attack anyone hostile in their land, and seek out empires they are at
 * war with; the other empire's allies fight for it, while the player commands their own. Any other army that shares a
 * province with rebels attacks them. Otherwise Parthia's look for food, and the other
 * empire's go back to their posts. Its orders go by courier, as the player's do.
 */
(() => {
  const {
    game, provinceAt, ground, rebelsIn, hasCommand, supplyGoal, awaitsCourier, courierTo, sendOrders,
    senderFor, isHostile, isAtWar, isYours, obeysYou, flagOf, alliedFoe, invaderIn
  } = window.PHALANX;

  const homeward = (a) => (Math.hypot(a.x - a.post.x, a.y - a.post.y) > 1 ? a.post : null);

  /** The nearest army of anyone else's in a people's own territory. */
  const intruder = (a) => game.armies
    .filter((o) => o.power !== a.power && provinceAt(o)?.power === a.power && isHostile(a.power, flagOf(o)))
    .sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y))[0] || null;

  /** The nearest army, that can be reached by land, of an empire a people is at war with. */
  const prey = (a) => game.armies
    .filter((o) => isAtWar(a.power, flagOf(o)))
    .sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y))
    .find((o) => ground.findRoute(a, o)) || null;

  /**
   * Choose this turn's march for each of them. Call once rebels have moved. Returns
   * news of peoples setting out against the player.
   */
  function directArmies() {
    const news = [];
    for (const a of game.armies.filter((o) => !obeysYou(o) && !o.rising && hasCommand(o))) {
      const here = provinceAt(a);
      const foe = a.power.tribal ? intruder(a) || alliedFoe(a) || prey(a)
        : here && here.power === a.power && (invaderIn(here) || rebelsIn(here));
      const chase = foe && ground.findRoute(a, foe);
      if (a.power.playable && awaitsCourier(a)) {
        const sent = courierTo(a)?.order;
        const idle = !sent && !a.target && !a.route.length;
        const order = chase ? { goal: foe, target: foe } : { goal: homeward(a) };
        const known = foe && (sent ? sent.target === foe.id : a.target === foe);
        if (senderFor(a.power) && order.goal && (chase ? !known : idle)) sendOrders(a, order);
        continue;
      }
      const goal = chase ? null : a.power.playable || a.power.tribal ? homeward(a) : supplyGoal(a);
      if (chase && a.power.tribal && isYours(foe) && a.target !== foe) {
        news.push('The ' + a.power.name + ' march to attack the ' + foe.name + '!');
      }
      a.target = chase ? foe : null;
      a.route = chase || (goal && ground.findRoute(a, goal)) || [];
    }
    return news;
  }

  Object.assign(window.PHALANX, { directArmies });
})();

/*
 * What armies run by the computer do with themselves. Those of the peoples beyond
 * the frontier attack anyone hostile in their land, and seek out empires they are at
 * war with, or the player's capital if it is left open; the other empire's allies fight for it, while the player commands their own.
 * Those of a province that has broken away never leave it. Any other army fights
 * invaders in its province, or goes where game/relief.js sends it. Otherwise Parthia's look
 * for food, and the other empire's go back to their posts. Its orders go by courier, as
 * the player's do.
 */
(() => {
  const {
    game, provinceAt, ground, hasCommand, supplyGoal, awaitsCourier, courierTo, sendOrders,
    senderFor, isHostile, isAtWar, isYours, obeysYou, flagOf, alliedFoe, invaderIn, planRelief, directMission, openCapital, standingRoomNear
  } = window.PHALANX;

  const homeward = (a) => (Math.hypot(a.x - a.post.x, a.y - a.post.y) > 1 ? a.post : null);

  const isAt = (p, q) => Boolean(p) && Math.hypot(p.x - q.x, p.y - q.y) < 1;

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
    const relief = planRelief();
    for (const a of game.armies.filter((o) => !obeysYou(o) && !o.rising && hasCommand(o))) {
      if (directMission(a)) continue; // the year's events sent it
      const here = provinceAt(a);
      const foe = a.power.breakaway ? intruder(a) : a.power.tribal ? intruder(a) || alliedFoe(a) || (openCapital(a) ? null : prey(a))
        : (here && here.power === a.power && invaderIn(here)) || relief.get(a)?.foe;
      const open = !foe && a.power.tribal && openCapital(a);
      const aim = foe || (open && standingRoomNear(open)) || relief.get(a)?.city; // a city that has broken away may have no army left
      const chase = aim && ground.findRoute(a, aim);
      if (a.power.playable && awaitsCourier(a)) {
        const sent = courierTo(a)?.order;
        const idle = !sent && !a.target && !a.route.length;
        const order = chase ? { goal: aim, target: foe } : { goal: homeward(a) };
        const known = foe ? (sent ? sent.target === foe.id : a.target === foe)
          : aim && isAt(sent ? sent.goal : a.route.at(-1) || a, aim);
        if (senderFor(a.power) && order.goal && (chase ? !known : idle)) sendOrders(a, order);
        continue;
      }
      const goal = chase ? null : a.power.playable || a.power.tribal ? homeward(a) : supplyGoal(a);
      if (chase && a.power.tribal && foe && isYours(foe) && a.target !== foe) {
        news.push('The ' + a.power.name + ' march to attack the ' + foe.name + '!');
      }
      if (chase && open && !isAt(a.route.at(-1), aim) && !isAt(a, aim)) news.push('The ' + a.power.name + ' march on ' + open.name + ' itself, which no army is guarding!');
      a.target = (chase && foe) || null;
      a.route = chase || (goal && ground.findRoute(a, goal)) || [];
    }
    return news;
  }

  Object.assign(window.PHALANX, { directArmies });
})();

/*
 * What armies run by the computer do with themselves. Any that shares a province
 * with rebels attacks them. Otherwise Parthia's look for food, and the other
 * empire's go back to their posts.
 */
(() => {
  const { game, provinceAt, ground, rebelsIn, hasCommand, supplyGoal } = window.PHALANX;

  const homeward = (a) => (Math.hypot(a.x - a.post.x, a.y - a.post.y) > 1 ? a.post : null);

  /** Choose this turn's march for each of them. Call once rebels have moved. */
  function directArmies() {
    for (const a of game.armies.filter((o) => o.power !== game.player && !o.rising && hasCommand(o))) {
      const province = provinceAt(a);
      const rebels = province && rebelsIn(province);
      const chase = rebels && ground.findRoute(a, rebels);
      const goal = chase ? null : a.power.playable ? homeward(a) : supplyGoal(a);
      a.target = chase ? rebels : null;
      a.route = chase || (goal && ground.findRoute(a, goal)) || [];
    }
  }

  Object.assign(window.PHALANX, { directArmies });
})();

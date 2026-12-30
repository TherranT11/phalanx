/*
 * How Parthia's armies keep themselves fed.
 * First they stay within reach of a stocked provincial capital; failing that, of
 * farms they can requisition. Once full, they go back to their posts.
 */
(() => {
  const { SUPPLY, game, provinces, farms } = window.PHALANX;

  const nearest = (a, places) => places.reduce((best, p) => {
    const d = Math.hypot(p.x - a.x, p.y - a.y);
    return !best || d < best.d ? { p, d } : best;
  }, null)?.p || null;

  /** Where an army should march for food: a place, or null to stay where it is. */
  function supplyGoal(a) {
    const need = SUPPLY.need(a);
    const stocked = provinces.filter((v) => v.power === a.power && v.store >= need * 2);
    if (a.food >= need * 2) {
      const full = SUPPLY.room(a) < need;
      return full && Math.hypot(a.x - a.post.x, a.y - a.post.y) > 1 ? a.post : null;
    }
    if (stocked.some((v) => SUPPLY.near(a, v.capital))) return null;
    if (stocked.length) return nearest(a, stocked.map((v) => v.capital));
    // No store can help. Farms can be stripped in summer, and share the harvest.
    const own = farms.filter((f) => f.province.power === a.power && !f.stripped);
    return own.some((f) => SUPPLY.near(a, f)) ? null : nearest(a, own);
  }

  const foragers = () => game.armies.filter((a) => !a.power.playable && !a.rising);

  Object.assign(window.PHALANX, { supplyGoal, foragers });
})();

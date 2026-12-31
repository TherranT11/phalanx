/*
 * Unrest: hungry provinces grow restless, and may rise in revolt.
 *
 * The rules work on plain objects: province { unrest }.
 */
(() => {
  const RULES = {
    whenHungry: 1,     // Unrest gained in a season without enough grain
    whenFed: -1,       // and lost in a season with enough
    // Added to the revolt roll while any army is in the province, however many.
    // A revolt needs a LOW roll, so 1 makes one less likely and -1 more likely.
    armyPresent: 1,
    dice: 6,           // the revolt roll
    startLegions: 10,  // a revolt raises 1D10 legions
    growth: 3,         // and gains 1D3 more every turn
    most: 20,          // up to this many
    marchAt: 10,       // with this many they make for the provincial capital
    reach: 8,          // how near they must come to take it, or an army to take it back
    guard: 25,         // an army of the province's own this near the capital holds it
    startAway: 40,     // how far from the capital they rise, where there is room; all in world units
    mostUnrest: 10,
    wander: 55,        // furthest rebels aim for in a turn, in world units (about 150 km)
    speed: 0.5         // of the pace of a marching army
  };

  const roll = (sides) => 1 + Math.floor(Math.random() * sides);

  /** One season's change in a province's mood. `taxed` is the Unrest a tax adds. */
  function settle(province, hungry, taxed = 0) {
    const change = (hungry ? RULES.whenHungry : taxed ? 0 : RULES.whenFed) + taxed;
    stir(province, change);
  }

  /** Raise or lower Unrest, within its limits. */
  function stir(province, change) {
    province.unrest = Math.max(0, Math.min(RULES.mostUnrest, province.unrest + change));
  }

  /** The highest roll that starts a revolt: 0 is no risk, 6 is certain. */
  const revoltOn = (province, guarded) => {
    if (!province.unrest) return 0;
    const highest = province.unrest - 1 - (guarded ? RULES.armyPresent : 0);
    return Math.max(0, Math.min(RULES.dice, highest));
  };

  /** Legions raised by a revolt this turn, or 0 if the province stays quiet. */
  function rollForRevolt(province, guarded) {
    if (!province.unrest || roll(RULES.dice) > revoltOn(province, guarded)) return 0;
    return roll(RULES.startLegions);
  }

  /** How many legions rebels have once `more` join them. */
  const swell = (legions, more = roll(RULES.growth)) => Math.min(RULES.most, legions + more);

  window.EMPIRE_UNREST = { RULES, settle, stir, revoltOn, rollForRevolt, swell };
})();

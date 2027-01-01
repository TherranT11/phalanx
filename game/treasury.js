/*
 * The National Treasury of every nation. Its provinces fill it, and its ruler spends it.
 * Numbers are in data/treasury.js.
 */
(() => {
  const { CONTENT, game, nations, provinces, revoltIn, onSeason } = window.GAME;
  const RULES = CONTENT.treasury;
  const held = (nation) => provinces.filter((v) => v.nation === nation);

  const treasuryOf = (nation) => game.life?.treasury[nation.id] ?? RULES.first[nation.id] ?? RULES.others + RULES.each * nation.provinces.length;
  /** What a nation takes in each season. */
  const incomeOf = (nation) => held(nation).filter((v) => !revoltIn(v)).length * RULES.income;
  /** Add to a treasury, or take from it, but never more than there is. Returns how much it was. */
  function fillTreasury(nation, n) {
    const change = Math.max(n, -treasuryOf(nation));
    game.life.treasury[nation.id] = treasuryOf(nation) + change;
    return Math.abs(change);
  }
  onSeason(() => { for (const n of nations) fillTreasury(n, incomeOf(n)); });

  Object.assign(window.GAME, { treasuryOf, incomeOf, fillTreasury });
})();

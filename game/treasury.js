/*
 * The National Treasury of every nation. Its provinces fill it, and its ruler and ministers spend it.
 * Numbers are in data/treasury.js.
 */
(() => {
  const { CONTENT, game, nations, provinces, revoltIn, onSeason } = window.GAME;
  const RULES = CONTENT.treasury;
  const held = (nation) => provinces.filter((v) => v.nation === nation);

  const treasuryOf = (nation) => game.life?.treasury[nation.id] ?? RULES.first[nation.id] ?? RULES.others + RULES.each * nation.provinces.length;
  /** What laws a nation has passed: { last, passed }, with the turn of the last, or null. */
  const lawsOf = (nation) => game.life?.laws[nation.id] || { last: null, passed: [] };
  /** What a nation's laws add to something, such as its `income`. */
  const fromLaws = (nation, what) => CONTENT.politics.laws.filter((l) => l[what] && lawsOf(nation).passed.includes(l.id)).reduce((n, l) => n + l[what], 0);
  /** What a nation takes in each season. */
  const incomeOf = (nation) => Math.max(0, held(nation).filter((v) => !revoltIn(v)).length * RULES.income + (held(nation).length ? fromLaws(nation, 'income') : 0));
  /** Add to a treasury, or take from it, but never more than there is. Returns how much it was. */
  function fillTreasury(nation, n) {
    const change = Math.max(n, -treasuryOf(nation));
    game.life.treasury[nation.id] = treasuryOf(nation) + change;
    return Math.abs(change);
  }
  onSeason(() => { for (const n of nations) fillTreasury(n, incomeOf(n)); });

  Object.assign(window.GAME, { lawsOf, fromLaws, treasuryOf, incomeOf, fillTreasury });
})();

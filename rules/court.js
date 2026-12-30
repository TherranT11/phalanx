/*
 * What fills the treasury, and what an emperor's actions cost and give.
 * Starting treasuries are with each empire in data/empire-data.js.
 * What each title is worth in Influence is in OFFICES, in rules/characters.js.
 */
(() => {
  const RULES = {
    provincesPerWealth: 3,  // each season brings 1 Wealth for this many provinces at peace
    wealthPerMorale: 3,     // donative: Wealth paid for each point of Morale
    wealthPerCard: 2,       // train army: Wealth paid for each battle card
    legionCost: 6,
    musterTurns: 2,         // turns until a legion raised is ready
    influenceLost: 2,       // by anyone whose title is taken away
    courierSpeed: 2         // times the pace of a marching army
  };

  /** Wealth a season from a number of provinces not in revolt. */
  const income = (provinces) => Math.floor(provinces / RULES.provincesPerWealth);

  function roman(n) {
    let out = '';
    for (const [value, letters] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) {
      while (n >= value) {
        out += letters;
        n -= value;
      }
    }
    return out;
  }

  window.EMPIRE_COURT = { RULES, income, roman };
})();

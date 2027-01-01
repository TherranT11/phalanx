/*
 * The National Treasury of every nation, and its Manpower: men who belong to no army, and could be raised. Its provinces fill it, and its ruler and ministers spend it.
 * Numbers are in data/treasury.js.
 */
(() => {
  const { CONTENT, game, nations, provincesOf, revoltIn, onSeason, standing, changeArmy, note } = window.GAME;
  const RULES = CONTENT.treasury;

  const treasuryOf = (nation) => game.life?.treasury[nation.id] ?? RULES.first[nation.id] ?? RULES.others + RULES.each * nation.provinces.length;
  /** What laws a nation has passed: { last, passed }, with the turn of the last, or null. */
  const lawsOf = (nation) => game.life?.laws[nation.id] || { last: null, passed: [] };
  /** What a nation's laws add to something, such as its `income`. */
  const fromLaws = (nation, what) => CONTENT.politics.laws.filter((l) => l[what] && lawsOf(nation).passed.includes(l.id)).reduce((n, l) => n + l[what], 0);
  /** What a nation takes in each season. */
  const incomeOf = (nation) => Math.max(0, provincesOf(nation).filter((v) => !revoltIn(v)).length * RULES.income + (provincesOf(nation).length ? fromLaws(nation, 'income') : 0));
  const { upkeep } = RULES;
  /** What an army costs its nation each season. */
  const costOfKeeping = (army) => Math.ceil(army.men / upkeep.men);
  const armiesOf = (nation) => standing().filter((a) => a.nation === nation);
  /** What all the armies of a nation cost it each season. */
  const upkeepOf = (nation) => armiesOf(nation).reduce((n, a) => n + costOfKeeping(a), 0);
  /** What comes in and goes out, in words. */
  const budgetOf = (nation) => 'takes in ' + incomeOf(nation) + ' a season and pays ' + upkeepOf(nation) + ' for its armies';

  /** A season's taxes come in, and the armies are paid. */
  function balance(nation) {
    const [before, income, due] = [treasuryOf(nation), incomeOf(nation), upkeepOf(nation)];
    fillTreasury(nation, income - due);
    if (before + income >= due) return;
    for (const a of armiesOf(nation)) changeArmy(a, { morale: Math.min(a.morale, Math.max(upkeep.least, a.morale - upkeep.morale)) });
    if (before > 0 || nation === game.nation) note(nation.short + ' cannot pay its armies. −' + upkeep.morale + ' Morale for each of them.', nation.id);
  }

  /** Add to a treasury, or take from it, but never more than there is. Returns how much it was. */
  function fillTreasury(nation, n) {
    const change = Math.max(n, -treasuryOf(nation));
    game.life.treasury[nation.id] = treasuryOf(nation) + change;
    return Math.abs(change);
  }

  // --- Manpower --------------------------------------------------------------

  const { first, grows, most, step } = RULES.reserves;
  /** How many troops a nation has that belong to no army. */
  const reserveOf = (nation) => game.life?.reserves[nation.id] ?? Math.ceil(nation.provinces.length * first / step) * step;
  function addReserve(nation, n) {
    game.life.reserves[nation.id] = Math.max(0, reserveOf(nation) + n);
  }
  /** Men as Manpower, in words: '3.9'. */
  const asManpower = (men) => String(Math.floor(men / step * 10) / 10);
  /** The numbers that could be sent from them: 10,000, 20,000 and so on. */
  const detachments = (nation) => Array.from({ length: Math.floor(reserveOf(nation) / step) }, (_, i) => (i + 1) * step);
  /** How many more there are each season. */
  const recruitsOf = (nation) => Math.max(0, Math.min(provincesOf(nation).filter((v) => !revoltIn(v)).length * grows, provincesOf(nation).length * most - reserveOf(nation)));

  onSeason(() => {
    for (const n of nations) {
      balance(n);
      addReserve(n, recruitsOf(n));
    }
  });

  Object.assign(window.GAME, { asManpower, reserveOf, addReserve, detachments, recruitsOf, lawsOf, fromLaws, treasuryOf, incomeOf, costOfKeeping, upkeepOf, budgetOf, fillTreasury });
})();

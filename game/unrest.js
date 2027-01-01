/*
 * Unrest in every province, and the revolts that come of it.
 *
 * Each time unrest rises a die is rolled. Less than the unrest, and that many tens of
 * thousands rise in revolt, which spends the unrest. Numbers are in data/unrest.js.
 */
(() => {
  const { CONTENT, game, provinces, eventsSoFar, chance, note, lucky, onSeason, many } = window.GAME;
  const RULES = CONTENT.unrest;

  const unrestAtFirst = (v) => RULES.provinces[v.name] ?? RULES.nations[v.home.id];
  const unrestIn = (v) => game.life?.unrest[v.name] ?? unrestAtFirst(v);
  /** How many are in revolt in a province, or 0. */
  const revoltIn = (v) => game.life?.revolts[v.name] || 0;
  const inRevolt = () => provinces.filter(revoltIn);

  /** Unrest goes up by 1, at most to 6, and the die is rolled. Nothing stirs where a revolt already is. */
  function raiseUnrest(v, cause) {
    const { life } = game;
    if (revoltIn(v)) return;
    const level = Math.min(RULES.most, unrestIn(v) + 1);
    const roll = 1 + Math.floor(chance(life.luck + 'unrest' + v.name + game.turn + cause)() * RULES.sides);
    const start = 'Unrest in ' + v.name + ' rises to ' + level + '. Rolled ' + roll + ': ';
    if (roll < level) {
      life.revolts[v.name] = level * RULES.perLevel;
      life.unrest[v.name] = 0;
      note(start + many(life.revolts[v.name]) + ' rise in revolt!', v.nation.id);
    } else {
      life.unrest[v.name] = level;
      if (v.nation === game.nation) note(start + 'no revolt.', v.nation.id);
    }
  }

  /** Unrest goes down by 1. */
  const easeUnrest = (v) => { game.life.unrest[v.name] = Math.max(0, unrestIn(v) - 1); };

  function weaken(v, n) {
    const left = revoltIn(v) - n;
    if (left > 0) game.life.revolts[v.name] = left;
    else {
      delete game.life.revolts[v.name];
      note('The revolt in ' + v.name + ' is over.', v.nation.id);
    }
  }
  /** An army has beaten a revolt. */
  const endRevolt = (v) => { delete game.life.revolts[v.name]; };
  /** An officer has won a fight against a revolt. */
  const beatRevolt = (v) => weaken(v, RULES.victory);

  onSeason(() => {
    inRevolt().forEach((v) => weaken(v, RULES.wornDown));
    for (const [i, e] of eventsSoFar().filter((o) => o.turn === game.turn && o.unrest).entries()) {
      for (const name of e.unrest) raiseUnrest(provinces.find((v) => v.name === name), 'event' + i);
    }
    for (const v of provinces) {
      const [now, first] = [unrestIn(v), unrestAtFirst(v)];
      const { recovering, rising, calming } = RULES.drift;
      if (lucky('rise' + v.name + game.turn, now < first ? recovering : rising)) raiseUnrest(v, 'drift');
      else if (now > first && lucky('calm' + v.name + game.turn, calming)) game.life.unrest[v.name] = now - 1;
    }
  });

  Object.assign(window.GAME, { unrestAtFirst, unrestIn, revoltIn, inRevolt, raiseUnrest, easeUnrest, beatRevolt, endRevolt });
})();

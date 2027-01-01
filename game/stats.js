/*
 * Everybody's Wealth, Influence and Command. Yours change with what you do; other people
 * begin as in data/stats.js, and change with battles, politics and what generals spend.
 */
(() => {
  const { CONTENT, game, chance, keyOf, ageOf, relationsOf } = window.GAME;
  const { people, posts, standings, family } = CONTENT.stats;
  const NONE = [0, 0, 0];

  const age = (p) => parseInt(ageOf(p, 0).replace('about ', ''), 10);

  function atFirst(p) {
    const own = people[p.nation.id]?.[p.name];
    if (own) return own;
    if (!p.standing) {
      if (age(p) < family.grownAt) return NONE;
      const near = relationsOf(p).filter((r) => r.person.standing).map((r) => atFirst(r.person));
      const share = (i) => Math.round(Math.max(0, ...near.map((s) => s[i])) * family.share);
      return [Math.max(1, share(0)), share(1), 0];
    }
    const post = Object.keys(posts).filter((k) => p.position.startsWith(k)).sort((a, b) => b.length - a.length)[0];
    const rand = chance(keyOf(p) + ' stats');
    return (posts[post] || standings[p.standing.id]).map((n) => (n ? Math.max(1, n + Math.floor(rand() * 3) - 1) : 0));
  }

  function statsAtFirst(p) {
    const [wealth, influence, command] = atFirst(p);
    return { wealth, influence, command };
  }
  /** What someone has now: { wealth, influence, command }. */
  const statsOf = (p) => {
    if (p === game.you && game.life) return game.life;
    const first = statsAtFirst(p);
    return { influence: first.influence + (game.life?.sway[keyOf(p)] || 0), wealth: first.wealth - (game.life?.spent[keyOf(p)] || 0), command: first.command + (game.life?.learned[keyOf(p)] || 0) };
  };
  /** Somebody gains 1 Command, up to the most there is. Returns whether they did. */
  function learnCommand(p) {
    if (statsOf(p).command >= CONTENT.stats.most) return false;
    if (p === game.you) game.life.command++;
    else game.life.learned[keyOf(p)] = (game.life.learned[keyOf(p)] || 0) + 1;
    return true;
  }

  Object.assign(window.GAME, { statsAtFirst, statsOf, learnCommand });
})();

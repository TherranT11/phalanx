/*
 * The rules of the campaign: the seasons, the production of the player's nation, and directives.
 * Nothing here draws; the windows in ui ask for what they show, and call these to act.
 */
(() => {
  const { CONTENT, armies } = window.GAME;

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const MOST = 20; // production directives that can be kept
  const DIRECTIVES = CONTENT.production.kinds.indexOf('Production Directives');
  const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
  const rank = (quality) => CONTENT.qualities.indexOf(quality);

  const state = {
    turn: 0, // seasons since the start
    isCommitted: false, // whether production is locked until the next season
    directives: 0, // production directives to spend
    pool: CONTENT.qualities.map(() => 0), // the force pool: trained units that are in no army yet
    used: {}, // how often each directive has been given, by id
    projects: [] // directives under way: { id, upgrade (its place in `upgrades`), left (seasons) }
  };
  let player = null; // { nation, person, office }
  const join = (who) => { player = who; };

  const yearOf = (turn) => CONTENT.production.year + Math.floor(turn / SEASONS.length);
  const seasonOf = (turn) => SEASONS[turn % SEASONS.length] + ', ' + yearOf(turn);

  // --- Production ------------------------------------------------------------

  const getPoints = () => CONTENT.production.points[player.nation.id];
  function commit(points) {
    CONTENT.production.points[player.nation.id] = [...points];
    state.isCommitted = true;
  }

  // --- Directives ------------------------------------------------------------

  const getDirectives = () => CONTENT.directives[player.office] || [];
  const directiveOf = (id) => getDirectives().find((d) => d.id === id);
  /** The units of the nation, in its armies and its pool, as lists that can be changed. */
  const forces = () => [...armies.filter((a) => a.nation === player.nation).map((a) => a.units), state.pool];
  const expansionOf = ({ adds }) => Math.max(1, Math.floor(player.nation.provinces.length / adds.perProvinces));
  /** What a directive costs now: 1 more for each time it has been given. */
  function costOf({ id, cost, small }) {
    const first = small && player.nation.provinces.length <= small.provinces ? small.cost : cost;
    return first + (state.used[id] || 0);
  }

  /** How many units of a quality can still be upgraded: those not promised to a project already. */
  function free(quality) {
    const promised = state.projects.map(({ id, upgrade }) => directiveOf(id).upgrades?.[upgrade]).filter((u) => u?.from === quality);
    return sum(forces().map((units) => units[rank(quality)])) - sum(promised.map((u) => u.count));
  }

  /** Why a directive cannot be given now, or '' if it can. */
  function obstacle(directive, upgrade) {
    if (state.directives < costOf(directive)) return 'Not enough production directives';
    const change = directive.upgrades?.[upgrade];
    return change && free(change.from) < change.count ? 'Too few ' + change.from + ' units' : '';
  }

  function give(directive, upgrade = null) {
    if (obstacle(directive, upgrade)) return;
    state.directives -= costOf(directive);
    state.used[directive.id] = (state.used[directive.id] || 0) + 1;
    state.projects.push({ id: directive.id, upgrade, left: directive.seasons });
  }

  /** Does what a directive promised. Returns a sentence about it. */
  function finish({ id, upgrade }) {
    const directive = directiveOf(id);
    if (directive.adds) {
      const count = expansionOf(directive);
      state.pool[rank(directive.adds.quality)] += count;
      return directive.name + ': ' + count + ' ' + directive.adds.quality + (count === 1 ? ' unit' : ' units') + ' joined the Force Pool.';
    }
    const { count, from, to } = directive.upgrades[upgrade];
    for (let i = 0; i < count; i++) {
      // One at a time, from wherever there are most of them
      const units = forces().reduce((a, b) => (b[rank(from)] > a[rank(from)] ? b : a));
      units[rank(from)]--;
      units[rank(to)]++;
    }
    return directive.name + ': ' + count + ' ' + from + ' units are now ' + to + '.';
  }

  /** Ends the season. Returns sentences about what has happened. */
  function endSeason() {
    const news = [];
    const income = Math.min(getPoints()[DIRECTIVES], MOST - state.directives);
    state.turn++;
    state.isCommitted = false;
    state.directives += income;
    if (income) news.push('You received ' + income + ' production ' + (income === 1 ? 'directive.' : 'directives.'));
    for (const project of state.projects) project.left--;
    const done = state.projects.filter((p) => p.left <= 0);
    state.projects = state.projects.filter((p) => p.left > 0);
    news.push(...done.map(finish));
    return news;
  }

  // --- Saving ----------------------------------------------------------------

  const getSave = () => ({ ...state, points: getPoints() });

  /** Takes up a saved campaign. Whatever does not fit the game any more is left as it is. */
  function restore(kept) {
    const isCount = (n) => Number.isInteger(n) && n >= 0;
    const areCounts = (list, length) => Array.isArray(list) && list.length === length && list.every(isCount);
    if (areCounts(kept?.points, CONTENT.production.kinds.length) && sum(kept.points) === CONTENT.statistics[player.nation.id].industry) {
      CONTENT.production.points[player.nation.id] = kept.points;
      state.isCommitted = Boolean(kept.isCommitted);
    }
    if (isCount(kept?.turn)) state.turn = kept.turn;
    if (isCount(kept?.directives)) state.directives = kept.directives;
    if (areCounts(kept?.pool, state.pool.length)) state.pool = kept.pool;
    for (const { id } of getDirectives()) if (isCount(kept?.used?.[id])) state.used[id] = kept.used[id];
    if (Array.isArray(kept?.projects)) state.projects = kept.projects.filter((p) => directiveOf(p?.id) && p.left > 0);
  }

  Object.assign(window.GAME, {
    campaign: { state, join, yearOf, seasonOf, getPoints, commit, getDirectives, directiveOf, expansionOf, costOf, obstacle, give, endSeason, getSave, restore }
  });
})();

/*
 * The rules of the campaign: the seasons, the production of the player's nation, directives, and the
 * units and generals of its armies. The game itself acts as Armaments Minister if the player is not.
 * Nothing here draws; the windows in ui ask for what they show, and call these to act.
 */
(() => {
  const { CONTENT, armies } = window.GAME;

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const MINISTER = 'Armaments Minister';
  const FAVOR = [1, 7]; // the least and the most that a general can start with
  const COMMAND = [1, 3];
  const MOST = 20; // production directives that can be kept
  const DIRECTIVES = CONTENT.production.kinds.indexOf('Production Directives');
  const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
  const rank = (quality) => CONTENT.qualities.indexOf(quality);

  const state = {
    turn: 0, // seasons since the start
    isCommitted: false, // whether production is locked until the next season
    isPaid: false, // whether this season's production directives have been received
    directives: 0, // production directives to spend
    pool: CONTENT.qualities.map(() => 0), // the force pool: trained units that are in no army yet
    used: [], // the ids of directives that have been given, and so are gone
    projects: [], // directives under way: { id, upgrade (its place in `upgrades`), left (seasons) }
    transfers: [], // units on their way from the pool: { army (its name), units }
    generals: {} // by the name of their army: { favor, command, cards (battle cards in hand) }
  };
  let player = null; // { nation, person, office }
  const between = ([least, most]) => least + Math.floor(Math.random() * (most - least + 1));
  const getArmies = () => armies.filter((a) => a.nation === player.nation);

  function join(who) {
    player = who;
    for (const { name } of getArmies()) {
      if (state.generals[name]) continue;
      const command = between(COMMAND);
      state.generals[name] = { favor: between(FAVOR), command, cards: command };
    }
  }

  /** Begins a new campaign, for the player who has joined. */
  function open() {
    if (player.office !== MINISTER) actAsMinister();
  }

  const yearOf = (turn) => CONTENT.production.year + Math.floor(turn / SEASONS.length);
  const seasonOf = (turn) => SEASONS[turn % SEASONS.length] + ', ' + yearOf(turn);

  // --- Production ------------------------------------------------------------

  const getPoints = () => CONTENT.production.points[player.nation.id];
  function commit(points) {
    CONTENT.production.points[player.nation.id] = [...points];
    state.isCommitted = true;
    collect();
  }

  /** Receives the production directives of this season, once. Returns how many. */
  function collect() {
    if (state.isPaid) return 0;
    const income = Math.min(getPoints()[DIRECTIVES], MOST - state.directives);
    state.directives += income;
    state.isPaid = true;
    return income;
  }

  // --- Directives ------------------------------------------------------------

  const getDirectives = () => CONTENT.directives[MINISTER];
  const getOpenDirectives = () => getDirectives().filter((d) => !state.used.includes(d.id));
  const directiveOf = (id) => getDirectives().find((d) => d.id === id);
  /** The units of the nation, in its armies, its pool and between them, as lists that can be changed. */
  const forces = () => [...getArmies().map((a) => a.units), state.pool, ...state.transfers.map((t) => t.units)];
  const expansionOf = ({ adds }) => Math.max(1, Math.floor(player.nation.provinces.length / adds.perProvinces));
  const costOf = ({ cost, small }) => (small && player.nation.provinces.length <= small.provinces ? small.cost : cost);

  /** How many units of a quality can still be upgraded: those not promised to a project already. */
  function free(quality) {
    const promised = state.projects.map(({ id, upgrade }) => directiveOf(id).upgrades?.[upgrade]).filter((u) => u?.from === quality);
    return sum(forces().map((units) => units[rank(quality)])) - sum(promised.map((u) => u.count));
  }

  /** Why a directive cannot be given now, or '' if it can. */
  function obstacle(directive, upgrade) {
    if (state.used.includes(directive.id)) return 'Given already';
    if (state.directives < costOf(directive)) return 'Not enough production directives';
    const change = directive.upgrades?.[upgrade];
    return change && free(change.from) < change.count ? 'Too few ' + change.from + ' units' : '';
  }

  function give(directive, upgrade = null) {
    if (obstacle(directive, upgrade)) return;
    state.directives -= costOf(directive);
    state.used.push(directive.id);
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

  /** What the game does as Armaments Minister: save up for directives, and give what it can. Returns sentences. */
  function actAsMinister() {
    const points = [...getPoints()];
    const wanted = getOpenDirectives().length ? 2 : 0;
    while (points[DIRECTIVES] < wanted) {
      const most = points.reduce((best, n, i) => (i < DIRECTIVES && n > points[best] ? i : best), 0);
      if (!points[most]) break;
      points[most]--;
      points[DIRECTIVES]++;
    }
    if (!wanted) {
      points[0] += points[DIRECTIVES];
      points[DIRECTIVES] = 0;
    }
    commit(points);
    const news = [];
    for (const directive of getOpenDirectives()) {
      const choices = directive.upgrades ? directive.upgrades.map((u, i) => i) : [null];
      const upgrade = choices.find((i) => !obstacle(directive, i));
      if (upgrade === undefined) continue;
      give(directive, upgrade);
      news.push('The Armaments Minister has ordered ' + directive.name + '.');
    }
    return news;
  }

  // --- The army --------------------------------------------------------------

  const strengthOf = (units) => sum(units.map((n, i) => n * CONTENT.weights[i]));
  const unitsText = (units) => CONTENT.qualities.map((quality, i) => [units[i], quality]).filter(([count]) => count > 0)
    .map((part) => part.join(' ')).join(', ');

  /** Sends units from the force pool to an army. They are there when the next season begins. */
  function assign(army, units) {
    if (!sum(units) || units.some((n, i) => n < 0 || n > state.pool[i])) return;
    units.forEach((n, i) => { state.pool[i] -= n; });
    state.transfers.push({ army: army.name, units: [...units] });
  }

  function arrive({ army: name, units }) {
    const army = getArmies().find((a) => a.name === name);
    units.forEach((n, i) => { army.units[i] += n; });
    return unitsText(units) + (sum(units) === 1 ? ' unit' : ' units') + ' joined the ' + name + '.';
  }

  /** Ends the season. Returns sentences about what has happened. */
  function endSeason() {
    const isMinister = player.office === MINISTER;
    const news = state.transfers.map(arrive);
    state.transfers = [];
    const income = collect(); // if nothing was committed, production went on as before
    state.turn++;
    state.isCommitted = false;
    state.isPaid = false;
    if (income && isMinister) news.push('You received ' + income + ' production ' + (income === 1 ? 'directive.' : 'directives.'));
    for (const project of state.projects) project.left--;
    const done = state.projects.filter((p) => p.left <= 0);
    state.projects = state.projects.filter((p) => p.left > 0);
    news.push(...done.map(finish));
    if (!isMinister) news.push(...actAsMinister());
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
    state.isPaid = Boolean(kept?.isPaid);
    if (state.isCommitted) collect(); // campaigns from before V0.12.1 were paid at the end of the season
    if (areCounts(kept?.pool, state.pool.length)) state.pool = kept.pool;
    if (Array.isArray(kept?.used)) state.used = kept.used.filter(directiveOf);
    if (Array.isArray(kept?.projects)) state.projects = kept.projects.filter((p) => directiveOf(p?.id) && p.left > 0);
    if (Array.isArray(kept?.transfers)) {
      state.transfers = kept.transfers.filter((t) => areCounts(t?.units, state.pool.length) && getArmies().some((a) => a.name === t.army));
    }
    for (const name of Object.keys(state.generals)) {
      const { favor, command, cards } = kept?.generals?.[name] || {};
      if ([favor, command, cards].every(isCount)) state.generals[name] = { favor, command, cards };
    }
  }

  Object.assign(window.GAME, {
    campaign: {
      state, join, open, yearOf, seasonOf, endSeason, getSave, restore, getPoints, commit,
      getDirectives, getOpenDirectives, directiveOf, expansionOf, costOf, obstacle, give,
      getArmies, strengthOf, unitsText, assign
    }
  });
})();

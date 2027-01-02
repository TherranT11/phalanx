/*
 * The rules of the campaign: the seasons, and for each great power its production, directives, units,
 * generals and foreign ambitions. The game holds every office that the player does not.
 * Nothing here draws; the windows in ui ask for what they show, and call these to act.
 */
(() => {
  const { CONTENT, armies, nations, provinces, protect, cede, refreshOverview } = window.GAME;

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const MINISTER = 'Armaments Minister';
  const STAFF = 'Chief of Staff of the Army';
  const FOREIGN = 'Foreign Minister';
  const FAVOR = [1, 7]; // the least and the most that a general can start with
  const COMMAND = [1, 3];
  const MOST = 20; // directives of a sort that can be kept
  const SUCCESS = 4; // what the die must reach for an ambition
  const LIMITS = { morale: [0, 20], stability: [1, 8], resources: [0, 20], manpower: [0, 20] }; // of the statistics that can change
  const EVENTS = 200; // events that are remembered
  const HASTE = 0.5; // how likely another power is to give a directive in a season when it can
  const PRODUCTION = CONTENT.production.kinds.indexOf('Production Directives');
  const POLITICAL = CONTENT.production.kinds.indexOf('Political Directives');
  const USUAL = structuredClone(CONTENT.production.points); // how each power divides production in 1900
  const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
  const rank = (quality) => CONTENT.qualities.indexOf(quality);
  const between = ([least, most]) => least + Math.floor(Math.random() * (most - least + 1));

  const state = {
    turn: 0, // seasons since the start
    events: [] // what the world has heard, newest first: { turn, nation (its id), text }
  };
  const makeRealm = (nation) => ({
    nation,
    isCommitted: false, // whether production is locked until the next season
    isPaid: false, // whether this season's directives have been received
    directives: 0, // production directives to spend
    political: 0, // political directives to spend
    pool: CONTENT.qualities.map(() => 0), // the force pool: trained units that are in no army yet
    used: [], // the ids of directives that have been given, and so are gone
    projects: [], // directives under way: { id, upgrade (its place in `upgrades`), left (seasons) }
    transfers: [], // units on their way from the pool: { army (its name), units }
    generals: Object.fromEntries(armies.filter((a) => a.nation === nation).map(({ name }) => {
      const command = between(COMMAND);
      return [name, { favor: between(FAVOR), command, cards: command }]; // cards: battle cards in hand
    })),
    fulfilled: [] // foreign ambitions that have come true: { id, turn }
  });
  const realms = CONTENT.campaign.powers.map((id) => makeRealm(nations.find((n) => n.id === id)));

  let player = null; // { nation, person, office }
  const join = (who) => { player = who; };
  /** The realm of the player. */
  const mine = () => realms.find((r) => r.nation === player.nation);
  const isPlayer = (realm, office) => realm === mine() && player.office === office;

  const yearOf = (turn) => CONTENT.production.year + Math.floor(turn / SEASONS.length);
  const seasonOf = (turn) => SEASONS[turn % SEASONS.length] + ', ' + yearOf(turn);
  const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');

  /** Tells the world what a nation has done. */
  function announce({ nation }, text) {
    const name = nation.short.endsWith('Empire') ? 'the ' + nation.short : nation.short;
    state.events.unshift({ turn: state.turn, nation: nation.id, text: 'The nation of ' + name + ' ' + text });
    state.events.length = Math.min(state.events.length, EVENTS);
  }

  // --- Production ------------------------------------------------------------

  const pointsOf = ({ nation }) => CONTENT.production.points[nation.id];

  function commit(realm, points) {
    CONTENT.production.points[realm.nation.id] = [...points];
    realm.isCommitted = true;
    collect(realm);
  }

  /** Receives the directives of this season, once. Returns how many: [production, political]. */
  function collect(realm) {
    if (realm.isPaid) return [0, 0];
    const points = pointsOf(realm);
    const income = [Math.min(points[PRODUCTION], MOST - realm.directives), Math.min(points[POLITICAL], MOST - realm.political)];
    realm.directives += income[0];
    realm.political += income[1];
    realm.isPaid = true;
    return income;
  }

  // --- Directives ------------------------------------------------------------

  const getDirectives = () => CONTENT.directives[MINISTER];
  const directiveOf = (id) => getDirectives().find((d) => d.id === id);
  const openDirectives = (realm) => getDirectives().filter((d) => !realm.used.includes(d.id));
  const armiesOf = ({ nation }) => armies.filter((a) => a.nation === nation);
  /** The units of a realm, in its armies, its pool and between them, as lists that can be changed. */
  const forces = (realm) => [...armiesOf(realm).map((a) => a.units), realm.pool, ...realm.transfers.map((t) => t.units)];
  const expansionOf = ({ nation }, { adds }) => Math.max(1, Math.floor(nation.provinces.length / adds.perProvinces));
  const costOf = ({ nation }, { cost, small }) => (small && nation.provinces.length <= small.provinces ? small.cost : cost);

  /** How many units of a quality can still be upgraded: those not promised to a project already. */
  function free(realm, quality) {
    const promised = realm.projects.map(({ id, upgrade }) => directiveOf(id).upgrades?.[upgrade]).filter((u) => u?.from === quality);
    return sum(forces(realm).map((units) => units[rank(quality)])) - sum(promised.map((u) => u.count));
  }

  /** Why a directive cannot be given now, or '' if it can. */
  function obstacle(realm, directive, upgrade) {
    if (realm.used.includes(directive.id)) return 'Given already';
    if (realm.directives < costOf(realm, directive)) return 'Not enough production directives';
    const change = directive.upgrades?.[upgrade];
    return change && free(realm, change.from) < change.count ? 'Too few ' + change.from + ' units' : '';
  }

  function give(realm, directive, upgrade = null) {
    if (obstacle(realm, directive, upgrade)) return;
    realm.directives -= costOf(realm, directive);
    realm.used.push(directive.id);
    realm.projects.push({ id: directive.id, upgrade, left: directive.seasons });
    announce(realm, 'has chosen ' + directive.name + '!');
  }

  /** Does what a directive promised. Returns a sentence about it. */
  function finish(realm, { id, upgrade }) {
    const directive = directiveOf(id);
    if (directive.adds) {
      const count = expansionOf(realm, directive);
      realm.pool[rank(directive.adds.quality)] += count;
      return directive.name + ': ' + plural(count, directive.adds.quality + ' unit') + ' joined the Force Pool.';
    }
    const { count, from, to } = directive.upgrades[upgrade];
    for (let i = 0; i < count; i++) {
      // One at a time, from wherever there are most of them
      const units = forces(realm).reduce((a, b) => (b[rank(from)] > a[rank(from)] ? b : a));
      units[rank(from)]--;
      units[rank(to)]++;
    }
    return directive.name + ': ' + count + ' ' + from + ' units are now ' + to + '.';
  }

  // --- The army --------------------------------------------------------------

  const strengthOf = (units) => sum(units.map((n, i) => n * CONTENT.weights[i]));
  const unitsText = (units) => CONTENT.qualities.map((quality, i) => [units[i], quality]).filter(([count]) => count > 0)
    .map((part) => part.join(' ')).join(', ');

  /** Sends units from the force pool to an army. They are there when the next season begins. */
  function assign(realm, army, units) {
    if (!sum(units) || units.some((n, i) => n < 0 || n > realm.pool[i])) return;
    realm.transfers.push({ army: army.name, units: [...units] });
    realm.pool = realm.pool.map((n, i) => n - units[i]);
  }

  function arrive(realm, { army: name, units }) {
    const army = armiesOf(realm).find((a) => a.name === name);
    units.forEach((n, i) => { army.units[i] += n; });
    return unitsText(units) + (sum(units) === 1 ? ' unit' : ' units') + ' joined the ' + name + '.';
  }

  // --- Foreign ambitions -----------------------------------------------------

  const nationOf = (id) => nations.find((n) => n.id === id);
  const ambitionsOf = (realm) => CONTENT.ambitions[realm.nation.id] || [];
  const hasFulfilled = (realm, id) => realm.fulfilled.some((f) => f.id === id);
  const openAmbitions = (realm) => ambitionsOf(realm).filter((a) => !hasFulfilled(realm, a.id));
  const fulfilledAmbitions = (realm) => ambitionsOf(realm).filter((a) => hasFulfilled(realm, a.id));

  /** Whether a bonus applies now. */
  function applies({ nation, stabilityBelow, industryFrom, from, before, allies, fulfilled }) {
    const year = yearOf(state.turn);
    if (from) return year >= from;
    if (before) return year < before;
    if (allies) return CONTENT.alliances.some((a) => allies.every((id) => a.members.includes(id)));
    if (fulfilled) return hasFulfilled(realms.find((r) => r.nation.id === fulfilled[0]), fulfilled[1]);
    const { stability, industry } = CONTENT.statistics[nation];
    return stabilityBelow ? stability < stabilityBelow : industry >= industryFrom;
  }
  const bonusOf = ({ bonuses }) => bonuses.filter(applies).length;

  /** Changes the world as a fulfilled ambition says. */
  function applyEffects({ effects }, turn) {
    for (const effect of effects) {
      const { add, ally, members, renew, protect: weak, by, provinces: names, to } = effect;
      if (add) {
        const statistics = CONTENT.statistics[add];
        for (const [statistic, [least, most]] of Object.entries(LIMITS)) {
          statistics[statistic] = Math.max(least, Math.min(most, statistics[statistic] + (effect[statistic] || 0)));
        }
      }
      if (ally) CONTENT.alliances.push({ name: ally, year: yearOf(turn), members });
      if (renew) CONTENT.alliances.find((a) => a.name === renew).renewed = yearOf(turn);
      if (weak) protect(nationOf(weak), nationOf(by));
      if (names) provinces.filter((v) => names.includes(v.name)).forEach((v) => cede(v, nationOf(to)));
      if (weak || names) refreshOverview();
    }
  }

  const LABELS = { morale: 'Morale', stability: 'Stability', resources: 'Natural Resources', manpower: 'Manpower' };
  /** What an ambition changes, in words. */
  const effectsText = ({ effects }) => effects.map((effect) => {
    const { add, ally, members, renew, protect: weak, by, provinces: names, to } = effect;
    if (ally) return 'New alliance: ' + ally + ' (' + members.map((id) => nationOf(id).short).join(', ') + ').';
    if (renew) return renew + ' renewed.';
    if (weak) return nationOf(weak).short + ' comes under ' + nationOf(by).short + '.';
    if (names) return names.join(' and ') + ' go to ' + nationOf(to).short + '.';
    return nationOf(add).short + ': ' + Object.keys(LABELS).filter((s) => effect[s])
      .map((s) => (effect[s] > 0 ? '+' : '−') + Math.abs(effect[s]) + ' ' + LABELS[s]).join(', ') + '.';
  }).join(' ');

  /** Tries to fulfil an ambition. Returns { roll, bonus, isSuccess }, or null if there are too few political directives. */
  function attempt(realm, ambition) {
    if (realm.political < ambition.cost || hasFulfilled(realm, ambition.id)) return null;
    realm.political -= ambition.cost;
    const roll = between([1, 6]);
    const bonus = bonusOf(ambition);
    const isSuccess = roll + bonus >= SUCCESS;
    if (isSuccess) {
      realm.fulfilled.push({ id: ambition.id, turn: state.turn });
      applyEffects(ambition, state.turn);
    }
    announce(realm, isSuccess ? ambition.fulfilled + ' ' + effectsText(ambition) : ambition.failed);
    return { roll, bonus, isSuccess };
  }

  // --- What the game does in the offices that the player does not hold --------

  /** Divides production so that directives can be saved up for, and gives what can be given. Returns sentences. */
  function actAsMinister(realm) {
    const points = [...USUAL[realm.nation.id]];
    const raise = (kind, wanted) => {
      while (points[kind] < wanted) {
        const most = points.reduce((best, n, i) => (i < PRODUCTION && n > points[best] ? i : best), 0);
        if (!points[most]) break;
        points[most]--;
        points[kind]++;
      }
    };
    const serves = isPlayer(realm, FOREIGN); // whether the player waits for political directives
    if (openAmbitions(realm).some((a) => serves || realm.political < a.cost)) raise(POLITICAL, serves ? 2 : 1);
    if (openDirectives(realm).length) raise(PRODUCTION, serves ? 1 : 2);
    commit(realm, points);

    const news = [];
    if (serves && points[POLITICAL]) news.push('The Armaments Minister has granted you ' + plural(points[POLITICAL], 'political directive') + '.');
    for (const directive of openDirectives(realm)) {
      const choices = directive.upgrades ? directive.upgrades.map((u, i) => i) : [null];
      const upgrade = choices.find((i) => !obstacle(realm, directive, i));
      if (upgrade === undefined || (realm !== mine() && Math.random() > HASTE)) continue;
      give(realm, directive, upgrade);
      news.push('The Armaments Minister has ordered ' + directive.name + '.');
    }
    return news;
  }

  /** Sends everything in the force pool to the weakest army. */
  function actAsStaff(realm) {
    const [weakest] = armiesOf(realm).sort((a, b) => strengthOf(a.units) - strengthOf(b.units));
    if (weakest) assign(realm, weakest, realm.pool);
  }

  /** Tries an ambition once its time has come: when its bonuses apply, save those that come and go by themselves. Returns sentences. */
  function actAsForeignMinister(realm) {
    const ambition = openAmbitions(realm).find((a) => realm.political >= a.cost && a.bonuses.every((b) => b.stabilityBelow || b.before || applies(b)));
    if (!ambition || (realm !== mine() && Math.random() > HASTE)) return [];
    return ['The Foreign Minister ' + (attempt(realm, ambition).isSuccess ? ambition.fulfilled : ambition.failed)];
  }

  // --- Seasons ---------------------------------------------------------------

  /** Begins a new campaign, for the player who has joined. */
  function open() {
    for (const realm of realms) if (!isPlayer(realm, MINISTER)) actAsMinister(realm);
  }

  /** Ends the season for a realm, before the next one comes. Returns sentences. */
  function closeSeason(realm) {
    if (!isPlayer(realm, STAFF)) actAsStaff(realm);
    const news = realm.transfers.map((transfer) => arrive(realm, transfer));
    realm.transfers = [];
    const [production, political] = collect(realm); // if nothing was committed, production went on as before
    if (production && isPlayer(realm, MINISTER)) news.push('You received ' + plural(production, 'production directive') + '.');
    if (political && isPlayer(realm, FOREIGN)) news.push('You received ' + plural(political, 'political directive') + '.');
    realm.isCommitted = false;
    realm.isPaid = false;
    return news;
  }

  /** Begins a season for a realm. Returns sentences. */
  function openSeason(realm) {
    for (const project of realm.projects) project.left--;
    const done = realm.projects.filter((p) => p.left <= 0);
    realm.projects = realm.projects.filter((p) => p.left > 0);
    return [
      ...done.map((project) => finish(realm, project)),
      ...(isPlayer(realm, MINISTER) ? [] : actAsMinister(realm)),
      ...(isPlayer(realm, FOREIGN) ? [] : actAsForeignMinister(realm))
    ];
  }

  /** Ends the season. Returns sentences about what has happened in the player's nation. */
  function endSeason() {
    const before = realms.map(closeSeason);
    state.turn++;
    const after = realms.map(openSeason);
    const i = realms.indexOf(mine());
    return [...before[i], ...after[i]];
  }

  // --- Saving ----------------------------------------------------------------

  const getSave = () => ({
    ...state,
    realms: Object.fromEntries(realms.map(({ nation, ...realm }) => [nation.id, { ...realm, points: CONTENT.production.points[nation.id] }]))
  });

  const isCount = (n) => Number.isInteger(n) && n >= 0;
  const areCounts = (list, length) => Array.isArray(list) && list.length === length && list.every(isCount);

  /** Takes up a saved realm. Whatever does not fit the game any more is left as it is. */
  function restoreRealm(realm, kept) {
    const { id } = realm.nation;
    if (areCounts(kept.points, CONTENT.production.kinds.length) && sum(kept.points) === CONTENT.statistics[id].industry) {
      CONTENT.production.points[id] = kept.points;
      realm.isCommitted = Boolean(kept.isCommitted);
    }
    if (isCount(kept.directives)) realm.directives = kept.directives;
    if (isCount(kept.political)) realm.political = kept.political;
    realm.isPaid = Boolean(kept.isPaid);
    if (realm.isCommitted) collect(realm); // campaigns from before V0.12.1 were paid at the end of the season
    if (areCounts(kept.pool, realm.pool.length)) realm.pool = kept.pool;
    if (Array.isArray(kept.used)) realm.used = kept.used.filter(directiveOf);
    if (Array.isArray(kept.fulfilled)) {
      // Before V0.14.0 only the ids were kept
      const done = kept.fulfilled.map((f) => (typeof f === 'string' ? { id: f, turn: state.turn } : f));
      realm.fulfilled = done.filter((f) => isCount(f?.turn) && ambitionsOf(realm).some((a) => a.id === f.id));
    }
    if (Array.isArray(kept.projects)) realm.projects = kept.projects.filter((p) => directiveOf(p?.id) && p.left > 0);
    if (Array.isArray(kept.transfers)) {
      realm.transfers = kept.transfers.filter((t) => areCounts(t?.units, realm.pool.length) && armiesOf(realm).some((a) => a.name === t.army));
    }
    for (const name of Object.keys(realm.generals)) {
      const { favor, command, cards } = kept.generals?.[name] || {};
      if ([favor, command, cards].every(isCount)) realm.generals[name] = { favor, command, cards };
    }
  }

  /** Takes up a saved campaign. Those from before V0.13.0 kept the realm of the player only. */
  function restore(kept) {
    if (isCount(kept?.turn)) state.turn = kept.turn;
    if (Array.isArray(kept?.events)) state.events = kept.events.filter((e) => isCount(e?.turn) && realms.some((r) => r.nation.id === e.nation));
    for (const realm of realms) {
      const old = kept?.realms ? kept.realms[realm.nation.id] : realm === mine() && kept;
      if (old) restoreRealm(realm, old);
    }
    // What ambitions have changed is not saved: it follows from them
    realms.flatMap((realm) => realm.fulfilled.map(({ id, turn }) => ({ turn, ambition: ambitionsOf(realm).find((a) => a.id === id) })))
      .sort((a, b) => a.turn - b.turn).forEach(({ ambition, turn }) => applyEffects(ambition, turn));
  }

  // What the windows do is always for the player's realm
  const forPlayer = (act) => (...details) => act(mine(), ...details);
  Object.assign(window.GAME, {
    campaign: {
      state, join, mine, open, yearOf, seasonOf, endSeason, getSave, restore, directiveOf, strengthOf, unitsText, applies, bonusOf, effectsText, SUCCESS,
      ...Object.fromEntries(Object.entries({
        getPoints: pointsOf, commit, getOpenDirectives: openDirectives, expansionOf, costOf, obstacle, give,
        getArmies: armiesOf, assign, getOpenAmbitions: openAmbitions, getFulfilledAmbitions: fulfilledAmbitions, attempt
      }).map(([name, act]) => [name, forPlayer(act)]))
    }
  });
})();

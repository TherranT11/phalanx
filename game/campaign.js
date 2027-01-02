/*
 * The rules of the campaign: the seasons, and for each great power its production, directives, units,
 * generals, foreign ambitions and readiness for war. The game holds every office that the player does not.
 * Nothing here draws; the windows in ui ask for what they show, and call these to act.
 */
(() => {
  const { CONTENT, armies, nations, provinces, protect, cede, refreshOverview, restArmies, freeTrains, makeWars, newNavy, drawCard, makeNavies, makeSeaWar, makePeaceTalks, makePorte } = window.GAME;

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const MINISTER = 'Armaments Minister';
  const EMPEROR = 'Head of State';
  const HEAD = 'Head of the Army';
  const PREMIER = 'Head of Government';
  const STAFF = 'Chief of Staff of the Army';
  const FOREIGN = 'Foreign Minister';
  const ADMIRAL = 'Head of the Navy';
  const TROUBLE = 3; // stability at which the game sends the head of state on a tour
  const DRAFT = 0.6; // the game calls up a class each spring, while it has more than this part of its first manpower
  const FAVOR = [1, 7]; // the least and the most that a general can start with
  const COMMAND = [1, 3];
  const MOST = 20; // directives of a sort that can be kept
  const SUCCESS = 4; // what the die must reach for an ambition
  const AHEAD = 2; // years in which the Foreign Minister sees an ambition coming
  const SETBACK = 2; // seasons before an ambition can be tried again after a failure
  const LIMITS = { morale: [0, 20], stability: [1, 8], industry: [0, 20], resources: [0, 20], manpower: [0, 20] }; // of the statistics that can change
  const LABELS = { morale: 'Morale', stability: 'Stability', industry: 'Industrial Production', resources: 'Natural Resources', manpower: 'Manpower' };
  const EVENTS = 200; // events that are remembered
  const FIRM = 3; // points that a minister gives to what the head of state has asked for
  const HASTE = 0.5; // how likely another power is to give a directive in a season when it can
  const TRAINING = CONTENT.production.kinds.indexOf('Armed Forces Training');
  const SUPPLY = CONTENT.production.kinds.indexOf('Logistics & Supply');
  const HEAVY = CONTENT.production.kinds.indexOf('Heavy Industry');
  const CONSUMER = CONTENT.production.kinds.indexOf('Consumer Goods');
  const PRODUCTION = CONTENT.production.kinds.indexOf('Production Directives');
  const POLITICAL = CONTENT.production.kinds.indexOf('Political Directives');
  const MILITARY = CONTENT.production.kinds.indexOf('Military Directives');
  const SHIPS = CONTENT.production.kinds.indexOf('Shipbuilding');
  const USUAL = structuredClone(CONTENT.production.points); // how each power divides production in 1900
  const MANPOWER = Object.fromEntries(Object.entries(CONTENT.statistics).map(([id, s]) => [id, s.manpower])); // in 1900
  const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
  const rank = (quality) => CONTENT.qualities.indexOf(quality);
  const between = ([least, most]) => least + Math.floor(Math.random() * (most - least + 1));

  const state = {
    happened: [], // world events so far: { id, turn }
    answers: {}, // how nations have answered world events: { event: { nation: the id of the choice } }
    unread: [], // the ids of those that the player has not acknowledged
    broken: [], // alliances that nations had to leave: { alliance, member }
    turn: 0, // seasons since the start
    events: [] // what the world has heard, newest first: { turn, nation (its id), text, kind (war or alliance, if it is about one) }
  };
  const makeRealm = (nation) => ({
    nation,
    isCommitted: false, // whether production is locked until the next season
    isSettled: false, // whether production has ever been committed: from then on it changes only step by step
    isPaid: false, // whether this season's directives have been received
    directives: 0, // production directives to spend
    political: 0, // political directives to spend
    military: 0, // military directives to spend
    favor: CONTENT.production.advice.start, // that the Armaments Minister enjoys
    advice: null, // what the player is advised to produce, as Armaments Minister: { from (an office), kind, points }
    heavy: 0, // points of heavy industry towards the next point of industrial production
    pool: CONTENT.qualities.map(() => 0), // the force pool: trained units that are in no army yet
    used: [], // the ids of directives that have been given, and so are gone
    projects: [], // directives under way: { id, upgrade (its place in `upgrades`), left (seasons) }
    transfers: [], // units on their way from the pool: { army (its name), units }
    generals: Object.fromEntries(armies.filter((a) => a.nation === nation).map(({ name }) => {
      const command = between(COMMAND);
      return [name, { favor: between(FAVOR), command, hand: Array.from({ length: command }, () => drawCard(between)) }]; // hand: battle cards. `play`, if given: the one for the next battle, or 0 for none
    })),
    petition: null, // the terms of peace that wait for the head of state: { enemy, terms }
    request: null, // what another Foreign Minister asks ours to approve: { from, id (of their ambition), until (the last turn to answer) }
    offer: null, // those that an enemy proposes: { from, terms }
    rejected: null, // when the head of state last rejected a petition
    blockades: 0, // Consumer Goods that blockades took last season
    hasMoved: false, // whether readiness has changed this season
    plan: null, // the war plan that is ready: { id, left (seasons) }
    planning: null, // the one being prepared: { id, left (seasons) }
    readiness: 0, // place in the list of data/war-office.js, from peace to mobilized
    moods: (CONTENT.parliament.nations[nation.id]?.peoples || []).map((p) => p.mood), // of the peoples, in the order of data/parliament.js
    prestige: CONTENT.crown.prestige.start, // of the head of state
    loyalty: Object.fromEntries(Object.entries(CONTENT.crown.nations[nation.id]?.ministers || {}).map(([office, m]) => [office, m.loyalty])),
    ministers: {}, // by office: the id of who has replaced the minister of 1900
    councils: {}, // by office: the priority that the head of state has set: { id, left (seasons) }
    visit: '', // the power that the head of state has won over
    matter: '', // the id of what is on their desk
    matters: [], // what has been there: { id, turn }
    hasDecreed: false, // whether the head of state has given a decree this season
    navy: newNavy(nation.id, between),
    porte: porteRules.isPorte({ nation }) ? porteRules.newPorte() : null, // gold, debt and the suspicion of the Sultan, where a Grand Vizier governs
    laws: [], // bills that have passed: { id, turn }
    hasVoted: false, // whether parliament has dealt with a bill this season
    setbacks: {}, // by the id of an ambition that has failed: the turn from which it can be tried again
    failures: [], // attempts at foreign ambitions that have failed: { id, turn }
    fulfilled: [] // foreign ambitions that have come true: { id, turn }
  });
  const porteRules = makePorte({
    state, between,
    change: (...details) => change(...details),
    gain: (...details) => gain(...details),
    gainsText: (effects) => gainsText(effects),
    announce: (...details) => announce(...details),
    openBills: (realm) => openBills(realm),
    bearableBills: (realm) => bearableBills(realm),
    enact: (...details) => enact(...details),
    needOf: (...details) => needOf(...details),
    sway: (...details) => sway(...details),
    nameOf: (realm, people) => peopleOf(realm).find((p) => p.id === people).name,
    yearOf: (turn) => yearOf(turn),
    moodOf: (...details) => moodOf(...details),
    appoint: (realm, office, id) => { if (!isPlayer(realm, office)) seat(realm, office, id); }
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
  function announce({ nation }, text, kind) {
    const name = nation.short.endsWith('Empire') ? 'the ' + nation.short : nation.short;
    state.events.unshift({ turn: state.turn, nation: nation.id, text: 'The nation of ' + name + ' ' + text, ...(kind ? { kind } : {}) });
    state.events.length = Math.min(state.events.length, EVENTS);
  }

  // --- World events ----------------------------------------------------------

  const worldEventOf = (id) => CONTENT.worldEvents.find((e) => e.id === id);
  const hasHappened = (id) => state.happened.some((e) => e.id === id);
  /** What an event changes for its nation, in words. */
  const eventText = ({ effects: { government, ...statistics } }) => [
    ...Object.entries(statistics).map(([key, by]) => (by > 0 ? '+' : '−') + Math.abs(by) + ' ' + LABELS[key]), ...(government ? ['now a ' + government] : [])].join(', ');
  const reform = ({ nation, effects }) => { if (effects.government) CONTENT.statistics[nation].government = effects.government; };
  /** What one's own nation can answer to an event: { office, choices }, or undefined. */
  const responsesOf = ({ nation }, event) => event.responses?.[nation.id];
  const answerOf = (realm, event) => responsesOf(realm, event)?.choices.find((c) => c.id === state.answers[event.id]?.[realm.nation.id]) || null;
  const PURSES = { political: 'Political Directive', prestige: 'Prestige', gold: 'Gold' };
  const purseOf = (realm, kind) => (kind === 'gold' ? realm.porte : realm)[kind];
  const costText = ({ cost = {} }) => Object.entries(cost).map(([kind, n]) => (kind === 'political' ? plural(n, PURSES[kind]) : n + ' ' + PURSES[kind])).join(', ') || 'Free';
  /** Why a choice cannot be paid for, or ''. */
  const responseObstacle = (realm, { cost = {} }) => Object.entries(cost).filter(([kind, n]) => purseOf(realm, kind) < n).map(([kind]) => 'Not enough ' + PURSES[kind] + (kind === 'political' ? 's' : ''))[0] || '';
  /** What a choice brings, in words. */
  const responseText = (event, { effects, target, notes }) => [gainsText({ ...effects, favor: 0 }), target && nationOf(event.nation).short + ': ' + eventText({ effects: target }) + '.', notes].filter(Boolean).join(' ') || 'Nothing changes.';
  /** Answers an event for a nation. */
  function respond(realm, event, id) {
    const choice = responsesOf(realm, event).choices.find((c) => c.id === id);
    if (answerOf(realm, event) || responseObstacle(realm, choice)) return;
    (state.answers[event.id] ||= {})[realm.nation.id] = id;
    for (const [kind, n] of Object.entries(choice.cost || {})) {
      if (kind === 'prestige') changePrestige(realm, -n);
      else if (kind === 'gold') porteRules.add(realm, kind, -n);
      else realm[kind] -= n;
    }
    gain(realm, choice.effects);
    for (const [statistic, by] of Object.entries(choice.target || {})) change(event.nation, statistic, by);
    if (choice.early && !porteRules.isFree(realm)) realm.porte.early += choice.early;
    announce(realm, choice.told);
  }
  /** Whether the player has to answer an event. */
  const awaitsAnswer = (realm, event) => Boolean(responsesOf(realm, event)) && isPlayer(realm, responsesOf(realm, event).office) && !answerOf(realm, event);
  /** The events of this season that the player can still answer. */
  const openEvents = (realm) => state.happened.filter((e) => e.turn === state.turn).map((e) => worldEventOf(e.id)).filter((event) => awaitsAnswer(realm, event));
  /** The other nations answer, and so do the offices that the player does not hold. */
  function hearWorld(event) {
    for (const realm of realms) {
      const open = responsesOf(realm, event);
      if (!open || !realm.nation.provinces.length || awaitsAnswer(realm, event)) continue;
      respond(realm, event, open.game.find((id) => !responseObstacle(realm, open.choices.find((c) => c.id === id))));
    }
    for (const { nation, told, changes } of event.others || []) {
      if (!nationOf(nation).provinces.length) continue;
      for (const [id, statistics] of Object.entries(changes)) for (const [statistic, by] of Object.entries(statistics)) change(id, statistic, by);
      announce({ nation: nationOf(nation) }, told);
    }
  }
  /** What the player has not answered when the season ends gets the free answer. Returns sentences. */
  function closeWorld() {
    state.unread = [];
    return openEvents(mine()).map((event) => {
      const { id, name } = responsesOf(mine(), event).choices.at(-1);
      respond(mine(), event, id);
      return event.name + ': you gave no answer, and so it is: ' + name + '.';
    });
  }

  /** What happens in the world this season. */
  function runWorld() {
    for (const event of CONTENT.worldEvents) {
      const nation = nationOf(event.nation);
      if (yearOf(state.turn) !== event.year || state.turn % SEASONS.length !== event.season || hasHappened(event.id) || !nation.provinces.length) continue;
      state.happened.push({ id: event.id, turn: state.turn });
      state.unread.push(event.id);
      for (const statistic of Object.keys(LABELS)) change(event.nation, statistic, event.effects[statistic] || 0);
      reform(event);
      announce({ nation }, event.told);
    }
  }
  /** The world event that the player has to see next, or null. */
  const nextEvent = () => worldEventOf(state.unread[0]) || null;
  const acknowledge = () => { state.unread.shift(); };

  // --- War -------------------------------------------------------------------

  /** Whether the player leads the armies of a nation. */
  const isLed = (nation) => player?.office === HEAD && player.nation === nation;
  const canLead = (army) => isLed(army.nation);
  const warfare = makeWars({
    state, realms, announce: (who, text) => announce(who, text, 'war'), between, yearOf, isLed,
    gunsFor: (...details) => navies.gunsFor(...details),
    coastsOf: (province) => navies.coastsOf(province),
    isFortress: (id) => navies.hasFortress(id),
    commands: (id, enemy, sea) => navies.leadOver(realms.find((r) => r.nation.id === id), enemy, sea) >= CONTENT.navy.superiority,
    seasOf: (realm) => new Set(realm.navy.fleets.filter((f) => navies.fleetStrength(realm, f)).map((f) => f.sea)),
    change: (...details) => change(...details),
    strengthOf: (units) => strengthOf(units),
    gain: (army, count) => { army.units[rank('Conscript')] += count; },
    dictate: (...details) => talks.dictate(...details),
    onVictory: (winner, loser) => {
      for (const [id, by] of [[winner, CONTENT.porte.revolution.victory], [loser, CONTENT.porte.revolution.defeat]]) {
        const realm = realms.find((r) => r.nation.id === id);
        if (realm?.porte) porteRules.add(realm, 'revolution', by);
      }
    }
  });

  const talks = makePeaceTalks({
    state, realms, warfare, isPlayer, seasonOf,
    change: (...details) => change(...details),
    changePrestige: (...details) => changePrestige(...details),
    trim: (realm) => trim(realm),
    offices: { state: EMPEROR, foreign: FOREIGN }
  });

  /** Why the head of state cannot, or will not, begin a war now, or why the Foreign Minister cannot ask for peace, or '' if they can. */
  function warObstacle(realm, enemy) {
    const { war } = CONTENT;
    const isOurs = isPlayer(realm, EMPEROR);
    if (warfare.warOf(realm.nation.id, enemy)) return talks.obstacle(realm, enemy);
    if (realm.hasDecreed) return isOurs ? 'One decree each season' : 'The Head of State has given a decree already';
    if (realm.prestige < war.prestige) return isOurs ? 'Not enough Prestige' : 'The Head of State has too little Prestige';
    if (warfare.areAllies(realm.nation.id, enemy)) return 'They are our ally';
    return !isOurs && CONTENT.statistics[realm.nation.id].stability < war.calm ? 'The Head of State wants a Stability of ' + war.calm + ' first' : '';
  }
  /** What gives a nation the right to go to war with another, in words, or '' if nothing does. Who controls a nation answers for it. */
  function casusOf(realm, enemy) {
    const ours = realm.nation.id;
    const { seasons } = CONTENT.war.casus;
    const foes = [enemy, ...nations.filter((n) => n.under === enemy).map((n) => n.id), ...(nationOf(enemy).under ? [nationOf(enemy).under] : [])];
    const taken = provinces.find((v) => v.home === realm.nation && v.nation !== realm.nation && foes.includes(v.nation.id));
    if (taken) return nationOf(taken.nation.id).short + ' holds ' + taken.name + ', which is ours.';
    const ally = warfare.enemiesOf(enemy).find((id) => id !== ours && CONTENT.alliances.some((a) => a.members.includes(ours) && a.members.includes(id)));
    if (ally) return nationOf(enemy).short + ' is at war with ' + nationOf(ally).short + ', our ally.';
    const failed = realm.failures.filter((f) => state.turn - f.turn <= seasons).map((f) => ambitionsOf(realm).find((a) => a.id === f.id)).find((a) => a?.against?.includes(enemy));
    return failed ? 'They have defied us: ' + failed.name + '.' : '';
  }
  /** Begins a war, or asks for peace if there is one. Returns what has happened, in words. */
  function decideWar(realm, enemy) {
    if (warObstacle(realm, enemy)) return '';
    if (warfare.warOf(realm.nation.id, enemy)) return talks.ask(realm, enemy);
    const casus = casusOf(realm, enemy);
    const { stability } = CONTENT.war.casus;
    realm.hasDecreed = true;
    changePrestige(realm, -CONTENT.war.prestige);
    if (!casus) change(realm.nation.id, 'stability', -stability);
    warfare.declare(realm.nation.id, enemy);
    return nationOf(realm.nation.id).short + ' is at war with ' + nationOf(enemy).short + '.' + (casus ? '' : ' There was no casus belli: −' + stability + ' Stability.');
  }
  /** Chooses the card that a general plays in the next battle, 0 for none, or undefined to let them choose. */
  function playCard(realm, army, card) {
    const general = realm.generals[army];
    if (card === undefined) delete general.play;
    else if (!card || general.hand.includes(card)) general.play = card;
  }

  // --- Production ------------------------------------------------------------

  const pointsOf = ({ nation }) => CONTENT.production.points[nation.id];

  /** Takes points away where there are most, if there is no more industry for them. */
  function trim(realm, points = pointsOf(realm)) {
    while (sum(points) > CONTENT.statistics[realm.nation.id].industry) points[points.indexOf(Math.max(...points))]--;
  }

  /** The least and the most points that a kind of production can be given this season. */
  function limitsOf(realm, kind) {
    const { industry } = CONTENT.statistics[realm.nation.id];
    const { step } = CONTENT.production;
    const now = pointsOf(realm)[kind];
    return realm.isSettled ? [Math.max(0, now - step), Math.min(industry, now + step)] : [0, industry];
  }
  /** As near to the wanted points as the limits of this season allow. `first` is the kind that matters most, if there is one. */
  function approach(realm, wanted, first) {
    const limits = wanted.map((_, kind) => limitsOf(realm, kind));
    const points = wanted.map((n, kind) => Math.max(limits[kind][0], Math.min(limits[kind][1], n)));
    const missing = (kind) => wanted[kind] - points[kind] + (kind === first ? 100 : 0);
    const { industry } = CONTENT.statistics[realm.nation.id];
    const open = (bound) => points.map((_, kind) => kind).filter((kind) => points[kind] !== limits[kind][bound] && !isLocked(kind)).sort((a, b) => missing(b) - missing(a));
    while (sum(points) > industry) {
      const last = open(0).pop();
      if (last === undefined) break;
      points[last]--;
    }
    while (sum(points) < industry) {
      const [next] = open(1);
      if (next === undefined) break;
      points[next]++;
    }
    return points;
  }
  const isLocked = (kind) => CONTENT.production.unlocks[CONTENT.production.kinds[kind]] > yearOf(state.turn);

  /** What the other offices want from the Armaments Minister this season: { office, kind, points, purpose }. Without a kind, they want nothing. */
  function requestsOf(realm) {
    const now = pointsOf(realm);
    const isFighting = isAtWar(realm);
    const want = (office, kind, points, purpose) => ({ office, kind, points, purpose });
    const nothing = (office, purpose) => ({ office, purpose });
    const next = openAmbitions(realm).filter((a) => a.cost > realm.political && !waitOf(realm, a)).sort((a, b) => a.cost - b.cost)[0];
    return [
      moraleOf(realm) < COMFORT ? want(PREMIER, CONSUMER, Math.min(3, 1 + realm.blockades + (isFighting ? 1 : 0)), 'public Morale') : want(PREMIER, HEAVY, 1, 'new factories'),
      isFighting && !now[SUPPLY] ? want(HEAD, SUPPLY, 1, 'a train to the front')
        : canDraft(realm) ? want(HEAD, TRAINING, isFighting ? 2 : 1, isFighting ? 'men at the front' : 'fresh units') : nothing(HEAD, 'There are no men left to train.'),
      realm.military < directiveOf('callUp').cost ? want(STAFF, MILITARY, 1, 'war plans') : nothing(STAFF, 'The General Staff has directives enough.'),
      isFighting && realm.political < CONTENT.war.peace.directives ? want(FOREIGN, POLITICAL, 1, 'terms of peace')
        : consentObstacle(realm) ? want(FOREIGN, POLITICAL, 1, requestOf(realm).ambition.name)
        : next ? want(FOREIGN, POLITICAL, next.cost - realm.political > 2 ? 2 : 1, next.name) : nothing(FOREIGN, 'The Foreign Minister has directives enough.'),
      want(ADMIRAL, SHIPS, 1, 'warships')
    ];
  }
  /** Lets the head of state or of government take up one of the requests, for a player who is Armaments Minister. */
  function advise(realm) {
    const open = requestsOf(realm).filter((r) => r.kind !== undefined);
    const { kind, points } = open[between([0, open.length - 1])];
    const now = pointsOf(realm)[kind];
    // More than there is now, as far as one can go this season
    const wanted = Math.min(CONTENT.production.advice.most, Math.max(points, now + 1));
    const [least, most] = limitsOf(realm, kind);
    realm.advice = { from: [EMPEROR, PREMIER][between([0, 1])], kind, points: Math.max(1, least, Math.min(most, wanted)) };
  }
  function adviceOf(realm) {
    if (!isPlayer(realm, MINISTER)) return null;
    if (!realm.advice) advise(realm);
    return realm.advice;
  }
  /** What comes of the advice, at the end of the season. Returns sentences. */
  function heed(realm) {
    const advice = adviceOf(realm);
    if (!advice) return [];
    const { favor, chance } = CONTENT.production.advice;
    const { from, kind, points } = advice;
    realm.advice = null;
    const isHeeded = pointsOf(realm)[kind] >= points;
    const before = realm.favor;
    if (isHeeded) changeFavor(realm, favor);
    else if (Math.random() < chance) changeFavor(realm, -favor);
    const by = realm.favor - before;
    return ['The ' + from + (isHeeded ? ' is pleased with ' : ' has not got what was advised for ') + CONTENT.production.kinds[kind] + '. '
      + (by ? (by > 0 ? '+' : '−') + Math.abs(by) + ' Favor.' : isHeeded ? 'You could not be in higher Favor.' : 'You keep your Favor.')];
  }

  function commit(realm, points) {
    if (points.some((n, kind) => n < limitsOf(realm, kind)[0] || n > limitsOf(realm, kind)[1])) return;
    CONTENT.production.points[realm.nation.id] = [...points];
    realm.isCommitted = true;
    realm.isSettled = true;
    collect(realm);
  }

  /** Receives the directives of this season, once. Returns how many: [production, political, military]. */
  function collect(realm) {
    if (realm.isPaid) return [0, 0, 0];
    const points = pointsOf(realm);
    const income = [Math.min(points[PRODUCTION], MOST - realm.directives), Math.min(points[POLITICAL], MOST - realm.political),
      Math.min(points[MILITARY], MOST - realm.military)];
    realm.directives += income[0];
    realm.political += income[1]; // none at the start: they come as soon as the Armaments Minister commits
    realm.military += income[2];
    realm.isPaid = true;
    return income;
  }

  /** Changes a statistic of a nation, within its limits. */
  function change(id, statistic, by) {
    const [least, most] = LIMITS[statistic];
    const statistics = CONTENT.statistics[id];
    statistics[statistic] = Math.max(least, Math.min(most, statistics[statistic] + by));
  }

  const isAtWar = ({ nation }) => CONTENT.wars.some((w) => w.members.includes(nation.id));
  /** What a season of production brings: { units, morale, heavy (towards the next point), industry }. */
  function yieldOf(realm, points) {
    const { training, heavy, morale: rules } = CONTENT.production;
    const { manpower } = CONTENT.statistics[realm.nation.id];
    let goods = points[CONSUMER] - (isAtWar(realm) ? realm.blockades : 0);
    let morale = Math.min(0, goods); // what a blockade takes and nobody made, the people miss
    goods = Math.max(0, goods);
    for (const [count, gain] of rules[isAtWar(realm) ? 'war' : 'peace']) {
      morale += Math.floor(goods / count) * gain;
      goods %= count;
    }
    const made = realm.heavy + points[HEAVY];
    return { units: Math.min(points[TRAINING], Math.floor(manpower / training.manpower)), morale, heavy: made % heavy, industry: Math.floor(made / heavy) };
  }

  /** Adds points of heavy industry. Returns how much industrial production has grown. */
  function addHeavy(realm, points) {
    const { heavy } = CONTENT.production;
    const before = CONTENT.statistics[realm.nation.id].industry;
    const made = Math.max(0, realm.heavy + points);
    realm.heavy = made % heavy;
    change(realm.nation.id, 'industry', Math.floor(made / heavy));
    return CONTENT.statistics[realm.nation.id].industry - before;
  }

  /** Receives what a season of production has brought. Returns sentences. */
  function produce(realm) {
    const { id } = realm.nation;
    const { training, heavy } = CONTENT.production;
    const points = pointsOf(realm);
    const made = yieldOf(realm, points);
    const news = [];
    if (made.units) {
      realm.pool[rank(training.quality)] += made.units;
      change(id, 'manpower', -made.units * training.manpower);
      news.push('Armed Forces Training: ' + plural(made.units, training.quality + ' unit') + ' joined the Force Pool, for ' + made.units * training.manpower + ' Manpower.');
    } else if (points[TRAINING]) news.push('Armed Forces Training: there is no Manpower left to train.');
    const before = CONTENT.statistics[id].morale;
    change(id, 'morale', made.morale);
    const cheer = CONTENT.statistics[id].morale - before;
    if (cheer > 0) news.push('Consumer Goods: +' + cheer + ' Morale.');
    if (cheer < 0) news.push('The blockade leaves the shops empty: −' + -cheer + ' Morale. More Consumer Goods would make up for it.');
    const growth = addHeavy(realm, points[HEAVY]);
    if (growth) news.push('Heavy Industry: +' + growth + ' Industrial Production, for the ' + heavy + ' points added.'
      + (isPlayer(realm, MINISTER) ? ' There is a new point to allocate.' : ''));
    return news;
  }

  // --- Directives ------------------------------------------------------------

  const getDirectives = () => CONTENT.directives[MINISTER];
  /** A production directive, or an order of the War Office. */
  const directiveOf = (id) => [...getDirectives(), ...CONTENT.warOffice.orders].find((d) => d.id === id);
  const openDirectives = (realm) => getDirectives().filter((d) => !realm.used.includes(d.id));
  const armiesOf = ({ nation }) => armies.filter((a) => a.nation === nation);
  /** The units of a realm, in its armies, its pool and between them, as lists that can be changed. */
  const forces = (realm) => [...armiesOf(realm).map((a) => a.units), realm.pool, ...realm.transfers.map((t) => t.units)];
  const expansionOf = ({ nation }, { adds }) => adds.count || Math.max(1, Math.floor(nation.provinces.length / adds.perProvinces));
  const costOf = ({ nation }, { cost, small }) => (small && nation.provinces.length <= small.provinces ? small.cost : cost);

  /** How many units of a quality can still be upgraded: those not promised to a project already. */
  function free(realm, quality) {
    const promised = realm.projects.map(({ id, upgrade }) => directiveOf(id).upgrades?.[upgrade]).filter((u) => u?.from === quality);
    return sum(forces(realm).map((units) => units[rank(quality)])) - sum(promised.map((u) => u.count));
  }

  const moraleOf = ({ nation }) => CONTENT.statistics[nation.id].morale;
  const COMFORT = 14; // the morale from which the game makes no more consumer goods
  const SPIRIT = 6; // the game keeps at least this morale, when something costs some
  const canBear = (realm, cost = 0) => !cost || moraleOf(realm) - cost >= SPIRIT;

  /** Why a directive cannot be given now, or '' if it can. */
  function obstacle(realm, directive, upgrade) {
    if (realm.used.includes(directive.id)) return 'Given already';
    if (realm.directives < costOf(realm, directive)) return 'Not enough production directives';
    if (moraleOf(realm) < (directive.morale || 0)) return 'Not enough Morale';
    const change = directive.upgrades?.[upgrade];
    return change && free(realm, change.from) < change.count ? 'Too few ' + change.from + ' units' : '';
  }

  function give(realm, directive, upgrade = null) {
    if (obstacle(realm, directive, upgrade)) return;
    realm.directives -= costOf(realm, directive);
    change(realm.nation.id, 'morale', -(directive.morale || 0));
    realm.used.push(directive.id);
    realm.projects.push({ id: directive.id, upgrade, left: directive.seasons });
    announce(realm, 'has chosen ' + directive.name + '!');
  }

  /** Does what a directive promised. Returns a sentence about it. */
  function finish(realm, { id, upgrade }) {
    const directive = directiveOf(id);
    if (!directive.upgrades) {
      const { adds, effects, redraw } = directive;
      const told = [];
      if (effects) {
        gain(realm, effects);
        told.push(gainsText(effects));
      }
      if (adds) {
        const count = expansionOf(realm, directive);
        realm.pool[rank(adds.quality)] += count;
        told.push(plural(count, adds.quality + ' unit') + ' joined the Force Pool.');
      }
      if (redraw) {
        for (const general of Object.values(realm.generals)) {
          general.hand.push(drawCard(between));
          general.hand.splice(general.hand.indexOf(Math.min(...general.hand)), 1);
          if (general.play && !general.hand.includes(general.play)) delete general.play;
        }
        told.push('Every commander drew a Battle Card, and discarded their lowest.');
      }
      if (effects?.industry && isPlayer(realm, MINISTER)) told.push('There is a new point to allocate.');
      return directive.name + ': ' + told.join(' ');
    }
    const { count, from, to } = directive.upgrades[upgrade];
    let done = 0;
    for (; done < count; done++) {
      // One at a time, from wherever there are most of them. Some may have fallen since the order was given
      const units = forces(realm).reduce((a, b) => (b[rank(from)] > a[rank(from)] ? b : a));
      if (units[rank(from)] < 1) break;
      units[rank(from)]--;
      units[rank(to)]++;
    }
    return directive.name + ': ' + (done ? plural(done, from + ' unit') + (done === 1 ? ' is now ' : ' are now ') + to : 'there are no ' + from + ' units left to upgrade') + '.';
  }

  // --- The army --------------------------------------------------------------

  const strengthOf = (units) => sum(units.map((n, i) => n * CONTENT.weights[i]));
  const unitsText = (units) => CONTENT.qualities.map((quality, i) => [units[i], quality]).filter(([count]) => count > 0)
    .map((part) => part.join(' ')).join(', ');

  /** Sends units from the force pool to an army. They are there when the next season begins, or at once if the army is ready. */
  function assign(realm, army, units) {
    if (!sum(units) || units.some((n, i) => n < 0 || n > realm.pool[i])) return;
    realm.transfers.push({ army: army.name, units: [...units] });
    realm.pool = realm.pool.map((n, i) => n - units[i]);
    if (realm.readiness) deliver(realm);
  }

  function arrive(realm, { army: name, units }) {
    const army = armiesOf(realm).find((a) => a.name === name);
    units.forEach((n, i) => { army.units[i] += n; });
    return unitsText(units) + (sum(units) === 1 ? ' unit' : ' units') + ' joined the ' + name + '.';
  }

  // --- The War Office --------------------------------------------------------

  const POOR = 'Not enough military directives';

  // Why something cannot be ordered now, or '' if it can
  const planObstacle = (realm, { cost }) => (realm.planning ? 'Another plan is being prepared' : realm.military < cost ? POOR : '');
  const readinessObstacle = (realm, level) => (realm.hasMoved || Math.abs(level - realm.readiness) > 1 ? 'One step each season'
    : realm.military < CONTENT.warOffice.readiness[level].cost ? POOR : '');
  function orderObstacle(realm, { cost, price, upgrades }) {
    if (realm.military < cost) return POOR;
    const poor = Object.keys(price).find((statistic) => CONTENT.statistics[realm.nation.id][statistic] < price[statistic]);
    if (poor) return 'Not enough ' + LABELS[poor];
    return upgrades && free(realm, upgrades[0].from) < upgrades[0].count ? 'Too few ' + upgrades[0].from + ' units' : '';
  }

  function preparePlan(realm, plan) {
    if (planObstacle(realm, plan)) return;
    realm.military -= plan.cost;
    realm.planning = { id: plan.id, left: CONTENT.warOffice.planSeasons };
  }
  function giveOrder(realm, order) {
    if (orderObstacle(realm, order)) return;
    realm.military -= order.cost;
    for (const [statistic, price] of Object.entries(order.price)) change(realm.nation.id, statistic, -price);
    realm.projects.push({ id: order.id, upgrade: order.upgrades ? 0 : null, left: order.seasons });
  }
  function setReadiness(realm, level) {
    if (readinessObstacle(realm, level)) return;
    realm.military -= CONTENT.warOffice.readiness[level].cost;
    realm.hasMoved = true;
    realm.readiness = level;
    announce(realm, CONTENT.warOffice.readiness[level].news);
  }

  /** What readiness costs, and the plans that get ready or old, as a season begins. Returns sentences. */
  function runWarOffice(realm) {
    const news = [];
    const { name, morale, every } = CONTENT.warOffice.readiness[realm.readiness];
    if (morale && state.turn % every === 0) {
      change(realm.nation.id, 'morale', -morale);
      news.push(name + ': −' + morale + ' Morale.');
    }
    const nameOf = ({ id }) => CONTENT.warOffice.plans[realm.nation.id].find((p) => p.id === id).name;
    if (realm.plan && --realm.plan.left <= 0) {
      news.push(nameOf(realm.plan) + ' is out of date.');
      realm.plan = null;
    }
    if (realm.planning && --realm.planning.left <= 0) {
      realm.plan = { id: realm.planning.id, left: CONTENT.warOffice.planLasts };
      realm.planning = null;
      news.push(nameOf(realm.plan) + ' is ready.');
    }
    return news;
  }

  // --- Foreign ambitions -----------------------------------------------------

  const nationOf = (id) => nations.find((n) => n.id === id);
  const realmOf = (id) => realms.find((r) => r.nation.id === id);
  const ambitionsOf = (realm) => CONTENT.ambitions[realm.nation.id] || [];
  const hasFulfilled = (realm, id) => realm.fulfilled.some((f) => f.id === id);
  const isAlly = (realm, alliance) => CONTENT.alliances.some((a) => a.name === alliance && a.members.includes(realm.nation.id));
  /** Whether what an ambition changes can still be: no pact with an enemy, or with a nation that is gone, and no land that has changed hands. */
  function isPossible(realm, { effects }) {
    return effects.every(({ members = [], renew, protect: weak, provinces: names = [] }) => {
      if (renew && !isAlly(realm, renew)) return false;
      const all = [...new Set([...members, ...(renew ? CONTENT.alliances.find((a) => a.name === renew).members : []), ...(weak ? [realm.nation.id, weak] : [])])];
      return all.every((id) => nationOf(id).provinces.length) && !CONTENT.wars.some((w) => w.members.every((id) => all.includes(id)))
        && provinces.every((v) => !names.includes(v.name) || v.nation === v.home);
    });
  }
  /** What an ambition still waits for, in words. */
  const wantsOf = (realm, { needs = [], peace = [] }) => [...needs.filter((n) => !applies(n)).map((n) => n.text),
    ...peace.filter((id) => !nationOf(id).provinces.length || warfare.warOf(realm.nation.id, id)).map((id) => 'we are at peace with ' + nationOf(id).short)];
  const openAmbitions = (realm) => ambitionsOf(realm).filter((a) => !hasFulfilled(realm, a.id) && !(yearOf(state.turn) < a.opens || yearOf(state.turn) > a.closes)
    && isPossible(realm, a) && !wantsOf(realm, a).length && !(a.partner && hasFulfilled(realmOf(a.partner.nation), a.id)));
  /** The ambitions that open within some years, or only wait for something: { ambition, wants }. */
  const comingAmbitions = (realm) => ambitionsOf(realm).filter((a) => !hasFulfilled(realm, a.id) && !(a.opens > yearOf(state.turn) + AHEAD || yearOf(state.turn) > a.closes) && isPossible(realm, a))
    .map((ambition) => ({ ambition, wants: wantsOf(realm, ambition) })).filter(({ ambition, wants }) => ambition.opens > yearOf(state.turn) || wants.length);
  /** Every attempt at an ambition, the newest first: { ambition, turn, isSuccess }. */
  const attemptsOf = (realm) => [...realm.failures.map((f) => ({ ...f, isSuccess: false })), ...realm.fulfilled.map((f) => ({ ...f, isSuccess: true }))]
    .sort((a, b) => b.turn - a.turn)
    .map(({ id, turn, isSuccess }) => ({ ambition: ambitionsOf(realm).find((a) => a.id === id), turn, isSuccess }));

  /** Whether a bonus or a penalty applies now. */
  function applies({ nation, stabilityBelow, stabilityFrom, industryFrom, industryBelow, moraleBelow, from, before, allies, fulfilled, law, ruled, debtFrom, angry, answered, war, calm, free, mood }) {
    const year = yearOf(state.turn);
    if (from) return year >= from;
    if (before) return year < before;
    if (allies) return CONTENT.alliances.some((a) => allies.every((id) => a.members.includes(id)));
    if (fulfilled) return hasFulfilled(realms.find((r) => r.nation.id === fulfilled[0]), fulfilled[1]);
    if (answered) return state.answers[answered[0]]?.[answered[1]] === answered[2];
    if (war) return CONTENT.wars.some((w) => war.every((id) => w.members.includes(id)));
    if (calm) return !CONTENT.wars.some((w) => w.members.includes(calm));
    if (free) return !nationOf(free).under;
    if (mood) return moodOf(realms.find((r) => r.nation.id === mood[0]), mood[1]) <= mood[2];
    if (law) return realms.find((r) => r.nation.id === law[0]).laws.some((l) => l.id === law[1]);
    if (ruled) return navies.getSeas().find((s) => s.id === ruled[0]).ruler === ruled[1];
    const porteRealm = realms.find((r) => r.porte);
    if (debtFrom) return porteRealm.porte.debt >= debtFrom;
    if (angry) return moodOf(porteRealm, angry) <= 2;
    const { stability, industry, morale } = CONTENT.statistics[nation];
    if (stabilityBelow) return stability < stabilityBelow;
    if (stabilityFrom) return stability >= stabilityFrom;
    if (industryBelow) return industry < industryBelow;
    return moraleBelow ? morale < moraleBelow : industry >= industryFrom;
  }
  /** The other nations that an ambition involves. */
  const involved = ({ nation }, { bonuses, effects }) => [...new Set([...bonuses.map((b) => b.nation), ...effects.flatMap(({ add, members = [], renew, protect: weak }) =>
    [add, weak, ...members, ...(renew ? CONTENT.alliances.find((a) => a.name === renew).members : [])])])].filter((id) => id && id !== nation.id);
  const isWonOver = (realm, ambition) => Boolean(realm.visit) && involved(realm, ambition).includes(realm.visit);
  const bonusOf = (realm, ambition) => ambition.bonuses.filter(applies).length - (ambition.penalties || []).filter(applies).length + (isWonOver(realm, ambition) ? 1 : 0);
  /** How many faces of the die bring success now. */
  const facesFor = (realm, ambition) => Math.max(0, Math.min(6, 7 + bonusOf(realm, ambition) - (ambition.success || SUCCESS)));

  /** Changes the world as a fulfilled ambition says. */
  function applyEffects({ effects }, turn) {
    for (const effect of effects) {
      const { add, ally, members, renew, protect: weak, by, provinces: names, to } = effect;
      if (add) {
        for (const statistic of Object.keys(LIMITS)) change(add, statistic, effect[statistic] || 0);
      }
      if (ally) CONTENT.alliances.push({ name: ally, year: yearOf(turn), members });
      if (renew) CONTENT.alliances.find((a) => a.name === renew).renewed = yearOf(turn);
      if (weak) protect(nationOf(weak), nationOf(by));
      if (names) provinces.filter((v) => names.includes(v.name)).forEach((v) => cede(v, nationOf(to)));
      // A nation that has lost everything has no army either
      if (names) for (const army of armies.filter((a) => !a.nation.provinces.length)) army.units.fill(0);
      if (weak || names) refreshOverview();
    }
  }

  /** What an ambition changes, in words. */
  const effectsText = ({ effects }) => effects.map((effect) => {
    const { add, ally, members, renew, protect: weak, by, provinces: names, to } = effect;
    if (ally) return 'New alliance: ' + ally + ' (' + members.map((id) => nationOf(id).short).join(', ') + ').';
    if (renew) return renew + ' renewed.';
    if (weak) return nationOf(weak).short + ' comes under ' + nationOf(by).short + '.';
    if (names) return names.join(' and ') + (names.length > 1 ? ' go to ' : ' goes to ') + nationOf(to).short + '.';
    return nationOf(add).short + ': ' + Object.keys(LABELS).filter((s) => effect[s])
      .map((s) => (effect[s] > 0 ? '+' : '−') + Math.abs(effect[s]) + ' ' + LABELS[s]).join(', ') + '.';
  }).join(' ');

  /** The turn from which an ambition that has failed can be tried again, or 0 if it does not have to wait. */
  const waitOf = (realm, { id }) => (realm.setbacks[id] > state.turn ? realm.setbacks[id] : 0);

  /** Whether one of the two has asked the other for it. A nation can have only one request at a time. */
  const isPending = (realm, { nation }, id) => Boolean(realmOf(nation).request) || (realm.request?.id === id && realm.request.from === nation);
  /** Why an ambition cannot be paid for now, or ''. */
  const ambitionObstacle = (realm, { id, partner, cost, morale = 0 }) => (partner && isPending(realm, partner, id) ? 'It waits for an answer' : realm.political < cost ? 'Not enough political directives' : moraleOf(realm) < morale ? 'Not enough Morale' : '');

  /** Tries to fulfil an ambition. Returns { roll, bonus, isSuccess }, or null if it cannot be tried now. */
  function attempt(realm, ambition) {
    if (ambitionObstacle(realm, ambition) || !openAmbitions(realm).includes(ambition) || waitOf(realm, ambition) || !facesFor(realm, ambition)) return null;
    realm.political -= ambition.cost;
    change(realm.nation.id, 'morale', -(ambition.morale || 0));
    const roll = between([1, 6]);
    const bonus = bonusOf(realm, ambition);
    if (isWonOver(realm, ambition)) realm.visit = '';
    const isSuccess = roll + bonus >= (ambition.success || SUCCESS);
    if (isSuccess && ambition.partner) ask(realm, ambition);
    else if (isSuccess) succeed(realm, ambition);
    else fail(realm, ambition, ambition.failed);
    return { roll, bonus, isSuccess };
  }
  const kindOf = ({ effects }) => (effects.some((e) => e.ally || e.renew) ? 'alliance' : undefined);

  /** An ambition is fulfilled, for a nation and for the partner that it needed. */
  function succeed(realm, ambition) {
    applyEffects(ambition, state.turn);
    const partner = ambition.partner && realmOf(ambition.partner.nation);
    for (const one of [realm, ...(partner && ambitionsOf(partner).some((a) => a.id === ambition.id) ? [partner] : [])]) {
      one.fulfilled.push({ id: ambition.id, turn: state.turn, ...(one === realm ? {} : { isPartner: true }) }); // what it changes is counted once
      if (chamberOf(one)) for (const [people, by] of Object.entries(parliament.reactions[ambition.id] || {})) sway(one, people, by);
      if (one.porte) porteRules.add(one, 'revolution', CONTENT.porte.revolution.ambition);
      if (crownOf(one)) changePrestige(one, CONTENT.crown.prestige.ambition);
    }
    announce(realm, ambition.fulfilled + ' ' + effectsText(ambition), kindOf(ambition));
  }
  function fail(realm, ambition, text) {
    realm.setbacks[ambition.id] = state.turn + SETBACK;
    realm.failures.push({ id: ambition.id, turn: state.turn });
    if (crownOf(realm)) changePrestige(realm, -CONTENT.crown.prestige.ambition);
    announce(realm, text, kindOf(ambition));
  }

  // --- Requests to the Foreign Minister of a partner

  const letters = []; // what has come of them since the season began, for the report: { members, text }
  const write = (realm, other, text) => letters.push({ members: [realm.nation.id, other.nation.id], text });
  /** The ambition that a request is about, with who asks. */
  const requestOf = ({ request }) => request && { ...request, realm: realmOf(request.from), ambition: ambitionsOf(realmOf(request.from)).find((a) => a.id === request.id) };
  function ask(realm, ambition) {
    const partner = realmOf(ambition.partner.nation);
    partner.request = { from: realm.nation.id, id: ambition.id, until: state.turn + CONTENT.patience };
    const text = nationOf(realm.nation.id).short + ' asks ' + partner.nation.short + ' to approve the ' + ambition.name + ', by the end of ' + seasonOf(partner.request.until) + '.';
    write(realm, partner, text + (isPlayer(partner, FOREIGN) ? ' The request is on your desk.' : ''));
    announce(realm, 'asks ' + partner.nation.short + ' to approve the ' + ambition.name + '.', kindOf(ambition));
  }
  /** Why a request cannot be approved now, or ''. */
  const consentObstacle = (realm) => (realm.request && realm.political < requestOf(realm).ambition.partner.cost ? 'Not enough political directives' : '');
  /** Answers the request on the desk. */
  function consent(realm, isApproved) {
    if (!realm.request || (isApproved && consentObstacle(realm))) return;
    const { realm: other, ambition } = requestOf(realm);
    realm.request = null;
    if (isApproved) {
      realm.political -= ambition.partner.cost;
      succeed(other, ambition);
    } else fail(other, ambition, 'has asked for the ' + ambition.name + ', and ' + realm.nation.short + ' has refused.');
    write(other, realm, ambition.name + ': ' + realm.nation.short + (isApproved ? ' has approved. ' + effectsText(ambition) : ' has refused. What ' + other.nation.short + ' spent on it is lost.'));
  }
  /** Ends the requests that nobody has answered in time, or that have become impossible. */
  function endRequests() {
    for (const realm of realms.filter((r) => r.request)) {
      const { realm: other, ambition, until } = requestOf(realm);
      if (state.turn < until && isPossible(other, ambition)) continue;
      realm.request = null;
      fail(other, ambition, 'has waited in vain for ' + realm.nation.short + ' to approve the ' + ambition.name + '.');
      write(other, realm, ambition.name + ': no approval has come from ' + realm.nation.short + '. What ' + other.nation.short + ' spent on it is lost.');
    }
  }

  // --- Parliament ------------------------------------------------------------

  const { parliament } = CONTENT;
  const chamberOf = ({ nation }) => parliament.nations[nation.id];
  /** The peoples of a realm, with their mood now. */
  const peopleOf = (realm) => (chamberOf(realm)?.peoples || []).map((p, i) => ({ ...p, mood: realm.moods[i] }));
  const moodOf = (realm, people) => peopleOf(realm).find((p) => p.id === people).mood;
  /** What a nation calls its parliament and what belongs to it. */
  const wordsOf = (realm) => ({ ...parliament.words, ...chamberOf(realm).words });
  const moodName = (realm, mood) => (mood === 1 ? wordsOf(realm).worst : parliament.moods[mood - 1]);
  const billOf = (realm, id) => chamberOf(realm).bills.find((b) => b.id === id);

  /** Changes the mood of a people. Returns by how much. */
  function sway(realm, people, by) {
    const i = chamberOf(realm).peoples.findIndex((p) => p.id === people);
    const before = realm.moods[i];
    realm.moods[i] = Math.max(1, Math.min(parliament.moods.length, before + by));
    return realm.moods[i] - before;
  }

  const NOTICE = 5; // years before a bill is due in which it comes up
  /** The year by whose end a bill must pass, if it is up for that now. */
  const dueOf = ({ due }) => due?.find((year) => yearOf(state.turn) <= year && yearOf(state.turn) >= year - NOTICE);
  const passedFrom = (realm, { id }, year) => realm.laws.some((law) => law.id === id && yearOf(law.turn) >= year);

  /** What a bill needs, as [text, whether it is so now]. */
  const needsOf = (realm, { needs = {} }) => Object.entries(needs).map(([what, need]) => {
    if (what === 'war') return [need ? 'At war' : 'At peace', isAtWar(realm) === need];
    const { atMost = Infinity, atLeast = -Infinity } = need;
    const value = CONTENT.statistics[realm.nation.id][what];
    return [LABELS[what] + ' ' + (need.atMost ? atMost + ' or less' : atLeast + ' or more'), value <= atMost && value >= atLeast];
  });

  /** Whether a bill can be put to the vote now. */
  function isUp(realm, bill) {
    const { from, until, when, after, again, due, sultan, constitution } = bill;
    if (realm.porte && ((sultan && porteRules.isFree(realm)) || (constitution && !porteRules.isFree(realm)))) return false;
    const year = yearOf(state.turn);
    if (year < from || year > until || (after && !hasFulfilled(realm, after)) || needsOf(realm, bill).some(([, isSo]) => !isSo)) return false;
    if (when && !(when.atMost ? moodOf(realm, when.people) <= when.atMost : moodOf(realm, when.people) >= when.atLeast)) return false;
    if (due) return Boolean(dueOf(bill)) && !passedFrom(realm, bill, dueOf(bill) - NOTICE);
    if (when?.atMost && moodOf(realm, when.people) === 1) return true; // there is always something to do about a riot
    const passed = realm.laws.filter((law) => law.id === bill.id);
    return !passed.length || Boolean(again && state.turn - passed[passed.length - 1].turn >= again * SEASONS.length);
  }
  const openBills = (realm) => (chamberOf(realm)?.bills || []).filter((bill) => isUp(realm, bill));

  /** Why a bill is up now, or by when it must pass, in a few words. */
  function billNote(realm, { when, due, ...bill }) {
    if (due) return 'By the end of ' + dueOf({ due });
    if (!when) return [...(bill.from > CONTENT.production.year ? ['Since ' + bill.from] : []), ...needsOf(realm, bill).map(([text]) => text)].join(' · ');
    const { name } = peopleOf(realm).find((p) => p.id === when.people);
    return name + ' ' + (when.atMost ? when.atMost + ' or less' : when.atLeast + ' or more');
  }

  /** How many of the peoples that a bill pleases will vote for it. */
  const supportOf = (realm, { pleases }) => pleases.filter((p) => moodOf(realm, p) >= parliament.content).length;

  function voteObstacle(realm, isDecree) {
    if (realm.hasVoted) return 'One bill each season';
    return isDecree && CONTENT.statistics[realm.nation.id].stability <= parliament.decree ? 'Not enough Stability' : '';
  }

  const SPOILS = { directives: 'Production Directives', political: 'Political Directives', military: 'Military Directives' };
  const TREASURY = { gold: 'Gold', debt: 'Debt', suspicion: 'Suspicion', revolution: 'Revolution' }; // of the Porte
  const constitutionOf = () => billOf(realms.find((realm) => realm.porte), CONTENT.porte.constitution);
  /** What a bill, a minister or a decision changes, in words. */
  function gainsText(effects) {
    const signed = (n, text) => (n > 0 ? '+' : '−') + Math.abs(n) + ' ' + text;
    const { heavy, ships, units, prestige, moods = {}, loyalty = {}, favor, visit, reform } = effects;
    if (reform) return 'The constitution comes back. ' + gainsText(constitutionOf().effects) + ' Every people is happier: +1 Mood. There will be no revolution.';
    const porteRealm = realms.find((realm) => realm.porte);
    const named = (id) => Object.values(parliament.nations).flatMap((n) => n.peoples).find((p) => p.id === id).name;
    const parts = [...Object.entries({ ...LABELS, ...SPOILS, ...TREASURY }).filter(([key]) => effects[key] && (!TREASURY[key] || porteRules.counts(porteRealm, key))).map(([key, label]) => signed(effects[key], label)),
      ...(heavy ? [signed(heavy, 'points of Heavy Industry')] : []), ...(ships ? [signed(ships, 'Ship Points')] : []), ...(units ? [signed(units[1], units[0] + ' units')] : []),
      ...(prestige ? [signed(prestige, 'Prestige')] : []), ...Object.entries(moods).map(([id, by]) => named(id) + ' ' + signed(by, 'Mood')),
      ...Object.entries(loyalty).map(([office, by]) => office + ' ' + signed(by, 'Loyalty')), ...(favor ? ['his ' + signed(favor, 'Favor')] : []),
      ...(visit ? ['+1 to the next ambition that involves ' + nationOf(visit).short] : [])];
    return parts.length ? parts.join(', ') + '.' : '';
  }

  const billText = ({ effects }) => gainsText(effects);

  /** Gives a realm what `gainsText` tells of. */
  function gain(realm, effects) {
    const { heavy, ships, units, prestige, moods = {}, loyalty = {}, favor, visit, reform } = effects;
    if (reform) {
      enact(realm, constitutionOf(), 'has issued an edict: ' + constitutionOf().name + '.');
      Object.assign(realm.porte, { suspicion: 0, revolution: 0 });
    }
    for (const statistic of Object.keys(LABELS)) change(realm.nation.id, statistic, effects[statistic] || 0);
    for (const kind of Object.keys(SPOILS)) realm[kind] = Math.max(0, Math.min(MOST, realm[kind] + (effects[kind] || 0)));
    if (realm.porte) for (const what of Object.keys(TREASURY)) if (effects[what]) porteRules.add(realm, what, effects[what]);
    if (heavy) addHeavy(realm, heavy);
    if (ships) realm.navy.points = Math.min(MOST, realm.navy.points + ships);
    if (units) realm.pool[rank(units[0])] += units[1];
    if (prestige) changePrestige(realm, prestige);
    for (const [people, by] of Object.entries(moods)) sway(realm, people, by);
    for (const [office, by] of Object.entries(loyalty)) realm.loyalty[office] = Math.max(1, Math.min(6, realm.loyalty[office] + by));
    if (favor) {
      const generals = Object.values(realm.generals);
      changeFavor(generals[between([0, generals.length - 1])], favor);
    }
    if (visit) realm.visit = visit;
  }

  /** Puts a bill to the vote, or passes it by decree. Returns { roll, bonus, isPassed }, or null if it cannot be. */
  function vote(realm, bill, isDecree) {
    if (voteObstacle(realm, isDecree) || !isUp(realm, bill)) return null;
    realm.hasVoted = true;
    const roll = isDecree ? 0 : between([1, 6]);
    const bonus = supportOf(realm, bill);
    const isPassed = isDecree || roll + bonus >= parliament.success;
    if (isDecree) change(realm.nation.id, 'stability', -parliament.decree);
    if (!isPassed) return { roll, bonus, isPassed };
    enact(realm, bill, (isDecree ? wordsOf(realm).news : 'has passed a bill') + ': ' + bill.name + '.');
    return { roll, bonus, isPassed };
  }

  /** A bill or an edict becomes law. `news` is what the world hears. */
  function enact(realm, bill, news) {
    realm.laws.push({ id: bill.id, turn: state.turn });
    const { effects, pleases, angers = [] } = bill;
    gain(realm, effects);
    for (const people of pleases) sway(realm, people, 1);
    for (const people of angers) sway(realm, people, -1);
    announce(realm, news);
  }

  /** What the peoples do as a season begins: riots, bills that are late, and how their moods change. Returns sentences. */
  function hearPeoples(realm) {
    if (!chamberOf(realm)) return [];
    const { id } = realm.nation;
    const news = [];
    for (const bill of chamberOf(realm).bills) {
      const year = yearOf(state.turn) - 1;
      if (state.turn % SEASONS.length || !bill.due?.includes(year) || passedFrom(realm, bill, year - NOTICE)) continue;
      gain(realm, bill.late);
      news.push(bill.name + ': it did not pass in time. ' + billText({ effects: bill.late }));
    }
    for (const { name, riots = 'are rioting' } of peopleOf(realm).filter((p) => p.mood === 1)) {
      change(id, 'stability', -parliament.riot);
      news.push('The ' + name + ' ' + riots + ': −' + parliament.riot + ' Stability.');
    }
    const by = parliament.drift[between([1, 6])];
    if (by) {
      const { id: people, name } = peopleOf(realm)[between([0, realm.moods.length - 1])];
      if (sway(realm, people, by)) news.push('The ' + name + ' are ' + (by > 0 ? 'happier' : 'less happy') + ' than they were: ' + moodName(realm, moodOf(realm, people)) + '.');
    }
    return news;
  }

  // --- The navy --------------------------------------------------------------

  const navies = makeNavies({
    state, realms, yearOf, announce, hasFulfilled, between,
    changePrestige: (...details) => changePrestige(...details),
    pointsFor: (realm) => pointsOf(realm)[SHIPS],
    addHeavy, hostsOf: (realm) => hostsOf(realm),
    winOver: (realm, id) => { realm.visit = id; },
    commandWar: (realm) => seaWar.command(realm),
    goHome: (realm) => seaWar.goHome(realm)
  });
  const seaWar = makeSeaWar({ realms, navies, change, announce: (who, text) => announce(who, text, 'war'), between, nameOf: (id) => nationOf(id).short, changePrestige: (...details) => changePrestige(...details) });

  // --- The crown -------------------------------------------------------------

  const { crown } = CONTENT;
  const crownOf = ({ nation }) => crown.nations[nation.id];
  const changePrestige = (realm, by) => { realm.prestige = Math.max(0, Math.min(crown.prestige.most, realm.prestige + by)); };
  const changeFavor = (general, by) => { general.favor = Math.max(FAVOR[0], Math.min(FAVOR[1], general.favor + by)); };

  /** Everyone who could hold an office. The one of 1900 comes first, and has '1900' for an id. */
  const peopleFor = (realm, office) => {
    const { loyalty, others } = crownOf(realm).ministers[office];
    return [{ ...FIRST[realm.nation.id][CONTENT.offices.indexOf(office)], id: '1900', loyalty }, ...others];
  };
  const FIRST = structuredClone(CONTENT.characters);
  const ministerOf = (realm, office) => ({ ...peopleFor(realm, office).find((p) => p.id === (realm.ministers[office] || '1900')), office, loyalty: realm.loyalty[office] });
  const ministersOf = (realm) => Object.keys(crownOf(realm)?.ministers || {}).map((office) => ministerOf(realm, office));
  const candidatesOf = (realm, office) => peopleFor(realm, office).filter((p) => p.id !== ministerOf(realm, office).id);

  /** What a minister can be told to put first: [{ id, name }]. */
  function prioritiesOf(realm, office) {
    if (office === MINISTER) {
      return [HEAVY, SHIPS, CONSUMER, TRAINING, SUPPLY, PRODUCTION, POLITICAL, MILITARY].map((i) => CONTENT.production.kinds[i]).map((name) => ({ id: name, name }));
    }
    if (office === FOREIGN) return openAmbitions(realm);
    if (office === PREMIER) return peopleOf(realm).map(({ id, name }) => ({ id, name: 'Please the ' + name }));
    if (office === STAFF) return [...CONTENT.warOffice.plans[realm.nation.id].map(({ id, name, against }) => ({ id, name: name + ', against ' + against })), { id: 'callUp', name: 'Call up more men' }];
    return armiesOf(realm).map(({ name }) => ({ id: name, name: 'Reinforce the ' + name }));
  }
  const wishOf = (realm, office) => realm.councils[office]?.id;

  /** Why a decree cannot be given now, or '' if it can. A council costs morale, and the others prestige. */
  function decreeObstacle(realm, decree) {
    if (realm.hasDecreed) return 'One decree each season';
    if (decree === 'council') return CONTENT.statistics[realm.nation.id].morale < crown.council.morale ? 'Not enough Morale' : '';
    return realm.prestige < crown[decree].cost ? 'Not enough Prestige' : '';
  }
  function decree(realm, name) {
    if (decreeObstacle(realm, name)) return false;
    realm.hasDecreed = true;
    if (name === 'council') change(realm.nation.id, 'morale', -crown.council.morale);
    else changePrestige(realm, -crown[name].cost);
    return true;
  }

  /** Sets the priority of a minister, if they listen. Returns { roll, isHeard }, or null if it cannot be. */
  function holdCouncil(realm, office, id) {
    if (!prioritiesOf(realm, office).some((p) => p.id === id) || !decree(realm, 'council')) return null;
    const roll = between([1, 6]);
    const isHeard = roll <= realm.loyalty[office];
    if (isHeard) realm.councils[office] = { id, left: crown.council.seasons + 1 };
    return { roll, isHeard };
  }
  /** Gives an office to someone else. */
  function seat(realm, office, id) {
    if (ministerOf(realm, office).id === id) return;
    realm.ministers[office] = id;
    realm.loyalty[office] = peopleFor(realm, office).find((p) => p.id === id).loyalty;
    delete realm.councils[office];
  }
  function replaceMinister(realm, office, id) {
    const next = candidatesOf(realm, office).find((c) => c.id === id);
    if (!next || !decree(realm, 'replace')) return;
    seat(realm, office, id);
    announce(realm, 'has a new ' + office + ': ' + next.name + '.');
  }
  function goOnTour(realm) {
    if (decree(realm, 'tour')) gain(realm, crown.tour.effects);
  }
  /** The great powers that open ambitions involve. */
  const hostsOf = (realm) => [...new Set(openAmbitions(realm).flatMap((a) => involved(realm, a)))].filter((id) => CONTENT.campaign.powers.includes(id));
  function visitPower(realm, id) {
    if (hostsOf(realm).includes(id) && decree(realm, 'visit')) realm.visit = id;
  }
  function honor(realm, army) {
    if (decree(realm, 'honors')) changeFavor(realm.generals[army], crown.honors.favor);
  }

  const matterOf = (realm) => crownOf(realm)?.matters.find((m) => m.id === realm.matter) || null;
  /** Puts a matter on the desk of the head of state: what happens this year first, and then any that has not been there for long. */
  function bringMatter(realm) {
    const year = yearOf(state.turn);
    const seen = (m) => realm.matters.some((old) => old.id === m.id && (m.once || state.turn - old.turn < crown.repeat));
    const open = crownOf(realm).matters.filter((m) => !(year < m.from || year > m.until) && !seen(m) && !(m.constitution && !porteRules.isFree(realm)) && !(realm.porte?.revolution < m.revolutionFrom));
    const matter = open.find((m) => m.once || m.revolutionFrom) || open[between([0, open.length - 1])];
    realm.matter = matter.id;
    realm.matters.push({ id: matter.id, turn: state.turn });
  }
  /** Decides the matter on the desk. Returns what that brings, in words. */
  function answer(realm, i) {
    const [, effects] = matterOf(realm).choices[i];
    realm.matter = '';
    gain(realm, effects);
    return gainsText(effects);
  }

  /** A season begins at court. Returns sentences. */
  function runCourt(realm) {
    if (!crownOf(realm)) return [];
    const news = [];
    for (const [office, council] of Object.entries(realm.councils)) if (--council.left <= 0) delete realm.councils[office];
    if (isPlayer(realm, EMPEROR)) {
      if (realm.matter) {
        changePrestige(realm, -crown.prestige.ignored);
        news.push('You left a matter on your desk: −' + crown.prestige.ignored + ' Prestige.');
      }
      bringMatter(realm);
    }
    if (state.turn % SEASONS.length) return news;
    changePrestige(realm, crown.prestige.yearly);
    for (const { name, yearly } of ministersOf(realm)) {
      if (!yearly) continue;
      gain(realm, yearly);
      news.push(name + ': ' + gainsText(yearly));
    }
    if (!isPlayer(realm, EMPEROR) && CONTENT.statistics[realm.nation.id].stability <= TROUBLE && !decreeObstacle(realm, 'tour')) {
      goOnTour(realm);
      news.push('The Head of State has toured the country: ' + gainsText(crown.tour.effects));
    }
    return news;
  }

  // --- What the game does in the offices that the player does not hold --------

  /** Divides production so that directives can be saved up for, and gives what can be given. Returns sentences. */
  function actAsMinister(realm) {
    const points = [...USUAL[realm.nation.id]];
    // Industry that has been added since 1900 is not put back into industry, which would grow faster and faster
    const others = [SUPPLY, CONSUMER];
    for (let i = 0; sum(points) < CONTENT.statistics[realm.nation.id].industry; i++) points[others[i % others.length]]++;
    trim(realm, points);
    if (!canDraft(realm)) {
      // Some manpower is left for other uses
      const spare = points[TRAINING];
      const heavy = spare && !points[HEAVY] ? 1 : 0;
      points[TRAINING] = 0;
      points[HEAVY] += heavy;
      points[SUPPLY] += spare - heavy;
    }
    const raise = (kind, wanted) => {
      while (points[kind] < wanted) {
        const most = points.reduce((best, n, i) => (i < PRODUCTION && n > points[best] ? i : best), 0);
        if (!points[most] || most === kind) break;
        points[most]--;
        points[kind]++;
      }
    };
    // The player's office comes first
    const serves = isPlayer(realm, FOREIGN);
    const ambitions = openAmbitions(realm);
    if (serves && ambitions.length) raise(POLITICAL, 2);
    if (!serves && realm.request && consentObstacle(realm)) raise(POLITICAL, 2);
    if (isPlayer(realm, STAFF)) raise(MILITARY, 2);
    if (isPlayer(realm, ADMIRAL)) raise(SHIPS, 1);
    if (openDirectives(realm).length) raise(PRODUCTION, serves ? 1 : 2);
    if (!serves && ambitions.some((a) => realm.political < a.cost)) raise(POLITICAL, 1);
    if (!isPlayer(realm, STAFF) && canDraft(realm) && realm.military < directiveOf('callUp').cost) raise(MILITARY, 1);
    // What the head of state asks for
    if (wishOf(realm, FOREIGN)) raise(POLITICAL, 2);
    if (wishOf(realm, STAFF)) raise(MILITARY, 2);
    if (moraleOf(realm) >= COMFORT) {
      // The people have enough. A point of it builds ships, half of the rest trains men, while there are any, and logistics gets what is left
      const spare = points[CONSUMER];
      const ships = Math.min(1, spare);
      const drill = canDraft(realm) ? Math.ceil((spare - ships) / 2) : 0;
      points[CONSUMER] = 0;
      points[SHIPS] += ships;
      points[TRAINING] += drill;
      points[SUPPLY] += spare - ships - drill;
    }
    if (isAtWar(realm)) {
      if (moraleOf(realm) < COMFORT) raise(CONSUMER, realm.blockades);
      if (!realm.political) raise(POLITICAL, CONTENT.war.peace.directives); // for terms of peace
      if (isPlayer(realm, HEAD)) {
        raise(SUPPLY, 1); // a train for the player's armies, even if directives have to wait
        if (!points[SUPPLY] && points[PRODUCTION]) {
          points[PRODUCTION]--;
          points[SUPPLY]++;
        }
      }
    }
    const wish = CONTENT.production.kinds.indexOf(wishOf(realm, MINISTER));
    while (wish >= 0 && points[wish] < Math.min(FIRM, sum(points))) {
      points[points.reduce((best, n, i) => (i !== wish && (best < 0 || n > points[best]) ? i : best), -1)]--;
      points[wish]++;
    }
    const first = { [FOREIGN]: POLITICAL, [STAFF]: MILITARY, [ADMIRAL]: SHIPS, ...(isAtWar(realm) ? { [HEAD]: SUPPLY } : {}) };
    const kind = Object.entries(first).find(([office]) => isPlayer(realm, office))?.[1];
    points.splice(0, points.length, ...approach(realm, points, points[kind] > 0 ? kind : undefined));
    commit(realm, points);

    const news = [];
    if (serves && points[POLITICAL]) news.push('The Armaments Minister has granted you ' + plural(points[POLITICAL], 'political directive') + '.');
    if (isPlayer(realm, STAFF) && points[MILITARY]) news.push('The Armaments Minister has granted you ' + plural(points[MILITARY], 'military directive') + '.');
    for (const directive of openDirectives(realm)) {
      const choices = directive.upgrades ? directive.upgrades.map((u, i) => i) : [null];
      const upgrade = choices.find((i) => !obstacle(realm, directive, i));
      if (upgrade === undefined || !canBear(realm, directive.morale) || (realm !== mine() && Math.random() > HASTE)) continue;
      give(realm, directive, upgrade);
      news.push('The Armaments Minister has ordered ' + directive.name + '.');
    }
    return news;
  }

  /** Sends everything in the force pool to the weakest army, or to the one that the head of state has named. */
  function actAsHead(realm) {
    const wish = armiesOf(realm).find((a) => a.name === wishOf(realm, HEAD));
    const [weakest] = wish ? [wish] : armiesOf(realm).sort((a, b) => strengthOf(a.units) - strengthOf(b.units));
    if (weakest) assign(realm, weakest, realm.pool);
  }

  /** Tries an ambition once its time has come: when its bonuses apply, save those that come and go by themselves. Returns sentences. */
  function actAsForeignMinister(realm) {
    if (realm.request) {
      // It comes before all else, and is saved up for
      if (!consentObstacle(realm)) consent(realm, true);
      return [];
    }
    const wish = openAmbitions(realm).find((a) => a.id === wishOf(realm, FOREIGN));
    const ambition = (wish ? [wish] : openAmbitions(realm)).find((a) => !ambitionObstacle(realm, a) && canBear(realm, a.morale) && !waitOf(realm, a) && facesFor(realm, a) >= (wish ? 1 : 2) && (wish || (realm === mine() && isWonOver(realm, a)) || a.bonuses.every((b) => applies(b) || (!a.bold && (b.stabilityBelow || b.before || b.answered)))));
    if (!ambition || (realm !== mine() && Math.random() > HASTE)) return [];
    const { isSuccess } = attempt(realm, ambition);
    return isSuccess && ambition.partner ? [] : ['The Foreign Minister ' + (isSuccess ? ambition.fulfilled : ambition.failed)];
  }

  /** How badly a bill is needed: the lower, the more. */
  const needOf = (realm, bill) => Math.min(6, ...bill.pleases.map((p) => moodOf(realm, p))) - (bill.due ? 2 : 0);

  /** The bills that do not cost more morale than the game would pay. */
  const bearableBills = (realm) => openBills(realm).filter(({ effects }) => canBear(realm, Math.max(0, -(effects.morale || 0))));

  /** Puts a bill to the vote each spring, and whenever a people is angry: for the unhappiest that one would please. Returns sentences. */
  function actAsPremier(realm) {
    const wish = wishOf(realm, PREMIER);
    if (realm.porte) return porteRules.actAsVizier(realm, wish);
    const bearable = bearableBills(realm);
    const pleasing = bearable.filter((b) => b.pleases.includes(wish));
    const open = pleasing.length ? pleasing : bearable;
    if (!open.length || (!pleasing.length && state.turn % SEASONS.length && Math.min(...realm.moods) > 2)) return [];
    const bill = open.reduce((best, b) => (needOf(realm, b) < needOf(realm, best) ? b : best));
    return [vote(realm, bill, false).isPassed ? 'The Head of Government has passed a bill: ' + bill.name + '. ' + billText(bill)
      : 'Parliament has voted down a bill: ' + bill.name + '.'];
  }

  const canDraft = (realm) => CONTENT.statistics[realm.nation.id].manpower > (isAtWar(realm) ? 0 : MANPOWER[realm.nation.id] * DRAFT);
  /** Calls up a class each spring, until manpower runs low, or does what the head of state has asked for. Returns sentences. */
  function draft(realm) {
    const callUp = directiveOf('callUp');
    const wish = wishOf(realm, STAFF);
    const plan = CONTENT.warOffice.plans[realm.nation.id]?.find((p) => p.id === wish);
    if (plan) {
      if (realm.plan?.id === plan.id || planObstacle(realm, plan)) return [];
      preparePlan(realm, plan);
      return ['The Chief of Staff is preparing ' + plan.name + '.'];
    }
    if ((!wish && (state.turn % SEASONS.length || !canDraft(realm))) || orderObstacle(realm, callUp)) return [];
    giveOrder(realm, callUp);
    return ['The Chief of Staff has called up a class of conscripts.'];
  }

  // --- Seasons ---------------------------------------------------------------

  /** Begins a new campaign, for the player who has joined. */
  function open() {
    for (const realm of realms) {
      if (!isPlayer(realm, MINISTER)) actAsMinister(realm);
      if (!isPlayer(realm, ADMIRAL)) navies.actAsAdmiral(realm);
    }
    if (isPlayer(mine(), EMPEROR)) bringMatter(mine());
    if (isPlayer(mine(), MINISTER)) advise(mine());
  }

  /** Brings the units that are on their way to their armies. Returns sentences. */
  function deliver(realm) {
    const news = realm.transfers.map((transfer) => arrive(realm, transfer));
    realm.transfers = [];
    return news;
  }

  /** Whether a great power of the game has lost all its land. */
  const isGone = (realm) => realm !== mine() && !realm.nation.provinces.length;

  /** Ends the season for a realm, before the next one comes. Returns sentences. */
  function closeSeason(realm) {
    if (isGone(realm)) {
      // What it still had at sea goes with it
      for (const fleet of realm.navy.fleets) fleet.ships.fill(0);
      return [];
    }
    if (!isPlayer(realm, HEAD)) actAsHead(realm);
    const news = deliver(realm);
    const [production, political, military] = collect(realm); // if nothing was committed, production went on as before
    if (production && isPlayer(realm, MINISTER)) news.push('You received ' + plural(production, 'production directive') + '.');
    if (political && isPlayer(realm, FOREIGN)) news.push('You received ' + plural(political, 'political directive') + '.');
    if (military && isPlayer(realm, STAFF)) news.push('You received ' + plural(military, 'military directive') + '.');
    news.push(...heed(realm), ...produce(realm), ...navies.build(realm));
    realm.isCommitted = false;
    realm.isPaid = false;
    realm.hasMoved = false;
    realm.hasVoted = false;
    realm.hasDecreed = false;
    return news;
  }

  /** Begins a season for a realm. Returns sentences. */
  function openSeason(realm) {
    if (isGone(realm)) return [];
    for (const project of realm.projects) project.left--;
    const done = realm.projects.filter((p) => p.left <= 0);
    realm.projects = realm.projects.filter((p) => p.left > 0);
    const news = [...done.map((project) => finish(realm, project)), ...runWarOffice(realm), ...hearPeoples(realm), ...porteRules.runTreasury(realm), ...runCourt(realm)];
    return [
      ...news,
      ...(isPlayer(realm, MINISTER) ? [] : actAsMinister(realm)),
      ...(isPlayer(realm, FOREIGN) ? [] : actAsForeignMinister(realm)),
      ...(isPlayer(realm, STAFF) ? [] : draft(realm)),
      ...(isPlayer(realm, PREMIER) ? [] : actAsPremier(realm)),
      ...(isPlayer(realm, ADMIRAL) ? [] : navies.actAsAdmiral(realm))
    ];
  }

  /** Ends the season. Returns sentences about what has happened in the player's nation. */
  function endSeason() {
    letters.length = 0; // the player has seen what came of them during the season
    const supplied = realms.filter((r) => freeTrains(r.nation)); // whose trains have not all carried an army
    restArmies();
    const unanswered = closeWorld();
    const toldOf = (reports) => reports.filter((r) => r.members.includes(player.nation.id)).map((r) => r.text);
    const fought = toldOf([...talks.close(), ...seaWar.resolve(), ...warfare.resolve()]);
    const before = realms.map(closeSeason);
    endRequests();
    state.turn++;
    runWorld();
    const after = realms.map(openSeason);
    // Answers come once the Armaments Ministers have assigned the directives of the season
    for (const { id, turn } of state.happened) if (turn === state.turn) hearWorld(worldEventOf(id));
    const i = realms.indexOf(mine());
    if (isPlayer(mine(), MINISTER)) advise(mine());
    const offers = toldOf(talks.open());
    warfare.recall();
    warfare.drawCards();
    seaWar.drawCards();
    const fed = supplied.map((r) => [r, [...warfare.supply(r.nation), ...seaWar.supply(r)]]).find(([r]) => r === mine())?.[1] || [];
    const trains = fed.length && isPlayer(mine(), isLed(mine().nation) ? HEAD : ADMIRAL) ? ['Unused trains brought supplies. 1 more Battle Card each: ' + fed.join(', ') + '.'] : [];
    warfare.levy();
    warfare.marchArmies();
    const marching = isLed(mine().nation) ? warfare.followOrders(mine().nation) : [];
    return [...toldOf(letters), ...unanswered, ...fought, ...before[i], ...after[i], ...offers, ...trains, ...marching];
  }

  // --- Saving ----------------------------------------------------------------

  const getSave = () => ({
    ...state,
    warfare: warfare.getSave(),
    statistics: Object.fromEntries(nations.map(({ id }) => [id, Object.fromEntries(Object.keys(LIMITS).map((s) => [s, CONTENT.statistics[id][s]]))])),
    realms: Object.fromEntries(realms.map(({ nation, ...realm }) => [nation.id, { ...realm, points: CONTENT.production.points[nation.id] }]))
  });

  const isCount = (n) => Number.isInteger(n) && n >= 0;
  const areCounts = (list, length) => Array.isArray(list) && list.length === length && list.every(isCount);

  function restoreCourt(realm, kept) {
    for (const office of Object.keys(realm.loyalty)) {
      if (peopleFor(realm, office).some((p) => p.id === kept.ministers?.[office])) realm.ministers[office] = kept.ministers[office];
      if (kept.loyalty?.[office] >= 1 && kept.loyalty[office] <= 6) realm.loyalty[office] = kept.loyalty[office];
      if (kept.councils?.[office]?.left > 0) realm.councils[office] = kept.councils[office];
    }
    if (nationOf(kept.visit)) realm.visit = kept.visit;
    const isMatter = (id) => crownOf(realm).matters.some((m) => m.id === id);
    if (isMatter(kept.matter)) realm.matter = kept.matter;
    if (Array.isArray(kept.matters)) realm.matters = kept.matters.filter((m) => isCount(m?.turn) && isMatter(m.id));
  }

  /** Takes up a saved realm. Whatever does not fit the game any more is left as it is. */
  function restoreRealm(realm, kept) {
    const { id } = realm.nation;
    // Before V0.15.0 there were no military directives
    if (Array.isArray(kept.points)) while (kept.points.length < CONTENT.production.kinds.length) kept.points.push(0);
    if (areCounts(kept.points, CONTENT.production.kinds.length) && sum(kept.points) <= CONTENT.statistics[id].industry) {
      CONTENT.production.points[id] = kept.points;
      realm.isCommitted = Boolean(kept.isCommitted);
    }
    if (isCount(kept.directives)) realm.directives = kept.directives;
    if (isCount(kept.political)) realm.political = kept.political;
    if (isCount(kept.heavy)) realm.heavy = kept.heavy;
    if (isCount(kept.military)) realm.military = kept.military;
    const { request } = kept;
    if (isCount(request?.until) && CONTENT.ambitions[request.from]?.some((a) => a.id === request.id && a.partner?.nation === id)) realm.request = request;
    if (kept.favor >= FAVOR[0] && kept.favor <= FAVOR[1]) realm.favor = Math.round(kept.favor);
    if (CONTENT.production.kinds[kept.advice?.kind] && isCount(kept.advice.points) && CONTENT.offices.includes(kept.advice.from)) realm.advice = kept.advice;
    realm.isSettled = Boolean(kept.isSettled ?? state.turn > 0);
    realm.isPaid = Boolean(kept.isPaid);
    if (realm.isCommitted) collect(realm); // campaigns from before V0.12.1 were paid at the end of the season
    if (areCounts(kept.pool, realm.pool.length)) realm.pool = kept.pool;
    if (Array.isArray(kept.used)) realm.used = kept.used.filter(directiveOf);
    if (Array.isArray(kept.fulfilled)) {
      // Before V0.14.0 only the ids were kept
      const done = kept.fulfilled.map((f) => (typeof f === 'string' ? { id: f, turn: state.turn } : f));
      realm.fulfilled = done.filter((f) => isCount(f?.turn) && ambitionsOf(realm).some((a) => a.id === f.id));
    }
    if (Array.isArray(kept.failures)) realm.failures = kept.failures.filter((f) => isCount(f?.turn) && ambitionsOf(realm).some((a) => a.id === f.id));
    for (const { id: ambition } of ambitionsOf(realm)) if (isCount(kept.setbacks?.[ambition])) realm.setbacks[ambition] = kept.setbacks[ambition];
    if (Array.isArray(kept.projects)) realm.projects = kept.projects.filter((p) => directiveOf(p?.id) && p.left > 0);
    if (Array.isArray(kept.transfers)) {
      realm.transfers = kept.transfers.filter((t) => areCounts(t?.units, realm.pool.length) && armiesOf(realm).some((a) => a.name === t.army));
    }
    navies.restore(realm, kept.navy);
    const plans = CONTENT.warOffice.plans[id] || [];
    realm.hasMoved = Boolean(kept.hasMoved);
    if (isCount(kept.blockades)) realm.blockades = kept.blockades;
    realm.hasVoted = Boolean(kept.hasVoted);
    if (realm.porte) porteRules.restore(realm, kept.porte);
    if (isCount(kept.prestige) && kept.prestige <= crown.prestige.most) realm.prestige = kept.prestige; // every nation has it, with a court or without
    realm.hasDecreed = Boolean(kept.hasDecreed);
    if (crownOf(realm)) restoreCourt(realm, kept);
    if (areCounts(kept.moods, realm.moods.length) && kept.moods.every((m) => m >= 1 && m <= parliament.moods.length)) realm.moods = kept.moods;
    if (Array.isArray(kept.laws) && chamberOf(realm)) realm.laws = kept.laws.filter((law) => isCount(law?.turn) && billOf(realm, law.id));
    const fits = (plan) => plans.some((p) => p.id === plan?.id) && plan.left > 0;
    if (CONTENT.warOffice.readiness[kept.readiness]) realm.readiness = kept.readiness;
    if (fits(kept.plan)) realm.plan = kept.plan;
    if (fits(kept.planning)) realm.planning = kept.planning;
    for (const name of Object.keys(realm.generals)) {
      // Before V0.20.0 only the number of cards was kept
      const { favor, command, hand, play } = kept.generals?.[name] || {};
      if (![favor, command].every(isCount)) continue;
      const cards = Array.isArray(hand) && hand.every((c) => CONTENT.war.cards[c]) ? hand : warfare.deal(command);
      realm.generals[name] = { favor, command, hand: cards, ...(isCount(play) ? { play } : {}) };
    }
  }

  function restoreStatistics(kept) {
    for (const { id } of nations) {
      for (const [statistic, [least, most]] of Object.entries(LIMITS)) {
        const value = kept?.statistics?.[id]?.[statistic];
        if (isCount(value) && value >= least && value <= most) CONTENT.statistics[id][statistic] = value;
      }
    }
  }

  /** Takes up a saved campaign. Those from before V0.13.0 kept the realm of the player only. */
  function restore(kept) {
    if (isCount(kept?.turn)) state.turn = kept.turn;
    if (Array.isArray(kept?.events)) state.events = kept.events.filter((e) => isCount(e?.turn) && nationOf(e.nation));
    restoreStatistics(kept); // industry says how many points there can be
    for (const realm of realms) {
      const old = kept?.realms ? kept.realms[realm.nation.id] : realm === mine() && kept;
      if (old) restoreRealm(realm, old);
    }
    // What ambitions have changed follows from them. Statistics change in other ways too, so they are saved since V0.15.0
    realms.flatMap((realm) => realm.fulfilled.filter((f) => !f.isPartner).map(({ id, turn }) => ({ turn, ambition: ambitionsOf(realm).find((a) => a.id === id) })))
      .sort((a, b) => a.turn - b.turn).forEach(({ ambition, turn }) => applyEffects(ambition, turn));
    if (Array.isArray(kept?.happened)) state.happened = kept.happened.filter((e) => isCount(e?.turn) && worldEventOf(e.id));
    if (Array.isArray(kept?.unread)) state.unread = kept.unread.filter(hasHappened);
    for (const { id } of state.happened) {
      reform(worldEventOf(id));
      if (kept.answers?.[id]) state.answers[id] = kept.answers[id];
    }
    if (Array.isArray(kept?.broken)) state.broken = kept.broken.filter((b) => nationOf(b?.member));
    talks.breakAlliances(state.broken);
    restoreStatistics(kept);
    warfare.restore(kept?.warfare);
    for (const realm of realms) talks.restore(realm, kept?.realms?.[realm.nation.id] || {});
  }

  // What the windows do is always for the player's realm
  const forPlayer = (act) => (...details) => act(mine(), ...details);
  Object.assign(window.GAME, {
    campaign: {
      state, join, mine, open, canLead, recall: warfare.recall, getPrizes: warfare.getPrizes, prospectOf: warfare.prospectOf, ordersFor: warfare.ordersFor, orderText: warfare.orderText, orderArmy: warfare.orderArmy, generalOf: warfare.generalOf, mayEnter: (army, province) => warfare.mayEnter(army.nation.id, province), yearOf, seasonOf, endSeason, getSave, restore, directiveOf, strengthOf, unitsText, applies, effectsText, SUCCESS, peopleOf, wordsOf, moodName, billText, gainsText, MOST_FAVOR: FAVOR[1],
      getSeas: navies.getSeas, knownShips: navies.knownShips, isUndersea: navies.isUndersea, getUndersea: navies.getUndersea, coastsOf: navies.coastsOf, nameOf: (id) => nationOf(id).short, termsText: talks.termsText, nextEvent, eventText, costText, responseText, acknowledge,
      getNavies: () => realms.map((realm) => ({ nation: realm.nation, ships: navies.shipsOf(realm) })),
      ...Object.fromEntries(Object.entries({
        getPoints: pointsOf, limitsOf, getRequests: requestsOf, getAdvice: adviceOf, commit, yieldOf, getOpenDirectives: openDirectives, expansionOf, costOf, obstacle, give,
        getArmies: armiesOf, assign, getOpenAmbitions: openAmbitions, getRequest: requestOf, consentObstacle, consent, getComingAmbitions: comingAmbitions, ambitionObstacle, getAttempts: attemptsOf, attempt,
        planObstacle, preparePlan, orderObstacle, giveOrder, readinessObstacle, setReadiness,
        getOpenBills: openBills, billOf, billNote, supportOf, voteObstacle, vote, bonusOf, facesFor, waitOf,
        getMinisters: ministersOf, candidatesOf, prioritiesOf, decreeObstacle, holdCouncil, replaceMinister, goOnTour, getHosts: hostsOf, visitPower, honor,
        isFree: porteRules.isFree, getSigns: porteRules.signsOf, hasRevolution: (realm) => Boolean(realm.porte) && porteRules.counts(realm, 'revolution'), doubtOf: porteRules.doubtOf, chanceOf: porteRules.chanceOf, edictObstacle: porteRules.edictObstacle, issue: porteRules.issue,
        loanObstacle: porteRules.loanObstacle, repayObstacle: porteRules.repayObstacle, borrow: porteRules.borrow, repay: porteRules.repay, interestOf: porteRules.interestOf,
        openEvents, responsesOf, answerOf, awaitsAnswer, respond, responseObstacle,
        getMatter: matterOf, answer, warObstacle, decideWar, casusOf, playCard,
        talksWith: talks.talksWith, judgeTerms: talks.judge, proposePeace: talks.propose, getPetition: talks.getPetition, approvalObstacle: talks.approvalObstacle, decidePetition: talks.decide, getOffer: talks.getOffer, replyToOffer: talks.reply,
        getShipIncome: navies.incomeOf, shipObstacle: navies.shipObstacle, layDown: navies.layDown, routesOf: navies.routesOf, sail: navies.sail, strengthIn: navies.strengthIn, fleetStrength: navies.fleetStrength,
        openShips: navies.openShips, slipsOf: navies.slipsOf, portsOf: navies.portsOf, fleetObstacle: navies.orderObstacle, commandFleet: navies.giveOrder,
        openProjects: navies.openProjects, projectObstacle: navies.projectObstacle, beginProject: navies.beginProject, tryProject: navies.tryProject, openAdvances: navies.openAdvances, buyAdvance: navies.buyAdvance,
        getFronts: seaWar.frontsOf, setTactic: seaWar.setTactic, setHunt: seaWar.setHunt, leaderOf: seaWar.leaderOf, playNavalCards: seaWar.playCards, getBlockades: (realm) => (isAtWar(realm) ? realm.blockades : 0), huntChance: seaWar.huntChance,
        getLandings: (realm, army) => warfare.landingsOf(army), land: (realm, army, province) => warfare.land(army, province),
        getTargets: ({ nation }) => warfare.targetsOf(nation.id), getEnemies: ({ nation }) => warfare.enemiesOf(nation.id)
      }).map(([name, act]) => [name, forPlayer(act)]))
    }
  });
})();

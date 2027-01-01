/*
 * What has happened in the world so far, from data/timeline.js: who has died, who holds
 * which post, and who rules. It follows from the season, from who you are, and from who has
 * died of old age in this campaign: see aging.js. Only the last of these is saved.
 */
(() => {
  const { CONTENT, game, nationNamed, people, keyOf, whereIs, personByKey } = window.GAME;

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const timeline = Object.entries(CONTENT.timeline).flatMap(([date, list]) => {
    const [year, season] = date.split(' ');
    const turn = (year - 1789) * 4 + SEASONS.indexOf(season);
    return list.map(([nation, text, more = {}]) => ({ turn, nation: nationNamed(nation), text, ...more }));
  }).sort((a, b) => a.turn - b.turn);
  const LAST_TURN = timeline.at(-1).turn;

  // What France has decided in this campaign (see revolution.js), told as events like any other
  const { regimes, events: questions } = CONTENT.revolution;
  const france = nationNamed('france');
  const questionNamed = Object.fromEntries(questions.map((q) => [q.id, q]));
  /** What came of a question: the option chosen, with the outcome it had. */
  function outcomeOf([id, option, , n]) {
    const question = questionNamed[id];
    const chosen = question.options?.find((o) => o.id === option);
    return { ...chosen, ...(chosen || question).outcomes?.[n] };
  }
  const decisions = () => game.life?.revolution?.past || [];
  function decided(done) {
    const [, , turn, , king] = done;
    const result = outcomeOf(done);
    const key = (name) => (name === 'KING' ? king : name && 'france/' + name);
    const change = result.regime ? { ...regimes[result.regime], ...result } : result;
    const e = { turn, nation: france, text: result.text, decided: true };
    for (const what of ['ruler', 'name']) if (change[what]) e[what] = change[what];
    if (change.crown !== undefined) e.crown = key(change.crown);
    if (change.dies) e.dies = change.dies.map(key);
    if (change.becomes) e.becomes = Object.fromEntries(Object.entries(change.becomes).map(([name, post]) => [key(name), post]).filter(([name]) => name));
    return e;
  }
  /** Whether the Terror is over, and quarrels in the Republic no longer end on the guillotine. */
  const isAfterTerror = () => isGiven('thermidor/fall', game.turn) || isGiven('danton/mercy', game.turn) || decisions().some(([id]) => id === 'year3');
  const isGiven = (given, turn) => decisions().some(([id, option, when]) => id + '/' + option === given && when <= turn);

  const NOBODY = {}; // one for every life in which nobody has died, so that what is known is good for all of them
  let known = null; // what was worked out last, and for when and whom

  function history() {
    const skipped = game.life?.missed || [];
    const lost = game.life?.died || NOBODY; // who has died of old age, and when
    const crowned = game.life?.crowned || NOBODY;
    if (known && known.turn === game.turn && known.you === game.you && known.missed === skipped.length && known.lost === lost && known.crowned === crowned && known.decided === decisions().length && known.life === game.life) return known;
    const you = game.you && keyOf(game.you);
    const missed = new Set(); // events that your being here has prevented
    const gone = (key, turn) => lost[key] < turn;
    const events = [];
    const died = new Map();
    const careers = new Map();
    const rulers = new Map();
    const crowns = new Map();
    const names = new Map();
    const all = [...timeline, ...decisions().map(decided)].filter((o) => o.turn <= game.turn).sort((a, b) => a.turn - b.turn);
    for (const e of all) {
      if ((e.given && !isGiven(e.given, e.turn)) || (you && e.who === you) || gone(e.who, e.turn) || missed.has(e.after) || skipped.includes(e.text)) {
        if (e.id) missed.add(e.id);
        continue;
      }
      events.push(e);
      for (const key of e.dies || []) if (key !== you && !gone(key, e.turn) && !/exile$/.test(careers.get(personByKey(key))?.post)) died.set(personByKey(key), e.turn); // you have your own way out
      for (const [key, post] of Object.entries(e.becomes || {})) if (!gone(key, e.turn)) careers.set(personByKey(key), { post, turn: e.turn });
      if (e.ruler) rulers.set(e.nation, e.ruler);
      if (e.name) names.set(e.nation, e.name);
      if ('crown' in e) crowns.set(e.nation, e.crown && personByKey(e.crown));
    }
    for (const [key, turn] of Object.entries(lost)) if (turn <= game.turn) died.set(personByKey(key), turn);
    for (const [id, [key, turn]] of Object.entries(crowned)) {
      const nation = nationNamed(id);
      if (turn > game.turn || events.some((e) => e.nation === nation && 'crown' in e && e.turn > turn)) continue;
      crowns.set(nation, personByKey(key));
      rulers.set(nation, personByKey(key).name);
    }
    known = { turn: game.turn, you: game.you, life: game.life, decided: decisions().length, lost, crowned, missed: skipped.length, events, died, careers, rulers, crowns, names };
    return known;
  }

  /** Everything so far, latest season first. */
  const eventsSoFar = () => history().events.slice().sort((a, b) => b.turn - a.turn);
  /** The turn someone died in, or null while they live. */
  const diedOn = (p) => history().died.get(p) ?? null;
  /** The office someone has won or lost in this campaign, unless history has moved them on since: [standing, title, turn], or null. */
  function postOf(p) {
    const post = game.life?.posts[keyOf(p)];
    return post && !(history().careers.get(p)?.turn > post[2]) ? post : null;
  }
  const careerOf = (p) => postOf(p)?.[1] || (p === game.you && game.life?.career) || history().careers.get(p)?.post || game.life?.raised[keyOf(p)] || p.position;
  /** The id of someone's standing now, which changes when ministers fall and politicians rise. */
  const standingOf = (p) => postOf(p)?.[0] || (p.standing?.id === 'ministers' && /^Former/.test(careerOf(p)) ? 'notables' : p.standing?.id);
  const rulerOf = (nation) => history().rulers.get(nation) || nation.ruler;
  const nationName = (nation) => history().names.get(nation) || nation.name;
  /** The person a nation's people answer to, or null where it is nobody we know. */
  function crownOf(nation) {
    const { crowns } = history();
    return crowns.has(nation) ? crowns.get(nation) : nation.people[0];
  }
  const peopleOf = (city) => people.filter((p) => whereIs(p) === city && diedOn(p) === null);

  Object.assign(window.GAME, { NOBODY, outcomeOf, questionNamed, isAfterTerror, timeline, LAST_TURN, eventsSoFar, diedOn, careerOf, standingOf, rulerOf, nationName, crownOf, peopleOf });
})();

/*
 * What has happened in the world so far, from data/timeline.js: who has died, who holds
 * which post, and who rules. All of it follows from the season and from who you are,
 * so none of it is saved.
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

  let known = null; // what was worked out last, and for when and whom

  function history() {
    const skipped = game.life?.missed || [];
    if (known && known.turn === game.turn && known.you === game.you && known.missed === skipped.length) return known;
    const you = game.you && keyOf(game.you);
    const missed = new Set(); // events that your being here has prevented
    const events = [];
    const died = new Map();
    const careers = new Map();
    const rulers = new Map();
    const crowns = new Map();
    const names = new Map();
    for (const e of timeline.filter((o) => o.turn <= game.turn)) {
      if ((you && e.who === you) || missed.has(e.after) || skipped.includes(e.text)) {
        if (e.id) missed.add(e.id);
        continue;
      }
      events.push(e);
      for (const key of e.dies || []) died.set(personByKey(key), e.turn);
      for (const [key, post] of Object.entries(e.becomes || {})) careers.set(personByKey(key), { post, turn: e.turn });
      if (e.ruler) rulers.set(e.nation, e.ruler);
      if (e.name) names.set(e.nation, e.name);
      if ('crown' in e) crowns.set(e.nation, e.crown && personByKey(e.crown));
    }
    known = { turn: game.turn, you: game.you, missed: skipped.length, events, died, careers, rulers, crowns, names };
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

  Object.assign(window.GAME, { timeline, LAST_TURN, eventsSoFar, diedOn, careerOf, standingOf, rulerOf, nationName, crownOf, peopleOf });
})();

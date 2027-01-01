/*
 * The standing armies: where each is, how many it has, who leads it and who serves in it.
 * All of it follows from data/armies.js and from history so far, so none of it is saved.
 */
(() => {
  const { CONTENT, game, nations, cities, people, personByKey, diedOn, careerOf, placeOf, far } = window.GAME;

  const NAVAL = /admiral|navy/i;
  const nearCity = (name, nation) => {
    const found = cities.filter((c) => c.name === name);
    return found.find((c) => c.province.nation === nation) || found[0];
  };
  /** 'A; 3 B' as [[0, 'A'], [3, 'B']]. */
  const byTurn = (text) => text.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const [, turn, what] = s.match(/^(?:(\d+) )?(.+)$/);
    return [Number(turn || 0), what];
  });

  const armies = nations.flatMap((nation) => CONTENT.armies.armies[nation.id].trim().split('\n').map((line) => {
    const [name, where, thousands, led, sent = ''] = line.split('|').map((s) => s.trim());
    const person = (who) => personByKey(who.includes('/') ? who : nation.id + '/' + who);
    return {
      name, nation,
      men: thousands * 1000,
      posts: byTurn(where).map(([turn, city]) => [turn, nearCity(city, nation)]),
      leaders: byTurn(led).map(([turn, who]) => [turn, person(who)]),
      sent: sent.split(',').map((s) => s.trim()).filter(Boolean).map(person)
    };
  }));

  /** Where an army is now. */
  const postOf = (army) => army.posts.findLast(([turn]) => turn <= game.turn)[1];

  // Every officer and general on land serves in one army for good: where they were sent, or the nearest
  const serving = new Map();
  {
    for (const army of armies) for (const [, p] of army.leaders) serving.set(p, army);
    for (const army of armies) for (const p of army.sent) serving.set(p, army);
    const onLand = (p) => (p.standing.id === 'officers' && !placeOf(p).ladder.endsWith('avy')) || (p.standing.id === 'commanders' && !NAVAL.test(p.position));
    for (const p of people.filter((o) => onLand(o) && !serving.has(o))) {
      const nearest = armies.filter((a) => a.nation === p.nation).sort((a, b) => far(a.posts[0][1], p.home) - far(b.posts[0][1], p.home))[0];
      serving.set(p, nearest);
    }
  }

  const fit = (p) => diedOn(p) === null && !/^(Prisoner|Former)/.test(careerOf(p));
  const isOfficer = (p) => p.standing.id === 'officers' || p.standing.id === 'commanders';
  const rank = (p) => (p.standing.id === 'commanders' ? 99 : p === game.you && game.life ? game.life.rank : placeOf(p).rank);

  let known = null; // who leads what, as last worked out

  /** Nobody leads two armies: the first in the list has them. */
  function commands() {
    if (known && known.turn === game.turn && known.you === game.you) return known.leaders;
    const leaders = new Map();
    const busy = new Set();
    for (const army of armies) {
      const p = army.leaders.findLast(([turn, who]) => turn <= game.turn && fit(who) && !busy.has(who))?.[1] || null;
      leaders.set(army, p);
      if (p) busy.add(p);
    }
    known = { turn: game.turn, you: game.you, leaders };
    return leaders;
  }
  /** An army's general, or null while it has none. */
  const leaderOf = (army) => commands().get(army);
  /** The army someone leads or serves in, or null. */
  function armyOf(p) {
    for (const [army, leader] of commands()) if (leader === p) return army;
    return (p.standing && isOfficer(p) && fit(p) && serving.get(p)) || null;
  }
  /** Everybody else who serves in an army, highest rank first. */
  const officersOf = (army) => people.filter((p) => leaderOf(army) !== p && isOfficer(p) && armyOf(p) === army).sort((a, b) => rank(b) - rank(a));
  const armiesIn = (place) => armies.filter((a) => postOf(a) === place || postOf(a).province === place);

  Object.assign(window.GAME, { armies, postOf, leaderOf, armyOf, officersOf, armiesIn });
})();

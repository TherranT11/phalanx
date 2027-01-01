/*
 * The standing armies: where each is, how many it has, who leads it and who serves in it.
 * All of it follows from data/armies.js and from history so far, so none of
 * it is saved, but for the generals that nations appoint when an army is without one.
 */
(() => {
  const { CONTENT, game, nations, cities, people, personByKey, diedOn, careerOf, placeOf, far, keyOf, OFFICERS, isGeneral, note, onSeason, statsOf, ageOf } = window.GAME;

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
      id: nation.id + '/' + name, name, nation,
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

  /** Who has been meant to lead an army, by history or by appointment: [turn, person], oldest first. */
  function meantFor(army) {
    const named = game.life?.generals[army.id];
    return named ? [...army.leaders, [named[1], personByKey(named[0])]].sort((a, b) => a[0] - b[0]) : army.leaders;
  }

  let known = null; // who leads what, as last worked out

  /** Nobody leads two armies: the first in the list has them. */
  function commands() {
    if (known && known.turn === game.turn && known.you === game.you && known.life === game.life) return known.leaders;
    const leaders = new Map();
    const busy = new Set();
    for (const army of armies) {
      const p = meantFor(army).findLast(([turn, who]) => turn <= game.turn && fit(who) && !busy.has(who))?.[1] || null;
      leaders.set(army, p);
      if (p) busy.add(p);
    }
    known = { turn: game.turn, you: game.you, life: game.life, leaders };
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

  // --- Appointing generals ---------------------------------------------------

  const planned = new Set(armies.flatMap((a) => a.leaders.map(([, p]) => p))); // history has a use for them
  const onLand = (p) => serving.has(p) && isOfficer(p);
  const isRaised = (p) => Boolean(game.life?.raised[keyOf(p)]);
  const aGeneral = (p) => p.standing.id === 'commanders' || isRaised(p) || (p === game.you && isGeneral());

  /**
   * Who a nation would give an army to: a general without one, or else its highest officer,
   * and of equals whoever serves there already, or lives nearest. Failing all of them, a
   * ruler who can command. You are only asked once you are a general.
   */
  function choiceFor(army) {
    const busy = new Set(commands().values());
    const free = people.filter((p) => p.nation === army.nation && fit(p) && !busy.has(p));
    const score = (p) => [planned.has(p) ? 1 : 0, aGeneral(p) ? 0 : 1, -rank(p), serving.get(p) === army ? 0 : 1, far(p.home, postOf(army))];
    const better = (a, b) => score(a).map((n, i) => n - score(b)[i]).find(Boolean) || 0;
    const soldiers = free.filter((p) => onLand(p) && (p !== game.you || aGeneral(p))).sort(better);
    const grown = (p) => parseInt(ageOf(p).replace('about ', ''), 10) >= 18;
    return soldiers[0] || free.filter((p) => p.standing.id === 'rulers' && p !== game.you && grown(p) && statsOf(p).command > 0)
      .sort((a, b) => statsOf(b).command - statsOf(a).command)[0] || null;
  }

  /** Every nation fills its empty commands, the largest armies first. */
  function appointGenerals() {
    for (const army of armies.filter((a) => !leaderOf(a)).sort((a, b) => b.men - a.men)) {
      const p = choiceFor(army);
      if (!p) continue;
      const was = careerOf(p);
      const promoted = p.standing.id === 'officers' && !aGeneral(p);
      if (promoted) game.life.raised[keyOf(p)] = OFFICERS.ladders[placeOf(p).ladder].at(-1)[0];
      game.life.generals[army.id] = [keyOf(p), game.turn];
      known = null;
      if (p === game.you) note('You are given command of the ' + army.name + '.');
      else note(p.name + (promoted ? ', ' + was + ', is made ' + careerOf(p) + ' and' : ' is') + ' given command of the ' + army.name + '.', army.nation.id);
    }
  }
  onSeason(appointGenerals);

  Object.assign(window.GAME, { isRaised, appointGenerals, armies, postOf, leaderOf, armyOf, officersOf, armiesIn });
})();

/*
 * The standing armies: where each is, how many it has, who leads it and who serves in it.
 * They begin as in data/armies.js, and only what has changed since is saved. Each army's
 * `x`, `y`, `men` and `morale` are always as they are now. How they march: marching.js.
 */
(() => {
  const { CONTENT, game, nations, cities, provinceAt, people, personByKey, diedOn, careerOf, placeOf, far, keyOf, OFFICERS, isGeneral, note, onSeason, onLife, nationNamed, cityNamed, statsOf, ageOf } = window.GAME;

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
    const start = nearCity(where, nation);
    return {
      id: nation.id + '/' + name, name, nation,
      start,
      first: { x: start.x, y: start.y, men: thousands * 1000, morale: CONTENT.battles.morale.first },
      leaders: byTurn(led).map(([turn, who]) => [turn, person(who)]),
      sent: sent.split(',').map((s) => s.trim()).filter(Boolean).map(person)
    };
  }));

  const armyById = (id) => armies.find((a) => a.id === id) || null;
  const live = (army) => {
    for (const key of Object.keys(army.first)) Object.defineProperty(army, key, { get: () => (game.life?.armies[army.id] || army.first)[key] });
    return army;
  };
  armies.forEach(live);
  const ofHistory = armies.length; // those after these were founded in this campaign
  /** Put in the armies founded in this campaign, and no others. */
  function muster() {
    armies.length = ofHistory;
    for (const { id, name, nation, city, men } of game.life?.founded || []) {
      const start = cityNamed(city);
      armies.push(live({ id, name, nation: nationNamed(nation), start, first: { x: start.x, y: start.y, men, morale: CONTENT.battles.morale.first }, leaders: [], sent: [] }));
    }
    recount();
  }
  onLife(muster);
  function changeArmy(army, change) {
    game.life.armies[army.id] = { ...(game.life.armies[army.id] || army.first), ...change };
  }
  const standing = () => armies.filter((a) => a.men > 0);

  /** The city nearest to an army, or to any other point. */
  const nearestCity = (p) => cities.reduce((a, b) => (far(a, p) <= far(b, p) ? a : b));
  const placed = new Map(); // armies' provinces, where they were last asked for
  function groundOf(army) {
    const was = placed.get(army);
    if (was && was.x === army.x && was.y === army.y) return was.province;
    const province = provinceAt(army) || nearestCity(army).province;
    placed.set(army, { x: army.x, y: army.y, province });
    return province;
  }

  // Every officer and general on land serves in one army for good: where they were sent, or the nearest
  const serving = new Map();
  {
    for (const army of armies) for (const [, p] of army.leaders) serving.set(p, army);
    for (const army of armies) for (const p of army.sent) serving.set(p, army);
    const onLand = (p) => (p.standing.id === 'officers' && !placeOf(p).ladder.endsWith('avy')) || (p.standing.id === 'commanders' && !NAVAL.test(p.position));
    for (const p of people.filter((o) => onLand(o) && !serving.has(o))) {
      const nearest = armies.filter((a) => a.nation === p.nation).sort((a, b) => far(a.start, p.home) - far(b.start, p.home))[0];
      serving.set(p, nearest);
    }
  }

  const servingIn = new Map();
  for (const p of people) if (serving.has(p)) servingIn.set(serving.get(p), [...(servingIn.get(serving.get(p)) || []), p]);

  const isBarred = (p) => p === game.you && Boolean(game.life) && game.life.barred > game.turn;
  const fit = (p) => diedOn(p) === null && !isBarred(p) && !/^(Prisoner|Former)/.test(careerOf(p));
  const isOfficer = (p) => p.standing.id === 'officers' || p.standing.id === 'commanders';
  const rank = (p) => (p.standing.id === 'commanders' ? 99 : p === game.you && game.life ? game.life.rank : placeOf(p).rank);

  /** Who has been meant to lead an army, by history or by appointment: [turn, person], oldest first. */
  function meantFor(army) {
    const named = game.life?.generals[army.id];
    return named ? [...army.leaders, [named[1], personByKey(named[0])]].sort((a, b) => a[0] - b[0]) : army.leaders;
  }

  let known = null; // who leads what, as last worked out

  /** Nobody leads two armies: the first in the list has them. Once you have one it is yours, whatever history says. */
  function commands() {
    if (known && known.turn === game.turn && known.you === game.you && known.life === game.life) return known.leaders;
    const leaders = new Map();
    const busy = new Set();
    const mine = game.life && armyById(game.life.army);
    if (mine && mine.men > 0 && fit(game.you)) {
      leaders.set(mine, game.you);
      busy.add(game.you);
    }
    // New armies first, so that history takes nobody away from them
    for (const army of [...armies.slice(ofHistory), ...armies.slice(0, ofHistory)].filter((a) => a.men > 0 && !leaders.has(a))) {
      const p = meantFor(army).findLast(([turn, who]) => turn <= game.turn && fit(who) && !busy.has(who))?.[1] || null;
      leaders.set(army, p);
      if (p) busy.add(p);
    }
    known = { turn: game.turn, you: game.you, life: game.life, leaders };
    if (game.life) {
      const led = armies.find((a) => leaders.get(a) === game.you);
      game.life.army = led ? led.id : '';
      if (led) game.life.at = nearestCity(led).id; // generals are with their army
    }
    return leaders;
  }
  /** Work out again who leads what, after something has changed. */
  const recount = () => { known = null; };
  const yourArmy = () => armies.find((a) => leaderOf(a) === game.you) || null;
  /** An army's general, or null while it has none. */
  const leaderOf = (army) => commands().get(army) || null;
  /** The army someone leads or serves in, or null. */
  function armyOf(p) {
    for (const [army, leader] of commands()) if (leader === p) return army;
    const army = p.standing && isOfficer(p) && fit(p) && serving.get(p);
    return army && army.men > 0 ? army : null;
  }
  /** Everybody else who serves in an army, highest rank first. */
  const officersOf = (army) => (servingIn.get(army) || []).filter((p) => leaderOf(army) !== p && isOfficer(p) && armyOf(p) === army).sort((a, b) => rank(b) - rank(a));
  const AT = 9; // about 25 km: near enough to a city to be in it
  const isAt = (army, city) => far(army, city) < AT && nearestCity(army) === city;
  const armiesIn = (place) => standing().filter((a) => (place.capital ? groundOf(a) === place : isAt(a, place)));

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
    const score = (p) => [planned.has(p) ? 1 : 0, aGeneral(p) ? 0 : 1, -rank(p), serving.get(p) === army ? 0 : 1, far(p.home, army)];
    const better = (a, b) => score(a).map((n, i) => n - score(b)[i]).find(Boolean) || 0;
    const soldiers = free.filter((p) => onLand(p) && (p !== game.you || aGeneral(p))).sort(better);
    const grown = (p) => parseInt(ageOf(p).replace('about ', ''), 10) >= 18;
    return soldiers[0] || free.filter((p) => p.standing.id === 'rulers' && p !== game.you && grown(p) && statsOf(p).command > 0)
      .sort((a, b) => statsOf(b).command - statsOf(a).command)[0] || null;
  }

  const byRank = (a, b) => (aGeneral(b) - aGeneral(a)) || rank(b) - rank(a) || statsOf(b).command - statsOf(a).command;
  /** Everybody a nation could still give an army to, generals first. */
  function unassigned(nation) {
    const busy = new Set(commands().values());
    return nation.people.filter((p) => p !== game.you && onLand(p) && fit(p) && !busy.has(p)).sort(byRank);
  }
  /** Give an army to somebody, who is made a general if they are not one. Returns whether they were. */
  function appoint(p, army) {
    const promoted = !aGeneral(p);
    if (promoted) game.life.raised[keyOf(p)] = OFFICERS.ladders[placeOf(p).ladder].at(-1)[0];
    game.life.generals[army.id] = [keyOf(p), game.turn];
    recount();
    return promoted;
  }

  /** Every nation fills its empty commands, the largest armies first. */
  function appointGenerals() {
    for (const army of standing().filter((a) => !leaderOf(a)).sort((a, b) => b.men - a.men)) {
      const p = choiceFor(army);
      if (!p) continue;
      const was = careerOf(p);
      const promoted = p.standing.id === 'officers' && !aGeneral(p);
      if (promoted) appoint(p, army);
      else {
        game.life.generals[army.id] = [keyOf(p), game.turn];
        recount();
      }
      if (p === game.you) note('You are given command of the ' + army.name + '.');
      else note(p.name + (promoted ? ', ' + was + ', is made ' + careerOf(p) + ' and' : ' is') + ' given command of the ' + army.name + '.', army.nation.id);
    }
  }
  onSeason(appointGenerals);

  Object.assign(window.GAME, { isRaised, aGeneral, unassigned, appoint, muster, appointGenerals, armies, standing, armyById, changeArmy, recount, yourArmy, nearestCity, groundOf, isAt, leaderOf, armyOf, officersOf, armiesIn });
})();

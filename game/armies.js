/*
 * The standing armies: where each is, how many it has, who leads it and who serves in it.
 * They begin as in data/armies.js, and only what has changed since is saved. Each army's
 * `x`, `y` and `men` are always as they are now. How they march: marching.js.
 * Morale belongs to the whole nation: one number, which all its armies share.
 */
(() => {
  const { CONTENT, game, nations, cities, provinceAt, people, personByKey, diedOn, careerOf, placeOf, far, keyOf, OFFICERS, isGeneral, note, onSeason, onLife, nationNamed, cityNamed, statsOf, yearsOf } = window.GAME;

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

  const absorbed = new Map(); // old saves: what were armies of their own, by id: { into, men }
  const armies = nations.flatMap((nation) => CONTENT.armies.armies[nation.id].trim().split('\n').map((line) => {
    const [name, where, thousands, led, sent = '', joined = ''] = line.split('|').map((s) => s.trim());
    const person = (who) => personByKey(who.includes('/') ? who : nation.id + '/' + who);
    const start = nearCity(where, nation);
    const id = nation.id + '/' + name;
    const forces = joined.split(',').map((s) => s.trim().match(/^(.+) (\d+)$/)).filter(Boolean).map(([, was, men]) => [nation.id + '/' + was, men * 1000]);
    for (const [was, men] of forces) absorbed.set(was, { into: id, men });
    return {
      id, name, nation,
      start,
      first: { x: start.x, y: start.y, men: thousands * 1000 + forces.reduce((n, [, men]) => n + men, 0) },
      leaders: byTurn(led).map(([turn, who]) => [turn, person(who)]),
      sent: sent.split(',').map((s) => s.trim()).filter(Boolean).map(person)
    };
  }));

  const armyById = (id) => armies.find((a) => a.id === id) || null;
  const live = (army) => {
    const { name } = army;
    Object.defineProperty(army, 'name', { get: () => game.life?.renamed[army.id] || name });
    for (const key of Object.keys(army.first)) Object.defineProperty(army, key, { get: () => (game.life?.armies[army.id] || army.first)[key] });
    return army;
  };
  armies.forEach(live);
  const ofHistory = armies.length; // those after these were founded in this campaign
  /** The most armies a nation can have. */
  const mostArmies = (nation) => CONTENT.armies.most[nation.id] ?? CONTENT.armies.most.others;
  for (const n of nations) if (armies.filter((a) => a.nation === n).length > mostArmies(n)) throw new Error('Too many armies: ' + n.id);

  /** Put in the armies founded in this campaign, and no others. */
  function muster() {
    armies.length = ofHistory;
    if (game.life && !game.life.merged) joinUp(game.life);
    for (const { id, name, nation, city, men } of game.life?.founded || []) {
      const start = cityNamed(city);
      armies.push(live({ id, name, nation: nationNamed(nation), start, first: { x: start.x, y: start.y, men }, leaders: [], sent: [] }));
    }
    recount();
  }
  onLife(muster);

  /** In a campaign from before nations had so few armies, the small ones join the large. */
  function joinUp(life) {
    life.merged = true;
    const begun = (id) => absorbed.get(id)?.men ?? armyById(id).first.men - [...absorbed.values()].filter((o) => o.into === id).reduce((n, o) => n + o.men, 0);
    /** Everything that was said of some armies is now said of another, which has all their men. */
    const join = (ids, into, menOf) => {
      const at = (id) => life.armies[id] || armyById(absorbed.get(id)?.into || id).first;
      const from = ids.includes(life.army) ? life.army : at(into).men > 0 ? into : ids.slice().sort((a, b) => menOf(b) - menOf(a))[0];
      const { x, y } = at(from);
      const men = ids.reduce((n, id) => n + menOf(id), 0);
      for (const id of ids) {
        if (id === into) continue;
        delete life.armies[id];
        delete life.generals[id];
        for (const c of life.columns) if (c.army === id) c.army = into;
      }
      life.orders = life.orders.filter((o) => (o.army === into || !ids.includes(o.army)) && !(ids.includes(o.target) && o.target !== into));
      life.armies[into] = { x, y, men };
      if (ids.includes(life.army)) life.army = into;
    };
    const groups = new Map();
    for (const [id, { into }] of absorbed) groups.set(into, [...(groups.get(into) || [into]), id]);
    let changed = false;
    for (const [into, ids] of groups) {
      if (!ids.some((id) => life.armies[id]) && !ids.includes(life.army)) continue; // as at the beginning
      changed = true;
      join(ids, into, (id) => life.armies[id]?.men ?? begun(id));
    }
    // New armies that are more than their nation can have join the nearest
    const menNow = (id) => life.armies[id]?.men ?? armyById(id).first.men;
    for (const nation of nations) {
      const own = [...armies.filter((a) => a.nation === nation).map((a) => a.id), ...life.founded.filter((f) => f.nation === nation.id).map((f) => f.id)].filter((id) => menNow(id) > 0);
      const extra = life.founded.filter((f) => own.includes(f.id)).sort((a, b) => (a.id === life.army) - (b.id === life.army) || menNow(a.id) - menNow(b.id)).slice(0, Math.max(0, own.length - mostArmies(nation)));
      for (const f of extra) {
        const where = (id) => life.armies[id] || armyById(id).first;
        const into = own.filter((id) => !extra.some((e) => e.id === id)).sort((a, b) => far(where(a), where(f.id)) - far(where(b), where(f.id)))[0];
        changed = true;
        join([into, f.id], into, menNow);
        life.founded = life.founded.filter((e) => e !== f);
      }
    }
    if (!changed) return;
    life.battle = null; // fought by armies that are no more
    life.reports = [];
    life.seen = {};
  }
  function changeArmy(army, change) {
    game.life.armies[army.id] = { ...(game.life.armies[army.id] || army.first), ...change };
  }
  const standing = () => armies.filter((a) => a.men > 0);

  const { morale: MORALE } = CONTENT.battles;
  /** A nation's Morale, which all its armies share. */
  const moraleOf = (nation) => game.life?.morale[nation.id] ?? MORALE.first;
  /** Add to it, or take from it. Returns by how much it changed. */
  function addMorale(nation, n) {
    const was = moraleOf(nation);
    game.life.morale[nation.id] = Math.max(0, Math.min(MORALE.most, was + n));
    return moraleOf(nation) - was;
  }

  const near = new WeakMap(); // the cities nearest to armies, where they were last asked for
  /** The city nearest to an army, or to any other point. */
  function nearestCity(p) {
    const was = near.get(p);
    if (was && was.x === p.x && was.y === p.y) return was.city;
    const city = cities.reduce((a, b) => (far(a, p) <= far(b, p) ? a : b));
    near.set(p, { x: p.x, y: p.y, city });
    return city;
  }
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

  /** The army somebody was sent to, or null. */
  const sentTo = (p) => serving.get(p) || null;
  const servingIn = new Map();
  for (const p of people) if (serving.has(p)) servingIn.set(serving.get(p), [...(servingIn.get(serving.get(p)) || []), p]);

  const isBarred = (p) => p === game.you && Boolean(game.life) && game.life.barred > game.turn;
  const fit = (p) => diedOn(p) === null && !isBarred(p) && !/^(Prisoner|Former)/.test(careerOf(p));
  const posted = new Set(armies.flatMap((a) => a.sent)); // princes and governors among them
  const isOfficer = (p) => p.standing.id === 'officers' || p.standing.id === 'commanders' || posted.has(p);
  const rank = (p) => (p.standing.id !== 'officers' ? 99 : p === game.you && game.life ? game.life.rank : placeOf(p).rank);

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
      const army = led || postOf();
      if (army) game.life.at = nearestCity(army).id; // generals are with their army
    }
    return leaders;
  }
  /** Work out again who leads what, after something has changed. */
  const recount = () => { known = null; };
  const yourArmy = () => armies.find((a) => leaderOf(a) === game.you) || null;
  /** The army you lead, or else the one you serve in as a general without an army of your own. */
  const postOf = () => yourArmy() || (aGeneral(game.you) ? armyOf(game.you) : null);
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
  const aGeneral = (p) => p.standing.id === 'commanders' || (posted.has(p) && p.standing.id !== 'officers') || isRaised(p) || (p === game.you && isGeneral());

  /**
   * Who a nation would give an army to: the general without one who has the most Command, or else its highest officer,
   * and of equals whoever serves there already, or lives nearest. Failing all of them, a
   * ruler who can command. You are only asked once you are a general.
   */
  function choiceFor(army) {
    const busy = new Set(commands().values());
    const free = people.filter((p) => p.nation === army.nation && fit(p) && !busy.has(p));
    const score = (p) => [planned.has(p) ? 1 : 0, aGeneral(p) ? 0 : 1, aGeneral(p) ? -statsOf(p).command : -rank(p), serving.get(p) === army ? 0 : 1, far(p.home, army)];
    const better = (a, b) => score(a).map((n, i) => n - score(b)[i]).find(Boolean) || 0;
    const soldiers = free.filter((p) => onLand(p) && (p !== game.you || aGeneral(p))).sort(better);
    const grown = (p) => yearsOf(p) >= 18;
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

  Object.assign(window.GAME, { sentTo, mostArmies, moraleOf, addMorale, postOf, isRaised, aGeneral, unassigned, appoint, muster, appointGenerals, armies, standing, armyById, changeArmy, recount, yourArmy, nearestCity, groundOf, isAt, leaderOf, armyOf, officersOf, armiesIn });
})();

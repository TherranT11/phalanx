/*
 * How nations stand with each other: wars, truces, coalitions and Goodwill, and who speaks
 * for each nation. It begins as in data/diplomacy.js and data/officers.js, and is kept in
 * game.life from then on. What rulers do about it is in rulers.js.
 */
(() => {
  const { CONTENT, game, nations, nationNamed, cities, provinces, areNeighbours, crownOf, diedOn, standingOf, statsOf, raiseUnrest, list, provincesOf } = window.GAME;
  const RULES = CONTENT.diplomacy;
  const { fronts } = CONTENT.officers;
  const isOn = (f, turn) => f.from <= turn && (f.to === null || turn <= f.to);
  const isWar = (f) => !f.rising && f.sides.length > 1;
  const upper = (text) => text[0].toUpperCase() + text.slice(1);

  // --- Who rules -------------------------------------------------------------

  /** Whoever speaks for a nation, or null if that is nobody in the game. */
  function headOf(nation) {
    const crown = crownOf(nation);
    if (crown && diedOn(crown) === null) return crown;
    const standing = RULES.assemblies[nation.id];
    if (!standing) return null;
    const able = nation.people.filter((p) => standingOf(p) === standing && diedOn(p) === null);
    const influence = (p) => statsOf(p).influence + (p === game.you ? 0.5 : 0); // a tie goes to you
    return able.sort((a, b) => influence(b) - influence(a))[0] || null;
  }
  /** Whether the politicians of a nation choose who leads it. */
  const isRepublic = (nation) => Boolean(RULES.assemblies[nation.id]) && (!crownOf(nation) || diedOn(crownOf(nation)) !== null);
  const influenceOf = (nation) => (headOf(nation) ? statsOf(headOf(nation)).influence : RULES.nobody);
  const ruledNations = (p) => nations.filter((n) => headOf(n) === p);
  /** Whether you decide for a nation. */
  const isYours = (nation) => Boolean(game.life) && !game.life.dead && headOf(nation) === game.you;

  /** Where a nation is governed from: its capital, or its largest city left, or null if it has none. */
  function seatOf(nation) {
    if (nation.capital.province.nation === nation) return nation.capital;
    return cities.filter((c) => c.province.nation === nation).sort((a, b) => b.population - a.population)[0] || null;
  }

  // --- How it stands ---------------------------------------------------------

  /*
   * { wars, coalitions }, with nations by id.
   *   wars         [{ id, name, a, b, since, score, taken, front }]: the nations on either side, the
   *                leader of each first; `score` is how far side a is ahead in battles and
   *                provinces; `taken` has whose every province was that fell in it; `front` is
   *                its place in data/officers.js, if it is a war of history
   *   coalitions   { id: its members, the head first }
   */
  function asInHistory(turn) {
    const wars = fronts.flatMap((f, i) => (isWar(f) && isOn(f, turn) ? [{ id: 'h' + i, name: f.name, a: f.sides.slice(0, 1), b: f.sides.slice(1), since: f.from, score: 0, taken: {}, front: i }] : []));
    const coalitions = Object.fromEntries(RULES.coalitions.map((c) => [c.id, [c.head, ...nations.map((n) => n.id).filter((id) => {
      const time = c.members[id];
      return time && time[0] <= turn && (time[1] === null || turn < time[1]);
    })]]));
    return { wars, coalitions };
  }
  let before = { turn: -1, state: null };
  function state() {
    const { life } = game;
    if (!life) {
      if (before.turn !== game.turn) before = { turn: game.turn, state: asInHistory(game.turn) };
      return before.state;
    }
    if (!life.world) life.world = asInHistory(game.turn);
    return life.world;
  }

  const pair = (a, b) => (a.id < b.id ? a.id + '/' + b.id : b.id + '/' + a.id);
  let known = { state: null, count: 0, pairs: new Set() };
  /** Everybody at war, as pairs. Asked for so often that it is worked out only when wars change. */
  function fighting() {
    const now = state();
    if (known.state !== now || known.count !== changes) {
      known = { state: now, count: changes, pairs: new Set(now.wars.flatMap((w) => w.a.flatMap((a) => w.b.map((b) => [a, b].sort().join('/'))))) };
    }
    return known.pairs;
  }
  let changes = 0;

  const atWar = (a, b) => a !== b && fighting().has(pair(a, b));
  const enemiesOf = (nation) => nations.filter((n) => atWar(n, nation));
  /** The wars going on: { war, name, a, b }, with the nations themselves. */
  const wars = () => state().wars.map((war) => ({ war, name: war.name, a: war.a.map(nationNamed), b: war.b.map(nationNamed) }));
  const sideIn = (war, nation) => (war.a.includes(nation.id) ? 'a' : war.b.includes(nation.id) ? 'b' : null);
  const other = (side) => (side === 'a' ? 'b' : 'a');
  /** The war two nations fight each other in, or null. */
  const warBetween = (a, b) => state().wars.find((w) => sideIn(w, a) && sideIn(w, b) && sideIn(w, a) !== sideIn(w, b)) || null;
  /** How far a nation is ahead in a war. */
  const scoreFor = (war, nation) => (sideIn(war, nation) === 'a' ? war.score : -war.score);

  const coalitions = RULES.coalitions.map((c) => ({ ...c, head: nationNamed(c.head) }));
  /** Everybody in a coalition now, its head first. */
  const membersOf = (c) => state().coalitions[c.id].map(nationNamed);
  const coalitionOf = (nation) => coalitions.find((c) => state().coalitions[c.id].includes(nation.id)) || null;

  /** How two nations stand: 'war', 'coalition' or 'neutral'. */
  function relationOf(a, b) {
    if (atWar(a, b)) return 'war';
    return coalitionOf(a) && coalitionOf(a) === coalitionOf(b) ? 'coalition' : 'neutral';
  }
  /** Friends let each other's armies through: those of one coalition, or with an enemy in common. */
  const allied = (a, b) => a !== b && !atWar(a, b) && (relationOf(a, b) === 'coalition' || enemiesOf(a).some((n) => atWar(n, b)));

  const atFirst = Object.fromEntries(Object.entries(RULES.goodwill).map(([key, n]) => [pair(...key.split('/').map(nationNamed)), n]));
  const goodwill = (a, b) => game.life?.goodwill[pair(a, b)] ?? atFirst[pair(a, b)] ?? 0;
  function addGoodwill(a, b, n) {
    if (a !== b) game.life.goodwill[pair(a, b)] = Math.max(-RULES.most, Math.min(RULES.most, goodwill(a, b) + n));
  }
  /** The turn until which two nations may not go to war, or 0. */
  const truceOf = (a, b) => (game.life?.truces[pair(a, b)] > game.turn ? game.life.truces[pair(a, b)] : 0);

  // --- Changing it -----------------------------------------------------------

  /** A nation's name as it is said: 'the Ottoman Empire'. */
  const called = (n) => (/Empire|Republic|States/.test(n.short) ? 'the ' : '') + n.short;
  const names = (them) => list(them.map((n) => n.short));

  /** Whether a nation could come into a war on a side without fighting its friends. */
  function canJoin(war, side, nation) {
    if (sideIn(war, nation)) return false;
    const [own, foes] = [war[side], war[other(side)]].map((ids) => ids.map(nationNamed));
    return !own.some((n) => atWar(n, nation)) && !foes.some((n) => relationOf(n, nation) === 'coalition');
  }
  function join(war, side, nation) {
    war[side].push(nation.id);
    changes++;
  }
  /** Begin a war between two lists of nations, the leaders first. */
  function beginWar(a, b, more) {
    const war = { id: 'w' + game.turn + '/' + a[0].id + '/' + b[0].id, name: 'the war of ' + a[0].short + ' against ' + b[0].short, a: a.map((n) => n.id), b: b.map((n) => n.id), since: game.turn, score: 0, taken: {}, ...more };
    state().wars.push(war);
    changes++;
    return war;
  }
  const friendsOf = (nation) => nations.filter((n) => n !== nation && (relationOf(n, nation) === 'coalition' || goodwill(n, nation) >= 2));
  /** What a declaration of war costs, whoever makes it. */
  function payForWar(by, on) {
    for (const n of friendsOf(on)) if (n !== by) addGoodwill(by, n, RULES.war.friends);
    addGoodwill(by, on, RULES.war.declared);
    const seat = seatOf(by);
    if (seat) raiseUnrest(seat.province, 'war' + on.id);
  }

  /** Two nations stop fighting: the whole war ends if both lead a side of it, or else whoever does not lead leaves it. */
  function endWar(war, one, two) {
    const now = state();
    const leads = (n) => n.id === war.a[0] || n.id === war.b[0];
    const [out, stay] = leads(one) ? [two, one] : [one, two];
    const whole = leads(one) && leads(two);
    const ends = whole ? war.a.flatMap((a) => war.b.map((b) => [a, b])) : war[other(sideIn(war, out))].map((id) => [out.id, id]);
    if (whole) now.wars = now.wars.filter((w) => w !== war);
    else war[sideIn(war, out)] = war[sideIn(war, out)].filter((id) => id !== out.id);
    changes++;
    for (const [a, b] of ends.map((p) => p.map(nationNamed))) {
      game.life.truces[pair(a, b)] = game.turn + RULES.peace.truce;
      addGoodwill(a, b, RULES.peace.goodwill);
    }
    return whole ? null : stay;
  }

  function leave(c, nation, cost) {
    const members = state().coalitions[c.id];
    state().coalitions[c.id] = members.filter((id) => id !== nation.id);
    for (const id of state().coalitions[c.id]) addGoodwill(nation, nationNamed(id), cost);
  }
  const enter = (c, nation) => state().coalitions[c.id].push(nation.id);
  /** Why a nation cannot be in a coalition, or nothing. */
  function whyNotIn(c, nation) {
    const own = coalitionOf(nation);
    if (own) return nation.short + ' belongs to the ' + own.name + '.';
    const foe = membersOf(c).find((n) => atWar(n, nation));
    return foe ? nation.short + ' is at war with ' + foe.short + ', a member.' : '';
  }

  /** A battle has been fought in a war: how many men each nation lost, by id. */
  function tally(war, lost) {
    war.battles = (war.battles || 0) + 1;
    war.fought = { ...war.fought };
    war.fallen = { ...war.fallen };
    for (const [id, men] of Object.entries(lost)) {
      war.fought[id] = (war.fought[id] || 0) + 1;
      war.fallen[id] = (war.fallen[id] || 0) + men;
    }
  }
  /** A battle won, or a province taken, by one nation from another. */
  function scored(winner, loser, province) {
    const war = warBetween(winner, loser);
    if (!war) return;
    war.score += sideIn(war, winner) === 'a' ? 1 : -1;
    if (province && !(province.name in war.taken)) war.taken[province.name] = loser.id;
  }

  /** Whether a province is held only by force: its war is not over, so that no peace has settled whose it is. */
  const isOccupied = (v) => v.nation !== v.home && state().wars.some((w) => w.taken[v.name] && w.taken[v.name] !== v.nation.id);
  /**
   * The provinces of a nation that hang together: its settled ones, and all it has occupied that
   * can be reached from them by land. Anything else it holds is cut off.
   */
  function reachOf(nation) {
    const all = provincesOf(nation);
    const settled = all.filter((v) => !isOccupied(v));
    const found = new Set(settled.length ? settled : all);
    for (const v of found) for (const o of all) if (!found.has(o) && areNeighbours(v, o)) found.add(o); // which goes through those just added as well
    return found;
  }
  /** Whether a nation could be given a province, or take it: only beside its own land, unless it was its own to begin with. */
  const mayTake = (nation, v) => v.home === nation || [...reachOf(nation)].some((o) => areNeighbours(o, v));
  /** Changes whenever the map would be drawn in other colours. */
  const coloursNow = () => provinces.filter((v) => v.nation !== v.home).map((v) => v.name + v.nation.id + isOccupied(v)).join();

  // --- Where officers can fight ----------------------------------------------

  /** Where a war is fought: where history had it, or else along the border, or at the seats of both sides. */
  function placesOf(war) {
    if (war.front !== undefined) return fronts[war.front].in;
    const land = (ids) => provinces.filter((v) => ids.includes(v.nation.id));
    const near = (from, to) => from.filter((v) => to.some((o) => areNeighbours(v, o)));
    const border = [...near(land(war.a), land(war.b)), ...near(land(war.b), land(war.a))];
    return (border.length ? border : [war.a[0], war.b[0]].map((id) => seatOf(nationNamed(id))?.province).filter(Boolean)).map((v) => v.name);
  }
  /** Everything of history's that is going on inside a nation, and every war there is. */
  const frontsNow = () => [...fronts.filter((f) => !isWar(f) && isOn(f, game.turn)), ...state().wars.map((w) => ({ name: w.name, sides: [...w.a, ...w.b], in: placesOf(w) }))];

  Object.assign(window.GAME, {
    DEALS: RULES, headOf, influenceOf, ruledNations, isYours, isRepublic, seatOf, wars, sideIn, other, warBetween, scoreFor, atWar, enemiesOf, coalitions, membersOf, coalitionOf, relationOf, allied,
    goodwill, addGoodwill, truceOf, names, called, canJoin, join, beginWar, payForWar, endWar, leave, enter, whyNotIn, scored, tally, reachOf, mayTake, isOccupied, coloursNow, frontsNow, isWar, upper
  });
})();

/*
 * What each people beyond the frontier thinks of each Roman empire: how relations
 * change, what war and peace mean on the map, raids, and the player's log of it all.
 * Marching to war is in game/hunting.js; the peaceful side is in game/settling.js,
 * game/allies.js and game/envoys.js.
 *
 *   game.relations   { franci: { west: { … }, east: { … } }, … }, each with
 *     level    a place in LEVELS, in rules/diplomacy.js
 *     ask      the turn a conciliatory people will ask to settle
 *     demand   { turn, amount }, the bribe they ask for on that turn
 *     bribe    { until, falls }: no other can be offered before then, and whether
 *              relations fall back when it ends
 *     home     the province they have settled in; from then on they are paid yearly
 *     due      the turn of the next payment
 *     call     the id of an army the empire has called on them to fight
 *   game.diplomacyLog  [{ turn, text, tone }], newest first; tone is good, bad or plain
 */
(() => {
  const {
    DIPLOMACY, TRIBES, CAMPAIGN, UNREST, game, provinceNamed, raiseRevolt
  } = window.PHALANX;

  const { RULES, WAR, RAIDS, AGGRESSIVE, NEUTRAL, CONCILIATORY, ALLIED } = DIPLOMACY;

  const EMPIRES = CAMPAIGN.powers.filter((p) => p.playable);

  const tribeNamed = (id) => TRIBES.find((t) => t.id === id);
  const relation = (tribe, power) => game.relations[tribe.id][power.id];
  const levelOf = (tribe, power) => relation(tribe, power).level;
  const rulerOfTribe = (tribe) => game.characters.find((c) => c.power === tribe && c.office === 'ruler') || null;

  function setLevel(tribe, power, level) {
    const r = relation(tribe, power);
    r.level = Math.max(WAR, Math.min(ALLIED, level));
    r.ask = r.level === CONCILIATORY ? game.turn + DIPLOMACY.turnsToAsk() : null;
  }

  /** Write a line in the player's diplomatic log. */
  function record(text, tone = 'plain') {
    game.diplomacyLog = [{ turn: game.turn, text, tone }, ...game.diplomacyLog].slice(0, RULES.logged);
  }

  const hostOf = (tribe) => game.armies.find((a) => a.power === tribe) || null;

  /** Wealth a settled people is owed each year. */
  const payFor = (tribe) => (hostOf(tribe) ? DIPLOMACY.pay(hostOf(tribe)) : 0);

  /**
   * Better or worse relations by a level or more, and what follows: at war, those of a
   * people settled inside the empire rise in revolt. Returns lines of news.
   */
  function shift(tribe, power, level) {
    setLevel(tribe, power, level);
    const r = relation(tribe, power);
    if (r.level < ALLIED) r.call = null;
    if (r.level !== WAR || !r.home) return [];
    const v = provinceNamed(r.home);
    Object.assign(r, { home: null, due: null });
    const rebels = raiseRevolt(v, 1 + Math.floor(Math.random() * UNREST.RULES.startLegions));
    return ['The ' + tribe.name + ' settled in ' + v.name + ' rise in revolt! Rebel legions: ' + rebels.legions + '.'];
  }

  const levelName = (tribe, power) => DIPLOMACY.LEVELS[levelOf(tribe, power)].name;

  /** Where relations stand in 395, or as they were saved. */
  function loadRelations(saved, log) {
    game.diplomacyLog = log || [];
    game.relations = {};
    for (const tribe of TRIBES) {
      game.relations[tribe.id] = {};
      for (const power of EMPIRES) {
        const was = saved?.[tribe.id]?.[power.id];
        game.relations[tribe.id][power.id] = was ? { ...was } : { level: NEUTRAL, ask: null };
        if (!was) setLevel(tribe, power, tribe.relations[power.id].level);
        const r = game.relations[tribe.id][power.id];
        // Saved before allies were paid
        if (r.level === ALLIED && !r.home) Object.assign(r, { home: tribe.relations[power.id].near[0], due: game.turn + RULES.payEvery });
      }
    }
    if (log) return;
    const those = (level) => TRIBES.filter((t) => levelOf(t, game.player) === level).map((t) => t.name).join(', ') || 'nobody';
    record('At war with you: ' + those(WAR) + '. Raiding your provinces: ' + those(RAIDS) + '.');
  }

  // --- War and peace on the map -------------------------------------------------

  /** One army of a people's and one of an empire's, as { tribe, empire }, or null. */
  function sides(a, b) {
    if (a.power.tribal && b.power.playable) return { tribe: a, empire: b };
    if (b.power.tribal && a.power.playable) return { tribe: b, empire: a };
    return null;
  }

  // Peoples do not fight each other unless told to.
  const isHostile = (tribe, power) => (power.playable ? levelOf(tribe, power) <= AGGRESSIVE : !power.tribal);
  const isAtWar = (tribe, power) => power.playable && levelOf(tribe, power) === WAR;

  /** Two armies that may pass each other by, unless one has orders to attack. */
  function willPass(a, b) {
    if (a.target === b || b.target === a) return false;
    const s = sides(a, b);
    if (s) return !isHostile(s.tribe.power, s.empire.power);
    // Nor do the two empires fight each other, or peoples among themselves
    return Boolean((a.power.tribal && b.power.tribal) || (a.power.playable && b.power.playable));
  }

  /** A battle begins. An empire that sought it out is at war with that people. Returns news, or null. */
  function takeOffence(a, b) {
    const s = sides(a, b);
    if (!s || s.empire.target !== s.tribe || isAtWar(s.tribe.power, s.empire.power)) return null;
    const { bribe } = relation(s.tribe.power, s.empire.power);
    if (bribe) bribe.falls = false; // it has bought nothing
    const news = shift(s.tribe.power, s.empire.power, WAR);
    if (s.empire.power !== game.player) return null;
    const line = ['The ' + s.tribe.power.name + ' are now at war with you.', ...news].join(' ');
    record(line, 'bad');
    return line;
  }

  /** A people whose host is destroyed can fight no longer. Returns news, or null. */
  function sueForPeace(tribe) {
    let news = null;
    for (const power of EMPIRES) {
      if (levelOf(tribe, power) >= NEUTRAL) continue;
      setLevel(tribe, power, NEUTRAL);
      const { bribe } = relation(tribe, power);
      if (bribe) bribe.falls = false;
      if (power !== game.player) continue;
      news = 'With their host destroyed, the ' + tribe.name + ' sue for peace.';
      record(news, 'good');
    }
    return news;
  }

  // --- Raids --------------------------------------------------------------------

  /**
   * Each raiding people picks a province and rolls. Returns [{ tribe, province }].
   */
  function rollRaids() {
    const raids = [];
    for (const tribe of TRIBES.filter(rulerOfTribe)) {
      for (const power of EMPIRES) {
        if (levelOf(tribe, power) !== RAIDS) continue;
        const near = tribe.relations[power.id].near.map(provinceNamed);
        if (!near.length) continue;
        const province = DIPLOMACY.pick(near);
        if (DIPLOMACY.raidSucceeds()) raids.push({ tribe, province });
      }
    }
    return raids;
  }

  Object.assign(window.PHALANX, {
    EMPIRES, tribeNamed, relation, levelOf, levelName, setLevel, shift, rulerOfTribe, hostOf, payFor, record,
    loadRelations, isHostile, isAtWar, willPass, takeOffence, sueForPeace, rollRaids
  });
})();

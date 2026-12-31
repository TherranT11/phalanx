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
 *              Their host then takes that empire's orders for as long as they are Allied
 *     declared the turn the empire declared war on them; it can attack from the next
 *   game.diplomacyLog  [{ turn, text, tone }], newest first; tone is good, bad or plain
 */
(() => {
  const {
    DIPLOMACY, TRIBES, CAMPAIGN, UNREST, COURT, game, isOwn, kinship, provinceNamed, characterWith, rulersOf, sendersFor, raiseRevolt, isRaiding, inGreatWar, isPressing
  } = window.PHALANX;

  const { RULES, WAR, RAIDS, AGGRESSIVE, NEUTRAL, CONCILIATORY, ALLIED } = DIPLOMACY;

  const EMPIRES = CAMPAIGN.powers.filter((p) => p.playable);

  const tribeNamed = (id) => TRIBES.find((t) => t.id === id);
  const relation = (tribe, power) => game.relations[tribe.id][power.id];
  const levelOf = (tribe, power) => relation(tribe, power).level;
  const rulerOfTribe = (tribe) => game.characters.find((c) => c.power === tribe && c.office === 'ruler') || null;

  function setLevel(tribe, power, level) {
    if (game.conquered[tribe.id]) return; // there is nobody left to think anything
    const r = relation(tribe, power);
    const was = r.level;
    r.level = Math.max(WAR, Math.min(ALLIED, level));
    // A new ally drops whatever its host was about, and waits for orders
    if (r.level === ALLIED && was < ALLIED && hostOf(tribe)) Object.assign(hostOf(tribe), { route: [], stops: [], target: null });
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
    if (r.level !== WAR || !r.home) return [];
    const v = provinceNamed(r.home);
    Object.assign(r, { home: null, due: null });
    const rebels = raiseRevolt(v, 1 + Math.floor(Math.random() * UNREST.RULES.startLegions));
    return ['The ' + tribe.name + ' settled in ' + v.name + ' rise in revolt! Rebel legions: ' + rebels.legions + '.'];
  }

  /** The empire a people has settled in, or null. */
  const settledIn = (tribe) => EMPIRES.find((p) => relation(tribe, p).home) || null;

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
    if (!game.player || log?.length || game.turn) return;
    const those = (level) => TRIBES.filter((t) => levelOf(t, game.player) === level).map((t) => t.name).join(', ') || 'nobody';
    record('At war with you: ' + those(WAR) + '. Raiding your provinces: ' + those(RAIDS) + '.');
  }

  // --- War and peace on the map -------------------------------------------------

  // Peoples do not fight each other unless told to.
  const isHostile = (tribe, power) => (power.playable ? levelOf(tribe, power) <= AGGRESSIVE : !power.tribal);
  const isAtWar = (tribe, power) => Boolean(tribe.tribal && power.playable) && levelOf(tribe, power) === WAR;

  /** Whether a power is in a war it cannot talk or buy its way out of. */
  const isToTheEnd = (tribe, power) => isAtWar(tribe, power) && (Boolean(CAMPAIGN.warsToTheEnd) || inGreatWar(tribe, power));

  /** The empire an army takes orders from: its own, or the one its people are settled in. */
  const masterOf = (a) => (a.power.tribal ? EMPIRES.find((p) => levelOf(a.power, p) === ALLIED && relation(a.power, p).home)
    : a.power.playable && a.power) || null;
  const isYours = (a) => Boolean(game.player) && masterOf(a) === game.player;
  /**
   * Whether an army of the player's side takes the player's own orders: one led by the
   * player or their family, or any at all if one of them rules. The other consul keeps
   * any that he is leading himself.
   */
  function obeysYou(a) {
    if (!isYours(a)) return false;
    const leader = characterWith(a);
    if (!COURT.RULES.onlyYourself || (leader && kinship(leader))) return true;
    return sendersFor(game.player).some(isOwn) && !rulersOf(game.player).includes(leader);
  }

  /** Whether the player, or one of their family, is at the head of an army. */
  const leadsIt = (a) => isYours(a) && (!COURT.RULES.onlyYourself || Boolean(characterWith(a) && kinship(characterWith(a))));

  /** Whose side an army is on. */
  const flagOf = (a) => masterOf(a) || a.power;

  /** Whether an empire declared war on an army's people this very turn, and so cannot attack it yet. */
  const mustWait = (a, foe) => Boolean(foe.power.tribal && masterOf(a) &&
    relation(foe.power, masterOf(a)).declared === game.turn);

  /** Two armies that may pass each other by, unless one has orders to attack. */
  function willPass(a, b) {
    const [p, q] = [flagOf(a), flagOf(b)];
    if (p === q) return true;
    const attacks = (by, foe) => by.target === foe && !mustWait(by, foe);
    if (attacks(a, b) || attacks(b, a)) return false;
    if (mustWait(a, b) || mustWait(b, a)) return true;
    if (p.tribal && q.playable) return !isHostile(p, q);
    if (q.tribal && p.playable) return !isHostile(q, p);
    // Nor do the two empires fight each other, or peoples among themselves
    return Boolean((p.tribal && q.tribal) || (p.playable && q.playable));
  }

  /**
   * Whether an empire's army would break the peace by attacking another. War cannot be
   * declared on the other empire or on Parthia, so attacking them always does.
   */
  const breaksPeace = (a, foe) => Boolean(masterOf(a) && !foe.rising && !isRaiding(foe) &&
    (!foe.power.tribal || levelOf(foe.power, masterOf(a)) !== WAR));

  /**
   * A battle begins. An empire that sought it without declaring war loses Morale, and
   * is at war with that people, if it is one. Returns news, or null.
   */
  function takeOffence(a, b) {
    const [by, foe] = a.target === b && masterOf(a) ? [a, b] : [b, a];
    if (by.target !== foe) return null;
    const power = masterOf(by);
    if (by.power.tribal && foe.power.playable && power) setLevel(by.power, foe.power, WAR); // that empire will not forget
    if (!breaksPeace(by, foe)) return null;
    const side = game.sides[power.id];
    const cost = isPressing(foe.power, power) ? 0 : RULES.ambushMorale;
    side.morale = Math.max(0, side.morale - cost);
    if (!foe.power.tribal) {
      return power === game.player ? 'Attacking the ' + foe.power.name + ' without a declaration of war costs ' +
        RULES.ambushMorale + ' Morale.' : null;
    }
    const { bribe } = relation(foe.power, power);
    if (bribe) bribe.falls = false; // it has bought nothing
    const news = shift(foe.power, power, WAR);
    if (power !== game.player) return null;
    const line = ['The ' + foe.power.name + ' are now at war with you.' + (cost ? ' Attacking without declaring it costs ' + cost + ' Morale.' : ' The Senate ordered it, so it costs no Morale.'), ...news].join(' ');
    record(line, 'bad');
    return line;
  }

  const CONCEDE = CAMPAIGN.warsToTheEnd ? ' concede. The war is won.' : ' sue for peace.';

  /** A people whose host is destroyed can fight no longer. Returns news, or null. */
  function sueForPeace(tribe) {
    if (tribe.breakaway || hostOf(tribe)) return null; // their city still holds out, or another army
    let news = null;
    for (const power of EMPIRES) {
      if (levelOf(tribe, power) >= NEUTRAL) continue;
      if (inGreatWar(tribe, power)) {
        if (power === game.player && !window.EMPIRE_ANNALS.RULES.wars[tribe.id].base) news = 'The host of the ' + tribe.name + ' is destroyed, but the war goes on until ' + tribe.seat[0] + ' is taken.';
        continue;
      }
      setLevel(tribe, power, NEUTRAL);
      const { bribe } = relation(tribe, power);
      if (bribe) bribe.falls = false;
      if (power !== game.player) continue;
      news = 'With their host destroyed, the ' + tribe.name + CONCEDE;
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
        const near = tribe.relations[power.id].near.map(provinceNamed).filter((v) => v.power === power);
        if (!near.length) continue;
        const province = DIPLOMACY.pick(near);
        if (DIPLOMACY.raidSucceeds()) raids.push({ tribe, province });
      }
    }
    return raids;
  }

  Object.assign(window.PHALANX, {
    EMPIRES, tribeNamed, relation, levelOf, levelName, settledIn, setLevel, shift, rulerOfTribe, hostOf, payFor, record,
    loadRelations, isHostile, isAtWar, isToTheEnd, masterOf, isYours, obeysYou, leadsIt, flagOf, mustWait, willPass,
    breaksPeace, takeOffence, sueForPeace, rollRaids
  });
})();

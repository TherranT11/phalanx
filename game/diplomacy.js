/*
 * What each people beyond the frontier thinks of each Roman empire, and what they do
 * about it: raids, and asking to settle. Marching to war is in game/hunting.js.
 *
 *   game.relations   { franci: { west: { level, ask }, east: … }, … }
 *                    `ask` is the turn a conciliatory people will ask to settle
 *   game.petitions   [{ tribe, province }], waiting for a governor of the player's
 */
(() => {
  const {
    DIPLOMACY, PEOPLE, TRIBES, CAMPAIGN, game, changed, governorOf, provinceNamed
  } = window.PHALANX;

  const { RULES, WAR, RAIDS, AGGRESSIVE, NEUTRAL, CONCILIATORY, ALLIED } = DIPLOMACY;
  const EMPIRES = CAMPAIGN.powers.filter((p) => p.playable);

  const relation = (tribe, power) => game.relations[tribe.id][power.id];
  const levelOf = (tribe, power) => relation(tribe, power).level;
  const rulerOfTribe = (tribe) => game.characters.find((c) => c.power === tribe && c.office === 'ruler') || null;

  function setLevel(tribe, power, level) {
    const r = relation(tribe, power);
    r.level = Math.max(WAR, Math.min(ALLIED, level));
    r.ask = r.level === CONCILIATORY ? game.turn + DIPLOMACY.turnsToAsk() : null;
  }

  /** Where relations stand in 395, or as they were saved. */
  function loadRelations(saved) {
    game.relations = {};
    for (const tribe of TRIBES) {
      game.relations[tribe.id] = {};
      for (const power of EMPIRES) {
        const was = saved?.[tribe.id]?.[power.id];
        game.relations[tribe.id][power.id] = was ? { ...was } : { level: NEUTRAL, ask: null };
        if (!was) setLevel(tribe, power, tribe.relations[power.id].level);
      }
    }
  }

  // --- War and peace on the map -------------------------------------------------

  /** One army of a people's and one of an empire's, as { tribe, empire }, or null. */
  function sides(a, b) {
    if (a.power.tribal && b.power.playable) return { tribe: a, empire: b };
    if (b.power.tribal && a.power.playable) return { tribe: b, empire: a };
    return null;
  }

  const isHostile = (tribe, power) => !power.playable || levelOf(tribe, power) <= AGGRESSIVE;
  const isAtWar = (tribe, power) => power.playable && levelOf(tribe, power) === WAR;

  /** Two armies that may pass each other by, unless one has orders to attack. */
  function willPass(a, b) {
    const s = sides(a, b);
    return Boolean(s) && !isHostile(s.tribe.power, s.empire.power) && a.target !== b && b.target !== a;
  }

  /** A battle begins. An empire that sought it out is at war with that people. Returns news, or null. */
  function takeOffence(a, b) {
    const s = sides(a, b);
    if (!s || s.empire.target !== s.tribe || isAtWar(s.tribe.power, s.empire.power)) return null;
    setLevel(s.tribe.power, s.empire.power, WAR);
    return s.empire.power === game.player ? 'The ' + s.tribe.power.name + ' are now at war with you.' : null;
  }

  /** A people whose host is destroyed can fight no longer. Returns news, or null. */
  function sueForPeace(tribe) {
    let news = null;
    for (const power of EMPIRES) {
      if (levelOf(tribe, power) >= NEUTRAL) continue;
      setLevel(tribe, power, NEUTRAL);
      if (power === game.player) news = 'With their host destroyed, the ' + tribe.name + ' sue for peace.';
    }
    return news;
  }

  // --- Raids --------------------------------------------------------------------

  /**
   * Each raiding people picks a province and rolls. A people at war that cannot
   * reach the empire by land raids it instead. Returns [{ tribe, province }].
   */
  function rollRaids() {
    const raids = [];
    for (const tribe of TRIBES.filter(rulerOfTribe)) {
      for (const power of EMPIRES) {
        const level = levelOf(tribe, power);
        const near = tribe.relations[power.id].near.map(provinceNamed);
        if (!near.length || !(level === RAIDS || (level === WAR && tribe.overseas))) continue;
        const province = DIPLOMACY.pick(near);
        if (DIPLOMACY.raidSucceeds()) raids.push({ tribe, province });
      }
    }
    return raids;
  }

  // --- Settling -----------------------------------------------------------------

  /** Peoples whose time has come ask to settle. The computer's governors answer at once. */
  function hearPetitions() {
    for (const tribe of TRIBES.filter(rulerOfTribe)) {
      for (const power of EMPIRES) {
        const r = relation(tribe, power);
        if (r.level !== CONCILIATORY || r.ask > game.turn) continue;
        const near = tribe.relations[power.id].near.map(provinceNamed).filter(governorOf);
        r.ask = game.turn + DIPLOMACY.turnsToAsk(); // if this comes to nothing
        if (!near.length) continue;
        const petition = { tribe: tribe.id, province: DIPLOMACY.pick(near).name };
        if (power === game.player) game.petitions.push(petition);
        else if (Math.random() < RULES.welcome) settle(petition);
      }
    }
  }

  const parties = ({ tribe, province }) => {
    const people = TRIBES.find((t) => t.id === tribe);
    const v = provinceNamed(province);
    return { people, v, ruler: rulerOfTribe(people), governor: governorOf(v) };
  };

  /** The next petition the player must answer, or null. */
  function nextPetition() {
    game.petitions = game.petitions.filter((p) => {
      const { ruler, governor, people } = parties(p);
      return ruler && governor && governor.power === game.player && levelOf(people, game.player) === CONCILIATORY;
    });
    return game.petitions[0] || null;
  }

  /** A people settles in a province. Returns the characters who come of it. */
  function settle(petition) {
    const { people, v } = parties(petition);
    const { power, capital } = v;
    setLevel(people, power, levelOf(people, power) + 1);
    game.sides[power.id].settlers.push(...RULES.cards);
    const young = DIPLOMACY.settlers({ people: people.kin, taken: game.characters.map((c) => c.name) })
      .map((person, i) => ({
        ...person,
        id: ['settler', people.id, game.turn, i].join('-'),
        years: RULES.settlerAge - game.turn / 4, // age when the campaign opened
        heritage: 'Half Roman, half ' + people.name.replace(/s$/, ''),
        home: capital.name, relationships: [], power, x: capital.x, y: capital.y, city: capital,
        bound: null, army: null, joining: null, route: [], stops: [], title: '', province: null, orders: [], cards: null
      }));
    for (const c of young) PEOPLE.appoint(c, null);
    game.characters.push(...young);
    return young;
  }

  function answerPetition(petition, welcome) {
    const { people, v } = parties(petition);
    game.petitions = game.petitions.filter((p) => p !== petition);
    if (!welcome) {
      changed({ notice: ['The ' + people.name + ' are turned away from ' + v.name + '. They may ask again.'] });
      return;
    }
    const young = settle(petition);
    changed({ notice: [
      'The ' + people.name + ' settle in ' + v.name + '. Relations are now ' + DIPLOMACY.LEVELS[levelOf(people, v.power)].name + '.',
      RULES.cards.length + ' new battle cards, worth 5 to 7, are shuffled among those your commanders draw.',
      'New in ' + v.capital.name + ': ' + young.map((c) => c.name).join(', ') + '.'
    ] });
  }

  Object.assign(window.PHALANX, {
    levelOf, setLevel, loadRelations, isHostile, isAtWar, willPass, takeOffence, sueForPeace, rollRaids, hearPetitions,
    nextPetition, answerPetition, petitioners: parties, rulerOfTribe
  });
})();

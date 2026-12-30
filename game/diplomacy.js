/*
 * What each people beyond the frontier thinks of each Roman empire, and what they do
 * about it: raids, asking to settle, taking bribes, and serving as paid allies. Marching to war is in game/hunting.js.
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
 *   game.petitions   [{ tribe, province }], waiting for a governor of the player's
 */
(() => {
  const {
    DIPLOMACY, PEOPLE, TRIBES, CAMPAIGN, game, changed, dateOf, governorOf, provinceNamed, raiseRevolt, rebelsIn, UNREST,
    provinceAt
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

  const hostOf = (tribe) => game.armies.find((a) => a.power === tribe) || null;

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
  function loadRelations(saved) {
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
    return s ? !isHostile(s.tribe.power, s.empire.power) : Boolean(a.power.tribal && b.power.tribal);
  }

  /** A battle begins. An empire that sought it out is at war with that people. Returns news, or null. */
  function takeOffence(a, b) {
    const s = sides(a, b);
    if (!s || s.empire.target !== s.tribe || isAtWar(s.tribe.power, s.empire.power)) return null;
    const { bribe } = relation(s.tribe.power, s.empire.power);
    if (bribe) bribe.falls = false; // it has bought nothing
    const news = shift(s.tribe.power, s.empire.power, WAR);
    return s.empire.power === game.player ? ['The ' + s.tribe.power.name + ' are now at war with you.', ...news].join(' ') : null;
  }

  /** A people whose host is destroyed can fight no longer. Returns news, or null. */
  function sueForPeace(tribe) {
    let news = null;
    for (const power of EMPIRES) {
      if (levelOf(tribe, power) >= NEUTRAL) continue;
      setLevel(tribe, power, NEUTRAL);
      const { bribe } = relation(tribe, power);
      if (bribe) bribe.falls = false;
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
        if (r.level !== CONCILIATORY || r.home || r.ask > game.turn) continue;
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
    Object.assign(relation(people, power), { home: v.name, due: game.turn + RULES.payEvery });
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
      'Each year they will be paid ' + payFor(people) + ' Wealth from the treasury.',
      'New in ' + v.capital.name + ': ' + young.map((c) => c.name).join(', ') + '.'
    ] });
  }

  // --- Bribes -------------------------------------------------------------------

  /** Peoples an empire could bribe now: at War or raiding, and not bribed already. */
  const bribable = (power) => TRIBES.filter((t) => rulerOfTribe(t) && levelOf(t, power) <= RAIDS &&
    !relation(t, power).bribe && !game.characters.some((c) => c.power === power &&
      c.orders.some((o) => o.kind === 'bribe' && o.tribe === t.id)));

  /** What a people asks for. It keeps to its price for the rest of the turn. */
  function askPrice(tribe, power) {
    const r = relation(tribe, power);
    if (r.demand?.turn !== game.turn) r.demand = { turn: game.turn, amount: DIPLOMACY.bribeAsked() };
    return r.demand.amount;
  }

  const tribeNamed = (id) => TRIBES.find((t) => t.id === id);

  function carryOutBribe(c, { tribe, cost }) {
    const people = tribeNamed(tribe);
    const r = relation(people, c.power);
    r.bribe = { until: game.turn + DIPLOMACY.bribeTurns(), falls: true };
    setLevel(people, c.power, r.level + 1);
    return 'The ' + people.name + ' take ' + cost + ' Wealth. Relations are now ' + levelName(people, c.power) +
      ', until ' + dateOf(r.bribe.until) + '.';
  }

  // --- Allies --------------------------------------------------------------------

  const payFor = (tribe) => (hostOf(tribe) ? DIPLOMACY.pay(hostOf(tribe)) : 0);

  /** Whom allies could be called to fight: hosts at war with the empire, and its rebels. */
  const enemiesOf = (power) => game.armies.filter((a) =>
    (a.power.tribal && isAtWar(a.power, power)) || a.rising?.power === power);
  const alliesOf = (power) => TRIBES.filter((t) => levelOf(t, power) === ALLIED && hostOf(t));

  function carryOutCall(c, { tribe, foe }) {
    const people = tribeNamed(tribe);
    const enemy = game.armies.find((a) => a.id === foe);
    if (levelOf(people, c.power) !== ALLIED || !enemy) return 'The call to the ' + people.name + ' came to nothing.';
    relation(people, c.power).call = foe;
    return 'The ' + people.name + ' march against ' + enemy.name + '.';
  }

  /** The army an allied host should fight: one it was called against, then any near its land. */
  function alliedFoe(host) {
    for (const power of EMPIRES.filter((p) => levelOf(host.power, p) === ALLIED)) {
      const called = game.armies.find((a) => a.id === relation(host.power, power).call);
      if (called) return called;
      for (const v of host.power.relations[power.id].near.map(provinceNamed)) {
        const foe = invaderIn(v) || rebelsIn(v);
        if (foe) return foe;
      }
    }
    return null;
  }

  /** A host at war with an empire, in one of its provinces. */
  const invaderIn = (v) => game.armies.find((o) =>
    o.power.tribal && isAtWar(o.power, v.power) && provinceAt(o) === v) || null;

  /** As a season ends: bribes wear off, and allies are paid or take offence. Returns news. */
  function keepAgreements() {
    const news = [];
    for (const tribe of TRIBES) {
      for (const power of EMPIRES) {
        const r = relation(tribe, power);
        const tell = (...lines) => { if (power === game.player) news.push(...lines); };
        if (r.call && !game.armies.some((a) => a.id === r.call)) r.call = null; // the work is done
        if (r.bribe && r.bribe.until <= game.turn) {
          const { falls } = r.bribe;
          r.bribe = null;
          if (falls && rulerOfTribe(tribe)) {
            const lines = shift(tribe, power, r.level - 1);
            tell('The bribe paid to the ' + tribe.name + ' is spent. Relations fall to ' + levelName(tribe, power) + '.', ...lines);
          }
        }
        if (!r.home || r.due > game.turn) continue;
        r.due = game.turn + RULES.payEvery;
        const owed = payFor(tribe);
        if (!owed) continue; // no host is left to pay
        if (game.treasury[power.id] >= owed) {
          game.treasury[power.id] -= owed;
          const before = r.level;
          if (before < ALLIED) shift(tribe, power, before + 1);
          tell('The ' + tribe.name + ' are paid their ' + owed + ' Wealth for the year.' +
            (r.level > before ? ' Relations rise to ' + levelName(tribe, power) + '.' : ''));
        } else {
          const lines = shift(tribe, power, r.level - 1);
          tell('The treasury cannot pay the ' + tribe.name + ' their ' + owed + ' Wealth. Relations fall to ' +
            levelName(tribe, power) + '.', ...lines);
        }
      }
    }
    return news;
  }

  Object.assign(window.PHALANX, {
    relation, bribable, askPrice, carryOutBribe, payFor, enemiesOf, alliesOf, carryOutCall, alliedFoe, invaderIn, keepAgreements,
    levelOf, setLevel, loadRelations, isHostile, isAtWar, willPass, takeOffence, sueForPeace, rollRaids, hearPetitions,
    nextPetition, answerPetition, petitioners: parties, rulerOfTribe
  });
})();

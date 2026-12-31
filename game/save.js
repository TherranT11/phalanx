/*
 * Saving a campaign, and starting or resuming one.
 */
(() => {
  const {
    DATA, SUPPLY, UNREST, PEOPLE, CAMPAIGN, game, onChange, project, provinces, farms, farmsOf, setRoute,
    setJourney, makeRebels, REBELS, characterWith, newSides,
    makeArmy, saveWorks, loadWorks, loadRelations, TRIBES, EVERYONE, commands, isUnknown, cardsOf, armyById, EMPIRES, electConsuls, rulerOf, loadSenates, enlistYouths, loadAssets, saveLands, loadLands, personal, loadAnnals, openYear, loadWars
  } = window.PHALANX;

  // The campaign is kept for as long as the browser tab is open, so Refresh
  // resumes it. Storage can be switched off in the browser; play goes on without.
  const saveKey = (power) => 'phalanx-campaign-4-' + power.id;

  /** Everything needed to carry on from here, as plain data. */
  function snapshot() {
    for (const c of game.characters) if (commands(c)) cardsOf(c); // dealt now, so a refresh cannot deal afresh
    return {
      turn: game.turn,
      you: game.you,
      characters: game.characters.filter((c) => c.power !== REBELS).map(({ id, x, y, route, city, bound, army, joining, office, province, influence, wealth, cards, orders, consular, peak, command, relationships, expecting, nextRoll, scarred, enlisted, served, deserted, rank, service, termEnds, career, ...rest }) => (
        {
          id, x, y, route, office, influence, wealth, command, cards, orders, consular, peak, relationships, expecting, nextRoll, scarred, enlisted, served, deserted, rank, service, termEnds, career: career || null, province: province && province.name,
          city: city && city.name, bound: bound && bound.name,
          army: army && army.id, joining: joining && joining.id,
          history: rest.history,
          settler: (rest.heritage || rest.born) && settlerFrom({ id, command, ...rest })
        }
      )),
      armies: game.armies.filter((a) => !a.rising).map(
        ({ id, name, number, power, post, x, y, route, legions, men, food, hungry, target }) => (
          { id, name, number, power: power.id, post, x, y, route, legions, men, food, hungry, target: target ? target.id : null }
        )
      ),
      sides: game.sides,
      treasury: game.treasury,
      couriers: game.couriers.filter((k) => !k.arrived).map(({ power, x, y, name, sent, order }) => ({ power, x, y, name, sent, order })),
      musters: game.musters,
      works: saveWorks(),
      skims: game.skims,
      requests: game.requests,
      relations: game.relations,
      petitions: game.petitions,
      diplomacyLog: game.diplomacyLog,
      senates: game.senates,
      candidates: game.candidates,
      events: game.events,
      annals: game.annals,
      conquered: game.conquered,
      siege: game.siege,
      fallen: game.fallen,
      assets: game.assets,
      births: game.births,
      familyNames: game.familyNames,
      tribes: true, // older saves have none, and are given them
      rebels: game.armies.filter((a) => a.rising).map((a) => (
        { province: a.rising.name, x: a.x, y: a.y, legions: a.legions, side: a.side, leader: personal(characterWith(a)) }
      )),
      ...saveLands(),
      unrest: provinces.map((v) => v.unrest),
      stores: provinces.map((v) => v.store),
      stripped: farms.filter((f) => f.stripped).map((f) => f.id).sort()
    };
  }

  /** Those born since, or come of a people's settling, are in no data file either. */
  const settlerFrom = ({ id, name, sex, years, command, heritage, lineage, born, home, power }) => (
    { id, name, sex, years, command, heritage, lineage, born, home, relationships: [], power: power.id });

  let unsaved = false; // changed since the player last chose Save Game
  const isUnsaved = () => unsaved;
  const markSaved = () => { unsaved = false; };

  function save() {
    if (game.battle || game.marching || !game.player) return; // a turn is saved once its marches and battles are over
    try {
      window.sessionStorage.setItem(saveKey(game.player), JSON.stringify(snapshot()));
    } catch { /* not saved */ }
  }

  onChange(() => {
    unsaved = true;
    save();
  });

  let waiting = null; // a saved game about to be opened
  const resumeFrom = (state) => { waiting = state; };

  /** Leave a saved game of another era where the page will look for it once it loads again. */
  function handOver(powerId, state) {
    try {
      window.sessionStorage.setItem(saveKey({ id: powerId }), JSON.stringify(state));
    } catch { /* that campaign starts afresh */ }
  }

  /** Start a new campaign, from the one laid out for choosing, as one of its characters. */
  function beginAs(c) {
    game.you = c.id;
    resumeFrom(snapshot());
    window.location.hash = 'campaign/' + c.power.id;
  }

  /** Orders from before the Republic had offices of its own may name one it has not. */
  const stillMakesSense = (o) => o.kind !== 'call' && !isUnknown(o.kind) && (!o.office || Boolean(PEOPLE.officeNamed(o.office))) &&
    (o.kind !== 'run' || Boolean(PEOPLE.officeNamed(o.office).elected));

  const powerWith = (id) => EVERYONE.find((p) => p.id === id);
  const cityNamed = (name) => DATA.cities.find((c) => c.name === name) || null;

  /** Put people where they were when saved. Anyone missing from the save has died. */
  function loadCharacters(saved, hadTribes) {
    game.characters = [...PEOPLE.PEOPLE, ...TRIBES.map((t) => t.ruler),
      ...(saved || []).flatMap((o) => o.settler || [])].map((person) => {
      const home = cityNamed(person.home);
      return {
        ...person,
        power: powerWith(person.power),
        x: home.x, y: home.y, city: home, bound: null, army: null, joining: null, route: [], stops: [],
        title: '', province: null, orders: [], cards: null
      };
    });
    if (!hadTribes) game.characters.filter((c) => c.power.tribal).forEach(enthrone);
    if (!saved) {
      for (const c of game.characters) c.career = PEOPLE.careerAt(c, 0);
      castCharacters();
      return;
    }
    game.characters = game.characters.filter((c) =>
      saved.some((o) => o.id === c.id) || (c.power.tribal && !hadTribes));
    const place = new Map(saved.map((o, i) => [o.id, i])); // in the order they were
    game.characters.sort((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || 0);
    for (const c of game.characters) {
      const was = saved.find((o) => o.id === c.id);
      if (!was) continue;
      const office = PEOPLE.hasOffice(was.office, c.power) ? was.office : was.office === 'magister' ? 'legate' : null;
      PEOPLE.appoint(c, office, provinces.find((v) => v.name === was.province) || null);
      Object.assign(c, {
        influence: was.influence ?? c.influence, wealth: was.wealth ?? c.wealth, command: was.command ?? c.command,
        peak: was.peak ?? c.peak,
        cards: was.cards || null, orders: (was.orders || []).filter(stillMakesSense), consular: was.consular ?? c.consular,
        relationships: was.relationships || c.relationships, expecting: was.expecting, nextRoll: was.nextRoll, scarred: was.scarred, history: was.history,
        enlisted: was.enlisted, served: was.served, deserted: was.deserted, rank: was.rank, service: was.service, termEnds: was.termEnds,
        career: was.career === undefined ? PEOPLE.careerAt(c, game.turn) : was.career
      });
      // An action the game no longer has is paid back
      for (const o of was.orders || []) if (isUnknown(o.kind)) game.treasury[c.power.id] += o.cost;
      Object.assign(c, { x: was.x, y: was.y, city: cityNamed(was.city), army: armyById(was.army) });
      setJourney(c, was.route, { city: cityNamed(was.bound), army: armyById(was.joining) });
    }
  }

  /** Put a people's ruler at the head of their army. */
  function enthrone(c) {
    const army = armyById(c.power.id + '-1');
    PEOPLE.appoint(c, 'ruler');
    Object.assign(c, { army, city: null, x: army.x, y: army.y });
  }

  /** A new game: hand out the titles, and send their holders to their posts. */
  function castCharacters() {
    for (const c of game.characters.filter((o) => !o.power.tribal)) PEOPLE.appoint(c, c.office);
    enlistYouths();
    for (const power of CAMPAIGN.powers) {
      const people = game.characters.filter((c) => c.power === power);
      PEOPLE.handOutTitles(people, {
        power,
        provinces: provinces.filter((v) => v.power === power),
        armies: game.armies.filter((a) => a.power === power)
      });
      const court = people.find((c) => c.office === 'emperor')?.city;
      for (const c of people) {
        if (!c.office) continue;
        const post = c.army || c.province?.capital || court;
        Object.assign(c, { x: post.x, y: post.y, city: c.army ? null : post });
      }
    }
    for (const c of game.characters) c.history = undefined; // nothing before the first turn counts
  }

  /** Open the player's campaign, or with no player, lay out a new one to choose from. */
  function loadCampaign() {
    let state = waiting;
    waiting = null;
    const opened = Boolean(state);
    try {
      if (game.player) state ||= JSON.parse(window.sessionStorage.getItem(saveKey(game.player)));
    } catch { /* start afresh */ }
    unsaved = Boolean(state) && !opened;
    game.turn = state ? state.turn : 0;
    loadAnnals(state?.annals);
    loadWars(state);
    loadLands(state); // before anything else asks who there is
    game.sides = newSides();
    for (const [id, was] of Object.entries(state?.sides || {})) if (game.sides[id]) Object.assign(game.sides[id], { morale: was.morale, settlers: was.settlers || [] });
    game.treasury = state?.treasury ||
      Object.fromEntries(CAMPAIGN.powers.filter((p) => p.playable).map((p) => [p.id, p.treasury]));
    game.couriers = (state?.couriers || []).filter((k) => stillMakesSense(k.order)).map((k) => ({ power: game.player.id, ...k, trail: null }));
    game.musters = state?.musters || [];
    game.skims = state?.skims || [];
    game.requests = state?.requests || [];
    game.petitions = (CAMPAIGN.settling && state?.petitions) || [];
    loadRelations(state?.relations, state?.diplomacyLog);
    loadWorks(state?.works);
    loadSenates(state?.senates);
    game.candidates = state?.candidates || [];
    game.events = state?.events || [];
    game.desertion = null;
    game.births = state?.births || [];
    game.familyNames = state?.familyNames || {};
    game.marching = null;
    game.carting = null;
    provinces.forEach((v, i) => {
      v.store = state?.stores[i] ?? farmsOf(v).length * SUPPLY.RULES.startStorePerFarm;
      v.unrest = Math.min(UNREST.RULES.mostUnrest, state?.unrest?.[i] ?? 0); // it once had no limit
    });
    for (const f of farms) f.stripped = Boolean(state && state.stripped.includes(f.id));
    game.armies = CAMPAIGN.armies.map(([owner, number, name, lon, lat, legions]) => makeArmy({
      id: owner + '-' + number, number, name, legions, power: powerWith(owner), ...project(lon, lat)
    }));
    const tribal = TRIBES.filter((t) => !t.breakaway).map((t) => makeArmy({
      id: t.id + '-1', number: t.letter, name: 'Host of the ' + t.name, legions: t.army[2], power: t,
      ...project(t.army[0], t.army[1])
    }));
    if (!state?.tribes) game.armies.push(...tribal);
    if (state) {
      const first = [...game.armies, ...tribal];
      game.armies = [...state.armies.map((was) => { // any missing were destroyed
        const a = first.find((o) => o.id === was.id) || makeArmy({ ...was, power: powerWith(was.power) });
        const { x, y, legions, men, food, hungry } = was;
        Object.assign(a, { x, y, legions, men, food, hungry });
        a.post = was.post || a.post;
        setRoute(a, was.route);
        return a;
      }), ...(state.tribes ? [] : tribal)];
    }
    loadCharacters(state?.characters, Boolean(state?.tribes));
    loadAssets(state?.assets);
    for (const r of state?.rebels || []) {
      const rebels = makeRebels(provinces.find((v) => v.name === r.province), Math.min(UNREST.RULES.most, r.legions), r, r.leader);
      rebels.side = r.side && { morale: r.side.morale };
      game.armies.push(rebels);
    }
    for (const { id, target } of state?.armies || []) {
      if (target) game.armies.find((a) => a.id === id).target = game.armies.find((a) => a.id === target) || null;
    }
    for (const power of EMPIRES) electConsuls(power);
    game.you = undefined;
    // Saved before the player was anyone: they become whoever rules
    if (game.player) game.you = state?.you !== undefined ? state.you : rulerOf(game.player)?.id ?? null;
    if (game.player) for (const text of openYear()) game.events = [...game.events, { turn: game.turn, text }];
    if (opened) save(); // so that Refresh resumes it
  }

  Object.assign(window.PHALANX, {
    snapshot, isUnsaved, markSaved, resumeFrom, handOver, beginAs, loadCampaign
  });
})();

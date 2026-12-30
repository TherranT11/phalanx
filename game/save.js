/*
 * Saving a campaign, and starting or resuming one.
 */
(() => {
  const {
    DATA, COURT, SUPPLY, PEOPLE, CAMPAIGN, game, onChange, project, provinces, farms, farmsOf, setRoute,
    setJourney, makeRebels, REBELS, characterWith, newSides,
    makeArmy
  } = window.PHALANX;

  // The campaign is kept for as long as the browser tab is open, so Refresh
  // resumes it. Storage can be switched off in the browser; play goes on without.
  const saveKey = (power) => 'phalanx-campaign-4-' + power.id;

  /** Everything needed to carry on from here, as plain data. */
  function snapshot() {
    return {
      turn: game.turn,
      characters: game.characters.filter((c) => c.power !== REBELS).map(({ id, x, y, route, city, bound, army, joining, office, province, influence, orders }) => (
        {
          id, x, y, route, office, influence, orders, province: province && province.name,
          city: city && city.name, bound: bound && bound.name,
          army: army && army.id, joining: joining && joining.id
        }
      )),
      armies: game.armies.filter((a) => !a.rising).map(
        ({ id, name, number, power, x, y, route, legions, men, food, hungry, target }) => (
          { id, name, number, power: power.id, x, y, route, legions, men, food, hungry, target: target ? target.id : null }
        )
      ),
      sides: game.sides,
      treasury: game.treasury,
      couriers: game.couriers.filter((k) => !k.arrived).map(({ x, y, name, order }) => ({ x, y, name, order })),
      musters: game.musters,
      rebels: game.armies.filter((a) => a.rising).map((a) => (
        { province: a.rising.name, x: a.x, y: a.y, legions: a.legions, side: a.side, leader: personal(characterWith(a)) }
      )),
      unrest: provinces.map((v) => v.unrest),
      stores: provinces.map((v) => v.store),
      stripped: farms.filter((f) => f.stripped).map((f) => f.id)
    };
  }

  /** What makes a rebel leader who they are; everyone else is in data/empire-characters.js. */
  const personal = (c) => c && {
    id: c.id, name: c.name, sex: c.sex, years: c.years,
    wealth: c.wealth, command: c.command, influence: c.influence, relationships: c.relationships
  };

  let unsaved = false; // changed since the player last chose Save Game
  const isUnsaved = () => unsaved;
  const markSaved = () => { unsaved = false; };

  function save() {
    if (game.battle) return; // a turn is saved once its battles are over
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

  function clearSave(power) {
    try {
      window.sessionStorage.removeItem(saveKey(power));
    } catch { /* nothing was saved */ }
  }

  const cityNamed = (name) => DATA.cities.find((c) => c.name === name) || null;
  const armyWith = (id) => game.armies.find((a) => a.id === id) || null;

  /** Put people where they were when saved. Anyone missing from the save has died. */
  function loadCharacters(saved) {
    game.characters = PEOPLE.PEOPLE.map((person) => {
      const home = cityNamed(person.home);
      return {
        ...person,
        power: CAMPAIGN.powers.find((p) => p.id === person.power),
        x: home.x, y: home.y, city: home, bound: null, army: null, joining: null, route: [], stops: [],
        title: '', province: null, orders: []
      };
    });
    if (!saved) {
      castCharacters();
      return;
    }
    game.characters = game.characters.filter((c) => saved.some((o) => o.id === c.id));
    for (const c of game.characters) {
      const was = saved.find((o) => o.id === c.id);
      PEOPLE.appoint(c, was.office, provinces.find((v) => v.name === was.province) || null);
      Object.assign(c, { influence: was.influence ?? c.influence, orders: was.orders || [] });
      Object.assign(c, { x: was.x, y: was.y, city: cityNamed(was.city), army: armyWith(was.army) });
      setJourney(c, was.route, { city: cityNamed(was.bound), army: armyWith(was.joining) });
    }
  }

  /** A new game: hand out the titles, and send their holders to their posts. */
  function castCharacters() {
    for (const c of game.characters) PEOPLE.appoint(c, c.office);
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
  }

  function loadCampaign() {
    let state = waiting;
    waiting = null;
    const opened = Boolean(state);
    try {
      state ||= JSON.parse(window.sessionStorage.getItem(saveKey(game.player)));
    } catch { /* start afresh */ }
    unsaved = Boolean(state) && !opened;
    game.turn = state ? state.turn : 0;
    game.sides = state?.sides || newSides();
    // Saves made before there was a treasury start with a full one
    game.treasury = state?.treasury ||
      Object.fromEntries(CAMPAIGN.powers.filter((p) => p.playable).map((p) => [p.id, COURT.RULES.startTreasury]));
    game.couriers = (state?.couriers || []).map((k) => ({ ...k, trail: null }));
    game.musters = state?.musters || [];
    game.marching = null;
    game.carting = null;
    provinces.forEach((v, i) => {
      v.store = state?.stores[i] ?? farmsOf(v).length * SUPPLY.RULES.startStorePerFarm;
      v.unrest = state?.unrest?.[i] ?? 0;
    });
    for (const f of farms) f.stripped = Boolean(state && state.stripped.includes(f.id));
    const powerWith = (id) => CAMPAIGN.powers.find((p) => p.id === id);
    game.armies = CAMPAIGN.armies.map(([owner, number, name, lon, lat, legions]) => makeArmy({
      id: owner + '-' + number, number, name, legions, power: powerWith(owner), ...project(lon, lat)
    }));
    if (state) {
      const first = game.armies;
      game.armies = state.armies.map((was) => { // any missing were destroyed
        const a = first.find((o) => o.id === was.id) || makeArmy({ ...was, power: powerWith(was.power) });
        const { x, y, legions, men, food, hungry } = was;
        Object.assign(a, { x, y, legions, men, food, hungry });
        setRoute(a, was.route);
        return a;
      });
    }
    loadCharacters(state?.characters);
    for (const r of state?.rebels || []) {
      const rebels = makeRebels(provinces.find((v) => v.name === r.province), r.legions, r, r.leader);
      rebels.side = r.side;
      game.armies.push(rebels);
    }
    for (const { id, target } of state?.armies || []) {
      if (target) game.armies.find((a) => a.id === id).target = game.armies.find((a) => a.id === target) || null;
    }
    if (opened) save(); // so that Refresh resumes it
  }

  Object.assign(window.PHALANX, {
    snapshot, isUnsaved, markSaved, resumeFrom, clearSave, loadCampaign
  });
})();

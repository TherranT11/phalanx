/*
 * Saving a campaign, and starting or resuming one.
 */
(() => {
  const {
    DATA, SUPPLY, PEOPLE, CAMPAIGN, game, onChange, project, provinces, farms, farmsOf, setRoute,
    setJourney, makeRebels, newSides
  } = window.PHALANX;

  // The campaign is kept for as long as the browser tab is open, so Refresh
  // resumes it. Storage can be switched off in the browser; play goes on without.
  const saveKey = (power) => 'phalanx-campaign-3-' + power.id;

  function save() {
    if (game.battle) return; // a turn is saved once its battles are over
    const state = {
      turn: game.turn,
      characters: game.characters.map(({ id, x, y, route, city, bound, army, joining, office, province }) => (
        {
          id, x, y, route, office, province: province && province.name,
          city: city && city.name, bound: bound && bound.name,
          army: army && army.id, joining: joining && joining.id
        }
      )),
      armies: game.armies.filter((a) => !a.rising).map(
        ({ id, x, y, route, legions, men, food, hungry, target }) => (
          { id, x, y, route, legions, men, food, hungry, target: target ? target.id : null }
        )
      ),
      sides: game.sides,
      rebels: game.armies.filter((a) => a.rising).map(({ rising, x, y, legions, side, commander }) => (
        { province: rising.name, x, y, legions, side, commander }
      )),
      unrest: provinces.map((v) => v.unrest),
      stores: provinces.map((v) => v.store),
      stripped: farms.filter((f) => f.stripped).map((f) => f.id)
    };
    try {
      window.sessionStorage.setItem(saveKey(game.player), JSON.stringify(state));
    } catch { /* not saved */ }
  }

  onChange(save);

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
        title: '', province: null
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
      Object.assign(c, { x: was.x, y: was.y, city: cityNamed(was.city), army: armyWith(was.army) });
      setJourney(c, was.route, { city: cityNamed(was.bound), army: armyWith(was.joining) });
    }
  }

  /** A new game: hand out the titles, and send their holders to their posts. */
  function castCharacters() {
    for (const c of game.characters) PEOPLE.appoint(c, c.office);
    for (const power of CAMPAIGN.powers.filter((p) => p.playable)) {
      const people = game.characters.filter((c) => c.power === power);
      PEOPLE.handOutTitles(people, {
        provinces: provinces.filter((v) => v.power === power),
        armies: game.armies.filter((a) => a.power === power)
      });
      const court = people.find((c) => c.office === 'emperor').city;
      for (const c of people) {
        if (!c.office) continue;
        const post = c.army || c.province?.capital || court;
        Object.assign(c, { x: post.x, y: post.y, city: c.army ? null : post });
      }
    }
  }

  function loadCampaign() {
    let state = null;
    try {
      state = JSON.parse(window.sessionStorage.getItem(saveKey(game.player)));
    } catch { /* start afresh */ }
    game.turn = state ? state.turn : 0;
    game.sides = state?.sides || newSides();
    game.marching = null;
    game.carting = null;
    provinces.forEach((v, i) => {
      v.store = state?.stores[i] ?? farmsOf(v).length * SUPPLY.RULES.startStorePerFarm;
      v.unrest = state?.unrest?.[i] ?? 0;
    });
    for (const f of farms) f.stripped = Boolean(state && state.stripped.includes(f.id));
    game.armies = CAMPAIGN.armies.map(([owner, number, name, commander, lon, lat, legions]) => {
      const id = owner + '-' + number;
      const a = {
        id, number, name, commander, legions,
        power: CAMPAIGN.powers.find((p) => p.id === owner),
        ...project(lon, lat),
        men: legions * CAMPAIGN.menPerLegion,
        hungry: 0, // seasons in a row without enough food
        route: [],
        stops: []
      };
      a.post = { x: a.x, y: a.y };
      a.food = SUPPLY.need(a) * SUPPLY.RULES.startSeasons;
      const saved = state && state.armies.find((o) => o.id === id);
      if (saved) {
        const { x, y, legions: left = legions, men, food, hungry } = saved;
        Object.assign(a, { x, y, legions: left });
        if (men) Object.assign(a, { men, food, hungry }); // older saves have no Parthian strengths
        setRoute(a, saved.route);
      }
      return a;
    }).filter((a) => !state || state.armies.some((o) => o.id === a.id)); // the rest were destroyed
    for (const r of state?.rebels || []) {
      game.armies.push(makeRebels(provinces.find((v) => v.name === r.province), r.legions, r));
      const rebels = game.armies.at(-1);
      rebels.side = r.side || null;
      rebels.commander = r.commander || rebels.commander;
    }
    for (const { id, target } of state?.armies || []) {
      if (target) game.armies.find((a) => a.id === id).target = game.armies.find((a) => a.id === target) || null;
    }
    loadCharacters(state?.characters);
  }

  Object.assign(window.PHALANX, { clearSave, loadCampaign });
})();

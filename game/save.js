/*
 * Saving a campaign, and starting or resuming one.
 */
(() => {
  const {
    DATA, SUPPLY, PEOPLE, CAMPAIGN, game, onChange, project, provinces, farms, farmsOf, setRoute,
    setJourney, makeRebels
  } = window.PHALANX;

  // The campaign is kept for as long as the browser tab is open, so Refresh
  // resumes it. Storage can be switched off in the browser; play goes on without.
  const saveKey = (power) => 'phalanx-campaign-2-' + power.id;

  function save() {
    const state = {
      turn: game.turn,
      characters: game.characters.map(({ id, x, y, route, city, bound, army, joining }) => (
        {
          id, x, y, route,
          city: city && city.name, bound: bound && bound.name,
          army: army && army.id, joining: joining && joining.id
        }
      )),
      armies: game.armies.filter((a) => !a.rising).map(({ id, x, y, route, men, food, hungry }) => ({ id, x, y, route, men, food, hungry })),
      rebels: game.armies.filter((a) => a.rising).map(({ rising, x, y, legions }) => (
        { province: rising.name, x, y, legions }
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

  function loadCharacters(saved) {
    const cityNamed = (name) => DATA.cities.find((c) => c.name === name) || null;
    const armyWith = (id) => game.armies.find((a) => a.id === id) || null;
    game.characters = PEOPLE.PEOPLE.map((person) => {
      const home = cityNamed(person.home);
      const c = {
        ...person,
        power: CAMPAIGN.powers.find((p) => p.id === person.power),
        x: home.x, y: home.y, city: home, bound: null, army: null, joining: null, route: [], stops: []
      };
      const was = saved && saved.find((o) => o.id === c.id);
      if (was) {
        Object.assign(c, { x: was.x, y: was.y, city: cityNamed(was.city), army: armyWith(was.army) });
        setJourney(c, was.route, { city: cityNamed(was.bound), army: armyWith(was.joining) });
      }
      return c;
    });
  }

  function loadCampaign() {
    let state = null;
    try {
      state = JSON.parse(window.sessionStorage.getItem(saveKey(game.player)));
    } catch { /* start afresh */ }
    game.turn = state ? state.turn : 0;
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
        food: 0,
        hungry: 0, // seasons in a row without enough food
        route: [],
        stops: []
      };
      if (a.power.playable) a.food = SUPPLY.need(a) * SUPPLY.RULES.startSeasons;
      const saved = state && state.armies.find((o) => o.id === id);
      if (saved) {
        const { x, y, men, food, hungry } = saved;
        Object.assign(a, { x, y, men, food, hungry });
        setRoute(a, saved.route);
      }
      return a;
    });
    for (const r of state?.rebels || []) {
      game.armies.push(makeRebels(provinces.find((v) => v.name === r.province), r.legions, r));
    }
    loadCharacters(state?.characters);
  }

  Object.assign(window.PHALANX, { clearSave, loadCampaign });
})();

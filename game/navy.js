/*
 * The navies: building ships, moving fleets, who rules which sea, and the race for dreadnoughts.
 * It is given what it needs by campaign.js.
 */
(() => {
  const { CONTENT, project } = window.GAME;
  const { navy: rules } = CONTENT;

  const newNavy = (id) => ({
    points: 0, // ship points that no ship has used yet
    building: [], // ships under construction: { ship (its id), paid (ship points), fleet (its name) }
    fleets: structuredClone(rules.fleets[id]).map((fleet) => ({ ...fleet, hasSailed: false })),
    launched: {}, // how many of each ship have been built
    race: null // the rival whose dreadnought is to be answered: { by, left (seasons) }
  });

  function makeNavies({ state, realms, yearOf, announce, change, changePrestige, hasFulfilled, pointsFor }) {
    const DREADNOUGHT = rules.ships.findIndex((s) => s.id === 'dreadnought');
    const MOST = 20; // ship points that can be kept
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const shipOf = (id) => rules.ships.find((s) => s.id === id);
    const seaOf = (id) => rules.seas.find((s) => s.id === id);
    const realmOf = (id) => realms.find((r) => r.nation.id === id);
    const nameOf = (id) => realmOf(id).nation.short;
    const add = (fleets) => rules.ships.map((_, i) => sum(fleets.map((f) => f.ships[i])));

    // --- Seas ----------------------------------------------------------------

    const shipsIn = (realm, sea) => add(realm.navy.fleets.filter((f) => f.sea === sea));
    /** What ships are worth in a sea: old battleships are outdated where others have dreadnoughts, and these have none. */
    function strengthIn(realm, sea, ships = shipsIn(realm, sea)) {
      const isBehind = !shipsIn(realm, sea)[DREADNOUGHT] && realms.some((r) => r !== realm && shipsIn(r, sea)[DREADNOUGHT]);
      return sum(ships.map((n, i) => n * ((isBehind && rules.ships[i].outdated) || rules.ships[i].strength)));
    }
    /** Who has ships in a sea, the strongest first, and the id of who rules it, or ''. */
    function standing(sea) {
      const fleets = realms.map((r) => ({ nation: r.nation, strength: strengthIn(r, sea) })).filter((f) => f.strength > 0)
        .sort((a, b) => b.strength - a.strength);
      const [first, second] = fleets;
      return { fleets, ruler: first && first.strength - (second?.strength || 0) >= rules.superiority ? first.nation.id : '' };
    }
    const getSeas = () => rules.seas.map((sea) => ({ ...sea, ...standing(sea.id) }));

    const NEAR = 120; // world units: a port further than this from every shore is on some other water
    const shores = rules.seas.flatMap((sea) => sea.shores.map((at) => ({ sea: sea.id, ...project(...at) })));
    /** The seas that a province has ports on. */
    const coastsOf = (province) => [...new Set(province.cities.filter((c) => c.port).map((c) => {
      const far = (s) => Math.hypot(s.x - c.x, s.y - c.y);
      const nearest = shores.reduce((a, b) => (far(b) < far(a) ? b : a));
      return far(nearest) <= NEAR ? nearest.sea : '';
    }).filter(Boolean))];
    /** What ruling a sea adds to the strength of a nation in a battle on its coast. */
    const gunsFor = (id, province) => (coastsOf(province).some((sea) => standing(sea).ruler === id) ? rules.guns : 0);

    // --- Fleets --------------------------------------------------------------

    function canPass(realm, from, to) {
      const { seas, open, ambition: [id, ambition] } = rules.straits;
      if (![from, to].every((sea) => seas.includes(sea))) return true;
      return open.includes(realm.nation.id) || (realm.nation.id === id && hasFulfilled(realm, ambition));
    }
    const routesOf = (realm, fleet) => seaOf(fleet.sea).next.filter((to) => canPass(realm, fleet.sea, to)).map(seaOf);
    /** Sends a fleet to the sea beside its own: one each season. */
    function sail(realm, name, to) {
      const fleet = realm.navy.fleets.find((f) => f.name === name);
      if (fleet.hasSailed || !routesOf(realm, fleet).some((sea) => sea.id === to)) return;
      fleet.sea = to;
      fleet.hasSailed = true;
    }

    // --- Ships ---------------------------------------------------------------

    /** All the ships of a realm, by kind, and with those being built if wanted. */
    function shipsOf(realm, withBuilding = false) {
      const ships = add(realm.navy.fleets);
      return withBuilding ? ships.map((n, i) => n + realm.navy.building.filter((b) => b.ship === rules.ships[i].id).length) : ships;
    }
    const dreadnoughtsOf = (realm) => shipsOf(realm, true)[DREADNOUGHT];
    const incomeOf = (realm) => (state.turn % rules.yards[realm.nation.id] ? 0 : 1) + pointsFor(realm);

    function shipObstacle(realm, { from }) {
      if (from > yearOf(state.turn)) return 'From ' + from;
      return realm.navy.building.length >= rules.slips ? 'Every slipway is in use' : '';
    }
    /** Begins to build a ship. Rivals with fewer dreadnoughts have to answer one. */
    function layDown(realm, ship, fleet = realm.navy.fleets[0].name) {
      if (shipObstacle(realm, ship) || !realm.navy.fleets.some((f) => f.name === fleet)) return;
      realm.navy.building.push({ ship: ship.id, paid: 0, fleet });
      if (ship.id !== 'dreadnought') return;
      announce(realm, 'has laid down a dreadnought!');
      for (const rival of rules.rivals[realm.nation.id].map(realmOf)) {
        if (!rival.navy.race && dreadnoughtsOf(rival) < dreadnoughtsOf(realm)) rival.navy.race = { by: realm.nation.id, left: rules.race.seasons };
      }
    }

    /** The yards work for a season. Returns sentences. */
    function build(realm) {
      const { navy } = realm;
      const news = [];
      navy.points += incomeOf(realm);
      for (const one of navy.building) {
        const paid = Math.min(rules.pace, shipOf(one.ship).cost - one.paid, navy.points);
        one.paid += paid;
        navy.points -= paid;
      }
      navy.points = Math.min(MOST, navy.points);
      for (const { ship: id, fleet: name } of navy.building.filter((b) => b.paid >= shipOf(b.ship).cost)) {
        const ship = shipOf(id);
        navy.fleets.find((f) => f.name === name).ships[rules.ships.indexOf(ship)]++;
        const called = rules.names[realm.nation.id]?.[id][navy.launched[id] || 0];
        navy.launched[id] = (navy.launched[id] || 0) + 1;
        if (ship.prestige) {
          changePrestige(realm, ship.prestige);
          announce(realm, 'has launched a dreadnought' + (called ? ', the ' + called : '') + '!');
        }
        news.push('Launched: ' + (called ? 'the ' + called + ', a ' + ship.name.toLowerCase() : 'a ' + ship.name.toLowerCase()) + ' for the ' + name + '.' + (ship.prestige ? ' +' + ship.prestige + ' Prestige.' : ''));
      }
      navy.building = navy.building.filter((b) => b.paid < shipOf(b.ship).cost);
      for (const fleet of navy.fleets) fleet.hasSailed = false;
      return news;
    }

    /** Whether the dreadnought of a rival has been answered, as a season begins. Returns sentences. */
    function runRace(realm) {
      const { race } = realm.navy;
      if (!race) return [];
      if (dreadnoughtsOf(realm) >= dreadnoughtsOf(realmOf(race.by))) {
        realm.navy.race = null;
        return ['You have as many dreadnoughts as ' + nameOf(race.by) + ' again.'];
      }
      if (--race.left > 0) return [];
      realm.navy.race = null;
      change(realm.nation.id, 'morale', -rules.race.morale);
      return ['The dreadnoughts of ' + nameOf(race.by) + ' go unanswered: −' + rules.race.morale + ' Morale.'];
    }

    /** What the game builds: as many cruisers as battleships, until it is time for dreadnoughts. Returns sentences. */
    function actAsAdmiral(realm) {
      const year = yearOf(state.turn);
      const ofKind = (id) => shipOf(id);
      const [cruisers, battleships] = shipsOf(realm);
      const ship = !shipObstacle(realm, ofKind('dreadnought')) ? ofKind('dreadnought') : ofKind(cruisers > battleships ? 'battleship' : 'cruiser');
      if (realm.navy.building.length || (year >= rules.saving && ship.id !== 'dreadnought')) return [];
      // It joins the fleet that is furthest behind in its sea
      const lead = (fleet) => strengthIn(realm, fleet.sea) - Math.max(0, ...realms.filter((r) => r !== realm).map((r) => strengthIn(r, fleet.sea)));
      layDown(realm, ship, realm.navy.fleets.reduce((a, b) => (lead(b) < lead(a) ? b : a)).name);
      return ['The Head of the Navy has laid down a ' + ship.name.toLowerCase() + '.'];
    }

    // --- Saving --------------------------------------------------------------

    const isCount = (n) => Number.isInteger(n) && n >= 0;
    /** Takes up a saved navy. Campaigns from before V0.21.0 have none. */
    function restore(realm, kept) {
      if (!kept) return;
      const { navy } = realm;
      const isFleet = (name) => navy.fleets.some((f) => f.name === name);
      if (isCount(kept.points)) navy.points = kept.points;
      for (const fleet of navy.fleets) {
        const old = kept.fleets?.find((f) => f?.name === fleet.name);
        if (!old || !seaOf(old.sea) || !Array.isArray(old.ships) || !old.ships.every(isCount)) continue;
        Object.assign(fleet, { sea: old.sea, hasSailed: Boolean(old.hasSailed), ships: fleet.ships.map((_, i) => old.ships[i] || 0) });
      }
      if (Array.isArray(kept.building)) navy.building = kept.building.filter((b) => shipOf(b?.ship) && isCount(b.paid) && isFleet(b.fleet));
      for (const { id } of rules.ships) if (isCount(kept.launched?.[id])) navy.launched[id] = kept.launched[id];
      if (realmOf(kept.race?.by) && kept.race.left > 0) navy.race = kept.race;
    }

    return { getSeas, strengthIn, gunsFor, coastsOf, routesOf, sail, shipsOf, incomeOf, shipObstacle, layDown, build, runRace, actAsAdmiral, restore };
  }

  Object.assign(window.GAME, { newNavy, makeNavies });
})();

/*
 * The navies: building ships, moving fleets, and who rules which sea.
 * It is given what it needs by campaign.js.
 */
(() => {
  const { CONTENT, project } = window.GAME;
  const { navy: rules } = CONTENT;

  const newNavy = (id) => ({
    points: 0, // ship points that no ship has used yet
    building: [], // ships under construction: { ship (its id), paid (ship points), fleet (its name) }
    fleets: structuredClone(rules.fleets[id]).map((fleet) => ({
      ...fleet,
      hasSailed: false,
      order: 'patrol', // what it does this season
      host: '', // the power it visits, if that is its order
      drill: 0, // seasons of training towards the next point of skill
      skill: 0, // strength that training has added
      guarded: 0 // seasons of protecting trade towards the next point of heavy industry
    })),
    projects: [], // the ids of those that are done
    project: null, // the one under way: { id, left (seasons) }
    launched: {} // how many of each ship have been built
  });

  function makeNavies({ state, realms, yearOf, announce, changePrestige, hasFulfilled, pointsFor, addHeavy, hostsOf, winOver }) {
    const ESCORT = rules.ships.findIndex((s) => s.escorts);
    const BATTLESHIP = rules.ships.findIndex((s) => s.id === 'battleship');
    const TRAINING = 0.5; // what a fleet in training is worth
    const LARGE = 2; // the strength from which a ship can be escorted
    const DREADNOUGHT = rules.ships.findIndex((s) => s.id === 'dreadnought');
    const MOST = 20; // ship points that can be kept
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const shipOf = (id) => rules.ships.find((s) => s.id === id);
    const seaOf = (id) => rules.seas.find((s) => s.id === id);
    const realmOf = (id) => realms.find((r) => r.nation.id === id);
    const nameOf = (id) => realmOf(id).nation.short;
    const orderOf = (id) => rules.orders.find((o) => o.id === id);
    const projectOf = (id) => rules.projects.find((p) => p.id === id);
    const has = (realm, id) => realm.navy.projects.includes(id);
    const add = (fleets) => rules.ships.map((_, i) => sum(fleets.map((f) => f.ships[i])));

    // --- Seas ----------------------------------------------------------------

    const shipsIn = (realm, sea) => add(realm.navy.fleets.filter((f) => f.sea === sea));
    /** How many of some ships are large enough to be escorted. */
    const largeOf = (ships) => sum(ships.filter((_, i) => rules.ships[i].strength >= LARGE));
    /** What a fleet is worth in its sea, without its escorts: old battleships are outdated where others have dreadnoughts, and its side has none. */
    function fleetStrength(realm, { sea, ships, order, skill }) {
      const isBehind = !shipsIn(realm, sea)[DREADNOUGHT] && realms.some((r) => r !== realm && shipsIn(r, sea)[DREADNOUGHT]);
      const worth = sum(ships.map((n, i) => n * ((isBehind && rules.ships[i].outdated) || rules.ships[i].strength)));
      const guns = has(realm, 'gunnery') ? Math.floor(ships[BATTLESHIP] / projectOf('gunnery').pair) : 0;
      return (worth && worth + guns + skill) * (order === 'train' ? TRAINING : 1);
    }
    /** What the fleets of a realm are worth together in a sea. Those in training have no part in escorting. */
    function strengthIn(realm, sea) {
      const fleets = realm.navy.fleets.filter((f) => f.sea === sea);
      const ready = add(fleets.filter((f) => f.order !== 'train'));
      return sum(fleets.map((f) => fleetStrength(realm, f))) + Math.min(ready[ESCORT], largeOf(ready)) * rules.ships[ESCORT].escorts;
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
    const gunsFor = (id, province) => (!(realmOf(province.nation.id) && has(realmOf(province.nation.id), 'fortress')) && coastsOf(province).some((sea) => standing(sea).ruler === id) ? rules.guns : 0);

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
      Object.assign(fleet, { sea: to, hasSailed: true, order: 'patrol', host: '', guarded: 0 });
    }

    /** The powers that a fleet can visit: those with a port on its sea that foreign ambitions involve. */
    const portsOf = (realm, { sea }) => hostsOf(realm).filter((id) => realmOf(id).nation.provinces.some((v) => coastsOf(v).includes(sea)));
    /** Why a fleet cannot be given an order now, or '' if it can. */
    function orderObstacle(realm, fleet, id) {
      if (fleet.hasSailed) return 'It has sailed this season';
      if (!sum(fleet.ships)) return 'It has no ships';
      if (id === 'train' && fleet.skill >= orderOf(id).most) return 'Its crews are as good as they get';
      if ((id === 'train' || id === 'trade') && !fleetStrength(realm, fleet)) return 'Destroyers cannot do that alone';
      if (id === 'flag' && !portsOf(realm, fleet).length) return 'No power here matters to our ambitions';
      if (id !== 'trade') return '';
      if (standing(fleet.sea).ruler !== realm.nation.id) return 'You do not rule this sea';
      return realm.navy.fleets.some((f) => f !== fleet && f.order === 'trade') ? 'Another fleet protects trade' : '';
    }
    function giveOrder(realm, name, id, host = '') {
      const fleet = realm.navy.fleets.find((f) => f.name === name);
      if (orderObstacle(realm, fleet, id) || (id === 'flag' && !portsOf(realm, fleet).includes(host))) return;
      Object.assign(fleet, { order: id, host });
    }

    /** What the orders of the season have brought. Returns sentences. */
    function carryOut(realm) {
      const news = [];
      for (const fleet of realm.navy.fleets) {
        const { name, order } = fleet;
        const { seasons, most, heavy } = orderOf(order);
        if (order === 'train' && ++fleet.drill >= seasons) {
          fleet.drill = 0;
          fleet.skill++;
          news.push('The ' + name + ' is better trained: +1 Strength, for good.');
          if (fleet.skill >= most) fleet.order = 'patrol';
        }
        if (order === 'flag') {
          winOver(realm, fleet.host);
          news.push('The ' + name + ' has visited ' + nameOf(fleet.host) + ': +1 to the next ambition that involves it.');
          Object.assign(fleet, { order: 'patrol', host: '' });
        }
        if (order === 'trade') {
          if (standing(fleet.sea).ruler !== realm.nation.id) {
            news.push('You do not rule the ' + seaOf(fleet.sea).name + ' any more. The ' + name + ' can no longer protect your trade.');
            Object.assign(fleet, { order: 'patrol', guarded: 0 });
          } else if (++fleet.guarded >= seasons) {
            fleet.guarded = 0;
            const growth = addHeavy(realm, heavy);
            news.push('Protected trade: +' + heavy + ' point of Heavy Industry.' + (growth ? ' +' + growth + ' Industrial Production, to be given out.' : ''));
          }
        }
      }
      return news;
    }

    // --- Ships ---------------------------------------------------------------

    /** All the ships of a realm, by kind. */
    const shipsOf = (realm) => add(realm.navy.fleets);
    const incomeOf = (realm) => (state.turn % rules.yards[realm.nation.id] ? 0 : 1) + pointsFor(realm);

    const byCost = (ships) => ships.sort((a, b) => a.cost - b.cost);
    /** The ships that a realm can build, the cheapest first. */
    const openShips = (realm) => byCost(rules.ships.filter(({ needs }) => !needs || has(realm, needs)));
    /** The ships that the world has heard of: those that some power can build. */
    const knownShips = () => byCost(rules.ships.filter(({ needs }) => !needs || realms.some((r) => has(r, needs))));
    const slipsOf = (realm) => rules.slips + sum(rules.projects.filter((p) => p.slips && has(realm, p.id)).map((p) => p.slips));

    /** The projects that are not done yet, and that there can be by now. */
    const openProjects = (realm) => rules.projects.filter(({ id, from }) => !has(realm, id) && !(from > yearOf(state.turn)));
    function projectObstacle(realm, { id, cost }) {
      if (realm.navy.project) return realm.navy.project.id === id ? 'Under way' : 'One project at a time';
      return realm.navy.points < cost ? 'Not enough Ship Points' : '';
    }
    function beginProject(realm, project) {
      if (!openProjects(realm).includes(project) || projectObstacle(realm, project)) return;
      realm.navy.points -= project.cost;
      realm.navy.project = { id: project.id, left: project.seasons };
    }
    /** The project goes on for a season. Returns sentences. */
    function runProject(realm) {
      const { navy } = realm;
      if (!navy.project || --navy.project.left > 0) return [];
      const { id, name, about, news } = projectOf(navy.project.id);
      navy.projects.push(id);
      navy.project = null;
      if (news) announce(realm, news);
      return [name + ': done. ' + about];
    }

    function shipObstacle(realm, ship) {
      if (!openShips(realm).includes(ship)) return 'Not unlocked yet';
      return realm.navy.building.length >= slipsOf(realm) ? 'Every slipway is in use' : '';
    }
    /** Begins to build a ship. */
    function layDown(realm, ship, fleet = realm.navy.fleets[0].name) {
      if (shipObstacle(realm, ship) || !realm.navy.fleets.some((f) => f.name === fleet)) return;
      realm.navy.building.push({ ship: ship.id, paid: 0, fleet });
      if (ship.id === 'dreadnought') announce(realm, 'has laid down a dreadnought!');
    }

    /** The yards work for a season. Returns sentences. */
    function build(realm) {
      const { navy } = realm;
      const news = [...carryOut(realm), ...runProject(realm)];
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

    /** What the fleets of the game do: they train or protect trade, if that does not change who rules their sea. */
    function commandFleets(realm) {
      for (const fleet of realm.navy.fleets) {
        fleet.order = 'patrol';
        const { ruler } = standing(fleet.sea);
        for (const id of ['train', 'trade']) {
          if (fleet.order !== 'patrol' || orderObstacle(realm, fleet, id)) continue;
          fleet.order = id;
          if (standing(fleet.sea).ruler !== ruler) fleet.order = 'patrol';
        }
      }
    }

    /**
     * What the game builds: an escort for every large ship, and as many cruisers as battleships until it
     * has dreadnoughts. It saves up for better guns, and then to design the dreadnought. Returns sentences.
     */
    function actAsAdmiral(realm) {
      commandFleets(realm);
      const { navy } = realm;
      const ships = shipsOf(realm);
      const wanted = openProjects(realm).find(({ id }) => id === 'design' || (id === 'gunnery' && yearOf(state.turn) >= rules.gunnery && ships[BATTLESHIP] > 3));
      if (wanted && !navy.project) {
        beginProject(realm, wanted);
        return navy.project ? ['The Head of the Navy has begun a project: ' + wanted.name + '.'] : [];
      }
      if (navy.building.length) return [];
      const [cruisers, battleships] = ships;
      const large = has(realm, 'design') ? rules.ships[DREADNOUGHT] : rules.ships[cruisers > battleships ? BATTLESHIP : 0];
      const ship = ships[ESCORT] < largeOf(ships) ? rules.ships[ESCORT] : large;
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
        const count = (key) => (isCount(old[key]) ? old[key] : 0);
        Object.assign(fleet, { drill: count('drill'), skill: count('skill'), guarded: count('guarded') }); // since V0.23.0
        if (orderOf(old.order) && (old.order !== 'flag' || realmOf(old.host))) Object.assign(fleet, { order: old.order, host: old.host });
        Object.assign(fleet, { sea: old.sea, hasSailed: Boolean(old.hasSailed), ships: fleet.ships.map((_, i) => old.ships[i] || 0) });
      }
      if (Array.isArray(kept.building)) navy.building = kept.building.filter((b) => shipOf(b?.ship) && isCount(b.paid) && isFleet(b.fleet));
      if (Array.isArray(kept.projects)) navy.projects = kept.projects.filter(projectOf);
      if (projectOf(kept.project?.id) && kept.project.left > 0) navy.project = kept.project;
      for (const { id } of rules.ships) if (isCount(kept.launched?.[id])) navy.launched[id] = kept.launched[id];
    }

    return { getSeas, strengthIn, fleetStrength, gunsFor, portsOf, orderObstacle, giveOrder, knownShips, slipsOf, openProjects, projectObstacle, beginProject, coastsOf, routesOf, sail, shipsOf, incomeOf, openShips, shipObstacle, layDown, build, actAsAdmiral, restore };
  }

  Object.assign(window.GAME, { newNavy, makeNavies });
})();

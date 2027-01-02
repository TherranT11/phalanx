/*
 * The desk of the Head of the Navy: the shipyards, the fleets, and who rules the seas.
 */
(() => {
  const { CONTENT, campaign, desks, parts } = window.GAME;
  const { make, button, panel, dossier, plural } = parts;
  const { navy: rules } = CONTENT;
  const { state, mine, seasonOf } = campaign;

  let chosen = ''; // the name of the fleet that new ships join

  // The ships from the side, drawn in a box of 120 by 44
  const SHIPS = {
    cruiser: '<path d="M8 30h104l-8 9H18zM34 30v-6h44v6M52 24v-6h12v6"/><path d="M44 24V11h5v13M68 24V11h5v13M58 18V5M14 27h14v3H14zM92 27h12v3H92zM12 27h-6M104 27h8" class="line"/>',
    destroyer: '<path d="M14 31h90l-5 7H22zM36 31v-5h32v5"/><path d="M42 26V15h4v11M54 26V15h4v11M66 26V9M20 28h10v3H20zM84 28h10v3H84zM20 28h-7M94 28h8M72 29h8" class="line"/>',
    battleship: '<path d="M4 28h112l-7 12H13zM26 28v-7h16v-4h36v4h16v7M50 17v-6h20v6"/><path d="M45 17V6h6v11M66 17V6h6v11M58 11V1M8 24h14v4H8zM98 24h14v4H98zM12 23H1M108 23h11" class="line"/>',
    dreadnought: '<path d="M1 28h118l-6 13H9zM12 28v-5h12v5M28 28v-10h12v10M46 28v-9h8v-9h14v9h6v9M78 28v-9h12v9M96 28v-5h13v5"/><path d="M56 10V1M50 6h12M70 19V6h7v13M14 24H1M30 19H16M89 20h15M107 24h13M14 26H1M107 26h13" class="line"/>'
  };
  function drawing(id) {
    const art = make('div', 'ship');
    art.innerHTML = '<svg viewBox="0 0 120 44" aria-hidden="true">' + SHIPS[id] + '</svg>';
    return art;
  }

  function flag(nation) {
    const span = make('span', 'flag');
    span.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[nation.id] + '</svg>';
    return span;
  }
  const shipsText = (ships) => [...rules.ships].sort((a, b) => b.cost - a.cost).map((ship) => [ships[rules.ships.indexOf(ship)], ship.name]).filter(([n]) => n).map(([n, name]) => plural(n, name)).join(', ') || 'No ships';

  // --- The dossier -----------------------------------------------------------

  const overview = make('div');
  function refreshOverview() {
    const { nation, navy } = mine();
    const figure = (label, value) => {
      const p = make('p', '', label + ': ');
      p.append(make('b', '', value));
      return p;
    };
    const table = make('table', 'navies');
    const head = make('tr');
    head.append(make('th', '', 'The Navies'), ...campaign.knownShips().map(({ id, name }) => {
      const th = make('th');
      th.append(drawing(id));
      th.title = name + 's';
      th.setAttribute('aria-label', th.title);
      return th;
    }));
    table.append(head, ...campaign.getNavies().map(({ nation: n, ships }) => {
      const tr = make('tr', n === nation ? 'own' : '');
      const name = make('td');
      name.append(flag(n), n.short);
      tr.append(name, ...campaign.knownShips().map((ship) => make('td', '', ships[rules.ships.indexOf(ship)] || '–')));
      return tr;
    }));
    overview.replaceChildren(figure('National Morale', CONTENT.statistics[nation.id].morale), figure('Ship Points saved', navy.points),
      figure('Each season', '+' + campaign.getShipIncome()), make('p', 'faint', '1 from the yards, and 1 for each point that the Armaments Minister gives to Shipbuilding.'), table);
  }

  // --- The shipyards, the fleets and the seas --------------------------------

  const actions = make('div', 'actions');
  function refresh() {
    refreshOverview();
    const { navy } = mine();
    if (!navy.fleets.some((f) => f.name === chosen)) chosen = navy.fleets[0].name;

    const cards = make('div', 'ambitions decrees');
    cards.style.gridTemplateColumns = campaign.openShips().length > 3 ? '1fr 1fr' : '';
    cards.append(...campaign.openShips().map((ship) => {
      const card = make('article', 'ambition');
      const title = make('h3', '', ship.name);
      const cost = make('b', 'price', ship.cost);
      cost.title = 'Ship Points';
      title.append(cost);
      const why = campaign.shipObstacle(ship);
      const lay = button('give', why || 'Lay Down', () => {
        campaign.layDown(ship, chosen);
        refresh();
      }, ship.name + ': Lay Down');
      lay.disabled = Boolean(why);
      card.append(title, drawing(ship.id), make('p', 'gains', ship.escorts ? 'Escort +' + ship.escorts : 'Strength ' + ship.strength), make('p', '', ship.later && campaign.knownShips().length === rules.ships.length ? ship.later : ship.about), lay);
      return card;
    }));

    const projects = make('div', 'ambitions decrees');
    projects.style.gridTemplateColumns = '1fr 1fr';
    projects.append(...campaign.openProjects().map((project) => {
      const card = make('article', 'ambition');
      const title = make('h3', '', project.name);
      const cost = make('b', 'price', project.cost);
      cost.title = 'Ship Points';
      title.append(cost);
      const isOurs = navy.project?.id === project.id;
      const why = campaign.projectObstacle(project);
      const begin = button('give', isOurs ? 'Done in ' + seasonOf(state.turn + navy.project.left) : 'Begin', () => {
        campaign.beginProject(project);
        refresh();
      }, project.name + ': Begin');
      begin.disabled = Boolean(why);
      begin.title = why;
      card.append(title, make('p', 'gains', project.about), make('p', 'faint', plural(project.seasons, 'season')), begin);
      return card;
    }));

    const joins = make('label', 'joins', 'New ships join the ');
    const select = make('select');
    select.setAttribute('aria-label', 'New ships join');
    for (const { name } of navy.fleets) select.append(new Option(name, name, false, name === chosen));
    select.addEventListener('change', () => { chosen = select.value; });
    joins.append(select);

    const building = navy.building.map(({ ship: id, paid, fleet }) => {
      const { name, cost } = rules.ships.find((s) => s.id === id);
      const line = make('div', 'building');
      const bar = make('progress');
      bar.max = cost;
      bar.value = paid;
      bar.setAttribute('aria-label', name);
      line.append(make('b', '', name), bar, make('span', '', paid + ' of ' + cost), make('small', '', 'for the ' + fleet));
      return line;
    });

    const fleets = navy.fleets.map((fleet) => {
      const entry = make('article', 'army fleet');
      const sea = rules.seas.find((s) => s.id === fleet.sea);
      const title = make('h3', '', fleet.name);
      title.append(make('span', '', ' - ' + sea.name));
      const choice = (text, about, why, isOn, act, label) => {
        const b = button('card-choice', text, () => {
          act();
          refresh();
          actions.querySelector('[aria-label="' + label + '"]:enabled')?.focus();
        }, label);
        b.disabled = Boolean(why);
        b.title = why || about;
        b.setAttribute('aria-pressed', isOn);
        return b;
      };
      const orders = make('div', 'hand');
      orders.append(...rules.orders.flatMap(({ id, name, about }) => {
        const why = campaign.fleetObstacle(fleet, id);
        // A button for each power that can be visited
        const hosts = id === 'flag' && !why ? campaign.portsOf(fleet) : [''];
        return hosts.map((host) => {
          const text = name + (host && ': ' + campaign.nameOf(host));
          return choice(text, about, why, fleet.order === id && fleet.host === host, () => campaign.commandFleet(fleet.name, id, host), fleet.name + ': ' + text);
        });
      }));
      const routes = make('div', 'hand');
      routes.append(...campaign.routesOf(fleet).map((to) => choice('Sail to the ' + to.name, 'It patrols there.', fleet.hasSailed ? 'One sea each season' : '', false,
        () => campaign.sail(fleet.name, to.id), fleet.name + ': ' + to.name)));
      const strength = campaign.fleetStrength(fleet);
      const now = rules.orders.find((o) => o.id === fleet.order);
      const done = { train: fleet.drill, trade: fleet.guarded }[fleet.order];
      entry.append(title, make('p', '', shipsText(fleet.ships) + '. Strength ' + strength + (fleet.skill ? ', with +' + fleet.skill + ' from training' : '')
        + (!strength && shipsText(fleet.ships) !== 'No ships' ? ', but it escorts large ships in this sea' : '') + '.'),
      make('p', 'faint', now.about + (done === undefined ? '' : ' Done so far: ' + done + ' of ' + now.seasons + '.')), orders, routes);
      return entry;
    });

    const seas = make('div', 'seas');
    for (const { name, fleets: there, ruler } of campaign.getSeas()) {
      const who = make('div');
      who.append(...there.map(({ nation, strength }) => {
        const one = make('span', nation.id === ruler ? 'rules' : '');
        one.append(flag(nation), String(strength));
        one.title = nation.short + ': strength ' + strength;
        return one;
      }));
      seas.append(make('b', '', name), who, make('span', ruler ? '' : 'faint', ruler ? campaign.nameOf(ruler) + ' rules' : 'Contested'));
    }

    actions.replaceChildren(make('h3', '', 'Shipyards'), cards, joins,
      ...(building.length ? building : [make('p', 'faint', 'No ship is being built. Points are saved up, for 20 at most.')]),
      make('p', 'faint', campaign.slipsOf() + ' ships at a time, and up to ' + rules.pace + ' points into each in a season.'),
      make('h3', 'part', 'Fleets'), ...fleets,
      ...(projects.children.length ? [make('h3', 'part', 'Projects'), projects] : []),
      make('h3', 'part', 'Naval Superiority'), seas,
      make('p', 'faint', 'You rule a sea when you are ' + rules.superiority + ' stronger than any other navy there. Your ships’ guns then add ' + rules.guns + ' Strength to your battles on its coasts.'));
  }

  desks['Head of the Navy'] = (player) => {
    refresh();
    return [dossier(player, [], [overview]), panel('The Admiralty', actions)];
  };
})();

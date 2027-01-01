/*
 * The card on the right of the map: whichever army, asset, city or province is selected.
 */
(() => {
  const {
    $, game, NOTHING, picked, redraw, make, peopleOf, careerOf, rulerOf, nationName, showCharacter, assetsIn, ownerOf, assetIcon,
    levelOf, unrestIn, revoltIn, wayTo, whereIs, offerFor, act, dateOf, nearestCity, groundOf, isAt, leaderOf, armyOf, officersOf, armiesIn, moraleOf, mostArmies,
    careerNow, reserveOf, BATTLES, atWar, handOf, isSeen, canRequest, requestChance, columnsTo, seasonsAway, siegeOf, siegeLength, isOccupied, orderOf, deadlineOf, couriers, wordsOf, isYours, matches, nationNamed, costOfKeeping, fortsOf, standing, coalitionOf, headOf, enemiesOf, relationOf, provincesOf, asManpower, recruitsOf, treasuryOf, incomeOf, upkeepOf, goodwill, names, plain
  } = window.GAME;

  function button(text, act) {
    const b = make('button', 'link', text);
    b.type = 'button';
    b.addEventListener('click', act);
    return b;
  }
  const link = (text, target) => button(text, () => {
    select(target);
    $('cardTitle').focus(); // the link is gone with the old card
  });

  const personLink = (p) => {
    const row = make('div');
    row.append(button(p.name, () => showCharacter(p)), make('small', '', careerOf(p)));
    return row;
  };
  const assetLink = (a, withCity) => {
    const row = make('div', 'asset');
    const text = make('span');
    text.append(link(a.name, { asset: a }), make('small', '', a.kind.name + (withCity && !a.name.includes(a.city.name) ? ', ' + a.city.name : '')));
    row.append(assetIcon(a.kind), text);
    return row;
  };
  const armyLink = (a) => {
    const row = make('div');
    row.append(link(a.name, { army: a }), make('small', '', people(a.men) + ' men, ' + nationName(a.nation)));
    return row;
  };
  const list = (items) => {
    const box = make('div', 'list');
    box.append(...items);
    return box;
  };
  /** A nation's name, leading to its card. */
  function nation(n) {
    const box = make('span');
    box.append(link(nationName(n), { nation: n }), n === game.nation ? ' (yours)' : '');
    return box;
  }
  const people = (n) => n.toLocaleString('en-US');

  /** Going there, or why not. */
  function journey(city) {
    if (city === whereIs(game.you)) return make('p', 'note', 'You are here.');
    if (careerNow() === 'general') return null;
    const way = wayTo(city);
    if (!way) return make('p', 'note', 'Too far for one journey.');
    const go = button(way === 'sea' ? 'Travel Here by Sea' : 'Travel Here', () => act('travel', city));
    go.className = 'btn';
    go.disabled = game.life.left < 1;
    return go;
  }

  /** For generals: more men for whichever army of their nation is selected. */
  function requestButton(army) {
    const ask = button('Request Reinforcements (' + requestChance() + '%)', () => act('request', army));
    ask.className = 'btn';
    ask.disabled = game.life.left < 1 || reserveOf(army.nation) < BATTLES.request.men;
    return ask;
  }

  /** What an army has been told to do, and by when. Other nations keep theirs to themselves. */
  function ordersOf(army) {
    if (army.nation !== game.nation && !isYours(army.nation)) return [['Current Orders', 'Unknown']];
    const o = orderOf(army);
    const coming = couriers().find((c) => c.army === army.id);
    return [
      ['Current Orders', o ? wordsOf(o) : leaderOf(army) === game.you ? 'None: you decide' : 'None: its general decides'],
      o && ['Deadline', deadlineOf(o)],
      coming && ['New Orders', wordsOf(coming) + '. The courier is on the road']
    ];
  }

  /** What each kind of thing shows: a title, a note, rows of [name, value], and lists of [heading, items]. */
  const contents = {
    nation: (n) => {
      const armies = standing().filter((a) => a.nation === n);
      const own = coalitionOf(n);
      const head = headOf(n);
      const foes = enemiesOf(n);
      const land = provincesOf(n);
      return {
        title: nationName(n),
        note: n === game.nation ? 'Your nation.' : relationOf(game.nation, n) === 'war' ? 'At war with you.' : '',
        rows: [
          ['Ruler', head ? button(head.name, () => showCharacter(head)) : rulerOf(n)],
          ['Manpower', asManpower(reserveOf(n)) + ', +' + asManpower(recruitsOf(n)) + ' a season'],
          ['National Treasury', treasuryOf(n) + ' Wealth, ' + plain(incomeOf(n) - upkeepOf(n)) + ' a season'],
          ['Provinces', String(land.length)],
          ['Under arms', people(armies.reduce((sum, a) => sum + a.men, 0)) + ' men in ' + armies.length + (armies.length === 1 ? ' army' : ' armies') + ', of ' + mostArmies(n) + ' at most'],
          ['National Morale', moraleOf(n) + ' of ' + BATTLES.morale.most],
          own && ['Coalition', own.name],
          ['At war with', foes.length ? names(foes) : 'Nobody'],
          n !== game.nation && ['Goodwill', plain(goodwill(game.nation, n)) || '0']
        ].filter(Boolean),
        lists: [['Armies', armies.map(armyLink)], ['Provinces', land.map((v) => link(v.name, { province: v }))]]
      };
    },
    army: (a) => {
      const leader = leaderOf(a);
      const officers = officersOf(a);
      const city = nearestCity(a);
      const land = groundOf(a).nation;
      const known = a.nation === game.nation || isSeen(a.id);
      return {
        title: a.name,
        note: armyOf(game.you) === a ? (leader === game.you ? 'You lead this army.' : 'You serve in this army.') : atWar(a.nation, game.nation) ? 'At war with you.' : '',
        rows: [
          ['Nation', nation(a.nation)],
          ['Led by', leader ? button(leader.name, () => showCharacter(leader)) : 'Nobody yet: a general will be appointed next season'],
          !leader && officers.length && ['Stands in', button(officers[0].name, () => showCharacter(officers[0]))],
          ['Men', people(a.men)],
          ['Upkeep', costOfKeeping(a) + ' Wealth a season'],
          ['National Morale', moraleOf(a.nation) + ' of ' + BATTLES.morale.most],
          ['Battle Cards', known ? String(leader ? handOf(leader).length : 0) : 'Unknown'],
          [isAt(a, city) ? 'At' : 'Near', link(city.name, { city })],
          ...ordersOf(a),
          land !== a.nation && ['On the land of', nationName(land)],
          ...columnsTo(a).map((c) => ['On the way', people(c.men) + ' men, ' + seasonsAway(c) + (seasonsAway(c) === 1 ? ' season' : ' seasons')])
        ].filter(Boolean),
        action: window.GAME.sendFrom(a) || (canRequest(a) && requestButton(a)),
        lists: [['Officers', officers.map(personLink)]]
      };
    },
    asset: (a) => {
      const owner = ownerOf(a);
      return {
        title: a.name,
        note: a.kind.note,
        rows: [
          ['Type', a.kind.name],
          a.makes && [a.kind.id === 'farm' ? 'Grows' : 'Makes', a.makes[0].toUpperCase() + a.makes.slice(1)],
          ['Location', link(a.city.name, { city: a.city })],
          ['Province', link(a.city.province.name, { province: a.city.province })],
          ['Nation', nation(a.city.province.nation)],
          levelOf(a) > 1 && ['Size', String(levelOf(a))],
          a.ready > game.turn && ['Ready', dateOf(a.ready)],
          ['Owner', typeof owner === 'string' ? owner : button(owner.name, () => showCharacter(owner))]
        ].filter(Boolean),
        lists: []
      };
    },
    city: (c) => ({
      title: c.name,
      note: c.modern === c.name ? '' : 'Now ' + c.modern,
      rows: [
        ['Nation', nation(c.province.nation)],
        ['Province', link(c.province.name, { province: c.province })],
        ['Population', 'About ' + people(c.population)],
        ['Harbour', c.port ? 'Yes' : 'No'],
        game.life.cargo && c.port && ['Pays for ' + game.life.cargo.makes, offerFor(game.life.cargo, c) + ' a load']
      ].filter(Boolean),
      action: journey(c),
      lists: [['Armies', armiesIn(c).map(armyLink)], ['Assets', assetsIn(c).map((a) => assetLink(a))], ['Living here', peopleOf(c).map(personLink)], ['You could marry', matches().filter((p) => whereIs(p) === c).map(personLink)]]
    }),
    province: (v) => ({
      title: v.name,
      rows: [
        ['Nation', nation(v.nation)],
        v.nation !== v.home && [isOccupied(v) ? 'Occupied land of' : 'Taken from', nationName(v.home)],
        ['Ruler', rulerOf(v.nation)],
        ['Capital', link(v.capital.name, { city: v.capital })],
        ['Townspeople', 'About ' + people(v.population)],
        siegeOf(v) && ['Besieged by', nationNamed(siegeOf(v).by).short + ', ' + siegeOf(v).done + ' of ' + siegeLength(v) + ' seasons'],
        ['To besiege', siegeLength(v) + ' seasons' + (fortsOf(v) ? ', +' + fortsOf(v) + ' of them for its walls' : '')],
        ['Unrest', unrestIn(v) + ' of 6'],
        revoltIn(v) && ['Revolt', people(revoltIn(v)) + ' in arms'],
        revoltIn(v) && isSeen(v.name) && ['Rebels’ Morale', BATTLES.rebels.morale + ', with ' + BATTLES.rebels.cards + ' Battle Cards']
      ].filter(Boolean),
      lists: [
        ['Cities', v.cities.map((c) => link(c.name, { city: c }))],
        ['Armies', armiesIn(v).map(armyLink)],
        ['Assets', v.cities.flatMap(assetsIn).map((a) => assetLink(a, true))]
      ]
    })
  };

  /** Select an army, asset, city or province, as { city }, or nothing at all. */
  function select(target = {}) {
    const before = picked.army;
    Object.assign(picked, { ...NOTHING, ...target });
    if (game.acting && picked.army && picked.army !== before) window.GAME.fillActions(); // orders go to whichever is selected
    const kind = Object.keys(NOTHING).find((k) => picked[k]);
    $('card').hidden = !kind;
    if (kind) {
      const c = contents[kind](picked[kind]);
      $('cardTitle').textContent = c.title;
      $('cardTitle').tabIndex = -1;
      const rows = make('dl');
      for (const [name, value] of c.rows) {
        const dd = make('dd');
        dd.append(value);
        rows.append(make('dt', '', name), dd);
      }
      $('cardBody').replaceChildren(...[
        c.note && make('p', 'note', c.note),
        rows,
        c.action,
        ...c.lists.filter(([, items]) => items.length).flatMap(([heading, items]) => [make('h3', '', heading), list(items)])
      ].filter(Boolean));
      $('card').scrollTop = 0;
    }
    redraw();
  }

  $('btnCloseCard').addEventListener('click', () => select());

  Object.assign(window.GAME, { select });
})();

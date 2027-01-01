/*
 * The character tab, on the left of the map: you, or anybody you look up.
 */
(() => {
  const {
    $, game, make, ageOf, yearsOf, legacyOf, relationsOf, careerOf, standingOf, standings, crownOf, diedOn, dateOf, nationName, standingName, people, whereIs, isGeneral, statsOf, assets, assetsOf, levelOf,
    owing, owesFavour, armyOf, leaderOf, isRaised
  } = window.GAME;

  const years = (age) => (age === '1' ? '1 year old' : age);

  function row(person, what) {
    const li = make('li');
    const died = diedOn(person);
    const text = make('span');
    text.append(make('b', '', person.name), ', ' + (died === null ? ageOf(person) : 'died ' + dateOf(died).split(', ')[1]) + ', ' + what);
    const go = make('button', 'btn', 'Go to Character');
    go.type = 'button';
    go.setAttribute('aria-label', 'Go to ' + person.name);
    go.addEventListener('click', () => showCharacter(person));
    li.append(text, go);
    return li;
  }

  /** A kind of asset's badge, as on the map. */
  function assetIcon(kind) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'badge');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', kind.icon);
    path.setAttribute('fill-rule', 'evenodd');
    svg.append(path);
    return svg;
  }

  function assetRow(a) {
    const li = make('li');
    const text = make('span');
    text.append(make('b', '', a.name), a.name.includes(a.city.name) ? '' : ', ' + a.city.name, levelOf(a) > 1 ? ', size ' + levelOf(a) : '');
    const go = make('button', 'btn', 'Go to Asset');
    go.type = 'button';
    go.setAttribute('aria-label', 'Go to ' + a.name);
    go.dataset.asset = assets.indexOf(a); // screens.js goes there
    li.append(assetIcon(a.kind), text, go);
    return li;
  }

  /** Show whichever of the tabs on the left is open. */
  function showTabs() {
    $('character').hidden = !game.reading;
    $('tabCharacter').setAttribute('aria-expanded', String(Boolean(game.reading)));
    $('actions').hidden = !game.acting;
    $('tabActions').setAttribute('aria-expanded', String(game.acting));
    $('diplomacy').hidden = !game.dealing;
    $('tabDiplomacy').setAttribute('aria-expanded', String(game.dealing));
    $('politics').hidden = !game.debating;
    $('tabPolitics').setAttribute('aria-expanded', String(Boolean(game.debating)));
    document.body.classList.toggle('reading', Boolean(game.reading) || game.acting || game.dealing || Boolean(game.debating));
  }

  /** Fill the tab with whoever is being read about. */
  function fillCharacter() {
    const p = game.reading;
    showTabs();
    $('youCareer').textContent = game.you ? careerOf(game.you) : '';
    if (!p) return;
    const died = diedOn(p);
    $('sheetWho').textContent = p === game.you ? 'This is you' : p.real ? 'A real person of 1789' : 'Invented for the game';
    $('sheetName').textContent = p.name;
    $('sheetAge').textContent = died === null ? years(ageOf(p)) : 'Died in ' + dateOf(died).replace(',', '');
    $('sheetHome').textContent = whereIs(p).name;
    $('sheetNation').textContent = nationName(whereIs(p).province.nation);
    $('sheetCareer').textContent = careerOf(p) || (yearsOf(p) < 16 ? 'Still a child' : 'None');
    $('sheetStanding').textContent = (p === game.you && isGeneral()) || isRaised(p) ? 'Generals and Admirals' : standingOf(p) ? standingName(standings.find((s) => s.id === standingOf(p)), p.nation) : 'Family';
    const army = died === null ? armyOf(p) : null;
    for (const el of document.querySelectorAll('.in-army')) el.hidden = !army;
    if (army) {
      $('sheetArmy').textContent = army.name;
      $('sheetDuty').textContent = (leaderOf(army) === p ? 'Leads ' : 'Serves among ') + army.men.toLocaleString('en-US') + ' men';
    }
    $('sheetLegacy').textContent = legacyOf(p);
    const { wealth, influence, command } = statsOf(p);
    $('sheetWealth').textContent = wealth;
    $('sheetInfluence').textContent = influence;
    $('sheetCommand').textContent = command;
    $('sheetNote').textContent = p.note;

    const owned = assetsOf(p);
    $('sheetOwns').hidden = !owned.length;
    $('sheetAssets').replaceChildren(...owned.map(assetRow));

    const relations = relationsOf(p);
    if (p === game.you) {
      for (const q of people.filter(owesFavour)) relations.push({ person: q, what: owing(q) ? 'Owes you ' + owing(q).owes + ', due ' + dateOf(owing(q).due) : 'Owes you a favour' });
    }
    const crown = crownOf(p.nation);
    if (p.standing && p.standing.id !== 'rulers' && crown && diedOn(crown) === null && !relations.some((r) => r.person === crown)) {
      relations.push({ person: crown, what: 'Your ruler' });
    }
    $('sheetRelations').replaceChildren(...relations.map(({ person, what }) => {
      const theirs = p === game.you ? what : what.replace(/^Your (.)/, (_, c) => c.toUpperCase()).replace(' you ', ' they ').replace('Once your', 'Once their');
      return row(person, theirs + (person === game.you ? ' (you)' : ''));
    }));
    $('sheetAlone').hidden = relations.length > 0;
    $('btnBackToYou').hidden = p === game.you;
    listeners.forEach((l) => l(p));
  }
  const listeners = [];
  /** Add to the page of whoever is being read about. */
  const onCharacter = (listener) => listeners.push(listener);

  /** Open the tab on someone, or close it with nobody. */
  function showCharacter(person = null) {
    game.reading = person;
    game.dealing = false;
    game.debating = false;
    if (person) game.acting = false;
    fillCharacter();
    if (!person) return;
    $('character').scrollTop = 0;
    $('sheetName').focus();
  }

  // Your name and the tab both open you, or close the tab if you are already open
  for (const id of ['you', 'tabCharacter']) {
    $(id).addEventListener('click', () => showCharacter(game.reading === game.you ? null : game.you));
  }
  $('btnCloseCharacter').addEventListener('click', () => {
    showCharacter();
    $('tabCharacter').focus();
  });
  $('btnBackToYou').addEventListener('click', () => showCharacter(game.you));

  Object.assign(window.GAME, { showTabs, fillCharacter, showCharacter, onCharacter, assetIcon });
})();

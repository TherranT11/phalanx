/*
 * The character tab, on the left of the map: you, or anybody you look up.
 */
(() => {
  const {
    $, game, make, ageOf, legacyOf, relationsOf, careerOf, crownOf, diedOn, dateOf, nationName, standingName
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

  /** Fill the tab with whoever is being read about. */
  function fillCharacter() {
    const p = game.reading;
    $('character').hidden = !p;
    $('tabCharacter').setAttribute('aria-expanded', String(Boolean(p)));
    $('youCareer').textContent = game.you ? careerOf(game.you) : '';
    document.body.classList.toggle('reading', Boolean(p));
    if (!p) return;
    const died = diedOn(p);
    $('sheetWho').textContent = p === game.you ? 'This is you' : p.real ? 'A real person of 1789' : 'Invented for the game';
    $('sheetName').textContent = p.name;
    $('sheetAge').textContent = died === null ? years(ageOf(p)) : 'Died in ' + dateOf(died).replace(',', '');
    $('sheetHome').textContent = p.home.name;
    $('sheetNation').textContent = nationName(p.nation);
    $('sheetCareer').textContent = careerOf(p) || (parseInt(ageOf(p).replace('about ', ''), 10) < 16 ? 'Still a child' : 'None');
    $('sheetStanding').textContent = p.standing ? standingName(p.standing, p.nation) : 'Family';
    $('sheetLegacy').textContent = legacyOf(p);
    $('sheetNote').textContent = p.note;

    const relations = relationsOf(p);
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
  }

  /** Open the tab on someone, or close it with nobody. */
  function showCharacter(person = null) {
    game.reading = person;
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

  Object.assign(window.GAME, { fillCharacter, showCharacter });
})();

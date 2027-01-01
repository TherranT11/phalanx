/*
 * Moving between screens. The address decides which, so Back and Refresh both work:
 *   nothing = home, #nations = choice of nation, #people/france = choice of person,
 *   #play/france/louis-xvi = the map, as that person.
 */
(() => {
  const {
    TITLE, $, game, nations, nationNamed, personIn, dateOf, make, cam, viewport, stopFlight, wholeMap, viewOf,
    clampCamera, zoomAt, flyTo, keys, homeView, refreshOverview, select, setHovered, fillPeople, closeWindows,
    findPlace, keepPlace, picked, minScale, fillCharacter, showCharacter, announceEvents, resetEvents, showOpening
  } = window.GAME;

  function read(hash) {
    const [name, nationId, personId] = hash.slice(1).split('/');
    const nation = nationNamed(nationId);
    const you = personIn(nation, personId);
    if (name === 'play' && you) return { screen: 'map', nation, you };
    if ((name === 'play' || name === 'people') && nation) return { screen: 'people', nation, you: null };
    return { screen: name ? 'nations' : 'home', nation: null, you: null };
  }

  function showYou() {
    $('topBar').style.setProperty('--tone', game.nation.colour);
    $('youName').textContent = game.you.name;
    $('date').textContent = dateOf(game.turn);
    $('legend').replaceChildren(...nations.filter((n) => n.great || n === game.nation).map((n) => {
      const key = make('span', '', n.short + (n === game.nation ? ' (yours)' : ''));
      key.style.setProperty('--swatch', n.colour);
      return key;
    }));
  }

  function advanceSeason() {
    game.turn++;
    keepPlace();
    $('date').textContent = dateOf(game.turn);
    fillCharacter();
    select(picked); // who rules, and who lives there, may have changed
    announceEvents();
  }

  function syncScreen(first) {
    const before = game.nation;
    Object.assign(game, read(window.location.hash));
    document.body.dataset.screen = game.screen;
    document.title = game.you ? game.you.name + ' – ' + TITLE : TITLE;
    closeWindows();
    stopFlight();
    keys.clear();
    setHovered();
    select();
    showCharacter();
    if (game.nation !== before) refreshOverview(); // its border is in gold
    if (game.screen === 'map') {
      findPlace();
      showYou();
      fillCharacter();
      resetEvents();
      if (first) Object.assign(cam, viewOf(game.nation));
      else flyTo(viewOf(game.nation), 1.4);
    } else {
      game.turn = 0;
      Object.assign(cam, homeView());
      if (game.screen === 'people') fillPeople(game.nation);
    }
    clampCamera();
    // What was just clicked is now hidden, so hand keyboard focus on.
    if (!first) ({ home: $('btnStart'), nations: $('nationList').querySelector('a'), people: $('peopleList').querySelector('a'), map: $('you') })[game.screen].focus({ preventScroll: true });
    if (game.screen === 'map') showOpening();
  }

  $('btnStart').addEventListener('click', () => { window.location.hash = 'nations'; });
  $('btnAdvance').addEventListener('click', advanceSeason);
  $('sheetHome').addEventListener('click', () => {
    const { home } = game.reading;
    select({ city: home });
    flyTo({ x: home.x, y: home.y, scale: Math.max(cam.scale, minScale() * 2.4) }, 0.8);
  });
  $('btnWhole').addEventListener('click', () => flyTo(wholeMap(), 0.7));
  $('btnNation').addEventListener('click', () => flyTo(viewOf(game.nation), 0.7));
  $('btnZoomIn').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1.4));
  $('btnZoomOut').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1 / 1.4));
  window.addEventListener('hashchange', () => syncScreen(false));

  Object.assign(window.GAME, { syncScreen });
})();

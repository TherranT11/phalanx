/*
 * Moving between screens. The address decides which, so Back and Refresh both work:
 *   nothing = home, #nations = choice of nation, #people/france = choice of person,
 *   #play/france/louis-xvi = the map, as that person.
 */
(() => {
  const {
    TITLE, $, game, layers, nations, nationNamed, personIn, dateOf, make, cam, viewport, stopFlight, wholeMap, viewOf,
    clampCamera, zoomAt, flyTo, keys, homeView, refreshOverview, select, setHovered, fillPeople, closeWindows,
    findPlace, keepPlace, picked, minScale, fillCharacter, showCharacter, announceEvents, resetEvents, showOpening, showDeath,
    fillEvents, fillActions, showActions, forgetResult, passSeason, onAct, whereIs, setLife, assetKinds, assets, showAssets, redraw,
    armyOf, snapshot, startMarches, stopAiming, showNews, fillDiplomacy, fillPolitics, coloursNow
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
    stopAiming();
    const before = snapshot();
    const held = coloursNow();
    passSeason();
    if (coloursNow() !== held) refreshOverview();
    startMarches(before);
    keepPlace();
    forgetResult();
    fillActions();
    $('date').textContent = dateOf(game.turn);
    fillCharacter();
    select(picked); // who rules, and who lives there, may have changed
    announceEvents();
    fillDiplomacy();
    fillPolitics();
    showDeath(); // of old age
    showNews();
  }

  let held = ''; // who holds what, as last drawn
  onAct(() => {
    keepPlace();
    if (held !== coloursNow()) refreshOverview(); // a peace may hand provinces over
    held = coloursNow();
    fillDiplomacy();
    fillPolitics();
    fillCharacter();
    fillActions();
    fillEvents();
    select(picked);
    const { x, y } = whereIs(game.you);
    if ($('actionResult').textContent.startsWith('You travel')) flyTo({ x, y, scale: cam.scale }, 0.8);
    if (game.acting) $('actionResult').focus();
    showDeath();
    showNews(); // if what you did was worth a window
  });

  /** Select something and take the map to its city, close enough to see it. */
  function visit(target, city) {
    select(target);
    flyTo({ x: city.x, y: city.y, scale: Math.max(cam.scale, minScale() * 3.4) }, 0.8);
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
    showActions(false);
    stopAiming();
    if (game.screen === 'map') {
      findPlace();
      refreshOverview(); // your border is in gold, and provinces may have changed hands
      showYou();
      forgetResult();
      fillActions();
      fillCharacter();
      fillPolitics();
      resetEvents();
      if (first) Object.assign(cam, viewOf(game.nation));
      else flyTo(viewOf(game.nation), 1.4);
    } else {
      game.turn = 0;
      setLife(null);
      if (before) refreshOverview();
      Object.assign(cam, homeView());
      if (game.screen === 'people') fillPeople(game.nation);
    }
    clampCamera();
    // What was just clicked is now hidden, so hand keyboard focus on.
    if (!first) ({ home: $('btnStart'), nations: $('nationList').querySelector('a'), people: $('peopleList').querySelector('a'), map: $('you') })[game.screen].focus({ preventScroll: true });
    if (game.screen === 'map') {
      showOpening();
      showDeath();
      showNews();
    }
  }

  $('btnStart').addEventListener('click', () => { window.location.hash = 'nations'; });
  for (const k of assetKinds) {
    const option = make('option', '', 'Only ' + k.plural);
    option.value = k.id;
    $('assetFilter').append(option);
  }
  const LAYERS = 'crowns-and-cannon-layers-1'; // kept in this browser
  try {
    const kept = JSON.parse(window.localStorage.getItem(LAYERS)) || {};
    for (const name of Object.keys(layers)) if (typeof kept[name] === 'boolean') layers[name] = kept[name];
  } catch { /* as they were */ }
  function showLayers() {
    for (const b of $('layers').children) b.setAttribute('aria-pressed', String(layers[b.dataset.layer]));
    $('assetFilter').disabled = !layers.assets;
    redraw();
  }
  $('layers').addEventListener('click', (e) => {
    const { layer } = e.target.dataset;
    if (!layer) return;
    layers[layer] = !layers[layer];
    try { window.localStorage.setItem(LAYERS, JSON.stringify(layers)); } catch { /* not kept, then */ }
    showLayers();
  });
  showLayers();
  $('assetFilter').addEventListener('change', (e) => {
    showAssets(e.target.value);
    redraw();
  });
  $('btnAdvance').addEventListener('click', advanceSeason);
  $('sheetHome').addEventListener('click', () => {
    const city = whereIs(game.reading);
    visit({ city }, city);
  });
  $('sheetArmy').addEventListener('click', () => {
    const army = armyOf(game.reading);
    visit({ army }, army);
  });
  $('sheetAssets').addEventListener('click', (e) => {
    const asset = assets[e.target.dataset.asset];
    if (asset) visit({ asset }, asset.city);
  });
  $('btnWhole').addEventListener('click', () => flyTo(wholeMap(), 0.7));
  $('btnNation').addEventListener('click', () => {
    select({ nation: game.nation });
    flyTo(viewOf(game.nation), 0.7);
  });
  $('btnZoomIn').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1.4));
  $('btnZoomOut').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1 / 1.4));
  window.addEventListener('hashchange', () => syncScreen(false));

  Object.assign(window.GAME, { syncScreen });
})();

/*
 * Moving between screens: home, choice of era and character, the campaign and its tabs.
 */
(() => {
  const {
    ERA, eraInAddress, CAMPAIGN, $, TONES, game, make, advanceTurn, yourself, symbolOf, fillChooser, loadCampaign, cam,
    viewport, stopFlight, minScale, wholeEmpire, viewOf, clampCamera, zoomAt, flyTo, keys,
    homeView, refreshOverview, refreshSettlements, select, notify, showDate, setHovered, showTab, showHand,
    clearBattle, clearRequest, showRequest, clearPetition, showPetition, clearLineEnded, showLineEnded, clearBirth, showBirth, clearDesertion, showDesertion, picked, openSheet, closeMenus, clearEvent, showEvent
  } = window.PHALANX;

  function setPlayer(power) {
    if (power === game.player) return;
    game.player = power;
    if (power) {
      $('factionName').textContent = power.name;
      $('crisisText').textContent = 'There is no ' + CAMPAIGN.words.ruler + ', and no ' + CAMPAIGN.words.heir + '.';
      $('factionSymbol').replaceChildren(symbolOf(power));
      $('topBar').style.setProperty('--tone', TONES[power.tone].banner);
      $('legend').replaceChildren(...CAMPAIGN.powers.map((p) => {
        const item = make('span', '', p.name + (p === power ? ' (yours)' : ''));
        item.style.setProperty('--swatch', TONES[p.tone].swatch);
        return item;
      }), make('span', 'frontier', 'Frontier peoples'));
    }
    refreshOverview();
  }

  function goToOnMap(c) {
    showTab('map');
    select({ character: c });
    flyTo({ x: c.x, y: c.y, scale: Math.max(cam.scale, minScale() * 2.4) }, 0.8);
  }

  // The address decides the screen, so Back and Refresh both work:
  // nothing = home, #eras = choice of era, #choose/<era> = choice of character,
  // #campaign/west = playing someone in the West.
  function syncScreen(first) {
    if ((eraInAddress() || ERA) !== ERA) {
      window.location.reload(); // each era has a map of its own
      return;
    }
    const [name, id] = window.location.hash.slice(1).split('/');
    const power = name === 'campaign' ? CAMPAIGN.powers.find((p) => p.playable && p.id === id) : null;
    game.screen = power ? 'campaign' : !name ? 'home' : name === 'eras' ? 'eras' : 'chooser';
    document.body.dataset.screen = game.screen;
    clearBattle();
    clearRequest();
    clearPetition();
    clearLineEnded();
    clearBirth();
    clearDesertion();
    clearEvent();
    closeMenus();
    stopFlight();
    keys.clear();
    setHovered();
    select();
    setPlayer(power);
    showTab('map');
    if (power) {
      loadCampaign();
      refreshSettlements();
      notify([]);
      showDate();
      showHand();
      showRequest();
      showPetition();
      showLineEnded();
      showBirth();
      showDesertion();
      showEvent();
      if (first) Object.assign(cam, viewOf(power));
      else flyTo(viewOf(power), 1.4);
    } else {
      Object.assign(cam, homeView());
      if (game.screen === 'chooser') {
        loadCampaign();
        fillChooser();
      }
    }
    clampCamera();
    // The button just pressed is now hidden, so hand keyboard focus on.
    if (!first && game.screen === 'chooser') $('btnBegin').focus({ preventScroll: true });
    if (!first && game.screen === 'eras') $('eraList').querySelector('button:enabled').focus();
  }

  $('btnStart').addEventListener('click', () => { window.location.hash = 'eras'; });
  $('btnHome').addEventListener('click', () => { window.location.hash = ''; });
  $('btnWhole').addEventListener('click', () => flyTo(wholeEmpire(), 0.7));
  $('btnZoomIn').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1.4));
  $('btnZoomOut').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1 / 1.4));
  $('btnDetails').addEventListener('click', () => {
    openSheet(picked.character);
    showTab('characters');
  });
  $('youName').addEventListener('click', () => {
    openSheet(yourself());
    showTab('characters');
  });
  $('sheets').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go-to]');
    if (go) goToOnMap(game.characters.find((c) => c.id === go.dataset.goTo));
  });
  $('btnTurn').addEventListener('click', advanceTurn);

  window.addEventListener('hashchange', () => syncScreen(false));

  Object.assign(window.PHALANX, { syncScreen });
})();

/*
 * Moving between screens: home, choice of era and faction, the campaign and its tabs.
 */
(() => {
  const {
    ERAS, ERA, eraInAddress, CAMPAIGN, $, TONES, game, make, provinces, advanceTurn, clearSave, loadCampaign, cam,
    viewport, stopFlight, minScale, wholeEmpire, viewOf, clampCamera, zoomAt, flyTo, keys,
    homeView, refreshOverview, refreshSettlements, select, notify, showDate, setHovered, showTab, showHand,
    clearBattle, clearRequest, showRequest, clearPetition, showPetition, picked, openSheet, closeMenus
  } = window.PHALANX;

  function symbolOf(power) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'symbol');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#symbol-' + power.id);
    svg.append(use);
    return svg;
  }

  function buildEraCards() {
    $('eraList').replaceChildren(...ERAS.map((era) => {
      const card = make('button', 'era parchment');
      card.type = 'button';
      card.disabled = !era.ready;
      card.append(make('span', 'name display', era.name), make('span', 'years', era.years), make('span', 'note', era.note || 'Not yet playable'));
      card.addEventListener('click', () => { window.location.hash = 'factions/' + era.id; });
      return card;
    }));
  }

  function buildFactionCards() {
    $('factionEra').textContent = ERA.name + ', ' + ERA.years;
    $('factionList').replaceChildren(...CAMPAIGN.powers.filter((p) => p.playable).map((power) => {
      const names = provinces.filter((v) => v.power === power).map((v) => v.name);
      const card = make('button', 'faction parchment');
      card.type = 'button';
      card.style.setProperty('--tone', TONES[power.tone].banner);
      const facts = make('span', 'facts');
      for (const [label, value, note] of [
        ['Ruler', power.ruler, power.rulerNote],
        ['Provinces', names.length, names.join(', ')],
        ['Legions available', power.legions],
        ['Difficulty', power.difficulty, power.difficultyNote]
      ]) {
        const fact = make('span', 'fact');
        fact.append(make('span', 'label', label), make('span', 'value', value));
        if (note) fact.append(make('span', 'note', note));
        facts.append(fact);
      }
      const banner = make('span', 'name display');
      banner.append(symbolOf(power), power.name);
      card.append(banner, facts);
      card.addEventListener('click', () => {
        clearSave(power); // choosing a faction always starts afresh
        window.location.hash = 'campaign/' + power.id;
      });
      return card;
    }));
  }

  function setPlayer(power) {
    if (power === game.player) return;
    game.player = power;
    if (power) {
      $('factionName').textContent = power.name;
      $('crisisText').textContent = 'There is no ' + CAMPAIGN.words.ruler + ', and no ' + CAMPAIGN.words.heir + '.';
      $('factionSymbol').replaceChildren(symbolOf(power));
      $('topBar').style.setProperty('--tone', TONES[power.tone].banner);
      $('legend').replaceChildren(...CAMPAIGN.powers.map((p) => {
        const item = make('span', '', p.name + (p === power ? ' (you)' : ''));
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
  // nothing = home, #eras = choice of era, #factions/<era> = choice of faction,
  // #campaign/west = playing the West.
  function syncScreen(first) {
    if ((eraInAddress() || ERA) !== ERA) {
      window.location.reload(); // each era has a map of its own
      return;
    }
    const [name, id] = window.location.hash.slice(1).split('/');
    const power = name === 'campaign' ? CAMPAIGN.powers.find((p) => p.playable && p.id === id) : null;
    game.screen = power ? 'campaign' : !name ? 'home' : name === 'eras' ? 'eras' : 'factions';
    document.body.dataset.screen = game.screen;
    clearBattle();
    clearRequest();
    clearPetition();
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
      if (first) Object.assign(cam, viewOf(power));
      else flyTo(viewOf(power), 1.4);
    } else {
      Object.assign(cam, homeView());
    }
    clampCamera();
    // The button just pressed is now hidden, so hand keyboard focus on.
    if (!first && game.screen === 'factions') $('factionList').firstChild.focus();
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
  $('sheets').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go-to]');
    if (go) goToOnMap(game.characters.find((c) => c.id === go.dataset.goTo));
  });
  $('btnTurn').addEventListener('click', advanceTurn);

  window.addEventListener('hashchange', () => syncScreen(false));

  Object.assign(window.PHALANX, { buildEraCards, buildFactionCards, syncScreen });
})();

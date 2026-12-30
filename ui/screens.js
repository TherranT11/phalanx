/*
 * Moving between screens: home, faction choice, the campaign and its tabs.
 */
(() => {
  const {
    CAMPAIGN, $, TONES, game, make, provinces, advanceTurn, clearSave, loadCampaign, cam,
    viewport, stopFlight, minScale, wholeEmpire, viewOf, clampCamera, zoomAt, flyTo, keys,
    homeView, refreshOverview, fillCharactersPage, select, notify, showDate, setHovered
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

  function buildFactionCards() {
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
      $('factionSymbol').replaceChildren(symbolOf(power));
      $('topBar').style.setProperty('--tone', TONES[power.tone].banner);
      $('legend').replaceChildren(...CAMPAIGN.powers.map((p) => {
        const item = make('span', '', p.name + (p === power ? ' (you)' : ''));
        item.style.setProperty('--swatch', TONES[p.tone].swatch);
        return item;
      }));
    }
    refreshOverview();
  }

  function showTab(name) {
    game.tab = name;
    keys.clear();
    for (const b of document.querySelectorAll('[data-tab]')) {
      if (b.dataset.tab === name) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    $('mapUI').hidden = name !== 'map';
    $('page').hidden = name === 'map';
    $('sheets').hidden = name !== 'characters';
    $('pageEmpty').hidden = name === 'characters';
    if (name === 'characters') fillCharactersPage();
    if (name !== 'map') {
      $('pageTitle').textContent = document.querySelector('[data-tab="' + name + '"]').textContent;
    }
  }

  function goToOnMap(c) {
    showTab('map');
    select({ character: c });
    flyTo({ x: c.x, y: c.y, scale: Math.max(cam.scale, minScale() * 2.4) }, 0.8);
  }

  // The address decides the screen, so Back and Refresh both work:
  // nothing = home, #factions = faction choice, #campaign/west = playing the West.
  function syncScreen(first) {
    const [name, id] = window.location.hash.slice(1).split('/');
    const power = name === 'campaign' ? CAMPAIGN.powers.find((p) => p.playable && p.id === id) : null;
    game.screen = power ? 'campaign' : name ? 'factions' : 'home';
    document.body.dataset.screen = game.screen;
    stopFlight();
    keys.clear();
    setHovered();
    select();
    setPlayer(power);
    showTab('map');
    if (power) {
      loadCampaign();
      notify([]);
      showDate();
      if (first) Object.assign(cam, viewOf(power));
      else flyTo(viewOf(power), 1.4);
    } else {
      Object.assign(cam, homeView());
    }
    clampCamera();
    // The button just pressed is now hidden, so hand keyboard focus on.
    if (!first && game.screen === 'factions') $('factionList').firstChild.focus();
  }

  $('btnStart').addEventListener('click', () => { window.location.hash = 'factions'; });
  $('btnHome').addEventListener('click', () => { window.location.hash = ''; });
  $('btnWhole').addEventListener('click', () => flyTo(wholeEmpire(), 0.7));
  $('btnZoomIn').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1.4));
  $('btnZoomOut').addEventListener('click', () => zoomAt(viewport.w / 2, viewport.h / 2, 1 / 1.4));
  $('btnDetails').addEventListener('click', () => showTab('characters'));
  $('sheets').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go-to]');
    if (go) goToOnMap(game.characters.find((c) => c.id === go.dataset.goTo));
  });
  $('btnTurn').addEventListener('click', advanceTurn);
  for (const b of document.querySelectorAll('[data-tab]')) {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  }

  window.addEventListener('hashchange', () => syncScreen(false));

  Object.assign(window.PHALANX, { buildFactionCards, syncScreen });
})();

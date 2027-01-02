/*
 * The start of the game: the main menu, choosing a power and a character, and saving and loading
 * the campaign. A campaign is kept in the browser, and saved when it starts,
 * each season, and when the page closes.
 */
(() => {
  const { CONTENT, redraw, nations, armies, characters, seatMinisters, chooseProvince, setPlayer, openCabinet, showEvents, showWorldEvents, showWelcome, campaign } = window.GAME;

  const start = document.getElementById('start');
  const topBar = document.getElementById('topBar');
  const SAVE = 'crowns-and-cannons';
  let player = null; // { nation, person, office }, once the campaign has begun
  let isNew = false; // whether the player has still to read the welcome
  let goBack = null; // what Esc does in the menu

  // --- Saving ----------------------------------------------------------------

  /** The player for a nation and an office, or null if that cannot be played. */
  function playerFor(nationId, office) {
    const nation = nations.find((n) => n.id === nationId);
    const person = characters[nationId]?.find((p) => p.offices.some((o) => o.office === office));
    return nation && person && CONTENT.campaign.playable[nationId]?.includes(office) ? { nation, person, office } : null;
  }

  function save() {
    if (!player) return;
    const kept = {
      nation: player.nation.id,
      office: player.office,
      isNew,
      campaign: campaign.getSave(),
      armies: armies.map(({ nation, name, units, x, y, facing, route, gone, byTrain, moved, order }) => ({ nation: nation.id, name, units, x, y, facing, route, gone, byTrain, moved, order }))
    };
    try {
      localStorage.setItem(SAVE, JSON.stringify(kept));
    } catch { /* the browser does not let the page keep anything */ }
  }

  /** The campaign that was saved, with its player, or null if there is none that can be used. */
  function saved() {
    try {
      const kept = JSON.parse(localStorage.getItem(SAVE));
      const who = kept && Array.isArray(kept.armies) && playerFor(kept.nation, kept.office);
      return who ? { ...kept, player: who } : null;
    } catch {
      return null;
    }
  }

  function begin(who) {
    player = who;
    setPlayer(who);
    seatMinisters();
    showDate();
    const { nation, person, office } = who;
    topBar.querySelector('.flag').innerHTML = flagOf(nation);
    topBar.querySelector('.flag').classList.remove('empty');
    document.getElementById('playerName').textContent = person.name;
    document.getElementById('playerOffice').textContent = office + ', ' + (nation.short || nation.name);
    start.hidden = true;
    start.replaceChildren();
    topBar.inert = false;
    showFigures();
    save();
    showEvents();
    if (isNew && person.name in CONTENT.welcomes.situations) {
      showWelcome(who, () => { isNew = false; });
    } else showWorldEvents();
    redraw();
  }

  function load({ player: who, isNew: wasNew, armies: kept, campaign: progress, budget }) {
    campaign.join(who);
    campaign.restore(progress || budget); // campaigns from before the seasons had a budget only
    for (const { nation, name, units, x, y, facing, route, gone = 0, byTrain = false, moved = false, order = null } of kept) {
      const army = armies.find((a) => a.nation.id === nation && a.name === name);
      if (army) Object.assign(army, { x, y, facing, route, gone, byTrain, moved, order: order && typeof order.target === 'string' ? order : null, units: units?.map((n) => Math.max(0, n)) || army.units });
    }
    isNew = wasNew === true && campaign.state.turn === 0;
    campaign.recall(); // before V0.34.0 armies could enter neutral countries
    begin(who);
    if (!who.nation.provinces.length) lose();
  }

  // --- The seasons -----------------------------------------------------------

  const news = document.getElementById('news');
  const showDate = () => { document.getElementById('date').textContent = campaign.seasonOf(campaign.state.turn); };

  /** Shows the nation's morale and stability in the top bar. */
  function showFigures() {
    if (!player) return;
    for (const figure of ['morale', 'stability']) document.getElementById(figure).textContent = CONTENT.statistics[player.nation.id][figure];
    const realm = campaign.mine();
    const prestige = document.getElementById('prestige');
    prestige.textContent = realm.prestige;
    prestige.parentNode.hidden = false;
    const revolution = document.getElementById('revolution');
    revolution.hidden = !campaign.hasRevolution();
    if (revolution.hidden) return;
    const { most, warning } = CONTENT.porte.revolution;
    revolution.querySelector('b').textContent = realm.porte.revolution + ' of ' + most;
    revolution.classList.toggle('danger', realm.porte.revolution >= warning);
    revolution.title = 'The Young Turks. Each season now: ' + (campaign.getSigns().map(({ by, text }) => (by > 0 ? '+' : '−') + Math.abs(by) + ' as ' + text).join(', ') || 'no change') + '.';
  }

  /** The nation of the player has no land left: the campaign is over, and so is its save. */
  function lose() {
    const { nation, person, office } = player;
    const name = nation.short || nation.name;
    player = null;
    try {
      localStorage.removeItem(SAVE);
    } catch { /* there is none */ }
    chooseProvince(null);
    news.hidden = true;
    topBar.inert = true;
    start.hidden = false;
    showPage('Game Over', name + ' has lost all its land, and is no more.', 'menu', [
      choice({ name: 'Back to the Menu', note: person.name + ', ' + office + ', ' + campaign.seasonOf(0) + ' to ' + campaign.seasonOf(campaign.state.turn), onClick: () => location.reload() })
    ], null);
    redraw();
  }

  function endSeason() {
    const happened = campaign.endSeason();
    if (!player.nation.provinces.length) {
      lose();
      return;
    }
    seatMinisters(); // a revolution brings new ones
    showFigures();
    showDate();
    chooseProvince(null); // what a card says may have changed
    const close = make('button', 'close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => { news.hidden = true; });
    news.replaceChildren(close, make('h2', '', campaign.seasonOf(campaign.state.turn)),
      ...(happened.length ? happened : ['A quiet season.']).map((text) => make('p', '', text)));
    news.hidden = false;
    save();
    showEvents();
    showWorldEvents();
    redraw();
  }

  // --- The pages -------------------------------------------------------------

  const flagOf = (nation) => '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[nation.id] + '</svg>';

  function make(tag, className, text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  /** A large button with a line of explanation below its name. Without `onClick` it cannot be chosen. */
  function choice({ name, above, note, flag, onClick }) {
    const button = make('button', 'choice');
    button.type = 'button';
    button.disabled = !onClick;
    if (onClick) button.addEventListener('click', onClick);
    if (flag) {
      button.append(make('span', 'flag'));
      button.firstChild.innerHTML = flagOf(flag);
    }
    const words = make('span', 'words');
    if (above) words.append(make('span', 'above', above));
    words.append(make('strong', '', name));
    if (note) words.append(make('span', 'about', note));
    button.append(words);
    return button;
  }

  function showPage(title, subtitle, className, choices, back) {
    goBack = back;
    const list = make('div', 'choices ' + className);
    list.append(...choices);
    const page = make('div', 'page');
    page.append(make('h1', '', title), make('p', 'subtitle', subtitle), list);
    if (back) {
      const button = make('button', 'goBack', '‹ Back');
      button.type = 'button';
      button.addEventListener('click', back);
      page.append(button);
    }
    start.replaceChildren(page);
    start.scrollTop = 0;
    list.querySelector('button:enabled')?.focus();
  }

  function showMenu() {
    const last = saved();
    showPage('Crowns and Cannons', 'Europe, 1900', 'menu', [
      choice({ name: 'Join the Online World', note: 'Not open yet' }),
      choice({
        name: 'Load Campaign',
        note: last ? last.player.person.name + ', ' + (last.player.nation.short || last.player.nation.name) : 'No campaign saved yet',
        onClick: last && (() => load(last))
      }),
      choice({ name: 'Start Campaign', note: last ? 'Replaces your saved campaign' : 'Choose a great power and lead it', onClick: showPowers })
    ], null);
  }

  function showPowers() {
    const { powers, playable } = CONTENT.campaign;
    showPage('Choose Your Faction', 'The eight great powers of 1900', 'powers', powers.map((id) => {
      const nation = nations.find((n) => n.id === id);
      return choice({
        name: nation.short || nation.name,
        note: playable[id] ? CONTENT.statistics[id].government : 'Not playable yet',
        flag: nation,
        onClick: playable[id] && (() => showPeople(nation))
      });
    }), showMenu);
  }

  function showPeople(nation) {
    showPage('Choose Your Character', nation.name, 'people', CONTENT.offices.map((office) => {
      const who = playerFor(nation.id, office);
      const person = characters[nation.id].find((p) => p.offices.some((o) => o.office === office));
      return choice({ name: person.name, above: office, note: who ? person.about : 'Not playable yet', onClick: who && (() => {
          campaign.join(who);
          campaign.open();
          isNew = true;
          begin(who);
        }) });
    }), showPowers);
  }

  // While the menu is open, keys do not reach the map behind it
  for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (e) => {
      if (start.hidden) return;
      e.stopPropagation();
      if (type === 'keydown' && e.key === 'Escape') goBack?.();
    }, true);
  }
  document.getElementById('btnEnd').addEventListener('click', (e) => { if (e.detail < 2) endSeason(); }); // a double click ends one season, not two
  window.addEventListener('pagehide', save);
  document.addEventListener('click', showFigures); // whatever changes them starts with a click
  document.getElementById('cabinet').addEventListener('close', () => {
    save();
    showEvents();
  });
  document.getElementById('worldEvent').addEventListener('close', save);
  document.getElementById('btnCabinet').addEventListener('click', () => openCabinet(player));

  topBar.inert = true;
  showDate();
  showMenu();
})();

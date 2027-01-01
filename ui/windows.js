/*
 * The windows on the home screen, and the gear menu on the map.
 */
(() => {
  const {
    CONTENT, $, legacyOf, make, game, keepPlace, hasUnsaved, savedCampaigns, saveCampaign, deleteSave, canLoad, describeSave,
    loadCampaign, answer, refreshOverview, fillEvents, fillActions, fillDiplomacy, nationNamed, CARDS, valueOf
  } = window.GAME;

  $('btnOnline').addEventListener('click', () => $('onlineWindow').showModal());

  const whenSaved = (ms) => new Date(ms).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  function button(text, className, label, act) {
    const b = make('button', className, text);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.addEventListener('click', act);
    return b;
  }

  function fillSaves() {
    const list = savedCampaigns();
    $('noSaves').hidden = list.length > 0;
    $('savedList').replaceChildren(...list.map((saved) => {
      const li = make('li');
      const what = make('div');
      const ready = canLoad(saved);
      what.append(make('b', '', saved.name), make('small', '', describeSave(saved)),
        make('small', '', ready ? 'Saved ' + whenSaved(saved.savedAt) : 'This person is no longer in the game.'));
      const load = button('Load', 'btn', 'Load ' + saved.name, () => {
        $('loadWindow').close();
        loadCampaign(saved);
      });
      load.disabled = !ready;
      let sure = false;
      const remove = button('Delete', 'btn plain', 'Delete ' + saved.name, () => {
        if (sure) {
          deleteSave(saved.id);
          fillSaves();
          $('loadWindow').querySelector('form button').focus();
        } else {
          sure = true;
          remove.textContent = 'Really delete?';
          remove.setAttribute('aria-label', 'Really delete ' + saved.name + '?');
        }
      });
      li.append(what, load, remove);
      return li;
    }));
  }

  $('btnLoad').addEventListener('click', () => {
    fillSaves();
    $('loadWindow').showModal();
  });

  // --- The gear menu ---------------------------------------------------------

  function openGear(open) {
    $('gearMenu').hidden = !open;
    $('btnGear').setAttribute('aria-expanded', String(open));
    $('saveStatus').textContent = '';
  }
  $('btnGear').addEventListener('click', () => openGear($('gearMenu').hidden));
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#gear')) openGear(false); });
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('gearMenu').hidden) return;
    openGear(false);
    $('btnGear').focus();
  });

  $('btnSave').addEventListener('click', () => {
    const problem = saveCampaign();
    $('saveStatus').textContent = problem || 'Saved.';
    $('saveStatus').classList.toggle('problem', Boolean(problem));
  });

  // --- Leaving, and arriving -------------------------------------------------

  const goHome = () => { window.location.hash = ''; };
  $('btnHome').addEventListener('click', () => {
    if (!hasUnsaved()) {
      goHome();
      return;
    }
    $('quitStatus').textContent = '';
    $('quitWindow').showModal();
  });
  $('btnSaveAndQuit').addEventListener('click', () => {
    const problem = saveCampaign();
    $('quitStatus').textContent = problem || '';
    if (!problem) goHome();
  });
  $('btnQuitAnyway').addEventListener('click', goHome);

  /** How things stand in your nation as the campaign opens. Only OK closes it. */
  function showOpening() {
    if (game.begun) return;
    $('openingText').textContent = CONTENT.openings[game.nation.id];
    $('openingWindow').showModal();
  }
  for (const id of ['openingWindow', 'deathWindow']) {
    $(id).addEventListener('cancel', (e) => e.preventDefault());
    $(id).addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });
  }

  /** The end, if you have died. */
  function showDeath() {
    if (!game.life.dead) return;
    $('deathTitle').textContent = game.you.name + ' is dead';
    $('deathText').textContent = game.life.dead + ' You leave a Legacy of ' + legacyOf(game.you) + '.';
    $('deathWindow').showModal();
  }
  $('btnNextLife').addEventListener('click', () => { window.location.hash = 'people/' + game.nation.id; });
  $('btnDeathHome').addEventListener('click', goHome);
  $('btnDeathLoad').addEventListener('click', () => {
    goHome();
    window.addEventListener('hashchange', () => $('btnLoad').click(), { once: true });
  });
  $('btnBegin').addEventListener('click', () => {
    game.begun = true;
    keepPlace();
    $('openingWindow').close();
    $('you').focus();
    showNews();
  });

  /** Your last battle, side by side, unless you have read about it. */
  function showBattle() {
    const { battle } = game.life;
    if (!battle) return;
    $('battleTitle').textContent = (battle.won ? 'Victory' : 'Defeat') + ' near ' + battle.place;
    $('battleSides').replaceChildren(...[battle.sides[battle.mine], battle.sides[1 - battle.mine]].map((s, i) => {
      const box = make('section');
      box.style.setProperty('--tone', nationNamed(s.nation).colour);
      const hand = make('div', 'hand');
      hand.append(...s.cards.map((c) => {
        const card = make('span', 'battle-card');
        card.append(make('b', '', String(valueOf(c))), CARDS[c][0]);
        return card;
      }));
      if (!s.cards.length) hand.append(make('p', 'note', 'No cards played.'));
      const value = s.total - s.points;
      box.append(make('h3', '', s.name + (i ? '' : ' (yours)')), make('p', 'note', s.leader + (s.with.length ? ', joined by the ' + s.with.join(' and the ') : '')), hand,
        make('p', '', s.men.toLocaleString('en-US') + ' men: ' + s.points), make('p', '', 'Cards: ' + value), make('p', 'total', 'Total: ' + s.total), make('p', '', s.fallen.toLocaleString('en-US') + ' fallen'));
      return box;
    }));
    const tie = battle.sides[0].total === battle.sides[1].total;
    $('battleText').textContent = (tie ? 'A tie goes to whoever was attacked. ' : '') + (battle.left ? 'You have ' + battle.left.toLocaleString('en-US') + ' men left, and Morale ' + battle.morale + '.' : 'Your army is no more.') + (battle.legacy ? ' ' + battle.legacy : '');
    $('battleWindow').showModal();
  }
  $('battleWindow').addEventListener('close', () => {
    if (!game.life?.battle || leaving) return;
    game.life.battle = null;
    keepPlace();
    showNews();
  });

  /** Whatever you have yet to read, one window at a time: your battle first, then the rest. */
  function showNews() {
    if (!game.life || ['openingWindow', 'deathWindow', 'battleWindow', 'newsWindow'].some((id) => $(id).open)) return;
    if (game.life.battle) {
      showBattle();
      return;
    }
    const [news] = game.life.news;
    if (!news) return;
    $('newsTitle').textContent = news.title;
    $('newsText').textContent = news.text;
    $('btnNewsYes').textContent = news.yes || 'OK';
    $('btnNewsNo').textContent = news.no || '';
    $('btnNewsNo').hidden = !news.ask;
    $('newsWindow').returnValue = '';
    $('newsWindow').showModal();
  }
  // A question has to be answered
  for (const type of ['cancel', 'keydown']) {
    $('newsWindow').addEventListener(type, (e) => { if (game.life?.news[0]?.ask && (type === 'cancel' || e.key === 'Escape')) e.preventDefault(); });
  }
  $('newsWindow').addEventListener('close', () => {
    if (!game.life || leaving) return;
    const news = game.life.news.shift();
    if (news?.ask) {
      const held = JSON.stringify(game.life.owners);
      answer(news, $('newsWindow').returnValue === 'yes');
      if (JSON.stringify(game.life.owners) !== held) refreshOverview();
      fillEvents();
      fillActions();
      fillDiplomacy();
    }
    keepPlace();
    showNews();
  });

  let leaving = false; // while the windows close because the screen changes, which is not reading them
  function closeWindows() {
    leaving = true;
    if ($('newsWindow').open) $('newsWindow').close();
    setTimeout(() => { leaving = false; }); // the event comes a moment later
    openGear(false);
    if ($('battleWindow').open) $('battleWindow').close();
    $('onlineWindow').close();
    $('loadWindow').close();
    $('quitWindow').close();
    $('openingWindow').close();
    $('deathWindow').close();
  }

  Object.assign(window.GAME, { closeWindows, showOpening, showDeath, showNews });
})();

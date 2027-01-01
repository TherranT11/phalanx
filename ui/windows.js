/*
 * The windows on the home screen, and the gear menu on the map.
 */
(() => {
  const {
    CONTENT, $, legacyOf, make, game, keepPlace, hasUnsaved, savedCampaigns, saveCampaign, deleteSave, canLoad, describeSave,
    loadCampaign, answer, refreshOverview, fillEvents, fillActions, fillDiplomacy, coloursNow, showBattle, onBattleOver, fillPolitics, fillCharacter, select, picked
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
    if (!game.life.dead || $('deathWindow').open) return;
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

  /** Whatever you have yet to read, one window at a time: your battle first, then others in your nation, then the rest. */
  function showNews() {
    if (!game.life || ['openingWindow', 'deathWindow', 'battleWindow', 'newsWindow'].some((id) => $(id).open)) return;
    if (game.life.battle || game.life.reports.length) {
      showBattle();
      return;
    }
    const [news] = game.life.news;
    if (!news) {
      showDeath(); // if the last of it was your own
      return;
    }
    $('newsTitle').textContent = news.title;
    $('newsText').textContent = news.text;
    $('newsRows').replaceChildren(...(news.rows || []).flatMap(([name, value]) => [make('dt', '', name), make('dd', '', value)]));
    $('newsSay').textContent = news.say || '';
    $('newsOptions').replaceChildren(...(news.options || []).map((o) => {
      const b = make('button', 'option');
      b.type = 'button';
      b.disabled = Boolean(o.off);
      b.append(make('b', '', o.label), make('small', '', o.about + (o.off ? ' You cannot afford it.' : '')));
      b.addEventListener('click', () => $('newsWindow').close(o.id));
      return b;
    }));
    $('btnNewsYes').hidden = Boolean(news.options);
    $('newsWindow').classList.toggle('large', Boolean(news.large));
    $('btnNewsYes').textContent = news.yes || 'OK';
    $('btnNewsNo').textContent = news.no || '';
    $('btnNewsNo').hidden = !news.ask || Boolean(news.options);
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
      const held = coloursNow();
      answer(news, news.options ? $('newsWindow').returnValue : $('newsWindow').returnValue === 'yes');
      if (coloursNow() !== held) refreshOverview();
      fillEvents();
      fillActions();
      fillDiplomacy();
      fillPolitics();
      fillCharacter();
      select(picked); // who rules may have changed
    }
    keepPlace();
    showNews();
  });

  onBattleOver(() => {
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

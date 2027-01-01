/*
 * The windows on the home screen, and the gear menu on the map.
 */
(() => {
  const {
    CONTENT, $, legacyOf, make, game, keepPlace, hasUnsaved, savedCampaigns, saveCampaign, deleteSave, canLoad, describeSave,
    loadCampaign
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
  });

  function closeWindows() {
    openGear(false);
    $('onlineWindow').close();
    $('loadWindow').close();
    $('quitWindow').close();
    $('openingWindow').close();
    $('deathWindow').close();
  }

  Object.assign(window.GAME, { closeWindows, showOpening, showDeath });
})();

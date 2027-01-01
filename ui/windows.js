/*
 * The windows on the home screen, and the gear menu on the map.
 */
(() => {
  const { $, make, savedCampaigns, saveCampaign, deleteSave, canLoad, describeSave, loadCampaign } = window.GAME;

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
  $('btnHome').addEventListener('click', () => { window.location.hash = ''; });

  function closeWindows() {
    openGear(false);
    $('onlineWindow').close();
    $('loadWindow').close();
  }

  Object.assign(window.GAME, { closeWindows });
})();

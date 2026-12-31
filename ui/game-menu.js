/*
 * The gear menu, and the windows for quitting and for loading a saved game.
 */
(() => {
  const {
    $, make, ERA, savedGames, titleOfSave, saveGame, deleteSave, loadGame, isUnsaved
  } = window.PHALANX;

  // --- The gear ---------------------------------------------------------------

  function openMenu(open) {
    $('gearMenu').hidden = !open;
    $('btnGear').setAttribute('aria-expanded', String(open));
    $('saveStatus').textContent = '';
  }

  /** Save, and say how it went in the element with this id. */
  function trySave(status) {
    const problem = saveGame();
    $(status).textContent = problem || 'Game saved.';
    $(status).classList.toggle('problem', Boolean(problem));
    return !problem;
  }

  function quit() {
    $('quitWindow').close();
    window.location.hash = 'choose/' + ERA.id;
  }

  $('btnGear').addEventListener('click', () => openMenu($('gearMenu').hidden));
  $('btnSaveGame').addEventListener('click', () => trySave('saveStatus'));
  $('btnQuitGame').addEventListener('click', () => {
    openMenu(false);
    if (!isUnsaved()) {
      quit();
      return;
    }
    $('quitStatus').textContent = '';
    $('quitWindow').showModal();
  });
  $('btnSaveAndQuit').addEventListener('click', () => { if (trySave('quitStatus')) quit(); });
  $('btnQuitAnyway').addEventListener('click', quit);
  $('btnKeepPlaying').addEventListener('click', () => $('quitWindow').close());

  document.addEventListener('pointerdown', (e) => {
    if (!$('gearMenu').hidden && !e.target.closest('#gear')) openMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || $('gearMenu').hidden) return;
    openMenu(false);
    $('btnGear').focus();
  });

  // --- Loading ----------------------------------------------------------------

  const when = (time) => new Date(time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

  function saveRow(saved) {
    const row = make('li', '');
    const about = make('div', '');
    about.append(make('b', '', titleOfSave(saved)), make('small', '', 'Saved ' + when(saved.savedAt) + (saved.name ? ', as ' + saved.name : '')));
    const load = make('button', 'btn', 'Load');
    load.addEventListener('click', () => {
      $('loadWindow').close();
      loadGame(saved);
    });
    // Deleting takes a second click, since it can't be undone
    const remove = make('button', 'btn plain', 'Delete');
    remove.addEventListener('click', () => {
      if (remove.textContent === 'Delete') {
        remove.textContent = 'Confirm delete';
        return;
      }
      deleteSave(saved.id);
      fillLoadWindow();
      $('btnCloseLoad').focus();
    });
    for (const b of [load, remove]) b.type = 'button';
    row.append(about, load, remove);
    return row;
  }

  function fillLoadWindow() {
    const list = savedGames();
    $('savedGames').replaceChildren(...list.map(saveRow));
    $('noSaves').hidden = list.length > 0;
  }

  $('btnLoad').addEventListener('click', () => {
    fillLoadWindow();
    $('loadWindow').showModal();
  });
  $('btnCloseLoad').addEventListener('click', () => $('loadWindow').close());

  /** Put every menu away when moving to another screen. */
  function closeMenus() {
    openMenu(false);
    for (const id of ['quitWindow', 'loadWindow', 'actionWindow', 'envoyWindow', 'idleWindow']) if ($(id).open) $(id).close();
  }

  Object.assign(window.PHALANX, { closeMenus });
})();

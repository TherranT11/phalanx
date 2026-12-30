/*
 * The tabs in the top bar: Map, Characters, Court, Treasury and Conflicts.
 */
(() => {
  const { $, game, keys, fillCharactersPage } = window.PHALANX;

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

  for (const b of document.querySelectorAll('[data-tab]')) {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  }

  Object.assign(window.PHALANX, { showTab });
})();

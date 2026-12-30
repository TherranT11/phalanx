/*
 * The tabs in the top bar: Map, Characters, Court, Treasury and Diplomacy.
 */
(() => {
  const { $, game, keys, fillCharactersPage, fillTreasuryPage, fillDiplomacyPage } = window.PHALANX;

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
    $('treasuryPage').hidden = name !== 'treasury';
    $('diplomacyPage').hidden = name !== 'diplomacy';
    $('pageEmpty').hidden = name !== 'court';
    if (name === 'characters') fillCharactersPage();
    if (name === 'treasury') fillTreasuryPage();
    if (name === 'diplomacy') fillDiplomacyPage();
    if (name !== 'map') {
      $('pageTitle').textContent = document.querySelector('[data-tab="' + name + '"]').textContent;
    }
  }

  for (const b of document.querySelectorAll('[data-tab]')) {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  }

  Object.assign(window.PHALANX, { showTab });
})();

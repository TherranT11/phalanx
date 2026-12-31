/*
 * The tabs in the top bar: Map, Characters, Court (or Senate), Treasury,
 * Diplomacy and Events.
 */
(() => {
  const { CAMPAIGN, $, game, keys, fillCharactersPage, fillTreasuryPage, fillDiplomacyPage, fillEventsPage, HAS_SENATE, fillSenatePage } = window.PHALANX;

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
    $('eventsPage').hidden = name !== 'events';
    $('senatePage').hidden = name !== 'court' || !HAS_SENATE;
    $('pageEmpty').hidden = name !== 'court' || HAS_SENATE;
    if (name === 'characters') fillCharactersPage();
    if (name === 'treasury') fillTreasuryPage();
    if (name === 'diplomacy') fillDiplomacyPage();
    if (name === 'events') fillEventsPage();
    if (name === 'court' && HAS_SENATE) fillSenatePage();
    if (name !== 'map') {
      $('pageTitle').textContent = document.querySelector('[data-tab="' + name + '"]').textContent;
    }
  }

  document.querySelector('[data-tab="court"]').textContent = CAMPAIGN.courtName || 'Court';
  for (const b of document.querySelectorAll('[data-tab]')) {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  }

  Object.assign(window.PHALANX, { showTab });
})();

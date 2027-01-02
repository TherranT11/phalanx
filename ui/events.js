/*
 * The Events tab at the right of the map: what the great powers have done, newest first.
 */
(() => {
  const { CONTENT, nations, campaign } = window.GAME;

  const panel = document.getElementById('events');
  const tab = panel.querySelector('button');
  const list = panel.querySelector('.list');

  tab.addEventListener('click', () => {
    const isOpen = panel.classList.toggle('open');
    tab.setAttribute('aria-expanded', isOpen);
    list.inert = !isOpen;
  });

  function showEvents() {
    panel.hidden = false;
    list.replaceChildren(...campaign.state.events.map(({ turn, nation: id, text }) => {
      const nation = nations.find((n) => n.id === id);
      const event = document.createElement('article');
      const head = document.createElement('h3');
      const flag = document.createElement('span');
      flag.className = 'flag';
      flag.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[id] + '</svg>';
      head.append(campaign.seasonOf(turn) + ' — ' + nation.short, flag);
      const words = document.createElement('p');
      words.textContent = text;
      event.append(head, words);
      return event;
    }));
    if (!list.children.length) list.textContent = 'Nothing has happened yet.';
  }

  Object.assign(window.GAME, { showEvents });
})();

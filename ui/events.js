/*
 * The Events tab at the right of the map: what the great powers have done, newest first. And the window
 * of a world event, which the player has to acknowledge.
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

  // --- World events ----------------------------------------------------------

  const dialog = document.getElementById('worldEvent');
  const make = (tag, className, text = '') => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  };

  /** Shows the world events that the player has not seen yet, one after the other. */
  function showWorldEvents() {
    const event = campaign.nextEvent();
    if (!event || dialog.open) return;
    const nation = nations.find((n) => n.id === event.nation);
    const flag = make('span', 'flag');
    flag.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[nation.id] + '</svg>';
    const country = make('p', 'country');
    country.append(flag, nation.short);
    const title = make('h2', '', event.name);
    title.id = 'worldEventName';
    const button = make('button', 'give', 'Acknowledge');
    button.type = 'button';
    button.addEventListener('click', () => dialog.close());
    dialog.replaceChildren(make('small', '', campaign.seasonOf(campaign.state.turn)), title, country, make('p', '', event.about), make('p', 'effect', nation.short + ': ' + campaign.eventText(event) + '.'), button);
    dialog.showModal();
  }
  dialog.addEventListener('keydown', (e) => e.stopPropagation()); // keys do not reach the map behind it
  dialog.addEventListener('close', () => {
    campaign.acknowledge();
    showWorldEvents();
  });

  Object.assign(window.GAME, { showEvents, showWorldEvents });
})();

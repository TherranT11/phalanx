/*
 * The Events tab at the right of the map: what the great powers have done, newest first. And the window
 * of a world event, which the player has to acknowledge, or to answer if that is for their office.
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
    const give = (text, act) => {
      const button = make('button', 'give', text);
      button.type = 'button';
      button.addEventListener('click', () => {
        act?.();
        showEvents();
        dialog.close();
      });
      return button;
    };
    const open = campaign.responsesOf(event);
    const answer = campaign.answerOf(event);
    const answers = make('div', 'responses');
    if (campaign.awaitsAnswer(event)) {
      answers.append(...open.choices.map((choice) => {
        const why = campaign.responseObstacle(choice);
        const button = give('', () => campaign.respond(event, choice.id));
        button.append(make('b', '', choice.name), make('i', '', why ? campaign.costText(choice) + ' — ' + why : campaign.costText(choice)), make('span', '', campaign.responseText(event, choice)));
        button.disabled = Boolean(why);
        return button;
      }));
    } else answers.append(...(answer ? [make('p', 'faint', 'The ' + open.office + ' has answered: ' + answer.name + '. ' + campaign.responseText(event, answer))] : []), give('Acknowledge'));
    dialog.replaceChildren(make('small', '', campaign.seasonOf(campaign.state.turn)), title, country, make('p', '', event.about), make('p', 'effect', nation.short + ': ' + campaign.eventText(event) + '.'), answers);
    dialog.showModal();
  }
  const isOpen = () => Boolean(campaign.nextEvent()) && campaign.awaitsAnswer(campaign.nextEvent());
  dialog.addEventListener('keydown', (e) => {
    e.stopPropagation(); // keys do not reach the map behind it
    if (e.key === 'Escape' && isOpen()) e.preventDefault(); // Esc is no answer
  });
  dialog.addEventListener('cancel', (e) => { if (isOpen()) e.preventDefault(); });
  dialog.addEventListener('close', () => {
    if (isOpen()) { // some browsers close it all the same
      showWorldEvents();
      return;
    }
    campaign.acknowledge();
    showWorldEvents();
  });

  Object.assign(window.GAME, { showEvents, showWorldEvents });
})();

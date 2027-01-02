/*
 * The Events tab at the right of the map: what the great powers have done, newest first. And the window
 * of a world event, which the player has to acknowledge. If it is for their office to answer, they have the season for it.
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

  const dialog = document.getElementById('worldEvent'); // it welcomes the player, too
  const make = (tag, className, text = '') => {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  };

  let shown = null; // the event in the window

  /** Shows the world events that the player has not seen yet, one after the other. */
  function showWorldEvents() {
    const event = campaign.nextEvent();
    if (event && !dialog.open) showWorldEvent(event);
  }
  function showWorldEvent(event) {
    shown = event;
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
        markSeen(); // at once: the close event comes a moment later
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
      }), give('Decide Later'), make('p', 'faint', 'It waits in your Cabinet until the season ends. Without an answer: ' + open.choices.at(-1).name + '.'));
    } else answers.append(...(answer ? [make('p', 'faint', 'The ' + open.office + ' has answered: ' + answer.name + '. ' + campaign.responseText(event, answer))] : []), give('Acknowledge'));
    dialog.replaceChildren(make('small', '', campaign.seasonOf(campaign.state.turn)), title, country, make('p', '', event.about), make('p', 'effect', nation.short + ': ' + campaign.eventText(event) + '.'), answers);
    dialog.showModal();
  }

  // --- The welcome -----------------------------------------------------------

  let onWelcomed = null; // what happens once the player has read it
  /** Tells the player who they are, and what is happening in the spring of 1900. */
  function showWelcome({ nation, person, office }, onSeen) {
    const { duties, situations } = CONTENT.welcomes;
    const duty = duties[office].nations?.[nation.id] || duties[office].usual;
    const title = make('h2', '', 'Welcome ' + person.name + ',');
    title.id = 'worldEventName';
    const { portrait } = CONTENT.dossiers[person.name] || {};
    const top = make('div', 'who');
    if (portrait) {
      const picture = make('img', 'portrait');
      Object.assign(picture, { src: portrait, alt: '' });
      top.append(picture);
    }
    top.append(title);
    const button = make('button', 'give', 'Acknowledge');
    button.type = 'button';
    button.addEventListener('click', () => dialog.close());
    const words = make('div', 'welcome');
    words.append(make('p', '', 'You are the ' + office + ' of ' + (nation.id === 'austria' ? '' : 'the ') + nation.name + '. Your responsibilities include ' + duty + '.'),
      make('p', '', 'It is ' + campaign.seasonOf(campaign.state.turn) + '. ' + situations[person.name]));
    onWelcomed = onSeen;
    dialog.replaceChildren(top, words, button);
    dialog.showModal();
  }

  dialog.addEventListener('keydown', (e) => e.stopPropagation()); // keys do not reach the map behind it
  function markSeen() {
    if (shown && shown === campaign.nextEvent()) campaign.acknowledge();
    shown = null;
  }
  dialog.addEventListener('close', () => {
    onWelcomed?.();
    onWelcomed = null;
    markSeen(); // Esc closes it too
    showWorldEvents();
  });

  Object.assign(window.GAME, { showEvents, showWorldEvents, showWorldEvent, showWelcome });
})();

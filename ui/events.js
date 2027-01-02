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
    panel.querySelector('.page').inert = !isOpen;
  });

  // --- The filters: nothing chosen shows everything

  const filters = panel.querySelector('.filters');
  const KINDS = { alliance: 'Alliances', war: 'Wars' };
  let isFiltering = false; // whether the choices are open
  let isByNation = false; // and the flags
  const kinds = new Set();
  const chosen = new Set(); // ids of nations
  const flagOf = (id) => '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[id] + '</svg>';
  const shortOf = (id) => nations.find((n) => n.id === id).short;
  const isAbout = ({ nation, text }, id) => nation === id || text.includes(shortOf(id));
  const isShown = (event) => (!kinds.size || kinds.has(event.kind)) && (!chosen.size || [...chosen].some((id) => isAbout(event, id)));

  function showFilters() {
    const pill = (text, isOn, act, label = text) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill';
      b.textContent = text;
      b.setAttribute('aria-label', label);
      b.setAttribute('aria-pressed', isOn);
      b.addEventListener('click', () => {
        act();
        showEvents();
        filters.querySelector('[aria-label="' + label + '"]')?.focus();
      });
      return b;
    };
    const toggle = (set, value) => () => { if (!set.delete(value)) set.add(value); };
    const row = (...content) => {
      const div = document.createElement('div');
      div.append(...content);
      return div;
    };
    const names = [...[...chosen].map(shortOf), ...[...kinds].map((k) => KINDS[k])];
    const main = pill(names.length ? 'Filter: ' + names.join(', ') : 'Filter', isFiltering, () => { isFiltering = !isFiltering; }, 'Filter');
    main.setAttribute('aria-expanded', isFiltering);
    const rows = [row(main, ...(names.length ? [pill('Show All', false, () => {
      kinds.clear();
      chosen.clear();
    })] : []))];
    if (isFiltering) {
      rows.push(row(pill('Nations', isByNation || chosen.size > 0, () => {
        isByNation = !isByNation;
        if (!isByNation) chosen.clear();
      }), ...Object.entries(KINDS).map(([kind, text]) => pill(text, kinds.has(kind), toggle(kinds, kind)))));
      if (isByNation) {
        const heard = new Set([...campaign.state.events.map((e) => e.nation), ...chosen]);
        const flags = row(...nations.filter((n) => heard.has(n.id)).map((n) => {
          const b = pill('', chosen.has(n.id), toggle(chosen, n.id), n.short);
          b.classList.add('flag');
          b.title = n.short;
          b.innerHTML = flagOf(n.id);
          return b;
        }));
        flags.className = 'flags';
        rows.push(flags);
      }
    }
    filters.replaceChildren(...rows);
  }

  function showEvents() {
    panel.hidden = false;
    showFilters();
    const events = campaign.state.events.filter(isShown);
    list.replaceChildren(...events.map(({ turn, nation: id, text }) => {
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
    if (!events.length) list.textContent = campaign.state.events.length ? 'Nothing of this kind has happened yet.' : 'Nothing has happened yet.';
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
  /** Asks the player whether they mean it. `yes` is what the button says, and `act` what it does. */
  function askPlayer(name, lines, price, yes, act) {
    const title = make('h2', '', name);
    title.id = 'worldEventName';
    const answers = make('div', 'sure');
    answers.append(...[['Not Now', null], [yes, act]].map(([text, run]) => {
      const button = make('button', 'give', text);
      button.type = 'button';
      button.addEventListener('click', () => {
        dialog.close();
        run?.();
      });
      return button;
    }));
    dialog.replaceChildren(title, ...lines.map((text) => make('p', '', text)), make('p', 'effect loss', price), answers);
    dialog.showModal();
  }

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

  Object.assign(window.GAME, { showEvents, showWorldEvents, showWorldEvent, showWelcome, askPlayer });
})();

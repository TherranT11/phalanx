/*
 * The window that tells of the year's event. A Consul of the player's family decides here
 * what is to be done about it; otherwise it says what was decided.
 */
(() => {
  const {
    $, game, make, onChange, dateOf, mustAnswer, nextRequest, nextPetition, lineEnded, nextBirth, nextEvent, eventNamed, choicesFor, answerEvent, billNamed, showTab, decider, yourself, describe
  } = window.PHALANX;

  const isYou = (c) => c === yourself();

  // One question at a time: the others come first
  const next = () => (nextRequest() || nextPetition() || lineEnded() || nextBirth() || game.desertion ? null : nextEvent());

  const { show, clear } = mustAnswer('eventWindow', next, (item) => {
    const { title, type, effect } = eventNamed(item.id);
    const law = billNamed(item.id);
    $('eventKind').textContent = type.toLowerCase() + ' · ' + dateOf(game.turn);
    $('eventTitle').textContent = title;
    $('eventText').textContent = describe(eventNamed(item.id));
    $('eventEffect').textContent = effect;
    $('eventLines').replaceChildren(...item.lines.map((line) => make('li', '', line)));
    $('eventAsk').textContent = item.choosing ? (isYou(decider()) ? 'You are Consul.' : decider().name + ' is Consul.') + ' What is to be done?' : '';
    const buttons = item.choosing ? choicesFor(item) : [...(law ? [{ id: 'senate', label: 'Go to the Senate' }] : []), { id: 'close', label: 'Okay' }];
    $('eventChoices').replaceChildren(...buttons.map(({ id, label, note, problem }) => {
      const el = make('button', 'btn', label);
      el.type = 'submit';
      el.value = id;
      el.disabled = Boolean(problem);
      if (problem || note) el.append(make('small', '', problem || note));
      return el;
    }));
  }, (item, button) => {
    if (!button) return;
    answerEvent(item, button.value);
    if (button.value === 'senate') showTab('court');
  });

  onChange(show);

  Object.assign(window.PHALANX, { showEvent: show, clearEvent: clear });
})();

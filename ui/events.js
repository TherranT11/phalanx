/*
 * The Events page: what is coming up, and everything that has happened, newest first.
 */
(() => {
  const { PEOPLE, $, game, make, onChange, dateOf, isOwn, ELECTED, nextElection, holdersNamed } = window.PHALANX;

  /** [{ turn, text }] of what can be known now, the soonest first. */
  function comingUp() {
    const elections = ELECTED.filter((o) => o.id !== 'tribune' || holdersNamed(o.id, game.player).length)
      .map((o) => ({ turn: nextElection(o.id, game.player), text: 'Election for ' + PEOPLE.titleOf(o.id, game.player) }));
    const births = game.characters.filter((c) => c.expecting && (isOwn(c) || game.characters.some((o) => o.id === c.expecting.father && isOwn(o))))
      .map((c) => ({ turn: c.expecting.due, text: c.name + '’s child is due' }));
    return [...elections, ...births].sort((a, b) => a.turn - b.turn);
  }

  function listOf(entries) {
    const list = make('ul', '');
    for (const text of entries) list.append(make('li', '', text));
    return list;
  }

  function fillEventsPage() {
    const page = $('eventsPage');
    page.replaceChildren();
    const next = comingUp();
    if (next.length) {
      const panel = make('section', 'events');
      panel.append(make('h2', 'display', 'Coming Up'), listOf(next.map((e) => dateOf(e.turn) + ': ' + e.text)));
      page.append(panel);
    }
    const turns = [...new Set(game.events.map((e) => e.turn))].reverse();
    for (const turn of turns) {
      const panel = make('section', 'events');
      panel.append(make('h2', 'display', dateOf(turn)), listOf(game.events.filter((e) => e.turn === turn).map((e) => e.text)));
      page.append(panel);
    }
    if (!turns.length) page.append(make('p', '', 'Nothing has happened yet.'));
  }

  onChange(() => { if (game.tab === 'events') fillEventsPage(); });

  Object.assign(window.PHALANX, { fillEventsPage });
})();

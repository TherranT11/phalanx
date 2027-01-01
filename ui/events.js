/*
 * The events tab, on the right of the map: what has happened, by date and by nation.
 */
(() => {
  const { $, game, make, nations, nationNamed, LAST_TURN, eventsSoFar, dateOf } = window.GAME;

  const add = (value, text) => {
    const option = make('option', '', text);
    option.value = value;
    $('eventNation').append(option);
  };
  const YOU = 'you';
  add('', 'All nations');
  add(YOU, 'You');
  for (const n of nations.slice().sort((a, b) => a.short.localeCompare(b.short))) add(n.id, n.short);

  let open = true;
  let unread = 0;
  let scrolled = false; // going back to the top is slow, so only when it is needed
  $('eventList').addEventListener('scroll', () => { scrolled = true; });

  function showOpen(next) {
    open = next;
    if (open) unread = 0;
    $('eventsBody').hidden = !open;
    $('side').classList.toggle('events-open', open);
    $('btnEvents').setAttribute('aria-expanded', String(open));
    $('eventsUnread').textContent = unread ? unread + ' new' : '';
  }

  function fillEvents() {
    const chosen = $('eventNation').value;
    // Yours first, then news of your nation in this campaign, of others, and then history
    const log = game.life.log.map((e) => ({ ...e, nation: nationNamed(e.nation) })).reverse();
    const ours = (e) => e.nation === game.nation;
    const all = [...log.filter((e) => !e.nation), ...log.filter(ours), ...log.filter((e) => e.nation && !ours(e)), ...eventsSoFar()];
    const events = all.filter((e) => !chosen || (e.nation ? e.nation.id : YOU) === chosen);
    const rows = [];
    for (let turn = game.turn; turn >= 0; turn--) {
      const now = events.filter((e) => e.turn === turn);
      if (!now.length && (chosen || turn < game.turn)) continue;
      rows.push(make('h3', '', dateOf(turn)));
      if (!now.length) rows.push(make('p', 'note', turn > LAST_TURN && chosen !== 'france' ? 'Outside France, the world’s events are only written up to ' + dateOf(LAST_TURN) + '.' : 'A quiet season.'));
      for (const e of now) {
        const item = make('p', 'event' + (e.nation && e.nation !== game.nation ? '' : ' yours'));
        item.style.setProperty('--tone', e.nation ? e.nation.colour : '#d9a92e');
        item.append(make('b', '', e.nation ? e.nation.short : 'You'), e.text);
        rows.push(item);
      }
    }
    if (!rows.length) rows.push(make('p', 'note', 'Nothing so far.'));
    $('eventList').replaceChildren(...rows);
    if (scrolled) $('eventList').scrollTop = 0;
    scrolled = false;
  }

  /** A season has passed: show its events, or count them if the tab is minimized. */
  function announceEvents() {
    if (!open) unread += [...game.life.log, ...eventsSoFar()].filter((e) => e.turn === game.turn).length;
    showOpen(open);
    fillEvents();
  }

  /** A campaign has opened: show everything. */
  function resetEvents() {
    $('eventNation').value = '';
    unread = 0;
    showOpen(true);
    fillEvents();
  }

  $('btnEvents').addEventListener('click', () => showOpen(!open));
  $('eventNation').addEventListener('change', fillEvents);

  Object.assign(window.GAME, { fillEvents, announceEvents, resetEvents });
})();

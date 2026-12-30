/*
 * The Characters page: one box for each of the player's characters.
 */
(() => {
  const { PEOPLE, $, game, make, isOwn, whereIs, actionsOf } = window.PHALANX;

  /** A row of boxes, `value` of them filled. */
  function pips(value, max, colour) {
    const row = make('span', 'pips');
    row.style.setProperty('--pip', colour);
    row.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < max; i++) row.append(make('i', i < value ? 'on' : ''));
    return row;
  }

  function statRow(label, boxes, value) {
    const row = make('div', 'stat');
    row.append(make('span', '', label), boxes, make('b', '', value));
    return row;
  }

  function characterSheet(c) {
    const sheet = make('article', 'sheet');

    const head = make('header', '');
    const go = make('button', 'btn', 'Go to on Map');
    go.type = 'button';
    go.dataset.goTo = c.id; // screens.js listens for this
    head.append(make('h2', 'display', c.name), make('span', 'title', c.title), go);

    const facts = make('dl', 'facts');
    facts.append(make('dt', '', 'Location'), make('dd', '', whereIs(c)));
    if (c.personality) facts.append(make('dt', '', 'Personality'), make('dd', '', c.personality));

    const age = PEOPLE.ageOf(c, game.turn);
    const stats = make('section', 'panel');
    stats.append(make('h3', 'display', 'Stats'));
    stats.append(statRow('Age', pips(age.stage, PEOPLE.AGES.length - 1, '#2a2118'), age.name));
    stats.append(make('p', 'note', age.years + ' years old.' + (age.next
      ? ' ' + age.next + ' in ' + age.turnsToNext + (age.turnsToNext === 1 ? ' turn.' : ' turns.')
      : '')));
    for (const [key, label, colour, max] of PEOPLE.STATS) {
      stats.append(statRow(label, pips(c[key], max, colour), c[key] + ' / ' + max));
    }

    const kin = make('section', 'panel');
    kin.append(make('h3', 'display', 'Relationships'));
    const list = make('dl', 'facts');
    for (const [name, relation] of c.relationships) {
      list.append(make('dt', '', relation), make('dd', '', name));
    }
    kin.append(c.relationships.length ? list : make('p', 'note', 'None'));

    const queue = make('section', 'panel');
    queue.append(make('h3', 'display', 'Action Queue'));
    const slots = make('ol', 'slots');
    for (const [i, action] of actionsOf(c).entries()) {
      const slot = make('li', action ? 'filled' : '');
      slot.append(make('span', '', 'Action ' + (i + 1)), make('b', '', action || 'None'));
      slots.append(slot);
    }
    queue.append(slots);

    sheet.append(head, facts, stats, kin, queue);
    return sheet;
  }

  function fillCharactersPage() {
    $('sheets').replaceChildren(...game.characters.filter(isOwn).map(characterSheet));
  }

  Object.assign(window.PHALANX, { fillCharactersPage });
})();

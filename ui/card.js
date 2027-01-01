/*
 * The card on the right of the map: whichever city, province or person is selected.
 */
(() => {
  const { $, game, NOTHING, picked, redraw, make, peopleOf, standingName } = window.GAME;

  function link(text, target) {
    const b = make('button', 'link', text);
    b.type = 'button';
    b.addEventListener('click', () => {
      select(target);
      $('cardTitle').focus(); // the link is gone with the old card
    });
    return b;
  }

  const personLink = (p) => {
    const row = make('div');
    row.append(link(p.name, { person: p }), make('small', '', p.position));
    return row;
  };
  const list = (items) => {
    const box = make('div', 'list');
    box.append(...items);
    return box;
  };
  const nationName = (n) => n.name + (n === game.nation ? ' (yours)' : '');
  const people = (n) => n.toLocaleString('en-US');

  /** What each kind of thing shows: a title, a note, rows of [name, value], and a list. */
  const contents = {
    city: (c) => ({
      title: c.name,
      note: c.modern === c.name ? '' : 'Now ' + c.modern,
      rows: [
        ['Nation', nationName(c.province.nation)],
        ['Province', link(c.province.name, { province: c.province })],
        ['Population', 'About ' + people(c.population)],
        ['Harbour', c.port ? 'Yes' : 'No']
      ],
      heading: 'Living here',
      list: peopleOf(c).map(personLink)
    }),
    province: (v) => ({
      title: v.name,
      rows: [
        ['Nation', nationName(v.nation)],
        ['Ruler', v.nation.ruler],
        ['Capital', link(v.capital.name, { city: v.capital })],
        ['Townspeople', 'About ' + people(v.population)]
      ],
      heading: 'Cities',
      list: v.cities.map((c) => link(c.name, { city: c }))
    }),
    person: (p) => ({
      title: p.name,
      note: p.position,
      rows: [
        ['Nation', nationName(p.nation)],
        ['Standing', standingName(p.standing, p.nation)],
        ['Born', p.born],
        ['Home', link(p.home.name, { city: p.home })]
      ],
      text: p.note,
      small: (p === game.you ? 'This is you. ' : '') + (p.real ? 'A real person of 1789.' : 'Invented for the game.')
    })
  };

  /** Select a city, province or person, as { city }, or nothing at all. */
  function select(target = {}) {
    Object.assign(picked, NOTHING, target);
    const kind = Object.keys(NOTHING).find((k) => picked[k]);
    $('card').hidden = !kind;
    if (kind) {
      const c = contents[kind](picked[kind]);
      $('cardTitle').textContent = c.title;
      $('cardTitle').tabIndex = -1;
      const rows = make('dl');
      for (const [name, value] of c.rows) {
        const dd = make('dd');
        dd.append(value);
        rows.append(make('dt', '', name), dd);
      }
      $('cardBody').replaceChildren(...[
        c.note && make('p', 'note', c.note),
        rows,
        c.text && make('p', '', c.text),
        c.list?.length && make('h3', '', c.heading),
        c.list?.length && list(c.list),
        c.small && make('p', 'note', c.small)
      ].filter(Boolean));
      $('card').scrollTop = 0;
    }
    redraw();
  }

  $('btnCloseCard').addEventListener('click', () => select());

  Object.assign(window.GAME, { select });
})();

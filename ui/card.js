/*
 * The card on the right of the map: whichever city or province is selected.
 */
(() => {
  const { $, game, NOTHING, picked, redraw, make, peopleOf, careerOf, rulerOf, nationName, showCharacter } = window.GAME;

  function button(text, act) {
    const b = make('button', 'link', text);
    b.type = 'button';
    b.addEventListener('click', act);
    return b;
  }
  const link = (text, target) => button(text, () => {
    select(target);
    $('cardTitle').focus(); // the link is gone with the old card
  });

  const personLink = (p) => {
    const row = make('div');
    row.append(button(p.name, () => showCharacter(p)), make('small', '', careerOf(p)));
    return row;
  };
  const list = (items) => {
    const box = make('div', 'list');
    box.append(...items);
    return box;
  };
  const nation = (n) => nationName(n) + (n === game.nation ? ' (yours)' : '');
  const people = (n) => n.toLocaleString('en-US');

  /** What each kind of thing shows: a title, a note, rows of [name, value], and a list. */
  const contents = {
    city: (c) => ({
      title: c.name,
      note: c.modern === c.name ? '' : 'Now ' + c.modern,
      rows: [
        ['Nation', nation(c.province.nation)],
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
        ['Nation', nation(v.nation)],
        ['Ruler', rulerOf(v.nation)],
        ['Capital', link(v.capital.name, { city: v.capital })],
        ['Townspeople', 'About ' + people(v.population)]
      ],
      heading: 'Cities',
      list: v.cities.map((c) => link(c.name, { city: c }))
    })
  };

  /** Select a city or province, as { city }, or nothing at all. */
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
        c.list?.length && make('h3', '', c.heading),
        c.list?.length && list(c.list)
      ].filter(Boolean));
      $('card').scrollTop = 0;
    }
    redraw();
  }

  $('btnCloseCard').addEventListener('click', () => select());

  Object.assign(window.GAME, { select });
})();

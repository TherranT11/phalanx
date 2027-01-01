/*
 * Starting a campaign: the choice of nation, then of who to be in it.
 */
(() => {
  const { $, make, nations, standings, standingName, ageOf, forgetPlace } = window.GAME;

  function buildNationList() {
    for (const [title, group] of [['Great Powers', nations.filter((n) => n.great)], ['Other Nations', nations.filter((n) => !n.great)]]) {
      const grid = make('div', 'nations');
      for (const n of group) {
        const a = make('a', 'nation parchment');
        a.href = '#people/' + n.id;
        a.style.setProperty('--tone', n.colour);
        a.append(make('b', 'display', n.name), make('span', '', n.ruler), make('small', '', n.note));
        grid.append(a);
      }
      $('nationList').append(make('h2', 'display', title), grid);
    }
  }

  const PATHS = [['all', 'Everyone'], ['politics', 'Politics'], ['military', 'Military'], ['economics', 'Economics']];
  let shown = 'all';
  let nation = null;

  /** Everybody in a nation, from the top down. Choosing one starts the campaign as them. */
  function fillPeople(chosen) {
    if (chosen !== nation) shown = 'all';
    nation = chosen;
    $('peopleTitle').textContent = nation.name;
    $('peopleNote').textContent = 'Choose who you will be. ' + nation.note;
    $('paths').replaceChildren(...PATHS.map(([id, name]) => {
      const b = make('button', '', name + ' (' + nation.people.filter((p) => id === 'all' || p.path === id).length + ')');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === shown));
      b.addEventListener('click', () => {
        shown = id;
        fillPeople(nation);
        $('paths').querySelector('[aria-pressed="true"]').focus();
      });
      return b;
    }));

    const rows = [];
    for (const standing of standings.filter((s) => shown === 'all' || s.path === shown)) {
      const group = nation.people.filter((p) => p.standing === standing);
      if (!group.length) continue;
      rows.push(make('h2', 'display', standingName(standing, nation)));
      for (const p of group) {
        const a = make('a', 'person');
        a.href = '#play/' + nation.id + '/' + p.id;
        a.addEventListener('click', forgetPlace); // a new campaign, even as the same person
        const name = make('span');
        name.append(make('b', '', p.name), make('small', '', p.note));
        a.append(name, make('span', '', p.position), make('span', '', p.home.name), make('span', '', 'Age ' + ageOf(p)), make('small', '', p.real ? 'Real' : 'Invented'));
        rows.push(a);
      }
    }
    $('peopleList').style.setProperty('--tone', nation.colour);
    $('peopleList').replaceChildren(...rows);
    $('peopleList').scrollTop = 0;
  }

  buildNationList();
  Object.assign(window.GAME, { fillPeople });
})();

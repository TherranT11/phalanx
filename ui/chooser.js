/*
 * The two screens before a campaign: choosing an era, and choosing who to be. The
 * characters shown, with their titles, are those of the campaign about to begin.
 */
(() => {
  const {
    ERAS, ERA, CAMPAIGN, EMPIRES, PEOPLE, $, TONES, game, make, provinces, roleOf, dutiesOf, canAct, beginAs
  } = window.PHALANX;

  function symbolOf(power) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'symbol');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#symbol-' + (document.getElementById('symbol-' + power.id) ? power.id : 'nation'));
    svg.append(use);
    return svg;
  }

  function buildEraCards() {
    $('eraList').replaceChildren(...ERAS.map((era) => {
      const card = make('button', 'era parchment');
      card.type = 'button';
      card.disabled = !era.ready;
      card.append(make('span', 'name display', era.name), make('span', 'years', era.years), make('span', 'note', era.note || 'Not yet playable'));
      card.addEventListener('click', () => { window.location.hash = 'choose/' + era.id; });
      return card;
    }));
  }

  let chosen = null; // the character about to be played

  /** Those who would be yours to command as well: 'Serena (wife)'. */
  const familyOf = (c) => c.relationships.filter(([, relation]) => ['Spouse', 'Child'].includes(relation))
    .map(([id, relation]) => ({ relation, o: game.characters.find((p) => p.id === id) }))
    .filter(({ o }) => o && o.power === c.power);

  function choose(c) {
    chosen = c;
    for (const row of document.querySelectorAll('.person')) row.setAttribute('aria-pressed', String(row.dataset.id === c.id));
    $('chosenName').textContent = c.name + (roleOf(c) ? ', ' + roleOf(c) : '');
    $('chosenDuties').textContent = dutiesOf(c) +
      (canAct(c) ? '' : ' Under ' + PEOPLE.ADULT + ', so can do nothing for ' + Math.ceil(PEOPLE.ADULT - c.years) + ' years.');
    const family = familyOf(c);
    $('chosenFamily').textContent = family.length
      ? 'You will also give orders for ' + family.map(({ o, relation }) => o.name + ' (' +
        (relation === 'Child' ? 'child' : o.sex === 'f' ? 'wife' : 'husband') + ', ' + PEOPLE.ageOf(o, game.turn).years + ')').join(', ') + '.'
      : 'No wife, husband or children. You will give orders for ' + c.name + ' alone.';
    $('btnBegin').textContent = 'Begin as ' + c.name;
  }

  /** One faction: what it is, then everyone in it. */
  function sideOf(power) {
    const names = provinces.filter((v) => v.power === power).map((v) => v.name);
    const side = make('section', 'side parchment');
    side.style.setProperty('--tone', TONES[power.tone].banner);
    const banner = make('h2', 'name display');
    banner.append(symbolOf(power), power.name);
    side.append(banner, make('p', 'note', names.length + ' provinces, ' + power.legions + ' legions. ' + power.difficulty + ': ' + power.difficultyNote));

    const people = game.characters.filter((c) => c.power === power)
      .sort((a, b) => PEOPLE.rankOf(a) - PEOPLE.rankOf(b) || b.influence - a.influence);
    const list = make('div', 'people');
    const heads = make('div', 'heads');
    heads.append(...['Name', 'Title', 'Age', 'Command', 'Influence'].map((text) => make('span', '', text)));
    list.append(heads, ...people.map((c) => {
      const row = make('button', 'person');
      row.type = 'button';
      row.dataset.id = c.id;
      const family = familyOf(c).length;
      const name = make('b', '', c.name);
      if (family) name.append(make('small', '', ' +' + family + ' family'));
      row.append(name, ...[roleOf(c) || 'None', PEOPLE.ageOf(c, game.turn).years, c.command, c.influence].map((text) => make('span', '', text)));
      row.addEventListener('click', () => choose(c));
      row.addEventListener('dblclick', () => beginAs(c));
      return row;
    }));
    side.append(list);
    return side;
  }

  /** Where there is only a map, a nation is chosen instead: one card for each, the great powers first. */
  function nationCard(power) {
    const own = provinces.filter((v) => v.power === power);
    const count = (n, one, many) => n + ' ' + (n === 1 ? one : many);
    const card = make('button', 'nation parchment');
    card.type = 'button';
    card.style.setProperty('--tone', TONES[power.tone].swatch);
    card.append(make('span', 'name display', power.name), make('span', 'ruler', power.ruler),
      make('span', 'size', count(own.length, 'province', 'provinces') + ', ' + count(own.reduce((n, v) => n + v.cities.length, 0), 'city', 'cities')),
      make('span', 'note', power.note));
    card.addEventListener('click', () => { window.location.hash = 'campaign/' + power.id; });
    return card;
  }

  function fillNations() {
    const part = (title, powers) => {
      const list = make('div', 'nations');
      list.append(...powers.map(nationCard));
      return [make('h2', 'display', title), list];
    };
    $('chooserTitle').textContent = 'Choose Your Nation';
    $('chooserEra').textContent = ERA.name + ', ' + ERA.years + '. Explore it from any nation: every one is open to look at.';
    $('sides').replaceChildren(...part('The Great Powers', CAMPAIGN.powers.filter((p) => p.great)),
      ...part('Other Nations', CAMPAIGN.powers.filter((p) => !p.great)));
  }

  /** Call once a new campaign is laid out. */
  function fillChooser() {
    if (CAMPAIGN.mapOnly) {
      fillNations();
      return;
    }
    $('chooserEra').textContent = ERA.name + ', ' + ERA.years + '. You give orders for this one character, and any wife, husband or children.';
    $('sides').replaceChildren(...EMPIRES.map(sideOf));
    choose(game.characters.find((c) => c.office === 'emperor' && canAct(c)) || game.characters[0]);
  }

  $('btnBegin').addEventListener('click', () => beginAs(chosen));

  Object.assign(window.PHALANX, { symbolOf, buildEraCards, fillChooser });
})();

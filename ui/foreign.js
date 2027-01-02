/*
 * The desk of the Foreign Minister: the alliances and wars of their nation, and its foreign
 * ambitions, which they try to fulfil with political directives and a roll of the die.
 */
(() => {
  const { CONTENT, nations, campaign, desks, parts } = window.GAME;
  const { make, button, panel, dossier } = parts;
  const { mine, applies, bonusOf, effectsText, SUCCESS } = campaign;

  const nameOf = (id) => nations.find((n) => n.id === id).short;
  const DOTS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }; // places on the face of a die, in rows of three

  /** The alliances or wars of a nation, as lines. */
  function relations(title, list, nation) {
    const ours = list.filter((r) => r.members.includes(nation.id));
    return [make('h3', '', title), ...(ours.length ? ours.map(({ name, year, renewed, members }) => {
      const line = make('p', 'relation');
      line.append(make('b', '', name + ' (' + year + (renewed ? ', renewed ' + renewed : '') + ')'), make('span', '', members.map(nameOf).join(', ')));
      return line;
    }) : [make('p', 'faint', 'N/A')])];
  }

  function die(roll) {
    const face = make('span', 'die');
    face.setAttribute('role', 'img');
    face.setAttribute('aria-label', 'Rolled ' + roll);
    for (let i = 1; i <= 9; i++) face.append(make('i', DOTS[roll].includes(i) ? 'dot' : ''));
    return face;
  }

  const actions = make('div', 'actions');
  const standing = make('div'); // alliances and wars
  let last = null; // the last attempt made while the window is open: { ambition, roll, bonus, isSuccess }

  function result() {
    const { ambition, roll, bonus, isSuccess } = last;
    const box = make('div', 'result ' + (isSuccess ? 'won' : 'lost'));
    const words = make('p');
    words.append(make('b', '', isSuccess ? 'Success!' : 'Failure.'),
      ' ' + ambition.name + ': rolled ' + roll + (bonus ? ' + ' + bonus + ' = ' + (roll + bonus) : '') + ', and needed ' + SUCCESS + '. ' + (isSuccess ? effectsText(ambition) : ''));
    box.setAttribute('role', 'status');
    box.append(die(roll), words);
    return box;
  }

  function ambitionCard(ambition) {
    const card = make('article', 'ambition');
    const title = make('h3', '', ambition.name);
    title.append(make('span', 'price', ambition.cost + (ambition.cost === 1 ? ' Political Directive' : ' Political Directives')));
    const bonuses = make('ul');
    bonuses.append(...ambition.bonuses.map((bonus) => make('li', applies(bonus) ? 'on' : '', '+1 if ' + bonus.text + '.')));
    const faces = [1, 2, 3, 4, 5, 6];
    const bonus = bonusOf(ambition);
    const good = faces.filter((n) => n + bonus >= SUCCESS);
    const odds = make('p', 'odds', 'Roll 1D6' + (bonus ? ' + ' + bonus : '') + '. Success on ' + (bonus ? SUCCESS + ' or more' : faces.filter((n) => n >= SUCCESS).join(', ')) + '. ');
    odds.append(make('b', '', 'Chance now: ' + Math.round(good.length / 6 * 100) + '%'));
    const gains = make('p', 'gains', 'Result: ');
    gains.append(make('b', '', effectsText(ambition)));
    const roll = button('give', 'Roll the Die', () => {
      last = { ambition, ...campaign.attempt(ambition) };
      refresh();
    }, ambition.name + ': Roll the Die');
    roll.disabled = mine().political < ambition.cost;
    roll.title = roll.disabled ? 'Not enough political directives' : '';
    card.append(title, make('p', 'faint', ambition.about), gains, bonuses, odds, roll);
    return card;
  }

  function refresh() {
    const open = campaign.getOpenAmbitions();
    const done = campaign.getFulfilledAmbitions();
    const cards = make('div', 'ambitions');
    cards.append(...open.map(ambitionCard));
    const status = make('div', 'status', 'Available Political Directives: ');
    status.append(make('b', '', mine().political));
    const { nation } = mine();
    standing.replaceChildren(...relations('Current Alliances', CONTENT.alliances, nation), ...relations('Current Wars', CONTENT.wars, nation));
    actions.replaceChildren(...(last ? [result()] : []), cards,
      ...(open.length ? [] : [make('p', 'faint', 'No ambitions are left.')]),
      ...(done.length ? [make('h3', 'fulfilled', 'Fulfilled'), ...done.map((a) => make('p', '', a.name + '. ' + effectsText(a)))] : []), status);
  }

  desks['Foreign Minister'] = (player) => {
    last = null;
    refresh();
    return [
      dossier(player, [], [standing]),
      panel('Foreign Ambitions', actions)
    ];
  };
})();

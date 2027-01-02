/*
 * The desk of the Foreign Minister: the alliances and wars of their nation, and its foreign
 * ambitions, which they try to fulfil with political directives and a roll of the die.
 */
(() => {
  const { CONTENT, nations, campaign, desks, parts } = window.GAME;
  const { make, button, panel, dossier, die } = parts;
  const { mine, applies, bonusOf, effectsText, SUCCESS } = campaign;

  const nameOf = (id) => nations.find((n) => n.id === id).short;

  /** The alliances or wars of a nation, as lines. */
  function relations(title, list, nation) {
    const ours = list.filter((r) => r.members.includes(nation.id));
    return [make('h3', '', title), ...(ours.length ? ours.map(({ name, year, renewed, members }) => {
      const line = make('p', 'relation');
      line.append(make('b', '', name + ' (' + year + (renewed ? ', renewed ' + renewed : '') + ')'), make('span', '', members.map(nameOf).join(', ')));
      return line;
    }) : [make('p', 'faint', 'N/A')])];
  }

  const signed = (n) => (n > 0 ? ' + ' : ' − ') + Math.abs(n);
  const actions = make('div', 'actions');
  const standing = make('div'); // alliances and wars
  const history = make('section', 'history'); // the attempts so far
  let last = null; // the last attempt made while the window is open: { ambition, roll, bonus, isSuccess }

  function result() {
    const { ambition, roll, bonus, isSuccess } = last;
    const box = make('div', 'result ' + (isSuccess ? 'won' : 'lost'));
    const words = make('p');
    words.append(make('b', '', isSuccess ? 'Success!' : 'Failure.'),
      ' ' + ambition.name + ': rolled ' + roll + (bonus ? signed(bonus) + ' = ' + (roll + bonus) : '') + ', and needed ' + (ambition.success || SUCCESS) + '. ' + (isSuccess ? effectsText(ambition) : 'You can try again in ' + campaign.seasonOf(campaign.waitOf(ambition)) + '.'));
    box.setAttribute('role', 'status');
    box.append(die(roll), words);
    return box;
  }

  function ambitionCard(ambition) {
    const card = make('article', 'ambition');
    const title = make('h3', '', ambition.name);
    title.append(make('span', 'price', ambition.cost + (ambition.cost === 1 ? ' Political Directive' : ' Political Directives')));
    const bonuses = make('ul');
    bonuses.append(...ambition.bonuses.map((bonus) => make('li', applies(bonus) ? 'on' : '', '+1 if ' + bonus.text + '.')),
      ...(ambition.penalties || []).map((penalty) => make('li', 'penalty' + (applies(penalty) ? ' on' : ''), '−1 if ' + penalty.text + '.')));
    const bonus = bonusOf(ambition);
    const needed = ambition.success || SUCCESS;
    const good = campaign.facesFor(ambition);
    const odds = make('p', 'odds', 'Roll 1D6' + (bonus ? signed(bonus) : '') + '. Success on ' + (bonus ? needed + ' or more' : [4, 5, 6].filter((n) => n >= needed).join(', ')) + '. ');
    odds.append(make('b', '', 'Chance now: ' + Math.round(good / 6 * 100) + '%'));
    const gains = make('p', 'gains', 'Result: ');
    gains.append(make('b', '', effectsText(ambition)));
    const roll = button('give', 'Roll the Die', () => {
      last = { ambition, ...campaign.attempt(ambition) };
      refresh();
    }, ambition.name + ': Roll the Die');
    const wait = campaign.waitOf(ambition);
    if (wait) roll.textContent = 'Try again in ' + campaign.seasonOf(wait);
    roll.title = wait ? 'After a failure, an ambition has to wait' : !good ? 'No roll can succeed now' : mine().political < ambition.cost ? 'Not enough political directives' : '';
    roll.disabled = Boolean(roll.title);
    card.append(title, make('p', 'faint', ambition.about), gains, bonuses, odds, roll);
    return card;
  }

  function refresh() {
    const open = campaign.getOpenAmbitions();
    const attempts = campaign.getAttempts();
    const cards = make('div', 'ambitions rows');
    cards.append(...open.map(ambitionCard));
    const status = make('div', 'purse', 'Available Political Directives: ');
    const { nation } = mine();
    const granted = CONTENT.production.points[nation.id][CONTENT.production.kinds.indexOf('Political Directives')];
    status.append(make('b', '', mine().political), make('p', 'faint', 'The Armaments Minister has assigned you ' + (granted || 'none') + ' this season.'));
    standing.replaceChildren(...relations('Current Alliances', CONTENT.alliances, nation), ...relations('Current Wars', CONTENT.wars, nation));
    const list = make('ul');
    list.append(...attempts.map(({ ambition, turn, isSuccess }) => {
      const line = make('li', '', campaign.seasonOf(turn) + ': ' + ambition.name + ' ');
      line.append(make('b', isSuccess ? 'won' : 'lost', isSuccess ? '[SUCCESS]' : '[FAILED]'));
      if (isSuccess) line.append(make('span', 'faint', effectsText(ambition)));
      return line;
    }));
    history.replaceChildren(make('h3', '', 'History of Foreign Ambitions'), attempts.length ? list : make('p', 'faint', 'No ambition has been tried yet.'));
    actions.replaceChildren(status, ...(last ? [result()] : []), cards,
      ...(open.length ? [] : [make('p', 'faint', 'No ambitions are left.')]));
  }

  desks['Foreign Minister'] = (player) => {
    last = null;
    refresh();
    const portfolio = dossier(player, [], [standing]);
    portfolio.querySelector('.dossier').after(history);
    return [
      portfolio,
      panel('Foreign Ambitions', actions)
    ];
  };
})();

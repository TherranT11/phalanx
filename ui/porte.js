/*
 * The desk of the Grand Vizier: the gold and debt of the Empire, the suspicion of the Sultan, and
 * the edicts that need his signature.
 */
(() => {
  const { CONTENT, campaign, desks, parts } = window.GAME;
  const { make, button, panel, dossier, die, peopleLines, peopleNames } = parts;
  const { mine, seasonOf, gainsText } = campaign;
  const rules = CONTENT.porte;

  const home = make('div'); // stability, and the mood of the peoples
  const actions = make('div', 'actions');
  let last = null; // what the last act brought, as an element

  function tell(isGood, title, text, roll) {
    last = make('div', 'result ' + (isGood ? 'won' : 'lost'));
    last.setAttribute('role', 'status');
    const words = make('p');
    words.append(make('b', '', title), ' ' + text);
    last.append(...(roll ? [die(roll)] : []), words);
  }

  function refreshHome() {
    const { stability, morale } = CONTENT.statistics[mine().nation.id];
    const figure = (label, value) => {
      const p = make('p', '', label + ': ');
      p.append(make('b', '', value));
      return p;
    };
    home.replaceChildren(figure('Stability', stability + ' of 8, ' + CONTENT.stabilities[stability - 1]), figure('National Morale', morale),
      make('h3', '', 'Mood of the Peoples'), ...peopleLines(), make('p', 'faint', 'An edict makes peoples happier (▲) or angrier (▼). At 1 a people riots: −1 Stability each season. Each spring, nationalism costs one of the peoples 1 Mood, and if any of them is at 2 or less: −1 Stability.'));
  }

  /** A line with a name, a row of dots, and a few words. */
  function gauge(name, value, most, isBad, words) {
    const line = make('div', 'people' + (isBad ? ' bad' : ' good'));
    const scale = make('span', 'mood');
    scale.append(...Array.from({ length: most }, (_, i) => make('i', i < value ? 'on' : '')));
    line.append(make('span', '', name), scale, make('b', '', words));
    return line;
  }

  function treasuryCard() {
    const { gold, debt, suspicion } = mine().porte;
    const card = make('article', 'matter treasury');
    const isFree = campaign.isFree();
    card.append(make('h3', '', 'The Treasury'), gauge('Gold', gold, rules.gold.most, gold < 2, String(gold)),
      gauge('Debt', debt, rules.debt.most, debt > 8, debt + ' of ' + rules.debt.most),
      ...(isFree ? [] : [gauge('The Sultan’s Suspicion', suspicion, rules.suspicion.most, suspicion > 2, suspicion + ' of ' + rules.suspicion.most)]),
      make('p', 'faint', '+' + rules.gold.each + ' Gold each season. Each spring the banks take 1 Gold for every ' + rules.debt.interest + ' Debt: ' + campaign.interestOf() + ' now. At ' + rules.debt.most
        + ' Debt the state is bankrupt: ' + gainsText(rules.bankrupt)));
    const why = campaign.loanObstacle();
    const deals = make('div', 'answers');
    const deal = (name, text, obstacle, act) => {
      const b = button('give', '', () => {
        act();
        refresh();
      }, name);
      b.append(make('b', '', name), make('small', '', text));
      b.disabled = Boolean(obstacle);
      b.title = obstacle;
      return b;
    };
    deals.append(...rules.loans.map((loan) => deal('Borrow from ' + loan.name, gainsText({ ...loan.effects, visit: loan.id }), why, () => {
      campaign.borrow(loan);
      tell(true, 'A loan from ' + loan.name + '.', gainsText({ ...loan.effects, visit: loan.id }));
    })), deal('Repay the Banks', gainsText({ gold: -rules.repay.gold, debt: -rules.repay.debt }), campaign.repayObstacle(), () => {
      campaign.repay();
      tell(true, 'The banks are pleased.', gainsText({ gold: -rules.repay.gold, debt: -rules.repay.debt }));
    }));
    card.append(deals);
    return card;
  }

  /** How far the Young Turks have come, what moves them, and what would stop them. */
  function revolutionCard() {
    const { most, warning, signs, bankrupt, defeat, victory, ambition, effects } = rules.revolution;
    const { revolution } = mine().porte;
    const now = campaign.getSigns();
    const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n);
    const card = make('article', 'ambition revolution');
    const list = make('ul');
    list.append(...signs.map((sign) => make('li', (now.includes(sign) ? 'on' : '') + (sign.by > 0 ? ' penalty' : ''), signed(sign.by) + ' if ' + sign.text + '.')));
    card.append(make('h3', '', 'The Young Turks'), gauge('Revolution', revolution, most, revolution >= warning, revolution + ' of ' + most), make('p', 'gains', 'Each season:'), list,
      make('p', 'faint', 'Once: ' + signed(bankrupt) + ' for a bankruptcy, ' + signed(defeat) + ' for a lost war, ' + signed(victory) + ' for a war won, ' + signed(ambition) + ' for a foreign ambition fulfilled. At ' + most
        + ' there is a revolution: ' + gainsText(effects) + ' They choose new ministers too. Restore the constitution yourself, and it never comes.'));
    return card;
  }

  function edictCard(edict) {
    const card = make('article', 'ambition bill');
    const title = make('h3', '', edict.name);
    title.append(make('span', 'price', edict.cost ? edict.cost + ' Gold' : 'Free'));
    const note = campaign.billNote(edict);
    const gains = make('p', 'gains', 'Result: ');
    gains.append(make('b', '', gainsText(edict.effects)));
    const sides = make('p', 'sides');
    sides.append(...(edict.pleases.length ? [make('span', 'pleases', '▲ ' + peopleNames(edict.pleases))] : []), ...(edict.angers ? [make('span', 'angers', '▼ ' + peopleNames(edict.angers))] : []));
    const doubt = campaign.doubtOf(edict);
    const odds = make('p', 'odds', !doubt ? '' : doubt < 6 ? 'He signs on a roll of ' + (doubt + 1) + (doubt < 5 ? ' or more. ' : '. ') : 'He would never sign this now. ');
    if (edict.hated && doubt) odds.prepend('The Sultan hates it: +' + edict.hated + ' Suspicion. ');
    odds.append(make('b', '', doubt ? 'Chance: ' + Math.round(campaign.chanceOf(edict) * 100) + '%' : 'It is signed without question.'));
    const b = button('give', 'Ask for the Seal', () => {
      const { roll, doubt: was, isPassed } = campaign.issue(edict);
      tell(isPassed, isPassed ? 'Signed!' : 'Refused.', edict.name + (roll ? ': rolled ' + roll + ', and needed ' + (was + 1) + (was < 5 ? ' or more' : '') : '') + '. ' + (isPassed ? gainsText(edict.effects) : 'Your Gold is not spent.'), roll);
      refresh();
      actions.scrollIntoView();
    }, edict.name + ': Ask for the Seal');
    b.disabled = Boolean(campaign.edictObstacle(edict));
    b.title = campaign.edictObstacle(edict);
    card.append(title, make('p', 'faint', edict.about + (note ? ' (' + note + ')' : '')), gains, sides, odds, b);
    return card;
  }

  function refresh() {
    refreshHome();
    const cards = make('div', 'ambitions');
    cards.append(...campaign.getOpenBills().map(edictCard));
    const { laws, hasVoted } = mine();
    const status = make('div', 'status', hasVoted ? 'You have asked for the seal this season.' : 'Edicts left this season: ');
    if (!hasVoted) status.append(make('b', '', 1));
    actions.replaceChildren(...(last ? [last] : []), treasuryCard(), ...(campaign.hasRevolution() ? [revolutionCard()] : []), make('h3', 'part', 'Edicts'), cards,
      ...(laws.length ? [make('h3', 'fulfilled', 'Issued'), ...laws.map(({ id, turn }) => make('p', '', campaign.billOf(id).name + ', ' + seasonOf(turn)))] : []), status);
  }

  const parliament = desks['Head of Government'];
  desks['Head of Government'] = (player) => {
    if (!mine().porte) return parliament(player);
    last = null;
    refresh();
    return [dossier(player, [], [home]), panel('The Sublime Porte', actions)];
  };
})();

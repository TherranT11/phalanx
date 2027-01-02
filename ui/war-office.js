/*
 * The desk of the Chief of Staff of the Army: how strong the armies are, and the War Office, where
 * they prepare war plans, call up men and mobilize, for military directives.
 */
(() => {
  const { CONTENT, campaign, trainsOf, desks, parts } = window.GAME;
  const { make, button, panel, dossier, changeText, projectLines } = parts;
  const { state, mine, seasonOf, strengthOf } = campaign;
  const { plans, orders, readiness, planSeasons, planLasts } = CONTENT.warOffice;

  const overview = make('div'); // national morale, and each army with its strength and leader
  const office = make('div', 'actions office');

  function refreshOverview() {
    const { nation, projects } = mine();
    const morale = make('p', 'morale', 'National Morale: ');
    morale.append(make('b', '', CONTENT.statistics[nation.id].morale));
    const armies = campaign.getArmies();
    const line = (name, strength, leader) => {
      const entry = make('div', 'strength');
      const words = make('span', '', name);
      if (leader) words.append(make('small', '', leader));
      entry.append(words, make('b', '', strength));
      return entry;
    };
    const total = line('Total Strength', armies.reduce((all, army) => all + strengthOf(army.units), 0));
    total.classList.add('all');
    const trains = make('p', '', 'Armies that can travel by train: ');
    trains.append(make('b', '', trainsOf(nation)));
    overview.replaceChildren(morale, make('h3', '', 'Armies'), ...armies.map((army) => {
      const { rank, name } = CONTENT.commanders[nation.id][army.name];
      return line(army.name, strengthOf(army.units), rank + ' ' + name);
    }), total, trains, ...(projects.length ? [make('h3', '', 'Under Way'), ...projectLines()] : []));
  }

  /** A card with its name and cost, some lines, and a button for it, or what is there instead. */
  function card({ name, cost }, lines, foot, isChosen = false) {
    const article = make('article', 'order' + (isChosen ? ' chosen' : ''));
    const title = make('h3', '', name);
    const price = make('span', 'price', cost);
    price.title = 'Costs ' + cost + ' military ' + (cost === 1 ? 'directive' : 'directives');
    title.append(price);
    article.append(title, ...lines, foot);
    return article;
  }
  /** A button that gives an order, or says why it cannot be given. */
  function give(text, label, obstacle, act) {
    const b = button('give', text, () => {
      act();
      refresh();
    }, label);
    b.disabled = Boolean(obstacle);
    b.title = obstacle;
    return b;
  }

  function planCard(plan) {
    const { plan: ready, planning } = mine();
    const isReady = ready?.id === plan.id;
    const lines = [make('p', '', 'Against ' + plan.against), make('p', 'faint', plan.about)];
    const until = isReady ? '✓ Until ' + seasonOf(state.turn + ready.left) : planning?.id === plan.id ? 'Ready in ' + seasonOf(state.turn + planning.left) : '';
    return card(plan, lines, until ? make('p', 'state', until)
      : give('Prepare', plan.name + ': Prepare', campaign.planObstacle(plan), () => campaign.preparePlan(plan)), isReady);
  }
  function conscriptionCard(order) {
    const [[statistic, price]] = Object.entries(order.price);
    return card(order, [
      make('p', '', order.adds ? order.adds.count + ' ' + order.adds.quality + 's join the Force Pool next season.' : changeText(order.upgrades[0]) + ', by next season.'),
      make('p', 'loss', '−' + price + ' ' + (statistic === 'morale' ? 'Morale' : 'Manpower'))
    ], give('Give Order', order.name + ': Give Order', campaign.orderObstacle(order), () => campaign.giveOrder(order)));
  }
  function readinessCard(level, i) {
    const now = mine().readiness;
    return card(level, [make('p', '', level.effect)], i === now ? make('p', 'state', '✓ Now')
      : give(i > now ? 'Raise' : 'Lower', 'Change to ' + level.name, campaign.readinessObstacle(i), () => campaign.setReadiness(i)), i === now);
  }

  const row = (title, note, cards) => {
    const grid = make('div', 'orders-row');
    grid.style.gridTemplateColumns = 'repeat(' + cards.length + ', 1fr)';
    grid.append(...cards);
    const head = make('h3', 'heading', title);
    head.append(make('span', 'faint', note));
    return [head, grid];
  };

  function refresh() {
    refreshOverview();
    const status = make('div', 'status', 'Available Military Directives: ');
    status.append(make('b', '', mine().military));
    office.replaceChildren(
      ...row('War Plans', planSeasons + ' seasons to prepare, then ready for ' + planLasts + '. In a war with that enemy: +1 Strength in battles.', (plans[mine().nation.id] || []).map(planCard)),
      ...row('Conscription', '', orders.map(conscriptionCard)),
      ...row('Mobilization', 'One step each season.', readiness.map(readinessCard)),
      status
    );
  }

  desks['Chief of Staff of the Army'] = (player) => {
    refresh();
    return [dossier(player, [], [overview]), panel('War Office', office)];
  };
})();

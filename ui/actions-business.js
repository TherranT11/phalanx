/*
 * The actions tab for business owners.
 */
(() => {
  const {
    game, make, RULES, here, businesses, costToExpand, expandable, buildable, goodsHere, offerFor, borrowers, bidChance, whyNoBid, act,
    levelOf, careerOf, para, doer, chooser, action, row, addPanel
  } = window.GAME;

  function run() {
    return action('Run Your Business', 'Go to something you own and put in a season’s work. Once each, every season.',
      ...businesses().map((b) => {
        const button = doer('Run: +' + b.earns + ' Wealth', 0, () => act('run', b.id));
        button.disabled ||= Boolean(b.why);
        const text = make('span');
        text.append(make('b', '', b.name[0].toUpperCase() + b.name.slice(1)), make('small', '', b.why || 'In ' + b.city.name));
        return row(text, button);
      }));
  }

  function grow() {
    const plans = buildable();
    const rows = expandable().map((a) => {
      const text = make('span');
      text.append(make('b', '', a.name), make('small', '', 'Size ' + levelOf(a) + ' of ' + RULES.largest + '. Larger earns 1 more.'));
      return row(text, doer('Expand: ' + costToExpand(a), costToExpand(a), () => act('expand', a)));
    });
    if (plans.length) {
      const named = (kind) => plans.filter((o) => o.kind === kind).map((o) => [plans.indexOf(o), o.name.split('’s ').at(-1) + ': ' + o.cost]);
      const what = chooser('Build here', [['Farms', named('farm')], ['Manufactories', named('manufactory')], ['Shipyards', named('shipyard')]]);
      const button = doer('Build', 0, () => act('build', plans[what.value]));
      const check = () => { button.disabled = game.life.left < 1 || game.life.wealth < plans[what.value].cost; };
      what.addEventListener('change', check);
      check();
      rows.push(row(what, button));
    }
    return action('Expand or Build', 'Enlarge what you own here, or build something new in ' + here().name + '. It is ready next season. Prices are in Wealth.', ...rows);
  }

  function trade() {
    const city = here();
    const { cargo } = game.life;
    const about = 'Buy at one port and sell at another. The further goods travel the more they fetch, except where the same is made.';
    if (cargo) {
      const loads = cargo.loads + (cargo.loads === 1 ? ' load of ' : ' loads of ') + cargo.makes;
      if (!city.port) return action('Trade Goods', about, para('You have ' + loads + ' to sell. Go to a port: its card says what it pays.', 'why'));
      const price = offerFor(cargo, city) * cargo.loads;
      const text = make('span');
      text.append(make('b', '', loads), make('small', '', 'You paid ' + cargo.paid));
      return action('Trade Goods', about, row(text, doer('Sell for ' + price, 0, () => act('sell'))));
    }
    if (!city.port) return action('Trade Goods', about, para('There is no port in ' + city.name + '.', 'why'));
    const goods = goodsHere();
    const what = chooser('Goods', [['Price of a load', goods.map((g, i) => [i, g.makes[0].toUpperCase() + g.makes.slice(1) + ': ' + g.cost])]]);
    const buttons = Array.from({ length: RULES.loads }, (_, i) => doer('Buy ' + (i + 1), 0, () => act('buy', goods[what.value].makes, i + 1)));
    const check = () => buttons.forEach((b, i) => { b.disabled = game.life.left < 1 || game.life.wealth < goods[what.value].cost * (i + 1); });
    what.addEventListener('change', check);
    check();
    return action('Trade Goods', about, row(what, ...buttons));
  }

  function lend() {
    const people = borrowers();
    const about = 'To somebody in the city you are in. They pay back more in a year, or else owe you a favour. Lend to those in office for a better chance at contracts.';
    if (!people.length) return action('Lend Money', about, para('There is nobody to lend to in ' + here().name + '.', 'why'));
    const who = chooser('Lend to', [['In ' + here().name, people.map((p, i) => [i, p.name + ', ' + careerOf(p)])]]);
    const risk = para('', 'why');
    const check = () => { risk.textContent = 'Chance they never pay: ' + RULES.risk[people[who.value].standing.id] + '%'; };
    who.addEventListener('change', check);
    check();
    return action('Lend Money', about, who, row(...RULES.loans.map(([lent, owed]) =>
      doer('Lend ' + lent + ', owed ' + owed, lent, () => act('lend', people[who.value], lent)))), risk);
  }

  function bid() {
    const why = whyNoBid();
    const { pays, seasons, bid: cost } = RULES.contract;
    return action('Bid for a Contract', 'Supply the army for a year: ' + pays + ' Wealth a season for ' + seasons + ' seasons, and +1 Legacy when it is done. Legacy improves your chance, and so does a hold over somebody in office.',
      why ? para(why, 'why') : row(make('span', '', 'Chance: ' + bidChance() + '%'), doer('Bid: ' + cost + ' Wealth', cost, () => act('bid'))));
  }

  addPanel('business', { facts: () => [], boxes: () => [run(), grow(), trade(), lend(), bid()] });
})();

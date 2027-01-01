/*
 * The actions tab, on the left of the map: what you can do this season, where you are.
 */
(() => {
  const {
    $, game, make, redraw, RULES, inBusiness, wayTo, withinReach, businesses, costToExpand, expandable, buildable, goodsHere,
    offerFor, borrowers, bidChance, whyNoBid, act, onAct, levelOf, whereIs, careerOf, standingName, showCharacter, showTabs, select
  } = window.GAME;

  let result = ''; // of the last action this season

  const para = (text, className = '') => make('p', className, text);

  /** A button that spends an action. `cost` is the Wealth it takes. */
  function doer(text, cost, onClick) {
    const b = make('button', 'btn', text);
    b.type = 'button';
    b.disabled = game.life.left < 1 || game.life.wealth < cost;
    b.addEventListener('click', onClick);
    return b;
  }

  function chooser(label, groups) {
    const box = make('select');
    box.setAttribute('aria-label', label);
    for (const [heading, options] of groups) {
      if (!options.length) continue;
      const group = document.createElement('optgroup');
      group.label = heading;
      for (const [value, text] of options) {
        const option = make('option', '', text);
        option.value = value;
        group.append(option);
      }
      box.append(group);
    }
    return box;
  }

  function action(title, about, ...rest) {
    const box = make('section', 'action');
    box.append(make('h3', '', title), para(about), ...rest.filter(Boolean));
    return box;
  }
  const row = (...items) => {
    const box = make('div', 'row');
    box.append(...items);
    return box;
  };

  function travel() {
    const byName = (a, b) => a.name.localeCompare(b.name);
    const near = withinReach().slice().sort(byName);
    const options = (way) => near.filter((c) => wayTo(c) === way).map((c) => [near.indexOf(c), c.name]);
    const where = chooser('Travel to', [['By road', options('road')], ['By sea', options('sea')]]);
    const button = doer('Travel', 0, () => act('travel', near[where.value]));
    where.addEventListener('change', () => select({ city: near[where.value] }));
    return action('Travel', 'To any city in this province or the next, or from port to port. Ringed cities on the map are in reach: click one, or choose here.', row(where, button));
  }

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
    return action('Expand or Build', 'Enlarge what you own here, or build something new in ' + whereIs(game.you).name + '. It is ready next season. Prices are in Wealth.', ...rows);
  }

  function trade() {
    const city = whereIs(game.you);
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
    if (!people.length) return action('Lend Money', about, para('There is nobody to lend to in ' + whereIs(game.you).name + '.', 'why'));
    const who = chooser('Lend to', [['In ' + whereIs(game.you).name, people.map((p, i) => [i, p.name + ', ' + careerOf(p)])]]);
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

  function fillActions() {
    const { left, wealth } = game.life;
    $('tabActions').textContent = 'Actions: ' + left;
    $('advanceLeft').textContent = left === 1 ? '1 action left' : left + ' actions left';
    $('actionsLeft').textContent = left ? left + ' of ' + RULES.perSeason + ' left this season' : 'None left. Advance Season for ' + RULES.perSeason + ' more.';
    $('actionsWealth').textContent = wealth;
    $('actionsPlace').textContent = whereIs(game.you).name;
    $('actionResult').textContent = result;
    $('actionList').replaceChildren(travel(), ...(inBusiness() ? [run(), grow(), trade(), lend(), bid()]
      : [para('Only Travel, for now. Actions for ' + standingName(game.you.standing, game.nation) + ' are still to come.', 'note')]));
    redraw();
  }

  /** Open or close the tab. */
  function showActions(open) {
    if (open) showCharacter();
    game.acting = open;
    showTabs();
    if (open) $('actions').scrollTop = 0;
    redraw();
  }

  /** The last action's outcome belongs to the season it was done in. */
  function forgetResult() {
    result = '';
  }

  onAct((text) => {
    result = text;
  });
  $('tabActions').addEventListener('click', () => showActions(!game.acting));
  $('btnCloseActions').addEventListener('click', () => {
    showActions(false);
    $('tabActions').focus();
  });

  Object.assign(window.GAME, { fillActions, showActions, forgetResult });
})();

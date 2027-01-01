/*
 * The actions tab, on the left of the map: what you can do this season, where you are.
 */
(() => {
  const {
    $, game, make, redraw, RULES, here, wayTo, withinReach, act, onAct, standingName, showCharacter, showTabs, select, careerNow, CARDS, moraleOf, BATTLES, treasuryOf, incomeOf, upkeepOf, reserveOf, recruitsOf, asManpower, plain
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

  /** The name of a city, leading to its card. */
  function place(city) {
    const b = make('button', 'link', city.name);
    b.type = 'button';
    b.addEventListener('click', () => select({ city }));
    return b;
  }

  function travel() {
    const byName = (a, b) => a.name.localeCompare(b.name);
    const near = withinReach().slice().sort(byName);
    const options = (way) => near.filter((c) => wayTo(c) === way).map((c) => [near.indexOf(c), c.name]);
    const where = chooser('Travel to', [['By road', options('road')], ['By sea', options('sea')]]);
    const button = doer('Travel', 0, () => act('travel', near[where.value]));
    where.addEventListener('change', () => select({ city: near[where.value] }));
    return action('Travel', 'To any city in this province or the next, or from port to port. Ringed cities on the map are in reach: click one, or choose here.', row(where, button));
  }

  /*
   * What each career adds, by standing: { facts, boxes }, functions that return
   * [name, value] for the top of the tab, and a box for each action. `stays`: no Travel.
   */
  const panels = {};
  const extras = [];
  /** Boxes that come first, whatever the career: a function that returns them. */
  const addExtra = (boxes) => extras.push(boxes);
  const closing = [];
  /** Boxes that come last, whatever the career. */
  const addLast = (boxes) => closing.push(boxes);
  const addPanel = (standing, panel) => { panels[standing] = panel; };

  /** What your nation has to spend, in the bar at the top. */
  function fillNationFacts() {
    const { nation } = game;
    $('topTreasury').textContent = treasuryOf(nation) + ' (' + plain(incomeOf(nation) - upkeepOf(nation)) + ')';
    $('topManpower').textContent = asManpower(reserveOf(nation)) + ' (+' + asManpower(recruitsOf(nation)) + ')';
    $('nationFacts').title = nation.short + ': Wealth in the National Treasury, and Manpower of 10,000 men each. In brackets, what each season brings.';
  }
  $('nationFacts').addEventListener('click', () => select({ nation: game.nation }));

  function fillActions() {
    fillNationFacts();
    const { left, wealth, influence, command } = game.life;
    $('tabActions').textContent = 'Actions: ' + left;
    $('advanceLeft').textContent = left === 1 ? '1 action left' : left + ' actions left';
    $('actionsLeft').textContent = left ? left + ' left this season' : 'None left. Advance Season for ' + RULES.perSeason + ' more.';
    if (!game.acting) return; // the rest is built when the tab opens
    const panel = panels[careerNow()];
    $('actionFacts').replaceChildren(...[['Wealth', wealth], ['Influence', influence], ['Command', command], ['National Morale', moraleOf(game.nation) + ' of ' + BATTLES.morale.most], ...(panel ? panel.facts() : []), ['Location', here().name]].flatMap(([name, value]) => {
      const dd = make('dd', '', String(value));
      dd.dataset.fact = name;
      return [make('dt', '', name), dd];
    }));
    $('actionResult').textContent = result;
    const more = extras.flatMap((boxes) => boxes());
    $('actionList').replaceChildren(...more, ...(panel?.stays ? [] : [travel()]), ...(panel ? panel.boxes()
      : [para('Only Travel, for now. Actions for ' + standingName(game.you.standing, game.nation) + ' are still to come.', 'note')].filter(() => !more.length)), ...closing.flatMap((boxes) => boxes()));
    redraw();
  }

  /** Open or close the tab. */
  function showActions(open) {
    if (open) showCharacter();
    game.acting = open;
    if (!open) window.GAME.stopAiming?.();
    showTabs();
    if (open) {
      fillActions(); // which depends on what is selected
      $('actions').scrollTop = 0;
    }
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

  /** A battle card, to look at. */
  function battleCard(card) {
    const box = make('span', 'battle-card');
    box.append(make('b', '', String(CARDS[card][1])), CARDS[card][0]);
    return box;
  }

  Object.assign(window.GAME, { battleCard, para, doer, chooser, action, row, place, addPanel, addExtra, addLast, fillActions, showActions, forgetResult });
})();

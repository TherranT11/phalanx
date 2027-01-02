/*
 * The desk of the Chief of Staff of the Army: the force pool, from which they assign units to the
 * armies, the order of battle, with the general and the strength of each army, and the War Office.
 */
(() => {
  const { CONTENT, campaign, trainsOf, desks, parts } = window.GAME;
  const { make, button, panel, dossier, projectLines } = parts;
  const { state, mine, seasonOf, strengthOf, unitsText } = campaign;

  const ORDERS = ['Operations', 'Strategic Redeployment', 'Sack', 'Promote']; // none can be given yet
  const WORST_FIRST = CONTENT.qualities.map((quality, i) => i).reverse();
  const plurals = { Conscript: 'Conscripts' };

  let chosen = null; // the units being assigned, by quality, or null if none are
  let chosenArmy = ''; // the name of the army they are for

  const pool = make('div', 'pool');
  function refresh() {
    const count = chosen ? chosen.reduce((a, b) => a + b, 0) : 0;
    const lines = WORST_FIRST.map((i) => {
      const quality = CONTENT.qualities[i];
      const line = make('div', 'units');
      line.append(make('b', 'count', mine().pool[i] - (chosen ? chosen[i] : 0)), make('span', '', plurals[quality] || quality));
      if (!chosen) return line;
      const move = (by, label, text) => {
        const b = button('step', text, () => {
          chosen[i] += by;
          refresh();
          pool.querySelector('[aria-label="' + label + '"]:enabled')?.focus();
        }, label);
        b.disabled = chosen[i] + by < 0 || chosen[i] + by > mine().pool[i];
        return b;
      };
      line.append(move(-1, 'Fewer ' + quality, '−'), make('b', 'value', chosen[i]), move(1, 'More ' + quality, '+'));
      return line;
    });

    const controls = make('div', 'controls');
    if (chosen) {
      const select = make('select');
      select.setAttribute('aria-label', 'Army');
      for (const { name } of campaign.getArmies()) select.append(new Option(name, name, false, name === chosenArmy));
      select.addEventListener('change', () => { chosenArmy = select.value; });
      const send = button('give', 'Assign ' + count + (count === 1 ? ' unit' : ' units'), () => {
        campaign.assign(campaign.getArmies().find((a) => a.name === select.value), chosen);
        chosenArmy = select.value;
        chosen = null;
        refresh();
        refreshPage(); // they may be there already
      });
      send.disabled = count === 0;
      controls.append(make('p', 'faint', 'Choose units, and the army they join:'), select, send, button('give', 'Cancel', () => {
        chosen = null;
        refresh();
      }));
    } else {
      const begin = button('commit', '[ Assign ]', () => {
        chosen = mine().pool.map(() => 0);
        refresh();
      });
      begin.disabled = mine().pool.every((n) => n === 0);
      begin.title = begin.disabled ? 'The Force Pool is empty' : '';
      controls.append(begin);
    }

    pool.replaceChildren(make('h3', '', 'Force Pool'), ...lines, controls);
    if (mine().transfers.length) {
      pool.append(make('h3', '', 'Arriving in ' + seasonOf(state.turn + 1)),
        ...mine().transfers.map(({ army, units }) => make('p', '', unitsText(units) + ' → ' + army)));
    }
    if (mine().projects.length) pool.append(make('h3', '', 'Under Way'), ...projectLines());
  }

  /** An army in the order of battle. */
  function armyEntry(nation, army) {
    const { rank, name } = CONTENT.commanders[nation.id][army.name];
    const { favor, command, cards } = mine().generals[army.name];
    const entry = make('article', 'army');
    const title = make('h3', '', army.name);
    title.append(make('span', '', ' - Led by ' + rank + ' ' + name));

    const figure = (label, value) => {
      const span = make('span', '', label + ': ');
      span.append(make('b', '', value));
      return span;
    };
    const general = make('div', 'general');
    general.append(figure('Favor', favor), figure('Command', command), figure('Battle Cards in Hand', cards));

    const strengths = make('div', 'strengths');
    const cell = (label, value, note, className = '') => {
      const box = make('div', className);
      box.append(make('span', '', label), make('b', '', value), make('small', '', note));
      return box;
    };
    strengths.append(...WORST_FIRST.map((i) => cell(CONTENT.qualities[i], army.units[i], '× ' + CONTENT.weights[i].toFixed(1))),
      cell('Total', strengthOf(army.units), 'Strength', 'total'));

    const orders = make('div', 'orders');
    orders.append(...ORDERS.map((order) => {
      const b = button('give', order, () => {}, order + ': ' + army.name);
      b.disabled = true;
      b.title = 'Not possible yet';
      return b;
    }));
    entry.append(title, general, strengths, orders);
    return entry;
  }

  // The panel at the right has two pages
  const PAGES = ['Order of Battle', 'War Office'];
  let page = PAGES[0];
  const box = panel('');
  const title = box.querySelector('h2');
  const tabs = make('nav', 'tabs');
  const content = make('div');
  box.append(tabs, content);

  function refreshPage() {
    const { nation } = mine();
    title.textContent = page;
    tabs.replaceChildren(...PAGES.map((name) => {
      const tab = button('', name, () => {
        page = name;
        refreshPage();
        [...tabs.children].find((t) => t.textContent === name).focus();
      });
      tab.setAttribute('aria-pressed', name === page);
      return tab;
    }));
    content.className = 'actions' + (page === PAGES[1] ? ' office' : '');
    if (page === PAGES[1]) {
      parts.showWarOffice(content, refresh);
      return;
    }
    const morale = make('p', 'morale', 'National Morale: ');
    morale.append(make('b', '', CONTENT.statistics[nation.id].morale), ' · Armies that can travel by train: ', make('b', '', trainsOf(nation)));
    content.replaceChildren(morale, ...campaign.getArmies().map((army) => armyEntry(nation, army)));
  }

  desks['Chief of Staff of the Army'] = (player) => {
    chosen = null;
    refresh();
    refreshPage();
    box.querySelector('.close')?.remove();
    return [dossier(player, [], [pool]), box];
  };
})();

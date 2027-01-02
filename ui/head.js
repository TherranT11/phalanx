/*
 * The desk of the Head of the Army: the force pool, from which they assign units to the armies, and
 * the order of battle, with the general and the strength of each army.
 */
(() => {
  const { CONTENT, armies, provinceAt, campaign, trainsOf, freeTrains, orderBox, desks, parts } = window.GAME;
  const { commanderOf, make, button, panel, dossier, projectLines, casusLine, beSure, warOptions, strengthText } = parts;
  const { state, mine, seasonOf, strengthOf, unitsText } = campaign;

  const LATER = ['Sack', 'Promote']; // none can be given yet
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
        refreshBattle(); // they may be there already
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
    const { favor, command, hand, play } = mine().generals[army.name];
    const entry = make('article', 'army');
    const title = make('h3', '', army.name);
    title.append(make('span', '', ' - Led by ' + commanderOf(army)));

    const figure = (label, value) => {
      const span = make('span', '', label + ': ');
      span.append(make('b', '', value));
      return span;
    };
    const general = make('div', 'general');
    general.append(figure('Favor', favor), figure('Command', command), figure('Battle Cards in Hand', hand.length));

    const strengths = make('div', 'strengths');
    const cell = (label, value, note, className = '') => {
      const box = make('div', className);
      box.append(make('span', '', label), make('b', '', value), make('small', '', note));
      return box;
    };
    strengths.append(...WORST_FIRST.map((i) => cell(CONTENT.qualities[i], army.units[i], '× ' + CONTENT.weights[i].toFixed(1))),
      cell('Total', strengthOf(army.units), 'Strength', 'total'));

    // The card for the next battle
    const cards = make('div', 'hand');
    const isStill = army.gone < 0.5 && !army.route.length;
    const choose = (card, text, about, className = '') => {
      const b = button('card-choice ' + className, '', () => {
        campaign.playCard(army.name, card);
        refreshBattle();
      }, army.name + ': ' + text);
      b.append(...(card ? [make('b', '', '+' + card)] : []), make('span', '', text));
      b.title = about;
      b.setAttribute('aria-pressed', play === card);
      if (card && CONTENT.war.cards[card].still) b.disabled = !isStill;
      return b;
    };
    const price = make('p', 'faint', 'Playing a Battle Card costs ' + CONTENT.war.cardMorale + ' Morale.');
    cards.append(...[...hand].sort().map((c) => choose(c, CONTENT.war.cards[c].name, CONTENT.war.cards[c].about)),
      choose(0, 'No card', 'Keep the cards for later.'), choose(undefined, 'General decides', 'The general plays a card of their own choice.'));

    const foes = campaign.getEnemies();
    const orders = make('div', 'orders');
    const landings = campaign.getLandings(army);
    const crossing = make('div', 'petition');
    if (landings.length) {
      const select = make('select');
      select.setAttribute('aria-label', 'Landing: ' + army.name);
      for (const v of landings) {
        const isOurs = (v.occupier || v.nation) === nation;
        const guard = armies.filter((a) => a.strength && foes.includes(a.nation.id) && provinceAt(a) === v).reduce((all, a) => all + strengthOf(a.units), 0);
        select.append(new Option((isOurs ? 'Ship to ' : 'Land in ') + v.name + (isOurs ? '' : ', ' + v.nation.short + (guard ? ', strength ' + guard : ', undefended')), v.name));
      }
      crossing.append(select, button('give', 'Cross the Sea', () => {
        campaign.land(army, landings.find((v) => v.name === select.value));
        refreshBattle();
      }, 'Cross the Sea: ' + army.name), make('p', 'faint', 'Your navy commands these seas. An army that crosses one does nothing else this season.'));
    }
    orders.append(...LATER.map((order) => {
      const b = button('give', order, () => {}, order + ': ' + army.name);
      b.disabled = true;
      b.title = 'Not possible yet';
      return b;
    }));
    const here = provinceAt(army);
    const against = armies.filter((a) => a.strength && foes.includes(a.nation.id) && provinceAt(a) === here);
    const front = against.length ? [make('p', 'front', 'In battle at ' + here.cities[0].name + ' against ' + against[0].nation.short + ', strength '
      + against.reduce((all, a) => all + strengthOf(a.units), 0) + '.')] : [];
    entry.append(title, general, strengths, ...front, cards, price, make('h3', '', 'Orders'), orderBox(army, (text) => {
      said = text || '';
      refreshBattle();
    }), ...(said ? [make('p', 'lost', said)] : []), ...(landings.length ? [crossing] : []), orders);
    return entry;
  }

  let shown = ''; // the name of the army that is selected
  let said = ''; // why its last order could not be given
  /** A line for each army, to select one: who leads it, and what it is worth. */
  function armyChoice(army) {
    const { command, hand } = mine().generals[army.name];
    const b = button('army-choice', '', () => {
      shown = army.name;
      said = '';
      refreshBattle();
    }, 'Select: ' + army.name);
    const order = campaign.orderText(army);
    b.append(make('b', '', army.name), make('span', '', commanderOf(army)),
      make('small', '', 'Command ' + command + ' · Strength ' + strengthOf(army.units) + ' · Battle Cards ' + hand.length + (order ? ' · ' + order : '')));
    b.setAttribute('aria-pressed', army.name === shown);
    return b;
  }

  const battle = make('div', 'actions');
  let enemy = ''; // whom the petition is about
  let reply = ''; // what came of the last one

  /** Asks the head of state for a war, or for peace. */
  function petition() {
    const [options] = warOptions();
    const box = make('div', 'petition');
    if (!options.some(([id]) => id === enemy)) enemy = options[0]?.[0] || '';
    const select = make('select');
    select.setAttribute('aria-label', 'Petition');
    for (const [id, text] of options) select.append(new Option(text, id, false, id === enemy));
    select.addEventListener('change', () => {
      enemy = select.value;
      refreshBattle();
      battle.querySelector('select').focus();
    });
    const why = enemy ? campaign.warObstacle(enemy) : 'There is nobody to fight';
    const ask = button('give', 'Petition the Head of State', () => {
      beSure(enemy, () => {
        reply = campaign.decideWar(enemy);
        refreshBattle();
      });
    });
    ask.disabled = Boolean(why);
    box.append(select, ask, make('p', 'faint', reply || why || strengthText(enemy)), ...(enemy && !reply && !campaign.getEnemies().includes(enemy) ? [casusLine(enemy)] : []));
    return box;
  }
  function refreshBattle() {
    const { nation } = mine();
    const morale = make('p', 'morale', 'National Morale: ');
    morale.append(make('b', '', CONTENT.statistics[nation.id].morale), ' · Trains free: ', make('b', '', freeTrains(nation) + ' of ' + trainsOf(nation)));
    const ours = campaign.getArmies();
    const army = ours.find((a) => a.name === shown) || ours[0];
    shown = army?.name || '';
    const choices = make('div', 'army-choices');
    choices.append(...ours.map((a) => armyChoice(a)));
    battle.replaceChildren(morale, petition(), make('h3', '', 'Select an Army'), choices, ...(army ? [armyEntry(nation, army)] : []));
  }

  desks['Head of the Army'] = (player) => {
    reply = '';
    said = '';
    chosen = null;
    refresh();
    refreshBattle();
    return [dossier(player, [], [pool]), panel('Order of Battle', battle)];
  };
})();

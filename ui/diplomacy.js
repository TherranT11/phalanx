/*
 * The Diplomacy page and its envoys, the windows for bribes and allies, and the one
 * in which a governor hears a people that asks to settle.
 */
(() => {
  const {
    DIPLOMACY, TRIBES, CAMPAIGN, $, game, make, onChange, levelOf, rulerOfTribe, nextRequest, nextPetition, answerPetition,
    petitioners, mustAnswer, dateOf, relation, bribable, askPrice, payFor, enemiesOf, alliesOf, openWindow, radioList,
    field, choice, giveOrder, changed, ACTIONS, ENVOYS, envoyProblem, sendEnvoy
  } = window.PHALANX;

  const { LEVELS, WAR, RAIDS, AGGRESSIVE, CONCILIATORY, RULES } = DIPLOMACY;

  function badge(level) {
    const el = make('span', 'relation', LEVELS[level].name);
    el.style.setProperty('--tone', LEVELS[level].colour);
    return el;
  }

  /** Bribes, settlements and calls to arms between a people and the player. */
  function termsWith(t) {
    const r = relation(t, game.player);
    const foe = r.call && game.armies.find((a) => a.id === r.call);
    return [
      r.bribe && 'Bribed until ' + dateOf(r.bribe.until) + '.',
      r.home && 'Settled in ' + r.home + '.',
      r.home && payFor(t) > 0 && payFor(t) + ' Wealth due ' + dateOf(r.due) + '.',
      foe && 'Marching against ' + foe.name + '.'
    ].filter(Boolean).join(' ');
  }

  function offerBribe(c) {
    openWindow('Offer Bribe', 'Accept their price', (ready) => {
      const answer = make('p', 'answer', '');
      const offer = make('button', 'btn', 'Offer Bribe');
      offer.type = 'button';
      offer.disabled = true;
      let chosen = null;
      const list = radioList(bribable(c.power).map((t) => [t, t.name + ', under ' + rulerOfTribe(t).name,
        LEVELS[levelOf(t, c.power)].name]), (t) => {
        chosen = t;
        offer.disabled = false;
        answer.textContent = '';
        ready(null);
      });
      offer.addEventListener('click', () => {
        const tribe = chosen;
        const cost = askPrice(tribe, c.power);
        changed(); // so that a refresh cannot change the price
        const held = game.treasury[c.power.id];
        answer.textContent = rulerOfTribe(tribe).name + ' wants ' + cost + ' Wealth. The treasury holds ' + held + '.' +
          (cost > held ? ' You cannot afford it.' : '');
        offer.disabled = true;
        ready(cost > held ? null : () => giveOrder(c, { kind: 'bribe', cost, tribe: tribe.id }));
      });
      $('actionForm').replaceChildren(
        make('p', '', list.children.length ? 'A people at War or raiding names a price of up to ' + RULES.bribeDice +
          ' Wealth. If you pay, relations improve by 1 for up to ' + RULES.bribeLasts + ' turns, then fall back.'
          : 'No people that is at War with you or raiding can be bribed now.'),
        list, ...(list.children.length ? [offer, answer] : []));
      ready(null);
    });
  }

  function callAllies(c) {
    openWindow('Call Allies', 'Call them to war', (ready) => {
      const allies = alliesOf(c.power);
      const foes = enemiesOf(c.power);
      if (!allies.length || !foes.length) {
        $('actionForm').replaceChildren(make('p', '', allies.length
          ? 'There is nobody for your allies to fight.' : 'You have no allies with a host to send.'));
        ready(null);
        return;
      }
      const ally = choice(allies.map((t) => [t.id, t.name]));
      const foe = choice(foes.map((a) => [a.id, a.name]));
      $('actionForm').replaceChildren(
        make('p', '', 'Their host marches until that enemy is beaten or makes peace, if there is a way by land.'),
        field('Ally', ally), field('Against', foe));
      ready(() => giveOrder(c, { kind: 'call', cost: 0, tribe: ally.value, foe: foe.value }));
    });
  }

  ACTIONS.push(['Offer Bribe', offerBribe, 1, 'bribe'], ['Call Allies', callAllies, 0, 'call']);

  // --- The page -------------------------------------------------------------------

  const FILTERS = [
    ['all', () => 'All (' + TRIBES.length + ')', () => true],
    ['near', () => 'Neighbors only', (t) => isNear(t)],
    ['hostile', () => 'Hostile', (t) => levelOf(t, game.player) <= AGGRESSIVE],
    ['friendly', () => 'Conciliatory / Allied', (t) => levelOf(t, game.player) >= CONCILIATORY],
    ['rival', () => (rivalOf().id === 'west' ? 'Western' : 'Eastern') + ' threats', (t) => levelOf(t, rivalOf()) <= AGGRESSIVE]
  ];
  let filter = 'all';
  let onlyLevel = null; // chosen in the key, in place of a filter
  let envoyTo = null; // the people whose window is open

  const rivalOf = () => CAMPAIGN.powers.find((p) => p.playable && p !== game.player);
  const nearTo = (t) => t.relations[game.player.id].near;
  const isNear = (t) => nearTo(t).length > 0;

  function button(className, text, act) {
    const el = make('button', className, text);
    el.type = 'button';
    el.addEventListener('click', act);
    return el;
  }

  function fillCounts() {
    const count = (test) => TRIBES.filter((t) => test(levelOf(t, game.player), t)).length;
    $('diplomacyCounts').replaceChildren(...[
      [WAR, 'At War', count((l) => l === WAR), 'Their hosts march on you'],
      [RAIDS, 'Open Raids', count((l) => l === RAIDS), 'Rolling 1D6 for Unrest'],
      [CONCILIATORY, 'Conciliatory / Allied', count((l) => l >= CONCILIATORY), 'Open to foederati pacts'],
      [AGGRESSIVE, 'Hostile Neighbors', count((l, t) => l <= AGGRESSIVE && isNear(t)), 'War, raids or Aggressive']
    ].map(([level, label, n, note]) => {
      const card = make('div', 'count');
      card.style.setProperty('--tone', LEVELS[level].colour);
      card.append(make('h3', '', label), make('b', '', String(n)), make('span', '', note));
      return card;
    }));
  }

  function fillFilters() {
    $('peopleFilters').replaceChildren(...FILTERS.map(([id, label]) => {
      const el = button('', label(), () => {
        filter = id;
        onlyLevel = null;
        fillDiplomacyPage();
      });
      el.setAttribute('aria-pressed', String(onlyLevel === null && filter === id));
      return el;
    }));
  }

  function fillKey() {
    $('levelKey').replaceChildren(...LEVELS.map(({ effect }, i) => {
      const el = button('', '', () => {
        onlyLevel = onlyLevel === i ? null : i;
        fillDiplomacyPage();
      });
      el.setAttribute('aria-pressed', String(onlyLevel === i));
      el.append(badge(i), make('span', '', effect));
      return el;
    }));
    $('btnClearLevel').hidden = onlyLevel === null;
  }

  function fillRows() {
    const sought = $('peopleSearch').value.trim().toLowerCase();
    const [, , wanted] = FILTERS.find(([id]) => id === filter);
    const shown = TRIBES
      .filter((t) => (onlyLevel === null ? wanted(t) : levelOf(t, game.player) === onlyLevel))
      .filter((t) => [t.name, rulerOfTribe(t)?.name, ...nearTo(t)].join(' ').toLowerCase().includes(sought))
      .sort((a, b) => levelOf(a, game.player) - levelOf(b, game.player) || isNear(b) - isNear(a));
    $('peopleShown').textContent = 'Known peoples (' + shown.length + ' of ' + TRIBES.length + ')';
    $('peopleRows').replaceChildren(...shown.map((t) => {
      const level = levelOf(t, game.player);
      const tr = make('tr', isNear(t) ? '' : 'distant');
      if (level <= RAIDS) tr.style.setProperty('--tone', LEVELS[level].colour);
      const name = make('td', 'people', t.name);
      const terms = termsWith(t);
      if (terms) name.append(make('small', '', terms));
      const cells = [name, make('td', '', rulerOfTribe(t)?.name || 'None'), make('td', '', nearTo(t).join(', ') || 'None')];
      for (const content of [badge(level), badge(levelOf(t, rivalOf())), button('small', 'Envoy', () => {})]) {
        const td = make('td', '');
        td.append(content);
        cells.push(td);
      }
      tr.append(...cells);
      tr.addEventListener('click', () => openEnvoy(t)); // the button's clicks arrive here too
      return tr;
    }));
    if (!shown.length) {
      const td = make('td', 'none', 'No peoples match.');
      td.colSpan = 6;
      const tr = make('tr', '');
      tr.append(td);
      $('peopleRows').append(tr);
    }
  }

  /** The log, with each people's name in bold. */
  function fillLog() {
    const names = new RegExp('(' + TRIBES.map((t) => t.name).join('|') + ')');
    $('diplomacyLog').replaceChildren(...game.diplomacyLog.map(({ turn, text, tone }) => {
      const li = make('li', tone);
      li.append(make('time', '', dateOf(turn).replace(' AD', '')));
      text.split(names).forEach((bit, i) => li.append(i % 2 ? make('strong', '', bit) : bit));
      return li;
    }));
  }

  function fillDiplomacyPage() {
    $('withRival').textContent = 'With the ' + rivalOf().name;
    fillCounts();
    fillFilters();
    fillKey();
    fillRows();
    fillLog();
  }

  $('peopleSearch').addEventListener('input', fillRows);
  $('btnClearLevel').addEventListener('click', () => {
    onlyLevel = null;
    fillDiplomacyPage();
  });
  $('btnClearLog').addEventListener('click', () => {
    game.diplomacyLog = [];
    changed();
  });

  // --- Sending an envoy -------------------------------------------------------------

  const costText = ({ wealth, morale }) => (wealth ? '−' + wealth + ' Wealth' : '−' + morale + ' Morale');

  const ERRANDS = [
    ['gift', 'Send Gift', (level) => 'Improves relations by 1: ' + LEVELS[level].name + ' → ' + LEVELS[level + 1].name + '.'],
    ['truce', 'Propose Truce', () => 'Ends War or Open Raids. Relations become Neutral.'],
    ['foederati', 'Offer Foederati Settlement', () => 'They settle in a province near them and become Allied, for a yearly payment.'],
    ['war', 'Declare War', () => 'Their host will march on you.']
  ];

  function fillEnvoy() {
    const t = envoyTo;
    const level = levelOf(t, game.player);
    $('envoyFrom').textContent = 'Imperial Chancellery · ' + (game.player.id === 'west' ? 'Mediolanum' : 'Constantinople');
    $('envoyPeople').textContent = t.name;
    const facts = [['Ruler', rulerOfTribe(t)?.name || 'None'], ['Nearby', nearTo(t).join(', ') || 'None'],
      ['With you', badge(level)], ['With the ' + (rivalOf().id === 'west' ? 'West' : 'East'), badge(levelOf(t, rivalOf()))]];
    const terms = termsWith(t);
    if (terms) facts.push(['Terms', terms]);
    $('envoyFacts').replaceChildren(...facts.map(([label, value]) => {
      const row = make('div', label === 'Terms' ? 'wide' : '');
      const dd = make('dd', '');
      dd.append(value);
      row.append(make('dt', '', label), dd);
      return row;
    }));
    $('envoyActions').replaceChildren(...ERRANDS.map(([errand, title, effect]) => {
      const problem = envoyProblem(t, errand);
      const el = button(errand === 'war' ? 'danger' : '', '', () => sendEnvoy(t, errand));
      el.disabled = Boolean(problem);
      const words = make('span', '');
      words.append(make('b', '', title), make('small', '', problem || effect(level)));
      el.append(words, make('i', '', costText(ENVOYS[errand].cost)));
      return el;
    }));
  }

  function openEnvoy(t) {
    envoyTo = t;
    fillEnvoy();
    $('envoyWindow').showModal();
  }

  $('btnCloseEnvoy').addEventListener('click', () => $('envoyWindow').close());
  $('envoyWindow').addEventListener('click', (e) => { if (e.target === $('envoyWindow')) $('envoyWindow').close(); });
  $('envoyWindow').addEventListener('close', () => { envoyTo = null; });
  onChange(() => {
    if (!envoyTo) return;
    if (game.screen === 'campaign') fillEnvoy();
    else $('envoyWindow').close();
  });

  const { show, clear } = mustAnswer('petitionWindow', () => (nextRequest() ? null : nextPetition()), (petition) => {
    const { people, v, ruler, governor } = petitioners(petition);
    $('petitionTitle').textContent = 'The ' + people.name + ' ask to settle';
    $('petitionText').textContent = 'Governor ' + governor.name + ': ' + ruler.name + ', ' + ruler.title + ', has asked to migrate into ' + v.name + '.';
    $('petitionNote').textContent = 'If you agree, relations become ' + LEVELS[CONCILIATORY + 1].name + ', your empire gains ' +
      RULES.cards.length + ' strong battle cards and their host fights for you, for ' + payFor(people) + ' Wealth a year. Up to ' + RULES.settlers + ' young people of both nations will appear in ' + v.capital.name + '.';
  }, (petition, button) => answerPetition(petition, button.value === 'yes'));

  onChange(show);

  Object.assign(window.PHALANX, { fillDiplomacyPage, showPetition: show, clearPetition: clear, relationBadge: badge });
})();

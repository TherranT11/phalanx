/*
 * The Characters page: a list of everyone in the player's faction, and the box of the one
 * chosen from it, with tabs for their sheet and their history.
 */
(() => {
  const {
    PEOPLE, $, game, make, isOwn, kinship, kinNote, whereIs, journeyOf, freeSlots, canAct, tooYoung, describeOrder, cancelOrder, cancelTravel,
    commands, cardsOf, cardLimit, ACTIONS, isUnknown, mayOrder, regentOf, roleOf, dutiesOf, lineageOf, hopesOf, hasAssets, assetsPanel, payerFor, serviceOf, candidaciesOf, nextElection, dateOf, historyByTurn
  } = window.PHALANX;

  const costOf = (c, least) => (typeof least === 'function' ? least(c.power) : least);
  /** Whether the treasury, or for enlisting his family, has enough. */
  const canPay = (c, kind, cost) => (kind === 'enlist' ? Boolean(payerFor(c)) : game.treasury[c.power.id] >= cost);
  /** Whether anything but travel is open to someone with a slot to spare. */
  const canStillDo = (c) => ACTIONS.some(([, , least, kind, may]) => !isUnknown(kind) && mayOrder(c, kind) && (!may || may(c)) && canPay(c, kind, costOf(c, least)));

  const PLENTY = 15; // boxes shown for a stat with no upper limit

  /** A row of boxes, `value` of them filled. */
  function pips(value, max, colour) {
    const row = make('span', 'pips');
    row.style.setProperty('--pip', colour);
    row.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < max; i++) row.append(make('i', i < value ? 'on' : ''));
    return row;
  }

  function statRow(label, boxes, value) {
    const row = make('div', 'stat');
    row.append(make('span', '', label), boxes, make('b', '', value));
    return row;
  }

  /** A relative's name: they are listed by id if they are characters themselves. */
  function nameOf(relative) {
    const alive = game.characters.find((c) => c.id === relative);
    if (alive) return alive.name;
    const person = PEOPLE.PEOPLE.find((p) => p.id === relative);
    if (game.familyNames[relative]) return game.familyNames[relative] + ' (deceased)';
    return person ? person.name + ' (deceased)' : relative.startsWith('settler-') ? 'One of the settlers (deceased)' : relative;
  }

  function button(text, act) {
    const b = make('button', 'btn', text);
    b.type = 'button';
    b.addEventListener('click', act);
    return b;
  }

  /** The two action slots, and buttons for filling them. */
  function actionQueue(c) {
    const queue = make('section', 'panel');
    queue.append(make('h3', 'display', 'Action Queue'), make('p', 'note', dutiesOf(c)));
    if (serviceOf(c)) queue.append(make('p', 'note', serviceOf(c)));
    if (c.termEnds) queue.append(make('p', 'note', 'He may run for ' + PEOPLE.titleOf('emperor', c.power) + ' again after ' + dateOf(c.termEnds) + '.'));
    for (const { office, wealth } of candidaciesOf(c)) {
      queue.append(make('p', 'note', 'Standing for ' + PEOPLE.titleOf(office, c.power) + ' with ' + wealth + ' Wealth. The election is in ' + dateOf(nextElection(office, c.power)) + '.'));
    }
    if (!isOwn(c)) {
      queue.append(make('p', '', 'Only ' + c.name + ' decides what ' + c.name + ' does. You give orders for yourself, and for your spouse and children.'));
      return queue;
    }
    const slots = make('ol', 'slots');
    const taken = c.orders.map((o) => [describeOrder(o), !o.done && (() => cancelOrder(c, o))]);
    if (journeyOf(c)) taken.unshift([journeyOf(c), () => cancelTravel(c)]);
    for (let i = 0; i < PEOPLE.ACTION_SLOTS; i++) {
      const [text, cancel] = taken[i] || ['None'];
      const slot = make('li', taken[i] ? 'filled' : '');
      slot.append(make('span', '', 'Action ' + (i + 1)), make('b', '', text));
      if (cancel) slot.append(button('Cancel', cancel));
      slots.append(slot);
    }
    queue.append(slots);

    const young = !canAct(c);
    const full = !freeSlots(c);
    const row = make('div', 'actions');
    const move = make('button', 'btn', 'Move');
    move.type = 'button';
    move.dataset.goTo = c.id; // screens.js listens for this
    move.disabled = young || (full && !c.stops.length);
    row.append(move);
    for (const [name, open, least, kind, may] of ACTIONS) {
      const cost = costOf(c, least);
      if (may && !may(c)) continue;
      // A child emperor's are shown, but greyed out
      if (isUnknown(kind)) continue;
      if (!mayOrder(c, kind) && (c.office !== 'emperor' || ['tax', 'develop', 'remit', 'cohorts', 'marry', 'enlist', 'senator', 'run'].includes(kind))) continue;
      const b = button(typeof name === 'function' ? name(c) : name, () => open(c));
      const own = kind === 'enlist';
      const poor = !canPay(c, kind, cost);
      b.disabled = young || (full && kind !== 'senator') || poor;
      if (poor) b.title = 'Needs ' + cost + ' Wealth ' + (own ? 'of his own, or a parent’s' : 'in the treasury');
      row.append(b);
    }
    const regent = c.office === 'emperor' ? regentOf(c.power) : null;
    if (regent) {
      row.append(button('Open ' + regent.name + ', Regent', () => {
        openSheet(regent);
        fillCharactersPage();
      }));
    }
    queue.append(row, make('p', 'note', young
      ? tooYoung(c) + (regent ? ' Until then ' + regent.name + ' acts for ' + c.name + ' as Regent.' : '') : full ? 'Both slots are taken this turn.'
      : 'Move opens the map: right-click where to go. Travel keeps its slot until they arrive.'));
    return queue;
  }

  function characterSheet(c) {
    const sheet = make('article', 'sheet');

    const head = make('header', '');
    const go = make('button', 'btn', 'Go to on Map');
    go.type = 'button';
    go.dataset.goTo = c.id; // screens.js listens for this
    head.append(make('h2', 'display', c.name + kinNote(c)));
    if (roleOf(c)) head.append(make('span', 'title', roleOf(c)));
    if (c.career) head.append(make('span', 'title served', 'Military Service Completed'));
    head.append(go);

    const facts = make('dl', 'facts');
    facts.append(make('dt', '', 'Location'), make('dd', '', whereIs(c)));
    facts.append(make('dt', '', 'Sex'), make('dd', '', c.sex === 'f' ? 'Female' : 'Male'));
    facts.append(make('dt', '', 'Lineage'), make('dd', '', lineageOf(c)));
    if (c.personality) facts.append(make('dt', '', 'Personality'), make('dd', '', c.personality));

    const age = PEOPLE.ageOf(c, game.turn);
    const stats = make('section', 'panel');
    stats.append(make('h3', 'display', 'Stats'));
    stats.append(statRow('Age', pips(age.stage, PEOPLE.AGES.length - 1, '#2a2118'), age.name));
    stats.append(make('p', 'note', age.years + ' years old.' + (age.next
      ? ' ' + age.next + ' in ' + age.turnsToNext + (age.turnsToNext === 1 ? ' turn.' : ' turns.')
      : '')));
    for (const [key, label, colour, max] of PEOPLE.STATS) {
      stats.append(statRow(label, pips(c[key], max || Math.min(PLENTY, Math.max(4, c[key])), colour), c[key] + (max ? ' / ' + max : '')));
    }

    const kin = make('section', 'panel');
    kin.append(make('h3', 'display', 'Relationships'));
    const list = make('dl', 'facts');
    for (const [name, relation] of c.relationships) {
      list.append(make('dt', '', relation), make('dd', '', nameOf(name)));
    }
    kin.append(c.relationships.length ? list : make('p', 'note', 'None'));
    if (hopesOf(c)) kin.append(make('p', 'note', hopesOf(c)));

    const queue = actionQueue(c);
    sheet.append(head, facts, stats, kin);
    if (hasAssets(c.power)) sheet.append(assetsPanel(c));
    if (commands(c)) {
      const cards = make('section', 'panel');
      const { hand } = cardsOf(c);
      cards.append(make('h3', 'display', 'Battle Cards'),
        make('p', '', hand.join(', ') || 'None'),
        make('p', 'note', hand.length + ' of ' + cardLimit(c) + '. Nobody can hold more than twice their Command. In a battle the commander can play ' + c.command + ' of his, and a ' +
          PEOPLE.titleOf('legate', c.power) + ' under him one.'));
      sheet.append(cards);
    }
    sheet.append(queue);
    return sheet;
  }

  // --- History ----------------------------------------------------------------

  /** What someone has done, season by season, the latest first. */
  function historySheet(c) {
    const sheet = make('article', 'sheet history');
    const head = make('header', '');
    head.append(make('h2', 'display', c.name + kinNote(c)));
    if (roleOf(c)) head.append(make('span', 'title', roleOf(c)));
    sheet.append(head);
    const seasons = historyByTurn(c);
    for (const { turn, lines } of seasons) {
      const list = make('ul', '');
      for (const text of lines) list.append(make('li', '', text));
      sheet.append(make('h3', 'display', dateOf(turn)), list);
    }
    if (!seasons.length) sheet.append(make('p', 'note', 'Nothing yet. What ' + c.name + ' does will be listed here.'));
    return sheet;
  }

  const VIEWS = [['sheet', 'Character Sheet', characterSheet], ['history', 'History', historySheet]];
  let view = 'sheet'; // stays as you go from one character to the next

  /** One character's box, under tabs for each view of them. */
  function boxOf(c) {
    const box = make('div', 'box');
    const tabs = make('div', 'boxTabs');
    tabs.setAttribute('role', 'tablist');
    for (const [id, label] of VIEWS) {
      const tab = make('button', '', label);
      tab.type = 'button';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(id === view));
      tab.addEventListener('click', () => {
        view = id;
        fillCharactersPage();
        $('sheets').querySelector('[role="tab"][aria-selected="true"]').focus({ preventScroll: true });
      });
      tabs.append(tab);
    }
    const open = VIEWS.find(([id]) => id === view)[2](c);
    open.setAttribute('role', 'tabpanel');
    box.append(tabs, open);
    return box;
  }

  let openId = null; // whose box is showing

  function roster(people, open) {
    const table = make('table', 'roster');
    const head = make('tr', '');
    for (const label of ['Name', 'Title', 'Lineage', 'Location', 'Age', 'Command', 'Influence', 'Wealth']) {
      const th = make('th', '', label);
      th.scope = 'col';
      head.append(th);
    }
    table.append(head);
    for (const c of people) {
      const row = make('tr', c === open ? 'open' : '');
      const name = make('button', '', c.name + kinNote(c));
      name.type = 'button';
      name.setAttribute('aria-pressed', String(c === open));
      const cell = make('td', '');
      cell.append(name);
      const title = make('td', '');
      title.append(make('small', '', roleOf(c) || 'None'));
      row.append(cell, title);
      for (const value of [c.heritage ? 'Half ' + c.power.kind : lineageOf(c), whereIs(c), PEOPLE.ageOf(c, game.turn).years, c.command, c.influence, c.wealth]) {
        row.append(make('td', '', value));
      }
      row.addEventListener('click', () => {
        openSheet(c);
        fillCharactersPage();
        $('sheets').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      });
      table.append(row);
    }
    return table;
  }

  function openSheet(c) {
    openId = c.id;
  }

  function fillCharactersPage() {
    const family = (c) => (kinship(c) === 'you' ? 2 : kinship(c) ? 1 : 0); // yours come first
    const people = game.characters.filter((c) => c.power === game.player).sort((a, b) => family(b) - family(a) ||
      PEOPLE.rankOf(a) - PEOPLE.rankOf(b) || b.influence - a.influence);
    const open = people.find((c) => c.id === openId) || people[0];
    $('sheets').replaceChildren(...(open ? [roster(people, open), boxOf(open)] : []));
  }

  Object.assign(window.PHALANX, { canStillDo, fillCharactersPage, openSheet });
})();

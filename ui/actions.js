/*
 * The window for actions: Donative, Patronage, Raise Legions, Train Army and Train Cohorts.
 */
(() => {
  const {
    COURT, PEOPLE, $, game, make, dateOf, giveOrder, armyById, vacancies, canHold, roleName, newLegates, provincesOf,
    courierTurns, armiesIn, newArmyId, pending, cardsToDraw, cardsOf, cardLimit
  } = window.PHALANX;

  const { RULES } = COURT;
  const turnsText = (n) => n + (n === 1 ? ' turn' : ' turns');
  const treasuryOf = (c) => game.treasury[c.power.id];

  let confirm = null; // gives the order now set out in the window

  function field(label, control) {
    const row = make('label', 'field');
    row.append(make('span', '', label), control);
    return row;
  }

  function choice(options, value) {
    const select = make('select', '');
    for (const [id, text] of options) {
      const option = make('option', '', text);
      option.value = id;
      select.append(option);
    }
    if (value !== undefined) select.value = value;
    return select;
  }

  /** Open the window. `form` returns its contents; it is told how to enable the button. */
  function openWindow(title, button, form) {
    $('actionTitle').textContent = title;
    $('actionProblem').textContent = '';
    $('btnGiveOrder').textContent = button;
    confirm = null;
    form((give) => {
      confirm = give;
      $('btnGiveOrder').disabled = !give;
    });
    $('actionWindow').showModal();
  }

  function donative(c) {
    openWindow('Donative', 'Pay the troops', (ready) => {
      const most = Math.floor(treasuryOf(c) / RULES.wealthPerMorale);
      const amount = choice(Array.from({ length: most }, (_, i) => {
        const cost = (i + 1) * RULES.wealthPerMorale;
        return [cost, cost + ' Wealth for ' + (i + 1) + ' Morale'];
      }));
      $('actionForm').replaceChildren(
        make('p', '', 'A gift of money to the soldiers. Every ' + RULES.wealthPerMorale +
          ' Wealth raises Morale by 1. The treasury holds ' + treasuryOf(c) + '.'),
        field('Give', amount));
      ready(() => giveOrder(c, { kind: 'donative', cost: Number(amount.value) }));
    });
  }

  function train(c) {
    openWindow('Train Army', 'Train', (ready) => {
      const most = Math.min(Math.floor(treasuryOf(c) / RULES.wealthPerCard), cardsToDraw(c));
      const amount = choice(Array.from({ length: most }, (_, i) => {
        const cost = (i + 1) * RULES.wealthPerCard;
        return [cost, cost + ' Wealth for ' + (i + 1) + (i ? ' cards' : ' card')];
      }));
      $('actionForm').replaceChildren(
        make('p', '', 'Draw 1 Battle Card for every ' + RULES.wealthPerCard +
          ' Wealth. ' + c.name + ' holds ' + cardsOf(c).hand.length + ', and with Command ' + c.command +
          ' can hold no more than ' + cardLimit(c) + '. The treasury holds ' + treasuryOf(c) + '.'),
        field('Spend', amount));
      ready(most > 0 ? () => giveOrder(c, { kind: 'train', cost: Number(amount.value) }) : null);
    });
  }

  function trainCohorts(c) {
    openWindow('Train Cohorts', 'Train', (ready) => {
      const room = cardsToDraw(c) > 0;
      const gain = choice([...(room ? [['card', 'Draw 1 Battle Card']] : []), ['morale', 'Raise Morale by 1']]);
      $('actionForm').replaceChildren(
        make('p', '', 'Costs ' + RULES.cohortsCost + ' Wealth from the treasury, which holds ' + treasuryOf(c) + '. ' + c.name + ' holds ' +
          cardsOf(c).hand.length + ' of ' + cardLimit(c) + ' cards' + (room ? '' : ', and can train for no more') + '. Morale is ' + game.sides[c.power.id].morale + '.'),
        field('Train for', gain));
      ready(() => giveOrder(c, { kind: 'cohorts', cost: RULES.cohortsCost, gain: gain.value }));
    });
  }

  function patronage(c) {
    openWindow('Patronage', 'Send courier', (ready) => {
      const people = game.characters
        .filter((o) => o.power === c.power && o !== c && o.office !== 'emperor' && !pending().some((p) => p.to === o.id || p.legate === o.id))
        .sort((a, b) => PEOPLE.rankOf(a) - PEOPLE.rankOf(b) || b.influence - a.influence);
      const who = choice(people.map((o) => [o.id, PEOPLE.styled(o) + ' (Influence ' + o.influence + ')']));
      const free = vacancies(c.power);
      const roles = make('div', 'roles');
      const note = make('p', 'note', '');

      function showRoles() {
        const target = people.find((o) => o.id === who.value);
        const offers = free.filter((r) => canHold(target, r)).map((r) => {
          const gain = PEOPLE.gainFor(target, r.office);
          return [r, target.office === 'proconsul' ? 'Give command of the ' + armyById(r.place).name : 'Make ' + roleName(r, c.power), gain ? '+' + gain + ' Influence' : ''];
        });
        if (target.office && target.office !== 'proconsul') {
          offers.unshift([{ office: null, place: null }, 'Remove as ' + target.title, '−' + RULES.influenceLost + ' Influence']);
        }
        roles.replaceChildren(...offers.map(([role, text, effect]) => {
          const row = make('label', 'role');
          const radio = make('input', '');
          radio.type = 'radio';
          radio.name = 'role';
          radio.addEventListener('change', () => ready(() => giveOrder(c, {
            kind: 'patronage', cost: 0, to: target.id, was: target.office, ...role
          })));
          row.append(radio, make('span', '', text), make('b', '', effect));
          return row;
        }));
        if (!offers.length) roles.append(make('p', '', 'No free role suits ' + target.name + '. Remove someone from theirs to free one.'));
        const promotion = target.office && offers.length > 1 ? ' Taking a new role gives up the old one.' : '';
        note.textContent = 'The courier should arrive in ' + turnsText(courierTurns(c, target)) + '.' + promotion;
        ready(null);
      }
      who.addEventListener('change', showRoles);
      $('actionForm').replaceChildren(field('Character', who), roles, note);
      showRoles();
    });
  }

  function raiseLegions(c) {
    openWindow('Raise Legions', 'Raise for ' + RULES.legionCost + ' Wealth', (ready) => {
      const region = choice(provincesOf(c.power).map((v) => [v.name, v.name]));
      const rest = make('div', '');

      function showArmies() {
        const v = provincesOf(c.power).find((o) => o.name === region.value);
        const armies = armiesIn(v);
        const order = { kind: 'raise', cost: RULES.legionCost, province: v.name, army: null, name: null, legate: null };
        if (armies.length) {
          const army = choice(armies.map((a) => [a.id, a.name + (a.raising ? ' (being raised)' : '')]));
          rest.replaceChildren(field('Add to', army));
          ready(() => giveOrder(c, { ...order, army: army.value }));
          return;
        }
        const name = make('input', '');
        name.type = 'text';
        name.maxLength = 28;
        name.placeholder = 'Army of ' + v.name;
        const men = newLegates(c.power);
        const legate = choice(men.length
          ? men.map((o) => [o.id, o.name + ' (Command ' + o.command + ')'])
          : [['', 'Nobody is free']]);
        rest.replaceChildren(
          make('p', '', 'No army of yours is in ' + v.name + ', so this legion starts a new one.'),
          field('Name the army', name), field(PEOPLE.titleOf('legate', c.power), legate));
        if (!men.length) rest.append(make('p', 'note', PEOPLE.IS_REPUBLIC ? 'A ' + PEOPLE.titleOf('legate', c.power) + ' will be named as soon as a man is free.'
          : 'You can appoint a ' + PEOPLE.titleOf('legate', c.power) + ' later, through Patronage.'));
        ready(() => {
          const chosen = name.value.trim() || name.placeholder;
          const taken = [...game.armies, ...pending()].some((a) => a.name?.toLowerCase() === chosen.toLowerCase());
          if (taken) return 'There is already an army with that name.';
          return giveOrder(c, { ...order, army: newArmyId(c.power), name: chosen, legate: legate.value || null });
        });
      }
      region.addEventListener('change', showArmies);
      $('actionForm').replaceChildren(
        make('p', '', 'One legion of 1,000 men, ready in ' + dateOf(game.turn + RULES.musterTurns) +
          '. The treasury holds ' + treasuryOf(c) + ' Wealth.'),
        field('Region', region), rest);
      showArmies();
    });
  }

  $('actionWindow').addEventListener('submit', (e) => {
    e.preventDefault();
    const problem = confirm ? confirm() : 'Choose one first.';
    if (problem) $('actionProblem').textContent = problem;
    else $('actionWindow').close();
  });
  $('actionForm').addEventListener('input', () => { $('actionProblem').textContent = ''; });
  $('btnCancelAction').addEventListener('click', () => $('actionWindow').close());

  /** Each action: its name, how to open it, the least it costs, and its kind of order. */
  const ACTIONS = [
    ['Donative', donative, RULES.wealthPerMorale, 'donative'],
    ['Patronage', patronage, 0, 'patronage'],
    ['Raise Legions', raiseLegions, RULES.legionCost, 'raise'],
    ['Train Army', train, RULES.wealthPerCard, 'train'],
    ['Train Cohorts', trainCohorts, RULES.cohortsCost, 'cohorts']
  ];

  Object.assign(window.PHALANX, { ACTIONS, openWindow, field, choice });
})();

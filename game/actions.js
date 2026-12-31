/*
 * Actions: what fills a character's action slots besides travel. This file takes the
 * orders and has them carried out; what most of them do is elsewhere.
 *
 * An order is plain data in `c.orders`, paid for when given and refunded if
 * cancelled. It is carried out as the turn advances:
 *   { kind: 'donative', cost }                       an emperor's alone, or his regent's
 *   { kind: 'cohorts', cost, gain }                  a commander's: gain is 'card' or 'morale'
 *   { kind: 'patronage', cost, to, office, place }   office null takes the title away. Not in the Republic
 *   { kind: 'raise', cost, province, army, name, legate }   name only for a new army
 *   { kind: 'bribe', cost, tribe }                   see game/envoys.js
 *   { kind: 'envoy', cost, morale, tribe, errand }   the same
 *   tax, develop and remit                           see game/governing.js
 *   { kind: 'marry', cost, to }                      see game/marriage.js
 *   { kind: 'run', cost, office }                     see game/elections.js
 *   { kind: 'done', cost: 0, done: true, what }       has enlisted; see game/service.js
 *   { kind: 'senate', cost: 0, done: true, what }     a speech or bribe already made; see game/senate.js
 *
 * An emperor, or his regent, or a consul gives most of these. Whoever commands an army
 * trains cohorts; governors and the Praefectus Aerarii have their own.
 * Who may do what is `does` in OFFICES, in rules/characters.js.
 * `place` is a province's name for a governor, or an army's id for a legate.
 */
(() => {
  const {
    COURT, PEOPLE, game, changed, isOwn, person, provinceNamed, freeSlots, canAct, commands, tooYoung, rulersOf, roomForWork,
    roomFor, drawFor, carryOutTax, carryOutWork, carryOutRemit, tribeNamed, bribable, carryOutBribe,
    envoyProblem, carryOutEnvoy, mayEnlist, mayAdopt, mayRun, mayRunForConsul, runProblem, carryOutRun, maySeek, proposalProblem, carryOutProposal, roleName, makeLegate, remember
  } = window.PHALANX;

  const { RULES } = COURT;

  // --- Giving orders ----------------------------------------------------------

  const OWN_WORK = ['tax', 'develop', 'remit']; // not even an emperor does these for others

  // Nor do consuls have these, as they are no emperors
  const EMPERORS_ONLY = ['patronage', 'donative'];
  /** Whether an era has no such order. Nobody trains a whole army any more, but older saves may ask it. */
  const isUnknown = (kind) => kind === 'train' || (PEOPLE.IS_REPUBLIC && EMPERORS_ONLY.includes(kind));

  /** Whether someone trains cohorts: whoever leads armies, or an emperor while he is with one. */
  const drills = (c) => canAct(c) && (PEOPLE.leads(c) || (commands(c) && Boolean(c.army)));

  /** Whether a character's position, and age, let them give a kind of order. */
  const mayOrder = (c, kind) => (isUnknown(kind) ? false : kind === 'cohorts' ? drills(c) : kind === 'marry' ? maySeek(c) : kind === 'enlist' ? mayEnlist(c) : kind === 'senator' ? mayAdopt(c)
    : kind === 'run' ? mayRun(c) || mayRunForConsul(c) : canAct(c) &&
    (Boolean(PEOPLE.officeNamed(c.office)?.does?.includes(kind)) || (!OWN_WORK.includes(kind) && rulersOf(c.power).includes(c))));

  const isTaxed = (name) => game.characters.some((c) => c.orders.some((o) => o.kind === 'tax' && o.province === name));

  /** Queue an order for a character. Returns why it was refused, or null. */
  function placeOrder(c, order) {
    if (game.battle) return 'Not during a battle.';
    if (!canAct(c)) return tooYoung(c);
    if (!mayOrder(c, order.kind)) return c.name + ' has no authority to do that.';
    if (order.kind === 'cohorts' && order.gain === 'card' && cardsToDraw(c) < 1) return c.name + ' cannot hold another card.';
    if (order.kind === 'tax' && isTaxed(order.province)) return order.province + ' is already being taxed this turn.';
    if (order.kind === 'develop' && roomForWork(provinceNamed(order.province), order.work) <= 0) return 'There is no room for more.';
    if (order.kind === 'envoy') {
      const why = envoyProblem(tribeNamed(order.tribe), order.errand);
      if (why) return why;
    }
    if (order.kind === 'marry') {
      const why = proposalProblem(c, order);
      if (why) return why;
    }
    if (order.kind === 'run') {
      const why = runProblem(c, order);
      if (why) return why;
    }
    if (order.kind === 'bribe' && !bribable(c.power).some((t) => t.id === order.tribe)) return 'They cannot be bribed now.';
    if (!freeSlots(c)) return 'Both action slots are taken this turn.';
    if (!pay(c, order)) return 'The treasury does not have enough Wealth.';
    c.orders.push(order);
    return null;
  }

  /** The same, for the player, who speaks only for themselves and their family. */
  function giveOrder(c, order) {
    if (!isOwn(c)) return c.name + ' does not take your orders.';
    const problem = placeOrder(c, order);
    if (!problem) changed();
    return problem;
  }

  /** Whatever holds the Wealth an order is paid from, and under what name. */
  const purseOf = (c, order) => (['marry', 'run'].includes(order.kind) ? [c, 'wealth'] : order.kind === 'develop'
    ? [provinceNamed(order.province), 'treasury'] : [game.treasury, c.power.id]);

  /** Take what an order costs. False if there is not enough. */
  function pay(c, order) {
    const [purse, key] = purseOf(c, order);
    if (purse[key] < order.cost) return false;
    purse[key] -= order.cost;
    game.sides[c.power.id].morale -= order.morale || 0;
    return true;
  }

  function cancelOrder(c, order) {
    if (game.battle || order.done) return;
    c.orders = c.orders.filter((o) => o !== order);
    const [purse, key] = purseOf(c, order);
    purse[key] += order.cost;
    game.sides[c.power.id].morale += order.morale || 0;
    changed();
  }

  /** Battle cards a character could still draw, beyond any they are already training for. */
  function cardsToDraw(c) {
    const training = c.orders.filter((o) => o.kind === 'cohorts' && o.gain === 'card').length;
    return Math.max(0, roomFor(c) - training);
  }

  // --- Carrying orders out ------------------------------------------------------

  function carryOutDonative(c, { cost }) {
    const gain = cost / RULES.wealthPerMorale;
    game.sides[c.power.id].morale += gain;
    remember(c, 'Paid a Donative of ' + cost + ' Wealth, for ' + gain + ' Morale.');
    return 'A donative of ' + cost + ' Wealth raises Morale by ' + gain + '.';
  }

  function carryOutCohorts(c, { gain }) {
    remember(c, 'Trained cohorts, for 1 ' + (gain === 'morale' ? 'Morale.' : 'Battle Card.'));
    if (gain === 'morale') {
      game.sides[c.power.id].morale += 1;
      return c.name + ' trains the cohorts, and Morale rises by 1.';
    }
    const card = drawFor(c);
    return c.name + ' trains the cohorts and draws ' + (card ? 'a card: ' + card : 'no card, as his hand is full') + '.';
  }

  function sendTitle(c, order) {
    if (person(order.to)) remember(c, 'Sent word to ' + describeOrder(order).replace('Patronage: ', '') + '.');
    game.couriers.push({ power: c.power.id, x: c.x, y: c.y, trail: null, name: person(order.to)?.name, order });
  }

  function beginMuster(c, order) {
    remember(c, 'Raised a legion in ' + order.province + '.');
    const legate = order.legate && person(order.legate);
    if (legate) makeLegate(legate, provinceNamed(order.province));
    game.musters.push({ ...order, due: game.turn + RULES.musterTurns });
  }

  // Each is told who gave the order, and may return a line of news. Taxes come in
  // before anything is asked of them.
  const CARRY_OUT = {
    tax: carryOutTax,
    donative: carryOutDonative,
    cohorts: carryOutCohorts,
    patronage: sendTitle,
    raise: beginMuster,
    develop: carryOutWork,
    bribe: carryOutBribe,
    envoy: carryOutEnvoy,
    remit: carryOutRemit,
    marry: carryOutProposal,
    run: carryOutRun,
    done: () => null, // already
    senate: () => null // done already
  };
  const ORDER = { tax: -1, remit: 1 };
  const ROUTINE = ['tax', 'develop', 'cohorts']; // not worth reporting when others do it

  /** Carry out every queued order as a turn begins. Returns lines of news. */
  function carryOutOrders() {
    game.couriers = game.couriers.filter((k) => !k.arrived);
    const queue = game.characters.flatMap((c) => c.orders.map((order) => ({ c, order })))
      .sort((a, b) => (ORDER[a.order.kind] || 0) - (ORDER[b.order.kind] || 0));
    for (const c of game.characters) c.orders = [];
    const news = [];
    for (const { c, order } of queue) {
      const line = CARRY_OUT[order.kind](c, order);
      if (line && c.power === game.player && (isOwn(c) || !ROUTINE.includes(order.kind))) news.push(line);
    }
    return news;
  }

  const ERRANDS = { gift: 'Gift to', truce: 'Truce with', foederati: 'Offer to settle', war: 'Declare war on' };

  /** An order in a few words, for its action slot. */
  function describeOrder(o) {
    if (o.kind === 'donative') return 'Donative of ' + o.cost + ' Wealth';
    if (o.kind === 'cohorts') return 'Train Cohorts for 1 ' + (o.gain === 'morale' ? 'Morale' : 'Battle Card');
    if (o.kind === 'tax') return 'Tax ' + o.province + ' for ' + o.amount + ' Wealth';
    if (o.kind === 'develop') return 'Build ' + RULES.works[o.work].name + ' in ' + o.province;
    if (o.kind === 'bribe') return 'Bribe the ' + tribeNamed(o.tribe).name + ' with ' + o.cost + ' Wealth';
    if (o.kind === 'envoy') return 'Envoy: ' + ERRANDS[o.errand] + ' the ' + tribeNamed(o.tribe).name;
    if (o.kind === 'remit') return 'Remit: ask ' + o.provinces.join(', ');
    if (o.kind === 'raise') return 'Raise a legion in ' + o.province;
    if (o.kind === 'marry') return 'Ask to marry ' + (person(o.to)?.name || 'someone who has died') + (o.cost ? ', with a dowry of ' + o.cost + ' Wealth' : '');
    if (o.kind === 'run') return 'Stand for ' + PEOPLE.titleOf(o.office, game.player) + (o.cost ? ', with ' + o.cost + ' Wealth' : '');
    if (o.kind === 'senate' || o.kind === 'done') return o.what;
    const c = person(o.to);
    return o.office
      ? 'Patronage: make ' + c.name + ' ' + roleName(o, c.power)
      : 'Patronage: remove ' + c.name + ' as ' + c.title;
  }

  Object.assign(window.PHALANX, {
    isUnknown, mayOrder, cardsToDraw, placeOrder, giveOrder, cancelOrder, isTaxed, describeOrder, carryOutOrders
  });
})();

/*
 * Orders, in the actions tab: those a ruler gives, and those a general has been given.
 */
(() => {
  const {
    dateOf, picked, yourArmy, yourArmies, armyById, orderOf, couriers, wordsOf, ORDER_KINDS, ordersLeft, choicesFor, giveOrder, ridesFor, here, BATTLES, master,
    keepPlace, para, chooser, action, row, addExtra, fillActions, fillEvents, make, select, enemiesOf, many, costOfKeeping
  } = window.GAME;

  let chosen = { army: null, kind: 'destroy' }; // kept while you look around

  function orders() {
    const armies = yourArmies().sort((a, b) => a.name.localeCompare(b.name));
    if (!armies.length) return [];
    if (armies.includes(picked.army)) chosen.army = picked.army;
    if (!armies.includes(chosen.army)) [chosen.army] = armies;
    const { army } = chosen;
    const { perSeason, courier, obeyed } = BATTLES.orders;
    const who = chooser('Army', [['Your armies', armies.map((a) => [a.id, a.name])]]);
    who.value = army.id;
    who.addEventListener('change', () => select({ army: armyById(who.value) })); // which fills this tab again
    const kind = chooser('Order', [['Order', Object.entries(ORDER_KINDS).map(([id, k]) => [id, k.name])]]);
    kind.value = chosen.kind;
    kind.addEventListener('change', () => {
      chosen.kind = kind.value;
      fillActions();
    });
    const options = choicesFor(army, chosen.kind);
    const target = chooser('Target', [['Nearest first', options]]);
    const seasons = ridesFor(here(), army);
    const give = make('button', 'btn', 'Send Order');
    give.type = 'button';
    give.disabled = ordersLeft() < 1;
    give.addEventListener('click', () => {
      if (!giveOrder(army, chosen.kind, target.value)) return;
      keepPlace();
      fillEvents();
      fillActions();
      select(picked);
    });
    const now = orderOf(army);
    const out = couriers().filter((o) => o.yours);
    return [action('Orders', ordersLeft() + ' of ' + perSeason + ' left this season. They cost no actions. A courier rides about ' + courier + ' km a season, and may be caught in a revolt or on enemy land. An order carried out is worth +' + obeyed + ' Legacy to you.',
      who, para(now ? 'Now: ' + wordsOf(now) + '.' : 'Now: no orders. Its general decides.'), kind,
      ['free', 'disband'].includes(chosen.kind) ? null : options.length ? target : para(({ suppress: 'There is no revolt.', calm: 'Every province is calm.', join: 'It is your only army.' })[chosen.kind] || (enemiesOf(army.nation).length ? 'No enemy land borders yours.' : 'You are at war with nobody.'), 'why'),
      chosen.kind === 'disband' && para('Its ' + many(army.men) + ' men go back to your Manpower, its general is free for another army, and you save ' + costOfKeeping(army) + ' Wealth a season. Once the order arrives, this cannot be undone.'),
      options.length ? row(make('span', '', 'Arrives in ' + seasons + (seasons === 1 ? ' season' : ' seasons')), give) : null,
      ...out.map((o) => para('On the road to the ' + armyById(o.army).name + ': ' + wordsOf(o) + '.')))];
  }

  function toYou() {
    const army = yourArmy();
    const o = army && orderOf(army);
    if (!o || o.yours || !master()) return [];
    return [action('Your Orders', wordsOf(o) + ', by ' + dateOf(o.due).replace(',', '') + '.', para('From ' + o.from + '. Carry them out for +1 Influence and +' + BATTLES.orders.reward + ' Legacy. If time runs out you answer for it, and may lose your command.'))];
  }

  addExtra(() => [...toYou(), ...orders()]);
})();

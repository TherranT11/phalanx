/*
 * The orders of an army, which the Head of the Army gives: on its card on the map, and at their desk.
 */
(() => {
  const { campaign, trainsOf, freeTrains, setTrain, march } = window.GAME;

  const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  let open = ''; // the kind of order whose targets are shown

  /** The orders for an army. `refresh` shows it anew, and is given a sentence if an order could not be carried out. */
  function orderBox(army, refresh) {
    const box = make('div', 'order-box');
    const button = (text, act, label = text) => {
      const b = make('button', 'give', text);
      b.type = 'button';
      b.setAttribute('aria-label', label + ': ' + army.name);
      b.addEventListener('click', act);
      return b;
    };
    const give = (order) => {
      const obstacle = campaign.orderArmy(army, order);
      if (!obstacle) open = '';
      refresh(obstacle);
    };

    const now = make('p', 'now', 'Order: ');
    now.append(make('b', '', campaign.orderText(army) || 'None'));
    if (army.order) now.append(button('Cancel', () => give(null), 'Cancel Order'));

    const orders = campaign.ordersFor(army);
    const kinds = make('div', 'kinds');
    kinds.append(...orders.map(({ kind, name, targets, obstacle }) => {
      const b = button(name, () => {
        if (kind === 'capital') return give({ kind, target: targets[0].id });
        open = open === kind ? '' : kind;
        return refresh();
      });
      b.disabled = Boolean(obstacle);
      b.title = obstacle;
      b.setAttribute('aria-pressed', army.order?.kind === kind || open === kind);
      return b;
    }));
    box.append(now, kinds);

    const shown = orders.find((o) => o.kind === open && o.targets.length);
    if (shown) {
      const row = make('div', 'target');
      const select = make('select', '');
      select.setAttribute('aria-label', shown.name + ': Target');
      for (const { id, text } of shown.targets) select.append(new Option(text, id, false, army.order?.target === id));
      row.append(select, button('Give Order', () => give({ kind: open, target: select.value })));
      box.append(row);
    }

    // A train for this season
    const free = freeTrains(army.nation);
    const rail = button('Strategic Redeployment', () => {
      const goal = army.route[army.route.length - 1];
      setTrain(army, !army.byTrain);
      if (army.order) campaign.orderArmy(army, army.order);
      else if (goal) march(army, goal);
      refresh();
    });
    rail.classList.add('rail');
    rail.setAttribute('aria-pressed', army.byTrain);
    const isOff = army.byTrain && army.gone >= 0.5;
    rail.disabled = isOff || (!army.byTrain && !free);
    rail.title = isOff ? 'It is on its way' : rail.disabled ? (trainsOf(army.nation) ? 'Every train is taken' : 'It takes a point of Logistics & Supply') : '';
    box.append(rail, make('p', 'faint', 'Takes a train for this season: 3 times as far, in our own land. Trains free: ' + free + ' of ' + trainsOf(army.nation)
      + '. If one is left unused, every army at home draws 1 more Battle Card.'));
    return box;
  }

  Object.assign(window.GAME, { orderBox });
})();

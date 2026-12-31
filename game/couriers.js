/*
 * Couriers on the road, with news of a title or orders to march. What those orders do
 * once delivered is in game/titles.js and game/dispatches.js.
 */
(() => {
  const {
    COURT, game, ground, voyage, isBeside, person, armyById, deliver, sendersFor, isOwn, remember
  } = window.PHALANX;

  const { RULES } = COURT;

  const courierRoute = (from, c) => ground.plan(from, voyage(from, c), RULES.courierSpeed, true);
  /** Turns for a courier to reach someone, where they stand now. */
  const courierTurns = (from, c) => (isBeside(from, c) ? 1 : courierRoute(from, c).length);

  /** Who a courier seeks: a character, or an army with orders to march. */
  const soughtBy = ({ order }) => (order.kind === 'march' ? armyById(order.army) : person(order.to));

  /**
   * One season's ride. Call once armies and characters have moved. Returns lines of
   * news. Orders to march are taken up later, by takeOrders in game/dispatches.js.
   */
  function moveCouriers() {
    const news = [];
    const still = [];
    for (const k of game.couriers) {
      const c = soughtBy(k);
      if (!k.sent && k.order.kind === 'march' && k.power === game.player.id) {
        const senders = sendersFor(game.player);
        remember(senders.find(isOwn) || senders[0], 'Sent ' + k.name + ' orders to ' + (k.order.goal ? 'march.' : 'halt.'));
      }
      k.sent = true;
      if (!c) {
        if (k.power === game.player.id) news.push('A courier turned back: ' + k.name + (k.order.kind === 'march' ? ' is no more.' : ' is dead.'));
        continue;
      }
      const [season] = isBeside(k, c) ? [] : courierRoute(k, c);
      k.trail = season ? season.covered : null;
      if (season) Object.assign(k, season.at);
      if (isBeside(k, c)) {
        const line = k.order.kind === 'march' ? null : deliver(k);
        if (line && k.power === game.player.id) news.push(line);
        k.arrived = true; // it stays only while its last ride is drawn
      }
      still.push(k);
    }
    game.couriers = still;
    return news;
  }

  Object.assign(window.PHALANX, {
    courierTurns, soughtBy, moveCouriers
  });
})();

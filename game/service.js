/*
 * Enlisting. A grown man with no title and no army can join up: he is assigned to one of
 * his side's armies by lot, and can travel nowhere else until he has reported to it.
 *   c.enlisted   the id of that army
 *   c.served     true once he has reached it; leaving it after that ends his service
 */
(() => {
  const { game, changed, isOwn, canAct, armyById, freeSlots, isBeside, join, setJourney } = window.PHALANX;

  const armiesOf = (power) => game.armies.filter((a) => a.power === power && !a.rising);

  const mayEnlist = (c) => canAct(c) && c.sex === 'm' && Boolean(c.power.playable) && !c.office && !c.army && !c.enlisted;

  /** Assign him at once. Returns why not, or null. */
  function enlist(c) {
    if (game.battle) return 'Not during a battle.';
    if (!isOwn(c)) return c.name + ' does not take your orders.';
    if (!mayEnlist(c)) return c.name + ' cannot enlist now.';
    if (!freeSlots(c)) return 'Both action slots are taken this turn.';
    const armies = armiesOf(c.power);
    if (!armies.length) return 'There is no army to join.';
    const army = armies[Math.floor(Math.random() * armies.length)];
    Object.assign(c, { enlisted: army.id, served: false });
    setJourney(c, []); // wherever he was going, he is a soldier now
    c.orders.push({ kind: 'done', cost: 0, done: true, what: 'Enlisted in the ' + army.name });
    if (isBeside(c, army)) join(c, army);
    changed({ notice: [c.name + ' is assigned to the ' + army.name + (c.army ? ', and joins it.' : '. Travel there on the map to report for duty.')] });
    return null;
  }

  /** Where he serves, in words, or null. */
  function serviceOf(c) {
    const army = c.enlisted && armyById(c.enlisted);
    if (!army || (c.served && c.army !== army)) return null;
    return c.served ? 'Serving in the ' + army.name + '. Leaving it ends his service.'
      : 'Enlisted in the ' + army.name + '. He must travel there before he can go anywhere else.';
  }

  /** As a turn ends: discharge those whose army is gone, who left it, or who have a title. */
  function reviewService() {
    const news = [];
    for (const c of game.characters.filter((o) => o.enlisted)) {
      const army = armyById(c.enlisted);
      if (army && !c.office && !(c.served && c.army !== army)) continue;
      if (!army && !c.office && isOwn(c)) news.push('The army ' + c.name + ' enlisted in is gone, and he is released.');
      Object.assign(c, { enlisted: undefined, served: undefined });
    }
    return news;
  }

  Object.assign(window.PHALANX, { mayEnlist, enlist, serviceOf, reviewService });
})();

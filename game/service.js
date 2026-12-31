/*
 * Military service. A man of 18 with no title can enlist, for 1 Wealth of his own, or of a
 * parent's if he has none: he is
 * assigned to one of his side's armies by lot, and can travel nowhere else until he has
 * reported to it. He then goes wherever it goes, for twelve years. To leave sooner is to
 * desert, which costs him all his Influence and his parents 1 each.
 *   c.enlisted   the id of that army
 *   c.rank       what he is in it
 *   c.served     true once he has reached it
 *   c.service    turns served so far, kept if his army is lost
 *   c.deserted   true for good once he has deserted: he can never enlist again
 *   c.career     'served' once he has done all twelve years; then, in the Republic, 'senator'
 * In the Republic the computer's young men enlist too, and all go on to the Senate. Men of
 * 18 to 31 have begun their service as the campaign opens, and anyone who reaches 32
 * with no career becomes a senator.
 */
(() => {
  const {
    COURT, PEOPLE, CAMPAIGN, game, changed, isOwn, canAct, armyById, freeSlots, isBeside, join, setJourney, travelTo, kinOf, lineageOf, remember
  } = window.PHALANX;
  const RULES = COURT.RULES.service;
  const d = (sides) => 1 + Math.floor(Math.random() * sides);

  // --- Enlisting -------------------------------------------------------------------

  const PLAIN = { action: 'Enlist', ranks: { other: ['Soldier'] } };
  const serviceIn = (power) => CAMPAIGN.service?.[power.id] || PLAIN;
  const enlistName = (c) => serviceIn(c.power).action;

  /** What he may be in an army, by lineage: a list to choose from. */
  function ranksFor(c) {
    const { ranks } = serviceIn(c.power);
    return ranks[lineageOf(c)] || ranks.other;
  }

  const mayEnlist = (c) => canAct(c) && c.sex === 'm' && Boolean(c.power.playable) && !c.office && !c.army && !c.enlisted && !c.career && !c.deserted;

  /** Whoever can pay for him to enlist: himself, or else a parent. */
  const payerFor = (c) => [c, ...kinOf(c, 'Parent')].find((o) => o.wealth >= RULES.cost) || null;
  const anyRank = (c) => ranksFor(c)[Math.floor(Math.random() * ranksFor(c).length)];
  const isYoung = (c) => canAct(c) && PEOPLE.ageOf(c, game.turn).years < PEOPLE.VETERAN;

  /** Give him an army, by lot. Returns it, or null if there is none. */
  function assign(c) {
    const armies = game.armies.filter((a) => a.power === c.power && !a.rising);
    if (!armies.length) return null;
    const army = armies[Math.floor(Math.random() * armies.length)];
    Object.assign(c, { enlisted: army.id, served: false });
    setJourney(c, []); // wherever he was going, he is a soldier now
    if (isBeside(c, army)) join(c, army);
    return army;
  }

  const reportTo = (c, army) => (c.army ? ', and joins it.' : '. Travel to the ' + army.name + ' on the map to report for duty.');

  /** Enlist at once. Returns why not, or null. */
  function enlist(c, rank) {
    if (game.battle) return 'Not during a battle.';
    if (!isOwn(c)) return c.name + ' does not take your orders.';
    if (!mayEnlist(c)) return c.name + ' cannot enlist now.';
    const payer = payerFor(c);
    if (!payer) return c.name + ' cannot pay the ' + RULES.cost + ' Wealth it takes.';
    if (!freeSlots(c)) return 'Both action slots are taken this turn.';
    const army = assign(c);
    if (!army) return 'There is no army to join.';
    c.rank = rank;
    payer.wealth -= RULES.cost;
    c.orders.push({ kind: 'done', cost: 0, done: true, what: 'Enlisted in the ' + army.name });
    remember(c, 'Enlisted in the ' + army.name + ' as ' + rank + '.');
    changed({ notice: [c.name + ' is now ' + rank + ' in the ' + army.name + reportTo(c, army)] });
    return null;
  }

  const isServing = (c) => Boolean(c.enlisted && c.served && c.army?.id === c.enlisted);

  /** Where he serves, in words, or null. */
  function serviceOf(c) {
    if (c.deserted) return 'Deserted from the army, and can never enlist again.';
    const army = c.enlisted && armyById(c.enlisted);
    if (!army) return null;
    if (!isServing(c)) return 'Assigned to the ' + army.name + '. He must travel there before he can go anywhere else.';
    return 'Serving in the ' + army.name + ', and goes where it goes. ' + Math.floor((c.service || 0) / 4) + ' of ' + RULES.turns / 4 +
      ' years done. To leave before then is to desert.';
  }

  // --- Desertion ---------------------------------------------------------------------

  /** The player's answer to `game.desertion`: { who, then }, set in game/journeys.js. */
  function answerDesertion(yes) {
    const { who, then } = game.desertion;
    game.desertion = null;
    if (!yes) {
      changed();
      return;
    }
    remember(who, 'Deserted from the army.');
    Object.assign(who, { deserted: true, influence: 0, enlisted: undefined, served: undefined, rank: undefined, service: undefined });
    const parents = kinOf(who, 'Parent');
    for (const p of parents) p.influence = Math.max(0, p.influence - RULES.shame);
    then();
    changed({ notice: [who.name + ' has deserted, loses all Influence, and can never enlist again.' +
      (parents.length ? ' ' + parents.map((p) => p.name).join(' and ') + (parents.length > 1 ? ' each lose ' : ' loses ') + RULES.shame + '.' : '')] });
  }

  // --- Battles ------------------------------------------------------------------------------

  /**
   * What a battle does to those serving in the two armies. Returns { fallen, spared,
   * promoted }: `spared` are those who outlive a beaten army.
   */
  function rollForSoldiers(victors, losers) {
    const winners = victors.filter(isServing);
    const promoted = winners.filter(() => d(10) >= RULES.promotedOn);
    for (const c of promoted) c.command = Math.min(10, c.command + 1);
    const fallen = winners.filter(() => d(12) + d(12) <= RULES.fallsOn);
    const spared = losers.filter((c) => isServing(c) && d(10) < RULES.killedOn);
    return { fallen, spared, promoted: promoted.filter((c) => !fallen.includes(c)) };
  }

  function takeSeat(c) {
    c.career = 'senator';
    remember(c, 'Took a seat in the Senate.');
  }

  // --- As a turn ends --------------------------------------------------------------------------

  function complete(c) {
    Object.assign(c, { enlisted: undefined, served: undefined, rank: undefined, service: undefined, career: 'served' });
    remember(c, 'Completed ' + RULES.turns / 4 + ' years of military service.');
    return c.name + ' has completed ' + RULES.turns / 4 + ' years of military service, and is free to leave the army' +
      (mayAdopt(c) ? '. He may now become a Senator.' : '.');
  }

  function reviewService() {
    const news = [];
    for (const c of game.characters.filter((o) => o.enlisted)) {
      const army = armyById(c.enlisted);
      let line = null;
      if (c.office || (army && c.served && c.army !== army)) Object.assign(c, { enlisted: undefined, served: undefined, rank: undefined });
      else if (!army) {
        const next = assign(c);
        if (next) line = c.name + ' has lost his army, and is assigned to the ' + next.name + reportTo(c, next);
        else Object.assign(c, { enlisted: undefined, served: undefined, rank: undefined });
      } else if (c.served) {
        c.service = (c.service || 0) + 1;
        if (c.service >= RULES.turns) line = complete(c);
      }
      if (line && isOwn(c)) news.push(line);
    }
    if (!PEOPLE.IS_REPUBLIC) return news;
    game.characters.filter((c) => !isOwn(c)).forEach(guide);
    for (const c of game.characters.filter((o) => o.sex === 'm' && o.power.playable && !o.career && !o.enlisted && canAct(o) && !isYoung(o))) {
      takeSeat(c);
      if (isOwn(c)) news.push(c.name + ' is ' + PEOPLE.VETERAN + ', and takes a seat in the Senate.');
    }
    return news;
  }

  /** The computer's men of the Republic: to an army at 18, and then to the Senate. */
  function guide(c) {
    if (mayAdopt(c)) takeSeat(c);
    if (mayEnlist(c) && isYoung(c) && assign(c)) {
      const payer = payerFor(c); // nobody is turned away for want of it
      if (payer) payer.wealth -= RULES.cost;
      c.rank = anyRank(c);
      remember(c, 'Enlisted in the ' + armyById(c.enlisted).name + ' as ' + c.rank + '.');
    }
    if (c.enlisted && !c.served && !c.stops.length && armyById(c.enlisted)) travelTo(c, { army: armyById(c.enlisted) });
  }

  /** As a campaign opens: the young men of the Republic are some way through their service. */
  function enlistYouths() {
    if (!PEOPLE.IS_REPUBLIC) return;
    for (const c of game.characters.filter((o) => mayEnlist(o) && isYoung(o))) {
      const army = assign(c);
      if (!army) continue;
      join(c, army);
      const done = (PEOPLE.ageOf(c, game.turn).years - PEOPLE.ADULT) * 4;
      Object.assign(c, { rank: anyRank(c), service: Math.min(RULES.turns - 4, done) });
    }
  }

  // --- The Senate -------------------------------------------------------------------------------

  const mayAdopt = (c) => PEOPLE.IS_REPUBLIC && c.career === 'served' && Boolean(c.power.playable);

  function becomeSenator(c) {
    if (!isOwn(c) || !mayAdopt(c)) return;
    takeSeat(c);
    changed({ notice: [c.name + ' takes a seat in the Senate.'] });
  }

  Object.assign(window.PHALANX, {
    enlistYouths, enlistName, ranksFor, payerFor, mayEnlist, enlist, serviceOf, answerDesertion, rollForSoldiers, reviewService, mayAdopt, becomeSenator
  });
})();

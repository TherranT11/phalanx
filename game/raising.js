/*
 * What rulers do with troops that belong to no army: send them to one, or found a new one.
 * The computer's rulers keep their armies up to strength. Numbers are in data/battles.js,
 * under `found`, and data/treasury.js, under `reserves`.
 */
(() => {
  const {
    CONTENT, game, nations, provincesOf, keyOf, revoltIn, standing, armyById, armies, muster, unassigned, appoint, aGeneral, careerOf, enemiesOf, isYours, seatOf, nameOf, appointGenerals, mostArmies,
    treasuryOf, fillTreasury, reserveOf, addReserve, detachments, sway, note, onSeason, addCommon, BATTLES, many
  } = window.GAME;
  const { found: RULES } = BATTLES;

  /** Troops leave the reserves, in the capital, for an army. Returns words for it. */
  function detach(army, men) {
    const seat = seatOf(army.nation);
    addReserve(army.nation, -men);
    game.life.columns.push({ army: army.id, men, x: seat.x, y: seat.y });
    return many(men) + ' men leave ' + seat.name + ' for the ' + army.name + '.';
  }
  const canSend = (army) => isYours(army.nation) && army.men > 0 && Boolean(seatOf(army.nation));
  function send(army, men) {
    if (!canSend(army) || !detachments(army.nation).includes(men)) return '';
    return 'You send reinforcements. ' + detach(army, men);
  }

  const isFull = (nation) => standing().filter((a) => a.nation === nation).length >= mostArmies(nation);
  /** What a new army under somebody costs the treasury. */
  const costOf = (p) => RULES.cost + (p && !aGeneral(p) ? RULES.wealth : 0);
  /** The provincial capitals where an army can be raised. */
  const grounds = (nation) => provincesOf(nation).filter((v) => !revoltIn(v)).map((v) => v.capital);
  /** Why a nation cannot found an army at all now, or ''. */
  function whyNoArmy(nation) {
    if (isFull(nation)) return 'Your nation can have ' + (mostArmies(nation) === 1 ? 'only 1 army' : 'no more than ' + mostArmies(nation) + ' armies') + ' at once.';
    if (treasuryOf(nation) < RULES.cost) return 'The National Treasury holds only ' + treasuryOf(nation) + '.';
    if (!detachments(nation).length) return 'There is less than 1 Manpower left.';
    if (!grounds(nation).length || !seatOf(nation)) return 'There is nowhere to raise it.';
    return unassigned(nation).length ? '' : 'There is nobody to lead it.';
  }
  function nameFor(nation, city) {
    const plain = 'Army of ' + city.province.name;
    const names = ['', 'Second ', 'Third ', 'Fourth ', 'Fifth '].map((n) => n + plain);
    return names.find((name) => !armies.some((a) => a.nation === nation && a.name === name)) || plain + ', ' + (game.life.founded.length + 1);
  }
  /** A new army, for now only the few who wait for the rest. */
  function establish(nation, city, men, cost) {
    const id = nation.id + '/new ' + (1 + Math.max(0, ...game.life.founded.map((f) => Number(f.id.split('/new ')[1]))));
    game.life.founded.push({ id, name: nameFor(nation, city), nation: nation.id, city: city.id, men: RULES.cadre + men, turn: game.turn });
    game.life.armies[id] = { x: city.x, y: city.y, men: RULES.cadre };
    fillTreasury(nation, -cost);
    muster();
    return armyById(id);
  }
  function found(nation, city, men, leader) {
    if (!isYours(nation) || whyNoArmy(nation) || !grounds(nation).includes(city) || !detachments(nation).includes(men) || !unassigned(nation).includes(leader) || treasuryOf(nation) < costOf(leader)) return '';
    const cost = costOf(leader);
    const army = establish(nation, city, men, cost);
    const promoted = appoint(leader, army);
    if (promoted) {
      game.life.spent[keyOf(leader)] = (game.life.spent[keyOf(leader)] || 0) - RULES.wealth;
      sway(leader, RULES.influence);
    }
    return 'You found the ' + army.name + ' in ' + city.name + ' for ' + cost + ' Wealth from the National Treasury. ' + leader.name + (promoted ? ' is made ' + careerOf(leader) + ' to lead it, with +' + RULES.wealth + ' Wealth and +' + RULES.influence + ' Influence. ' : ' leads it. ') + detach(army, men);
  }
  addCommon({ send, found });

  // --- The computer's rulers -------------------------------------------------

  // A nation that has lost an army raises another in its capital, as soon as it can
  onSeason(() => {
    const { sends } = CONTENT.treasury.reserves;
    for (const nation of nations) {
      if (isYours(nation) || isFull(nation) || whyNoArmy(nation) || !grounds(nation).includes(seatOf(nation))) continue;
      const seat = seatOf(nation);
      const men = Math.min(sends, detachments(nation).at(-1));
      const army = establish(nation, seat, men, RULES.cost);
      note(nameOf(nation) + ' raises the ' + army.name + '. ' + detach(army, men), nation.id);
      appointGenerals();
    }
  });
  onSeason(() => {
    const { step, sends } = CONTENT.treasury.reserves;
    for (const nation of nations) {
      if (isYours(nation) || !enemiesOf(nation).length || !seatOf(nation) || !detachments(nation).length) continue;
      const lacks = (a) => a.first.men - a.men - game.life.columns.filter((c) => c.army === a.id).reduce((n, c) => n + c.men, 0);
      const army = standing().filter((a) => a.nation === nation && lacks(a) >= step).sort((a, b) => a.men / a.first.men - b.men / b.first.men)[0];
      if (!army) continue;
      const words = detach(army, Math.min(sends, reserveOf(nation), lacks(army)) - Math.min(sends, reserveOf(nation), lacks(army)) % step);
      if (nation === game.nation) note(nameOf(nation) + ' sends reinforcements. ' + words, nation.id);
    }
  });

  Object.assign(window.GAME, { canSend, costOf, grounds, whyNoArmy });
})();

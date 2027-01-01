/*
 * Reinforcements and new armies, in the actions tab of whoever rules. The rules are in game/raising.js.
 */
(() => {
  const {
    game, act, picked, standing, armyById, cityNamed, personByKey, keyOf, statsOf, careerOf, unassigned, aGeneral, yourNations, treasuryOf, reserveOf, recruitsOf, detachments, seasonsAway, seatOf, canSend, costOf, grounds, whyNoArmy,
    BATTLES, select, make, para, doer, chooser, action, row, addExtra, fillActions
  } = window.GAME;
  const many = (n) => n.toLocaleString('en-US');
  const why = (text) => para(text, 'why');
  const chosen = { army: '', men: '', city: '', troops: '', leader: '' }; // kept while you look around

  function pick(what, label, heading, options, change) {
    const values = options.map(([value]) => String(value));
    if (!values.includes(chosen[what])) chosen[what] = values[0];
    const box = chooser(label, [[heading, options]]);
    box.value = chosen[what];
    box.addEventListener('change', () => {
      chosen[what] = box.value;
      if (change) change();
    });
    return box;
  }
  const amounts = (nation) => detachments(nation).map((n) => [n, many(n) + ' men']);
  const inReserve = (nation) => many(reserveOf(nation)) + ' troops belong to no army, and ' + many(recruitsOf(nation)) + ' more join them next season.';

  function send() {
    const armies = standing().filter(canSend).sort((a, b) => a.name.localeCompare(b.name));
    if (!armies.length) return null;
    if (armies.includes(picked.army)) chosen.army = picked.army.id;
    const where = pick('army', 'Army to reinforce', 'Your armies', armies.map((a) => [a.id, a.name + ': ' + many(a.men)]), () => select({ army: armyById(chosen.army) }));
    const { nation } = armyById(chosen.army);
    return action('Send Reinforcements', inReserve(nation) + ' They march from the capital.', where,
      detachments(nation).length ? row(pick('men', 'How many', 'From the reserves', amounts(nation)), doer('Send', 0, () => act('send', armyById(chosen.army), Number(chosen.men)))) : why('There are fewer than 10,000 left to send.'),
      ...game.life.columns.filter((c) => armies.includes(armyById(c.army))).map((c) => para(many(c.men) + ' men are on their way to the ' + armyById(c.army).name + ': about ' + seasonsAway(c) + (seasonsAway(c) === 1 ? ' season.' : ' seasons.'))));
  }

  function create() {
    const yours = yourNations();
    const nation = yours.includes(game.nation) ? game.nation : yours[0];
    const { cost, wealth, influence, cadre } = BATTLES.found;
    const about = cost + ' Wealth from the National Treasury. ' + many(cadre) + ' men wait for the rest in the capital of a province. If you choose an officer to lead it they are made a general, with +' + wealth + ' Wealth, also from the treasury, and +' + influence + ' Influence.';
    if (whyNoArmy(nation)) return action('Create New Army', about, why(whyNoArmy(nation)));
    const places = grounds(nation).slice().sort((a, b) => a.name.localeCompare(b.name));
    const leaders = unassigned(nation);
    if (!chosen.city) chosen.city = seatOf(nation).id;
    const city = pick('city', 'Raise it in', 'Provincial capitals', places.map((c) => [c.id, c.name + ', ' + c.province.name]), () => select({ city: cityNamed(chosen.city) }));
    const men = pick('troops', 'Troops', 'From the reserves', amounts(nation));
    const list = (test) => leaders.filter(test).map((p) => [keyOf(p), p.name + ', ' + careerOf(p) + ': Command ' + statsOf(p).command]);
    if (!leaders.some((p) => keyOf(p) === chosen.leader)) chosen.leader = keyOf(leaders[0]);
    const who = chooser('Led by', [['Generals', list(aGeneral)], ['Officers, to be promoted', list((p) => !aGeneral(p))]]);
    who.value = chosen.leader;
    who.addEventListener('change', () => {
      chosen.leader = who.value;
      fillActions();
    });
    const price = costOf(personByKey(chosen.leader));
    return action('Create New Army', about, city, men, who,
      treasuryOf(nation) < price ? why('The National Treasury holds only ' + treasuryOf(nation) + '.') : row(make('span', '', 'For ' + price + ' of ' + treasuryOf(nation)), doer('Create Army', 0, () => act('found', nation, cityNamed(chosen.city), Number(chosen.troops), personByKey(chosen.leader)))));
  }

  addExtra(() => (yourNations().length ? [send(), create()].filter(Boolean) : []));

  /** For an army's card: how many to send it, and a button. */
  function sendFrom(army) {
    if (!canSend(army) || !detachments(army.nation).length) return null;
    const men = chooser('Reinforcements', [['From the reserves', amounts(army.nation)]]);
    return row(men, doer('Send Reinforcements', 0, () => act('send', army, Number(men.value))));
  }
  Object.assign(window.GAME, { sendFrom });
})();

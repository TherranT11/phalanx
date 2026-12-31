/*
 * Pregnancy and birth: a phase as each turn ends. Every married couple in the same city
 * rolls 1D6, and on 4 or more she is with child:
 *   c.expecting = { due, father, name, lineage }
 * The father is noted down in case he dies first. The child is born on `due`, named at
 * random. No woman bears a child after 40. A couple with none rolls every turn; after their first child they wait 1D36
 * turns between rolls (`wife.nextRoll`), and they stop at five. If it is of the player's family it joins `game.births`, for them to name.
 *
 * `c.scarred` makes a husband less likely to father a child. Nothing sets it yet.
 */
(() => {
  const { COURT, PEOPLE, CAMPAIGN, DATA, game, changed, dateOf, person, isOwn, isMarried, kinOf, remember } = window.PHALANX;
  const RULES = COURT.RULES.births;

  const stageOf = (c) => PEOPLE.ageOf(c, game.turn);
  /** Whether a woman would still be young enough when the child came. */
  const canBear = (wife) => PEOPLE.ageOf(wife, game.turn + RULES.term).years <= RULES.oldestMother;
  const isGrown = (c) => stageOf(c).years >= PEOPLE.ADULT;

  /** Roman, Half Roman or Barbarian; in the Republic, Patrician or Plebeian. Those of a settled people have a longer `heritage`. */
  const lineageOf = (c) => c.heritage || c.lineage || (c.power.breakaway ? 'Provincial' : c.power.tribal ? 'Barbarian' : c.power.kind);

  /** Whether a couple may conceive now: both grown, together, and she not too old. */
  const together = (wife, husband) => Boolean(wife.city) && wife.city === husband.city;
  const mayConceive = (wife, husband) => !wife.expecting && isGrown(wife) && isGrown(husband) && together(wife, husband) && canBear(wife);

  /** How many children a couple has had together, living or not. */
  const childrenOf = (wife, husband) => wife.relationships.filter(([id, r]) => r === 'Child' &&
    husband.relationships.some(([other, s]) => other === id && s === 'Child')).length;

  const rest = () => 1 + Math.floor(Math.random() * RULES.restDice);

  /** The lowest roll that brings a child. */
  const conceivesOn = (husband) => RULES.conceive + (husband.scarred ? 1 : 0);

  // --- Names --------------------------------------------------------------------------

  /** What follows the first name: for a Roman of the Republic, the father's own. */
  function surnameOf(sex, power, fatherName) {
    if (!CAMPAIGN.babyNames[power.id].surnames) return '';
    const [, family, ...rest] = fatherName.split(' ');
    if (!family) return '';
    return ' ' + (sex === 'f' ? family.replace(/us$/, 'a') : [family, ...rest].join(' '));
  }

  /** A first name that gives nobody else's full name, if there is one left. `not` is the last one offered. */
  function randomName(sex, power, surname, not) {
    const names = CAMPAIGN.babyNames[power.id][sex].filter((n) => n !== not);
    const free = names.filter((n) => !game.characters.some((c) => c.name === n + surname));
    const from = free.length ? free : names;
    return from[Math.floor(Math.random() * from.length)];
  }

  // --- The phase ------------------------------------------------------------------------

  /** Rome's citizens take their father's order; elsewhere the two may mix. */
  function lineageFrom(father, mother, power) {
    if (CAMPAIGN.babyNames[power.id].surnames) return /^Half/.test(father) ? 'Plebeian' : father;
    return father === mother ? mother : 'Half ' + power.kind;
  }

  function bear(mother) {
    const { power } = mother;
    const father = mother.expecting;
    mother.expecting = undefined;
    const sex = Math.random() < 0.5 ? 'f' : 'm';
    const surname = surnameOf(sex, power, father.name);
    const ours = lineageOf(mother);
    const city = mother.city || DATA.cities.find((c) => c.name === mother.home);
    let n = 0;
    while (game.familyNames['born-' + game.turn + '-' + n]) n += 1;
    const parents = [mother.id, father.father];
    const elders = game.characters.filter((c) => c.relationships.some(([id, r]) => r === 'Parent' && parents.includes(id)));
    const child = {
      id: 'born-' + game.turn + '-' + n,
      name: randomName(sex, power, surname) + surname,
      sex,
      years: -game.turn / 4, // age when the campaign opened
      command: 0, influence: 0, wealth: 0,
      lineage: lineageFrom(father.lineage, ours, power),
      born: true,
      home: city.name, power, city, x: city.x, y: city.y,
      relationships: [...parents.map((id) => [id, 'Parent']), ...elders.map((c) => [c.id, 'Sibling'])],
      bound: null, army: null, joining: null, route: [], stops: [], title: '', province: null, orders: [], cards: null
    };
    PEOPLE.appoint(child, null);
    for (const [who, relation] of [[mother, 'Child'], [person(father.father), 'Child'], ...elders.map((c) => [c, 'Sibling'])]) {
      if (who) who.relationships = [...who.relationships, [child.id, relation]];
    }
    game.characters.push(child);
    game.familyNames[child.id] = child.name;
    return child;
  }

  /** Once a child has its name. */
  function rememberBirth(child) {
    const parents = child.relationships.filter(([, r]) => r === 'Parent').map(([id]) => person(id)).filter(Boolean);
    for (const p of parents) remember(p, 'Had a ' + (child.sex === 'f' ? 'daughter, ' : 'son, ') + child.name + '.');
    if (parents.length) remember(child, 'Born to ' + parents.map((p) => p.name).join(' and ') + '.');
  }

  /** Births that are due, then a roll for every couple. Returns news for the player. */
  function growFamilies() {
    const news = [];
    const mothers = game.characters.filter((c) => c.expecting && c.expecting.due <= game.turn);
    for (const mother of mothers) {
      const father = mother.expecting;
      const child = bear(mother);
      if (isOwn(mother) || (person(father.father) && isOwn(person(father.father)))) {
        game.births.push({ child: child.id, father: father.name, mother: mother.name });
      } else rememberBirth(child);
    }
    for (const wife of game.characters.filter((c) => c.sex === 'f' && isMarried(c) && !mothers.includes(c))) {
      const [husband] = kinOf(wife, 'Spouse');
      const children = childrenOf(wife, husband);
      if (children && wife.nextRoll === undefined) wife.nextRoll = game.turn + rest();
      if (children >= RULES.most || (children && game.turn < wife.nextRoll) || !mayConceive(wife, husband)) continue;
      if (1 + Math.floor(Math.random() * RULES.dice) < conceivesOn(husband)) {
        wife.nextRoll = game.turn + rest(); // which a childless couple ignores
        continue;
      }
      const { id, name } = husband;
      wife.expecting = { due: game.turn + RULES.term, father: id, name, lineage: lineageOf(husband) };
      wife.nextRoll = wife.expecting.due + rest();
      if (isOwn(wife) || isOwn(husband)) news.push(wife.name + ' is with child, due in ' + dateOf(wife.expecting.due) + '.');
    }
    return news;
  }

  /** What stands between a married character and a child, in words; null if unmarried. */
  function hopesOf(c) {
    const [spouse] = kinOf(c, 'Spouse');
    const [wife, husband] = c.sex === 'f' ? [c, spouse] : [spouse, c];
    if (wife?.expecting) return wife.name + ' is with child, due in ' + dateOf(wife.expecting.due) + '.';
    if (!spouse) return null;
    if (!isGrown(wife) || !isGrown(husband)) return 'No children until both are ' + PEOPLE.ADULT + '.';
    if (!canBear(wife)) return wife.name + ' is too old to have ' + (childrenOf(wife, husband) ? 'more ' : '') + 'children.';
    if (!together(wife, husband)) return 'No children while they are not in the same city. An army’s camp does not count.';
    const children = childrenOf(wife, husband);
    if (children >= RULES.most) return 'They have ' + children + ' children, and will have no more.';
    if (children) {
      return 'They are in the same city. ' + (wife.nextRoll > game.turn ? 'In ' + dateOf(wife.nextRoll) : 'Soon') + ', a roll of ' +
        conceivesOn(husband) + ' or more brings another child.';
    }
    return 'They are in the same city. Each turn, a roll of ' + conceivesOn(husband) + ' or more brings a child.';
  }

  // --- Naming -------------------------------------------------------------------------------

  /** The next child of the player's to name: { child, father, mother }, or null. */
  function nextBirth() {
    game.births = game.births.filter((b) => person(b.child));
    return game.births[0] || null;
  }

  const surnameFor = (birth) => surnameOf(person(birth.child).sex, person(birth.child).power, birth.father);

  /** Returns why the name will not do, or null. */
  function nameChild(birth, first) {
    const name = first.replace(/\s+/g, ' ').trim();
    if (!name) return 'Choose a name first.';
    const child = person(birth.child);
    child.name = name.slice(0, RULES.longestName) + surnameFor(birth);
    game.familyNames[child.id] = child.name;
    game.births = game.births.filter((b) => b !== birth);
    rememberBirth(child);
    changed();
    return null;
  }

  Object.assign(window.PHALANX, {
    lineageOf, growFamilies, hopesOf, nextBirth, surnameFor, randomName, nameChild
  });
})();

// Pregnancy and birth: who may conceive, the odds, what a child is, and naming it.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  const alone = { alone: true };
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  /** Run the phase with every die, and every other chance, at one value. */
  const phase = (die) => ev(`(() => { const random = Math.random; Math.random = () => (${die} - 0.5) / 6; const news = growFamilies(); Math.random = random; changed(); return news.join(' '); })()`);
  const turn = (n) => ev(`game.turn += ${n}`);
  /** Leave one couple, at home together. */
  const couple = () => ev(`(() => {
    UNREST.rollForRevolt = () => 0;
    game.you = 'barbatus';
    for (const o of characters) if (!['barbatus', 'cornelia'].includes(o.id)) o.relationships = o.relationships.filter(([, r]) => r !== 'Spouse');
    const man = ${c('barbatus')}, wife = ${c('cornelia')};
    PEOPLE.appoint(man, null);
    Object.assign(man, { army: null, city: wife.city, x: wife.x, y: wife.y, orders: [], stops: [], route: [] });
    changed();
  })()`);

  if (part === 'rules') {
    await go('#campaign/rome', alone);
    await couple();
    const hopes = () => ev(`hopesOf(${c('barbatus')})`);
    const expecting = () => ev(`Boolean(${c('cornelia')}.expecting)`);
    ok('3 is not enough', (await phase(3)) === '' && !(await expecting()));
    ok('his sheet says what is needed', (await hopes()) === 'They are in the same city. Each turn, a roll of 4 or more brings a child.', await hopes());
    await ev(`${c('barbatus')}.scarred = true`);
    ok('nor 4 if he is scarred', (await phase(4)) === '' && (await hopes()).includes('roll of 5'));
    await ev(`${c('cornelia')}.years = 52`);
    ok('nor 5 if she is Elderly as well', (await phase(5)) === '' && (await hopes()).includes('roll of 6'));
    await ev(`${c('cornelia')}.years = 64; ${c('barbatus')}.years = 66`);
    ok('nor 6 if both are Infirm', (await phase(6)) === '' && (await hopes()).startsWith('Both are Infirm'));
    await ev(`${c('barbatus')}.years = 38`);
    ok('but one may be', (await hopes()).includes('roll of 6'));
    await ev(`${c('cornelia')}.years = 17; ${c('barbatus')}.scarred = false`);
    ok('nor before both are 18', (await phase(6)) === '' && (await hopes()) === 'No children until both are 18.');
    await ev(`(() => { ${c('cornelia')}.years = 31; ${c('barbatus')}.city = DATA.cities.find((o) => o.name === 'Capua'); })()`);
    ok('nor apart', (await phase(6)) === '' && (await hopes()).startsWith('No children while they are not in the same city'));
    await ev(`(() => { ${c('barbatus')}.city = null; ${c('cornelia')}.city = null; })()`);
    ok('nor on the road', (await phase(6)) === '');
    await couple();
    await ev(`${c('barbatus')}.city = ${c('cornelia')}.city = DATA.cities.find((o) => o.name === 'Roma')`);
    const news = await phase(4);
    ok('4 it is: due in 3 turns', news === 'Cornelia is with child, due in Winter, 300 BC.' && (await hopes()) === news, news);
    await turn(2);
    ok('not yet', (await phase(6)) === '' && !(await ev('characters.some((o) => o.born)')));
    await turn(1);
    await ev(`(() => { characters.splice(characters.findIndex((o) => o.id === 'barbatus'), 1); game.you = 'cornelia'; })()`);
    await phase(1);
    ok('born on time, though the father has died', await ev(`(() => { const b = characters.find((o) => o.born); return b && PEOPLE.ageOf(b, turn).years === 0 && PEOPLE.ageOf(b, turn).name === 'Child' && b.city.name === 'Roma' && b.relationships.join() === 'cornelia,Parent,barbatus,Parent' && ${c('cornelia')}.relationships.some(([id, r]) => id === b.id && r === 'Child') && kinship(b) === 'daughter' && !canAct(b) && b.command + b.influence + b.wealth === 0; })()`), await ev(`JSON.stringify(characters.find((o) => o.born).relationships)`));
    ok('named after him', (await txt('#birthText')).includes('from Lucius Cornelius Scipio Barbatus and Cornelia'), await txt('#birthText'));

    // The computer's families grow as well, and ask nothing of the player
    await go('#campaign/carthage', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; game.you = 'shafat'; const w = ${c('elissa')}; w.nextRoll = 0; const m = ${c('hanno')}; PEOPLE.appoint(m, 'emperor'); Object.assign(m, { army: null, city: w.city, stops: [] }); })()`);
    ok('others conceive unannounced', (await phase(5)) === '' && await ev(`Boolean(${c('elissa')}.expecting)`));
    await turn(3);
    await phase(5);
    ok('and name their own', await ev(`characters.some((o) => o.born && o.power === player && o.relationships.some(([id, r]) => id === 'sophonisba' && r === 'Sibling')) && ${c('sophonisba')}.relationships.length === 3 && !nextBirth()`) && !(await vis('#birthWindow')));
    ok('a new game has none of them', await ev(`(() => { sessionStorage.clear(); loadCampaign(); return !characters.some((o) => o.born || o.expecting) && ${c('sophonisba')}.relationships.length === 2; })()`));
  }

  if (part === 'spacing') {
    await go('#campaign/rome', alone);
    await couple();
    const wife = c('cornelia');
    await ev(`for (const o of [${wife}, ${c('barbatus')}]) o.relationships = o.relationships.filter(([, r]) => r !== 'Child')`);
    ok('childless, they roll every turn', (await phase(3)) === '' && (await phase(4)) !== '');
    await turn(3);
    await phase(6); // born; nextRoll was drawn from a 4 of 6, so 1 + floor(36 * 0.583)
    ok('then rest 1 to 36 turns', await ev(`${wife}.nextRoll`) === 3 + 21 + 1 && (await phase(6)) === '' && (await ev(`hopesOf(${wife})`)).includes('or more brings another child'), await ev(`[${wife}.nextRoll, hopesOf(${wife})].join()`));
    await ev(`nameChild(nextBirth(), 'Titus')`);
    await turn(21);
    ok('not a turn sooner', (await phase(6)) === '');
    await turn(1);
    ok('and a failed roll rests again', (await phase(3)) === '' && await ev(`${wife}.nextRoll > game.turn`));
    await ev(`(() => { for (let i = 0; i < 4; i++) for (const o of [${wife}, ${c('barbatus')}]) o.relationships = [...o.relationships, ['c' + i, 'Child']]; ${wife}.nextRoll = 0; })()`);
    ok('five are the most', (await phase(6)) === '' && (await ev(`hopesOf(${wife})`)) === 'They have 5 children, and will have no more.');
  }

  if (part === 'naming') {
    await go('#campaign/rome', alone);
    await couple();
    await phase(6);
    const before = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('still with child after a refresh', await ev('JSON.stringify(snapshot())') === before && await ev(`${c('cornelia')}.expecting.due`) === 3);
    await turn(3);
    await phase(4); // a boy
    ok('the window opens', await vis('#birthWindow') && (await txt('#birthTitle')) === 'Congratulations!' &&
      (await txt('#birthText')) === 'The Gods smile upon you. A new baby boy has been born from Lucius Cornelius Scipio Barbatus and Cornelia. What shall we call them?', await txt('#birthText'));
    ok('he has his father’s family name', (await txt('#birthSurname')) === 'Cornelius Scipio Barbatus');
    await pg.click('#birthWindow [type="submit"]');
    ok('a name is needed', await vis('#birthWindow') && (await txt('#birthProblem')) === 'Choose a name first.');
    const names = [];
    for (let i = 0; i < 8; i++) {
      await pg.click('#btnRandomName');
      names.push(await pg.inputValue('#birthName'));
    }
    ok('the randomizer never repeats itself', names.every((n, i) => n && n !== names[i - 1]) && await ev(`${JSON.stringify(names)}.every((n) => CAMPAIGN.babyNames.rome.m.includes(n))`), names);
    await shot('b-name');
    await pg.keyboard.press('Escape');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('asked again after Escape and a refresh', await vis('#birthWindow'));
    await pg.fill('#birthName', '  <b>Tiro</b>  ');
    await pg.click('#birthWindow [type="submit"]');
    ok('any name will do, and is only text', !(await vis('#birthWindow')) && await ev(`characters.find((o) => o.born).name === '<b>Tiro</b> Cornelius Scipio Barbatus'`));
    await ev(`(() => { openSheet(yourself()); showTab('characters'); })()`);
    ok('he is in the family', (await txt('.roster')).includes('<b>Tiro</b> Cornelius Scipio Barbatus (your son)') && (await txt('.sheet')).includes('Child | <b>Tiro</b>'), await txt('.sheet'));
    await shot('b-sheet');
    // A second child
    await turn(1);
    await ev(`${c('cornelia')}.nextRoll = 0`);
    await phase(5);
    await turn(3);
    await phase(1); // a girl
    ok('a sister, a Cornelia', (await txt('#birthText')).includes('baby girl') && (await txt('#birthSurname')) === 'Cornelia');
    await pg.fill('#birthName', 'Paulla');
    await pg.keyboard.press('Enter');
    ok('Enter names her, and the two are kin', await ev(`(() => { const [a, b] = characters.filter((o) => o.born); return b.name === 'Paulla Cornelia' && a.relationships.some(([id, r]) => id === b.id && r === 'Sibling') && b.relationships.some(([id, r]) => id === a.id && r === 'Sibling'); })()`));
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('both outlast a refresh', await ev('JSON.stringify(snapshot())') === saved && await ev(`characters.filter((o) => o.born).length`) === 2);
    await ev(`(() => { characters.splice(characters.findIndex((o) => o.name === 'Paulla Cornelia'), 1); openSheet(yourself()); changed(); showTab('characters'); })()`);
    ok('the dead keep their names', (await txt('.sheet')).includes('Paulla Cornelia (deceased)'));
    for (const [id] of [['west']]) {
      await go('#campaign/' + id, alone);
      ok(id + ' has names for both, without a surname', await ev(`CAMPAIGN.powers.every((p) => ['m', 'f'].every((s) => { const l = CAMPAIGN.babyNames[p.id][s]; return l.length > 9 && new Set(l).size === l.length; }))`));
    }
  }
});

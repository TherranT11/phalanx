// A man's career: enlisting in a legion, and standing for Quaestor or Aedile.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go, begin }) => {
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  const sheet = (id) => ev(`(() => { openSheet(${c(id)}); showTab('characters'); })()`);
  const button = (name) => pg.locator('.sheet').getByRole('button', { name, exact: true });

  if (part === 'enlist') {
    await go('#campaign/rome', { alone: true });
    await ev(`(() => { UNREST.rollForRevolt = () => 0; game.you = 'cursor'; PEOPLE.appoint(${c('cursor')}, null); Object.assign(${c('cursor')}, { army: null, stops: [], route: [], city: DATA.cities.find((o) => o.name === 'Roma') }); changed(); })()`);
    ok('by lineage', await ev(`['cursor', 'corvus', 'decius', 'coruncanius'].map((id) => { const o = characters.find((p) => p.id === id); return o && lineageOf(o); }).join()`) === 'Patrician,Patrician,Plebeian,Plebeian', await ev(`characters.filter((o) => o.power === player).map((o) => o.id + ' ' + lineageOf(o)).join()`));
    await ev(`${c('cursor')}.years = 17`);
    await sheet('cursor');
    ok('not before 18', !(await ev(`mayEnlist(${c('cursor')})`)));
    await ev(`${c('cursor')}.years = 18`);
    ok('nor a woman, nor a man with a title', await ev(`mayEnlist(${c('cursor')}) && !characters.some((o) => (o.sex === 'f' || o.office) && mayEnlist(o))`));
    await sheet('cursor');
    await button('Enlist').click();
    ok('the window says what it means', (await txt('#actionWindow')).includes('must travel there on the map'));
    await shot('c-enlist');
    await ev('Math.random = () => 0.999'); // the last army
    await pg.locator('#actionWindow').getByRole('button', { name: 'Enlist' }).click();
    const army = await ev(`armies.filter((a) => a.power === player && !a.rising).at(-1).name`);
    ok('assigned to an army', await ev(`armyById(${c('cursor')}.enlisted).name`) === army && (await txt('.sheet')).includes('Enlisted in the ' + army), await txt('.sheet'));
    ok('which takes an action', await ev(`freeSlots(${c('cursor')})`) === 1);
    await ev(`(() => { showTab('map'); select({ character: ${c('cursor')} }); const city = DATA.cities.find((o) => o.name === 'Capua'); orderTravel(city, { city }); })()`);
    ok('he can go nowhere else', await ev(`!${c('cursor')}.stops.length`) && (await txt('#characterCard')).includes('must first report to the ' + army));
    await ev(`orderTravel(armyById(${c('cursor')}.enlisted), { army: armyById(${c('cursor')}.enlisted) })`);
    ok('but there', await ev(`Boolean(${c('cursor')}.stops.length && ${c('cursor')}.joining)`));
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('after a refresh too', await ev('JSON.stringify(snapshot())') === saved);
    for (let i = 0; i < 12 && !(await ev(`Boolean(${c('cursor')}.army)`)); i++) await ev('advanceTurn()');
    ok('he arrives and serves', await ev(`${c('cursor')}.army?.id === ${c('cursor')}.enlisted && serviceOf(${c('cursor')}).startsWith('Serving in')`));
    await ev(`leaveArmy(${c('cursor')})`);
    await ev('advanceTurn()');
    ok('leaving ends it', await ev(`!${c('cursor')}.enlisted && mayEnlist(${c('cursor')})`));
    await go('#campaign/west', { alone: true });
    ok('the Empire enlists as well, but elects nobody', await ev(`characters.some((o) => mayEnlist(o)) && !characters.some((o) => mayRun(o))`));
  }

  if (part === 'elections') {
    await go('#campaign/rome', { alone: true });
    await ev(`(() => { UNREST.rollForRevolt = () => 0; game.you = 'cursor'; PEOPLE.appoint(${c('cursor')}, null); ${c('cursor')}.wealth = 4; ${c('cursor')}.influence = 9; changed(); })()`);
    await sheet('cursor');
    await button('Run for Office').click();
    const text = await txt('#actionWindow');
    ok('Quaestor or Aedile, and when', /Quaestor\./.test(text) && /Aedile\./.test(text) && text.includes('The next elections are in Spring, 299 BC, and then every 5 years'), text);
    ok('an office must be chosen', await pg.locator('#actionWindow [type="submit"]').isDisabled());
    await pg.locator('#actionWindow input[type="radio"]').first().check();
    await pg.locator('#actionWindow select').selectOption('4');
    ok('appeal is shown', (await txt('#actionWindow .answer')).startsWith('His appeal: Influence 9 + Wealth 4 × 2 = 17.'), await txt('#actionWindow .answer'));
    await shot('c-run');
    await pg.locator('#actionWindow [type="submit"]').click();
    ok('queued, and paid by him', await ev(`${c('cursor')}.wealth === 0 && ${c('cursor')}.orders[0].kind === 'run'`) && (await txt('.sheet')).includes('Stand for Aedile, with 4 Wealth'), await txt('.sheet'));
    await ev(`cancelOrder(${c('cursor')}, ${c('cursor')}.orders[0])`);
    ok('cancelled, it is paid back', await ev(`${c('cursor')}.wealth`) === 4);
    await ev(`placeOrder(${c('cursor')}, { kind: 'run', cost: 3, office: 'aedile' })`);
    await ev('advanceTurn()');
    ok('he is standing', await ev(`JSON.stringify(game.candidates)`) === '[{"who":"cursor","office":"aedile","wealth":3}]' && (await ev(`runProblem(${c('cursor')}, { office: 'aerarii', cost: 0 })`)).includes('already standing for Aedile'));
    await ev(`placeOrder(${c('cursor')}, { kind: 'run', cost: 1, office: 'aedile' })`);
    await ev('advanceTurn()');
    ok('and can put up more', await ev(`candidacyOf(${c('cursor')}).wealth`) === 4);
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('after a refresh too', await ev('JSON.stringify(snapshot())') === saved);
    const hold = (influence) => ev(`(() => { const o = ${c('cursor')}; o.influence = ${influence}; game.turn = 4; const news = holdElections(); changed(); return news.join(' '); })()`);
    await ev(`for (const o of characters) if (o.id !== 'cursor') o.influence = Math.min(o.influence, 12)`);
    const before = await ev(`holderOf('aedile', player).id`);
    const won = await hold(20);
    ok('the most appeal wins', won.includes('Lucius Papirius Cursor is elected Aedile, with ') && await ev(`holderOf('aedile', player).id`) === 'cursor' && await ev(`person('${before}').office`) !== 'aedile', won);
    ok('every vote is counted', await ev(`(() => { const l = ${JSON.stringify(won)}.split('Aedile, with ')[1].split(' votes')[0].split(' of ')[0]; const rest = [...${JSON.stringify(won)}.split('Aedile, with ')[1].split(/is (?:re-)?elected/)[0].matchAll(/ had (\\d+)/g)].reduce((n, m) => n + Number(m[1]), 0); return Number(l) + rest; })()`) === 100, won);
    ok('nobody stands any longer', await ev('game.candidates.length') === 0);
    ok('the Senate hears of it', await ev(`senateOf(player).log.some((o) => o.text.includes('elected Aedile'))`));
    ok('the next is five years on', await ev('game.turn = 4, nextElection()') === 24);
    await ev(`(() => { game.candidates = [{ who: 'cursor', office: 'aedile', wealth: 0 }]; })()`);
    const lost = await hold(0);
    ok('the least loses, and leaves office', !(await ev(`${c('cursor')}.office`)) && / had \d+/.test(lost), lost);
    await ev(`showTab('court')`);
    ok('the Senate page gives the date', (await txt('#senatePage')).includes('The next elections for Aedile and Quaestor are in'), (await txt('#senatePage')).slice(-300));
    await ev(`(() => { game.turn = 23; advanceTurn(); })()`);
    ok('Carthage votes as well', await ev(`EMPIRES.every((p) => holderOf('aedile', p) && holderOf('aerarii', p))`));
  }
});

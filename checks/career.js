// A man's career: enlisting, deserting, twelve years in battle, the Senate, and standing for Quaestor.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go, begin }) => {
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  const sheet = (id) => ev(`(() => { openSheet(${c(id)}); showTab('characters'); })()`);
  const button = (name) => pg.locator('.sheet').getByRole('button', { name, exact: true });

  const roll = (rolls) => ev(`(() => { window.realRandom ||= Math.random; const l = ${JSON.stringify(rolls)}; Math.random = () => (l.length ? l.shift() : 0.5); })()`);
  /** Cursor, 18 and at home, with nothing done yet. */
  const young = (era = 'rome') => ev(`(() => {
    UNREST.rollForRevolt = () => 0;
    game.you = 'cursor';
    const o = ${c('cursor')};
    PEOPLE.appoint(o, null);
    Object.assign(o, { years: 18, career: null, wealth: 3, influence: 9, command: 5, army: null, stops: [], route: [], city: DATA.cities.find((k) => k.name === 'Roma'), enlisted: undefined, served: undefined, service: undefined });
    changed();
  })()`);
  /** Put him in his army, serving. */
  const serving = (service = 0) => ev(`(() => { const o = ${c('cursor')}; const a = armies.find((k) => k.power === player && k.id !== armies[0].id); Object.assign(o, { enlisted: a.id, rank: 'Tribunus Angusticlavius', service: ${service} }); join(o, a); changed(); })()`);
  const me = c('cursor');

  if (part === 'enlist') {
    await go('#campaign/rome', { alone: true });
    await young();
    await ev(`${me}.years = 17`);
    ok('not before 18', !(await ev(`mayEnlist(${me})`)));
    await ev(`${me}.years = 18`);
    ok('nor a woman, nor a man with a title, nor a Senator', await ev(`mayEnlist(${me}) && !characters.some((o) => (o.sex === 'f' || o.office || o.career) && mayEnlist(o))`));
    ok('he is no Senator yet', await ev(`roleOf(${me}) === '' && !seatsOf(player).some((s) => s.c === ${me})`));
    ok('men of 32 are, and those of 18 to 31 are serving', await ev(`characters.filter((o) => EMPIRES.includes(o.power) && o.sex === 'm').every((o) => (o.id === 'cursor' || (o.years >= 32 ? o.career === 'senator' && !o.enlisted
      : !o.career && (o.years < 18 ? !o.enlisted : Boolean(o.enlisted && o.served && o.army?.id === o.enlisted && o.rank)))))`), await ev(`characters.filter((o) => o.power === player && o.years < 34 && o.sex === 'm').map((o) => [o.id, o.years, o.career, o.rank, o.service].join(' ')).join()`));
    ok('some way through', await ev(`characters.find((o) => o.id === 'gurges').service === 36 && characters.find((o) => o.id === 'mus').service === 0 && characters.find((o) => o.id === 'fabricius').service === 44`));
    await ev(`${me}.wealth = 0`);
    await ev(`${me}.relationships = [['corvus', 'Parent']]`);
    ok('a parent pays for a son with nothing', await ev(`payerFor(${me}).id`) === 'corvus');
    await ev(`${me}.relationships = []`);
    await sheet('cursor');
    ok('not without Wealth', await button('Enlist in Tres Militiae').isDisabled() && !(await button('Run for Office').count()) && !(await button('Run for Quaestor').count()));
    await ev(`${me}.wealth = 3`);
    await sheet('cursor');
    await button('Enlist in Tres Militiae').click();
    ok('a Patrician is a military tribune', (await txt('#actionWindow')).includes('He will be Tribunus Angusticlavius'), await txt('#actionWindow'));
    await shot('c-enlist');
    await roll([0.999]); // the last army
    await pg.locator('#btnGiveOrder').click();
    const army = await ev(`armies.filter((a) => a.power === player && !a.rising).at(-1).name`);
    ok('assigned to an army, for 1 Wealth and an action', await ev(`armyById(${me}.enlisted).name === '${army}' && ${me}.wealth === 2 && freeSlots(${me}) === 1`) &&
      (await txt('.sheet')).includes('Assigned to the ' + army) && await ev(`roleOf(${me})`) === 'Tribunus Angusticlavius', await txt('.sheet'));
    await ev(`(() => { Math.random = window.realRandom; showTab('map'); select({ character: ${me} }); const city = DATA.cities.find((o) => o.name === 'Capua'); orderTravel(city, { city }); })()`);
    ok('he can go nowhere else', await ev(`!${me}.stops.length`) && (await txt('#characterCard')).includes('must first report to the ' + army));
    await ev(`orderTravel(armyById(${me}.enlisted), { army: armyById(${me}.enlisted) })`);
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('but there, after a refresh too', await ev('JSON.stringify(snapshot())') === saved && await ev(`Boolean(${me}.stops.length && ${me}.joining)`));
    await ev(`(() => { const a = armyById(${me}.enlisted); setJourney(${me}, []); join(${me}, a); a.x += 3; moveCharacters(); })()`);
    ok('he goes where it goes', await ev(`${me}.army.id === ${me}.enlisted && ${me}.x === ${me}.army.x`));
    ok('and can hold no title', await ev(`!canHold(${me}, { office: 'legate' })`));
    // A Plebeian chooses
    await young();
    await ev(`${me}.lineage = 'Plebeian'`);
    await sheet('cursor');
    await button('Enlist in Tres Militiae').click();
    ok('a Plebeian is a prefect, of one kind or the other', await pg.locator('#btnGiveOrder').isDisabled() && /Praefectus Cohortis[^]*Praefectus Alae/.test(await txt('#actionWindow')));
    await pg.locator('#actionWindow input[type="radio"]').last().check();
    await pg.locator('#btnGiveOrder').click();
    ok('as chosen', await ev(`${me}.rank`) === 'Praefectus Alae');
    // The computer's sons do the same
    ok('others enlist at 18, whether or not they can pay', await ev(`(() => { const o = characters.find((k) => k.id === 'clepsina'); o.years = 18; o.wealth = 0; ${c('aventinensis')}.wealth = 0; reviewService(); return Boolean(o.enlisted) && o.wealth === 0 && Boolean(o.stops.length || o.army); })()`));
    ok('at 32 with no career, he takes a seat', (await ev(`(() => { Object.assign(${me}, { years: 32, enlisted: undefined, career: null }); return reviewService().join(' '); })()`)).includes('Cursor is 32, and takes a seat in the Senate') && await ev(`${me}.career`) === 'senator');
    await go('#campaign/west', { alone: true });
    ok('the Empire enlists as well, but has no Senate', await ev(`characters.some((o) => mayEnlist(o)) && !characters.some((o) => mayRun(o) || mayAdopt(o) || o.career) && enlistName(characters[0]) === 'Enlist'`));
  }

  if (part === 'desert') {
    await go('#campaign/rome', { alone: true });
    await young();
    await ev(`(() => { ${me}.relationships = [['corvus', 'Parent'], ['verginia', 'Parent']]; ${c('corvus')}.influence = 17; ${c('verginia')}.influence = 12; })()`);
    await serving(20);
    await ev(`select({ character: ${me} })`);
    const said = 'Lucius Papirius Cursor is about to desert! They will lose all Influence, their parents will lose -1 Influence! Do you wish to continue?';
    await pg.click('#btnLeave');
    ok('leaving asks first', await vis('#desertWindow') && (await txt('#desertText')) === said, await txt('#desertText'));
    await shot('c-desert');
    await pg.locator('#desertWindow').getByRole('button', { name: 'No' }).click();
    ok('No keeps him there', !(await vis('#desertWindow')) && await ev(`${me}.army?.id === ${me}.enlisted && ${me}.influence === 9`));
    await ev(`(() => { const city = DATA.cities.find((o) => o.name === 'Capua'); orderTravel(city, { city }); })()`);
    ok('so does travelling', await vis('#desertWindow') && await ev(`Boolean(${me}.army)`));
    await pg.locator('#desertWindow').getByRole('button', { name: 'Yes' }).click();
    ok('Yes sends him on his way, in disgrace', await ev(`!${me}.army && ${me}.bound?.name === 'Capua' && ${me}.influence === 0 && !${me}.enlisted && !${me}.service && ${c('corvus')}.influence === 16 && ${c('verginia')}.influence === 11`) &&
      (await txt('#notice')).includes('has deserted'), await txt('#notice'));
    await ev(`(() => { setJourney(${me}, []); join(${me}, armies.find((a) => a.power === player)); leaveArmy(${me}); })()`);
    ok('others leave freely', !(await vis('#desertWindow')) && await ev(`!${me}.army`));
  }

  if (part === 'battle') {
    await go('#campaign/rome', { alone: true });
    const outcome = (won, rolls) => ev(`(() => { const random = Math.random; const l = ${JSON.stringify(rolls)}; Math.random = () => l.shift(); const r = rollForSoldiers(${won ? `[${me}], []` : `[], [${me}]`}); Math.random = random; return JSON.stringify([r.fallen.length, r.spared.length, r.promoted.length, ${me}.command]); })()`);
    await young();
    await serving();
    ok('a win: 8 teaches nothing, and 3 on 2D12 is survived', await outcome(true, [0.75, 0, 0.1]) === '[0,0,0,5]');
    ok('9 brings Command', await outcome(true, [0.85, 0.5, 0.5]) === '[0,0,1,6]');
    ok('2 on 2D12 kills him', await outcome(true, [0, 0, 0]) === '[1,0,0,6]');
    ok('a defeat: 8 is survived', await outcome(false, [0.75]) === '[0,1,0,6]');
    ok('9 is not', await outcome(false, [0.85]) === '[0,0,0,6]');
    await ev(`(() => { ${me}.enlisted = undefined; })()`);
    ok('those not enlisted are left to the old rule', await outcome(false, []) === '[0,0,0,6]');
    // A whole battle, lost
    await young();
    await serving(8);
    await ev(`(() => { const a = ${me}.army; a.legions = 1; a.men = 1000; const foe = armies.find((o) => o.power !== player && o.power.playable); foe.legions = 60; Object.assign(foe, { men: 300000, x: a.x, y: a.y }); window.lostArmy = a.id; window.realRandom = Math.random; Math.random = () => 0.5; fightAll([{ attacker: foe, defender: a }], () => {}); })()`);
    for (let i = 0; i < 40 && await ev('Boolean(game.battle && !game.battle.result)'); i++) await ev('playerMove(-1)');
    ok('his army is lost', !(await ev('Boolean(armyById(window.lostArmy))')));
    await ev('leaveBattle()');
    const news = await ev(`reviewService().join(' ')`);
    ok('he lives, and is given another, keeping his years', news.includes('has lost his army, and is assigned to the') && await ev(`${me}.service === 8 && Boolean(armyById(${me}.enlisted))`), news);
    await ev('Math.random = window.realRandom');
    // Twelve years
    await go('#campaign/rome', { alone: true });
    await young();
    await serving(46);
    ok('47 turns are not enough', (await ev(`reviewService().join(' ')`)) === '' && await ev(`Boolean(${me}.enlisted)`));
    const done = await ev(`(() => { const n = reviewService().join(' '); changed(); return n; })()`);
    ok('48 are', done === 'Lucius Papirius Cursor has completed 12 years of military service, and is free to leave the army. He may now become a Senator.', done);
    await ev(`leaveArmy(${me})`);
    ok('he leaves without disgrace', !(await vis('#desertWindow')) && await ev(`!${me}.army && ${me}.influence === 9`));
    await sheet('cursor');
    ok('and is tagged', (await txt('.sheet')).includes('Military Service Completed') && !(await button('Run for Quaestor').count()));
    await button('Become a Senator').click();
    ok('a Senator, with a seat, who can run', await ev(`roleOf(${me}) === 'Senator' && seatsOf(player).some((s) => s.c === ${me})`) && await button('Run for Quaestor').count() === 1 && !(await button('Become a Senator').count()));
    await shot('c-senator');
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('after a refresh too', await ev('JSON.stringify(snapshot())') === saved);
  }

  if (part === 'elections') {
    await go('#campaign/rome', { alone: true });
    await young();
    await ev(`(() => { Object.assign(${me}, { years: 36, career: 'senator', wealth: 4 }); changed(); })()`);
    await sheet('cursor');
    ok('Run for Office is gone', !(await button('Run for Office').count()));
    await button('Run for Quaestor').click();
    const text = await txt('#actionWindow');
    ok('it says when, and how many', text.includes('Next election is Spring, 299 BC and they are held every 5 years. There can be a max of 5 Quaestors in Rome at 1 time. All eligible Senators attempt to run for Quaestor if possible.'), text);
    await pg.locator('#actionWindow select').selectOption('4');
    ok('appeal is shown', (await txt('#actionWindow .answer')).startsWith('His appeal: Influence 9 + Wealth 4 × 2 = 17.'));
    await shot('c-run');
    await pg.locator('#btnGiveOrder').click();
    ok('queued, and paid by him', await ev(`${me}.wealth === 0`) && (await txt('.sheet')).includes('Stand for Quaestor, with 4 Wealth'));
    await ev(`cancelOrder(${me}, ${me}.orders[0])`);
    ok('cancelled, it is paid back', await ev(`${me}.wealth`) === 4);
    await ev(`placeOrder(${me}, { kind: 'run', cost: 3, office: 'aerarii' })`);
    await ev('advanceTurn()');
    ok('he is standing', await ev(`JSON.stringify(game.candidates)`) === '[{"who":"cursor","office":"aerarii","wealth":3}]');
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('after a refresh too', await ev('JSON.stringify(snapshot())') === saved);
    const hold = (influence) => ev(`(() => { ${me}.influence = ${influence}; game.turn = 4; const news = holdElections(); changed(); return news.join(' '); })()`);
    const quaestors = `characters.filter((o) => o.power === player && o.office === 'aerarii')`;
    const eligible = await ev(`characters.filter((o) => o.power === player && mayRun(o)).length`);
    const won = await hold(15);
    ok('five win, he among them', eligible > 5 && await ev(`${quaestors}.length`) === 5 && won.startsWith('Elected Quaestor: ') && await ev(`${me}.office`) === 'aerarii', [eligible, won]);
    ok('for 1 Influence', await ev(`${me}.influence`) === 16);
    ok('but none if he has been one before, or higher', await ev(`PEOPLE.gainFor(${me}, 'aerarii') === 0 && PEOPLE.gainFor(${me}, 'aedile') === 2 && PEOPLE.gainFor(${me}, 'legate') === 0 && PEOPLE.gainFor(${c('tremulus')}, 'prefect') === 0 && PEOPLE.gainFor(${c('tremulus')}, 'censor') === 3`));
    await ev(`(() => { game.candidates = [{ who: 'cursor', office: 'aerarii', wealth: 9 }]; })()`);
    await hold(16);
    ok('winning again brings none', await ev(`${me}.office === 'aerarii' && ${me}.influence === 16`));
    ok('nobody stands any longer', await ev('game.candidates.length') === 0 && await ev('game.turn = 4, nextElection()') === 24);
    ok('the Senate hears of it', await ev(`senateOf(player).log.some((o) => o.text.includes('Elected Quaestor'))`));
    await ev(`(() => { game.candidates = [{ who: 'cursor', office: 'aerarii', wealth: 0 }]; })()`);
    const lost = await hold(0);
    ok('losing costs nothing but the office', await ev(`!${me}.office && ${me}.influence === 0 && ${me}.career === 'senator'`) && /had only \d+ of 100 votes/.test(lost), lost);
    ok('a consul cannot give it away', await ev(`(() => { for (const o of ${quaestors}) PEOPLE.appoint(o, null); return !vacancies(player).some((r) => r.office === 'aerarii'); })()`));
    await ev(`showTab('court')`);
    ok('the Senate page gives the date', (await txt('#senatePage')).includes('The next election for Quaestor is in'));
    await ev(`(() => { game.turn = 23; advanceTurn(); })()`);
    ok('Carthage votes as well', await ev(`EMPIRES.every((p) => { const n = characters.filter((o) => o.power === p && o.office === 'aerarii').length; return n > 1 && n <= 5; })`));
  }
});

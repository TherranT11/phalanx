// A man's career: enlisting, deserting, twelve years in battle, the Senate, elections and the Events page.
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
    ok('not without Wealth', await button('Enlist in Tres Militiae').isDisabled() && !(await button('Run for Office').count()));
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
    ok('he can never enlist again', await ev(`${me}.deserted && !mayEnlist(${me}) && !mayOrder(${me}, 'enlist')`));
    const kept = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('not even after a refresh', await ev('JSON.stringify(snapshot())') === kept && await ev(`${me}.deserted && !mayEnlist(${me})`));
    await ev(`(() => { setJourney(${me}, []); leaveArmy(${me}); })()`);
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
    ok('and is tagged', (await txt('.sheet')).includes('Military Service Completed') && !(await button('Run for Office').count()));
    await button('Become a Senator').click();
    ok('a Senator, with a seat, who can run', await ev(`roleOf(${me}) === 'Senator' && seatsOf(player).some((s) => s.c === ${me})`) && await button('Run for Office').count() === 1 && !(await button('Become a Senator').count()));
    await shot('c-senator');
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('after a refresh too', await ev('JSON.stringify(snapshot())') === saved);
  }

  if (part === 'elections') {
    await go('#campaign/rome', { alone: true });
    await young();
    await ev(`(() => { Object.assign(${me}, { years: 36, career: 'senator', wealth: 4, peak: null, consular: false }); changed(); })()`);
    await sheet('cursor');
    const offices = async () => (await pg.locator('#actionForm .role').count() ? await pg.locator('#actionForm .role span').allInnerTexts() : [await pg.locator('#actionForm p').first().innerText()]).map((t) => t.split('.')[0]).join();
    const cancel = () => pg.evaluate(() => document.getElementById('actionWindow').close());
    /** What each button offers someone who has been `peak`. */
    const offered = async (peak, more = '') => {
      await ev(`(() => { Object.assign(${me}, { peak: ${JSON.stringify(peak)} }); ${more}; changed(); })()`);
      await sheet('cursor');
      if (!(await button('Run for Office').count())) return 'none';
      await button('Run for Office').click();
      const list = await offices();
      await cancel();
      return list + (await button('Run for Consul').count() ? ' + Consul' : '');
    };
    ok('a Senator: Quaestor or Aedile', await offered(null) === 'Quaestor,Aedile', await offered(null));
    ok('one who has been either, a Patrician: Praetor', await offered('aerarii') === 'Praetor' && await offered('aedile') === 'Praetor', await offered('aedile'));
    ok('a Plebeian: Tribune as well', await offered('aerarii', `${me}.lineage = 'Plebeian'`) === 'Tribune of the Plebs,Praetor', await offered('aerarii'));
    ok('one who has been Praetor: Consul', await offered('prefect') === 'Tribune of the Plebs,Praetor + Consul');
    ok('but not before 35', await offered('prefect', `${me}.years = 34`) === 'Tribune of the Plebs,Praetor');
    ok('an older save counts from before there were Tribunes', await offered(3, `Object.assign(${me}, { years: 35, lineage: 'Patrician' })`) === 'Praetor + Consul');
    ok('nobody else can', await ev(`!characters.some((o) => (o.sex === 'f' || o.career !== 'senator' || o.office === 'censor') && (mayRun(o) || mayRunForConsul(o)))`));

    await offered(null);
    await button('Run for Office').click();
    ok('an office must be chosen', await pg.locator('#btnGiveOrder').isDisabled());
    await pg.locator('#actionForm .role input').first().check();
    const text = await txt('#actionWindow');
    ok('it says when, and how many', text.includes('Next election is Spring, 299 BC and they are held every 5 years. There can be a max of 5 in Rome at 1 time. All eligible Senators attempt to run for Quaestor if possible.') && text.includes('+1 Influence'), text);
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
    const won = await hold(15);
    ok('five win, he among them', await ev(`${quaestors}.length`) === 5 && won.includes('Elected Quaestor: ') && await ev(`${me}.office`) === 'aerarii', won);
    ok('for 1 Influence', await ev(`${me}.influence`) === 16);
    ok('but none if he has been one before, or higher', await ev(`PEOPLE.gainFor(${me}, 'aerarii') === 0 && PEOPLE.gainFor(${me}, 'aedile') === 2 && PEOPLE.gainFor(${me}, 'legate') === 0 && PEOPLE.gainFor(${c('tremulus')}, 'prefect') === 0 && PEOPLE.gainFor(${c('tremulus')}, 'censor') === 3`));
    ok('the next is in 5 years', await ev('game.candidates.length') === 0 && await ev(`game.turn = 4, nextElection('aerarii', player)`) === 24);
    ok('the Senate hears of it', await ev(`senateOf(player).log.some((o) => o.text.includes('Elected Quaestor'))`));
    await ev(`(() => { Object.assign(${me}, { office: null, title: '', peak: null }); game.candidates = [{ who: 'cursor', office: 'aerarii', wealth: 0 }]; })()`);
    await ev(`(() => { for (const o of characters.filter((k) => k.power === player && k.career === 'senator' && !k.office && !isOwn(k)).slice(0, 14)) Object.assign(o, { peak: null, consular: false, influence: 9 }); })()`);
    await ev(`ELECTED.find((o) => o.id === 'aerarii').elected = 1`); // so that there are rivals enough
    const lost = await hold(0);
    await ev(`ELECTED.find((o) => o.id === 'aerarii').elected = 5`);
    ok('losing costs nothing', await ev(`!${me}.office && ${me}.influence === 0`) && /had only \d+ of 100 votes/.test(lost), lost);
    ok('a consul can give none of them away', await ev(`(() => { for (const o of characters) if (o.power === player && ELECTED.some((e) => e.id === o.office) && o.office !== 'emperor') PEOPLE.appoint(o, null); return vacancies(player).every((r) => ['censor', 'legate'].includes(r.office)); })()`));
    ok('an office left empty is filled within the year', await ev(`nextElection('prefect', player)`) === 8 && await ev(`(() => { game.turn = 8; holdElections(); return Boolean(holderOf('prefect', player)) && ${quaestors}.length === 5; })()`), await ev(`${quaestors}.length + ' ' + holderOf('prefect', player)?.name + ' ' + characters.filter((o) => o.power === player && o.sex === 'm').map((o) => [o.id, o.office, o.career, o.peak, isOwn(o)].join(':'))`));
    ok('nobody wins two on one day', await ev(`(() => { for (let i = 0; i < 40; i++) { game.turn = 24 + i * 20; holdElections(); if (!EMPIRES.every((p) => (holderOf('prefect', p) || !PEOPLE.hasOffice('prefect', p)) && rulersOf(p).length === 2)) return false; } game.turn = 8; return true; })()`));
    await ev(`showTab('court')`);
    ok('the Senate page gives the dates', /Next elections: Consul in \w+, \d+ BC, Praetor in /.test(await txt('#senatePage')));
  }

  if (part === 'consuls') {
    await go('#campaign/rome', { alone: true });
    await young();
    await ev(`(() => { Object.assign(${me}, { years: 36, career: 'senator', wealth: 9, influence: 20, peak: 'prefect' }); changed(); })()`);
    await sheet('cursor');
    await button('Run for Consul').click();
    ok('every 4 turns, two of them', (await txt('#actionWindow')).includes('Next election is Spring, 299 BC and they are held every 4 turns. There can be a max of 2 in Rome at 1 time. All eligible Senators attempt to run for Consul if possible.') && (await txt('#actionWindow')).includes('He serves for a year. He is then Proconsul for 5 years, and cannot run again until that is over.'), await txt('#actionWindow'));
    await shot('c-consul');
    await pg.locator('#actionWindow select').selectOption('9');
    await pg.locator('#btnGiveOrder').click();
    const before = await ev(`rulersOf(player).filter((o) => o.army).map((o) => [o.id, o.army.id])`);
    await ev(`${me}.wealth = 0`);
    for (let i = 0; i < 4; i++) await ev('advanceTurn()');
    ok('he is elected, with one other', await ev(`rulersOf(player).length === 2 && ${me}.office === 'emperor' && ${me}.title === 'Consul'`), await ev(`rulersOf(player).map((o) => o.id)`));
    ok('those who led armies stay with them as Proconsuls', before.length > 0 && await ev(`${JSON.stringify(before)}.every(([id, army]) => { const o = person(id); return !o || !armyById(army) || (o.office === 'proconsul' && o.army?.id === army); })`), await ev(`${JSON.stringify(before)}.map(([id]) => [id, person(id)?.office, person(id)?.army?.id])`));
    ok('Carthage has two new Suffetes as well', await ev(`rulersOf(EMPIRES.find((p) => p !== player)).length`) === 2);
    const news = [];
    for (let i = 0; i < 3; i++) news.push(await ev(`(() => { advanceTurn(); return document.getElementById('noticeLines').textContent; })()`));
    ok('he is warned as his year ends', news[2].includes('term as Consul ends next season. He is then Proconsul for 5 years, and cannot run again until that is over.') && !news[1].includes('ends next season'), news);
    await ev('advanceTurn()');
    ok('and without running, it is over', await ev(`${me}.office !== 'emperor' && ${me}.consular && rulersOf(player).length === 2`));
    ok('he is Proconsul for five years, and it is announced', await ev(`${me}.office === 'proconsul' && ${me}.title === 'Proconsul' && ${me}.termEnds`) === 28 && (await ev(`game.events.map((e) => e.text).join()`)).includes('Cursor is now Proconsul, until Spring, 293 BC.'), await ev(`[${me}.office, ${me}.termEnds]`));
    await sheet('cursor');
    ok('he can run for nothing', !(await button('Run for Consul').count()) && !(await button('Run for Office').count()) && (await txt('.sheet')).includes('He may run for Consul again after Spring, 293 BC.'), await txt('.sheet'));
    ok('nor be chosen when a consul dies, nor lose the title by Patronage', await ev(`(() => { const o = rulersOf(player)[0]; characters.splice(characters.indexOf(o), 1); ${me}.influence = 20; const [n] = electConsuls(player); return n !== ${me} && n.office === 'emperor' && !canHold(${me}, { office: 'censor' }); })()`));
    await ev('changed()');
    await shot('c-proconsul');
    const cur = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev('JSON.stringify(snapshot())') === cur && await ev(`${me}.termEnds`) === 28);
    ok('he can be given an army, and stays Proconsul', await ev(`(() => { const a = armies.find((k) => k.power === player); for (const o of characters) if (o.army === a) { o.army = null; if (o.office === 'legate') PEOPLE.appoint(o, null); } for (const o of characters) if (o.joining === a) setJourney(o, []); ${me}.army = null; setJourney(${me}, []); const role = { office: 'legate', place: a.id }; if (!vacancies(player).some((r) => r.place === a.id) || !canHold(${me}, role)) return 'no'; Object.assign(${me}, { x: a.x, y: a.y, city: null }); grant(${me}, role); return [${me}.office, ${me}.army === a, characterWith(a) === ${me}, hasCommand(a), canHold(${me}, role)].join(); })()`) === 'proconsul,true,true,true,false');
    const end = await ev(`(() => { game.turn = 24; holdElections(); const before = ${me}.office; game.turn = 28; ${me}.army = null; const news = holdElections().join(' '); return [before, ${me}.office, mayRunForConsul(${me}), news]; })()`);
    ok('after five years it is over, and he can run again', end[0] === 'proconsul' && end[1] === null && end[2] === true && end[3].includes('Lucius Papirius Cursor may run for Consul again.'), end);
    ok('Carthage, with few men, still has someone to tax and to build', await ev(`(() => { const p = EMPIRES.find((o) => o !== player); let without = 0; for (let i = 0; i < 24; i++) { advanceTurn(); if (i > 3 && !(holderOf('aerarii', p) && holderOf('aedile', p))) without += 1; } return without; })()`) <= 4);
    ok('nobody is elected twice running', await ev(`(() => { const last = new Map(); for (let i = 0; i < 30; i++) { game.turn += 4; holdElections(); for (const o of characters.filter((k) => k.office === 'emperor')) { if (last.has(o) && game.turn - last.get(o) <= 20) return [o.name, game.turn]; last.set(o, game.turn); } if (EMPIRES.some((p) => ['prefect:3', 'aedile:5', 'tribune:2', 'aerarii:5'].some((k) => { const [id, n] = k.split(':'); return characters.filter((k) => k.power === p && k.office === id).length > n; }))) return 'too many'; } return 'fine'; })()`) === 'fine');
    // Fifty years of them
    ok('there are always two', await ev(`(() => { for (let i = 0; i < 60; i++) { game.turn += 1; holdElections(); if (EMPIRES.some((p) => rulersOf(p).length !== 2)) return false; } return true; })()`));
    ok('a Tribune is a Plebeian', await ev(`[1, 2].includes(characters.filter((o) => o.office === 'tribune').length) && characters.every((o) => o.office !== 'tribune' || lineageOf(o) === 'Plebeian')`), await ev(`characters.filter((o) => o.office === 'tribune').map((o) => o.name + lineageOf(o))`));
  }

  if (part === 'suffetes') {
    await go('#campaign/carthage', { alone: true });
    ok('no Praetor, Tribune or Proconsul', await ev(`electedIn(player).map((o) => PEOPLE.titleOf(o.id, player)).join()`) === 'Suffete,Market Overseer,Treasurer' && await ev(`!characters.some((o) => o.power === player && ['prefect', 'tribune', 'proconsul'].includes(o.office))`));
    await ev(`(() => { const o = characters.find((k) => k.power === player && !k.office && k.career === 'senator' && canAct(k)); window.who = o.id; game.you = o.id; Object.assign(o, { years: 36, influence: 20, wealth: 9, peak: null, consular: false }); changed(); })()`);
    const him = 'yourself()';
    ok('a senator may be Treasurer or Overseer, but not yet Suffete', await ev(`officesFor(${him}).join() === 'aerarii,aedile' && !mayRunForConsul(${him})`));
    await ev(`(() => { ${him}.peak = 'aerarii'; changed(); })()`);
    ok('and after that Suffete, with nothing between', await ev(`!mayRun(${him}) && mayRunForConsul(${him})`));
    await ev('openSheet(yourself()); showTab("characters")');
    await button('Run for Suffete').click();
    ok('he is told of his rest', (await txt('#actionWindow')).includes('He serves for a year. He cannot run again for 5 years.') && !(await txt('#actionWindow')).includes('Proconsul'), await txt('#actionWindow'));
    await shot('c-suffete');
    await pg.locator('#actionWindow select').selectOption('9');
    await pg.locator('#btnGiveOrder').click();
    for (let i = 0; i < 4; i++) await ev('advanceTurn()');
    ok('elected, he leads no army', await ev(`${him}.title === 'Suffete' && !PEOPLE.leads(${him}) && !dutiesOf(${him}).includes('lead an army')`));
    await ev(`game.turn = 8, holdElections(), changed()`);
    ok('then he is a Senator again, and must wait', await ev(`!${him}.office && roleOf(${him}) === 'Senator' && ${him}.termEnds === 28 && !mayRunForConsul(${him})`) && (await txt('.sheet')).includes('He may run for Suffete again after Spring, 293 BC.'), await txt('.sheet'));
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev('JSON.stringify(snapshot())') === saved);
    ok('five years later he may', await ev(`(() => { game.turn = 28; const news = holdElections().join(' '); return news.includes('may run for Suffete again') && mayRunForConsul(${him}); })()`));
    ok('a Praetor of Carthage in an older save loses the title', await ev(`(() => { const s = snapshot(); s.characters.find((o) => o.id === game.you).office = 'prefect'; resumeFrom(s); loadCampaign(); return !${him}.office; })()`));
  }

  if (part === 'events') {
    await go('#campaign/rome', { alone: true });
    await pg.click('[data-tab="events"]');
    ok('last of the tabs', (await pg.locator('#topBar [data-tab]').allInnerTexts()).slice(-2).join() === 'Diplomacy,Events' && (await txt('#pageTitle')).toLowerCase() === 'events');
    ok('elections to come', (await txt('#eventsPage')).includes('Spring, 299 BC: Election for Consul') && (await txt('#eventsPage')).includes('Nothing has happened yet.'), await txt('#eventsPage'));
    for (let i = 0; i < 4; i++) await ev('advanceTurn()');
    const page = await txt('#eventsPage');
    ok('everything reported, newest first', page.includes('Elected Consul: ') && page.toLowerCase().lastIndexOf('spring, 299 bc | ') < page.toLowerCase().lastIndexOf('summer, 300 bc | ') && await ev('game.events.length > 4'), page.slice(0, 500));
    await shot('c-events');
    const saved = await ev('JSON.stringify(game.events)');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev('JSON.stringify(game.events)') === saved);
    ok('the version is shown', (await txt('#version')) === 'V0.1.3.22');
  }
});

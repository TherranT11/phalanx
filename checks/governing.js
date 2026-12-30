// Governors tax and build, the Praefectus Aerarii collects, and armies merge.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  await go('#campaign/west');
  await ev('UNREST.rollForRevolt = () => 0');
  const v = (name) => `provinceNamed('${name}')`;
  const holder = (office) => `characters.find((c) => c.power === game.player && c.office === '${office}')`;
  const open = async (role, action) => {
    if (await vis('#btnDismiss')) await pg.click('#btnDismiss').catch(() => {});
    await pg.click('#topBar nav >> text=Characters');
    await pg.click(`.roster button:has-text("${role}")`);
    await pg.click('.actions >> text=' + action);
  };
  const turn = async () => { await ev('advanceTurn()'); await wait(1300); };

  if (part === 'tax') {
    await ev(`${v('Italia')}.unrest = 2`);
    const farms = await ev(`farmsOf(${v('Italia')}).length`);
    const purse = await ev(`governorOf(${v('Italia')}).wealth`);
    ok('farms less Unrest', await ev(`taxOf(${v('Italia')})`) === farms - 2, farms);
    ok('estates add, whatever the Unrest', await ev('COURT.tax({ farms: 2, unrest: 5, estates: 3 })') === 3);
    await open('Governor of Italia', 'Tax');
    ok('says what is recovered', (await txt('#actionForm')).startsWith(farms - 2 + ' Wealth in taxation recovered. Skim some of it?') && (await pg.locator('#actionForm input').count()) === 4, await txt('#actionForm'));
    await pg.click('#actionForm .role >> nth=3');
    await pg.click('#btnGiveOrder');
    ok('once a turn', await ev(`giveOrder(governorOf(${v('Italia')}), { kind: 'tax', cost: 0, province: 'Italia', amount: 1, skim: 0 })`).then((t) => t.includes('already being taxed')));
    ok('others may not', await ev(`giveOrder(${holder('legate')}, { kind: 'tax', cost: 0, province: 'Italia', amount: 1, skim: 0 })`).then((t) => t.includes('no authority')));
    ok('the slot does not mention the skim', (await txt('.slots')).includes('Tax Italia for') && !/skim/i.test(await txt('.slots')), await txt('.slots'));
    await turn();
    ok('the rest reaches the province', await ev(`${v('Italia')}.treasury`) === farms - 5);
    ok('the governor keeps 3', await ev(`governorOf(${v('Italia')}).wealth`) === purse + 3);
    ok('recorded, and not told', await ev(`game.skims.some((s) => s.province === 'Italia' && s.amount === 3 && s.turn === 0)`) && !/skim|keeps/i.test(await txt('#notice')), await txt('#notice'));
    ok('Unrest up by 1', await ev(`${v('Italia')}.unrest`) === 3);
    const seen = () => ev(`JSON.stringify([game.skims, game.treasury, provinces.map((p) => [p.treasury, p.estates, p.monuments, p.unrest, farmsOf(p).length]), characters.map((c) => c.wealth)])`);
    const before = await seen();
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('all kept after a refresh', await seen() === before);
    await ev(`${v('Italia')}.unrest = 40`);
    await open('Governor of Italia', 'Tax');
    ok('nothing to take from an angry province', (await txt('#actionForm')).includes('would yield nothing') && await pg.isDisabled('#btnGiveOrder'));
  }

  if (part === 'develop') {
    await open('Governor of Africa', 'Develop');
    ok('too poor for anything', (await pg.locator('#actionForm input:disabled').count()) === 3);
    await pg.keyboard.press('Escape');
    await ev(`${v('Africa')}.treasury = 100; changed()`);
    const had = await ev(`[farmsOf(${v('Africa')}).length, governorOf(${v('Africa')}).influence, game.treasury.west]`);
    await open('Governor of Africa', 'Develop');
    await pg.click('#actionForm .role >> nth=0');
    await pg.click('#btnGiveOrder');
    ok('a farm costs the province 40', await ev(`${v('Africa')}.treasury`) === 60 && await ev('game.treasury.west') === had[2]);
    await pg.click('.slots >> text=Cancel');
    ok('cancel refunds the province', await ev(`${v('Africa')}.treasury`) === 100);
    const build = (work, cost) => ev(`giveOrder(governorOf(${v('Africa')}), { kind: 'develop', cost: ${cost}, province: 'Africa', work: '${work}' })`);
    await build('farm', 40);
    await build('estate', 10);
    await turn();
    ok('both built', await ev(`farmsOf(${v('Africa')}).length === ${had[0] + 1} && ${v('Africa')}.estates === 1 && ${v('Africa')}.treasury === 50`));
    ok('the farm stands on open ground of its own', await ev(`(() => { const f = farms.at(-1); return provinceAt(f) === ${v('Africa')} && !ground.problemAt(f) && farms.every((o) => o === f || Math.hypot(o.x - f.x, o.y - f.y) > 8); })()`));
    ok('an estate adds 1 to taxes', await ev(`taxOf(${v('Africa')})`) === had[0] + 2);
    await build('farm', 40);
    await build('monument', 6);
    await turn();
    ok('a monument gives 1 Influence', await ev(`governorOf(${v('Africa')}).influence`) === had[1] + 1 && await ev(`${v('Africa')}.monuments`) === 1);
    await ev(`${v('Africa')}.treasury = 90; changed()`);
    ok('no third farm', (await build('farm', 40)).includes('no room') && await ev(`${v('Africa')}.treasury`) === 90);
    await ev(`select({ province: ${v('Africa')} })`);
    await pg.click('#topBar nav >> text=Map');
    ok('province card lists it all', /Treasury \| 90 Wealth \| Tax yields \| \d+ Wealth \| Built \| 1 estate, 1 monument/.test(await txt('#provinceCard')), await txt('#provinceCard'));
    const count = await ev('farms.length');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('built farms survive a refresh', await ev('farms.length') === count);
    await go('#campaign/east');
    ok('and stay out of a new game', await ev('farms.length') === count - 2);
  }

  if (part === 'remit') {
    await ev(`UNREST.growth = () => 0; for (const n of ['Italia', 'Galliae', 'Africa']) provinceNamed(n).treasury = 20; changed()`);
    await open('Praefectus Aerarii', 'Remit');
    for (const n of ['Italia', 'Galliae', 'Africa']) await pg.click(`#actionForm .role:has-text("${n}")`);
    ok('no more than three', (await pg.locator('#actionForm input:disabled').count()) === 6);
    await pg.click('#btnGiveOrder');
    const was = await ev('game.treasury.west');
    await turn();
    ok('the first governor is asked', await vis('#requestWindow') && (await txt('#requestText')).includes('Your treasury holds 20 Wealth'), await txt('#requestText'));
    await pg.keyboard.press('Escape');
    await pg.keyboard.press('Escape');
    ok('it must be answered', await vis('#requestWindow'));
    await shot('h-request');
    await pg.selectOption('#requestAmount', '5');
    await pg.click('#btnAnswer');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('the others still wait after a refresh', await vis('#requestWindow') && await ev('game.requests.length') === 2);
    await pg.selectOption('#requestAmount', '0');
    await pg.click('#btnAnswer');
    await pg.click('#btnAnswer');
    ok('each sends what was chosen', !(await vis('#requestWindow')) && await ev('game.treasury.west') === was + 3 + 25 && (await ev(`['Italia', 'Galliae', 'Africa'].map((n) => provinceNamed(n).treasury).sort((a, b) => a - b).join()`)) === '0,15,20', await ev('game.treasury.west'));
    await pg.click('#topBar nav >> text=Treasury');
    ok('Treasury page lists provinces', (await pg.locator('#treasuryPage tr').count()) === 10);
    // The other empire does it by itself
    for (let i = 0; i < 6; i++) await turn();
    ok('the East taxes and remits too', await ev(`provinces.some((p) => p.power.id === 'east' && p.treasury > 0) && game.treasury.east > 125`), await ev('game.treasury'));
  }

  if (part === 'merge') {
    const army = (id) => `armies.find((a) => a.id === '${id}')`;
    await ev(`select({ army: ${army('west-III')} })`);
    ok('nobody near, nothing to merge', (await pg.locator('#armyMerges button').count()) === 0);
    await ev(`(() => { const a = ${army('west-II')}, b = ${army('west-I')}; Object.assign(b, { x: a.x + 14, y: a.y }); for (const c of charactersWith(b)) Object.assign(c, { x: b.x, y: b.y }); Object.assign(characterWith(a), { office: 'legate', command: 3 }); Object.assign(characterWith(b), { command: 7 }); select({ army: a }); })()`);
    const was = await ev(`(() => { const a = ${army('west-II')}, b = ${army('west-I')}; return { legions: a.legions + b.legions, men: a.men + b.men, food: a.food + b.food, lesser: characterWith(a).id, greater: characterWith(b).id }; })()`);
    await shot('h-merge1');
    await pg.click('#armyMerges button');
    ok('one army, under the greater', await ev(`(() => { const b = ${army('west-I')}; return !${army('west-II')} && b.legions === ${was.legions} && b.men === ${was.men} && b.food === ${was.food} && characterWith(b).id === '${was.greater}' && picked.army === b; })()`));
    const lesser = `characters.find((c) => c.id === '${was.lesser}')`;
    ok('the lesser stands apart on open ground', await ev(`(() => { const c = ${lesser}, b = ${army('west-I')}, d = Math.hypot(c.x - b.x, c.y - b.y); return !c.army && !c.city && c.office === 'legate' && d > 15 && d < 60 && !ground.problemAt(c) && canAct(c); })()`));
    await wait(200);
    await shot('h-merge2');
    const before = await ev(`JSON.stringify([${lesser}.x, ${army('west-I')}.legions, armies.length])`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev(`JSON.stringify([${lesser}.x, ${army('west-I')}.legions, armies.length])`) === before);
    const at = await ev(`${lesser}.x`);
    await ev(`select({ character: ${lesser} }); orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Lugdunum') })`);
    await turn();
    ok('and is free to move', await ev(`${lesser}.x`) !== at);
    ok('foes cannot merge', await ev(`(() => { const a = ${army('west-I')}, e = ${army('east-I')}; Object.assign(e, { x: a.x + 5, y: a.y }); return armiesToMerge(a).length === 0; })()`));
  }
});

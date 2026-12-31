// Relations with the peoples beyond the frontiers: war, raids and settling.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  await go('#campaign/west');
  await ev('UNREST.rollForRevolt = () => 0');
  const tribe = (id) => `TRIBES.find((t) => t.id === '${id}')`;
  const army = (id) => `armies.find((a) => a.id === '${id}')`;
  const calm = () => ev('for (const t of TRIBES) for (const p of CAMPAIGN.powers.filter((o) => o.playable)) setLevel(t, p, 3)');
  const turn = async () => { await ev('advanceTurn()'); await wait(1200); };

  if (part === 'page') {
    await pg.click('#topBar nav >> text=Diplomacy');
    ok('Conflicts is now Diplomacy', (await txt('#pageTitle')) === 'Diplomacy' && !(await txt('#topBar')).includes('Conflicts'));
    ok('every people, worst first', (await pg.locator('#peopleRows tr').count()) === 17 && /^(Picts|Scotti|Saxons)/i.test(await txt('#peopleRows')), (await txt('#peopleRows')).slice(0, 200));
    ok('seven levels explained', (await pg.locator('#levelKey .relation').allTextContents()).join() === 'War,Open Raids,Aggressive,Neutral,Warm,Conciliatory,Allied');
    await shot('m-page');
    const names = async () => (await pg.locator('#peopleRows .people').allTextContents()).join();
    const counts = async () => (await pg.locator('.count b').allTextContents()).join();
    ok('counted', await counts() === '0,3,1,7', await counts());
    await pg.click('#peopleFilters >> text=Neighbors only');
    ok('neighbors only', !(await names()).includes('Huns') && (await names()).includes('Picts'), await names());
    await pg.click('#peopleFilters >> text=Eastern threats');
    ok('threats to the other empire', (await names()).startsWith('Goths') && (await names()).includes('Huns') && !(await names()).includes('Picts'), await names());
    await pg.click('#levelKey button:has-text("Conciliatory")');
    ok('filter by the key', await names() === 'Marcomanni' && (await txt('#peopleShown')).toLowerCase() === 'known peoples (1 of 17)', await names());
    await pg.click('#btnClearLevel');
    await pg.click('#peopleFilters >> text=All (17)');
    await pg.type('#peopleSearch', 'pannonia');
    ok('search by province', (await names()).split(',').sort().join() === 'Gepids,Goths,Marcomanni,Vandals', await names());
    await pg.fill('#peopleSearch', 'zzz');
    ok('nothing found', (await txt('#peopleRows')) === 'No peoples match.');
    await pg.fill('#peopleSearch', '');
    ok('log opens with how things stand', (await txt('#diplomacyLog')).includes('Raiding your provinces: Picts, Scotti, Saxons'), await txt('#diplomacyLog'));
    const bad = await ev(`TRIBES.filter((t) => ['west', 'east'].some((id) => t.relations[id].near.some((n) => provinceNamed(n)?.power.id !== id) || ([0, 1, 5].includes(t.relations[id].level) && !t.relations[id].near.length))).map((t) => t.id)`);
    ok('each borders real provinces of that empire', !bad.length, bad);
    for (const w of [1100, 1920]) {
      await pg.setViewportSize({ width: w, height: 800 });
      ok('fits at ' + w, await pg.evaluate(() => { const p = document.querySelector('#page'); return p.scrollWidth <= p.clientWidth; }));
    }
    await pg.click('#topBar nav >> text=Map');
    await ev(`select({ province: provinceAt(project(8.3, 51.4)) })`);
    ok('shown on their land too', (await txt('#provinceCard')).includes('Relations | Aggressive'), await txt('#provinceCard'));
    // Kept, and older saves are given them
    await ev(`setLevel(${tribe('franci')}, game.player, 4); changed()`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev(`levelOf(${tribe('franci')}, game.player) === 4`));
    await ev(`(() => { const s = snapshot(); delete s.relations; delete s.petitions; resumeFrom(s); loadCampaign(); changed(); })()`);
    ok('older saves start as in 395', await ev(`levelOf(${tribe('franci')}, game.player) === 2 && levelOf(${tribe('gothi')}, CAMPAIGN.powers[1]) === 0`));
  }

  if (part === 'raids') {
    await calm();
    await ev(`game.treasury.east = 0; UNREST.settle = () => {}; setLevel(${tribe('blemmyes')}, CAMPAIGN.powers[1], 1); setLevel(${tribe('picti')}, game.player, 1)`);
    const odds = await ev(`(() => { let n = 0; for (let i = 0; i < 6000; i++) n += rollRaids().filter((r) => r.tribe.id === 'picti').length; return n / 6000; })()`);
    ok('1D6: a 5 or 6 succeeds', Math.abs(odds - 1 / 3) < 0.03, odds);
    await ev('DIPLOMACY.raidSucceeds = () => true');
    const before = await ev(`provinceNamed('Britanniae').unrest`);
    await turn();
    ok('adds 2 Unrest in Britain', await ev(`provinceNamed('Britanniae').unrest`) === before + 2 && (await txt('#notice')).includes('The Picts raid Britanniae. Unrest there is now ' + (before + 2)), await txt('#notice'));
    ok('the other empire suffers as well, unreported', await ev(`provinceNamed('Aegyptus').unrest`) >= 1 && await ev(`DIPLOMACY.raidUnrest(provinceNamed('Aegyptus'))`) === 1 && !(await txt('#notice')).includes('Aegyptus'));
    await ev(`setLevel(${tribe('picti')}, game.player, 3); setLevel(${tribe('scotti')}, game.player, 0)`);
    ok('those at war march, and do not raid', await ev(`!rollRaids().some((r) => r.tribe.id === 'scotti') && Boolean(ground.findRoute(${army('scotti-1')}, ${army('west-IV')}))`));
  }

  if (part === 'war') {
    await calm();
    await ev('EMPIRE_BATTLE.RULES.meet = 25');
    // Neutral hosts and Roman armies pass each other by
    const put = (id, lon, lat, legions) => ev(`(() => { const a = ${army(id)}; Object.assign(a, { ...project(${lon}, ${lat}), legions: ${legions}, men: ${legions * 1000}, food: 60, route: [], stops: [], target: null }); for (const c of charactersWith(a)) Object.assign(c, { x: a.x, y: a.y }); })()`);
    await put('west-II', 8.1, 51.3, 60);
    await turn();
    ok('a neutral people lets an army pass', await ev(`!game.battle && Boolean(${army('franci-1')}) && Boolean(${army('west-II')})`));
    await ev(`(() => { const f = ${army('franci-1')}; select({ army: ${army('west-II')} }); orderMarch(f, f); })()`);
    ok('warned what it will cost', (await txt('#armyHint')).includes('not at war with the Franks') && (await txt('#armyHint')).includes('5 Morale'), await txt('#armyHint'));
    const morale = await ev('game.sides.west.morale');
    await ev('advanceTurn()');
    await wait(1400);
    ok('attacking them is war', await ev(`Boolean(game.battle) && levelOf(${tribe('franci')}, game.player) === 0`));
    ok('and costs 5 Morale if not declared', await ev('game.sides.west.morale') === morale - 5 && await ev(`game.battle.side[game.battle.player].morale`) === morale - 5);
    if (await vis('#btnPass')) await pg.click('#btnPass');
    await pg.click('#btnLeaveBattle');
    ok('said, and beaten they sue for peace', /Franks are now at war with you/.test(await txt('#notice')) && /Franks sue for peace/.test(await txt('#notice')) && await ev(`levelOf(${tribe('franci')}, game.player) === 3`), await txt('#notice'));
    // Declaring it: no attack that turn, but the next, and no 5 Morale
    await put('west-I', 10.2, 48.9, 60);
    await ev(`(() => { game.sides.west.morale = 15; const f = ${army('alamanni-1')}, a = ${army('west-I')}; Object.assign(f, { x: a.x + 10, y: a.y, post: { x: a.x + 10, y: a.y } }); giveOrder(rulerOf(game.player), envoyOrder(f.power, 'war')); select({ army: a }); orderMarch(f, f); })()`);
    ok('told to wait', (await txt('#armyHint')).includes('until the turn after'), await txt('#armyHint'));
    ok('held back that turn, even beside them', await ev(`(() => { const a = ${army('west-I')}, f = ${army('alamanni-1')}; setLevel(f.power, game.player, 0); game.relations.alamanni.west.declared = turn; f.target = null; const now = willPass(a, f); game.turn += 1; const next = willPass(a, f); game.turn -= 1; setLevel(f.power, game.player, 3); return now && !next; })()`));
    await ev(`EMPIRE_BATTLE.RULES.meet = -1`);
    await turn();
    await ev(`EMPIRE_BATTLE.RULES.meet = 25`);
    await turn();
    ok('then they fight, for the 1 Morale it took to declare', await ev(`Boolean(game.battle) && game.sides.west.morale`) === 14 && await ev(`Object.values(game.battle.armies).some((a) => a.id === 'alamanni-1')`), await ev('game.sides.west.morale'));
    if (await vis('#btnPass')) await pg.click('#btnPass');
    await pg.click('#btnLeaveBattle');
    // A people at war comes looking for a fight
    await ev(`setLevel(${tribe('marcomanni')}, game.player, 0)`);
    let n = 0;
    while (n < 6 && !(await ev('Boolean(game.battle)'))) { await turn(); n++; }
    ok('a host at war enters Roman land and attacks', await ev(`game.battle?.armies.attacker.id === 'marcomanni-1' && game.battle.armies.defender.power === game.player && provinceAt(game.battle.armies.defender)?.power === game.player`), n);
    await shot('m-war');
    // The two empires fight only when ordered to
    await go('#campaign/west');
    await calm();
    await ev(`EMPIRE_BATTLE.RULES.meet = 25; (() => { const w = ${army('west-III')}, e = ${army('east-III')}; Object.assign(w, { x: e.x - 15, y: e.y, route: [], stops: [], target: null }); for (const c of charactersWith(w)) Object.assign(c, { x: w.x, y: w.y }); })()`);
    await turn();
    ok('the empires pass each other by', await ev(`!game.battle && Boolean(${army('west-III')}) && Boolean(${army('east-III')})`));
    await ev(`select({ army: ${army('west-III')} }); orderMarch(${army('east-III')}, ${army('east-III')})`);
    ok('warned of that as well', (await txt('#armyHint')).includes('not at war with the Eastern Roman Empire') && (await txt('#armyHint')).includes('5 Morale'), await txt('#armyHint'));
    const spirits = await ev('game.sides.west.morale');
    await turn();
    ok('unless ordered to attack', await ev(`game.battle?.armies.defender.id === 'east-III'`));
    ok('which costs 5 Morale', await ev('game.sides.west.morale') === spirits - 5);
    const cost = (foe) => ev(`(() => { const a = ${army('west-I')}, f = ${foe}; const was = game.sides.west.morale = 15; a.target = f; const line = takeOffence(a, f); a.target = null; return [was - game.sides.west.morale, line]; })()`);
    const parthia = await cost(`armies.find((a) => a.power.id === 'parthia')`);
    ok('Parthia too', parthia[0] === 5 && parthia[1].includes('Attacking the Parthian Empire'), parthia);
    const rebels = await cost(`makeRebels(provinceNamed('Italia'), 1, provinceNamed('Italia').capital)`);
    ok('but not rebels', rebels[0] === 0 && rebels[1] === null, rebels);
    // The computer's empire defends itself against one
    await go('#campaign/west');
    await calm();
    ok('hosts march from the first turn', await ev(`(() => { const h = ${army('gothi-1')}; setLevel(${tribe('gothi')}, CAMPAIGN.powers[1], 0); game.turn = 0; directArmies(); return h.route.length > 0; })()`));
    await ev(`(() => { const a = ${army('east-II')}, h = ${army('gothi-1')}; setLevel(${tribe('gothi')}, a.power, 0); const f = farmsOf(provinceAt(a)).find((o) => ground.findRoute(a, o) && Math.hypot(o.x - a.x, o.y - a.y) > 26); Object.assign(h, { x: f.x, y: f.y }); directArmies(); })()`);
    ok('the other empire attacks invaders', await ev(`${army('east-II')}.target === ${army('gothi-1')} && ${army('gothi-1')}.target?.power.id === 'east'`));
  }

  const people = (id) => `game.relations.${id}.west`;

  if (part === 'bribe') {
    await calm();
    await ev(`setLevel(${tribe('saxones')}, game.player, 1); setLevel(${tribe('franci')}, game.player, 0); setLevel(${tribe('alamanni')}, game.player, 2); game.treasury.west = 25; changed()`);
    const prices = await ev(`(() => { const s = []; for (let i = 0; i < 3000; i++) s.push(DIPLOMACY.bribeAsked()); return [Math.min(...s), Math.max(...s)].join(); })()`);
    ok('they ask for 1D20', prices === '1,20', prices);
    const open = async () => {
      await pg.click('#topBar nav >> text=Characters');
      await pg.click('.roster tr:has-text("Regent")');
      await pg.click('.actions >> text=Offer Bribe');
    };
    await open();
    ok('only those at War or raiding', (await pg.locator('#actionForm .role').allInnerTexts()).map((t) => t.split(',')[0]).sort().join() === 'Franks,Saxons', await txt('#actionForm'));
    ok('no price until asked', await pg.isDisabled('#btnGiveOrder'));
    await pg.click('#actionForm .role:has-text("Saxons")');
    await pg.click('#actionForm button:has-text("Offer Bribe")');
    const said = await txt('#actionForm .answer');
    const cost = Number(said.match(/wants (\d+) Wealth/)[1]);
    ok('they come back with a price', cost >= 1 && cost <= 20 && said.startsWith('Hadugat'), said);
    await shot('n-bribe');
    await pg.click('#btnCancelAction');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    await ev('UNREST.rollForRevolt = () => 0; DIPLOMACY.raidSucceeds = () => false; EMPIRE_BATTLE.RULES.meet = -1');
    await open();
    await pg.click('#actionForm .role:has-text("Saxons")');
    await pg.click('#actionForm button:has-text("Offer Bribe")');
    ok('and keep to it all turn', (await txt('#actionForm .answer')).includes('wants ' + cost + ' Wealth'));
    await pg.click('#btnGiveOrder');
    ok('paid, in a slot', await ev('game.treasury.west') === 25 - cost && (await txt('.slots')).includes('Bribe the Saxons with ' + cost + ' Wealth'), await txt('.slots'));
    ok('not twice', await ev(`giveOrder(rulerOf(game.player), { kind: 'bribe', cost: 1, tribe: 'saxones' })`) === 'They cannot be bribed now.');
    await turn();
    ok('relations up by 1', await ev(`levelOf(${tribe('saxones')}, game.player)`) === 2 && /The Saxons take \d+ Wealth\. Relations are now Aggressive, until/.test(await txt('#notice')), await txt('#notice'));
    ok('for 1D30 turns', await ev(`${people('saxones')}.bribe.until >= 1 && ${people('saxones')}.bribe.until <= 30`));
    await ev(`setLevel(${tribe('saxones')}, game.player, 1)`);
    ok('no second bribe meanwhile', !(await ev(`bribable(game.player).some((t) => t.id === 'saxones')`)));
    await ev(`setLevel(${tribe('saxones')}, game.player, 2); ${people('saxones')}.bribe.until = turn + 1; changed()`);
    await pg.click('#topBar nav >> text=Diplomacy');
    ok('listed on the page', (await txt('#peopleRows')).includes('Bribed until'));
    await turn();
    ok('then they fall back, and can be bribed again', await ev(`levelOf(${tribe('saxones')}, game.player) === 1 && bribable(game.player).some((t) => t.id === 'saxones')`) && (await txt('#notice')).includes('The bribe paid to the Saxons is spent'), await txt('#notice'));
    await ev(`(() => { const t = ${tribe('franci')}; ${people('franci')}.bribe = { until: turn + 1, falls: false }; setLevel(t, game.player, 3); })()`);
    await turn();
    ok('nothing falls if they were attacked since', await ev(`levelOf(${tribe('franci')}, game.player) === 3 && !${people('franci')}.bribe`));
    // The other emperor bribes too
    ok('the other empire bribes as well', await ev(`(() => { const east = CAMPAIGN.powers[1]; game.treasury.east = 400; setLevel(${tribe('gothi')}, east, 0); for (let i = 0; i < 60; i++) { game.turn += 1; rivalsAct(); if (rulerOf(east).orders.some((o) => o.kind === 'bribe')) return true; characters.forEach((c) => { c.orders = []; }); } return false; })()`));
  }

  if (part === 'allies') {
    await calm();
    const ally = (home = 'Pannonia') => ev(`(() => { setLevel(${tribe('marcomanni')}, game.player, 6); Object.assign(${people('marcomanni')}, { home: '${home}', due: turn + 1, call: null }); changed(); })()`);
    const level = () => ev(`levelOf(${tribe('marcomanni')}, game.player)`);
    await ally();
    const owed = await ev(`payFor(${tribe('marcomanni')})`);
    ok('1 Wealth for each legion', owed === await ev(`${army('marcomanni-1')}.legions`), owed);
    await pg.click('#topBar nav >> text=Diplomacy');
    ok('terms on the page', new RegExp('Settled in Pannonia\\. ' + owed + ' Wealth due Summer, 395').test(await txt('#diplomacyPage')), (await txt('#diplomacyPage')).slice(-900));
    await shot('n-allies');
    await pg.click('#topBar nav >> text=Map');
    await ev('game.treasury.west = 20');
    await turn();
    ok('paid from the treasury, and next in a year', await ev('game.treasury.west') === 20 - owed && await level() === 6 && await ev(`${people('marcomanni')}.due === turn + 4`), await txt('#notice'));
    await ev(`${people('marcomanni')}.due = turn + 1; game.treasury.west = owed0`.replace('owed0', owed - 1));
    await turn();
    ok('miss one and relations drop by 1', await level() === 5 && await ev('game.treasury.west') === owed - 1 && (await txt('#notice')).includes('cannot pay the Marcomanni'), await txt('#notice'));
    ok('settled already, they do not ask again', await ev(`(() => { ${people('marcomanni')}.ask = turn; hearPetitions(); return game.petitions.length === 0; })()`));
    await ev(`${people('marcomanni')}.due = turn + 1; game.treasury.west = 50`);
    await turn();
    ok('pay again and they rise by 1', await level() === 6, await txt('#notice'));

    // Their host takes the player's orders
    const host = army('marcomanni-1');
    await ev(`for (const o of armies) if (o.power === game.player) { Object.assign(o, project(-5, 40)); for (const c of charactersWith(o)) Object.assign(c, { x: o.x, y: o.y }); }`);
    await ev(`${people('marcomanni')}.due = 999; UNREST.growth = () => 0; Object.assign(${host}, { legions: 40, men: 40000 }); select({ army: ${host} })`);
    const box = await txt('#armyCard');
    ok('its box is an army of yours', box.includes('Marcomanni, your ally') && box.includes('Right-click the map') && box.includes('Legions | 40') && !box.includes('Food'), box);
    ok('its commander\'s cards are shown', await vis('#hand') && (await txt('#handOwner')).startsWith('Tudric'), await txt('#hand'));
    await shot('n-host');
    const was = await ev(`[${host}.x, ${host}.y]`);
    await ev(`orderMarch(project(16.5, 47))`);
    ok('it takes orders to march', await ev(`${host}.stops.length > 0`) && await vis('#btnHalt'));
    await turn();
    ok('and marches', await ev(`Math.hypot(${host}.x - ${was[0]}, ${host}.y - ${was[1]}) > 5`));
    while (await ev(`${host}.stops.length > 0`)) await turn();
    await turn();
    ok('then stays where it was sent', await ev(`provinceAt(${host}).name === 'Pannonia'`));
    await ev(`(() => { const v = provinceNamed('Italia'), a = ${host}; EMPIRE_BATTLE.RULES.meet = 25; const r = makeRebels(v, 1, farmsOf(v).find((f) => ground.findRoute(a, f))); armies.push(r); select({ army: a }); orderMarch(r, r); })()`);
    let n = 0;
    while (n < 10 && !(await ev('Boolean(game.battle)'))) { await turn(); n++; }
    ok('you fight its battles', await ev(`game.battle?.armies[game.battle.player]?.id === 'marcomanni-1'`), n);
    ok('and see its strength', !(await txt('#combatants')).includes('Unknown'), await txt('#combatants'));
    if (await vis('#btnPass')) await pg.click('#btnPass');
    await pg.click('#btnLeaveBattle');
    ok('it beats the rebels', await ev(`!rebelsIn(provinceNamed('Italia')) && Boolean(${host})`));
    // Orders go by courier, from the Emperor or Regent
    await ev(`(() => { const a = ${host}; Object.assign(a, project(17.5, 48.8)); for (const c of charactersWith(a)) Object.assign(c, { x: a.x, y: a.y }); })()`);
    await ev(`COURT.RULES.ordersByCourier = true; select({ army: ${host} }); orderMarch(project(16.5, 47))`);
    ok('a courier takes its orders', await ev(`courierTo(${host})?.power === 'west' && !${host}.stops.length`) && (await txt('#armyCourier')).includes('A courier brings orders'), await txt('#armyCard'));
    await ev(`setLevel(${tribe('marcomanni')}, game.player, 5)`);
    n = 0;
    while (n < 8 && await ev('game.couriers.some((k) => !k.arrived)')) { await turn(); n++; }
    ok('ignored once they are allies no longer', await ev(`!isYours(${host})`) && (await txt('#notice')).includes('no longer takes your orders'), await txt('#notice'));
    await ev(`COURT.RULES.ordersByCourier = false; setLevel(${tribe('marcomanni')}, game.player, 6); setLevel(${tribe('franci')}, game.player, 3); game.sides.west.morale = 15`);
    ok('attacking with it breaks the peace as well', await ev(`(() => { const h = ${host}, f = ${army('franci-1')}; h.target = f; const line = takeOffence(h, f); h.target = null; return levelOf(f.power, game.player) === 0 && game.sides.west.morale === 10 && line.includes('5 Morale'); })()`));
    ok('it never fights your own armies', await ev(`willPass(${host}, ${army('west-III')})`));
    ok('settled in one empire, they do not settle in the other', await ev(`(() => { const t = ${tribe('vandali')}; game.relations.vandali.east.home = 'Dacia'; setLevel(t, game.player, 5); return envoyProblem(t, 'foederati').includes('settled in the Eastern'); })()`));
    // The map shows where they live
    await ev(`Object.assign(cam, { ...project(17, 45.5), scale: 1.6 }); select(); changed()`);
    ok('part of the province is theirs', await ev(`settlementsNow().some((s) => s.tribe.id === 'marcomanni' && s.province.name === 'Pannonia')`));
    const share = await ev(`(() => { const s = settlementsNow().find((o) => o.tribe.id === 'marcomanni'); let all = 0, theirs = 0; for (let i = 0; i < 90; i++) for (let j = 0; j < 90; j++) { const p = { x: s.at.x - 450 + i * 10, y: s.at.y - 450 + j * 10 }; if (provinceAt(p) !== s.province) continue; all++; if (hitTest.isPointInPath(s.path, p.x, p.y)) theirs++; } return theirs / all; })()`);
    ok('about a third of it', share > 0.25 && share < 0.45, share);
    await wait(500);
    await shot('n-settled');
    await ev(`select({ province: provinceNamed('Pannonia') })`);
    ok('named in its box', (await txt('#provinceCard')).includes('Settled by | Marcomanni'), await txt('#provinceCard'));

    // War with settled allies
    await ev(`(() => { const h = ${army('marcomanni-1')}; const a = ${army('west-III')}; provinceNamed('Pannonia').unrest = 3; a.target = h; const news = takeOffence(a, h); a.target = null; game.told = news; })()`);
    ok('at war, the settled revolt', await level() === 0 && await ev(`rebelsIn(provinceNamed('Pannonia'))?.legions >= 1 && provinceNamed('Pannonia').unrest === 0 && !${people('marcomanni')}.home && game.told.includes('settled in Pannonia rise in revolt')`), await ev('game.told'));
    const had = await ev(`rebelsIn(provinceNamed('Pannonia')).legions`);
    ok('or join a revolt already there', await ev(`raiseRevolt(provinceNamed('Pannonia'), 3).legions`) === had + 3 && await ev(`armies.filter((a) => a.rising?.name === 'Pannonia').length`) === 1);
    await ev('changed()');
    ok('and the map is theirs no more', await ev(`!settlementsNow().some((s) => s.tribe.id === 'marcomanni')`));
    ok('peoples pass each other', await ev(`willPass(${army('gothi-1')}, ${army('gepidae-1')})`));
  }

  if (part === 'envoys') {
    await calm();
    await ev('game.treasury.west = 100; changed()');
    await pg.click('#topBar nav >> text=Diplomacy');
    const open = (name) => pg.click('#peopleRows tr:has-text("' + name + '") button');
    const errand = (name) => pg.locator('#envoyActions button:has-text("' + name + '")');
    const level = (id) => ev(`levelOf(${tribe(id)}, game.player)`);
    await open('Franks');
    ok('a window for each people', (await txt('#envoyWindow')).includes('Marcomer') && await errand('Propose Truce').isDisabled() && await errand('Offer Foederati').isDisabled() && await errand('Send Gift').isEnabled(), await txt('#envoyWindow'));
    await shot('n-envoy');
    const left = async () => (await txt('#envoyMission')).match(/has (\d) left/)?.[1];
    const slots = () => ev('rulerOf(game.player).orders.length');
    ok('says what it takes', await left() === '2', await txt('#envoyMission'));
    await errand('Send Gift').click();
    ok('a gift takes an action and 15 Wealth, and waits for the turn', await slots() === 1 && await level('franci') === 3 && await ev('game.treasury.west') === 85 && (await txt('#envoyMission')).includes('Gift to the Franks'), await txt('#envoyMission'));
    ok('one envoy to a people each turn', await errand('Send Gift').isDisabled() && await errand('Declare War').isDisabled() && (await txt('#envoyActions')).includes('already being sent'));
    await shot('n-envoy-sent');
    await pg.click('#envoyMission button');
    ok('cancelled, it is refunded', await slots() === 0 && await ev('game.treasury.west') === 100 && await left() === '2');
    await errand('Send Gift').click();
    await pg.click('#btnCloseEnvoy');
    await open('Alamanni');
    await errand('Declare War').click();
    ok('war costs an action and 1 Morale', await slots() === 2 && await ev('game.sides.west.morale') === 14 && await level('alamanni') === 3);
    await pg.click('#envoyMission button');
    ok('its Morale is refunded too', await ev('game.sides.west.morale') === 15);
    await errand('Declare War').click();
    await pg.click('#btnCloseEnvoy');
    await open('Moors');
    ok('no third action', await errand('Send Gift').isDisabled() && (await txt('#envoyActions')).includes('no action left'), await txt('#envoyActions'));
    await pg.click('#btnCloseEnvoy');
    await pg.click('#topBar nav >> text=Characters');
    await pg.click('.roster tr:has-text("Regent")');
    ok('listed in the action slots', (await txt('.slots')).includes('Envoy: Gift to the Franks') && (await txt('.slots')).includes('Envoy: Declare war on the Alamanni'), await txt('.slots'));
    await turn();
    ok('they arrive as the turn begins', await level('franci') === 4 && await level('alamanni') === 0);
    ok('and it is told', /Franks accept your gift/.test(await txt('#notice')) && /You declare war on the Alamanni/.test(await txt('#notice')) && /Alamanni march to attack/.test(await txt('#notice')), await txt('#notice'));
    const send = async (id, what) => { await ev(`giveOrder(rulerOf(game.player), envoyOrder(${tribe(id)}, '${what}'))`); await turn(); };
    await ev(`setLevel(${tribe('alamanni')}, game.player, 3); game.sides.west.morale = 15`);
    const due = await ev('turn');
    await send('franci', 'foederati');
    ok('foederati: allied and settled for 1 Morale', await level('franci') === 6 && await ev(`${people('franci')}.home === 'Galliae' && ${people('franci')}.due === ${due + 4} && game.sides.west.morale === 14 && game.sides.west.settlers.length === 10`), await txt('#notice'));
    await ev(`setLevel(${tribe('hunni')}, game.player, 5); changed()`);
    await pg.click('#topBar nav >> text=Diplomacy');
    await open('Franks');
    ok('no more to give an ally', await errand('Send Gift').isDisabled() && await errand('Offer Foederati').isDisabled());
    await pg.click('#btnCloseEnvoy');
    await open('Huns');
    ok('nowhere to settle the far away', await errand('Send Gift').isDisabled() && (await txt('#envoyActions')).includes('no governor in a province near them'));
    await pg.keyboard.press('Escape');
    ok('Escape closes it', !(await vis('#envoyWindow')));
    await ev(`setLevel(${tribe('alamanni')}, game.player, 0); ${people('alamanni')}.bribe = { until: 99, falls: true }; game.treasury.west = 60`);
    await send('alamanni', 'truce');
    ok('truce: 25 Wealth, Neutral, and a bribe no longer matters', await level('alamanni') === 3 && await ev(`game.treasury.west === 35 && ${people('alamanni')}.bribe.falls === false`), await txt('#notice'));
    // Things can change before an envoy sets out
    await ev(`giveOrder(rulerOf(game.player), envoyOrder(${tribe('franci')}, 'war')); setLevel(${tribe('franci')}, game.player, 0)`);
    await turn();
    ok('one no longer needed is refunded', await ev('game.sides.west.morale') === 14 && (await txt('#notice')).includes('turned back'), await txt('#notice'));
    await ev('game.treasury.west = 14; changed()');
    await open('Saxons');
    ok('no gift without the money', await errand('Send Gift').isDisabled() && (await txt('#envoyActions')).includes('cannot afford'));
    await pg.click('#btnCloseEnvoy');
    const log = (await txt('#diplomacyLog'));
    ok('all in the log, newest first', log.indexOf('truce is signed') < log.indexOf('Franks settle in Galliae') && log.indexOf('Franks settle') < log.indexOf('A gift of 15 Wealth goes to the Franks'), log);
    await ev(`game.treasury.west = 50; giveOrder(rulerOf(game.player), envoyOrder(${tribe('saxones')}, 'gift'))`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    await ev('UNREST.rollForRevolt = () => 0; DIPLOMACY.raidSucceeds = () => false; COURT.RULES.ordersByCourier = false; EMPIRE_BATTLE.RULES.meet = -1');
    await pg.click('#topBar nav >> text=Diplomacy');
    ok('the log and the envoy are kept', (await txt('#diplomacyLog')).includes('Franks settle in Galliae') && await slots() === 1);
    // A bribe and an envoy never go to the same people in one turn
    await ev(`rulerOf(game.player).orders = []; setLevel(${tribe('saxones')}, game.player, 1); ${people('saxones')}.bribe = null; giveOrder(rulerOf(game.player), { kind: 'bribe', cost: 10, tribe: 'saxones' })`);
    await open('Saxons');
    ok('no truce while a bribe is on its way', await errand('Propose Truce').isDisabled() && (await txt('#envoyMission')).includes('Bribe the Saxons'));
    await pg.click('#envoyMission button');
    await errand('Propose Truce').click();
    ok('and no bribe while a truce is', await ev(`giveOrder(rulerOf(game.player), { kind: 'bribe', cost: 1, tribe: 'saxones' })`) === 'They cannot be bribed now.');
    await pg.click('#btnCloseEnvoy');
    // War: they come at once
    await ev(`for (const t of TRIBES) setLevel(t, game.player, 3); rulerOf(game.player).orders = []; EMPIRE_BATTLE.RULES.meet = 25; giveOrder(rulerOf(game.player), envoyOrder(${tribe('alamanni')}, 'war'))`);
    let n = 0;
    while (n < 5 && !(await ev('Boolean(game.battle)'))) { await turn(); n++; }
    ok('and those at war attack', await ev(`game.battle?.armies.attacker.id === 'alamanni-1'`), n);
    await go('#campaign/west');
    await calm();
    // Leaving the game with the window open
    await pg.click('#topBar nav >> text=Diplomacy');
    await open('Franks');
    await ev(`window.location.hash = ''`);
    await wait(400);
    ok('the window closes on leaving the game', !(await vis('#envoyWindow')) && await ev(`game.screen === 'home'`));
    // Declaring war on those settled inside the empire
    await go('#campaign/west');
    await calm();
    await ev(`Object.assign(${people('franci')}, { home: 'Galliae', due: 9 }); EMPIRE_BATTLE.RULES.meet = -1; giveOrder(rulerOf(game.player), envoyOrder(${tribe('franci')}, 'war')); advanceTurn()`);
    ok('settled peoples revolt', await ev(`Boolean(rebelsIn(provinceNamed('Galliae')))`));
    // An ordinary game as the East: the Goths attack on the first turn
    await go('#campaign/east');
    await ev('EMPIRE_BATTLE.RULES.meet = 25; UNREST.rollForRevolt = () => 0');
    await turn();
    ok('the Goths attack the East on turn 1', await ev(`game.battle?.armies.attacker.id === 'gothi-1' && game.battle.armies.defender.power === game.player`));
    ok('East sees Western threats', await ev(`(() => { fillDiplomacyPage(); return document.querySelector('#peopleFilters').textContent.includes('Western threats'); })()`));
  }

  if (part === 'settle') {
    await calm();
    const asks = await ev(`(() => { const s = new Set(); for (let i = 0; i < 2000; i++) { setLevel(${tribe('marcomanni')}, game.player, 5); s.add(game.relations.marcomanni.west.ask - turn); } return [Math.min(...s), Math.max(...s), s.size]; })()`);
    ok('they ask every 1D20 turns', asks.join() === '1,20,20', asks);
    await ev('game.relations.marcomanni.west.ask = turn + 1; changed()');
    await turn();
    ok('the governor is asked', await vis('#petitionWindow') && (await txt('#petitionText')).includes('Tudric, King of the Marcomanni, has asked to migrate into Pannonia.') && (await txt('#petitionText')).startsWith('Governor ' + await ev(`governorOf(provinceNamed('Pannonia')).name`)), await txt('#petitionText'));
    await pg.keyboard.press('Escape');
    await pg.keyboard.press('Escape');
    await wait(100);
    ok('and must answer', await vis('#petitionWindow'));
    await shot('m-petition');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('still asked after a refresh', await vis('#petitionWindow'));
    await pg.click('#petitionWindow button[value=no]');
    ok('refusing changes nothing', !(await vis('#petitionWindow')) && await ev(`levelOf(${tribe('marcomanni')}, game.player) === 5 && game.relations.marcomanni.west.ask > turn && !game.sides.west.settlers.length`), await txt('#notice'));
    await ev(`game.petitions.push({ tribe: 'marcomanni', province: 'Pannonia' }); changed()`);
    const people = await ev('characters.length');
    await pg.click('#petitionWindow button[value=yes]');
    ok('welcomed: relations up by 1', await ev(`levelOf(${tribe('marcomanni')}, game.player)`) === 6, await txt('#notice'));
    ok('five 5s, three 6s and two 7s', (await ev('game.sides.west.settlers.join()')) === '5,5,5,5,5,6,6,6,7,7');
    const young = await ev(`characters.slice(${people}).map((c) => [c.name, c.sex, PEOPLE.ageOf(c, turn).years, c.city?.name, c.heritage, c.power.id])`);
    ok('1D6 people of 20 in the capital', young.length >= 1 && young.length <= 6 && young.every((c) => c[2] === 20 && c[3] === 'Sirmium' && c[4] === 'Half Roman, half Marcomanni' && c[5] === 'west'), young);
    ok('half women, half men', Math.abs(young.filter((c) => c[1] === 'f').length - young.filter((c) => c[1] === 'm').length) <= 1);
    await pg.click('#topBar nav >> text=Characters');
    await pg.click(`.roster tr:has-text("${young[0][0]}")`);
    ok('listed, with their lineage', (await txt('.sheet')).includes('Lineage | Half Roman, half Marcomanni'), await txt('.sheet'));
    await shot('m-settler');
    const all = () => ev('JSON.stringify([characters.map((c) => [c.id, c.name, c.sex, c.years, c.command, c.influence, c.wealth, c.heritage, c.city?.name]), game.sides.west, game.relations])');
    const before = await all();
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('all kept after a refresh', await all() === before);
    // The new cards turn up in hands, once each
    const drawn = await ev(`(() => { const c = characterWith(${army('west-I')}); c.command = 60; let n = 0; while (drawFor(c)) if (++n > 200) break; return [cardsOf(c).hand.filter((v) => v > 5).join(), game.sides.west.settlers.length, cardsOf(c).hand.length]; })()`);
    ok('commanders draw them', drawn.join('|') === '6,6,6,7,7|0|60', drawn);
    const mix = await ev(`(() => { let n = 0; for (let i = 0; i < 400; i++) { const c = { command: 10, power: game.player, cards: BATTLE.newCards(5) }; game.sides.west.settlers = DIPLOMACY.RULES.cards.slice(); drawFor(c); n += 10 - game.sides.west.settlers.length; } return n / 400; })()`);
    ok('shuffled in with the rest', mix > 0.1 && mix < 0.28, mix);
    await ev(`(() => { game.sides.west.settlers = []; const c = characterWith(${army('west-I')}); c.command = 9; cardsOf(c).hand = [1, 3, 5, 6, 7]; select({ army: ${army('west-I')} }); })()`);
    await pg.click('#topBar nav >> text=Map');
    await pg.mouse.move(750, 880);
    await wait(400);
    await shot('m-cards');
    ok('named', (await txt('#handCards')).includes('Warband') && (await txt('#handCards')).includes('Wild Charge'));
  }
});

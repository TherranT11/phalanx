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
    ok('every people, worst first', (await pg.locator('#diplomacyPage tr').count()) === 18 && /^People.*\| Picts\t|Scotti\t|Saxons\t/.test(await txt('#diplomacyPage')), (await txt('#diplomacyPage')).slice(0, 200));
    ok('seven levels explained', (await pg.locator('.levels dt').allInnerTexts()).join() === 'War,Open Raids,Aggressive,Neutral,Warm,Conciliatory,Allied');
    await shot('m-page');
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
    await ev(`UNREST.settle = () => {}; setLevel(${tribe('blemmyes')}, CAMPAIGN.powers[1], 1); setLevel(${tribe('picti')}, game.player, 1)`);
    const odds = await ev(`(() => { let n = 0; for (let i = 0; i < 6000; i++) n += rollRaids().filter((r) => r.tribe.id === 'picti').length; return n / 6000; })()`);
    ok('1D6: a 5 or 6 succeeds', Math.abs(odds - 1 / 3) < 0.03, odds);
    await ev('DIPLOMACY.raidSucceeds = () => true');
    const before = await ev(`provinceNamed('Britanniae').unrest`);
    await turn();
    ok('adds 1 Unrest', await ev(`provinceNamed('Britanniae').unrest`) === before + 1 && (await txt('#notice')).includes('The Picts raid Britanniae. Unrest there is now ' + (before + 1)), await txt('#notice'));
    ok('the other empire suffers as well, unreported', await ev(`provinceNamed('Aegyptus').unrest`) >= 1 && !(await txt('#notice')).includes('Aegyptus'));
    await ev(`setLevel(${tribe('picti')}, game.player, 3); setLevel(${tribe('scotti')}, game.player, 0)`);
    ok('at war across the sea, they raid', await ev(`rollRaids().some((r) => r.tribe.id === 'scotti')`));
  }

  if (part === 'war') {
    await calm();
    await ev('EMPIRE_BATTLE.RULES.meet = 25');
    // Neutral hosts and Roman armies pass each other by
    const put = (id, lon, lat, legions) => ev(`(() => { const a = ${army(id)}; Object.assign(a, { ...project(${lon}, ${lat}), legions: ${legions}, men: ${legions * 1000}, food: 60, route: [], stops: [], target: null }); for (const c of charactersWith(a)) Object.assign(c, { x: a.x, y: a.y }); })()`);
    await put('west-II', 8.1, 51.3, 60);
    await turn();
    ok('a neutral people lets an army pass', await ev(`!game.battle && Boolean(${army('franci-1')}) && Boolean(${army('west-II')})`));
    await ev(`(() => { const f = ${army('franci-1')}; select({ army: ${army('west-II')} }); orderMarch(f, f); advanceTurn(); })()`);
    await wait(1400);
    ok('attacking them is war', await ev(`Boolean(game.battle) && levelOf(${tribe('franci')}, game.player) === 0`));
    if (await vis('#btnPass')) await pg.click('#btnPass');
    await pg.click('#btnLeaveBattle');
    ok('said, and beaten they sue for peace', /Franks are now at war with you/.test(await txt('#notice')) && /Franks sue for peace/.test(await txt('#notice')) && await ev(`levelOf(${tribe('franci')}, game.player) === 3`), await txt('#notice'));
    // A people at war comes looking for a fight
    await ev(`setLevel(${tribe('marcomanni')}, game.player, 0)`);
    let n = 0;
    while (n < 6 && !(await ev('Boolean(game.battle)'))) { await turn(); n++; }
    ok('a host at war enters Roman land and attacks', await ev(`game.battle?.armies.attacker.id === 'marcomanni-1' && game.battle.armies.defender.power === game.player && provinceAt(game.battle.armies.defender)?.power === game.player`), n);
    await shot('m-war');
    // The computer's empire defends itself against one
    await go('#campaign/west');
    await calm();
    ok('hosts wait two turns before marching to war', await ev(`(() => { const h = ${army('gothi-1')}; setLevel(${tribe('gothi')}, CAMPAIGN.powers[1], 0); game.turn = 0; directArmies(); const early = h.route.length; game.turn = 2; directArmies(); return !early && h.route.length > 0; })()`));
    await ev(`(() => { const a = ${army('east-II')}, h = ${army('gothi-1')}; setLevel(${tribe('gothi')}, a.power, 0); const f = farmsOf(provinceAt(a)).find((o) => ground.findRoute(a, o) && Math.hypot(o.x - a.x, o.y - a.y) > 26); Object.assign(h, { x: f.x, y: f.y }); directArmies(); })()`);
    ok('the other empire attacks invaders', await ev(`${army('east-II')}.target === ${army('gothi-1')} && ${army('gothi-1')}.target?.power.id === 'east'`));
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
    await pg.click(`.roster button:has-text("${young[0][0]}")`);
    ok('listed, with their descent', (await txt('.sheet')).includes('Descent | Half Roman, half Marcomanni'), await txt('.sheet'));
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

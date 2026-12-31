/* The Advance Turn button, watching the marches, and the map's filter.
 * Parts: idle, march, filter */
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, vis, wait, shot, go }) => {
  if (part === 'idle') {
    await go('#campaign/rome', { alone: true });
    await ev(`(() => { game.you = 'corvus'; for (const c of characters) c.orders = []; changed(); })()`);
    const name = await ev('yourself().name');
    await pg.click('#btnTurn');
    ok('asks while you have actions', (await txt('#idleWindow')).includes('You have 2 Actions remaining with ' + name + ' still. |') && /still\. \| Proceed\?/.test(await txt('#idleWindow')), await txt('#idleWindow'));
    await shot('turn-idle');
    await pg.click('#btnGoBack');
    ok('going back changes nothing', !(await vis('#idleWindow')) && await ev('turn') === 0);
    await ev(`yourself().orders.push({ kind: 'done', cost: 0, done: true, what: 'Something' })`);
    await pg.click('#btnTurn');
    ok('counts what is left', (await txt('#idleWindow')).includes('You have 1 Action remaining with ' + name + ' still.'), await txt('#idleWindow'));
    await pg.click('#btnProceed');
    if (await vis('#btnSkip')) await pg.click('#btnSkip');
    ok('proceeding ends the turn', await ev('turn') === 1);
    await ev(`(() => { for (const c of characters.filter((o) => kinship(o))) c.orders = [1, 2].map(() => ({ kind: 'done', cost: 0, done: true, what: 'Something' })); })()`);
    await pg.click('#btnTurn');
    ok('does not ask with none left', !(await vis('#idleWindow')));
  }

  if (part === 'march') {
    await pg.emulateMedia({ reducedMotion: 'reduce' }); // it plays even so
    await go('#campaign/rome');
    await ev(`(() => { const a = armyById('rome-II'), goal = standingRoomNear(DATA.cities.find((c) => c.name === 'Roma')); select({ army: a }); orderMarch(goal); window.from = { x: a.x, y: a.y }; showTab('events'); })()`);
    const saved = await ev(`sessionStorage.getItem('phalanx-campaign-4-rome')`);
    await pg.click('#btnTurn');
    ok('the map comes up, with Skip', await vis('#btnSkip') && await vis('#legend') && await ev('turn') === 0);
    const at = () => ev(`(() => { const p = armyPoint(armyById('rome-II')); return Math.hypot(p.x - window.from.x, p.y - window.from.y); })()`);
    const seen = [];
    for (let i = 0; i < 4; i++) {
      seen.push(await at());
      await wait(500);
    }
    ok('it moves along bit by bit', seen.every((d, i) => !i || d > seen[i - 1]) && seen[0] < seen[3] / 3, seen);
    await shot('turn-march');
    ok('nothing can be ordered or saved meanwhile', await ev(`(() => { const a = armyById('rome-II'), was = a.route.length; orderMarch(standingRoomNear(DATA.cities.find((c) => c.name === 'Capua'))); changed(); return a.route.length === was && marching !== null; })()`) &&
      await ev(`sessionStorage.getItem('phalanx-campaign-4-rome')`) === saved && await pg.evaluate(() => document.querySelector('#topBar').inert));
    await pg.waitForFunction(() => window.PHALANX.game.turn === 1);
    ok('then the turn ends, on the page you were on', !(await vis('#btnSkip')) && await vis('#eventsPage') && await pg.evaluate(() => !document.querySelector('#topBar').inert));
    await ev(`(() => { showTab('map'); select({ army: armyById('rome-II') }); orderMarch(standingRoomNear(DATA.cities.find((c) => c.name === 'Capua'))); })()`);
    await pg.click('#btnTurn');
    await pg.keyboard.press('Enter');
    ok('Skip ends it at once', await ev('turn') === 2 && await ev('marching') === null);

    // A battle waits until the armies have met
    await ev(`(() => { BATTLE.RULES.meet = 25; const a = armyById('rome-II'), t = tribeNamed('samnites'); setLevel(t, player, 0); Object.assign(a, standingRoomNear(DATA.cities.find((c) => c.name === 'Capua'))); select({ army: a }); orderMarch(hostOf(t), hostOf(t)); })()`);
    await pg.click('#btnTurn');
    await wait(200);
    ok('both armies are there to see', await vis('#btnSkip') && !(await vis('#battle')) && await ev(`Boolean(armyById('rome-II') && hostOf(tribeNamed('samnites')))`));
    await pg.click('#btnSkip');
    ok('and then they fight', await vis('#battle'));

    await go('#campaign/east', { alone: true });
    await go('#campaign/rome');
    await ev(`(() => { select({ army: armyById('rome-II') }); orderMarch(standingRoomNear(DATA.cities.find((c) => c.name === 'Roma'))); })()`);
    const t = await ev('turn');
    await pg.click('#btnTurn');
    await pg.evaluate(() => { window.location.hash = ''; });
    await wait(300);
    ok('leaving in the middle is safe', !(await vis('#btnSkip')) && await ev('marching') === null);
    await pg.evaluate(() => { window.location.hash = 'campaign/rome'; });
    await wait(500);
    ok('and the turn is still to come', await ev('turn') === t && await pg.evaluate(() => !document.querySelector('#topBar').inert));
  }

  if (part === 'filter') {
    await go('#campaign/rome', { alone: true });
    await ev(`(() => { [['samnites', 0], ['umbri', 1], ['etrusci', 2], ['picentes', 5], ['tarentini', 4]].forEach(([id, n]) => setLevel(tribeNamed(id), player, n)); game.annals.showing = []; changed(); })()`);
    ok('by faction at first', (await txt('#legend')) === 'Roman Republic (yours) | Carthage | Frontier peoples' && (await txt('#mapFilter')) === 'Filter by | FACTIONS | RELATIONS'.replace('FACTIONS', 'Factions').replace('RELATIONS', 'Relations'), await txt('#mapFilter'));
    await shot('filter-factions');
    const pixel = () => ev(`(() => { const p = toScreen(project(14.1, 41.62)); return [...ctx.getImageData(p.x * viewport.dpr, p.y * viewport.dpr, 1, 1).data].slice(0, 3).join(); })()`);
    await wait(300);
    const before = await pixel();
    await pg.click('[data-view="relations"]');
    await wait(500);
    ok('the legend counts each relation', /^Roman Republic \(yours\) \| War \(1\) \| Open Raids \(1\) \| Aggressive \(1\) \| Neutral \(\d+\) \| Warm \(1\) \| Conciliatory \(1\) \| Carthage$/.test(await txt('#legend')), await txt('#legend'));
    ok('the land changes color', await pixel() !== before);
    ok('so do banners', await ev(`toneOf(tribeNamed('samnites')).banner === DIPLOMACY.LEVELS[0].mapColour && toneOf(player) !== TONES[player.tone]`));
    await shot('filter-relations');
    const war = await pixel();
    await ev(`(setLevel(tribeNamed('samnites'), player, 5), changed())`);
    await wait(500);
    ok('and it keeps up', await pixel() !== war && /Conciliatory \(2\)/.test(await txt('#legend')));
    await pg.click('[data-view="factions"]');
    await wait(500);
    ok('and back', await pixel() === before);
    await ev(`select({ army: armyById('rome-II') })`);
    const clear = await pg.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      return box('#mapFilter').bottom <= box('#version').top + 2 && box('#hand').right <= box('#mapFilter').left && box('#hand').left >= box('#legend').right;
    });
    ok('clear of the hand and the version', clear);
  }
});

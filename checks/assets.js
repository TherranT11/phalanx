// Assets: dealing them out, what they bring in, raids, selling and inheriting; and the top bar.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  await go('#campaign/rome', { alone: true });
  await ev(`(() => { UNREST.rollForRevolt = () => 0; game.you = 'cursor'; changed(); })()`);

  if (part === 'deal') {
    ok('30 in each province of Rome, all named differently', await ev(`(() => { const own = provincesOf(player); return own.length > 3 && game.assets.length === 30 * own.length && own.every((v) => new Set(assetsIn(v).map((a) => a.name)).size === 30); })()`));
    ok('ten of each kind', await ev(`['quarry', 'farm', 'estate'].every((k) => assetsIn(provincesOf(player)[0]).filter((a) => a.kind === k).length === 10)`));
    ok('at 3 to 8 Wealth, with a description', await ev(`game.assets.every((a) => a.price >= 3 && a.price <= 8 && a.about.length > 10)`));
    ok('one for every Patrician, and nobody else', await ev(`characters.every((o) => assetsOf(o).length === (o.power === player && lineageOf(o) === 'Patrician' ? 1 : 0))`));
    ok('62 Romans', await ev(`characters.filter((o) => o.power === player).length`) === 62, await ev(`characters.filter((o) => o.power === player).length`));
    ok('all of whose relations are mutual', await ev(`characters.every((o) => o.relationships.every(([id, r]) => { const k = characters.find((p) => p.id === id); return k && k.relationships.some(([i, s]) => i === o.id && s === { Child: 'Parent', Parent: 'Child' }[r] || i === o.id && s === r); }))`), await ev(`characters.flatMap((o) => o.relationships.filter(([id]) => !characters.find((p) => p.id === id)?.relationships.some(([i]) => i === o.id)).map(([id]) => o.id + '-' + id)).join()`));
    ok('lineage and career under your name', (await txt('#faction')) === 'ROMAN REPUBLIC | LUCIUS PAPIRIUS CURSOR | Patrician | Senator' || /Patrician \| (Senator|Legate|Quaestor|Aedile|Praetor)$/i.test(await txt('#faction')), await txt('#faction'));
    await ev(`select({ province: provincesOf(player)[0] })`);
    ok('counted in the province’s box', /Assets \| 30 \(\d+ owned\)/.test(await txt('#provinceCard')), await txt('#provinceCard'));
    await shot('as-map');
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('the same after a refresh', await ev('JSON.stringify(snapshot())') === saved);
    await ev(`(() => { const s = snapshot(); delete s.assets; for (const o of s.characters) { delete o.command; delete o.peak; delete o.career; } resumeFrom(s); loadCampaign(); changed(); })()`);
    ok('an older game is given them', await ev(`game.assets.length === 30 * provincesOf(player).length && assetsOf(${c('cursor')}).length === 1`));
    ok('Command gained outlasts a refresh', await ev(`(() => { ${c('cursor')}.command = 9; resumeFrom(snapshot()); loadCampaign(); return ${c('cursor')}.command; })()`) === 9);
    await go('#campaign/west', { alone: true });
    await ev(`(() => { openSheet(yourself() || characters[0]); showTab('characters'); })()`);
    ok('none in the Empire', await ev('game.assets.length') === 0 && !(await txt('.sheet')).includes('Assets'));
  }

  if (part === 'yield') {
    /** Leave Cursor with one of a kind, and nothing else owned. */
    const own = (kind) => ev(`(() => { for (const a of game.assets) a.owner = null; const a = game.assets.find((o) => o.kind === '${kind}'); a.owner = 'cursor'; a.price = 7; a.since = game.turn; ${c('cursor')}.wealth = 0; })()`);
    const after = (turns, die = 0.99) => ev(`(() => { const random = Math.random; Math.random = () => ${die}; const v = provinceNamed(game.assets.find((a) => a.owner).province); const was = v.store; const news = []; for (let i = 0; i < ${turns}; i++) { game.turn += 1; news.push(...tendAssets([])); } Math.random = random; return JSON.stringify([${c('cursor')}.wealth, v.store - was, news.length]); })()`);
    await own('estate');
    ok('an estate: nothing in 3 turns, 5 on the 4th', await after(3) === '[0,0,0]' && await after(1) === '[5,0,1]');
    await own('farm');
    ok('a farm: 1 and grain on the 3rd', await after(2) === '[0,0,0]' && await after(1) === '[1,2,1]');
    await own('quarry');
    ok('a quarry: up to 5 on the 10th', await after(9) === '[0,0,0]' && await after(1) === '[5,0,1]');
    await own('quarry');
    ok('and at least 1', await after(10, 0) === '[1,0,1]');
    const raid = (die) => ev(`(() => { const random = Math.random; Math.random = () => (${die} - 0.5) / 6; const a = game.assets.find((o) => o.owner); const n = game.assets.length; a.since = game.turn; const news = tendAssets([{ tribe: TRIBES[0], province: provinceNamed(a.province) }]); Math.random = random; return (n - game.assets.length) + news.join(); })()`);
    ok('raiders spare it on 4', await raid(4) === '0');
    ok('and destroy it on 5', /^1The .* destroy the Lapicidinae .*ae in .*, which was Lucius Papirius Cursor’s\.$/.test(await raid(5)));
    // Selling
    await own('estate');
    await ev(`(() => { openSheet(${c('cursor')}); changed(); showTab('characters'); })()`);
    const sheet = await txt('.sheet');
    ok('listed on his sheet', /ASSETS \| Villa \w+a \| Estate · \w+ · 5 Wealth every 4 turns \| .+\. \| Sell/i.test(sheet), sheet);
    await pg.locator('.assets li').scrollIntoViewIfNeeded();
    await shot('as-sheet');
    await pg.locator('.assets .btn').click();
    await pg.locator('#btnGiveOrder').click();
    ok('sold for its price', !(await vis('#actionWindow')) && await ev(`${c('cursor')}.wealth === 7 && !assetsOf(${c('cursor')}).length && game.assets.length > 100`));
    // Inheriting
    await own('estate');
    await ev(`(() => { ${c('papiria')}.relationships = [['cursor', 'Parent']]; game.you = 'papiria'; characters.splice(characters.indexOf(${c('cursor')}), 1); })()`);
    ok('a child inherits', (await ev(`tendAssets([]).join()`)).startsWith('Papiria inherits the Villa') && await ev(`assetsOf(${c('papiria')}).length`) === 1);
  }
});

/* Population, hunger, Unrest, revolts, and the Emperor joining an army.
 * Parts: hunger, revolt, join */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  await go('#campaign/east');
  const province = (name) => `provinces.find((v) => v.name === '${name}')`;
  const armyId = (id) => `armies.find((a) => a.id === '${id}')`;
  // Makes every die roll come up as `n` on a D6 until undone.
  const fixDice = (n) => ev(`window.realRandom ??= Math.random; Math.random = () => ${(n - 0.5) / 6}`);
  const freeDice = () => ev('Math.random = window.realRandom');
  const onArmy = (id) =>
    ev(`(() => { const b = armyBox(${armyId(id)}); return { x: b.p.x, y: b.y + b.h * 0.6 }; })()`);

  if (part === 'hunger') {
    ok('every city has people', await ev('DATA.cities.every((c) => c.population > 0)'));
    ok(
      'a province holds the people of its cities',
      await ev('provinces.every((v) => v.cities.includes(v.capital) && v.population > 0 && v.population === v.cities.reduce((n, c) => n + c.population, 0))'),
      await ev(`${province('Thracia')}.cities.map((c) => c.name)`)
    );
    ok('no city is in two provinces', await ev('new Set(provinces.flatMap((v) => v.cities)).size === provinces.flatMap((v) => v.cities).length'));
    ok('new farms are on legal ground', await ev('farms.every((f) => !ground.problemAt(f) && provinceAt(f) === f.province)'));

    await ev(`select({ province: ${province('Libya')} })`);
    ok('province box', /People \| 45,000 .*Eats \| 1 grain a season .*Unrest \| 0 \| The people are calm/.test(await txt('#provinceCard')), await txt('#provinceCard'));
    const before = await ev(`${province('Libya')}.store`);
    await ev('advanceTurn()');
    ok('people eat from the store', (await ev(`${province('Libya')}.store`)) === before - 1);

    await ev(`${province('Libya')}.store = 0; advanceTurn; select({ province: ${province('Libya')} })`);
    ok('warns when short', await vis('#provinceNeedNote') && (await txt('#provinceNeedNote')).includes('Not enough'));
    await fixDice(6);
    await ev('advanceTurn()');
    ok('not fed: +1 Unrest', (await txt('#provinceUnrest')) === '1', await txt('#provinceCard'));
    ok('reported', (await txt('#notice')).includes('Libya (1)'), await txt('#notice'));
    await ev(`${province('Libya')}.store = 50; advanceTurn()`);
    ok('fed again: Unrest falls', (await txt('#provinceUnrest')) === '0');
    await ev(`${province('Libya')}.store = 0.5; ${province('Libya')}.unrest = 2; advanceTurn()`);
    ok('partly fed still counts as hungry', (await txt('#provinceUnrest')) === '3');
    await freeDice();
    await ev(`select({ city: DATA.cities.find((c) => c.name === 'Alexandria') })`);
    ok('city box shows people', (await txt('#cityCard')).includes('People | 300,000'), await txt('#cityCard'));
    await ev(`select({ province: ${province('Persis')} })`);
    ok('Parthian store stays hidden', (await txt('#provinceStore')) === 'Unknown' && !(await vis('#provinceNeedNote')), await txt('#provinceCard'));
  }

  if (part === 'revolt') {
    const odds = await ev(`[0, 1, 2, 4, 7, 9].map((unrest) => [unrest, UNREST.revoltOn({ unrest }, false), UNREST.revoltOn({ unrest }, true)])`);
    ok('roll below Unrest revolts; an army shifts it by 1', JSON.stringify(odds) === '[[0,0,0],[1,0,0],[2,1,0],[4,3,2],[7,6,5],[9,6,6]]', odds);
    const share = await ev(`(() => { let n = 0; for (let i = 0; i < 30000; i++) if (UNREST.rollForRevolt({ unrest: 4 }, false)) n++; return n / 30000; })()`);
    ok('Unrest 4 revolts half the time', Math.abs(share - 0.5) < 0.02, share);
    const sizes = await ev(`(() => { const s = new Set(); for (let i = 0; i < 3000; i++) s.add(UNREST.rollForRevolt({ unrest: 9 }, false)); return [...s].sort((a, b) => a - b); })()`);
    ok('revolts raise 1 to 10 legions', sizes.join() === '1,2,3,4,5,6,7,8,9,10', sizes);
    ok('two armies count once', await ev(`(() => { const v = ${province('Thracia')}; return isGuarded(v) && UNREST.revoltOn({ unrest: 4 }, isGuarded(v)) === 2; })()`));

    await ev(`${province('Asiana')}.unrest = 9; ${province('Asiana')}.store = 0; select({ province: ${province('Asiana')} })`);
    ok('box warns', (await txt('#provinceOdds')).includes('Revolt is certain'), await txt('#provinceOdds'));
    await ev('advanceTurn()');
    const rebels = `rebelsIn(${province('Asiana')})`;
    ok('revolt rises in the province', await ev(`provinceAt(${rebels}) === ${province('Asiana')} && !ground.problemAt(${rebels})`));
    ok('reported', /Revolt in Asiana! \d+ legions? ha/.test(await txt('#notice')), await txt('#notice'));
    ok('box shows it', (await txt('#provinceOdds')).includes('In revolt'), await txt('#provinceOdds'));

    const track = [];
    for (let i = 0; i < 12; i++) {
      const was = await ev(`[${rebels}.legions, ${rebels}.x]`);
      await ev('advanceTurn()');
      track.push(await ev(`[${rebels}.legions - ${was[0]}, ${rebels}.x !== ${was[1]}, provinceAt(${rebels}) === ${province('Asiana')}, armies.filter((a) => a.rising === ${province('Asiana')}).length]`));
    }
    ok('gains 1 to 3 legions a turn', track.every(([n]) => n >= 1 && n <= 3) && new Set(track.map((t) => t[0])).size > 1, track.map((t) => t[0]));
    ok('moves about, never leaving', track.filter((t) => t[1]).length >= 8 && track.every((t) => t[2]));
    ok('one rebel force a province', track.every((t) => t[3] === 1));
    ok('gaining on every rebel force keeps to its province', await ev('armies.filter((a) => a.rising).every((a) => provinceAt(a) === a.rising)'), await ev('armies.filter((a) => a.rising).map((a) => a.name)'));

    await wait(1300);
    await ev(`(() => { const r = ${rebels}; Object.assign(cam, { x: r.x, y: r.y, scale: minScale() * 3 }); clampCamera(); select(); })()`);
    const q = await onArmy('rebels-Asiana');
    await pg.mouse.click(q.x, q.y);
    ok('rebel box', /Rebels of Asiana .*Side \| Rebels \| Commander \| \w+, Rebel Leader \| Legions \| \d+/.test(await txt('#armyCard')) && !/Food|march/i.test(await txt('#armyCard')), await txt('#armyCard'));
    await wait(400);
    await shot('u1');
    await pg.mouse.click(q.x + 60, q.y + 30, { button: 'right' });
    ok('cannot be ordered', await ev(`${rebels}.stops.length === 0`));
    const saved = await ev(`JSON.stringify([${rebels}.x, ${rebels}.legions, provinces.map((v) => v.unrest)])`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('refresh keeps rebels and Unrest', (await ev(`JSON.stringify([${rebels}.x, ${rebels}.legions, provinces.map((v) => v.unrest)])`)) === saved);
    await pg.goBack().catch(() => {});
    // Saves made before these rules existed still open
    await go('#campaign/east');
    await ev(`(() => { const k = 'phalanx-campaign-4-east', s = JSON.parse(sessionStorage.getItem(k)) || null; if (s) { delete s.unrest; delete s.rebels; for (const c of s.characters) { delete c.army; delete c.joining; } sessionStorage.setItem(k, JSON.stringify(s)); } })()`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(500);
    ok('older saves still open', await ev('provinces.every((v) => v.unrest === 0) && armies.length === 35 && turn > 0'), await ev('turn'));
  }

  if (part === 'join') {
    await ev('select({ character: characters[0] })');
    ok('no joining from the city, 90 km away', (await pg.locator('#characterJoins button').count()) === 0);
    await ev(`orderTravel(null, { army: ${armyId('east-I')} })`);
    ok('must travel there', await ev('!characters[0].army && characters[0].stops.length > 0'), await txt('#characterAction'));
    await ev(`Object.assign(${armyId('east-I')}, { x: characters[0].x - 5, y: characters[0].y }); cancelTravel(characters[0])`);
    ok('offers an army right beside him', (await txt('#characterJoins')) === 'Join Imperial Army', await txt('#characterCard'));
    await pg.click('#characterJoins button');
    ok('off the map, with the army', await ev('!onRoad(characters[0]) && characters[0].army.id === "east-I"') && (await txt('#characterPlace')) === 'With the Imperial Army', await txt('#characterCard'));
    let q = await onArmy('east-I');
    await pg.mouse.click(q.x, q.y);
    ok('army shows its new commander', (await txt('#armyCommander')) === 'Emperor Arcadius', await txt('#armyCard'));
    await shot('u2');
    await ev('orderMarch(project(31.5, 40.2)); advanceTurn()');
    ok('goes where the army goes', await ev(`characters[0].x === ${armyId('east-I')}.x && characters[0].y === ${armyId('east-I')}.y`));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('refresh keeps him there', await ev('characters[0].army === armies.find((a) => a.id === "east-I")'));
    await ev(`select({ army: ${armyId('east-I')} })`);
    await pg.click('#armyCommander button');
    ok('commander link opens him', (await txt('#characterName')) === 'Arcadius');
    await pg.click('#btnLeave');
    ok('leaves; back on the map', await ev('onRoad(characters[0]) && !characters[0].army'), await txt('#characterPlace'));
    await ev(`select({ army: ${armyId('east-I')} })`);
    ok('general takes over again', (await txt('#armyCommander')).endsWith(', Magister Militum'));

    // Travel to a distant army, which itself marches off meanwhile
    await wait(1300);
    await ev('Object.assign(cam, wholeEmpire()); clampCamera(); select({ character: characters[0] })');
    await wait(200);
    q = await onArmy('east-IV');
    await pg.mouse.click(q.x, q.y, { button: 'right' });
    ok('right-click an army to join it', (await txt('#characterAction')).startsWith('Travel to join the Army of the East'), await txt('#characterAction'));
    await ev(`(() => { const c = picked.character; select({ army: ${armyId('east-IV')} }); orderMarch(project(38.9, 35.9)); select({ character: c }); })()`);
    let turns = 0;
    while (turns < 8 && !(await ev('characters[0].army'))) {
      await ev('advanceTurn()');
      turns++;
    }
    ok('catches up and joins', await ev('characters[0].army?.id === "east-IV"') && turns > 1, turns);
    const p = await ev(`toScreen(DATA.cities.find((c) => c.name === 'Damascus'))`);
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    ok('ordering him elsewhere leaves the army', await ev('!characters[0].army') && (await txt('#characterAction')).includes('Damascus'), await txt('#characterAction'));
    await ev('orderTravel(null, { army: armies.find((a) => a.id === "west-I") })');
    ok('no rebels or foreign armies offered', !(await txt('#characterJoins')).includes('Italy'));
  }
});

/* Population, hunger, Unrest, revolts, and the Emperor joining an army.
 * Parts: hunger, revolt, breakaway, relief, join */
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

    // Left to wander and grow, rather than march on the capital
    await ev('Object.assign(UNREST.RULES, { marchAt: 99, most: 99, reach: -1 })');
    const track = [];
    for (let i = 0; i < 12; i++) {
      const was = await ev(`[${rebels}.legions, ${rebels}.x]`);
      await ev('advanceTurn()');
      track.push(await ev(`[${rebels}.legions - ${was[0]}, ${rebels}.x !== ${was[1]}, provinceAt(${rebels}) === ${province('Asiana')}, armies.filter((a) => a.rising === ${province('Asiana')}).length]`));
    }
    ok('gains 1 to 3 legions a turn', track.every(([n]) => n >= 1 && n <= 3) && new Set(track.map((t) => t[0])).size > 1, track.map((t) => t[0]));
    ok('Unrest stays at 0 meanwhile', await ev(`${province('Asiana')}.unrest === 0`));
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
    await ev(`Object.assign(${rebels}, { legions: 14, men: 14 * CAMPAIGN.menPerLegion }); changed()`); // within the limit again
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

  if (part === 'breakaway') {
    await go('#campaign/west');
    const v = province('Britanniae');
    const free = 'TRIBES.find((t) => t.breakaway)';
    ok('Unrest stops at 10', await ev(`(() => { ${v}.unrest = 9; UNREST.stir(${v}, 5); const n = ${v}.unrest; ${v}.unrest = 0; return n; })()`) === 10);
    ok('rebels stop at 20', await ev('UNREST.swell(19, 9)') === 20);
    // A garrison would hold the capital, so its army is sent away
    await ev(`Object.assign(${armyId('west-IV')}, project(5, 48)); raiseRevolt(${v}, 8); select({ province: ${v} })`);
    ok('they rise away from the capital', await ev(`!atCapital(rebelsIn(${v}), ${v}, 39)`));
    ok('box says what they are about', (await txt('#provinceOdds')).includes('With 10 they will march on Londinium'), await txt('#provinceOdds'));
    let turns = 0;
    let warned = false;
    while (turns < 12 && !(await ev(free))) {
      await ev('advanceTurn()');
      turns++;
      warned ||= (await vis('#provinceOdds')) && (await txt('#provinceOdds')).includes('marching on Londinium');
    }
    ok('they march on it, and take it', turns > 1 && turns < 12 && warned, turns);
    ok('reported', /Londinium has fallen to the rebels! Britanniae breaks away from the Western Roman Empire as Prydain/.test(await txt('#notice')), await txt('#notice'));
    ok('it is a people of its own', await ev(`${v}.power === ${free} && !provincesOf(player).includes(${v}) && !rebelsIn(${v}) && characterWith(hostOf(${free})).office === 'ruler'`));
    ok('at War with the West, Neutral to the East', await ev(`EMPIRES.map((p) => levelOf(${free}, p)).join()`) === '0,3');
    ok('its governor has lost his title', await ev(`!characters.some((c) => c.province === ${v})`));
    ok('province box', /Prydain .*Held by \| Britons .*Ruler .*Relations \| War .*Broke away from the Western/.test(await txt('#provinceCard')), await txt('#provinceCard'));
    await ev('Object.assign(cam, { ...project(0, 51), scale: minScale() * 2.2 }); clampCamera(); redraw()');
    await wait(1500);
    await shot('breakaway-map');
    await ev('select()');
    await wait(300);
    await shot('breakaway-plain');
    await pg.click('[data-tab="diplomacy"]');
    ok('on the Diplomacy page', (await txt('#peopleRows')).includes('Britons') && (await txt('#diplomacyLog')).includes('Britons'));
    await shot('breakaway-diplomacy');
    await pg.click('#peopleRows tr:has-text("Britons")');
    ok('envoy window opens', (await txt('#envoyWindow')).includes('march one of your own to Londinium'), await txt('#envoyWindow'));
    await shot('breakaway-envoy');
    await pg.click('#btnCloseEnvoy');
    const was = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('refresh keeps it', await ev('JSON.stringify(snapshot())') === was && await ev(`${v}.power === ${free}`));

    await ev('BATTLE.RULES.meet = -1'); // as before the refresh
    const host = `hostOf(${free})`;
    const back = armyId('west-II');
    const atCity = `Object.assign(${back}, { ...standingRoomNear(${v}.capital), route: [], stops: [], target: null })`;
    await ev(`${atCity}; advanceTurn()`);
    ok('not while an enemy army is in the province', await ev(`${v}.power === ${free} && provinceAt(${host}) === ${v}`));
    await ev(`(() => { const h = ${host}; characters = characters.filter((c) => c.army !== h); armies = armies.filter((a) => a !== h); Object.assign(${back}, project(-1.5, 53.5)); advanceTurn(); })()`);
    ok('nor by an army elsewhere in it', await ev(`${v}.power === ${free}`));
    await ev(`setLevel(${free}, player, 3); ${atCity}; characters.push({ ...${free}.ruler, power: ${free}, orders: [], route: [], stops: [], x: 0, y: 0 }); advanceTurn()`);
    ok('nor in peace', await ev(`${v}.power === ${free}`));
    await ev(`setLevel(${free}, player, 0); ${atCity}; advanceTurn()`);
    ok('but by one in its city, at War', await ev(`${v}.power === player && !${free}`) && (await txt('#notice')).includes('takes Londinium. Britanniae is part of the Western Roman Empire again'), await txt('#notice'));
    ok('nothing is left of them', await ev('!game.relations["free-Britanniae"] && !game.sides["free-Britanniae"] && !characters.some((c) => c.power.breakaway)'));
    await ev('advanceTurn()');

    // Other empires can take one too, and a new game puts everything back
    await ev(`raiseRevolt(${v}, 10); Object.assign(rebelsIn(${v}), standingRoomNear(${v}.capital)); Object.assign(${back}, project(5, 48)); landsChangeHands(); setLevel(${free}, EMPIRES[1], 0); Object.assign(${armyId('east-IV')}, standingRoomNear(${v}.capital)); armies = armies.filter((a) => a.power !== ${free}); landsChangeHands(); changed()`);
    ok('the East can hold it', await ev(`${v}.power.id`) === 'east');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('and still does after a refresh', await ev(`${v}.power.id`) === 'east');
    await ev('Object.assign(cam, { ...project(0, 51), scale: minScale() * 2.2 }); clampCamera(); redraw()');
    await wait(400);
    await shot('breakaway-east');
    await ev('loadLands(null)');
    ok('a new game puts it back', await ev(`provinces.every((o) => o.power === o.homeland)`));
    ok('every province has a name to break away with', await ev('provinces.every((o) => CAMPAIGN.breakaways[o.name].length === 3)'));
  }

  if (part === 'relief') {
    const v = province('Britanniae'); // the computer's, since the player has the East
    const legions = (n) => ev(`Object.assign(rebelsIn(${v}), { legions: ${n}, men: ${n} * CAMPAIGN.menPerLegion })`);
    await ev(`raiseRevolt(${v}, 9)`);
    await legions(15);
    ok('the nearest army fit for it is sent', await ev('[...planRelief().keys()].map((a) => a.name).join()') === 'Army of Gaul');
    ok('no lone legion is raised there', await ev(`(() => { game.treasury.west = 60; rivalsAct(); return !pending().some((o) => o.kind === 'raise' && o.province === 'Britanniae'); })()`));
    await ev(`Object.assign(${armyId('west-II')}, { men: 9000, legions: 9 })`);
    ok('failing that, the next', await ev('[...planRelief().keys()].map((a) => a.name).join()') === 'Army of Italy');
    await ev(`Object.assign(${armyId('west-I')}, { men: 12000, legions: 12 }); for (const c of characters) c.orders = []; game.treasury.west = 60`);
    ok('or nobody', await ev('planRelief().size === 0 && isOverwhelmed(EMPIRES[0])'));
    await ev('rivalsAct()');
    ok('and the strongest is built up', await ev(`pending().some((o) => o.kind === 'raise' && o.army === mainArmy(EMPIRES[0]).id)`), await ev(`pending().filter((o) => o.kind === 'raise')`));
    // Over the sea, to a province already lost
    await ev(`Object.assign(${armyId('west-II')}, { men: 22000, legions: 22, food: 60 }); Object.assign(${armyId('west-IV')}, project(5, 48)); Object.assign(rebelsIn(${v}), standingRoomNear(${v}.capital)); landsChangeHands(); armies = armies.filter((a) => !a.power.breakaway)`);
    ok('then lost', await ev(`Boolean(${v}.power.breakaway)`));
    let turns = 0;
    while (turns < 6 && await ev(`Boolean(${v}.power.breakaway)`)) { await ev('advanceTurn()'); turns++; }
    ok('it goes to win back a province', await ev(`${v}.power.id`) === 'west', turns);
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

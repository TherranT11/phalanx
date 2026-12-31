// The peoples beyond the frontiers: their lands, armies and rulers.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  await go('#campaign/west');
  await ev('UNREST.rollForRevolt = () => 0');
  const army = (id) => `armies.find((a) => a.id === '${id}')`;

  if (part === 'lands') {
    ok('17 peoples', await ev('TRIBES.length') === 17);
    const bad = await ev(`TRIBES.filter((t) => { const a = armies.find((o) => o.power === t), seat = DATA.cities.find((c) => c.name === t.seat[0]); return !a || characterWith(a)?.power !== t || provinceAt(a)?.power !== t || provinceAt(seat)?.power !== t || ground.problemAt(a) || !ground.findRoute(a, seat); }).map((t) => t.id)`);
    ok('each army and seat stands in its own land', !bad.length, bad);
    ok('no armies start in contact', await ev('EMPIRE_BATTLE.RULES.meet = 25, findMeetings().length === 0'));
    ok('no empire lost ground to them', await ev(`provinces.every((v) => v.power.tribal !== true && farmsOf(v).every((f) => provinceAt(f) === v))`));
    await ev(`select({ province: provinceAt(project(8.3, 51.4)) })`);
    ok('land shows its people and ruler', (await txt('#provinceCard')).includes('Held by | Franks | Capital | Budoris | Ruler | Marcomer, Duke of the Franks'), await txt('#provinceCard'));
    ok('and no farms or treasury', !/Farms|Treasury|Unrest|Governor/.test(await txt('#provinceCard')));
    await pg.click('#provinceRuler button');
    ok('ruler opens', (await txt('#characterName')).startsWith('Marcomer') && !(await vis('#hand')), await txt('#characterCard'));
    await ev(`select({ army: ${army('franci-1')} })`);
    ok('strength unknown', (await txt('#armyCard')).includes('Unknown Strength') && !(await vis('#hand')), await txt('#armyCard'));
    ok('in the map key', (await txt('#legend')).includes('Frontier peoples'));
    await ev(`Object.assign(cam, { ...project(20, 47), scale: minScale() * 2.2 }); clampCamera(); needsDraw = true`);
    await wait(400);
    await shot('i-lands');
  }

  if (part === 'defend') {
    await ev(`setLevel(TRIBES.find((t) => t.id === 'gothi'), CAMPAIGN.powers[1], 3)`);
    const posts = () => ev(`JSON.stringify(armies.filter((a) => a.power.tribal).map((a) => [a.id, a.x, a.y, a.legions, a.food]))`);
    const start = await posts();
    for (let i = 0; i < 4; i++) { await ev('advanceTurn()'); await wait(700); }
    ok('they stay at home, and never starve', await posts() === start);
    // An army that crosses the Rhine is attacked
    await ev(`(() => { const a = ${army('west-II')}; Object.assign(a, { ...project(7.6, 51.0), legions: 60, men: 60000, route: [], stops: [] }); for (const c of charactersWith(a)) Object.assign(c, { x: a.x, y: a.y }); EMPIRE_BATTLE.RULES.meet = 25; select({ army: a }); })()`);
    await ev('advanceTurn()');
    await wait(1500);
    ok('the Franks attack intruders', await ev(`game.battle?.armies.attacker.id === 'franci-1' && game.battle.armies.defender.id === 'west-II'`));
    await shot('i-battle');
    ok('named in the battle', (await txt('#combatants')).includes('Franks') && (await txt('#combatants')).includes('Duke of the Franks'), await txt('#combatants'));
    if (await vis('#btnPass')) await pg.click('#btnPass');
    await pg.click('#btnLeaveBattle');
    ok('beaten, their ruler falls with them', await ev(`!${army('franci-1')} && !characters.some((c) => c.id === 'ruler-franci')`));
    ok('no crisis at home', !/Crisis/.test(await txt('#notice')), await txt('#notice'));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('gone for good', await ev(`!${army('franci-1')} && !characters.some((c) => c.id === 'ruler-franci') && armies.length === 34`));
    await ev(`select({ province: provinceAt(project(8.3, 51.4)) })`);
    ok('land without a ruler', (await txt('#provinceCard')).includes('Ruler | None'));
  }

  if (part === 'old') {
    // A game saved before they existed. Nobody settles meanwhile, which would add characters.
    await ev('DIPLOMACY.RULES.welcome = 0; advanceTurn()');
    await wait(900);
    await ev(`(() => { const k = 'phalanx-campaign-4-west', s = JSON.parse(sessionStorage.getItem(k)); for (const key of ['tribes', 'works', 'skims', 'requests']) delete s[key]; s.armies = s.armies.filter((a) => !TRIBES.some((t) => a.id === t.id + '-1')); s.characters = s.characters.filter((c) => !c.id.startsWith('ruler-')); for (const c of s.characters) { delete c.cards; delete c.wealth; } s.sides = Object.fromEntries(['west', 'east', 'parthia'].map((id) => [id, { morale: 11, hand: [1], deck: [2], discard: [] }])); sessionStorage.setItem(k, JSON.stringify(s)); })()`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('opens, with every people in place', await ev(`turn === 1 && armies.length === 35 && characters.length === 92 && armies.every((a) => characterWith(a) && sideOf(a).morale >= 11)`));
    ok('Morale kept, cards dealt', await ev(`game.sides.west.morale === 11 && cardsOf(characterWith(${army('west-I')})).hand.length === 5 && provinces.every((v) => v.treasury === 0 && v.estates === 0)`));
    await ev('advanceTurn()');
    await wait(900);
    ok('and plays on', await ev('turn === 2'));
  }
});

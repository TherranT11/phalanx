/* The emperor's actions, action slots, couriers and the treasury.
 * Parts: money, patronage, legions */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  await go('#campaign/east');
  await ev('UNREST.rollForRevolt = () => 0');
  const who = (id) => `characters.find((c) => c.id === '${id}')`;
  const holder = (office) => `characters.find((c) => c.office === '${office}' && c.power === game.player)`;
  const sheet = async () => { await pg.click('#topBar nav >> text=Characters'); };
  const turn = async () => { await ev('advanceTurn()'); await wait(100); };
  const snap = () => ev('JSON.stringify(snapshot())');
  const refresh = async () => { await pg.reload({ waitUntil: 'domcontentloaded' }); await wait(600); await ev('UNREST.rollForRevolt = () => 0; window.EMPIRE_BATTLE.RULES.meet = -1'); };
  /** Choose someone and a role in the Patronage window. */
  const patron = async (id, role) => {
    await sheet();
    await pg.click('.roster tr:nth-child(2) button');
    await pg.click('.actions >> text=Patronage');
    const options = await pg.locator('#actionForm option').evaluateAll((l) => l.map((o) => o.value));
    if (!options.includes(id)) ok('can choose ' + id, false, await ev('[pending(), characters.filter((c) => c.power === game.player).map((c) => c.id + ":" + c.office).join()]'));
    await pg.selectOption('#actionForm select', id);
    await pg.click(`.role:has-text("${role}")`);
    await pg.click('#btnGiveOrder');
  };

  if (part === 'money') {
    ok('treasury in the bar', (await txt('#treasuryBox')) === 'Treasury: 12', await txt('#treasuryBox'));
    await sheet();
    ok('emperor has four buttons', (await txt('.actions')).replace(/ \| /g, ' ') === 'Move Donative Patronage Raise Legions', await txt('.actions'));
    await pg.click('.roster tr:nth-child(3) button');
    ok('others only Move', (await txt('.actions')) === 'Move');
    await pg.click('.roster tr:nth-child(2) button');
    await pg.click('text=Donative');
    await shot('d1');
    ok('amounts up to what the treasury holds', (await pg.locator('#actionForm option').count()) === 4);
    await pg.selectOption('#actionForm select', '6');
    await pg.click('#btnGiveOrder');
    ok('paid, and in a slot', (await txt('#treasuryBox')) === 'Treasury: 6' && (await txt('.slots')).includes('Action 1 | Donative of 6 Wealth'), await txt('.slots'));
    ok('Morale waits for the turn', await ev('game.sides.east.morale') === 15);
    await refresh();
    await sheet();
    await pg.click('.slots >> text=Cancel');
    ok('cancel refunds', (await txt('#treasuryBox')) === 'Treasury: 12' && (await ev(`${who('arcadius')}.orders.length`)) === 0);
    await pg.click('text=Donative');
    await pg.selectOption('#actionForm select', '9');
    await pg.click('#btnGiveOrder');
    ok('too poor to raise legions', await pg.isDisabled('.actions >> text=Raise Legions'));
    await pg.click('text=Move');
    await wait(900);
    ok('Move goes to the map', await vis('#characterCard'));
    await ev(`orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Antiochia') })`);
    ok('travel takes the other slot', await ev(`freeSlots(${who('arcadius')})`) === 0);
    await turn();
    ok('3 Morale for 9 Wealth, plus income of 2', (await ev('[game.sides.east.morale, game.treasury.east, game.treasury.west]')).join() === '18,5,15' && (await txt('#notice')).includes('A donative of 9 Wealth raises Morale by 3.'), await txt('#notice'));
    ok('only travel still holds a slot', await ev(`freeSlots(${who('arcadius')})`) === 1);
    await ev(`(() => { const c = ${who('arcadius')}; cancelTravel(c); for (let i = 0; i < 3; i++) giveOrder(c, { kind: 'donative', cost: 0 }); })()`);
    ok('never more than two', await ev(`${who('arcadius')}.orders.length`) === 2);
    await ev(`select({ character: ${who('arcadius')} }); orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Antiochia') })`);
    ok('full slots stop travel', (await txt('#characterHint')).startsWith('Both action slots') && await ev(`${who('arcadius')}.stops.length`) === 0);
    await pg.click('#topBar nav >> text=Treasury');
    ok('treasury page', (await txt('#treasuryPage')).startsWith('5 Wealth | +2 each season') && !(await vis('#pageEmpty')), await txt('#treasuryPage'));
    await pg.setViewportSize({ width: 1100, height: 700 });
    const r = await pg.evaluate(() => ['#date', '#treasuryBox', '#moraleBox', '#btnTurn', '#btnGear'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; }));
    ok('bar fits at 1100', r.every((b, i) => !i || r[i - 1][1] <= b[0]) && r[4][1] <= 1100, r);
  }

  if (part === 'patronage') {
    ok('only the Heir is free at first', JSON.stringify(await ev('vacancies(game.player)')) === '[{"office":"heir","place":null}]');
    await patron('syagrius', 'Heir');
    ok('queued', (await txt('.slots')).includes('Patronage: make Syagrius Heir to the Eastern Roman Empire'), await txt('.slots'));
    ok('not promised twice', (await ev('vacancies(game.player).length')) === 0);
    await turn();
    ok('same city: arrives at once', await ev(`(() => { const c = ${who('syagrius')}; return c.office === 'heir' && c.influence === 5; })()`), await txt('#notice'));

    // Dismiss a distant governor
    const gov = await ev(`characters.find((c) => c.office === 'governor' && c.province.name === 'Aegyptus').id`);
    const was = await ev(`${who(gov)}.influence`);
    await sheet();
    await pg.click('.roster tr:nth-child(2) button');
    await pg.click('.actions >> text=Patronage');
    await pg.selectOption('#actionForm select', gov);
    await shot('d2');
    await pg.click('.role:has-text("Remove as Governor of Aegyptus")');
    await pg.click('#btnGiveOrder');
    const eta = await ev(`courierTurns(${who('arcadius')}, ${who(gov)})`);
    await turn();
    ok('courier on the road', eta > 1 && await ev('game.couriers.length === 1') && await ev(`${who(gov)}.office`) === 'governor', eta);
    await wait(1300);
    await pg.click('#topBar nav >> text=Map');
    await ev('Object.assign(cam, { ...game.couriers[0], scale: minScale() * 4 }); clampCamera(); select()');
    await wait(400);
    await shot('d3');
    const before = await snap();
    await refresh();
    ok('refresh keeps the courier', (await snap()) === before);
    let n = 1;
    while (n < 12 && await ev(`${who(gov)}.office`)) { await turn(); n++; }
    ok('arrives when promised', n === eta, [n, eta]);
    ok('title gone, 2 Influence lost', await ev(`${who(gov)}.influence`) === was - 2 && (await txt('#notice')).includes('is no longer Governor of Aegyptus, and loses 2 Influence.'), await txt('#notice'));

    // The freed post goes to someone else, who travels there
    const heirs = await ev(`newLegates(game.player).filter((c) => c.id !== '${gov}').map((c) => c.id)`);
    const at = await ev(`${who(heirs[0])}.influence`);
    await patron(heirs[0], 'Governor of Aegyptus');
    for (let i = 0; i < 8 && !(await ev(`${who(heirs[0])}.office`)); i++) await turn();
    ok('new governor, +1, on the way', await ev(`(() => { const c = ${who(heirs[0])}; return c.office === 'governor' && c.province.name === 'Aegyptus' && c.influence === ${at + 1} && (c.stops.length > 0 || c.city?.name === 'Alexandria'); })()`), await txt('#notice'));

    // Dismiss a legate: he leaves his army, which then needs another
    const legate = await ev(`characterWith(armies.find((a) => a.id === 'east-II')).id`);
    await patron(legate, 'Remove as');
    for (let i = 0; i < 8 && await ev(`${who(legate)}.office`); i++) await turn();
    ok('army is without a legate', await ev(`!${who(legate)}.army && vacancies(game.player).some((r) => r.office === 'legate' && r.place === 'east-II')`));
    await patron(legate, 'Legate of the Army of Thrace');
    for (let i = 0; i < 8 && !(await ev(`${who(legate)}.army`)); i++) await turn();
    ok('and gets one', await ev(`characterWith(armies.find((a) => a.id === 'east-II')).id === '${legate}'`));

    ok('only women can be Domina, only men the rest', await ev(`!canHold(${who('hypatia')}, { office: 'governor' }) && canHold(${who('hypatia')}, { office: 'domina' }) && !canHold(${who('leo')}, { office: 'domina' }) && !canHold(${who('isidorus')}, { office: 'governor' }) && canHold(${who('isidorus')}, { office: 'heir' })`));

    // A death on either side
    await ev(`(() => { game.characters.find((c) => c.office === 'heir').office = null; const c = ${who('arcadius')}; c.orders = []; giveOrder(c, { kind: 'patronage', cost: 0, to: 'hypatius', office: 'heir', place: null }); })()`);
    await ev(`(() => { const h = ${who('hypatius')}; PEOPLE.appoint(h, null); h.army = null; h.city = null; Object.assign(h, project(31, 27)); })()`);
    await turn();
    await ev(`characters = characters.filter((c) => c.id !== 'arcadius'); changed()`);
    ok('crisis while the courier rides', await vis('#crisis') || await ev('inCrisis(game.player)'));
    for (let i = 0; i < 8 && await ev('game.couriers.some((k) => !k.arrived)'); i++) await turn();
    ok('a late Heir ends the crisis', await ev(`${who('hypatius')}.office === 'emperor' && !inCrisis(game.player)`), await txt('#notice'));
    await ev(`(() => { const c = ${who('hypatius')}; giveOrder(c, { kind: 'patronage', cost: 0, to: 'leo', was: ${who('leo')}.office, office: null, place: null }); })()`);
    await ev(`Object.assign(${who('leo')}, { army: null, city: null, stops: [], ...project(22, 41) })`);
    await turn();
    await ev(`characters = characters.filter((c) => c.id !== 'leo')`);
    await turn();
    ok('courier to the dead turns back', (await txt('#notice')).includes('A courier turned back: Leo is dead.') && await ev('!game.couriers.some((k) => !k.arrived)'), await txt('#notice'));

    // Across the sea, as the West
    await go('#campaign/west');
    await ev('UNREST.rollForRevolt = () => 0');
    ok('a courier can reach every posting', await ev(`characters.filter((c) => c.power === game.player).every((c) => { const n = courierTurns(${who('honorius')}, c); return n >= 1 && n <= 12; })`), await ev(`Math.max(...characters.filter((c) => c.power === game.player).map((c) => courierTurns(${who('honorius')}, c)))`));
    const brit = await ev(`characters.find((c) => c.office === 'governor' && c.province.name === 'Britanniae').id`);
    await ev(`(() => { const c = ${who(brit)}; select({ character: c }); orderTravel(null, { city: DATA.cities.find((o) => o.name === 'Roma') }); })()`);
    let sea = 0;
    while (sea < 15 && (await ev(`${who(brit)}.stops.length`))) { await turn(); sea++; }
    ok('people can cross the sea', await ev(`${who(brit)}.city?.name === 'Roma'`), sea);
  }

  if (part === 'legions') {
    const raise = async (region) => {
      await sheet();
      await pg.click('.roster tr:nth-child(2) button');
      await pg.click('.actions >> text=Raise Legions');
      await pg.selectOption('#actionForm select', region);
    };
    await raise('Thracia');
    ok('offers the armies there', (await pg.locator('#actionForm select >> nth=1 >> option').allInnerTexts()).join() === 'Imperial Army,Army of Thrace', await txt('#actionForm'));
    await pg.selectOption('#actionForm select >> nth=1', 'east-II');
    await pg.click('#btnGiveOrder');
    ok('paid 6', (await txt('#treasuryBox')) === 'Treasury: 6');
    await raise('Macedonia');
    ok('no army there: asks for a name and legate', (await txt('#actionForm')).includes('starts a new one') && (await pg.locator('#actionForm input[type=text]').count()) === 1);
    await pg.fill('#actionForm input', 'army of thrace');
    await pg.click('#btnGiveOrder');
    ok('no two armies alike', (await txt('#actionProblem')).startsWith('There is already'));
    await pg.fill('#actionForm input', 'Army of Macedon');
    await shot('d4');
    const legate = await pg.locator('#actionForm select >> nth=1').inputValue();
    await pg.click('#btnGiveOrder');
    await turn();
    ok('nothing after one turn; legate named', await ev(`armies.length === 18 && ${who(legate)}.office === 'legate' && armies.find((a) => a.id === 'east-II').legions === 19`));
    await ev('game.treasury.east = 6');
    await raise('Macedonia');
    ok('can add to one being raised', (await txt('#actionForm')).includes('Army of Macedon (being raised)'), await txt('#actionForm'));
    await pg.click('#btnGiveOrder');
    const before = await snap();
    await refresh();
    ok('refresh keeps legions being raised', (await snap()) === before);
    await turn();
    ok('two turns on: both ready', await ev(`(() => { const a = armies.find((o) => o.id === 'east-VII'), b = armies.find((o) => o.id === 'east-II'); return a.name === 'Army of Macedon' && a.legions === 1 && provinceAt(a).name === 'Macedonia' && !ground.problemAt(a) && b.legions === 20 && b.men === 20000; })()`), await txt('#notice'));
    await turn();
    ok('the later legion joins it', await ev(`armies.find((o) => o.id === 'east-VII').legions === 2`), await txt('#notice'));
    for (let i = 0; i < 8 && !(await ev(`${who(legate)}.army`)); i++) await turn();
    ok('its legate arrives', await ev(`${who(legate)}.army?.id === 'east-VII'`));
    await wait(1300);
    await pg.click('#topBar nav >> text=Map');
    await ev(`(() => { const a = armies.find((o) => o.id === 'east-VII'); Object.assign(cam, { x: a.x, y: a.y, scale: minScale() * 5 }); clampCamera(); select({ army: a }); })()`);
    await wait(400);
    await shot('d5');
    const after = await snap();
    await refresh();
    ok('refresh keeps the new army', (await snap()) === after && await ev('armies.length === 19'));
    // The army it was meant for has gone: it is never lost
    await ev(`game.musters.push({ kind: 'raise', cost: 6, province: 'Libya', army: 'east-III', name: null, legate: null, due: turn + 1 })`);
    await turn();
    ok('a legion with no army stands alone', await ev(`armies.some((a) => a.name === 'Levy of Libya' && a.id === 'east-VIII')`), await txt('#notice'));
    // Saves from before this version
    await ev(`(() => { const s = snapshot(); delete s.treasury; delete s.couriers; delete s.musters; for (const c of s.characters) { delete c.influence; delete c.orders; } for (const a of s.armies) { delete a.name; delete a.number; delete a.power; } s.armies = s.armies.slice(0, 18); for (const c of s.characters) if (c.army === 'east-VII') c.army = null; resumeFrom(s); loadCampaign(); changed(); })()`);
    ok('older saved games still open', await ev('armies.length === 18 && game.treasury.east === 12 && characters.every((c) => c.influence >= 0 && c.orders)'));
  }
});

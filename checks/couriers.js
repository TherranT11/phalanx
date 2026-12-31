// Marching orders go by courier, except to the Magister Militum.
const check = require('./helper');

check(async ({ part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  await go('#campaign/east', { couriers: true });
  await ev('UNREST.rollForRevolt = () => 0');
  const army = (id) => `armies.find((a) => a.id === '${id}')`;
  const at = (id) => ev(`[${army(id)}.x, ${army(id)}.y].join()`);
  const turn = async () => { await ev('advanceTurn()'); await wait(1200); };

  if (part === 'orders') {
    const chief = await ev(`characters.find((c) => c.office === 'magister' && c.power === game.player).army.id`);
    await ev(`select({ army: ${army(chief)} }); orderMarch({ x: picked.army.x + 30, y: picked.army.y + 4 })`);
    ok('the Magister Militum marches at once', await ev('game.couriers.length === 0 && picked.army.stops.length > 0') && !(await txt('#armyHint')).includes('courier'));

    const id = chief === 'east-IV' ? 'east-V' : 'east-IV'; // far from Constantinople
    const start = await at(id);
    await ev(`select({ army: ${army(id)} })`);
    ok('says how long orders take', /waits for a courier from Arcadius: \d+ turns?\./.test(await txt('#armyHint')), await txt('#armyHint'));
    const goal = `({ x: ${army(id)}.post.x + 40, y: ${army(id)}.post.y - 10 })`;
    const spot = await ev(`(() => { const a = ${army(id)}; for (let i = 0; i < 40; i++) { const p = { x: a.x + 40 * Math.cos(i), y: a.y + 40 * Math.sin(i) }; if (!ground.problemAt(p) && ground.findRoute(a, p)) return p; } return ${goal}; })()`);
    const order = (dx = 0) => ev(`orderMarch({ x: ${spot.x} + ${dx}, y: ${spot.y} })`);
    await order();
    ok('a courier stands by the emperor', await ev(`(() => { const k = game.couriers[0], e = rulerOf(game.player); return game.couriers.length === 1 && k.x === e.x && k.y === e.y && !${army(id)}.stops.length; })()`));
    ok('the army box says so', /Holding position.*A courier brings orders to march, arriving \w+, \d+ AD|A courier brings orders to march, arriving/.test(await txt('#armyCard')), await txt('#armyOrders') + await txt('#armyCourier'));
    await order(2);
    ok('a new order replaces it before he leaves', await ev(`game.couriers.length === 1 && Math.abs(game.couriers[0].order.goal.x - ${spot.x} - 2) < 0.01`));
    ok('he can be recalled', (await txt('#btnHalt')) === 'Recall courier');
    await pg.click('#btnHalt');
    ok('and then is gone', await ev('game.couriers.length === 0') && !(await vis('#btnHalt')));

    await order();
    const due = await ev(`turnsToReach(${army(id)})`);
    await ev(`(() => { const a = ${army(id)}; Object.assign(cam, { x: a.x - 60, y: a.y, scale: minScale() * 2.2 }); clampCamera(); needsDraw = true; })()`);
    await wait(300);
    await shot('k-courier');
    // As if he were already on the road
    await ev(`(() => { const k = game.couriers[0]; k.sent = true; k.x += 6; changed(); })()`);
    const road = () => ev('JSON.stringify(game.couriers.map((k) => [k.x, k.y, k.sent, k.name, k.order]))');
    const before = await road();
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    await ev('UNREST.rollForRevolt = () => 0; EMPIRE_BATTLE.RULES.meet = -1');
    ok('a refresh keeps him on the road', before.includes('true') && await road() === before, before);
    const early = [];
    let news = '';
    for (let i = 0; i < due; i++) {
      await turn();
      early.push(await at(id));
      news = await txt('#notice');
    }
    ok('it does not stir until he arrives', early.every((p) => p === start), [due, early.length]);
    ok('and says when he does', /A courier reached the .* It marches next turn\./.test(news) && await ev(`${army(id)}.stops.length > 0`), news);
    await turn();
    ok('then it marches', await at(id) !== start);

    // Halting takes a courier too, and one already gone cannot be called back
    await ev(`(() => { const a = ${army(id)}; setRoute(a, [{ x: a.x, y: a.y }, { x: a.x + 1, y: a.y }]); select({ army: a }); })()`);
    ok('halting needs a courier', (await txt('#btnHalt')) === 'Send order to halt');
    await pg.click('#btnHalt');
    ok('sent', await ev('game.couriers.length === 1 && game.couriers[0].order.goal === null'));
    // The newest orders win
    await ev(`(() => { const a = ${army(id)}; game.couriers = []; sendOrders(a, { goal: ${JSON.stringify(spot)} }); game.couriers[0].sent = true; sendOrders(a, {}); const [, k] = game.couriers; Object.assign(k, { x: a.x, y: a.y }); setRoute(a, []); })()`);
    await turn();
    ok('older orders are dropped once newer arrive', await ev(`game.couriers.filter((k) => !k.arrived).length === 0 && !${army(id)}.stops.length`), await txt('#notice'));
  }

  if (part === 'exceptions') {
    await ev(`(() => { const a = ${army('east-III')}; characters = characters.filter((c) => c.army !== a || c.office !== 'magister'); })()`);
    ok('an army with the emperor beside it needs no courier', await ev(`(() => { const a = armies.find((o) => o.power === game.player && hasCommand(o) && awaitsCourier(o)); const e = characters.find((c) => c.id === 'arcadius'); const was = { x: e.x, y: e.y, city: e.city }; Object.assign(e, { x: a.x + 5, y: a.y, city: null }); const beside = awaitsCourier(a); e.army = a; const within = awaitsCourier(a); Object.assign(e, was, { army: null }); return !beside && !within && awaitsCourier(a); })()`));
    ok('Parthia and the frontier peoples send none', await ev(`armies.filter((a) => !a.power.playable).every((a) => !awaitsCourier(a))`));
    // An order to attack follows its prey; if that is gone, the army stays
    const id = await ev(`armies.find((a) => a.power === game.player && hasCommand(a) && awaitsCourier(a)).id`);
    ok('an order to attack', await ev(`(() => { const a = ${army(id)}, foe = armies.find((o) => o.id === 'parthia-1'); game.couriers = []; sendOrders(a, { goal: foe, target: foe }); const k = game.couriers[0]; Object.assign(k, { x: a.x, y: a.y, arrived: true }); const news = takeOrders()[0]; return a.target === foe && news.includes('against'); })()`));
    ok('comes to nothing if the enemy is gone', await ev(`(() => { const a = ${army(id)}; a.target = null; setRoute(a, []); game.couriers = []; sendOrders(a, { goal: a, target: { id: 'nobody' } }); game.couriers.at(-1).arrived = true; const news = takeOrders().at(-1); game.couriers = []; return !a.stops.length && news.includes('is gone'); })()`));
    // Without an emperor, his chief officers send orders
    ok('in a crisis the Magister Militum sends them', await ev(`(() => { const all = characters; characters = characters.filter((c) => c.id !== 'arcadius'); const s = senderFor(game.player); characters = all; return s.office === 'magister'; })()`));
    // The West: its regent sends them
    await go('#campaign/west', { couriers: true });
    ok('the regent sends the West its orders', await ev(`senderFor(game.player).id === 'stilicho'`));
    // The other empire is held to the same rule
    await ev('UNREST.rollForRevolt = () => 0');
    const far = await ev(`(() => { const a = armies.find((o) => o.power.id === 'east' && awaitsCourier(o) && turnsToReach(o) > 1); const v = provinceAt(a); armies.push(makeRebels(v, 1, farmsOf(v)[0])); UNREST.growth = () => 0; return a.id; })()`);
    const start = await at(far);
    await turn();
    ok('the computer waits for couriers too', await at(far) === start && await ev(`courierTo(${army(far)})?.order.target.startsWith('rebels-')`));
    let n = 0;
    while (n < 8 && await at(far) === start) { await turn(); n++; }
    ok('then its army marches', n < 8, n);
  }

  if (part === 'revolt') {
    await ev(`UNREST.rollForRevolt = (v) => (v.name === 'Asiana' ? 4 : 0); provinces.find((v) => v.name === 'Asiana').unrest = 7`);
    const rich = await ev('JSON.stringify(game.treasury)');
    await turn();
    ok('a revolt clears Unrest', await ev(`(() => { const v = provinces.find((o) => o.name === 'Asiana'); return Boolean(rebelsIn(v)) && v.unrest === 0; })()`));
    ok('no income of its own accord', await ev('game.treasury.east') === JSON.parse(rich).east, rich);
    await ev('UNREST.rollForRevolt = () => 0');
    // A quiet empire that strips no farms is fed, if harvests are average: 6 or 7 grain from each farm
    await ev('let n = 0; Math.random = () => (n++ % 2 ? 0.55 : 0.45)');
    let hungry = 0;
    for (let i = 0; i < 7; i++) { await turn(); if ((await txt('#notice')).includes('Not enough grain for the people')) hungry++; }
    ok('the people are fed for the first two years', hungry <= 1, hungry);
  }
});

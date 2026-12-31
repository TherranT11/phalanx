/* The emperor's actions, action slots, couriers and the treasury.
 * Parts: limits, regent, train, cohorts, rival, money, patronage, legions */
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

  if (part === 'limits') {
    // Under 18
    await sheet();
    await pg.click('.roster tr:has-text("Syagrius")');
    ok('a child has no actions', (await pg.isDisabled('.actions >> text=Move')) && (await txt('.sheet')).includes('Syagrius is too young to act before the age of 18, in Spring, 398 AD.'), await txt('.sheet .panel:last-child'));
    await ev(`select({ character: ${who('syagrius')} }); orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Antiochia') })`);
    ok('and cannot travel', await ev(`${who('syagrius')}.stops.length`) === 0 && (await txt('#characterHint')).includes('too young'));
    ok('nor join an army', await ev(`(() => { const c = ${who('syagrius')}; const a = armies.find((o) => o.id === 'east-I'); const was = [c.x, c.y]; Object.assign(c, { x: a.x, y: a.y }); const n = armiesToJoin(c).length; [c.x, c.y] = was; return n; })()`) === 0);
    ok('can at 18', await ev(`(() => { const t = turn; turn = 11; const a = canAct(${who('syagrius')}); turn = 12; const b = canAct(${who('syagrius')}); turn = t; return !a && b; })()`));
    ok('titles need 18, but for Heir and Domina', await ev(`(() => { const c = ${who('syagrius')}; return !canHold(c, { office: 'governor' }) && canHold(c, { office: 'heir' }) && characters.filter((o) => o.office && !['emperor', 'domina'].includes(o.office)).every((o) => o.years >= 18); })()`));

    // An army without a legate
    const legate = await ev(`characterWith(armies.find((a) => a.id === 'east-IV')).id`);
    const march = `select({ army: armies.find((a) => a.id === 'east-IV') }); orderMarch(project(38.9, 35.9))`;
    await ev(march);
    ok('marches under its legate', await ev('army.stops.length') > 0);
    await ev(`leaveArmy(${who(legate)})`);
    await turn();
    ok('halts without him', await ev(`army.stops.length === 0 && Math.hypot(army.x - project(37.25, 35.9).x, army.y - project(37.25, 35.9).y) < 1`));
    await ev(march);
    ok('and refuses orders', await ev('army.stops.length') === 0 && (await txt('#armyHint')).startsWith('This army has no Legate or Magister Militum'), await txt('#armyCard'));
    ok('cannot requisition either', !(await vis('#btnRequisition')));
    await pg.click('#topBar nav >> text=Map');
    await shot('e1');
    await ev(`(() => { const c = characters.find((o) => o.office === 'governor' && o.power === game.player); joinArmy(c, army); })()`);
    await ev(march);
    ok('a governor cannot lead it', await ev('army.stops.length') === 0);
    await ev(`joinArmy(${who('arcadius')}, army)`);
    await ev(march);
    ok('nor the Emperor alone', await ev('army.stops.length') === 0);
    await ev(`joinArmy(${who(legate)}, army)`);
    await ev(march);
    ok('obeys once he is back', await ev('army.stops.length') > 0);

    await go('#campaign/west');
    await ev(`(() => { const a = armies.find((o) => o.id === 'west-I'); characters.filter((c) => c.army === a).forEach((c) => { c.army = null; }); select({ army: a }); })()`);
    ok('hint names the regent', (await txt('#armyHint')).endsWith('Stilicho can appoint a Legate through Patronage.'), await txt('#armyHint'));
    ok('West: Honorius is too young', (await txt('#treasuryBox')) === 'Treasury: 30' && await ev(`!canAct(${who('honorius')}) && giveOrder(${who('honorius')}, { kind: 'donative', cost: 3 }).includes('too young')`));
    await sheet();
    ok('his buttons are off', await pg.evaluate(() => [...document.querySelectorAll('.actions button')].filter((b) => !b.textContent.startsWith('Open')).every((b) => b.disabled)));
    await shot('e2');
  }

  if (part === 'regent') {
    await go('#campaign/west');
    await ev('UNREST.rollForRevolt = () => 0');
    await sheet();
    ok('says who acts for him', (await txt('.sheet')).includes('Until then Stilicho acts for Honorius as Regent.'), await txt('.sheet .panel:last-child'));
    await pg.click('.actions >> text=Open Stilicho');
    ok('regent has every action', (await txt('.sheet header')).includes(', Regent') && (await txt('.actions')).startsWith('Move | Donative | Patronage | Raise Legions | Train Army'), await txt('.sheet header'));
    await shot('f1');
    await pg.click('.actions >> text=Patronage');
    const names = await pg.locator('#actionForm option').allInnerTexts();
    ok('cannot depose the emperor, or himself', !names.some((n) => /Honorius|Stilicho/.test(n)) && names.length > 20);
    await pg.selectOption('#actionForm select', await ev(`characters.find((c) => c.office === 'governor' && c.province.name === 'Britanniae').id`));
    await pg.click('.role:has-text("Remove as Governor")');
    await pg.click('#btnGiveOrder');
    await pg.click('.actions >> text=Raise Legions');
    await pg.click('#btnGiveOrder');
    ok('two orders, one treasury', (await txt('#treasuryBox')) === 'Treasury: 24' && await ev(`${who('stilicho')}.orders.length`) === 2);
    const before = await snap();
    await refresh();
    ok('refresh keeps them', (await snap()) === before);
    await turn();
    ok('courier leaves from Stilicho', await ev('game.musters.length === 1 && game.couriers.filter((k) => k.power === "west").length === 1'));
    ok('others take over if he dies', await ev(`(() => { const all = characters; characters = all.filter((c) => c.id !== 'stilicho'); const c = rulerOf(game.player); characters = all; return ['magister', 'prefect'].includes(c.office); })()`));
    ok('until Honorius is 18', await ev(`(() => { const t = turn; turn = 31; const a = rulerOf(game.player).id; turn = 32; const b = rulerOf(game.player).id; turn = t; return a + b; })()`) === 'stilichohonorius');
    ok('Arcadius needs none', await ev(`regentOf(CAMPAIGN.powers[1]) === null && rulerOf(CAMPAIGN.powers[1]).id === 'arcadius'`));
  }

  if (part === 'train') {
    await ev(`characters.forEach((c) => { if (c.office === 'legate') c.command = 6; })`); // room for 12
    await sheet();
    await pg.click('.roster small:text-is("Legate")');
    await pg.click('.actions >> text=Train Army');
    await pg.selectOption('#actionForm select', '6');
    await shot('f2');
    await pg.click('#btnGiveOrder');
    ok('a Legate pays from the treasury', (await txt('#treasuryBox')) === 'Treasury: 119' && (await txt('.slots')).includes('Train Army for 6 Wealth'), await txt('.slots'));
    const trainee = await ev(`characters.find((c) => c.orders.some((o) => o.kind === 'train')).id`);
    const hand = `cardsOf(${who('X')}).hand.length`.replace('X', trainee);
    ok('no cards until the turn', await ev(hand) === 5);
    await turn();
    ok('three cards for 6 Wealth', await ev(hand) === 8 && /trains the army and draws 3 cards: \d, \d, \d\./.test(await txt('#notice')), await txt('#notice'));
    ok('a governor may not', await ev(`giveOrder(${holder('governor')}, { kind: 'train', cost: 2 })`).then((t) => t.includes('no authority')));
    ok('a Legate may do nothing else', await ev(`giveOrder(${holder('legate')}, { kind: 'donative', cost: 3 })`).then((t) => t.includes('no authority')));
    // Never more than twice their Command
    await ev(`${who(trainee)}.command = 6`);
    ok('room for 12, holding 8', await ev(`cardLimit(${who(trainee)}) === 12 && cardsToDraw(${who(trainee)}) === 4 && giveOrder(${who(trainee)}, { kind: 'train', cost: 10 }).includes('cannot hold')`));
    await ev(`giveOrder(${who(trainee)}, { kind: 'train', cost: 6 })`);
    ok('cards on order count too', await ev(`giveOrder(${who(trainee)}, { kind: 'train', cost: 4 }).includes('cannot hold')`));
    await turn();
    await ev(`giveOrder(${who(trainee)}, { kind: 'train', cost: 2 })`);
    await turn();
    ok('full at 12, and no more', await ev(`${hand} === 12 && drawFor(${who(trainee)}) === null && ${hand} === 12 && cardsToDraw(${who(trainee)}) === 0`));
    ok('nobody else drew', await ev(`characters.every((c) => c.id === '${trainee}' || c.power !== game.player || !c.cards || c.cards.hand.length <= 5)`));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(800);
    ok('kept after a refresh', await ev(hand) === 12);
    await sheet();
    await pg.click(`.roster tr:has-text("${await ev(who(trainee) + '.name')}")`);
    ok('their sheet shows them', /12 of \d+\. Nobody can hold more/.test(await txt('.sheet')), await txt('.sheet'));
    // The largest hand possible: Command 10
    await ev(`(() => { const c = ${who(trainee)}; c.command = 10; while (drawFor(c)); select({ character: c }); })()`);
    ok('named under the hand', (await txt('#handOwner')).endsWith(': 20 of 20 cards. In battle: up to 10'), await txt('#handOwner'));
    await pg.click('#topBar nav >> text=Map');
    await shot('f3');
    const w = await pg.evaluate(() => { const b = document.querySelector('#handCards').getBoundingClientRect(); return [b.left, b.right]; });
    ok('a huge hand still fits', w[0] > 240 && w[1] < 1260, w);
  }

  if (part === 'cohorts') {
    await go('#campaign/rome', { alone: true });
    await ev(`(() => { UNREST.rollForRevolt = () => 0; const l = characters.find((o) => o.power === player && o.office === 'legate' && o.army); l.command = 6; game.you = l.id; changed(); openSheet(l); showTab('characters'); })()`);
    const hand = () => ev('cardsOf(yourself()).hand.length');
    const wealth = await ev('game.treasury.rome');
    const open = () => pg.click('.actions >> text=Train Cohorts');
    await open();
    await shot('cohorts');
    await pg.click('#btnGiveOrder');
    ok('1 Wealth from the treasury, for a card', await ev('game.treasury.rome') === wealth - 1 && (await txt('.slots')).includes('Train Cohorts for 1 Battle Card'), await txt('.slots'));
    await open();
    await pg.selectOption('#actionForm select', 'morale');
    await pg.click('#btnGiveOrder');
    ok('or for Morale, in the other slot', await ev('game.treasury.rome') === wealth - 2 && (await txt('.slots')).includes('Train Cohorts for 1 Morale'));
    const before = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev('JSON.stringify(snapshot())') === before);
    const had = [await hand(), await ev('game.sides.rome.morale')];
    const news = await ev(`(() => { for (const o of characters) if (!isOwn(o)) o.orders = []; const l = carryOutOrders(); changed(); return l.join(' '); })()`);
    ok('one card and one Morale', await hand() === had[0] + 1 && await ev('game.sides.rome.morale') === had[1] + 1 && /draws a card: \d\..* Morale rises by 1\./.test(news), news);
    await ev(`(() => { while (drawFor(yourself())); openSheet(yourself()); changed(); showTab('characters'); })()`);
    ok('with a full hand, only Morale', (await ev(`giveOrder(yourself(), { kind: 'cohorts', cost: 1, gain: 'card' })`)).includes('cannot hold another'));
    await open();
    ok('and nothing else is offered', await pg.locator('#actionForm option').count() === 1 && (await txt('#actionForm')).includes('can train for no more'));
    await pg.click('#btnCancelAction');
    ok('not for a Consul', await ev(`!mayOrder(rulersOf(player)[0], 'cohorts')`));
    await ev(`(() => { for (const o of characters) o.orders = []; game.sides.carthage.morale = 0; game.treasury.carthage = 99; const busy = { kind: 'done', cost: 0, done: true, what: '' }; for (const o of rulersOf(EMPIRES.find((k) => k.id === 'carthage'))) o.orders = [busy, busy]; rivalsAct(); })()`);
    ok('the computer’s use it when Morale is low and their rulers are busy', await ev(`characters.some((o) => o.power.id === 'carthage' && o.office === 'legate' && o.orders.some((k) => k.kind === 'cohorts' && k.gain === 'morale'))`));
  }

  if (part === 'rival') {
    // Play the West; Arcadius, 18, is run by the game
    await go('#campaign/west');
    await ev('UNREST.rollForRevolt = () => 0');
    const east = `CAMPAIGN.powers[1]`;
    const free = await ev(`vacancies(${east}).map((r) => r.office).join()`);
    await turn();
    ok('names an Heir at once', free === 'heir' && await ev(`game.couriers.some((k) => k.order.office === 'heir') || Boolean(holderOf('heir', ${east}))`), await ev(`holderOf('heir', ${east})?.id || 'on the way'`));
    ok('without telling the player', !/Heir|courier|legion has/.test(await txt('#notice')), await txt('#notice'));
    // Lose a legate: he is replaced, by courier
    await ev(`(() => { const c = characterWith(armies.find((a) => a.id === 'east-IV')); characters = characters.filter((o) => o !== c); })()`);
    let n = 0;
    while (n < 15 && !(await ev(`hasCommand(armies.find((a) => a.id === 'east-IV'))`))) { await turn(); n++; }
    ok('replaces a dead legate', n > 0 && n < 15, n);
    // Unrest in an empty province
    await ev(`(() => { provinces.find((v) => v.name === 'Macedonia').unrest = 6; UNREST.settle = () => {}; })()`);
    const paid = await ev('game.treasury.east');
    for (let i = 0; i < 4; i++) await turn();
    ok('garrisons a restless province', await ev(`armies.some((a) => a.power.id === 'east' && provinceAt(a)?.name === 'Macedonia')`), [paid, await ev('game.treasury.east')]);
    await ev('game.sides.east.morale = 6; provinces.forEach((v) => { v.unrest = 0; })');
    for (let i = 0; i < 3; i++) await turn();
    ok('restores low Morale', await ev('game.sides.east.morale') === 15);
    const rich = await ev('game.treasury.east');
    for (let i = 0; i < 4; i++) await turn();
    ok('saves when all is well', await ev('game.treasury.east') >= rich, [rich, await ev('game.treasury.east')]);
    ok('never touches your side', await ev(`game.treasury.west >= 30 && !vacancies(game.player).some((r) => r.office !== 'heir')`));
    // When you are the East, Stilicho acts for the boy emperor of the West
    await go('#campaign/east');
    await ev('UNREST.rollForRevolt = () => 0');
    await turn();
    ok('Stilicho acts for Honorius', await ev(`game.couriers.some((k) => k.order.office === 'heir') || Boolean(holderOf('heir', CAMPAIGN.powers[0]))`));
    await ev(`cardsOf(${who('stilicho')}).hand.length = 1`);
    await turn();
    ok('and trains when short of cards', await ev(`cardsOf(${who('stilicho')}).hand.length`) >= 5);
  }

  if (part === 'money') {
    ok('treasury in the bar', (await txt('#treasuryBox')) === 'Treasury: 125', await txt('#treasuryBox'));
    ok('West has 30', await ev('game.treasury.west') === 30);
    await ev('game.treasury.east = game.treasury.west = 12; changed()');
    await sheet();
    ok('emperor has six buttons', (await txt('.actions')).replace(/ \| /g, ' ') === 'Move Donative Patronage Raise Legions Train Army Offer Bribe', await txt('.actions'));
    await pg.click('.roster tr:nth-child(3) button');
    const magister = await txt('.actions');
    await pg.click('.roster tr:has-text("Governor of")');
    const governor = await txt('.actions');
    ok('generals can train, governors govern', /^Move \| Train Army( \| Seek to Marry)?$/.test(magister) && /^Move \| Tax \| Develop( \| Seek to Marry)?$/.test(governor), [magister, governor]);
    await pg.click('.roster tr:nth-child(2) button');
    await pg.click('.actions >> text=Donative');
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
    await pg.click('.actions >> text=Donative');
    await pg.selectOption('#actionForm select', '9');
    await pg.click('#btnGiveOrder');
    ok('too poor to raise legions', await pg.isDisabled('.actions >> text=Raise Legions'));
    await pg.click('text=Move');
    await wait(900);
    ok('Move goes to the map', await vis('#characterCard'));
    await ev(`orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Antiochia') })`);
    ok('travel takes the other slot', await ev(`freeSlots(${who('arcadius')})`) === 0);
    await turn();
    ok('3 Morale for 9 Wealth, and no income', (await ev('[game.sides.east.morale, game.treasury.east, game.treasury.west]')).join() === '18,3,12' && (await txt('#notice')).includes('A donative of 9 Wealth raises Morale by 3.'), await txt('#notice'));
    ok('only travel still holds a slot', await ev(`freeSlots(${who('arcadius')})`) === 1);
    await ev(`(() => { const c = ${who('arcadius')}; cancelTravel(c); for (let i = 0; i < 3; i++) giveOrder(c, { kind: 'donative', cost: 0 }); })()`);
    ok('never more than two', await ev(`${who('arcadius')}.orders.length`) === 2);
    await ev(`select({ character: ${who('arcadius')} }); orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Antiochia') })`);
    ok('full slots stop travel', (await txt('#characterHint')).startsWith('Both action slots') && await ev(`${who('arcadius')}.stops.length`) === 0);
    await pg.click('#topBar nav >> text=Treasury');
    ok('treasury page', (await txt('#treasuryPage')).startsWith('3 Wealth | Governors tax') && !(await vis('#pageEmpty')), await txt('#treasuryPage'));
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
    await ev(`(() => { holderOf('heir', game.player).office = null; const c = ${who('arcadius')}; c.orders = []; giveOrder(c, { kind: 'patronage', cost: 0, to: 'hypatius', office: 'heir', place: null }); })()`);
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
    await ev('game.treasury.east = 12; changed()');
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
    ok('nothing after one turn; legate named', await ev(`armies.length === 35 && ${who(legate)}.office === 'legate' && armies.find((a) => a.id === 'east-II').legions === 19`));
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
    ok('refresh keeps the new army', (await snap()) === after && await ev('armies.length === 36'));
    // The army it was meant for has gone: it is never lost
    await ev(`game.musters.push({ kind: 'raise', cost: 6, province: 'Libya', army: 'east-III', name: null, legate: null, due: turn + 1 })`);
    await turn();
    ok('a legion with no army stands alone', await ev(`armies.some((a) => a.name === 'Levy of Libya' && a.id === 'east-VIII')`), await txt('#notice'));
    // Saves from before this version
    await ev(`(() => { const s = snapshot(); delete s.treasury; delete s.couriers; delete s.musters; delete s.tribes; s.characters = s.characters.filter((c) => !c.id.startsWith('ruler-')); for (const c of s.characters) { delete c.influence; delete c.orders; } for (const a of s.armies) { delete a.name; delete a.number; delete a.power; } s.armies = s.armies.slice(0, 18); for (const c of s.characters) if (c.army === 'east-VII') c.army = null; resumeFrom(s); loadCampaign(); changed(); })()`);
    ok('older saved games still open', await ev('armies.length === 35 && game.treasury.east === 125 && characters.every((c) => c.influence >= 0 && c.orders)'));
  }
});

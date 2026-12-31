/* Battle cards, morale, and armies meeting.
 * Parts: rules, fight, command, chase, others */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  await go('#campaign/east');
  const army = (id) => `armies.find((a) => a.id === '${id}')`;
  // Put rebels of a given size beside one of the player's armies, ready to be attacked.
  const placeRebels = (id, legions, dx = 60) =>
    ev(`(() => {
      const a = ${army(id)};
      const v = provinceAt(a);
      for (let k = 0; k < 40; k++) {
        const t = k * 0.7;
        const p = { x: a.x + Math.cos(t) * ${dx}, y: a.y + Math.sin(t) * ${dx} };
        if (ground.problemAt(p) || provinceAt(p) !== v) continue;
        armies.push(makeRebels(v, ${legions}, p));
        armies.at(-1).men = ${legions} * 1000;
        return v.name;
      }
    })()`);
  const attack = (id, rebels) =>
    ev(`select({ army: ${army(id)} }); orderMarch(${army(rebels)}, ${army(rebels)}); UNREST.growth = () => 0; advanceTurn()`);
  const playCard = async (i) => {
    await pg.locator('#battleHand button').nth(i).click();
    await pg.click('#btnPlayCard');
  };

  if (part === 'rules') {
    const deck = await ev('(() => { const n = {}; for (const c of BATTLE.fullDeck()) n[c] = (n[c] || 0) + 1; return n; })()');
    ok('50 cards; five 5s; lower cards are commoner', Object.values(deck).reduce((a, b) => a + b) === 50 && deck[5] === 5 && deck[1] > deck[2] && deck[2] > deck[3] && deck[3] > deck[4] && deck[4] > deck[5], deck);
    ok('everyone starts with 5 cards and 15 Morale', await ev(`armies.every((a) => { const c = characterWith(a), n = Math.min(5, c.command * 2), k = cardsOf(c); return k.hand.length === n && k.deck.length === 50 - n && sideOf(a).morale === 15; })`));
    ok('no hand until someone is selected', !(await vis('#hand')));
    await ev(`select({ army: ${army('east-I')} })`);
    ok('hand and Morale on screen', (await txt('#moraleBox')) === 'Morale: 15' && (await pg.locator('#handCards .battleCard').count()) === 5);
    const side = await pg.evaluate(() => ({ m: document.querySelector('#moraleBox').getBoundingClientRect().right, b: document.querySelector('#btnTurn').getBoundingClientRect().left }));
    ok('Morale sits left of the turn button', side.m <= side.b && side.b - side.m < 30, side);
    ok('no armies start in contact', await ev('findMeetings().length === 0'));
    ok('5,000 men are 5 strength', await ev('BATTLE.strengthOf({ men: 5000 }) === 5'));
    const loss = await ev('[1, 2, 3, 20].map((n) => { const s = new Set(); for (let i = 0; i < 400; i++) s.add(BATTLE.winnersLoss(n)); return [...s].sort().join(""); })');
    ok('winner loses 1D3 but keeps one legion', loss.join() === '0,1,12,123', loss);
    const reuse = await ev('(() => { const s = { morale: 999, ...BATTLE.newCards(5) }; let n = 0; for (let i = 0; i < 200; i++) { s.discard.push(BATTLE.play(s, 0)); if (BATTLE.draw(s)) n++; } return [n, s.hand.length + s.deck.length + s.discard.length]; })()');
    ok('played cards return when the deck runs out', reuse[0] === 200 && reuse[1] === 50, reuse);
    // The computer against itself, at various odds
    const odds = await ev(`(() => {
      const fight = (A, D) => {
        const s = [0, 0].map(() => ({ morale: 15, ...BATTLE.newCards(5) })), P = [[], []], pass = [false, false], S = [A, D];
        let w = 0;
        while (!pass[0] || !pass[1]) {
          if (!pass[w]) {
            const i = BATTLE.choose({ cards: s[w].hand.slice(), best: BATTLE.bestOf([{ hand: s[w].hand, left: 99 }], s[w].morale), strength: S[w], played: P[w], foeStrength: S[1 - w], foeCards: P[1 - w].length, foeCanPlay: pass[1 - w] ? 0 : Math.min(s[1 - w].hand.length, s[1 - w].morale), winsTies: w === 1 });
            if (i < 0) pass[w] = true; else P[w].push(BATTLE.play(s[w], i));
          }
          w = 1 - w;
        }
        return [S[0] + BATTLE.sum(P[0]) > S[1] + BATTLE.sum(P[1]), P[0].length + P[1].length];
      };
      return [[10, 10], [14, 10], [10, 14], [30, 5]].map(([a, d]) => { let w = 0, c = 0; for (let i = 0; i < 2000; i++) { const r = fight(a, d); w += r[0]; c += r[1]; } return [a, d, Math.round(w / 20), +(c / 2000).toFixed(1)]; });
    })()`);
    ok('computer plays sensibly', odds[0][2] > 25 && odds[0][2] < 75 && odds[1][2] > odds[0][2] && odds[2][2] < odds[0][2] && odds[3][2] === 100 && odds[3][3] === 0, odds);
  }

  if (part === 'fight') {
    const province = await placeRebels('east-III', 9);
    const id = 'rebels-' + province;
    await ev(`(() => { Object.assign(characterWith(${army('east-III')}), { command: 6 }); cardsOf(characterWith(${army('east-III')})).hand = [1, 2, 3, 4, 5]; cardsOf(characterWith(${army(id)})).hand = [1, 1, 2]; })()`);
    await attack('east-III', id);
    ok('waits for the march to finish', !(await vis('#battle')));
    await wait(1500);
    ok('window opens', await vis('#battle'), await txt('#combatants'));
    const box = await txt('#combatants');
    ok('both sides named, with commander and Command', /Attacker \| Eastern Roman Empire \(yours\) \| Army of Dacia \| Commander \| \w+, (Legate|Magister Militum) \| Command \| \d+ \| Strength \| 15 .*vs \| Defender \| Rebels \| Rebels of/.test(box));
    ok('turn is paused', (await txt('#date')) === 'Spring, 395 AD');
    ok('cannot play before choosing a card', await pg.isDisabled('#btnPlayCard'));
    await shot('b1');
    await playCard(4);
    ok('a card costs 1 Morale', await ev('game.sides.east.morale === 14'), await txt('#battleStatus'));
    ok('enemy cards stay face down', (await pg.locator('.combatant:last-child .battleCard:not(.back)').count()) === 0);
    await pg.keyboard.press('Escape');
    await pg.keyboard.press('Escape');
    ok('Escape does not close it', await vis('#battle'));
    await shot('b2');
    if (await vis('#btnPass')) await pg.click('#btnPass');
    ok('all cards revealed', (await pg.locator('.combatant .back').count()) === 0 && (await vis('#btnLeaveBattle')), await txt('#combatants'));
    await shot('b3');
    const r = await ev('({ t: game.battle.result.total, w: game.battle.result.winner, lost: game.battle.result.lost, s: game.battle.strength, p: [BATTLE.sum(game.battle.played.attacker), BATTLE.sum(game.battle.played.defender)] })');
    ok('total is strength plus cards', r.t.attacker === r.s.attacker + r.p[0] && r.t.defender === r.s.defender + r.p[1] && r.w === 'attacker', r);
    ok('loser destroyed; winner loses 1 to 3', !(await ev(`Boolean(${army(id)})`)) && r.lost >= 1 && r.lost <= 3 && (await ev(`${army('east-III')}.legions`)) === 15 - r.lost && (await ev(`${army('east-III')}.men`)) === (15 - r.lost) * 1000);
    ok('one card drawn', await ev(`cardsOf(characterWith(${army('east-III')})).hand.length === 5`), await txt('#battleStatus'));
    await pg.click('#btnLeaveBattle');
    ok('turn then finishes', !(await vis('#battle')) && (await txt('#date')) === 'Summer, 395 AD' && (await txt('#notice')).includes('Army of Dacia destroyed Rebels'), await txt('#notice'));
    ok('then holds its ground', (await txt('#armyOrders')) === 'Holding position');
    ok('bar shows Morale', (await txt('#moraleBox')) === 'Morale: 14');
    const before = await ev(`JSON.stringify([game.sides, characters.map((c) => c.cards), armies.map((a) => [a.id, a.legions, a.men])])`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('refresh keeps cards, Morale and losses', (await ev(`JSON.stringify([game.sides, characters.map((c) => c.cards), armies.map((a) => [a.id, a.legions, a.men])])`)) === before);

    // Losing, with the emperor in command
    await ev(`joinArmy(characters[0], ${army('east-V')})`);
    const p2 = await placeRebels('east-V', 40);
    await attack('east-V', 'rebels-' + p2);
    await wait(1500);
    ok('emperor commands', (await txt('#combatants')).includes('Emperor Arcadius | Command | 2'));
    await pg.click('#btnPass');
    ok('defeat', (await txt('#battleStatus')).startsWith('Defeat.') && (await txt('#battleStatus')).includes('Fallen: Emperor Arcadius; ') && (await txt('#battleStatus')).includes('Succession Crisis'), await txt('#battleStatus'));
    await pg.click('#btnLeaveBattle');
    ok('whole army lost; emperor and legate dead', !(await ev(`Boolean(${army('east-V')})`)) && (await ev(`!characters.some((c) => c.id === 'arcadius' || c.army?.id === 'east-V') && !PEOPLE.PEOPLE.every((p) => characters.includes(p))`)) && (await txt('#notice')).includes('Emperor Arcadius has fallen in battle. With no Heir, the Eastern Roman Empire is in a Succession Crisis.'), await txt('#notice'));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('lost armies and people stay lost after refresh', !(await ev(`Boolean(${army('east-V')})`)) && (await ev(`!characters.some((c) => c.id === 'arcadius')`)));
    ok('crisis banner, after refresh too', (await txt('#crisis')).startsWith('Succession Crisis'));
    await shot('s-crisis');
    await pg.click('#topBar nav >> text=Characters');
    ok('page works without an emperor', (await pg.locator('.sheet').count()) === 1 && !(await txt('.roster')).includes('Arcadius'));
  }

  if (part === 'command') {
    // A commander plays as many cards as his Command, and each costs his empire 1 Morale
    const id = 'rebels-' + await placeRebels('east-III', 30);
    await ev(`(() => { characterWith(${army('east-III')}).command = 2; cardsOf(characterWith(${army('east-III')})).hand = [1, 1, 1]; cardsOf(characterWith(${army(id)})).hand = [1]; })()`);
    await attack('east-III', id);
    await wait(1500);
    ok('says how many', (await txt('#battleStatus')).includes('You can play 2 more cards'), await txt('#battleStatus'));
    await shot('f4');
    await playCard(0);
    await playCard(0);
    ok('no third card with Command 2', (await vis('#btnLeaveBattle')) && await ev('game.battle.played.attacker.length === 2 && game.sides.east.morale === 13 && game.battle.side.attacker.hand.length === 1'));
    ok('the computer is held to it too', await ev(`BATTLE.cardsLeft([{ hand: [5, 5, 5], left: 0 }], 9) === 0 && BATTLE.cardsLeft([{ hand: [5, 5], left: 1 }, { hand: [2, 3], left: 1 }], 9) === 2 && BATTLE.bestOf([{ hand: [4, 5], left: 1 }, { hand: [2, 3], left: 1 }], 9) === 8 && BATTLE.cardsLeft([{ hand: [5, 5], left: 2 }], 1) === 1`));
    await pg.click('#btnLeaveBattle');

    // Each Legate with him plays one of his own
    await ev('sessionStorage.clear()');
    await go('#campaign/east');
    const foes = 'rebels-' + await placeRebels('east-III', 30);
    await ev(`(() => { game.sides.east.morale = 15; const a = ${army('east-III')}, boss = characterWith(a); boss.command = 1; PEOPLE.appoint(boss, 'magister'); cardsOf(boss).hand = [1, 2];
      const two = characters.filter((c) => c.power === player && c.office === 'legate' && c !== boss).slice(0, 2);
      two.forEach((c, i) => { join(c, a); cardsOf(c).hand = i ? [3, 4] : [5]; }); window.two = two; cardsOf(characterWith(${army(foes)})).hand = [1]; })()`);
    await ev(`select({ army: ${army('east-III')} })`);
    ok('the map says how many', (await txt('#handOwner')).endsWith('In battle: up to 1, +2 from Legates'), await txt('#handOwner'));
    await attack('east-III', foes);
    await wait(1500);
    ok('1 for his Command, and 1 for each Legate', (await txt('#battleStatus')).includes('You can play 3 more cards') && await pg.locator('.handOf').count() === 3, await txt('#battleHand'));
    await shot('legates');
    const from = async (n, i) => { await pg.locator('.handOf').nth(n).locator('button').nth(i).click(); await pg.click('#btnPlayCard'); };
    await from(0, 1);
    ok('the commander is done after one', await pg.locator('.handOf').nth(0).locator('button').first().isDisabled() && (await txt('#battleStatus')).includes('You can play 2 more cards'));
    const which = await pg.locator('.handOf').nth(1).locator('button').count() === 2 ? 1 : 2;
    await from(which, 1);
    ok('a Legate has no second card', await pg.locator('.handOf').nth(which).locator('button').first().isDisabled());
    await from(3 - which, 0);
    ok('three cards, 3 Morale, each from its own hand', await ev(`Boolean(game.battle.result) && BATTLE.sum(game.battle.played.attacker) === 11 && game.sides.east.morale === 12`), await ev('[game.battle.played.attacker, game.sides.east.morale]'));
    await pg.click('#btnLeaveBattle');
    ok('an army without a commander plays none', await ev(`(() => { const a = ${army('east-II')}; characters.filter((c) => c.army === a).forEach((c) => { c.army = null; }); return commanderOf(a).command === 0; })()`));

    // Rebels keep half pace, and stay within reach
    const most = await ev(`(() => { armies = armies.filter((a) => !a.rising); const v = provinces.find((o) => o.name === 'Asiana'); const r = makeRebels(v, 3, project(30.4, 37.9)); armies.push(r); let far = 0; for (let i = 0; i < 60; i++) { const p = [r.x, r.y]; r.trail = null; moveRebels(); far = Math.max(far, Math.hypot(r.x - p[0], r.y - p[1])); } armies = armies.filter((a) => a !== r); return far; })()`);
    const pace = 220; // marchPerTurn, over open ground
    ok('rebels move at half an army’s pace at most', most > 10 && most <= pace * 0.51, [most, pace]);

    // Armies of the other empire and of Parthia go for rebels in their province
    await go('#campaign/east');
    await ev('UNREST.rollForRevolt = () => 0');
    for (const [who, foe] of [['west-VI', 'Africa'], ['parthia-1', null]]) {
      const v = foe || await ev(`provinceAt(${army(who)}).name`);
      await ev(`(() => { const v = provinces.find((o) => o.name === '${v}'); const a = ${army(who)}; a.men = 90000; a.legions = 90; const far = [...farmsOf(v)].filter((f) => ground.findRoute(a, f)).sort((p, q) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(p.x - a.x, p.y - a.y))[0]; armies.push(makeRebels(v, 1, far)); })()`);
      const at = await ev(`(() => { const a = ${army(who)}; return [a.x, a.y]; })()`);
      let n = 0;
      while (n < 8 && await ev(`Boolean(${army('rebels-' + v)})`)) { await ev('advanceTurn()'); n++; }
      ok(who + ' destroys the rebels of ' + v, n < 8, n);
      if (who !== 'west-VI') continue;
      const home = () => ev(`(() => { const a = ${army(who)}; return Math.hypot(a.x - ${at[0]}, a.y - ${at[1]}) < 2; })()`);
      for (let i = 0; i < 6 && !(await home()); i++) await ev('advanceTurn()');
      ok('and goes back to its post', await home());
    }
  }

  if (part === 'chase') {
    // Order an attack with real clicks, on rebels who wander
    await ev(`armies.push(makeRebels(provinces.find((v) => v.name === 'Pontica'), 4, project(33.4, 39.9))); needsDraw = true`);
    const at = (id) => ev(`(() => { const b = armyBox(${army(id)}); return { x: b.p.x, y: b.y + b.h * 0.6 }; })()`);
    let q = await at('east-I');
    await pg.mouse.click(q.x, q.y);
    q = await at('rebels-Pontica');
    await pg.mouse.click(q.x, q.y, { button: 'right' });
    ok('right-click attacks', (await txt('#armyOrders')).startsWith('Attacking Rebels of Pontica'), await txt('#armyOrders'));
    await ev('cancelMarch()');
    q = await ev(`(() => { const b = armyBox(${army('rebels-Pontica')}); return { x: b.x + b.w + 12, y: b.y + b.h * 0.6 }; })()`);
    await pg.mouse.click(q.x, q.y, { button: 'right' });
    ok('so does a near miss', (await txt('#armyOrders')).startsWith('Attacking Rebels of Pontica'), await txt('#armyOrders'));
    let turns = 0;
    while (turns < 6 && !(await ev('Boolean(game.battle)'))) {
      await ev('advanceTurn()');
      turns++;
    }
    ok('hunts them down', await ev(`game.battle?.armies.attacker.id === 'east-I'`), turns);
    await wait(1400);
    ok('orders wait for the battle', await ev(`(() => { const t = turn; advanceTurn(); return turn === t; })()`));
    await pg.evaluate(() => { window.location.hash = ''; });
    await wait(400);
    ok('leaving the campaign closes it', !(await vis('#battle')) && (await ev('game.battle === null')));

    // Attacked by wandering rebels, out of Morale, then Parthia's hidden strength
    await go('#campaign/east');
    await ev('armies = armies.filter((a) => !a.rising)');
    const p = await placeRebels('east-II', 3, 15);
    await ev('game.sides.east.morale = 0; advanceTurn()');
    await wait(1500);
    ok('no Morale: no cards can be played', (await vis('#btnLeaveBattle')) && (await ev('game.battle.played[game.battle.player].length === 0 && game.sides.east.morale === 0')), [p, await txt('#battleStatus')]);
    await pg.click('#btnLeaveBattle');
    await ev(`armies = armies.filter((a) => !a.rising); game.sides.east.morale = 15; (() => { const a = ${army('east-IV')}, t = ${army('parthia-2')}; Object.assign(a, { x: t.x - 45, y: t.y }); select({ army: a }); orderMarch(t, t); advanceTurn(); })()`);
    await wait(1500);
    ok('Parthian strength hidden in battle', (await txt('.combatant:last-child')).includes('Strength | Unknown'), await txt('.combatant:last-child'));
    await pg.click('#btnPass');
    ok('then revealed', (await txt('.combatant:last-child')).includes('Strength | 14'), await txt('.combatant:last-child'));
    await pg.click('#btnLeaveBattle');
    if (await ev(`Boolean(${army('parthia-2')})`)) {
      await ev(`select({ army: ${army('parthia-2')} })`);
      ok('still unknown on the map', (await txt('#armyCard')).includes('Unknown Strength') && !/\d/.test(await txt('#armyCard')));
    }
  }

  if (part === 'others') {
    // Battles between two computer sides settle themselves
    const v = await placeRebels('west-V', 1, 15);
    await ev(`UNREST.growth = () => 0; ${army('west-V')}.men = 40000`); // sure to win
    await ev('advanceTurn()');
    await wait(200);
    ok('computer battles need no window', !(await vis('#battle')) && (await txt('#notice')).includes('Army of Hispania destroyed Rebels of ' + v), await txt('#notice'));
    ok('and it draws a card', await ev(`(() => { const n = cardsOf(characterWith(${army('west-V')})).hand.length; return n + (15 - game.sides.west.morale); })()`) === 6);

    // One rebel force: a hand of 3 each time, Morale 5 in all
    await ev(`armies.push(makeRebels(provinces.find((v) => v.name === 'Asiana'), 5, project(30.4, 37.9)))`);
    ok('rebels: 3 cards, or twice their Command; 5 Morale', await ev(`(() => { const s = sideOf(${army('rebels-Asiana')}); return s.hand.length === Math.min(3, commanderOf(${army('rebels-Asiana')}).command * 2) && s.morale === 5; })()`));

    // Two enemies in one march
    await ev(`(() => { const a = ${army('east-I')}; a.men = 60000; a.legions = 60; const T = provinces.find((v) => v.name === 'Pontica'); armies.push(makeRebels(T, 1, project(31.0, 40.4)), Object.assign(makeRebels(T, 1, project(32.0, 40.3)), { id: 'second' })); UNREST.growth = () => 0; select({ army: a }); Object.assign(a, project(30.0, 40.4)); orderMarch(project(33.2, 40.3)); })()`);
    await ev(`(() => { const real = Math.random; Math.random = () => 0.999; for (const r of armies.filter((a) => a.rising)) r.rising = { ...r.rising }; Math.random = real; })()`);
    await ev('advanceTurn()');
    let fought = 0;
    for (let i = 0; i < 4 && (await ev('Boolean(game.battle)')); i++) {
      await wait(1300);
      if (await vis('#btnPass')) await pg.click('#btnPass');
      await pg.click('#btnLeaveBattle');
      fought++;
    }
    ok('fights, then marches on', fought >= 1 && (await ev(`${army('east-I')}.stops.length > 0 && !game.battle`)), fought);

    for (const w of [1100, 1366, 1920]) {
      await pg.setViewportSize({ width: w, height: w === 1100 ? 640 : 800 });
      await ev(`(() => { const a = ${army('east-I')}; cardsOf(characterWith(a)).hand = [1,1,1,2,2,2,3,3,4,5,5,5]; select({ army: a }); })()`);
      await wait(150);
      const r = await pg.evaluate(() => ['#handCards', '#legend', '#armyCard', '#hand'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom].map(Math.round); }));
      ok('hand clear of other boxes at ' + w, r[1][1] <= r[3][0] && Math.abs(r[3][0] + r[3][1] - w) <= 2 && r[2][0] > w / 2, r);
    }
    await wait(300);
    await shot('b4');
    const top = () => pg.evaluate(() => { const b = document.querySelector('#handCards').getBoundingClientRect(); return [b.top, b.bottom, window.innerHeight]; });
    const tucked = await top();
    await pg.mouse.move(960, tucked[0] + 10);
    await wait(350);
    const raised = await top();
    await shot('b5');
    await pg.mouse.move(960, 300);
    await wait(350);
    ok('hand is tucked away until pointed at', tucked[1] > tucked[2] && raised[1] < raised[2] && (await top())[0] === tucked[0], [tucked, raised]);
    ok('every army has a named commander', await ev(`armies.every((a) => { const c = commanderOf(a); return c.name && c.command >= 1; })`));
  }
});

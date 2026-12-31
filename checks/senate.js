// The Senate page, speeches, bribes and votes, and the votes the computer calls.
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, wait, shot, go }) => {
  const alone = { alone: true };
  const counts = async () => (await txt('#voteCounts')).match(/\d+/g).map(Number);
  const pick = (title) => pg.click('#billList button:has-text("' + title + '")');

  if (part === 'page') {
    await go('#campaign/rome', alone);
    await pg.click('[data-tab="court"]');
    ok('100 seats, all apart', (await pg.locator('.seat').count()) === 100 && await pg.$$eval('.seat', (l) => new Set(l.map((e) => e.getAttribute('transform'))).size) === 100);
    ok('75, 20 and 5', await ev(`(() => { const s = seatsOf(player); return ['patricians', 'trad', 'plebeians'].map((id) => s.filter((o) => o.party.id === id).length).join() === '75,20,5'; })()`));
    ok('every man of Rome with an office or 32 years has one of his own', await ev(`(() => { const s = seatsOf(player).filter((o) => o.c).map((o) => o.c); const men = characters.filter((c) => c.power === player && c.sex === 'm' && (c.office || c.years >= 32)); return men.length > 15 && new Set(s).size === s.length && men.every((c) => s.includes(c)); })()`));
    ok('no two senators share a name', await ev('new Set(seatsOf(player).map((s) => s.name)).size') === 100, await ev('100 - new Set(seatsOf(player).map((s) => s.name)).size'));
    ok('both consuls at the top', /Marcus Valerius Corvus \(you\).*Gens Valeria.*Quintus Appuleius Pansa/.test(await txt('#senateCounts')), await txt('#senateCounts'));
    const totals = [];
    for (const name of ['Lex Agraria', 'Grain Dole', 'Emergency Levy', 'Grant Triumph']) {
      await pick(name);
      totals.push((await counts()).join('/'));
    }
    ok('how each bill starts', totals.join() === '41/17/42,50/21/29,73/14/13,75/14/11', totals);
    await pg.hover('.seat.known');
    ok('pointing at a seat says who', /Gens|Patrician/.test(await txt('#dossier')) && /leans/i.test(await txt('#dossier')), await txt('#dossier'));
    await pg.click('#partyKey button:has-text("Plebeians")');
    ok('one party alone', (await pg.locator('.seat.dimmed').count()) === 95);
    await pg.click('#partyKey button:has-text("Plebeians")');
    await pg.click('.seat.known');
    await pg.click('#dossier button');
    ok('opens a character', await ev('game.tab') === 'characters');
    const seats = await ev('JSON.stringify(seatsOf(player).map((s) => s.name))');
    await ev(`characters.splice(characters.findIndex((c) => c.id === 'decius'), 1)`);
    ok('a death empties one seat and moves nobody', await ev(`seatsOf(player).filter((s, i) => s.name !== JSON.parse(${JSON.stringify(seats)})[i]).length`) === 1);
    for (const width of [1500, 1000]) {
      await pg.setViewportSize({ width, height: 800 });
      await pg.click('[data-tab="court"]');
      ok('nothing runs off the side at ' + width, await pg.evaluate(() => { const p = document.querySelector('#page'); return p.scrollWidth <= p.clientWidth; }));
    }
    await go('#campaign/east', alone);
    await pg.click('[data-tab="court"]');
    ok('the Empire still has a Court, with nothing in it', (await txt('#pageTitle')) === 'Court' && await pg.isVisible('#pageEmpty') && !(await pg.isVisible('#senatePage')));
    await ev('for (let i = 0; i < 5; i++) advanceTurn()');
    ok('and plays on', await ev('turn') === 5);
  }

  if (part === 'votes') {
    await go('#campaign/rome', alone);
    await ev('UNREST.rollForRevolt = () => 0; game.treasury.rome = 100; for (const v of provinces) v.unrest = 3; changed()');
    await pg.click('[data-tab="court"]');
    await pg.click('#btnSpeech');
    const [spoken] = await counts();
    ok('a speech wins 3 to 5', spoken >= 44 && spoken <= 46, spoken);
    ok('at the cost of an action, for good', await ev(`(() => { const c = yourself(); cancelOrder(c, c.orders[0]); return freeSlots(c) === 1 && describeOrder(c.orders[0]) === 'Spoke for Lex Agraria (Land Reform)'; })()`));
    await pg.selectOption('#bribeParty', 'trad');
    await pg.click('#btnBribe');
    const [bribed] = await counts();
    ok('a bribe wins 4 to 6, for 15 Wealth', bribed >= spoken + 4 && bribed <= spoken + 6 && await ev('game.treasury.rome') === 85, bribed);
    ok('with no action left he can bribe nobody, but his son can still speak', await pg.isDisabled('#btnBribe') && !(await pg.isDisabled('#btnSpeech')) && await ev('speaker().id') === 'maximus' && (await txt('#senateHelp')).includes('has no action left this turn'));
    const before = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('votes won outlast a refresh', await ev('JSON.stringify(snapshot())') === before);
    await ev('for (const c of characters) c.stops = []; advanceTurn(); game.treasury.rome = 100; changed()');
    await wait(900);
    await ev(`(() => { game.senates.rome.swayed.lex_agraria = seatsOf(player).filter((s) => s.party.id === 'patricians').map((s) => s.seat); for (const v of provinces) v.unrest = 3; showTab('court'); })()`);
    await pick('Lex Agraria');
    await pg.click('#btnVote');
    ok('Lex Agraria passes: 10 Wealth, and Unrest falls everywhere of yours alone', await ev(`game.treasury.rome === 90 && provinces.every((v) => v.unrest === (v.power === player ? 2 : 3))`));
    ok('the roll call is shown', (await txt('#chamberView')).startsWith('Roll call: Lex Agraria') && (await txt('#senateLog')).includes('Passed:'));
    await shot('n-votes');
    await pick('Grain Dole');
    ok('one vote a turn', await pg.isDisabled('#btnVote') && (await txt('#senateHelp')).includes('votes only once a turn'));
    await ev('advanceTurn()');
    ok('and a bill rests for a year', (await ev(`voteProblem(billNamed('lex_agraria'))`)).includes('It can return in Summer, 299 BC'), await ev(`voteProblem(billNamed('lex_agraria'))`));
    const levy = await ev(`(() => { game.treasury.rome = 24; const poor = voteProblem(billNamed('emergency_levy')); game.treasury.rome = 25; const all = () => armies.filter((a) => a.power === player).reduce((n, a) => n + a.legions, 0); const n = all(); const why = callVote(billNamed('emergency_levy')); return [poor, why, all() - n, game.treasury.rome]; })()`);
    ok('a levy brings 2 legions for 25 Wealth, if it can be paid', levy[0].includes('cannot pay') && levy[1] === null && levy[2] === 2 && levy[3] === 0, levy);
    await ev('advanceTurn(); game.treasury.rome = 50');
    ok('no triumph without a victory', (await ev(`callVote(billNamed('grant_triumph'))`)).startsWith('No general has destroyed 5'));
    // His year as Consul ends here, so he is given another
    await ev(`(() => { advanceTurn(); PEOPLE.appoint(yourself(), 'emperor'); game.treasury.rome = 50; })()`);
    const lost = await ev(`(() => { const why = callVote(billNamed('grain_dole')); return [why, game.treasury.rome, senateOf(player).log[0].text]; })()`);
    ok('50 is not enough, and a defeat costs nothing', lost[0] === null && lost[1] === 50 && lost[2].startsWith('**Defeated:** Fund Grain Dole (50 Aye'), lost);
  }

  if (part === 'honors') {
    await go('#campaign/rome', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; game.treasury.rome = 100; changed(); showTab('court'); })()`);
    const T = `billNamed('grant_triumph')`;
    const O = `billNamed('grant_ovation')`;
    await pick('Grant Triumph');
    ok('nothing to honor: no vote, speech or bribe', await pg.isDisabled('#btnVote') && await pg.isDisabled('#btnSpeech') && await pg.isDisabled('#btnBribe') && (await txt('#senateHelp')).includes('No general has destroyed 5 or more legions of an enemy'));
    const army = (n) => `armies.filter((a) => a.power === player)[${n}]`;
    const foe = (legions, more = '') => `{ name: 'Host of the Samnites', legions: ${legions}, power: TRIBES[0] ${more} }`;
    ok('4 legions are too few', await ev(`rememberVictory(${army(0)}, ${foe(4)}) === null && !senateOf(player).victories.length`));
    ok('5 are enough', /has earned the right to ask for a Triumph, until Spring, 299 BC/.test(await ev(`rememberVictory(${army(0)}, ${foe(5)})`)));
    await ev(`rememberVictory(${army(2)}, ${foe(8)}); changed()`);
    const greater = `characterWith(${army(2)})`;
    ok('the greater victory comes first', await ev(`honorOf(${T}, player).startsWith('For ' + ${greater}.name)`) && (await txt('#billList')).includes('who destroyed the Host of the Samnites (8 legions)'), await ev(`honorOf(${T}, player)`));
    await shot('honors');
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('remembered after a refresh', await ev('JSON.stringify(snapshot())') === saved && await ev('senateOf(player).victories.length') === 2);
    const won = await ev(`(() => { UNREST.rollForRevolt = () => 0; const c = ${greater}; c.influence = 5; const why = callVote(${T}); return [why, c.influence, game.treasury.rome, senateOf(player).victories.length]; })()`);
    ok('he gains 2 Influence for 10 Wealth, and the victory is spent', won.join() === ',7,90,1', won);
    ok('the next has his turn without a year’s wait', await ev(`(() => { delete senateOf(player).roll; return voteProblem(${T}) === null && honorOf(${T}, player).startsWith('For ' + characterWith(${army(0)}).name); })()`));
    const no = await ev(`(() => { const c = characterWith(${army(0)}); const was = c.influence; const { rates } = ${T}; ${T}.rates = { patricians: [0, 0], trad: [0, 0], plebeians: [0, 0] }; callVote(${T}); ${T}.rates = rates; delete senateOf(player).roll; return [c.influence - was, game.treasury.rome, voteProblem(${T})]; })()`);
    ok('a refusal costs nothing, but he must win again', no[0] === 0 && no[1] === 90 && no[2].startsWith('No general'), no);
    const ovation = await ev(`(() => { const c = characterWith(${army(0)}); c.influence = 5; const line = rememberVictory(${army(0)}, ${foe(9, ', rising: provinces[0]')}); const both = [voteProblem(${T}), voteProblem(${O})]; callVote(${O}); return [line, both[0], both[1], c.influence, game.treasury.rome]; })()`);
    ok('rebels bring only an Ovation: 1 Influence for 5 Wealth', ovation[0].includes('an Ovation') && ovation[1] && ovation[2] === null && ovation[3] === 6 && ovation[4] === 85, ovation);
    await ev(`rememberVictory(${army(0)}, ${foe(6)}); senateOf(player).swayed.grant_triumph = [1, 2]`);
    const until = [];
    for (let i = 0; i < 5; i++) { await ev(`advanceTurn()`); until.push(await ev(`senateOf(player).victories.length`)); }
    ok('forgotten after 4 turns, with what was said for it', until[4] === 0 && !(await ev('senateOf(player).swayed.grant_triumph')), until);

    // A battle fought on the map, by the computer
    const fought = await ev(`(() => { const a = armies.find((o) => o.power.id === 'carthage' && characterWith(o)); const b = armies.find((o) => o.power.tribal); a.men = 90000; a.legions = 90; b.legions = 7; b.men = 7000; fightAll([{ attacker: a, defender: b }], () => {}); return [senateOf(a.power).victories.map((w) => w.foe + w.legions).join(), b.name + 7]; })()`);
    ok('battles are remembered, the computer’s too', fought[0] === fought[1], fought);
    const quiet = await ev(`(() => { for (const p of EMPIRES) senateOf(p).victories = []; for (const c of characters) c.influence = Math.min(c.influence, 8); for (let i = 0; i < 12; i++) advanceTurn(); return EMPIRES.flatMap((p) => senateOf(p).log).filter((l) => /Triumph|Ovation/.test(l.text) && l.turn > turn - 12).length; })()`);
    ok('and with no victories its consuls grant none', quiet === 0, quiet);
  }

  if (part === 'others') {
    await go('#campaign/rome', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; const c = characters.find((o) => o.power === player && !o.office && o.sex === 'm' && canAct(o)); game.you = c.id; game.treasury.rome = game.treasury.carthage = 100; changed(); showTab('court'); })()`);
    ok('a Senator may speak, but not bribe or call votes', !(await pg.isDisabled('#btnSpeech')) && await pg.isDisabled('#btnBribe') && await pg.isDisabled('#btnVote'), await txt('#senateHelp'));
    ok('and is told when the next vote is', (await txt('#senateHelp')).includes('The next vote is called in Winter, 300 BC.'));
    await pick('Grain Dole');
    await pg.click('#btnSpeech');
    await ev('advanceTurn(); advanceTurn()');
    ok('no vote before Winter', await ev('senateOf(player).roll') === null);
    await ev(`(() => { for (const v of provinces) if (v.power.id === 'carthage') v.unrest = 3; advanceTurn(); })()`);
    ok('then the consuls put what he spoke for', await ev(`senateOf(player).roll.bill`) === 'grain_dole' && (await txt('#notice')).includes('The Senate passes Fund Grain Dole, 5'), await txt('#notice'));
    ok('Carthage votes too, unseen', await ev(`Boolean(game.senates.carthage.roll)`) && !(await txt('#notice')).includes('Council'));
    await ev(`(() => { game.you = 'verginia'; changed(); showTab('court'); })()`);
    ok('a woman cannot speak there, but her husband can for her', await ev('speaker().id') === 'volumnius');
    await ev(`(() => { const p = holderOf('prefect', player); game.you = p.id; game.treasury.rome = 100; changed(); })()`);
    ok('a Praetor calls votes', !(await ev(`voteProblem(billNamed('grant_triumph')) || ''`)).startsWith('Only a'));
    await ev(`(() => { const s = snapshot(); delete s.senates; resumeFrom(s); loadCampaign(); changed(); })()`);
    ok('a game saved before all this opens', await ev(`senateOf(player).log.length === 1 && tallyOn(billNamed('lex_agraria'), player).aye === 41`));
    await go('#campaign/carthage', alone);
    await pg.click('[data-tab="court"]');
    ok('Carthage has its own council', /council of elders/i.test(await txt('#senatePage')) && /suffete/i.test(await txt('#senateCounts')) && !/Lex /i.test(await txt('#senatePage')));
  }
});

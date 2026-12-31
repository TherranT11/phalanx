// The event of each year, from 300 BC: its window, its laws, and what it does to Rome.
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, vis, wait, shot, go }) => {
  const click = (name) => pg.locator('#eventWindow').getByRole('button', { name }).click();
  /** Go straight to the turn an event is due, as a Consul or as someone else, and let it happen. */
  const jump = async (turn, { consul = true } = {}) => {
    await ev(`(() => {
      game.annals.showing = []; game.annals.law = null; UNREST.rollForRevolt = () => 0;
      const [con] = rulersOf(player); const other = characters.find((c) => c.power === player && c.office === 'aedile');
      game.you = ${consul} ? con.id : other.id; con.orders = [];
      game.turn = ${turn}; const notice = openYear(); changed({ notice });
    })()`);
    await wait(100);
  };
  const rome = 'provinces.find((v) => v.name === "Latium")';
  const nums = () => ev(`({ w: game.treasury.rome, m: game.sides.rome.morale, u: ${rome}.unrest })`);

  if (part === 'laws') {
    await go('#campaign/rome', { alone: true });
    ok('a new game opens with the first event', await vis('#eventWindow') && /law proposal · Spring, 300 BC \| Lex Valeria & Lex Ogulnia \| Tribunes move/i.test(await txt('#eventWindow')), await txt('#eventWindow'));
    await shot('annals-law');
    await pg.keyboard.press('Escape');
    await pg.keyboard.press('Escape');
    await wait(100);
    ok('Escape does not close it', await vis('#eventWindow'));
    await click('Go to the Senate');
    ok('its law leads the bills', !(await vis('#eventWindow')) && await vis('#senatePage') && /^Lex Valeria/.test(await txt('#billList button >> nth=0')) && await pg.locator('#billList button').count() === 6, await txt('#billList button >> nth=0'));
    await shot('annals-senate');
    const seats = () => ev(`houseOf(player).parties.map((p) => p.seats).join()`);
    const before = await nums();
    await ev(`(() => { sway(billNamed('lex_ogulnia'), 30); function sway(law, n) { const v = votesOn(law, player); game.senates.rome.swayed[law.id] = [...(game.senates.rome.swayed[law.id] || []), ...v.map((x, i) => x === 'aye' ? -1 : i).filter((i) => i >= 0).slice(0, n)]; } })()`);
    await ev('advanceTurn()');
    ok('voted on as the turn ends, and passed', await seats() === '73,20,7' && (await nums()).m >= before.m + 1 && await ev('game.senates.rome.moods.trad === -1 && !game.annals.law'), await seats());
    ok('100 seats still, with all their people', await ev(`(() => { const s = seatsOf(player); return s.length === 100 && s.filter((o) => o.party.id === 'plebeians').length === 7; })()`));
    ok('the law has left the list', await pg.locator('#billList button').count() === 5);
    const kept = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh, and it does not come up again', await ev('JSON.stringify(snapshot())') === kept && !(await vis('#eventWindow')));
    await jump(0);
    await ev(`(() => { game.annals.done = []; game.senates.rome.seats = { patricians: 75, trad: 20, plebeians: 5 }; introduceLaw(billNamed('lex_ogulnia'), player); votesOn; game.senates.rome.swayed = {}; const u = ${rome}.unrest; window.u = u; callVote(billNamed('lex_ogulnia')); })()`);
    ok('defeated: a seat is lost, and Unrest rises', await seats() === '76,20,4' && await ev(`${rome}.unrest === window.u + 1`), await seats());
    ok('no man loses his place', await ev(`characters.filter((c) => ['dentatus', 'coruncanius', 'fabricius', 'ogulnius', 'flavius'].includes(c.id)).every((c) => !(c.office || c.career === 'senator') || seatsOf(player).some((s) => s.c === c))`));
    await jump(36);
    await click('Okay');
    await ev(`(() => { game.treasury.rome = 50; game.senates.rome.swayed.venusia = Array.from({ length: 60 }, (_, i) => i); for (const n of ['Daunia', 'Campania']) provinces.find((v) => v.name === n).unrest = 3; })()`);
    ok('the colony is voted for, and paid for', await ev(`(callVote(billNamed('venusia')), game.treasury.rome === 30 && game.annals.colony.city === 'Venusia')`));
    ok('it stops one raid a year', await ev(`(() => { const r = [{ tribe: TRIBES[0], province: provinces.find((v) => v.name === 'Daunia') }, { tribe: TRIBES[0], province: ${rome} }]; const a = guardByColony(r), b = guardByColony(r); return a.raids.length === 1 && a.news.length === 1 && b.raids.length === 2; })()`));
    ok('and calms its neighbors each year', await ev(`(() => { game.turn = 40; tendAnnals(); return provinces.filter((v) => ['Daunia', 'Campania'].includes(v.name)).every((v) => v.unrest === 2); })()`));
    await ev(`(() => { showTab('map'); const v = DATA.cities.find((c) => c.name === 'Venusia'); flyTo({ x: v.x, y: v.y, scale: 3 }, 0.01); })()`);
    await wait(600);
    await shot('annals-colony');
  }

  if (part === 'raids') {
    await go('#campaign/rome', { alone: true });
    await jump(7);
    ok('the Senones set out', /The Senones are marching on Alba Fucens, in Marsica/.test(await txt('#eventWindow')), await txt('#eventLines'));
    await click('Okay');
    await ev(`(() => { const v = provinces.find((o) => o.name === 'Marsica'); v.unrest = 3; advanceTurn(); })()`);
    ok('they lay the province waste', await ev(`(() => { const v = provinces.find((o) => o.name === 'Marsica'); return v.unrest >= 3 && taxOf(v) === 0 && farmsOf(v).every((f) => f.stripped); })()`), await ev(`provinces.find((o) => o.name === 'Marsica').unrest`));
    ok('relations are worse', await ev(`levelName(tribeNamed('senones'), player)`) === 'War');
    await ev('game.annals.showing = []; changed(); advanceTurn()');
    ok('then they go home', await ev(`provinceAt(hostOf(tribeNamed('senones'))).name`) === 'Senones' && await ev(`!game.annals.missions.length`));
    ok('no harvest, and no tax for a year', await ev(`(() => { const v = provinces.find((o) => o.name === 'Marsica'), s = v.store; advanceTurn(); const none = v.store <= s, barred = !canBeTaxed(v); while (game.turn < 13) advanceTurn(); return none && barred && canBeTaxed(v); })()`));
    ok('raiders can be attacked without breaking the peace', await ev(`(() => { game.annals.missions = [{ army: 'umbri-1', kind: 'raid' }]; const a = armies.find((o) => o.power === player), r = breaksPeace(a, armyById('umbri-1')); game.annals.missions = []; return !r && breaksPeace(a, armyById('umbri-1')); })()`));

    await ev('sessionStorage.clear(); game.player = null');
    await go('#campaign/rome', { alone: true });
    await ev(`setLevel(tribeNamed('etrusci'), player, 2); game.treasury.rome = 40`);
    await jump(13);
    ok('a Consul decides about the Etruscans', await pg.locator('#eventChoices button').count() === 3 && /You are Consul/.test(await txt('#eventAsk')), await txt('#eventChoices'));
    await shot('annals-etruscans');
    await click('Leave it to the legions');
    ok('the outcome is shown', /The legions are to stop them/.test(await txt('#eventLines')));
    await click('Okay');
    await ev(`showTab('diplomacy')`);
    ok('an ongoing conflict', /Ongoing Conflict/i.test(await txt('#conflicts')) && /Etruscan Raiders/.test(await txt('#conflicts')), await txt('#conflicts'));
    const was = await nums();
    await ev('advanceTurn()');
    ok('in Latium after a turn', await ev(`provinceAt(armyById('etrusci-raid')).name`) === 'Latium');
    await ev('advanceTurn()');
    const now = await nums();
    ok('at Rome after two, and gone', now.m === was.m - 2 && await ev(`!armyById('etrusci-raid') && !characters.some((c) => c.office === 'captain')`), [was, now]);
    await ev('game.annals.done = []; game.treasury.rome = 40');
    await jump(13);
    await click('Leave it to the legions');
    await click('Okay');
    await pg.locator('#conflicts').getByRole('button', { name: 'Pay 15 Wealth' }).click();
    ok('bought off from the Diplomacy page', await ev(`!armyById('etrusci-raid') && game.treasury.rome === 25`) && !(await vis('#conflicts')), await ev(`[Boolean(armyById('etrusci-raid')), game.treasury.rome, conflicts().map((c) => c.title)]`));
    await ev('game.annals.done = []');
    await jump(13);
    await ev(`(() => { const r = Math.random; Math.random = () => 0.99; document.querySelector('#eventChoices [value="parley"]').click(); Math.random = r; })()`);
    ok('or talked home, for an action', await ev(`!armyById('etrusci-raid') && yourself().orders.length === 1`), await txt('#eventLines'));
  }

  if (part === 'war') {
    await go('#campaign/rome', { alone: true });
    await jump(8);
    await click('Okay');
    await ev(`showTab('diplomacy')`);
    ok('the war is on', await ev(`levelName(tribeNamed('samnites'), player)`) === 'War' && /Third Samnite War/.test(await txt('#conflicts')), await txt('#conflicts'));
    await shot('annals-war');
    ok('and no envoy or bribe can end it', await ev(`['gift', 'truce'].every((e) => /only end in Bovianum/.test(envoyProblem(tribeNamed('samnites'), e))) && !bribable(player).includes(tribeNamed('samnites'))`));
    await ev(`(() => { window.spare = Math.random; Math.random = () => 0.99; const h = hostOf(tribeNamed('samnites')); h.legions = 10; h.men = 10000; })()`);
    ok('they raise more men', await ev(`(() => { game.turn = 9; tendAnnals(); return hostOf(tribeNamed('samnites')).legions; })()`) === 13);
    ok('the destroyed host comes back', await ev(`(() => { const t = tribeNamed('samnites'), h = hostOf(t); game.armies = armies.filter((a) => a !== h); game.characters = characters.filter((c) => c.army !== h); const peace = sueForPeace(t); tendAnnals(); Math.random = window.spare; return /war goes on/.test(peace) && levelOf(t, player) === 0 && hostOf(t).legions === 3 && hasCommand(hostOf(t)); })()`));
    const kept = await ev('JSON.stringify(snapshot())');
    ok('all of it survives a save', await ev(`(() => { resumeFrom(JSON.parse(${JSON.stringify(kept)})); loadCampaign(); return JSON.stringify(snapshot()); })()`) === kept);
    await ev(`(() => { const a = armies.find((o) => o.power === player), c = DATA.cities.find((o) => o.name === 'Bovianum'); window.taker = a.id; Object.assign(a, standingRoomNear(c)); })()`);
    ok('not over while their host is there', await ev('endWar().length') === 0);
    const w = (await nums()).w;
    ok('over once it is gone', await ev(`(() => { const t = tribeNamed('samnites'), h = hostOf(t); h.x = armies.find((o) => o.id === 'rome-III').x; h.y = armies.find((o) => o.id === 'rome-III').y; return endWar()[0]; })()`).then((s) => /The Third Samnite War is over/.test(s)));
    const gained = (await nums()).w - w;
    ok('with 4D6 Wealth', gained >= 4 && gained <= 24, gained);

    await ev(`game.annals.done = []; game.annals.war = { tribe: 'samnites', since: 8 }`);
    await jump(20);
    ok('the coalition, 5 legions from each', await ev(`armyById('coalition').legions`) === 20, await txt('#eventLines'));
    await click('Okay');
    ok('beating it', await ev(`(() => { const c = armyById('coalition'), a = armyById(window.taker), m = game.sides.rome.morale; ${rome}.unrest = 5; const n = markBattle(a, c, c); return game.sides.rome.morale === m + 2 && ${rome}.unrest === 2 && /is broken/.test(n[0]); })()`));
    await jump(29);
    ok('Aquilonia: 3 more Strength', await ev(`JSON.stringify(edgesFor(armyById(window.taker), hostOf(tribeNamed('samnites'))).attacker)`) === '[{"n":3,"why":"Aquilonia"}]');
    ok('for a year', await ev(`(game.turn = 33, edgesFor(armyById(window.taker), hostOf(tribeNamed('samnites'))).attacker.length)`) === 0);
  }

  if (part === 'omens') {
    await go('#campaign/rome', { alone: true });
    await ev('game.treasury.rome = 40; changed()');
    let was = await nums();
    await jump(18);
    ok('Morale falls at once', (await nums()).m === was.m - 1);
    await shot('annals-omen');
    await click('Pay for the rites');
    ok('rites win it back and 1 more', (await nums()).m === was.m + 1 && (await nums()).w === was.w - 10);
    await click('Okay');
    await ev('game.annals.done = []; game.treasury.rome = 5');
    await jump(18);
    ok('they cannot be paid for with too little', await pg.locator('#eventChoices [value="pay"]').isDisabled());
    await click('Ignore it');
    ok('then the next attack is weaker', await ev(`edgesFor(armies.find((a) => a.power === player), armyById('umbri-1')).attacker[0].n`) === -1);
    ok('once', await ev(`(() => { const a = armies.find((o) => o.power === player); markBattle(a, armyById('umbri-1'), a); return edgesFor(a, armyById('umbri-1')).attacker.length; })()`) === 0);
    await click('Okay');
    await ev('game.annals.done = []; game.treasury.rome = 40');
    await jump(18, { consul: false });
    ok('others are told what the Consul chose', /Consul .* decides: /.test(await txt('#eventLines')) && await pg.locator('#eventChoices button').count() === 1, await txt('#eventLines'));
    await shot('annals-told');
    await click('Okay');
    await ev(`setLevel(tribeNamed('umbri'), player, 1); game.treasury.rome = 40`);
    await jump(27);
    await click('Pay for the truce');
    ok('the Umbrians are kept Neutral for a year', await ev(`levelName(tribeNamed('umbri'), player) === 'Neutral' && relation(tribeNamed('umbri'), player).bribe.until === 31 && game.treasury.rome === 28`));
    await click('Okay');
    await ev('game.annals.done = []');
    await jump(27);
    await click('Refuse');
    ok('or refused, and a skirmish follows', await ev(`levelName(tribeNamed('umbri'), player)`) === 'Aggressive' && /skirmish/.test(await txt('#eventLines')), await txt('#eventLines'));
    await click('Okay');
    was = await nums();
    await jump(34);
    const now = await nums();
    ok('plague', now.m === Math.max(0, was.m - 5) && now.u === was.u + 2, [was, now, await txt('#eventLines')]);
    ok('soldiers cost 5 more for a year', await ev(`legionCost(player) === 11 && cohortsCost(player) === 6 && (game.turn = 38, legionCost(player) === 6)`));
  }

  if (part === 'others') {
    await go('#campaign/carthage', { alone: true });
    ok('Carthage is shown nothing', !(await vis('#eventWindow')) && await ev('game.annals.done.length') === 1);
    await ev('while (game.turn < 8) advanceTurn()');
    ok('but hears of it', await ev(`game.events.some((e) => e.text === 'News from Rome: Third Samnite War.')`));
    await ev(`showTab('diplomacy')`);
    ok('and has no conflict of its own', !(await vis('#conflicts')));
    ok('Rome goes to take Bovianum', await ev(`(() => { const h = hostOf(tribeNamed('samnites')); h.legions = 2; h.men = 2000; return [...planRelief().values()].some((o) => o.foe === h); })()`));
    await go('#campaign/east', { alone: true });
    ok('395 AD has none', !(await vis('#eventWindow')) && await ev('!openYear().length && (advanceTurn(), game.turn === 1)'));
  }
});

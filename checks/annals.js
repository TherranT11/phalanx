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

    ok('they are conquered', await ev(`!hostOf(tribeNamed('samnites')) && !rulerOfTribe(tribeNamed('samnites')) && game.conquered.samnites.by`) === 'rome');
    await ev(`(resumeFrom(JSON.parse(${JSON.stringify(kept)})), loadCampaign(), changed())`);
    await ev(`game.annals.done = []; game.annals.wars = [{ tribe: 'samnites', since: 8 }]`);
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

  /** Close whatever window is open, and let events come up again. */
  const reset = () => ev('sessionStorage.clear(); game.annals.done = []; game.annals.showing = []; changed()');
  const put = (id, city) => ev(`(() => { const a = armies.find((o) => o.power === player); Object.assign(a, standingRoomNear(DATA.cities.find((c) => c.name === ${JSON.stringify(city)}))); window.taker = a.id; })()`);
  const level = (id) => ev(`levelName(tribeNamed('${id}'), player)`);

  if (part === 'statutes') {
    await go('#campaign/rome', { alone: true });
    const vote = (id, pass) => ev(`(() => { game.annals.law = '${id}'; game.senates.rome.swayed['${id}'] = ${pass} ? Array.from({ length: 60 }, (_, i) => i) : []; ${pass} || (game.senates.rome.moods = { patricians: -30, trad: 0 }); callVote(billNamed('${id}')); ${pass} || (game.senates.rome.moods = {}); })()`);
    const seats = () => ev(`houseOf(player).parties.map((p) => p.seats).join()`);
    await jump(44);
    ok('Tresviri Capitales', /Tresviri Capitales/.test(await txt('#eventWindow')) && await ev('game.annals.law') === 'tresviri');
    await click('Okay');
    await vote('tresviri', true);
    ok('passed: a seat moves', await seats() === '76,20,4', await seats());
    ok('the first rise of Unrest is smaller, once a year', await ev(`(() => { const v = ${rome}; v.unrest = 2; game.annals.watch.was = 0; tendAnnals(); const a = v.unrest; v.unrest = 3; tendAnnals(); return a + ',' + v.unrest; })()`) === '1,3');
    ok('never below 0', await ev(`(() => { const v = ${rome}; game.annals.watch = { province: 'Latium', was: 0, next: 0 }; v.unrest = 0; tendAnnals(); return v.unrest; })()`) === 0);
    await ev('game.annals.watch = null; game.turn = 44');
    await vote('tresviri', false);
    ok('failed: an empty treasury costs Unrest as the year ends', await ev(`(() => { const v = ${rome}; v.unrest = 0; game.treasury.rome = 0; game.turn = 47; tendAnnals(); const a = v.unrest; game.turn = 48; tendAnnals(); game.turn = 49; tendAnnals(); return a + ',' + v.unrest; })()`) === '0,1');

    await ev(`(() => { game.treasury.rome = 40; provinces.find((v) => v.name === 'Campania').estates = 2; })()`);
    await jump(57);
    await click('Okay');
    const w = (await nums()).w;
    const tax = await ev(`taxOf(provinces.find((v) => v.name === 'Campania'))`);
    await vote('lex_aquilia', true);
    ok('Lex Aquilia brings 10 Wealth', (await nums()).w === w + 10);
    ok('each estate owes 1 more, once', await ev(`taxOf(provinces.find((v) => v.name === 'Campania'))`) === tax + 2 && await ev(`(() => { const v = provinces.find((o) => o.name === 'Campania'), c = yourself(); c.orders = [{ kind: 'tax', cost: 0, province: v.name, amount: taxOf(v), skim: 0 }]; carryOutOrders(); return taxOf(v); })()`) === tax, tax);
    const before = await seats();
    await vote('lex_aquilia', false);
    ok('or a seat is lost', await seats() === before.replace(/^(\d+),(\d+)/, (_, a, b) => (a - 1) + ',' + (Number(b) + 1)), await seats());

    await jump(52);
    await click('Okay');
    await ev(`${rome}.unrest = 0`);
    const m = (await nums()).m;
    await vote('lex_hortensia', false);
    ok('Lex Hortensia fails: the people leave', (await nums()).m === m - 1 && (await nums()).u === 2 && await ev('game.annals.secession') === 1);
    await ev(`showTab('diplomacy')`);
    ok('which is shown', /Secession to the Janiculum/.test(await txt('#conflicts')));
    await ev(`(game.turn = 56, tendAnnals(), changed())`);
    ok('it returns in Spring, with votes for it', /3 senators give way/.test(await txt('#eventWindow')) && await ev('game.annals.law') === 'lex_hortensia', await txt('#eventLines'));
    await shot('annals-hortensia');
    await click('Okay');
    await vote('lex_hortensia', false);
    ok('failing again costs nothing more', (await nums()).m === m - 1 && (await nums()).u === 2 && await ev('game.annals.secession') === 2);
    await vote('lex_hortensia', true);
    ok('passed: they come back, and Morale with them', (await nums()).m === m && (await nums()).u === 1 && await ev('game.annals.secession') === 0 && await ev('game.senates.rome.seats.plebeians') === 7 && await ev('game.senates.rome.moods.patricians') === -1, await seats());
    const kept = await ev('JSON.stringify(snapshot())');
    ok('all of it survives a save', await ev(`(() => { resumeFrom(JSON.parse(${JSON.stringify(kept)})); loadCampaign(); return JSON.stringify(snapshot()); })()`) === kept);
    ok('a save from before still has its war', await ev(`(() => { const s = JSON.parse(${JSON.stringify(kept)}); delete s.annals.wars; delete s.annals.fines; s.annals.war = { tribe: 'samnites', since: 8 }; resumeFrom(s); loadCampaign(); return inGreatWar(tribeNamed('samnites'), player) && game.annals.fines.length === 0; })()`));
  }

  if (part === 'north') {
    await go('#campaign/rome', { alone: true });
    await jump(41);
    await click('Okay');
    const edge = (foe) => ev(`edgesFor(armies.find((a) => a.power === player), ${foe}).attacker.map((e) => e.n + e.why).join()`);
    ok('1 more Strength against the Picentes', await edge(`hostOf(tribeNamed('picentes'))`) === '1Sabine push' && await edge(`hostOf(tribeNamed('bruttii'))`) === '');
    ok('but not when they attack', await ev(`edgesFor(hostOf(tribeNamed('picentes')), armies.find((a) => a.power === player)).defender.length`) === 0);
    const attack = (id) => ev(`(() => { const s = JSON.stringify(snapshot()), a = armies.find((o) => o.power === player), foe = hostOf(tribeNamed('${id}')), m = game.sides.rome.morale; a.target = foe; const line = takeOffence(a, foe), out = [m - game.sides.rome.morale, levelName(foe.power, player), /costs no Morale/.test(line)].join(); resumeFrom(JSON.parse(s)); loadCampaign(); return out; })()`);
    ok('attacking them undeclared is war, but costs no Morale', await attack('picentes') === '0,War,true', await attack('picentes'));
    ok('attacking anyone else still does', await attack('bruttii') === '5,War,false', await attack('bruttii'));
    await put('taker', 'Asculum');
    ok('their host still stands', await ev('endPush().length') === 0);
    let was = await nums();
    await ev(`game.armies = armies.filter((a) => a.power.id !== 'picentes'); game.characters = characters.filter((c) => c.power.id !== 'picentes')`);
    ok('tribute once it is gone', /in tribute/.test(await ev('endPush()[0]')) && (await nums()).m === was.m + 1 && (await nums()).w > was.w && (await nums()).w <= was.w + 6);
    await go('#campaign/east', { alone: true });
    await go('#campaign/rome', { alone: true });
    await reset();
    await jump(41);
    ok('or worse relations after a year', await ev(`(() => { const a = levelOf(tribeNamed('picentes'), player); game.turn = 45; tendAnnals(); return a - levelOf(tribeNamed('picentes'), player); })()`) === 1);

    await reset();
    await ev('game.treasury.rome = 40');
    await jump(50);
    await shot('annals-dark');
    was = await nums();
    await click('Pay for sacrifices');
    ok('dark skies can be paid away', (await nums()).w === was.w - 10 && (await nums()).m === was.m && await ev('!game.annals.dark'));
    await click('Okay');
    await reset();
    await jump(50);
    await click('Ignore it');
    ok('or cost Morale and grain', (await nums()).m === was.m - 1 && await ev(`farms.filter((f) => f.province.power === player && blightOn(f) === 1).every((f) => ['Latium', 'Marsica'].includes(f.province.name)) && farms.some((f) => blightOn(f) === 1)`));
    ok('for one harvest', await ev(`(game.turn = 53, tendAnnals(), game.annals.dark) && (game.turn = 54, tendAnnals(), !game.annals.dark)`));
    await click('Okay');

    await jump(63);
    ok('the Boii set out, under whoever leads them', /Warbands under Atis/.test(await txt('#eventText')) && /The Boii are marching on/.test(await txt('#eventLines')), await txt('#eventLines'));
    await click('Okay');
    ok('they plunder, but leave the harvest and Assets', await ev(`(() => { const m = game.annals.missions[0], a = armyById(m.army); Object.assign(a, m.goal); const r = tendMissions().raids[0]; const line = sack(r); return r.sack === 'light' && !canBeTaxed(r.province) && /plundered/.test(line) && farmsOf(r.province).every((f) => !f.stripped); })()`));

    await reset();
    await ev(`game.annals.missions = []; setLevel(tribeNamed('boii'), player, 2)`);
    was = await nums();
    const north = await ev(`(() => { const a = armies.filter((o) => o.power === player && o.legions > 1).sort((p, q) => p.y - q.y)[0]; window.north = a; return a.legions; })()`);
    await jump(65);
    ok('Arretium', await ev('window.north.legions') === north - 1 && (await nums()).m === was.m - 2 && await level('senones') === 'War' && await level('boii') === 'War', await txt('#eventLines'));
    await click('Okay');
    await jump(68);
    ok('Lake Vadimo', await ev(`armyById('vadimo').legions === 15 && provinceAt(armyById('vadimo')) !== null`), await txt('#eventLines'));
    await click('Okay');
    await ev(`showTab('diplomacy')`);
    ok('is an ongoing conflict', /Host of Lake Vadimo/.test(await txt('#conflicts')));
    was = await nums();
    ok('avenged', /Arretium is avenged/.test(await ev(`(() => { setLevel(tribeNamed('etrusci'), player, 1); return markBattle(armies.find((a) => a.power === player), armyById('vadimo'), armyById('vadimo'))[0]; })()`)) && (await nums()).m === was.m + 2 && (await nums()).w >= was.w + 2 && await level('etrusci') === 'Aggressive');
    ok('or beaten', await ev(`(() => { game.annals.missions = [{ army: 'vadimo', kind: 'hunt', name: 'vadimo', until: 99 }]; ${rome}.unrest = 0; const a = armies.find((o) => o.power === player); markBattle(armyById('vadimo'), a, a); return ${rome}.unrest; })()`) === 1);
  }

  if (part === 'south') {
    await go('#campaign/rome', { alone: true });
    await ev('game.treasury.rome = 40; changed()');
    await jump(74);
    ok('the Tarentines sink a squadron', /Philokles’s galleys/.test(await txt('#eventText')) && await level('tarentini') === 'Aggressive', await txt('#eventText'));
    await shot('annals-tarentum');
    await click('Demand satisfaction');
    await click('Okay');
    await ev(`showTab('diplomacy')`);
    ok('an ultimatum', /Tarentine Ultimatum/.test(await txt('#conflicts')) && await ev(`bribable(player).includes(tribeNamed('tarentini'))`));
    const kept = await ev('JSON.stringify(snapshot())');
    ok('a bribe averts it', await ev(`(() => { carryOutBribe(yourself(), { tribe: 'tarentini', cost: 5 }); game.turn = 75; tendAnnals(); return levelName(tribeNamed('tarentini'), player); })()`) === 'Neutral');
    await ev(`(resumeFrom(JSON.parse(${JSON.stringify(kept)})), loadCampaign(), game.turn = 75, tendAnnals(), changed())`);
    ok('or it is war', await level('tarentini') === 'War');
    await reset();
    await ev(`setLevel(tribeNamed('tarentini'), player, 3)`);
    const was = await nums();
    await jump(74);
    await click('Stand down');
    ok('or Rome stands down', (await nums()).m === was.m - 2 && await ev('game.senates.rome.seats.trad') === 19);
    await click('Okay');

    await jump(76);
    ok('the Epirots land at Taras', await ev(`provinceAt(hostOf(tribeNamed('epirotae'))).name`) === 'Magna Graecia' && await level('epirotae') === 'War' && await level('tarentini') === 'War', await txt('#eventLines'));
    await click('Okay');
    await ev(`showTab('diplomacy')`);
    ok('a war no envoy can end', /Epirote War/.test(await txt('#conflicts')) && await ev(`/Taras is taken/.test(envoyProblem(tribeNamed('epirotae'), 'truce'))`), await txt('#conflicts'));
    await shot('annals-epirus');
    await ev(`(() => { showTab('map'); const h = hostOf(tribeNamed('epirotae')); flyTo({ x: h.x, y: h.y, scale: 3 }, 0.01); })()`);
    await wait(500);
    await shot('annals-landing');
    ok('the phalanx is stronger', await ev(`JSON.stringify(edgesFor(armies.find((a) => a.power === player), hostOf(tribeNamed('epirotae'))).defender)`) === '[{"n":1,"why":"phalanx"}]');
    const held = await ev(`(() => { const h = hostOf(tribeNamed('epirotae')), a = armies.find((o) => o.power === player), was = { x: a.x, y: a.y }; directArmies(); const still = !h.target && !h.route.length && h.legions === 20; Object.assign(a, standingRoomNear(DATA.cities.find((c) => c.name === 'Brundisium'))); directArmies(); const fights = h.target === a; Object.assign(a, was); game.turn = 81; directArmies(); return [still, fights, h.route.length > 0, h.legions].join(); })()`);
    ok('they hold Taras, and fight who comes near', held === 'true,true,true,20', held);
    await jump(81);
    ok('elephants', await ev(`(() => { const { hand } = characterWith(hostOf(tribeNamed('epirotae'))).cards; return hand.length === 5 && hand.filter((n) => n === 7).length === 2; })()`) && await ev(`BATTLE.CARD_NAMES[7]`) === 'War Elephants');
    await click('Okay');
    ok('a defeat that turn costs more, once', await ev(`(() => { const a = armies.find((o) => o.power === player), h = hostOf(tribeNamed('epirotae')), m = game.sides.rome.morale, l = levelOf(tribeNamed('bruttii'), player); markBattle(h, a, a); markBattle(h, a, a); return (m - game.sides.rome.morale) + ',' + (l - levelOf(tribeNamed('bruttii'), player)); })()`) === '1,1');
    const saved = await ev('JSON.stringify(snapshot())');
    const w = (await nums()).w;
    ok('over when their army is destroyed', /army of the Epirots is destroyed. The Epirote War is over/.test(await ev(`(() => { game.armies = armies.filter((a) => a.power.id !== 'epirotae'); game.characters = characters.filter((c) => c.power.id !== 'epirotae'); return endWar()[0]; })()`)) && (await nums()).w >= w + 5 && (await nums()).w <= w + 30 && await level('tarentini') === 'Neutral');
    await ev(`(resumeFrom(JSON.parse(${JSON.stringify(saved)})), loadCampaign(), changed())`);
    await put('taker', 'Taras');
    ok('not by standing in Taras beside them', await ev('endWar().length') === 0);
    ok('but once they have left it, and then they sail home', await ev(`(() => { for (const a of armies.filter((o) => ['epirotae', 'tarentini'].includes(o.power.id))) Object.assign(a, standingRoomNear(DATA.cities.find((c) => c.name === 'Capua'))); const n = endWar(); return /holds Taras/.test(n[0]) && provinceAt(hostOf(tribeNamed('epirotae'))).name; })()`) === 'Epirus');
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

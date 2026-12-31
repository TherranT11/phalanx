// Being one character: whose orders are yours, what the rest do, and what follows your death.
const check = require('./helper');

check(async ({ begin, part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  const alone = { alone: true, couriers: true };
  const buttons = () => pg.$$eval('.sheet .actions button', (l) => l.map((b) => b.textContent).join(', '));
  const open = async (name) => {
    await pg.click('[data-tab="characters"]');
    await pg.click('.roster button:has-text("' + name + '")');
  };
  const inOrder = (id) => `characters.find((c) => c.id === '${id}')`;

  if (part === 'choose') {
    await go('#choose/fall-of-the-empire', alone);
    ok('everyone in both empires is offered', (await pg.locator('.person').count()) === await ev('PEOPLE.PEOPLE.filter((p) => p.power !== "parthia").length'));
    await pg.click('.person:has-text("Stilicho")');
    ok('says who comes with him', /Serena \(wife, 29\).*Maria \(child, 10\).*Eucherius \(child, 6\)/.test(await txt('#chosenFamily')), await txt('#chosenFamily'));
    await shot('h-choose');
    await pg.click('.person:has-text("Honorius")');
    ok('warns of a child', (await txt('#chosenDuties')).includes('can do nothing for 8 years'), await txt('#chosenDuties'));
    const title = await pg.locator('.person:has-text("Stilicho") span').first().textContent();
    await begin('Stilicho');
    await wait(1800);
    await open('Stilicho');
    ok('(you) on the sheet', (await txt('.sheet h2')) === 'Stilicho (you)' && (await txt('#youName')) === 'Stilicho', await txt('.sheet h2'));
    ok('with the title shown before', (await ev(`roleOf(${inOrder('stilicho')})`)).startsWith(title), title);
    ok('family at the top of the list', (await txt('.roster tr:nth-child(3)')).startsWith('Serena (your wife)') || (await txt('.roster')).includes('Maria (your daughter)'));
    await shot('h-sheet');
    await open('Symmachus');
    ok('no orders for anyone else', (await buttons()) === '' && (await txt('.sheet')).includes('Only Symmachus decides what Symmachus does.'));
    ok('and the rules refuse them too', (await ev(`giveOrder(${inOrder('symmachus')}, { kind: 'donative', cost: 3 })`)) === 'Symmachus does not take your orders.');
    const before = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('still him after a refresh', (await ev('JSON.stringify(snapshot())')) === before && (await txt('#youName')) === 'Stilicho');
    await ev('saveGame()');
    await go('', alone);
    await pg.click('#btnLoad');
    ok('saved games say who', (await txt('#savedGames')).includes('as Stilicho'), await txt('#savedGames'));
  }

  if (part === 'legate') {
    await go('#campaign/east', alone);
    await ev(`(() => { const c = characters.find((o) => o.power === player && o.office === 'legate'); game.you = c.id; changed(); })()`);
    ok('his own army obeys him', await ev('(() => { const a = yourself().army; return obeysYou(a) && leadsIt(a) && !awaitsCourier(a); })()'));
    ok('no other does', await ev('armies.filter((a) => a.power === player && obeysYou(a)).length') === 1);
    await ev(`(() => { const a = yourself().army; select({ army: a }); orderMarch(farmsOf(provinceAt(a))[1]); })()`);
    ok('it sets out at once', await ev('yourself().army.stops.length > 0'));
    await ev(`(() => { const a = armies.find((o) => o.power === player && !obeysYou(o)); select({ army: a }); orderMarch(farmsOf(provinceAt(a))[1]); })()`);
    ok('the others stay put', await ev('army.stops.length === 0 && !game.couriers.length') && (await txt('#armyHint')).startsWith('It does not take your orders, only those of '), await txt('#armyHint'));
    await shot('h-legate');
    await open(await ev('yourself().name'));
    ok('he can move and train', (await buttons()) === 'Move, Train Army, Train Cohorts' + (await ev('maySeek(yourself())') ? ', Seek to Marry' : ''), await buttons());
    await pg.click('[data-tab="diplomacy"]');
    ok('and sends no envoys', (await ev(`envoyProblem(TRIBES[0], 'war')`)) === 'Only Arcadius can send envoys.');
    // The Emperor and governors carry on without him
    await ev('UNREST.rollForRevolt = () => 0; game.treasury.east = 60; for (const v of provinces) { v.unrest = 0; v.store = 99; }');
    const vacant = await ev('vacancies(player).length');
    await ev('advanceTurn()');
    ok('governors tax without being told', await ev('provincesOf(player).some((v) => v.treasury > 0)'));
    ok('and the Emperor fills his posts', await ev('vacancies(player).length') < vacant, vacant);
  }

  if (part === 'ruler') {
    await go('#campaign/east', alone);
    ok('an address with no choice made: you are the ruler', (await ev('yourself().id')) === 'arcadius');
    ok('every army takes his orders', await ev('armies.filter((a) => a.power === player).every(obeysYou)'));
    ok('but by courier', await ev(`armies.some((a) => a.power === player && awaitsCourier(a))`));
    await open('Aelia Eudoxia');
    ok('and he speaks for his wife', (await buttons()).startsWith('Move'), await buttons());
    ok('not for his governors', await ev(`(() => { const g = characters.find((c) => c.power === player && c.office === 'governor'); return giveOrder(g, { kind: 'tax', cost: 0, province: g.province.name, amount: 1, skim: 0 }).includes('does not take your orders'); })()`));
    const fight = (mine) => ev(`(() => {
      window.EMPIRE_BATTLE.RULES.meet = 25;
      const a = armies.find((o) => o.power === player && characterWith(o) && characterWith(o).office !== 'emperor' && o.legions > 3);
      if (${mine}) { const you = yourself(); joinArmy(you, a); }
      const t = armies.find((o) => o.power.tribal);
      let asked = null;
      fightAll([{ attacker: a, defender: t }], (lines) => { asked = lines; });
      const yours = Boolean(game.battle?.player);
      abandonBattles();
      return [yours, asked && asked.join(' ')];
    })()`);
    const [yours, lines] = await fight(false);
    ok('a legate fights his own battle, and it is reported with the score', !yours && / destroyed .* in .*, \d+ to \d+, losing/.test(lines), lines);
    const [led] = await fight(true);
    ok('one you lead yourself is yours to fight', led);
    await go('#campaign/west', alone);
    ok('West: Stilicho, as regent', (await ev('yourself().id')) === 'stilicho' && await ev('mayOrder(yourself(), "donative")'));
  }

  if (part === 'nobody') {
    await go('#campaign/east', alone);
    await ev(`(() => { game.you = 'hypatia'; changed(); })()`);
    await open('Hypatia');
    ok('no title: only Move', (await buttons()) === 'Move');
    ok('no army is hers', await ev('!armies.some(obeysYou)'));
    await ev(`(() => { select({ character: yourself() }); orderTravel(null, { city: DATA.cities.find((c) => c.name === 'Antiochia') }); })()`);
    ok('she can travel', await ev('yourself().stops.length > 0'));
    for (let i = 0; i < 6; i++) await ev('advanceTurn()');
    ok('six turns pass without her', await ev('turn') === 6 && await ev('yourself().city?.name') === 'Antiochia');
    await ev(`(() => { game.you = 'anthemius'; const c = yourself(); PEOPLE.appoint(c, 'governor', provincesOf(player)[0]); game.characters.filter((o) => o !== c && o.province === c.province).forEach((o) => PEOPLE.appoint(o, null)); c.province.treasury = 9; game.requests = []; })()`);
    await ev(`(() => { const c = yourself(); const a = characters.find((o) => o.office === 'aerarii' && o.power === player) || characters.find((o) => o.power === player && !o.office && o.sex === 'm'); a.orders = [{ kind: 'remit', cost: 0, provinces: provincesOf(player).slice(0, 3).map((v) => v.name) }]; carryOutOrders(); changed(); })()`);
    ok('as a governor you are asked for taxes, for your own province alone', await ev('game.requests.length === 1 && nextRequest().province === yourself().province.name'));
  }

  if (part === 'death') {
    await go('#campaign/west', alone);
    const die = () => ev(`(() => {
      const c = yourself();
      const a = armies.find((o) => o.power === player && o.legions < 9);
      for (const o of characters) if (o.army === a) o.army = null; // nobody is there to play cards
      c.army = a; a.legions = 1;
      const t = armies.find((o) => o.power.tribal);
      t.legions = 60;
      window.EMPIRE_BATTLE.RULES.meet = 25;
      let news = null;
      fightAll([{ attacker: a, defender: t }], (lines) => { news = lines; changed({ notice: lines }); });
      let n = 0;
      while (game.battle && n++ < 50) game.battle.result ? leaveBattle() : playerMove(-1);
      return [characters.includes(c), game.you, news.join(' ')];
    })()`);
    const [alive, you, news] = await die();
    ok('Stilicho falls: you are Serena', !alive && you === 'serena' && news.includes('You have died. You are now Serena, Stilicho’s wife.'), news);
    ok('and still have the children', await ev(`isOwn(${inOrder('maria')}) && isOwn(${inOrder('eucherius')})`));
    await ev(`(() => { for (const id of ['maria', 'eucherius']) characters.splice(characters.findIndex((c) => c.id === id), 1); })()`);
    const [, none] = await die();
    ok('with nobody left, you choose again', none === null && await vis('#lineWindow'));
    await shot('h-line');
    await pg.keyboard.press('Escape');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('and are still asked after Escape and a refresh', await vis('#lineWindow'));
    await pg.selectOption('#lineChoice', 'symmachus');
    await pg.click('#lineWindow button');
    ok('you are Symmachus', !(await vis('#lineWindow')) && (await txt('#youName')) === 'Symmachus');
  }

  if (part === 'offices') {
    for (const [id, consul] of [['rome', 'Consul'], ['carthage', 'Suffete']]) {
      await go('#campaign/' + id, alone);
      ok(id + ': two heads of state', (await ev(`characters.filter((c) => c.power === player && c.title === '${consul}').length`)) === 2);
      ok(id + ': who leads the armies', id === 'carthage' ? await ev(`armies.filter((a) => a.power === player).every((a) => hasCommand(a) && characterWith(a).title === 'Commander') && rulersOf(player).every((c) => !c.army && !PEOPLE.leads(c) && !mayOrder(c, 'train') && mayOrder(c, 'raise'))`) : await ev(`armies.filter((a) => a.power === player).sort((a, b) => b.legions - a.legions).slice(0, 2).every((a) => characterWith(a).office === 'emperor' && hasCommand(a))`));
      ok(id + ': a censor who is Infirm and has been one of them', await ev(`(() => { const c = holderOf('censor', player); return c && c.consular && PEOPLE.ageOf(c, 0).name === 'Infirm'; })()`));
      ok(id + ': nobody else would do', await ev(`characters.filter((c) => c.power === player && canHold(c, { office: 'censor' })).every((c) => c.consular && PEOPLE.ageOf(c, 0).years >= 60)`));
      ok(id + ': no governors, heirs or matrons', await ev(`!characters.some((c) => ['governor', 'heir', 'magister', 'domina'].includes(c.office))`));
      ok(id + ': every other man of 32 is a Senator', await ev(`characters.filter((c) => c.power === player && !c.office).every((c) => roleOf(c) === (c.sex !== 'm' || c.years < 18 ? '' : c.years >= 32 ? 'Senator' : c.rank))`));
    }
    await go('#campaign/rome', alone);
    ok('Senate, not Court', (await txt('[data-tab="court"]')) === 'Senate');
    const titles = await ev(`['censor', 'prefect', 'aedile', 'aerarii'].map((o) => holderOf(o, player).title).join()`);
    ok('Censor, Praetor, Aedile, Quaestor', titles === 'Censor,Praetor,Aedile,Quaestor', titles);
    ok('you lead your own army; your colleague keeps his', await ev(`(() => {
      const other = rulersOf(player).find((c) => !isOwn(c));
      return obeysYou(yourself().army) && !obeysYou(other.army) && armies.filter((a) => a.power === player && obeysYou(a)).length === 4;
    })()`));
    // Both consuls fall
    await ev(`(() => { UNREST.rollForRevolt = () => 0; for (const c of rulersOf(player)) { c.army = null; characters.splice(characters.indexOf(c), 1); } game.you = 'verginia'; advanceTurn(); })()`);
    ok('two more are chosen as the turn ends', (await ev('rulersOf(player).length')) === 2 && (await txt('#notice')).includes('The Senate chooses '), await txt('#notice'));
    // The officers' work
    await ev(`(() => { const q = holderOf('aerarii', player) || characters.find((c) => c.power === player && c.sex === 'm' && !c.office); PEOPLE.appoint(q, 'aerarii'); game.you = q.id; for (const v of provinces) { v.unrest = 0; v.treasury = 0; } changed(); })()`);
    await open(await ev('yourself().name'));
    ok('a Quaestor taxes and remits', /^Move, Tax, Remit(, Seek to Marry)?(, Run for Office)?(, Run for Consul)?$/.test(await buttons()), await buttons());
    await pg.click('.actions >> text=Tax');
    await pg.selectOption('#actionForm select', 'Campania');
    await shot('h-tax');
    await pg.click('#btnGiveOrder');
    ok('in whichever province he likes', (await txt('.slots')).includes('Tax Campania'), await txt('.slots'));
    await pg.click('.actions >> text=Remit');
    await pg.click('#actionForm .role:has-text("Campania")');
    await pg.click('#btnGiveOrder');
    const had = await ev('game.treasury.rome');
    await ev(`(() => { for (const c of characters) if (c !== yourself()) c.orders = []; window.LINES = carryOutOrders(); })()`);
    ok('and all of it reaches the treasury at once', await ev('game.treasury.rome') === had + 6, await ev('window.LINES'));
    await ev(`(() => { const c = characters.find((o) => o.power === player && o.sex === 'm' && !o.office); for (const o of characters) if (o.office === 'aedile' && o.power === player) PEOPLE.appoint(o, null); PEOPLE.appoint(c, 'aedile'); game.you = c.id; provinceNamed('Latium').treasury = 12; changed(); })()`);
    await open(await ev('yourself().name'));
    await pg.click('.actions >> text=Develop');
    await pg.click('#actionForm .role:has-text("Estate")');
    await pg.click('#btnGiveOrder');
    await ev(`(() => { for (const c of characters) if (c !== yourself()) c.orders = []; carryOutOrders(); })()`);
    ok('an Aedile builds', await ev(`provinceNamed('Latium').estates === 1 && provinceNamed('Latium').treasury === 2`));
    await pg.click('[data-tab="treasury"]');
    ok('no governors on the Treasury page', !(await txt('#treasuryPage')).includes('Governor'));
    await ev(`(() => { showTab('map'); select({ province: provinceNamed('Latium') }); })()`);
    ok('nor in a province’s box', !(await txt('#provinceCard')).includes('Governor'));
    // Nobody settles in the Republic
    await ev(`(() => { const t = tribeNamed('picentes'); setLevel(t, player, 5); relation(t, player).ask = 0; const p = holderOf('prefect', player) || rulerOf(player); game.you = p.id; hearPetitions(); changed(); })()`);
    ok('no people asks to settle', !(await vis('#petitionWindow')) && await ev(`!game.petitions.length && relation(tribeNamed('picentes'), player).level === 5`));
    ok('nor can be asked, or won over by gifts', await ev(`['gift', 'foederati'].every((k) => (ENVOYS[k].problem(tribeNamed('picentes')) || '').includes('no people may settle'))`));
    await ev(`showTab('diplomacy')`);
    ok('nor does the page speak of it', !/settle|Allied/i.test(await txt('#diplomacyPage')), ((await txt('#diplomacyPage')).match(/.{40}(settle|Allied).{20}/i) || [])[0]);
  }

  if (part === 'old') {
    // A game of the Republic saved when it still had governors, an heir and one consul
    await go('#campaign/rome', alone);
    await ev(`(() => {
      const s = snapshot();
      delete s.you;
      for (const c of s.characters) delete c.consular;
      const men = s.characters.filter((c) => /^(cursor|dentatus|decius|caecus)$/.test(c.id));
      for (const c of s.characters) if (c.id === 'pansa') c.office = null;
      men[0].office = 'governor'; men[0].province = 'Latium'; men[1].office = 'heir'; men[2].office = 'magister';
      men[3].orders = [{ kind: 'patronage', cost: 0, to: 'pansa', was: null, office: 'domina', place: null }];
      s.couriers = [{ power: 'rome', x: 0, y: 0, name: 'x', order: { kind: 'patronage', to: 'pansa', office: 'heir', place: null } }];
      resumeFrom(s); loadCampaign(); changed();
    })()`);
    ok('opens with two consuls, and you are one', await ev(`rulersOf(player).length === 2 && yourself().office === 'emperor' && !game.couriers.length`));
    ok('and plays on', await ev('(() => { UNREST.rollForRevolt = () => 0; for (let i = 0; i < 4; i++) { advanceTurn(); let n = 0; while (game.battle && n++ < 99) game.battle.result ? leaveBattle() : playerMove(-1); } return turn; })()') === 4);
  }
});

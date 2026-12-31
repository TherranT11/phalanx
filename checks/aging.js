// Old age, the computer's weddings, and how posts are filled without Patronage.
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, wait, shot, go }) => {
  const alone = { alone: true };
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  const dice = (die, code) => ev(`(() => { const random = Math.random; Math.random = () => (${die} - 0.5) / 6; try { return ${code}; } finally { Math.random = random; } })()`);

  if (part === 'death') {
    await go('#campaign/rome', alone);
    await ev(`(() => { game.you = 'corvus'; for (const o of characters) if (o.id !== 'corvus' && o.power.id !== 'carthage') o.years = Math.min(o.years, 50); game.turn = 4; changed(); })()`);
    const old = `characters.filter((o) => PEOPLE.ageOf(o, game.turn).years > 65).length`;
    ok('Corvus is 71', await ev(`PEOPLE.ageOf(${c('corvus')}, game.turn).years`) === 71);
    ok('5 lets everyone live', (await dice(5, 'dieOfAge()')).length === 0 && await ev(`Boolean(${c('corvus')})`));
    await ev('game.turn = 5');
    ok('and 6 as well, between birthdays', (await dice(6, 'dieOfAge()')).length === 0);
    await ev(`(() => { game.turn = 8; ${c('maximus')}.years = 63; })()`);
    const news = await dice(6, 'dieOfAge()');
    ok('on a birthday, 6 is death, at 66 but not at 65', news[0].startsWith('Consul Marcus Valerius Corvus has died of old age at 72.') && await ev(old) === 0 && await ev(`Boolean(${c('maximus')})`), news);
    ok('another consul follows at once', / is now Consul\./.test(news[0]) && await ev('rulersOf(player).length') === 2);
    ok('and you become his son', news.at(-1).includes('You have died. You are now Marcus Valerius Maximus') && await ev('game.you') === 'maximus');
    await ev('advanceTurn()');
    ok('play goes on', await ev('game.turn') === 9);

    await go('#campaign/west', alone);
    await ev(`(() => { game.turn = 4; const p = tribeNamed('picti'); rulerOfTribe(p).years = 80; holderOf('emperor', EMPIRES[1]).years = 90; holderOf('magister', EMPIRES[1]).years = 90; changed(); })()`);
    const heir = await ev(`holderOf('heir', EMPIRES[1])?.name || null`);
    const lines = await dice(6, 'dieOfAge()');
    ok('a people finds a new king for its host', await ev(`(() => { const r = rulerOfTribe(tribeNamed('picti')); return r.id.startsWith('heir-picti') && r.army === hostOf(tribeNamed('picti')) && hasCommand(r.army) && canAct(r); })()`) && lines.some((l) => l.includes('now rules the Picts')), lines);
    ok('an emperor’s Heir takes the throne', heir ? await ev(`holderOf('emperor', EMPIRES[1]).name`) === heir : lines.some((l) => l.includes('Succession Crisis')), heir);
    const saved = await ev('changed() || JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('all kept after a refresh', await ev('JSON.stringify(snapshot())') === saved && await ev(`rulerOfTribe(tribeNamed('picti')).title`) === 'King of the Picts');
  }

  if (part === 'suitors') {
    await go('#campaign/rome', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; COURT.RULES.oldAge.diesOn = 99; COURT.RULES.births.conceive = 99; COURT.RULES.marriage.seeks = 1; game.you = 'cursor'; changed(); window.before = characters.filter((o) => o.sex === 'm' && kinOf(o, 'Spouse').length).map((o) => o.id); })()`);
    const wealth = await ev(`characters.reduce((n, o) => n + o.wealth, 0)`);
    await dice(2, 'courtship()');
    ok('refused on a 2, dowry and all', await ev(`characters.filter((o) => o.sex === 'm' && kinOf(o, 'Spouse').length).length === window.before.length`) && await ev(`characters.reduce((n, o) => n + o.wealth, 0)`) === wealth);
    await dice(6, 'courtship()');
    const wed = await ev(`characters.filter((o) => o.sex === 'm' && kinOf(o, 'Spouse').length && !window.before.includes(o.id)).map((o) => [PEOPLE.ageOf(o, game.turn).years, PEOPLE.ageOf(kinOf(o, 'Spouse')[0], game.turn).years])`);
    ok('on a 6 they marry: men of 18 to 40, women of 16 to 40', wed.length > 5 && wed.every(([m, w]) => m >= 18 && m <= 40 && w >= 16 && w <= 40), wed);
    ok('Carthage too', await ev(`characters.some((o) => o.power.id === 'carthage' && o.sex === 'm' && kinOf(o, 'Spouse').length && !window.before.includes(o.id))`));
    ok('but not you, who must ask yourself', await ev(`!kinOf(${c('cursor')}, 'Spouse').length`));
    ok('everyone has one spouse, who has them', await ev(`characters.every((o) => { const l = kinOf(o, 'Spouse'); return l.length < 2 && l.every((s) => kinOf(s, 'Spouse')[0] === o); })`));
    ok('a man whose service is over goes home', await ev(`(() => { const a = armies.find((k) => k.power === player); const o = ${c('dentatus')}; PEOPLE.appoint(o, null); Object.assign(o, { enlisted: undefined, city: null, stops: [], army: a, x: a.x, y: a.y }); courtship(); return !o.army && o.bound?.name === o.home; })()`));
    ok('wives go to live with their husbands', await ev(`characters.filter((o) => o.sex === 'f' && !o.army && !isOwn(o) && kinOf(o, 'Spouse')[0]?.city).every((o) => o.city === kinOf(o, 'Spouse')[0].city || o.bound === kinOf(o, 'Spouse')[0].city)`));
    await go('#campaign/rome', alone);
    await ev(`(() => { COURT.RULES.marriage.seeks = 1; COURT.RULES.births.conceive = 99; game.you = 'corvus'; for (const o of characters) if (o.sex === 'f' && o.id !== 'valeria') o.years = 60; changed(); })()`);
    const news = await dice(6, 'courtship()');
    ok('you hear of your daughter’s wedding', news.length === 1 && news[0].includes('and Valeria are married!'), news);
  }

  if (part === 'posts') {
    await go('#campaign/rome', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; COURT.RULES.oldAge.diesOn = 99; game.you = rulersOf(player)[0].id; changed(); openSheet(yourself()); showTab('characters'); })()`);
    ok('a consul has no Patronage', !(await txt('.sheet')).includes('Patronage') && !/Gives out titles/.test(await txt('.sheet')), await txt('.sheet .actions'));
    ok('nor can he use it', (await ev(`placeOrder(yourself(), { kind: 'patronage', cost: 0, to: 'cursor', was: null, office: null, place: null })`)).includes('no authority'));
    await shot('posts');
    const army = await ev(`(() => { const l = characters.find((o) => o.power === player && o.office === 'legate' && o.army); const { id } = l.army; characters.splice(characters.indexOf(l), 1); window.took = l.name; return id; })()`);
    const news = await ev('fillPosts()');
    ok('an army that loses its commander is given another', await ev(`characters.some((o) => PEOPLE.leads(o) && (o.army?.id === '${army}' || o.joining?.id === '${army}'))`) && news.some((l) => / is named Legate of the /.test(l)), news);
    const kept = await ev(`(() => { for (const o of characters) if (['prefect', 'aedile', 'aerarii', 'tribune'].includes(o.office)) o.was = o.office; for (let i = 0; i < 3; i++) advanceTurn(); return characters.filter((o) => o.was && o.office !== o.was).map((o) => o.name); })()`);
    ok('nobody loses an elected title between elections', kept.length === 0, kept);
    await go('#campaign/west', alone);
    await ev(`(() => { game.you = 'stilicho'; changed(); openSheet(yourself()); showTab('characters'); })()`);
    ok('the Empire keeps its Patronage', (await txt('.sheet .actions')).includes('Patronage'));
  }
});

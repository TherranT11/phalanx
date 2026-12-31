// The History tab beside a character's sheet, and what is written there.
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, wait, shot, go }) => {
  const alone = { alone: true };
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  const past = (id) => ev(`(${c(id)}.history || []).map(([t, text]) => t + ' ' + text)`);
  const tab = (name) => pg.getByRole('tab', { name });
  const show = (id) => ev(`(() => { openSheet(${c(id)}); showTab('characters'); })()`);

  if (part === 'page') {
    await go('#campaign/rome', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; const l = characters.find((o) => o.power === player && o.office === 'legate' && o.army); game.you = l.id; window.legate = l.id; changed(); })()`);
    const legate = await ev('window.legate');
    await show(legate);
    ok('two tabs, the sheet first', (await txt('.boxTabs')).replace(/ \| /g, ' ') === 'Character Sheet History' && await tab('Character Sheet').getAttribute('aria-selected') === 'true');
    await tab('History').click();
    ok('empty at first, even for those with an army', (await txt('.sheet')).includes('Nothing yet.') && await ev('characters.every((o) => !o.history)'), await txt('.sheet'));
    await ev(`giveOrder(yourself(), { kind: 'cohorts', cost: 1, gain: 'morale' })`);
    ok('an order is not listed until it is carried out', !(await past(legate)).length);
    await ev('advanceTurn()');
    await ev(`giveOrder(yourself(), { kind: 'cohorts', cost: 1, gain: 'card' })`);
    await ev('advanceTurn()');
    const text = await txt('.sheet');
    ok('season, year, and what was done, the latest first', /Summer, 300 BC \| Trained cohorts, for 1 Battle Card\..*Spring, 300 BC \| Trained cohorts, for 1 Morale\./i.test(text), text);
    await shot('history');
    await pg.locator('.roster tr').nth(4).click();
    ok('the tab stays as you change character', await tab('History').getAttribute('aria-selected') === 'true' && await pg.locator('.sheet').count() === 1);
    const before = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('kept after a refresh', await ev('JSON.stringify(snapshot())') === before && (await past(legate)).length === 2);
    await ev('(() => { sessionStorage.clear(); loadCampaign(); })()');
    ok('a new game has none', await ev('characters.every((o) => !o.history)'));
    ok('and others keep fewer', await ev(`(() => { const o = characters.find((k) => k.power === player && !isOwn(k)); for (let i = 0; i < 230; i++) remember(o, 'Deed ' + i + '.'); return o.history.length === 200 && o.history.at(-1)[1] === 'Deed 229.'; })()`));
    ok('the other side is not written down', await ev(`(() => { const o = characters.find((k) => k.power !== player); remember(o, 'x'); return !o.history; })()`));
  }

  if (part === 'deeds') {
    await go('#campaign/rome');
    await ev('UNREST.rollForRevolt = () => 0');
    await ev(`(() => { const random = Math.random; Math.random = () => 0.95; const m = ${c('cursor')}; m.wealth = 9; PEOPLE.appoint(m, null); m.peak = null; giveOrder(m, { kind: 'marry', cost: 0, to: 'junia' }); giveOrder(m, { kind: 'run', cost: 2, office: 'aerarii' }); const [con] = rulersOf(player); game.treasury.rome = 99; giveOrder(con, { kind: 'raise', cost: 6, province: 'Latium', army: null, name: null, legate: null }); carryOutOrders(); Math.random = random; })()`);
    ok('a wedding is in both histories', (await past('cursor')).includes('0 Married Junia.') && (await past('junia')).includes('0 Married Lucius Papirius Cursor.'), await past('cursor'));
    ok('standing for office', (await past('cursor')).includes('0 Stood for Quaestor, with 2 Wealth.'));
    ok('a legion raised', (await ev(`rulersOf(player)[0].history.map((h) => h[1])`)).includes('Raised a legion in Latium.'));
    await ev(`(() => { const m = ${c('dentatus')}; if (!m.army) join(m, armies.find((k) => k.power === player)); leaveArmy(m); select({ character: m }); const city = DATA.cities.find((o) => o.name === 'Capua'); orderTravel(city, { city }); let n = 0; while (m.city?.name !== 'Capua' && n++ < 12) advanceTurn(); })()`);
    const trip = await past('dentatus');
    ok('leaving an army, and arriving', trip.some((t) => /Left the /.test(t)) && trip.some((t) => t.endsWith('Travelled to Capua.')), trip);
    await go('#campaign/rome', alone);
    await ev(`(() => { UNREST.rollForRevolt = () => 0; while (game.turn < 9) advanceTurn(); })()`);
    const all = await ev(`characters.flatMap((o) => (o.history || []).map((h) => h[1]))`);
    ok('elections, and terms served', all.some((t) => /^Elected Consul, with \d+ of 100 votes\.$/.test(t)) && all.some((t) => /^Finished a year as Consul/.test(t)), all.filter((t) => /lect|Finish/.test(t)).slice(0, 5));
    ok('nothing is badly put', all.every((t) => /^[A-Z].*[^.]\.$/.test(t) && !/undefined|null|NaN|\*\*/.test(t)), all.filter((t) => !/^[A-Z].*[^.]\.$/.test(t) || /undefined|null|NaN|\*\*/.test(t)));
    await ev(`(() => { const a = armies.find((k) => k.power === player && characterWith(k)), v = provinceAt(a); a.legions = 50; a.men = 50000; window.boss = characterWith(a).id; const r = makeRebels(v, 1, a); armies.push(r); BATTLE.RULES.meet = 25; fightAll([{ attacker: a, defender: r }], () => changed()); let n = 0; while (game.battle && n++ < 50) game.battle.result ? leaveBattle() : playerMove(-1); })()`);
    const fought = await ev(`person(window.boss)?.history.at(-1)[1]`);
    ok('a battle won', /^Commanded the .*, which destroyed the Rebels of .* in /.test(fought), fought);
    await ev(`(() => { openSheet(person(window.boss)); showTab('characters'); })()`);
    await tab('History').click();
    await shot('deeds');
  }
});

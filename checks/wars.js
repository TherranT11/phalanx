/* Wars that no envoy ends: they are won, or the capital falls.
 * Parts: envoys, conquest, fall, fallEra */
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, vis, wait, shot, go }) => {
  const city = (name) => `standingRoomNear(DATA.cities.find((c) => c.name === '${name}'))`;
  const t = (id) => `tribeNamed('${id}')`;
  const same = async () => {
    const kept = await ev('JSON.stringify(snapshot())');
    return (await ev(`(() => { resumeFrom(JSON.parse(${JSON.stringify(kept)})); loadCampaign(); return JSON.stringify(snapshot()); })()`)) === kept;
  };

  if (part === 'envoys') {
    await go('#campaign/rome');
    await ev(`(() => { game.treasury.rome = 200; game.annals.showing = []; setLevel(${t('umbri')}, player, 0); setLevel(${t('senones')}, player, 1); changed(); })()`);
    ok('no gift, truce or bribe ends a war', await ev(`['gift', 'truce'].every((e) => /only ends when their army is destroyed, or Iguvium is taken/.test(envoyProblem(${t('umbri')}, e))) && !bribable(player).includes(${t('umbri')})`), await ev(`envoyProblem(${t('umbri')}, 'truce')`));
    ok('raids can still be bought off', await ev(`!envoyProblem(${t('senones')}, 'truce') && bribable(player).includes(${t('senones')})`));
    ok('an envoy sent before the war turns back, unpaid', await ev(`(() => { const c = rulerOf(player); giveOrder(c, envoyOrder(${t('senones')}, 'truce')); setLevel(${t('senones')}, player, 0); const w = game.treasury.rome; carryOutOrders(); return levelOf(${t('senones')}, player) === 0 && game.treasury.rome === w + 25; })()`));
    await ev(`showTab('diplomacy')`);
    ok('the page says how it ends', /War with the Umbrians/.test(await txt('#conflicts')) && /Iguvium is taken/.test(await txt('#conflicts')), await txt('#conflicts'));
    await ev(`openEnvoy(${t('umbri')})`);
    await shot('wars-envoy');
    ok('and so does the envoy window', await pg.locator('#envoyActions button:enabled').count() === 0);
  }

  if (part === 'conquest') {
    await go('#campaign/rome', { alone: true });
    // An ordinary war, won by taking the city while their host is away
    await ev(`(() => { setLevel(${t('umbri')}, player, 0); Object.assign(armyById('rome-IV'), ${city('Iguvium')}); })()`);
    ok('not while their host is at home', await ev('settleWars().length') === 0);
    const line = await ev(`(() => { Object.assign(hostOf(${t('umbri')}), ${city('Capua')}); return settleWars()[0]; })()`);
    ok('taking the city conquers them', /takes Iguvium. The Umbrians are conquered/.test(line), line);
    ok('they have no army or ruler, and nothing stirs them again', await ev(`(() => { setLevel(${t('umbri')}, player, 0); return !hostOf(${t('umbri')}) && !rulerOfTribe(${t('umbri')}) && levelOf(${t('umbri')}, player) === 3; })()`));
    // Another, which ends when their army is destroyed
    ok('or they concede once their army is gone', await ev(`(() => { const p = ${t('picentes')}; setLevel(p, player, 0); disbandAll(p); return settleWars()[0]; })()`) === 'With no army left, the Picentes concede. The war is won.' && await ev(`!game.conquered.picentes`));
    // The great war
    await ev(`(() => { const s = ${t('samnites')}; setLevel(s, player, 0); game.annals.wars = [{ tribe: 'samnites', since: 0 }]; Object.assign(armyById('rome-II'), ${city('Bovianum')}); Object.assign(hostOf(s), ${city('Capua')}); })()`);
    const great = await ev('endWar()[0]');
    ok('the Third Samnite War ends in their conquest', /holds Bovianum. The Samnites are conquered. The Third Samnite War is over/.test(great) && await ev(`Boolean(game.conquered.samnites) && !hostOf(${t('samnites')}) && !game.annals.wars.length`), great);
    ok('it survives a save', await same());
    await ev(`(() => { game.annals.showing = []; changed(); select({ province: provinceAt(${city('Bovianum')}) }); })()`);
    await wait(600);
    ok('the land is shown as Rome’s', (await txt('#provinceHolder')) === 'Roman Republic (yours), by conquest' && (await txt('#provinceRelations')) === 'Conquered' && await ev(`toneOf(${t('samnites')}) === toneOf(player)`), await txt('#provinceHolder'));
    await shot('wars-conquered');
    await ev('for (let i = 0; i < 6; i++) advanceTurn()');
    ok('and they stay down', await ev(`game.turn === 6 && !hostOf(${t('samnites')})`));
  }

  if (part === 'fall') {
    await go('#campaign/rome');
    const samnites = `hostOf(${t('samnites')})`;
    await ev(`(() => { game.annals.showing = []; for (const c of characters) c.orders = []; setLevel(${t('samnites')}, player, 0); })()`);
    ok('they hunt armies while Latium is held', await ev(`(() => { directArmies(); return Boolean(${samnites}.target); })()`));
    await ev(`(() => { for (const a of armies.filter((o) => o.power === player)) Object.assign(a, a.id === 'rome-V' ? {} : ${city('Luceria')}); })()`);
    const march = await ev(`directArmies().join(' ')`);
    ok('left open, they march on Rome', /The Samnites march on Roma itself, which no army is guarding!/.test(march) && await ev(`!${samnites}.target && ${samnites}.route.length > 0`), march);
    const plan = (id) => ev(`(() => { const p = planRelief().get(armyById('${id}')); return p && (p.foe?.id || 'city'); })()`);
    await ev(`(() => { COURT.RULES.onlyYourself = true; game.you = characters.find((c) => c.power === player && !c.office && !c.army).id; armyById('rome-I').men = 20000; })()`);
    ok('commanders of the computer’s keep a fit army by the city', await plan('rome-I') === 'city');
    await ev(`(() => { window.home = { x: ${samnites}.x, y: ${samnites}.y }; Object.assign(${samnites}, ${city('Roma')}); game.siege = { since: 0 }; })()`);
    ok('and all of them come once it is taken', await plan('rome-I') === 'samnites-1' && await plan('rome-III') === 'samnites-1' && await plan('rome-V') === 'samnites-1');
    await ev(`(() => { Object.assign(${samnites}, window.home); game.siege = null; armyById('rome-I').men = 10000; COURT.RULES.onlyYourself = false; })()`);
    let turns = 0;
    while (!(await ev('Boolean(game.siege)')) && turns++ < 8) await ev('advanceTurn()');
    ok('they reach it', await ev(`atCapital(${samnites}, capitalOf(player))`), turns);
    ok('and there is a warning', /The Samnites are in Roma! Destroy the Host of the Samnites, or bring an army into the city, within 2 turns, or the Roman Republic falls\./.test(await txt('#notice')), await txt('#notice'));
    const kept = await ev('JSON.stringify(snapshot())');
    ok('a siege survives a save', await same());
    ok('an army in the city saves it', await ev(`(() => { Object.assign(armyById('rome-I'), ${city('Roma')}); return watchCapital()[0]; })()`) === 'Roma is saved.' && await ev('game.siege === null && game.fallen === null'));
    await ev(`(resumeFrom(JSON.parse(${JSON.stringify(kept)})), loadCampaign(), changed())`);
    const turn = await ev('turn');
    await ev('advanceTurn()');
    ok('it holds out for a while', !(await vis('#fallWindow')) && /this turn, or the Roman Republic falls/.test(await txt('#notice')), await txt('#notice'));
    await ev('game.annals.showing = []; advanceTurn()');
    ok('left there two seasons, Rome falls', await vis('#fallWindow') && (await txt('#fallWindow')).includes('Rome has fallen') && /the Samnites took Roma/.test(await txt('#fallText')), await txt('#fallWindow'));
    await shot('wars-fall');
    await ev('advanceTurn()');
    ok('there are no more turns', await ev('turn') === turn + 1);
    await pg.keyboard.press('Escape');
    ok('nor any way round it', await vis('#fallWindow'));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok('not even a refresh', await vis('#fallWindow'));
    await pg.locator('#fallWindow button').click();
    await wait(400);
    ok('home again', await vis('#home') && !(await vis('#fallWindow')));
    await pg.evaluate(() => { window.PHALANX.game.player = null; window.sessionStorage.clear(); window.location.hash = 'campaign/rome'; });
    await wait(600);
    ok('and a new campaign is a new one', await ev('game.fallen === null && turn === 0') && !(await vis('#fallWindow')));
  }

  if (part === 'fallEra') {
    await go('#campaign/west');
    await ev(`(() => { game.treasury.west = 99; setLevel(${t('franci')}, player, 0); })()`);
    ok('in the later era a war can still be bought off', await ev(`!envoyProblem(${t('franci')}, 'truce') && bribable(player).includes(${t('franci')}) && !openWars().length && !settleWars().length && !watchCapital().length`));
  }
});

/* Naming an Heir, succession, and saving, quitting and loading.
 * Parts: heir, saves */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  await go('#campaign/east');
  const openSheetOf = async (name) => {
    await pg.click('#topBar nav >> text=Characters');
    await pg.click(`.roster button:has-text("${name}")`);
  };

  if (part === 'heir') {
    ok('no crisis at the start', !(await vis('#crisis')) && !(await ev('inCrisis(game.player)')));
    await openSheetOf('Isidorus');
    await pg.click('text=Name as Heir');
    ok('named', (await txt('.sheet')).startsWith('Isidorus | Heir to the Eastern Roman Empire'), await txt('.sheet'));
    await shot('h1');
    await openSheetOf('Syagrius');
    await pg.click('text=Name as Heir');
    ok('one Heir at a time', await ev(`characters.filter((c) => c.office === 'heir').map((c) => c.id).join() === 'syagrius'`));
    await openSheetOf('Hypatia');
    ok('women and office holders cannot be named', !(await vis('text=Name as Heir')) && await ev(`!canBeHeir(characters.find((c) => c.office === 'magister')) && !canBeHeir(characters.find((c) => c.id === 'honorius'))`));
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('refresh keeps the Heir', await ev(`characters.find((c) => c.office === 'heir')?.id === 'syagrius'`));
    // The emperor falls with his army
    const fall = async (army) => {
      await ev(`(() => { const a = armies.find((o) => o.id === '${army}'); joinArmy(characters.find((c) => c.office === 'emperor' && c.power === game.player), a); armies = armies.filter((o) => !o.rising); const r = makeRebels(provinceAt(a), 60, { x: a.x + 8, y: a.y }); armies.push(r); fightAll([{ attacker: r, defender: a }], (news) => changed({ notice: news })); })()`);
      await wait(300);
      while (!(await vis('#btnLeaveBattle'))) await pg.click('#btnPass');
    };
    await ev('window.EMPIRE_BATTLE.RULES.meet = -1');
    await fall('east-V');
    ok('battle says who follows', (await txt('#battleStatus')).includes('Syagrius is now Emperor.'), await txt('#battleStatus'));
    await pg.click('#btnLeaveBattle');
    ok('the Heir is crowned, with no crisis', await ev(`(() => { const e = characters.find((c) => c.id === 'syagrius'); return e.office === 'emperor' && e.title === 'Emperor' && !inCrisis(game.player); })()`) && !(await vis('#crisis')), await txt('#notice'));
    await fall('east-VI');
    await pg.click('#btnLeaveBattle');
    ok('no Heir: crisis', (await txt('#crisis')).startsWith('Succession Crisis') && (await txt('#notice')).includes('Succession Crisis'), await txt('#notice'));
    ok('nobody can be named in a crisis', await ev('!characters.some(canBeHeir)'));
    for (const w of [1100, 1500]) {
      await pg.setViewportSize({ width: w, height: 800 });
      await ev(`select({ army: armies.find((a) => a.id === 'east-I') })`);
      await wait(150);
      const r = await pg.evaluate(() => ['#tools', '#crisis', '#armyCard', '#notice'].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom].map(Math.round); }));
      ok('banner clear of the boxes at ' + w, r[0][1] <= r[1][0] && r[1][1] <= r[2][0] && r[1][3] <= r[3][2], r);
    }
    await shot('h2');

    // Everyone is a real character
    ok('rebel leader has stats', await ev(`(() => { const c = characterWith(armies.find((a) => a.rising)); return ['wealth', 'command', 'influence'].every((k) => c[k] >= 1) && PEOPLE.ageOf(c, turn).years >= 20; })()`));
    await ev(`select({ province: provinces.find((v) => v.name === 'Media') })`);
    ok('province shows its governor', !(await txt('#provinceGovernor')).includes('None'), await txt('#provinceCard'));
    await pg.click('#provinceGovernor button');
    ok('and opens them', /Governor of Media .*Age \| \d+ \| Command \| \d+ of 10 \| Influence \| \d+ of 20 \| Wealth \| [1-4] of 4/.test(await txt('#characterCard')), await txt('#characterCard'));
    await shot('h3');
  }

  if (part === 'saves') {
    const all = () => ev(`(() => { const s = snapshot(); return JSON.stringify(s); })()`);
    await ev(`joinArmy(characters[0], armies.find((a) => a.id === 'east-II')); armies.push(makeRebels(provinces.find((v) => v.name === 'Asiana'), 4, project(30.4, 37.9))); advanceTurn()`);
    await wait(300);
    await pg.click('#btnGear');
    ok('gear opens a menu', (await vis('#btnSaveGame')) && (await vis('#btnQuitGame')));
    const g = await pg.evaluate(() => [document.querySelector('#btnTurn').getBoundingClientRect().right, document.querySelector('#btnGear').getBoundingClientRect().left]);
    ok('gear is right of the turn button', g[0] <= g[1], g);
    await pg.click('#btnSaveGame');
    ok('saved', (await txt('#saveStatus')) === 'Game saved.');
    await shot('g1');
    const saved = await all();
    await pg.click('#btnQuitGame');
    await wait(900);
    ok('quit goes straight to faction choice when saved', (await vis('#factions')) && !(await vis('#topBar')));

    // Start another game, change it, and quit without saving
    await pg.click('.faction:has-text("Western")');
    await wait(500);
    ok('new game starts afresh', (await txt('#date')) === 'Spring, 395 AD' && (await vis('#map')));
    await ev('advanceTurn()');
    await pg.click('#btnGear');
    await pg.click('#btnQuitGame');
    ok('unsaved game: asks first', await vis('#quitWindow'));
    await shot('g2');
    await pg.click('#btnKeepPlaying');
    ok('keep playing', (await vis('#topBar')) && !(await vis('#quitWindow')));
    await pg.click('#btnGear');
    await pg.click('#btnQuitGame');
    await pg.click('#btnSaveAndQuit');
    await wait(300);
    ok('save and quit', (await vis('#factions')) && (await ev('savedGames().length')) === 2);

    // Load from home, in a new tab as after closing the browser
    await pg.evaluate(() => sessionStorage.clear());
    await go('');
    await pg.click('#btnLoad');
    ok('both games listed, newest first', (await pg.locator('#savedGames li').count()) === 2 && (await txt('#savedGames')).startsWith('Western Roman Empire, Summer, 395 AD | Saved '), await txt('#savedGames'));
    await shot('g3');
    await pg.locator('#savedGames li').nth(1).locator('text=Load').click();
    await wait(700);
    ok('loads exactly what was saved', (await all()) === saved && (await txt('#date')) === 'Summer, 395 AD');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('refresh resumes the loaded game', (await all()) === saved);
    await ev('advanceTurn()');
    await pg.click('#btnHome');
    await wait(300);
    await pg.click('#btnLoad');
    await pg.locator('#savedGames li').nth(1).locator('text=Load').click();
    await wait(500);
    ok('playing on does not alter the save', (await all()) === saved);
    await go('');
    await pg.click('#btnLoad');
    await pg.locator('#savedGames li').first().locator('text=Delete').click();
    ok('delete asks twice', (await ev('savedGames().length')) === 2);
    await pg.click('text=Confirm delete');
    ok('deleted', (await pg.locator('#savedGames li').count()) === 1 && (await txt('#savedGames')).startsWith('Eastern'));
    await pg.click('#btnCloseLoad');

    // Limits and blocked storage are reported
    await go('#campaign/east');
    ok('ten at most', await ev(`(() => { for (let i = 0; i < 9; i++) if (saveGame()) return false; return saveGame().includes('Delete one') && savedGames().length === 10; })()`));
    await ev(`savedGames().slice(1).forEach((s) => deleteSave(s.id)); Storage.prototype.setItem = () => { throw new Error('blocked'); }`);
    await pg.click('#btnGear');
    await pg.click('#btnSaveGame');
    ok('says when it could not save', (await txt('#saveStatus')).startsWith('Not saved.'));
    await pg.keyboard.press('Escape');
    ok('Escape closes the menu', !(await vis('#gearMenu')));
  }
});

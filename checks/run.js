/*
 * Checks the whole game in a real browser. Needs Playwright:
 *   node checks/run.js            (SHOTS=folder to keep screenshots as well)
 */
const path = require('path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', 'index.html');
let passed = 0;
let failed = 0;
function check(what, good, seen) {
  if (good) passed++;
  else failed++;
  console.log((good ? 'PASS ' : 'FAIL ') + what + (good || seen === undefined ? '' : ': ' + JSON.stringify(seen)));
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Fonts come from the web, and may be out of reach here
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.setDefaultTimeout(5000);
  const shot = (name) => (process.env.SHOTS ? page.waitForTimeout(900).then(() => page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') })) : null);
  const texts = (selector) => page.locator(selector).allInnerTexts();
  const arrive = (screen) => page.waitForFunction((s) => window.GAME.game.screen === s, screen);
  const ask = (f, arg) => page.evaluate(f, arg);

  try {
    await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
    check('home offers three things, in order', (await texts('#home nav button')).join('|') === 'Join the Online World|Load Campaign|Start Campaign', await texts('#home nav button'));
    await shot('home');
    await page.click('#btnOnline');
    check('the online world says it is not open', /not open yet/.test(await page.innerText('#onlineWindow')));
    await page.click('#onlineWindow button');
    await page.click('#btnLoad');
    check('with nothing saved, it says so', await page.isVisible('#noSaves'));
    await page.click('#loadWindow form button');

    const data = await ask(() => {
      const { nations, people, provinces, cities, provinceAt } = window.GAME;
      const c = window.CONTENT;
      const known = nations.flatMap((n) => Object.values(c.people[n.id]).flat().length).reduce((a, b) => a + b, 0);
      return {
        nations: nations.length, provinces: provinces.length, cities: cities.length, people: people.length, known, real: people.filter((p) => p.real).length,
        homeless: people.filter((p) => !p.home).map((p) => p.name),
        twins: nations.flatMap((n) => n.people.filter((p, i) => n.people.findIndex((q) => q.id === p.id) !== i).map((p) => p.name)),
        odd: people.filter((p) => !/^[a-z0-9-]+$/.test(p.id) || !p.born || /undefined|\/|^ | $|,$|--/.test(p.name + p.id)).map((p) => p.name),
        few: nations.filter((n) => n.people.length < 15).map((n) => n.id + n.people.length),
        gaps: nations.flatMap((n) => window.GAME.standings.filter((s) => s.id !== 'notables' && !n.people.some((p) => p.standing === s)).map((s) => n.id + ' ' + s.id)),
        strays: cities.filter((city) => { const v = provinceAt(city); return v !== city.province; }).map((city) => city.name),
        counts: nations.map((n) => n.id + ' ' + n.people.length).join(', ')
      };
    });
    console.log('     ' + JSON.stringify({ ...data, twins: undefined, strays: undefined }));
    check('33 nations', data.nations === 33, data.nations);
    check('everyone in data/people.js is in the game', data.known === data.real, [data.known, data.real]);
    check('everybody has a home', !data.homeless.length, data.homeless);
    check('no two in a nation share an address', !data.twins.length, data.twins);
    check('every name is whole', !data.odd.length, data.odd);
    check('every nation has at least 15 people', !data.few.length, data.few);
    check('every nation has all standings', !data.gaps.length, data.gaps);
    check('every city stands in its own province', !data.strays.length, data.strays);

    await page.click('#btnStart');
    await arrive('nations');
    check('Start Campaign leads to the factions', await page.isVisible('#nations') && (await texts('.nation')).length === 33);
    await shot('nations');
    await page.click('.nation:has-text("Kingdom of France")');
    await arrive('people');
    const list = await texts('.person');
    check('France lists the King first', list[0].startsWith('Louis XVI'), list[0]);
    check('and a business owner last', (await ask(() => window.GAME.game.nation.people.at(-1).standing.id)) === 'business');
    check('standings run from the top down', (await texts('#peopleList h2')).join('|').toUpperCase() === 'THE THRONE|MINISTERS AND COURT|GENERALS AND ADMIRALS|VOICES OF THE NATION|LOCAL ELITES|OFFICERS|BUSINESS OWNERS', await texts('#peopleList h2'));
    await shot('people');
    await page.click('#paths button:has-text("Military")');
    check('Military shows only the forces', (await texts('#peopleList h2')).length === 2, await texts('#peopleList h2'));
    await page.click('.person:has-text("Buonaparte")');
    await arrive('map');
    check('choosing someone leads to the map', await page.isVisible('#topBar') && page.url().endsWith('#play/france/napoleone-buonaparte'), page.url());
    check('the bar says who you are', /Napoleone Buonaparte\s+Second Lieutenant of Artillery, France/.test(await page.innerText('#you')), await page.innerText('#you'));
    await page.waitForTimeout(1600);
    await shot('map');

    await page.click('#you');
    check('your card opens', /This is you/.test(await page.innerText('#card')));
    await page.click('#card .link:has-text("Dijon")');
    check('your home opens, with you in it', /Living here/.test(await page.innerText('#card')) && /Buonaparte/.test(await page.innerText('#card')));
    await page.click('#card .link:has-text("Burgundy")');
    check('then its province', (await page.innerText('#cardTitle')).toUpperCase() === 'BURGUNDY');
    await shot('card');
    await page.click('#btnCloseCard');
    const at = await ask(() => { const { cities, toScreen } = window.GAME; return toScreen(cities.find((c) => c.name === 'Lyon')); });
    await page.mouse.click(at.x, at.y);
    check('a city on the map can be clicked', (await page.innerText('#cardTitle')).toUpperCase() === 'LYON');
    await page.keyboard.press('Escape');
    check('Escape closes the card', !(await page.isVisible('#card')));
    const before = await ask(() => window.GAME.cam.scale);
    await page.click('#btnZoomIn');
    check('zooming works', (await ask(() => window.GAME.cam.scale)) > before);
    await page.click('#btnWhole');
    await page.waitForTimeout(900);
    await shot('whole');

    await page.click('#btnGear');
    await page.click('#btnSave');
    check('a campaign can be saved', (await page.innerText('#saveStatus')) === 'Saved.');
    await page.reload({ waitUntil: 'domcontentloaded' });
    check('a refresh keeps your place', /Buonaparte/.test(await page.innerText('#you')));
    await page.click('#btnGear');
    await page.click('#btnHome');
    await arrive('home');
    check('quitting leads home', await page.isVisible('#home'));
    await page.click('#btnLoad');
    check('the save is listed', /Napoleone Buonaparte[\s\S]*Kingdom of France, Spring, 1789/.test(await page.innerText('#savedList')), await page.innerText('#savedList'));
    await shot('load');
    await page.click('#savedList button:has-text("Load")');
    await arrive('map');
    check('and loads', /Buonaparte/.test(await page.innerText('#you')));
    await page.goBack();
    await arrive('home');
    await page.click('#btnLoad');
    await page.click('#savedList .plain');
    check('deleting asks first', (await texts('#savedList li')).length === 1);
    await page.click('#savedList .plain');
    check('then deletes', (await texts('#savedList li')).length === 0 && await page.isVisible('#noSaves'));

    for (const [hash, shown] of [['#play/france/nobody', '#people'], ['#people/nowhere', '#nations'], ['#campaign/west', '#nations'], ['#play/%', '#nations']]) {
      await page.goto('about:blank');
      await page.goto(PAGE + hash, { waitUntil: 'domcontentloaded' });
      check('the address ' + hash + ' leads somewhere sensible', await page.isVisible(shown));
    }

    // As one person from every nation, in turn
    const firsts = await ask(() => window.GAME.nations.map((n) => 'play/' + n.id + '/' + n.people[0].id));
    const lost = [];
    for (const hash of firsts) {
      await ask((h) => { window.location.hash = h; }, hash);
      await page.waitForTimeout(60);
      if (!(await ask(() => window.GAME.game.screen === 'map' && Number.isFinite(window.GAME.cam.scale)))) lost.push(hash);
    }
    check('every nation can be played', !lost.length, lost);
    for (const hash of ['people/ragusa', 'people/ottoman', 'play/malta/emmanuel-de-rohan-polduc', 'play/russia/' + 'catherine-ii']) {
      await ask((h) => { window.location.hash = h; }, hash);
      await page.waitForTimeout(1600);
      await shot(hash.replace(/\W/g, '-'));
    }
  } catch (e) {
    check('stopped early: ' + e.message, false);
  }
  check('no errors on the page', !errors.length, errors);
  await browser.close();
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exitCode = failed ? 1 : 0;
})();

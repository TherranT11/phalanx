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
    check('the bar says who you are', /Napoleone Buonaparte\s+Second Lieutenant of Artillery/i.test(await page.innerText('#you')), await page.innerText('#you'));
    check('the year is announced', /The year is 1789/i.test(await page.innerText('#openingWindow')) && /Estates General/.test(await page.innerText('#openingText')));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    check('and only OK closes it', await page.isVisible('#openingWindow'));
    await page.waitForTimeout(700);
    await shot('opening');
    await page.click('#btnBegin');
    check('which it does', !(await page.isVisible('#openingWindow')));
    await page.waitForTimeout(700);
    await shot('map');

    await page.click('#you');
    check('your name opens the character tab', await page.isVisible('#character') && (await page.getAttribute('#tabCharacter', 'aria-expanded')) === 'true');
    await page.click('#tabCharacter');
    check('the Character tab closes it', !(await page.isVisible('#character')));
    await page.click('#tabCharacter');
    const sheet = () => page.innerText('#character');
    check('the character tab opens on you', /This is you/.test(await sheet()) && (await page.innerText('#sheetAge')) === '19' && (await page.innerText('#sheetLegacy')) === '8' && /Second Lieutenant/.test(await sheet()), await sheet());
    check('with your family', /Joseph Buonaparte, 21, Brother[\s\S]*Pauline Buonaparte, 8, Sister/.test(await sheet()) && /Letizia Buonaparte, 38, Mother/.test(await sheet()), await sheet());
    await shot('character');
    await page.click('#sheetRelations li:has-text("Letizia") button');
    check('Go to Character leads to them', /LETIZIA/i.test(await page.innerText('#sheetName')) && /Napoleone Buonaparte, 19, Son \(you\)/.test(await sheet()), await sheet());
    await page.click('#btnBackToYou');
    await page.click('#sheetHome');
    await page.click('#btnCloseCharacter');
    await page.click('#btnNation');
    await page.waitForTimeout(900);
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

    // Seasons and events
    const events = () => page.innerText('#eventList');
    check('spring has its events', /Spring, 1789/.test(await events()) && /Estates General open/.test(await events()));
    await page.click('#btnAdvance');
    check('a season passes', (await page.innerText('#date')).toUpperCase() === 'SUMMER, 1789' && /^Summer, 1789[\s\S]*Bastille[\s\S]*Spring, 1789/.test(await events()), await events());
    await page.selectOption('#eventNation', 'spain');
    check('events can be read by nation', /Malaspina/.test(await events()) && !/Bastille/.test(await events()), await events());
    await page.selectOption('#eventNation', '');
    await page.click('#you');
    await shot('summer');
    await page.click('#btnCloseCharacter');
    await page.click('#btnEvents');
    await page.click('#btnAdvance');
    check('minimized, the tab counts what is new', /[3-9] new/.test(await page.innerText('#btnEvents')) && !(await page.isVisible('#eventList')), await page.innerText('#btnEvents'));
    await shot('minimized');
    await page.click('#btnEvents');
    await page.click('#btnGear');
    await page.click('#btnHome');
    check('leaving unsaved asks first', await page.isVisible('#quitWindow'));
    await page.click('#quitWindow button:has-text("Keep Playing")');
    await page.click('#btnGear');
    await page.click('#btnSave');
    check('a campaign can be saved', (await page.innerText('#saveStatus')) === 'Saved.');
    await page.reload({ waitUntil: 'domcontentloaded' });
    check('a refresh keeps your place', /Buonaparte/.test(await page.innerText('#you')) && /AUTUMN/i.test(await page.innerText('#date')) && !(await page.isVisible('#openingWindow')));
    await page.click('#btnGear');
    await page.click('#btnHome');
    await arrive('home');
    check('quitting leads home', await page.isVisible('#home'));
    await page.click('#btnLoad');
    check('the save is listed', /Napoleone Buonaparte[\s\S]*Kingdom of France, Autumn, 1789/.test(await page.innerText('#savedList')), await page.innerText('#savedList'));
    await shot('load');
    await page.click('#savedList button:has-text("Load")');
    await arrive('map');
    check('and loads', /AUTUMN/i.test(await page.innerText('#date')) && !(await page.isVisible('#openingWindow')));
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

    // History, as different people would live it
    const as = (who, turn) => ask(([key, t]) => {
      const G = window.GAME;
      G.game.you = G.personByKey(key);
      G.game.turn = t;
      const of = (k) => { const p = G.personByKey(k); return [G.careerOf(p), G.diedOn(p)]; };
      return {
        louis: of('france/Louis XVI'), leopold: of('tuscany/Peter Leopold'), francis: of('austria/Archduke Francis'), louisCharles: of('france/Louis Charles'),
        france: G.nationName(G.nationNamed('france')), austria: G.rulerOf(G.nationNamed('austria')), events: G.eventsSoFar().length
      };
    }, [who, turn]);
    const asNelson = await as('britain/Horatio Nelson', 15);
    check('by 1792 history has run its course', asNelson.louis[1] === 15 && asNelson.leopold[1] === 12 && /Francis II/.test(asNelson.francis[0]) && asNelson.france === 'French Republic' && asNelson.austria === 'Francis II', asNelson);
    const asLouis = await as('france/Louis XVI', 15);
    check('but not for Louis, if you are him', asLouis.louis[1] === null && asLouis.louis[0] === 'King of France' && asLouis.france === 'Kingdom of France', asLouis);
    const asJoseph = await as('austria/Joseph II', 15);
    check('nor for Joseph', asJoseph.leopold[0] === 'Grand Duke of Tuscany' && asJoseph.leopold[1] === null && asJoseph.austria === 'Joseph II', asJoseph);
    const facts = await ask(() => {
      const G = window.GAME;
      G.game.turn = 0;
      G.game.you = null;
      const bad = { age: [], alone: [], families: [], keys: [], legacy: [] };
      const num = (p) => Number(G.ageOf(p).replace('about ', ''));
      for (const p of G.everyone()) {
        if (!(num(p) >= 0 && num(p) < 90)) bad.age.push(p.name);
        if (!Number.isInteger(G.legacyOf(p)) || G.legacyOf(p) < 0) bad.legacy.push(p.name);
        for (const { person, what } of G.relationsOf(p)) {
          const gap = num(person) - num(p);
          if (/^(Father|Mother)$/.test(what) && (gap < 14 || gap > 65)) bad.families.push([p.name, person.name, gap]);
          if (!p.real && /^(Husband|Wife|Father|Mother|Son|Daughter|Brother|Sister)$/.test(what) && !G.relationsOf(person).some((r) => r.person === p)) bad.families.push([p.name, person.name]);
        }
        if (!p.real && !G.relationsOf(p).length) bad.alone.push(p.name);
      }
      for (const e of G.timeline) for (const k of [e.who, e.crown, ...(e.dies || []), ...Object.keys(e.becomes || {})]) if (k && !G.personByKey(k)) bad.keys.push(k);
      for (const k of [...window.CONTENT.women, ...Object.keys(window.CONTENT.legacyOf)]) if (!G.personByKey(k)) bad.keys.push(k);
      for (const e of G.timeline) if (!e.nation || (e.after && !G.timeline.some((o) => o.id === e.after && o.turn <= e.turn))) bad.keys.push(e.text);
      for (const n of G.nations) if (!(window.CONTENT.openings[n.id] || '').length) bad.keys.push(n.id + ' opening');
      const of = (k) => G.legacyOf(G.personByKey(k));
      return { bad, everyone: G.everyone().length, legacy: [of('france/Louis XVI'), of('france/Napoleone Buonaparte'), of('france/Christophe-Philippe Oberkampf')], noKin: G.people.filter((p) => p.real && !G.relationsOf(p).length).length };
    });
    console.log('     ' + JSON.stringify({ everyone: facts.everyone, noKin: facts.noKin }));
    for (const [what, list] of Object.entries(facts.bad)) check('nothing odd about ' + what, !list.length, list.slice(0, 12));
    check('Legacy: a King 25, Napoleon 8, a cotton printer 2', facts.legacy.join() === '25,8,2', facts.legacy);

    await ask(() => {
      window.sessionStorage.setItem('crowns-and-cannon-current-1', JSON.stringify({ nation: 'france', person: 'marie-antoinette', turn: 15, begun: true, savedTurn: 15 }));
      window.location.hash = 'play/france/marie-antoinette';
    });
    await page.waitForTimeout(100);
    await page.reload({ waitUntil: 'domcontentloaded' });
    check('your career is up to date after a refresh', /Prisoner/.test(await page.innerText('#youCareer')), await page.innerText('#youCareer'));
    await ask(() => { window.location.hash = 'play/saxony/camillo-marcolini'; });
    await page.waitForTimeout(100);
    check('a long career leaves the date alone', await ask(() => document.getElementById('topLeft').getBoundingClientRect().right < document.getElementById('date').getBoundingClientRect().left));

    // Assets
    const property = await ask(() => {
      const G = window.GAME;
      G.game.turn = 0;
      G.game.you = null;
      const count = {};
      for (const a of G.assets) count[a.kind.id] = (count[a.kind.id] || 0) + 1;
      const at = (v, id) => v.cities.flatMap(G.assetsIn).filter((a) => a.kind.id === id);
      const owner = (name) => { const o = G.ownerOf(G.assets.find((a) => a.name === name)); return o.name || o; };
      const names = G.assets.map((a) => a.name + '/' + a.city.name);
      const before = owner('The Hofburg');
      G.game.turn = 15;
      const after = [owner('The Hofburg'), owner('Palace of Versailles')];
      G.game.turn = 0;
      const wanted = Object.entries(window.CONTENT.assets.owners).flatMap(([kind, posts]) => G.people.filter((p) => posts.includes(p.position)).map((p) => [kind, p]));
      return {
        count, total: G.assets.length,
        bare: G.provinces.filter((v) => !at(v, 'capitol').length || !at(v, 'farm').length || v.capital !== at(v, 'capitol').find((a) => a.city === v.capital)?.city).map((v) => v.name),
        noPort: G.cities.filter((c) => c.port !== G.assetsIn(c).some((a) => a.kind.id === 'port')).map((c) => c.name),
        twice: names.filter((n, i) => names.indexOf(n) !== i),
        unknown: Object.keys(window.CONTENT.assets.land).filter((n) => !G.provinces.some((v) => v.name === n)),
        landless: wanted.filter(([kind, p]) => !G.assetsOf(p).some((a) => a.kind.id === kind)).map(([kind, p]) => p.nation.id + ' ' + p.position),
        owners: [owner('Jouy Cotton Works'), owner('Palace of Versailles'), before, ...after]
      };
    });
    console.log('     ' + JSON.stringify(property));
    check('every province has a capitol building and farms', !property.bare.length && !property.unknown.length, property);
    check('every harbour has a port, and nothing is there twice', !property.noPort.length && !property.twice.length, property);
    check('everyone whose living needs an asset has one', !property.landless.length, property.landless);
    check('owners are right, and change with the crown', property.owners.join() === 'Christophe-Philippe Oberkampf,Louis XVI,Joseph II,Archduke Francis,The State', property.owners);

    await ask(() => { window.location.hash = 'play/france/christophe-philippe-oberkampf'; });
    await page.waitForTimeout(100);
    await page.click('#btnBegin');
    await page.click('#tabCharacter');
    await page.click('#sheetAssets button');
    await page.waitForTimeout(950);
    check('Go to Asset leads to it', /Jouy Cotton Works/i.test(await page.innerText('#cardTitle')) && /Printed cottons/.test(await page.innerText('#card')), await page.innerText('#card'));
    await shot('asset');
    await page.click('#card .link:has-text("Versailles")');
    check('a city lists its assets', /Palace of Versailles/.test(await page.innerText('#card')) && /Sèvres/.test(await page.innerText('#card')));
    await page.click('#btnCloseCharacter');
    await page.click('#btnNation');
    await page.waitForTimeout(850);
    await shot('assets-nation');
    const badge = await ask(() => {
      const G = window.GAME;
      for (let y = 140; y < 800; y += 6) for (let x = 400; x < 1100; x += 6) { const a = G.assetAt(x, y); if (a) return { x, y, name: a.name }; }
      return null;
    });
    await page.mouse.click(badge.x, badge.y);
    check('a badge on the map opens its asset', (await page.innerText('#cardTitle')).toLowerCase() === badge.name.toLowerCase(), badge);
    await page.selectOption('#assetFilter', 'shipyard');
    await page.click('#btnWhole');
    await page.waitForTimeout(850);
    await shot('shipyards');
    await page.selectOption('#assetFilter', 'close');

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
      await page.waitForTimeout(700);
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

/* Opens the map in a real browser and tries it: node checks/run.js (needs Playwright). Add 1 or 2 for one of its two parts. */
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

// Who held what in 1900: nation, then places with their longitude and latitude
const HELD = {
  germany: [['Strasbourg', 7.75, 48.57], ['Colmar', 7.35, 48.08], ['Haderslev', 9.48, 55.25], ['Sønderborg', 9.79, 54.92], ['Poznan', 16.92, 52.4], ['Gdansk', 18.64, 54.35], ['Torun', 18.6, 53.01], ['Katowice', 19.02, 50.26], ['Klaipeda', 21.15, 55.71], ['Eupen', 6.05, 50.63], ['Inowroclaw', 18.26, 52.79], ['Swinoujscie', 14.25, 53.9]],
  denmark: [['Kolding', 9.47, 55.5], ['Ribe', 8.77, 55.33], ['Middelfart', 9.76, 55.49]],
  france: [['Belfort', 6.86, 47.64], ['Nancy', 6.18, 48.69], ['Nice', 7.26, 43.7], ['Annecy', 6.13, 45.9]],
  russia: [['Kalisz', 18.11, 51.76], ['Sosnowiec', 19.15, 50.29], ['Plock', 19.7, 52.55], ['Suwalki', 22.93, 54.1], ['Helsinki', 24.9, 60.2], ['Kremenets', 25.73, 50.1], ['Khotyn', 26.49, 48.5], ['Kars', 43.1, 40.6], ['Artvin', 41.82, 41.18], ['Batumi', 41.65, 41.63], ['Izmail', 28.84, 45.36], ['Oltu', 41.99, 40.55], ['Baikonur', 63.3, 46.0], ['Ashgabat', 58.38, 37.95]],
  austria: [['Krakow', 19.94, 50.07], ['Cieszyn', 18.63, 49.75], ['Chrzanow', 19.4, 50.14], ['Trento', 11.12, 46.07], ['Zemun', 20.38, 44.86], ['Trieste', 13.8, 45.66], ['Sarajevo', 18.41, 43.86], ['Chernivtsi', 25.94, 48.29], ['Suceava', 26.24, 47.66], ['Brasov', 25.6, 45.65], ['Dubrovnik', 18.12, 42.66], ['Kotor', 18.78, 42.43], ['Brody', 25.15, 50.09]],
  romania: [['Falticeni', 26.3, 47.46], ['Constanta', 28.6, 44.18], ['Iasi', 27.58, 47.15]],
  bulgaria: [['Silistra', 27.26, 44.1], ['Plovdiv', 24.75, 42.14], ['Kyustendil', 22.69, 42.28], ['Burgas', 27.44, 42.51], ['Haskovo', 25.56, 41.93]],
  ottoman: [['Kardzhali', 25.37, 41.65], ['Blagoevgrad', 23.1, 42.01], ['Novi Pazar', 20.52, 43.14], ['Pljevlja', 19.35, 43.36], ['Bijelo Polje', 19.75, 43.03], ['Presevo', 21.65, 42.31], ['Elassona', 22.19, 39.9], ['Ioannina', 20.85, 39.66], ['Lesbos', 26.3, 39.15], ['Rhodes', 28.0, 36.25], ['Tsarevo', 27.8, 42.15], ['Tripoli', 13.2, 32.8], ['Erzurum', 41.27, 39.91], ['Jerusalem', 35.22, 31.78], ['Basra', 47.78, 30.5], ['Hofuf', 49.59, 25.38], ['Edirne', 26.55, 41.67], ['Thessaloniki', 22.97, 40.65]],
  serbia: [['Nis', 21.9, 43.32], ['Vranje', 21.9, 42.55], ['Pirot', 22.6, 43.15], ['Uzice', 19.85, 43.85]],
  montenegro: [['Podgorica', 19.26, 42.44], ['Ulcinj', 19.25, 41.95], ['Niksic', 18.95, 42.77]],
  greece: [['Larissa', 22.42, 39.64], ['Arta', 20.99, 39.16], ['Corfu', 19.85, 39.6], ['Naxos', 25.5, 37.06]],
  crete: [['Heraklion', 25.13, 35.3]],
  britain: [['Dublin', -6.3, 53.33], ['Nicosia', 33.36, 35.17], ['Gibraltar', -5.35, 36.14], ['Malta', 14.44, 35.9]],
  italy: [['Udine', 13.24, 46.06], ['Rome', 12.5, 41.9]],
  persia: [['Tabriz', 46.29, 38.08]],
  egypt: [['Arish', 33.8, 31.1]],
  tunisia: [['Sfax', 10.7, 34.74]],
  kuwait: [['Kuwait', 47.95, 29.35]]
};

/** One campaign after another, in one window. */
async function checkWorld({ browser, check, errors, greet }) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  await greet(page);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.waitForFunction(() => window.GAME.isSharp());
  const cam = () => page.evaluate(() => ({ ...window.GAME.cam }));

  const world = await page.evaluate(() => {
    const { nations, provinces, cities, provinceAt } = window.GAME;
    return {
      nations: nations.length,
      coloured: nations.every((n) => /^#[0-9a-f]{6}$/i.test(n.colour)),
      capitals: nations.every((n) => n.cities.filter((c) => c.isCapital).length === 1),
      provinces: provinces.length,
      homes: provinces.every((v) => v.cities.length === 3 && v.cities.filter((c) => c.isProvincial).length === 1),
      inside: cities.filter((c) => provinceAt(c) !== c.province).map((c) => c.name),
      under: nations.every((n) => !n.under || nations.some((o) => o.id === n.under)),
      paris: provinceAt(cities.find((c) => c.name === 'Paris'))?.name,
      atSea: provinceAt(window.GAME.project(-15, 45))
    };
  });
  check('27 nations', world.nations === 27);
  check('133 provinces', world.provinces === 133);
  check('every nation has a colour', world.coloured);
  check('every nation has one capital', world.capitals);
  check('every province has a capital and two more cities', world.homes);
  check('every city stands in its own province ' + world.inside, world.inside.length === 0);
  check('whoever controls another nation is on the map', world.under);
  check('Paris is in Île-de-France', world.paris === 'Île-de-France and the Loire');
  check('the sea belongs to nobody', world.atSea === null);

  const wrong = await page.evaluate((held) => Object.entries(held).flatMap(([id, places]) => places.filter(([, lon, lat]) =>
    window.GAME.provinceAt(window.GAME.project(lon, lat))?.nation.id !== id).map(([name]) => name + ' is not in ' + id)), HELD);
  check('borders are those of 1900 ' + wrong, wrong.length === 0);

  // The colour each nation is drawn in, over the land, at its capital's province
  const france = await page.evaluate(() => {
    const { canvas, sharp, toScreen, project, viewport } = window.GAME;
    const p = toScreen(project(0.5, 46.3));
    return [...sharp.ctx.getImageData(p.x * viewport.dpr, p.y * viewport.dpr, 1, 1).data].slice(0, 3).concat(canvas.width);
  });
  check('France is drawn blue', france[2] > france[0] + 30);

  // Choosing a province
  const at = (lon, lat) => page.evaluate(([x, y]) => {
    const { canvas, toScreen, project } = window.GAME;
    const p = toScreen(project(x, y));
    const box = canvas.getBoundingClientRect();
    return [p.x + box.left, p.y + box.top];
  }, [lon, lat]);
  const text = () => page.innerText('#card');
  // The start menu
  const choices = async (which) => (await page.locator('#start .choice' + which).allInnerTexts()).map((t) => t.split('\n').filter(Boolean));
  const named = (list, i = 0) => list.map((t) => t[i].toLowerCase()).join();
  check('the menu has its three choices', named(await choices('')) === 'join the online world,load campaign,start campaign');
  check('only Start Campaign is open at first', named(await choices(':enabled')) === 'start campaign');
  const still = await cam();
  await page.keyboard.press('+');
  check('keys do not reach the map behind the menu', (await cam()).scale === still.scale);
  await page.click('#start >> text=Start Campaign');
  check('there are eight great powers', (await choices('')).length === 8);
  check('three powers can be chosen', named(await choices(':enabled')) === 'austria-hungary,germany,ottoman empire');
  await page.click('#start >> text=Austria-Hungary');
  check('then its seven characters', (await choices('')).length === 7);
  check('all of them can be chosen', named(await choices(':enabled')) === 'head of state,head of government,head of the army,chief of staff of the army,foreign minister,armaments minister,head of the navy');
  await page.keyboard.press('Escape');
  check('Esc goes back', (await choices('')).length === 8);
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Alfred von Kropatschek');
  check('you join as him', !(await page.isVisible('#start')) && (await page.innerText('#playerName')) === 'Alfred von Kropatschek'
    && (await page.innerText('#playerOffice')) === 'Armaments Minister, Austria-Hungary');

  // The Cabinet
  const made = () => page.evaluate(() => window.CONTENT.production.points.austria.join());
  const cabinet = () => page.innerText('#cabinet');
  await page.click('#player #btnCabinet');
  const dossier = await cabinet();
  check('the Cabinet button opens the dossier', /Alfred von Kropatschek — Armaments Minister/i.test(dossier) && dossier.includes('Role: Armaments Minister'));
  check('with its pictures', await page.evaluate(() => [...document.querySelectorAll('#cabinet img')].length === 2
    && Promise.all([...document.querySelectorAll('#cabinet img')].map((i) => i.decode())).then(() => true, () => false)));
  check('there are four directives, and none to spend', /Army Expansion/i.test(dossier) && /State Arsenal Expansion/i.test(dossier) && /Army Modernization/i.test(dossier) && dossier.includes('Available Directives: 0')
    && await page.locator('#cabinet .give:enabled').count() === 0);
  check('aviation is locked until 1912', /Aviation Manufacturing:\s+LOCKED \(Unlocks 1912\)/.test(dossier) && await page.locator('#cabinet .slider').count() === 8);
  check('all points are allocated at first', dossier.includes('Total Allocated: 4 / 4'));
  const slide = (kind, to) => page.fill('#cabinet [aria-label="' + kind + '"]', String(to));
  await slide('Consumer Goods', 3);
  check('no more can be given than there is', (await page.inputValue('#cabinet [aria-label="Consumer Goods"]')) === '1');
  await slide('Armed Forces Training', 1);
  check('a point left over cannot be committed', (await cabinet()).includes('Total Allocated: 3 / 4') && await page.isDisabled('#cabinet .commit'));
  await slide('Consumer Goods', 4);
  check('nothing changes before it is committed', (await made()) === '2,1,0,0,1,0,0,0,0');
  await page.click('#cabinet .commit');
  check('committing changes production', (await made()) === '1,1,0,0,2,0,0,0,0');
  check('and locks it', await page.evaluate(() => [...document.querySelectorAll('#cabinet .slider, #cabinet .commit')].every((x) => x.disabled)));
  await page.keyboard.press('Escape');
  check('Esc closes the Cabinet', !(await page.isVisible('#cabinet')));
  await page.mouse.click(...await at(10.6, 48.4));
  const bavaria = await text();
  check('clicking a province shows its name and cities', /Bavaria/i.test(bavaria) && bavaria.includes('Provincial Capital: Munich')
    && bavaria.includes('Minor Cities: Nuremberg, Augsburg'));
  check('and the flag of its nation', (await page.getAttribute('#card .flag', 'title')) === 'German Empire');
  await page.click('#card >> text=Germany');
  const germany = await text();
  check('clicking its nation shows that nation', /\nMorale: 1[46]\n/.test(germany) && /German Empire/i.test(germany) && ['Government Type: Federal Monarchy', 'Population: 56.4 million',
    'Stability: 6 of 8, Steady', 'Industrial Production: 6', 'Natural Resources: 13', 'Manpower: 14'].every((t) => germany.split('\n').includes(t)));
  check('morale is above stability', germany.indexOf('Morale') < germany.indexOf('Stability'));
  check('and what its industry works on', /Production - 1900/i.test(germany) && ['Armed Forces Training: 0', 'Logistics & Supply: 0', 'Aviation Manufacturing: 0',
    'Heavy Industry: 0', 'Shipbuilding: 2', 'Consumer Goods: 0', 'Production Directives: 2', 'Political Directives: 1', 'Military Directives: 1'].every((t) => germany.split('\n').includes(t)));
  const uneven = await page.evaluate(() => {
    const { production: { kinds, points }, statistics, characters } = window.CONTENT;
    return Object.keys(characters).filter((id) => !(points[id]?.length === kinds.length && points[id].every((n) => Number.isInteger(n) && n >= 0)
      && points[id].reduce((a, b) => a + b) === statistics[id].industry));
  });
  check('production adds up to the industry of every great power ' + uneven, !uneven.length);
  check('with its prominent characters', ['Head of State: Wilhelm II', 'Head of Government: Prince Hohenlohe', 'Head of the Army: Heinrich von Goßler',
    'Chief of Staff of the Army: Alfred von Schlieffen', 'Foreign Minister: Bernhard von Bülow', 'Armaments Minister: Friedrich Alfred Krupp',
    'Head of the Navy: Alfred von Tirpitz'].every((t) => germany.split('\n').includes(t)));
  await page.click('#card >> text=Alfred von Tirpitz');
  const tirpitz = await text();
  check('clicking a character shows their card', /^.*Alfred von Tirpitz/im.test(tirpitz) && tirpitz.includes('Nation: Germany') && tirpitz.includes('Born: 1849'));
  await page.click('#card .back');
  check('and back to the nation', /Government Type/.test(await text()));
  const powers = await page.evaluate(() => {
    const { characters, offices } = window.CONTENT;
    const lists = Object.entries(characters);
    return {
      ids: Object.keys(characters).sort().join(),
      wrong: lists.filter(([, people]) => people.length !== offices.length || people.some((p) => !p.title || !people.some((q) => q.name === p.name && q.about))).map(([id]) => id)
    };
  });
  check('the great powers have someone in every office ' + powers.wrong, powers.ids === 'austria,britain,france,germany,italy,ottoman,russia,spain' && !powers.wrong.length);
  await page.click('#card .back');
  check('and back to the province', /Provincial Capital: Munich/.test(await text()));
  const odd = await page.evaluate(() => {
    const { nations, CONTENT } = window.GAME;
    const within = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    return nations.filter(({ id }) => {
      const s = CONTENT.statistics[id];
      return !(s && s.government && s.population > 0 && within(s.morale, 0, 20) && within(s.stability, 1, 8) && within(s.industry, 2, 7) && within(s.resources, 0, 20) && within(s.manpower, 0, 20));
    }).map((n) => n.id).concat(CONTENT.stabilities.length === 8 ? [] : ['stabilities']);
  });
  check('every nation has figures within their limits ' + odd, odd.length === 0);
  await page.mouse.click(...await at(2.5, 45.6));
  check('clicking another shows that one', /Poitou/i.test(await text()));
  await page.mouse.click(...await at(-9, 46));
  check('clicking the sea closes it', !(await page.isVisible('#card')));
  // The army outside Vienna
  const armyNow = () => page.evaluate(() => {
    const { armies, provinceAt } = window.GAME;
    const a = armies.find((one) => one.nation.id === 'austria');
    return { x: a.x, y: a.y, marching: a.route.length > 0, facing: a.facing, in: provinceAt(a)?.name };
  });
  const forces = await page.evaluate(() => {
    const { armies, nations, provinceAt } = window.GAME;
    return {
      total: armies.length,
      counts: nations.map((n) => n.id + ' ' + armies.filter((a) => a.nation === n).length),
      astray: armies.filter((a) => provinceAt(a)?.nation !== a.nation).map((a) => a.name),
      tiny: armies.filter((a) => !(a.units.length === 4 && a.units.every((n) => Number.isInteger(n) && n >= 0) && a.strength >= 1)).map((a) => a.name),
      naked: nations.filter((n) => n.id !== 'austria' && !window.CONTENT.uniforms[n.id]).map((n) => n.id),
      unpainted: armies.filter((a) => !a.look.soldier.sheet || !a.look.officer.sheet).map((a) => a.name)
    };
  });
  const more = { germany: 4, france: 3, britain: 2, russia: 5, ottoman: 2, italy: 2, spain: 2, austria: 3 };
  check('every nation has its number of armies, ' + forces.total + ' in all', forces.counts.every((c) => Number(c.split(' ')[1]) === (more[c.split(' ')[0]] || 1)));
  check('every army stands in its own nation ' + forces.astray, !forces.astray.length);
  check('and has men, uniforms and pictures ' + [...forces.tiny, ...forces.naked, ...forces.unpainted], !forces.tiny.length && !forces.naked.length && !forces.unpainted.length);
  const covered = await page.evaluate(() => {
    const { cities, armyAt, toScreen } = window.GAME;
    return cities.filter((c) => c.isCapital && armyAt(...Object.values(toScreen(c)).slice(0, 2))).map((c) => c.name);
  });
  check('no army hides a capital on the whole map ' + covered, !covered.length);
  check('the date is in the top bar', (await page.textContent('#date')) === 'Spring, 1900');
  check('the army stands in Austria', (await armyNow()).in === 'Austria and Tyrol');
  const spot = await at(16.7, 48.6);
  await page.mouse.click(spot[0], spot[1] - 20);
  check('clicking the army shows its card', /Army of Vienna/i.test(await text()) && (await text()).includes('5 units')
    && (await text()).includes('Veteran: 1\n') && (await text()).includes('Standard: 4\n'));
  const russian = await page.evaluate(() => window.GAME.armies.filter((a) => a.nation.id === 'russia').reduce((all, a) => all.map((n, i) => n + a.units[i]), [0, 0, 0, 0]));
  check('most of Russia is conscript: ' + russian, russian[3] > 2 * (russian[0] + russian[1] + russian[2]));
  await page.mouse.click(...await at(19.2, 47.3), { button: 'right' });
  check('only the Head of the Army can move it', !(await armyNow()).marching && /Only the Head of the Army/.test(await text()));
  check('and nobody else is told how far it gets', !/Can still march/.test(await text()));
  await page.evaluate(() => window.GAME.march(window.GAME.armies.find((a) => a.nation.id === 'austria'), window.GAME.project(19.2, 47.3)));
  await page.waitForFunction(() => window.GAME.armies.every((a) => !a.route.length));
  const there = await page.evaluate(() => {
    const p = window.GAME.project(19.2, 47.3);
    const a = window.GAME.armies.find((one) => one.nation.id === 'austria');
    return Math.hypot(a.x - p.x, a.y - p.y);
  });
  await page.waitForTimeout(50);
  check('it arrives, and the card says where', there < 2 && (await text()).includes('Stationed in: Central and Western Hungary'));
  const routes = await page.evaluate(() => {
    const { armies, nations, march, project, isDry } = window.GAME;
    const a = armies.find((one) => one.nation.id === 'austria');
    const ends = { Spain: [-3.7, 40.4], Cairo: [30.9, 30.3], Denmark: [9.2, 56], London: [-0.5, 51.8], Sicily: [14, 37.5] };
    window.CONTENT.wars.push(...nations.filter((n) => n !== a.nation).map((n) => ({ name: 'War', year: 1900, turn: 0, members: [a.nation.id, n.id] }))); // so that no border is shut
    const found = Object.entries(ends).map(([name, place]) => [name, march(a, project(...place)), a.route]);
    window.CONTENT.wars.length = 0;
    a.route = [];
    return found.map(([name, ok, route]) => name + ' ' + ok + ' ' + (!ok || route.every(isDry)));
  });
  check('it finds its way round the sea, but not over it: ' + routes.join(', '), routes.join() === 'Spain true true,Cairo true true,Denmark true true,London false true,Sicily false true');
  await page.keyboard.press('Escape');
  check('Esc lets go of the army', !(await page.isVisible('#card')));
  const flagless = await page.evaluate(() => window.GAME.nations.filter((n) => !window.GAME.CONTENT.flags[n.id]).map((n) => n.id));
  check('every nation has a flag ' + flagless, flagless.length === 0);

  const start = await cam();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, -600);
  await page.waitForFunction((s) => window.GAME.cam.scale > s, start.scale);
  const near = await cam();
  await page.mouse.down();
  await page.mouse.move(600, 350, { steps: 4 });
  await page.mouse.up();
  check('dragging moves the map', (await cam()).x > near.x);
  check('dragging does not choose a province', !(await page.isVisible('#card')));
  await page.click('#btnIn');
  check('+ zooms in', (await cam()).scale > near.scale);
  await page.click('#btnOut');
  check('− zooms out', Math.abs((await cam()).scale - near.scale) < 1e-6);
  const left = (await cam()).x;
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowLeft');
  check('arrow keys move the map', (await cam()).x < left);
  await page.click('#btnWhole');
  await page.waitForTimeout(1200);
  check('Whole Map shows all of it', (await cam()).scale < start.scale);
  const hidden = await page.evaluate(() => {
    const { cities, cam: view, clampCamera, minScale, toScreen, viewport } = window.GAME;
    return cities.filter((c) => {
      Object.assign(view, { x: c.x, y: c.y, scale: minScale() * 4 });
      clampCamera();
      const p = toScreen(c);
      return p.x < 0 || p.y < 0 || p.x > viewport.w || p.y > viewport.h;
    }).map((c) => c.name);
  });
  check('every city can be reached ' + hidden, hidden.length === 0);
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.waitForFunction(() => window.GAME.isSharp());
  // Seasons and directives
  const end = () => page.click('#btnEnd');
  const news = () => page.innerText('#news');
  const give = (name) => page.click('#cabinet [aria-label="' + name + '"]');
  const units = () => page.evaluate(() => {
    const { armies, campaign } = window.GAME;
    const of = (list) => list.reduce((all, a) => all.map((n, i) => n + a.units[i]), [0, 0, 0, 0]).join();
    return { armies: of(armies.filter((a) => a.nation.id === 'austria')), pool: campaign.mine().pool.join(), directives: campaign.mine().directives, used: campaign.mine().used };
  });
  await end();
  check('ending the season brings the next', (await page.innerText('#date')) === 'Summer, 1900' && /Armed Forces Training: 1 Standard unit joined the Force Pool, for 1 Manpower/.test(await news()) && /Consumer Goods: \+2 Morale/.test(await news()));
  await page.evaluate(() => { window.GAME.campaign.mine().isSettled = false; }); // as if nothing had been committed yet
  await page.click('#btnCabinet');
  await slide('Consumer Goods', 0);
  await slide('Armed Forces Training', 0);
  await slide('Production Directives', 3);
  await page.click('#cabinet .commit');
  check('points for directives can be spent once they are committed', (await cabinet()).includes('Available Directives: 3')
    && await page.isEnabled('#cabinet [aria-label="Army Expansion: Give Directive"]'));
  await page.keyboard.press('Escape');
  await end();
  check('they are not paid twice', (await units()).directives === 3);
  await end();
  check('without a new division, production goes on as before', (await units()).directives === 6 && /received 3 production directives/.test(await news()));
  await page.click('#btnCabinet');
  check('production unlocks each season', await page.isEnabled('#cabinet .commit') && (await cabinet()).includes('Available Directives: 6'));
  check('veterans are too few to become elite', await page.isDisabled('#cabinet [aria-label="Army Modernization: Upgrade 2 Veteran to Elite"]'));
  await give('Army Expansion: Give Directive');
  check('giving one leaves the others', await page.locator('#cabinet .directive').count() === 3 && !(await page.isVisible('[aria-label="Army Expansion: Give Directive"]')));
  await give('Army Modernization: Upgrade 3 Conscript to Standard');
  check('a directive that is given is gone', await page.locator('#cabinet .directive').count() === 2 && await page.isDisabled('[aria-label="State Arsenal Expansion: Give Directive"]'));
  check('small nations add one unit, for less', await page.evaluate(() => {
    const { campaign, nations } = window.GAME;
    const expansion = campaign.directiveOf('expansion');
    const austria = nations.find((n) => n.id === 'austria');
    const all = austria.provinces;
    const found = [1, 2, 3, 5].map((count) => {
      austria.provinces = all.slice(0, count);
      return campaign.expansionOf(expansion) + ' for ' + campaign.costOf(expansion);
    }).join();
    austria.provinces = all;
    return found;
  }) === '1 for 1,1 for 1,1 for 2,2 for 2');
  check('giving directives costs them', (await units()).directives === 1 && /Army Expansion: done in Spring, 1901/.test(await cabinet())
    && /Upgrade 3 Conscript to Standard\): done in Autumn, 1901/.test(await cabinet()));
  await page.keyboard.press('Escape');
  const first = await units();
  await end();
  const expanded = await units();
  check('expansion adds 5 standard units to the pool for 10 provinces', first.pool === '0,0,0,0' && expanded.pool === '0,0,5,0' && expanded.armies === first.armies);
  await end();
  check('modernization is not done after two seasons', (await units()).armies === '0,1,14,3');
  check('the staff of the game assigns the pool', (await units()).pool === '0,0,0,0' && /5 Standard units joined/.test(await news()));
  await end();
  check('after three it is', (await units()).armies === '0,1,17,0' && /3 Conscript units are now Standard/.test(await news()));
  const events = () => page.innerText('#events');
  check('the events tell what nations choose', /Winter, 1900 — Austria-Hungary/i.test(await events()) && (await events()).includes('The nation of Austria-Hungary has chosen Army Expansion!')
    && /The nation of (?!Austria)/.test(await events()));
  await page.click('#events > button');
  check('the Events tab can be closed', await page.evaluate(() => document.querySelector('#events .page').inert));
  const told = await page.evaluate(() => JSON.stringify(window.GAME.campaign.getSave().events));
  const progress = JSON.stringify(await units());

  // Loading the campaign again
  const armyPlaces = () => page.evaluate(() => window.GAME.armies.map((a) => [a.name, Math.round(a.x), Math.round(a.y)]).join());
  const before = await armyPlaces();
  await page.reload();
  const fresh = await armyPlaces();
  await page.click('#start >> text=Load Campaign');
  check('a campaign can be loaded, with its armies where they were', before !== fresh && (await armyPlaces()) === before
    && (await page.innerText('#playerName')) === 'Alfred von Kropatschek');
  check('and the events', await page.evaluate(() => JSON.stringify(window.GAME.campaign.getSave().events)) === told);
  check('and its production, units and season', (await made()) === '0,1,0,0,0,3,0,0,0' && JSON.stringify(await units()) === progress && (await page.innerText('#date')) === 'Autumn, 1901');

  // The Head of the Army
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Edmund von Krieghammer');
  await page.click('#btnCabinet');
  const staff = await cabinet();
  check('the Head of the Army has an order of battle', /Order of Battle/i.test(staff) && staff.includes('National Morale: 8')
    && await page.locator('#cabinet .army-choice').count() === 3 && /Army of Vienna - Led by General of the Cavalry/i.test(staff) && /Command \d · Strength 5\.5 · Battle Cards \d/.test(staff));
  const generals = await page.evaluate(() => Object.values(window.GAME.campaign.mine().generals));
  check('generals start with favor 1 to 7, command 1 to 3, and as many cards', generals.length === 3
    && generals.every((g) => g.favor >= 1 && g.favor <= 7 && g.command >= 1 && g.command <= 3 && g.hand.length === g.command));
  const totals = async () => (await page.locator('#cabinet .army-choice small').allInnerTexts()).map((t) => t.match(/Strength ([\d.]+)/)[1]);
  check('strength counts quality ' + await totals(), (await totals()).join() === '5.5,3,2.5');
  check('nothing to assign from an empty pool', await page.isDisabled('#cabinet .pool .commit'));
  await page.keyboard.press('Escape');
  await end();
  check('the minister of the game fills the pool', (await units()).pool === '0,0,5,0');
  await page.click('#btnCabinet');
  await page.click('#cabinet .pool .commit');
  for (let i = 0; i < 3; i++) await page.click('#cabinet [aria-label="More Standard"]');
  await page.click('#cabinet [aria-label="Fewer Standard"]');
  check('no more than there are of a quality', await page.isDisabled('#cabinet [aria-label="More Elite"]'));
  await page.selectOption('#cabinet select', 'Army of Galicia');
  await page.click('text=Assign 2 units');
  check('units are on their way until the next season', (await units()).pool === '0,0,3,0' && (await units()).armies === '0,1,8,3'
    && /2 Standard → Army of Galicia/.test(await cabinet()));
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('generals are kept', JSON.stringify(await page.evaluate(() => Object.values(window.GAME.campaign.mine().generals))) === JSON.stringify(generals));
  await end();
  await page.click('#btnCabinet');
  check('then they join their army', (await totals()).join() === '5.5,5,2.5' && /2 Standard units joined the Army of Galicia/.test(await news()));
  await page.keyboard.press('Escape');
  // Luck with the ambitions decides how soon
  const isDone = () => page.evaluate(() => {
    const { used, projects } = window.GAME.campaign.mine();
    return used.length === 4 && !projects.length;
  });
  for (let i = 0; i < 16 && !(await isDone()); i++) await end();
  await end();
  check('the minister of the game also modernizes and builds arsenals, then saves up no more for it', await page.evaluate(() => {
    const { used, projects } = window.GAME.campaign.mine();
    return [...used].sort().join() + projects.length;
  }) === 'arsenals,expansion,frontier,modernization0' && (await made()).split(',')[5] === '0');

  // The Foreign Minister
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Agenor Gołuchowski');
  await page.click('#btnCabinet');
  const foreign = await cabinet();
  check('the Foreign Minister sees alliances and wars', /Current Alliances/i.test(foreign) && foreign.includes('Triple Alliance (1882)')
    && foreign.includes('Germany, Italy, Austria-Hungary') && /Current Wars\s+N\/A/i.test(foreign));
  check('and an ambition, with its bonuses', /Annex Bosnia and Herzegovina\s*3 Political Directives/i.test(foreign) && foreign.includes('Chance now: 67%')
    && await page.locator('#cabinet li.on').count() === 6 && foreign.includes('Austria-Hungary: +1 Morale, +1 Natural Resources, +1 Manpower. Ottoman Empire: −1 Stability.'));
  const roll = '#cabinet [aria-label="Annex Bosnia and Herzegovina: Roll the Die"]';
  check('it cannot be tried with too few political directives', foreign.includes('Available Political Directives: 2') && foreign.includes('The Armaments Minister has assigned you 2 this season.') && await page.isDisabled(roll));
  await page.keyboard.press('Escape');
  await end();
  // The die is made to fall as wanted: 2 fails even with its bonus, and 3 succeeds because of it
  const rolls = (n) => page.evaluate((x) => { Math.random = () => (x - 0.5) / 6; }, n);
  await rolls(2);
  await page.click('#btnCabinet');
  await page.click(roll);
  check('2 + 1 fails, and costs 3', /Failure\. .*rolled 2 \+ 1 = 3, and needed 4/.test(await cabinet()) && (await cabinet()).includes('Available Political Directives: 1') && await page.isVisible(roll));
  check('the history shows it', /Summer, 1900: Annex Bosnia and Herzegovina \[FAILED\]/.test(await cabinet()));
  check('and has to wait for two seasons', await page.isDisabled(roll) && /Try again in Winter, 1900/.test(await cabinet()));
  await page.keyboard.press('Escape');
  await end();
  await page.click('#btnCabinet');
  check('so not in the next one', await page.isDisabled(roll) && /Try again in/.test(await cabinet()));
  await page.keyboard.press('Escape');
  await end();
  await rolls(3);
  await page.click('#btnCabinet');
  const ottomans = await page.evaluate(() => window.CONTENT.statistics.ottoman.stability); // their Grand Vizier may have changed it
  const steady = await page.evaluate(() => window.CONTENT.statistics.austria.stability); // and so may the ministers of Austria-Hungary
  await page.click(roll);
  const gained = () => page.evaluate(() => {
    const { austria: a, ottoman: o } = window.CONTENT.statistics;
    return [a.morale, a.stability, a.resources, a.manpower, o.stability].join();
  });
  check('3 + 1 succeeds', /Success! .*rolled 3 \+ 1 = 4/.test(await cabinet()) && !(await page.isVisible(roll)) 
    && /History of Foreign Ambitions\s+Winter, 1900: Annex Bosnia and Herzegovina \[SUCCESS\][\s\S]*Summer, 1900: Annex Bosnia and Herzegovina \[FAILED\]/i.test(await cabinet()));
  check('the top bar shows it', new RegExp('National Morale: 7 National Stability: ' + steady).test((await page.locator('#tools').textContent()).replace(/\s+/g, ' ')));
  check('Bosnia makes Austria-Hungary stronger ' + await gained(), (await gained()) === '7,' + steady + ',11,13,' + Math.max(1, ottomans - 1));
  check('the Mürzsteg Agreement is still open, for 1', /Mürzsteg Agreement\s*1 Political Directive\b/i.test(await cabinet()));
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('events').innerText.includes('has annexed'));
  check('and the world hears of both', (await events()).includes('has annexed Bosnia and Herzegovina!') && (await events()).includes('and failed.'));
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('the gains are kept, and counted once', (await gained()) === '7,' + steady + ',11,13,' + Math.max(1, ottomans - 1));
  await rolls(3);
  const later = await page.evaluate(() => {
    const { campaign } = window.GAME;
    campaign.join({ nation: campaign.mine().nation, office: 'Armaments Minister' });
    for (let i = 0; i < 60; i++) campaign.endSeason();
    return [campaign.yearOf(campaign.state.turn), window.GAME.armies.every((a) => a.units.every((n) => n >= 0)),
      Object.entries(window.CONTENT.production.points).every(([id, p]) => {
        // The player has not given out what protected trade has added, and edicts add to industry after the minister of the game has acted
        const left = window.CONTENT.statistics[id].industry - p.reduce((x, y) => x + y);
        return id === 'austria' || id === 'ottoman' ? left >= 0 : left === 0;
      })].join();
  });
  check('the minister of the game signs at Mürzsteg in its time', (await page.evaluate(() => window.GAME.campaign.mine().fulfilled.length)) === 4 && /Spring, 1903 — Austria-Hungary/.test(await page.evaluate(() => {
    const { events } = window.GAME.campaign.state;
    const signed = events.find((e) => e.text.includes('Mürzsteg'));
    return window.GAME.campaign.seasonOf(signed.turn) + ' — Austria-Hungary';
  })));
  // With every die a 3, each nation has what it wanted, save the Ottomans, who need more
  const world14 = () => page.evaluate(() => {
    const { nations, provinces, provinceAt, project, campaign } = window.GAME;
    const { alliances, ambitions, statistics } = window.CONTENT;
    const under = (id) => nations.find((n) => n.id === id).under;
    return JSON.stringify({
      unfulfilled: Object.keys(ambitions).filter((id) => campaign.getSave().realms[id].fulfilled.length < ambitions[id].length),
      alliances: alliances.map((a) => a.name + (a.renewed ? '*' : '')),
      under: [under('morocco'), under('egypt')],
      libya: provinces.filter((v) => v.nation.id === 'italy' && v.home.id === 'ottoman').length + provinceAt(project(21, 29)).nation.short,
      statistics
    });
  });
  const grown = await world14();
  const { unfulfilled, alliances, under, libya } = JSON.parse(grown);
  check('ambitions change alliances and the map ' + unfulfilled, unfulfilled.join() === 'germany,ottoman' && libya === '2Italy' && under.join() === 'france,britain'
    && ['Austro-Serbian Alliance', 'Entente Cordiale', 'German-Ottoman Alliance', 'Triple Alliance*'].every((a) => alliances.includes(a)));
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('and all of it is kept', (await world14()) === grown);
  check('fifteen years pass without trouble ' + later, later === '1915,true,true');

  // The War Office
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Friedrich von Beck-Rzikowsky');
  await page.evaluate(() => { window.GAME.campaign.mine().used.push('arsenals', 'frontier'); }); // the Armaments Minister does not save up for them
  await page.evaluate(() => { Math.random = () => 0; }); // the ambitions of the game fail, as they would change morale
  await page.click('#btnCabinet');
  const office = await cabinet();
  check('the Chief of Staff has a War Office', ['War Plans', 'Conscription', 'Mobilization'].every((t) => office.toLowerCase().includes(t.toLowerCase())) && /Peace[^]*✓ Now/i.test(office));
  check('and sees his armies with their strengths and leaders', office.includes('National Morale: 8') && /Army of Galicia\s+Feldzeugmeister Eugen von Albori\s+3\n/.test(office)
    && /Total Strength\s+11\b/.test(office) && !/Order of Battle|Force Pool\n/i.test(office));
  check('everything in it costs 1 to 3 military directives', office.includes('Available Military Directives: 2')
    && (await page.locator('#cabinet .order .price').allInnerTexts()).join() === '3,2,2,1,2,1,2,3' && await page.isDisabled('[aria-label="Plan R: Prepare"]'));
  const order = (name) => page.click('#cabinet [aria-label="' + name + '"]');
  const realm = () => page.evaluate(() => {
    const r = window.GAME.campaign.mine();
    const s = window.CONTENT.statistics.austria;
    return [r.military, s.morale, s.manpower, r.readiness, r.plan?.id, r.plan?.left].join();
  });
  const next = async (...names) => {
    await page.keyboard.press('Escape');
    await end();
    await page.click('#btnCabinet');
    for (const name of names) await order(name);
  };
  await order('Plan B: Prepare');
  check('one plan is prepared at a time', /Ready in Autumn, 1900/.test(await cabinet()) && await page.isDisabled('[aria-label="Plan I: Prepare"]'));
  await next('Call Up a Class: Give Order');
  check('a class costs manpower too', (await realm()) === '1,8,11,0,,' && /Call Up a Class: done in Autumn, 1900/.test(await cabinet()));
  await next('Extend Service: Give Order');
  check('then the plan is ready for five seasons', /Plan B is ready/.test(await news()) && (await realm()) === '1,7,11,0,B,5' && /Until Winter, 1901/.test(await cabinet()) && (await units()).pool === '0,0,0,4' && /5 Standard units joined the/.test(await news()));
  await next('Change to Alert');
  check('he mobilizes one step each season', (await realm()) === '1,7,11,1,B,4' && await page.isDisabled('[aria-label="Change to Mobilized"]')
    && (await page.evaluate(() => window.GAME.campaign.state.events[0].text)) === 'The nation of Austria-Hungary has put its army on alert!');
  check('on alert, units arrive at once', await page.evaluate(() => {
    const { campaign } = window.GAME;
    const [army] = campaign.getArmies();
    const { pool } = campaign.mine();
    pool[3]++;
    const had = army.units[3];
    campaign.assign(army, [0, 0, 0, 1]);
    return army.units[3] - had;
  }) === 1);
  await next('Change to Mobilized');
  check('an alert costs morale each year', (await page.innerText('#date')) === 'Spring, 1901' && (await realm()) === '0,8,11,2,B,3' && /Alert: −1 Morale/.test(await news()) && /The Head of State has toured/.test(await news()));
  await next();
  check('mobilization costs it each season, and consumer goods make up for it ' + await realm(), (await realm()) === '2,8,11,2,B,2' && /Mobilized: −1 Morale/.test(await news()) && /Consumer Goods: \+1 Morale/.test(await news()));
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  await page.evaluate(() => { Math.random = () => 0; });
  check('and it is all kept', (await realm()) === '2,8,11,2,B,2');
  await end();
  await end();
  check('a plan gets old', /Plan B is out of date/.test(await news()) && (await realm()) === '6,7,11,2,,');

  // What production brings, and trains
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Alfred von Kropatschek');
  await page.click('#btnCabinet');
  await slide('Armed Forces Training', 0);
  await slide('Consumer Goods', 0);
  await slide('Heavy Industry', 3);
  check('the sliders say what they do', /Heavy Industry:\s*3 of 7/.test(await cabinet()) && /Logistics & Supply:\s*1 train/.test(await cabinet()) && /Political Directives:\s*Foreign Minister/.test(await cabinet()));
  await page.click('#cabinet .commit');
  await page.keyboard.press('Escape');
  const ofAustria = (statistic) => page.evaluate((s) => window.CONTENT.statistics.austria[s], statistic);
  await rolls(1); // no bill of the game adds to heavy industry
  await end();
  await end();
  check('six points of heavy industry are not enough', (await ofAustria('industry')) === 4 && (await page.evaluate(() => window.GAME.campaign.mine().heavy)) === 6);
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  await rolls(1);
  await end();
  check('they add up: seven make one, and two are left', (await ofAustria('industry')) === 5 && (await page.evaluate(() => window.GAME.campaign.mine().heavy)) === 2 && /a new point to allocate/.test(await news()));
  await page.click('#btnCabinet');
  check('the new point can be given', (await cabinet()).includes('Total Allocated: 4 / 5') && await page.isDisabled('#cabinet .commit'));
  await slide('Armed Forces Training', 1);
  await page.click('#cabinet .commit');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('and is kept', (await ofAustria('industry')) === 5 && (await made()) === '1,1,0,3,0,0,0,0,0');
  const goods = await page.evaluate(() => {
    const { wars } = window.CONTENT;
    const gains = () => [0, 1, 2, 3, 4, 5, 6].map((n) => window.GAME.campaign.yieldOf([0, 0, 0, 0, n, 0, 0, 0]).morale).join('');
    const peace = gains();
    wars.push({ name: 'A war', year: 1900, members: ['austria', 'serbia'] });
    const war = gains();
    wars.pop();
    return peace + ' ' + war;
  });
  check('consumer goods: 1 morale each at peace, 1 for 2 and 2 for 3 at war ' + goods, goods === '0123456 0012234');
  check('nobody is trained without manpower', await page.evaluate(() => {
    const s = window.CONTENT.statistics.austria;
    const had = s.manpower;
    s.manpower = 2;
    const { units: count } = window.GAME.campaign.yieldOf([4, 0, 0, 0, 0, 0, 0, 0]);
    s.manpower = had;
    return count;
  }) === 2);
  const trains = await page.evaluate(() => {
    const { armies, march, project, rangeOf, freeTrains, setTrain, restArmies, moveArmies } = window.GAME;
    const [vienna, other] = armies.filter((a) => a.nation.id === 'austria');
    const lengthOf = (a) => Math.round(a.route.reduce(([from, sum], p) => [p, sum + Math.hypot(p.x - from.x, p.y - from.y)], [a, 0])[1] / 0.357);
    const found = [];
    const go = (a, place) => { march(a, project(...place)); found.push((a.byTrain ? 'train ' : 'foot ') + lengthOf(a)); };
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: 0, members: ['austria', 'russia'] });
    found.push(setTrain(vienna, true), setTrain(other, true)); // there is one train only
    go(vienna, [25.6, 45.7]); // Transylvania is ours all the way
    go(other, [37, 55]);
    found.push(freeTrains(vienna.nation));
    for (let i = 0; i < 100; i++) moveArmies(0.05);
    found.push(setTrain(vienna, false)); // too late
    for (let i = 0; i < 300; i++) moveArmies(0.05);
    go(vienna, [37, 55]); // abroad it is on foot, and it has gone far already
    const abroad = Number(found.pop().split(' ')[1]);
    found.push(abroad > 0 && abroad < 300);
    restArmies();
    window.CONTENT.wars.length = 0;
    found.push(rangeOf(vienna).join('/'), freeTrains(vienna.nation));
    return found.join();
  });
  check('a train goes three times as far, for one army ' + trains, /^true,false,train [78]\d\d,foot 300,0,true,true,300\/900,1$/.test(trains));

  // War
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.evaluate(() => { Math.random = () => 0; });
  await page.click('#start >> text=Edmund von Krieghammer');
  const vienna = await at(16.7, 48.6);
  await page.mouse.click(vienna[0], vienna[1] - 20);
  await page.mouse.click(...await at(18, 35), { button: 'right' });
  check('it cannot march into the sea', !(await armyNow()).marching && /no way there over land/.test(await text()));
  await page.mouse.click(...await at(19.2, 47.3), { button: 'right' });
  await page.waitForTimeout(200);
  const going = await armyNow();
  check('right-clicking sends it marching, facing south-east', going.marching && going.facing === 4);
  await page.evaluate(() => window.GAME.restArmies());
  await page.click('#btnCabinet');
  await page.selectOption('[aria-label="Petition"]', 'serbia');
  await page.click('#cabinet >> text=Petition the Head of State');
  check('a war without a reason is asked about here too', /−2 Stability/.test(await page.innerText('#worldEvent')));
  await page.click('#worldEvent >> text=Declare War');
  check('the Head of the Army can ask for a war', /Austria-Hungary is at war with Serbia/.test(await cabinet())
    && (await page.evaluate(() => window.CONTENT.wars.map((w) => w.members.join()).join())) === 'austria,serbia');
  const place = (army, ...to) => page.evaluate(([name, spot]) => Object.assign(window.GAME.armies.find((a) => a.name === name), window.GAME.project(...spot), { route: [] }), [army, to]);
  const play = (army, card, hand) => page.evaluate(([name, one, all]) => {
    const { campaign } = window.GAME;
    campaign.mine().generals[name].hand = all;
    campaign.playCard(name, one);
  }, [army, card, hand]);
  const nation = (id) => page.evaluate((n) => window.GAME.armies.filter((a) => a.nation.id === n).map((a) => a.units.join('')).join(), id);
  await page.keyboard.press('Escape');
  await place('Army of Vienna', 20.9, 43.9);
  await play('Army of Vienna', 3, [3]);
  await end();
  check('a battle: strength and cards, and both lose one', /Battle of Belgrade\. Austria-Hungary 2\.75 \(not mobilized\) \+ Flanking March 3 = 5\.75, Serbia 3 \+ Charge 1 = 4\. A stalemate for Austria-Hungary: Austria-Hungary lost 1 unit, Serbia lost 1 unit\. Morale: Austria-Hungary \+2, Serbia −1\. Morale for Battle Cards: Austria-Hungary −1, Serbia −1\./.test(await news()));
  check('the weakest die first, and Serbia calls up another', (await nation('austria')).startsWith('0130') && (await nation('serbia')) === '0022');
  await page.evaluate(() => { const a = window.GAME.armies.find((x) => x.name === 'Royal Hungarian Honvéd'); a.units = [0, 0, 2, 1]; });
  await place('Royal Hungarian Honvéd', 21.9, 43.1);
  await play('Army of Vienna', 2, [2]);
  await end();
  check('an army alone occupies the land', /Austria-Hungary has occupied Niš and the South\. Serbia: −1 Morale/.test(await news()));
  const atWar = () => page.evaluate(() => JSON.stringify([window.CONTENT.wars, window.GAME.provinces.filter((v) => v.occupier).map((v) => v.name + v.occupier.id)]));
  const warBefore = await atWar();
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('a war is kept', warBefore.includes('Niš') && (await atWar()) === warBefore);
  const peace = await page.evaluate(() => {
    const { campaign, provinces } = window.GAME;
    Object.assign(campaign.mine(), { prestige: 5, political: 1, petition: null });
    const early = campaign.warObstacle('serbia');
    window.CONTENT.wars[0].turn -= 4;
    window.CONTENT.statistics.serbia.morale = 4; // 2 for the province and 1 for this: enough to keep it
    const words = early + ' ' + campaign.decideWar('serbia');
    return words + ' ' + campaign.mine().prestige + ' ' + provinces.find((v) => v.name === 'Niš and the South').nation.id + ' ' + window.CONTENT.wars.length;
  });
  check('peace has to wait a year, and then gives what was demanded ' + peace, /^The next petition can be sent in \w+, 190\d Austria-Hungary has won the war against Serbia\. Serbia gives up Niš and the South\. All other land goes back\. 2 austria 0$/.test(peace));

  // The Head of the Navy
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.evaluate(() => { Math.random = () => 0; });
  await page.click('#start >> text=Hermann von Spaun');
  await page.click('#btnCabinet');
  const admiralty = await cabinet();
  check('the Head of the Navy sees ships, fleets and seas', ['Shipyards', 'Battle Fleet', 'Cruiser Squadron', 'Destroyer Squadron', 'Naval Superiority'].every((t) => new RegExp(t, 'i').test(admiralty))
    && /2 Battleships, 1 Cruiser\. Strength 5/.test(admiralty) && /Each season: \+2/.test(admiralty));
  check('nobody has heard of dreadnoughts before 1906', !/dreadnought/i.test(admiralty) && !/dreadnought/i.test(await page.innerHTML('#cabinet')));
  await page.click('[aria-label="Cruiser: Lay Down"]');
  await page.click('[aria-label="Battleship: Lay Down"]');
  check('two ships are built at a time', /Every slipway is in use/.test(await cabinet()) && await page.isDisabled('[aria-label="Cruiser: Lay Down"]'));
  await page.click('[aria-label="Cruiser Squadron: Western Mediterranean"]');
  check('a fleet sails one sea each season', /Cruiser Squadron - Western Mediterranean/i.test(await cabinet()) && await page.isDisabled('[aria-label="Cruiser Squadron: Atlantic"]'));
  await page.keyboard.press('Escape');
  await end();
  check('a cruiser takes more than a season', !/Launched/.test(await news()) && /"age":1/.test(await page.evaluate(() => JSON.stringify(window.GAME.campaign.mine().navy))));
  await end();
  check('and is launched after two', /Launched: the Sankt Georg, a cruiser for the Battle Fleet/.test(await news()));
  const navyNow = () => page.evaluate(() => JSON.stringify(window.GAME.campaign.mine().navy));
  const navyBefore = await navyNow();
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('the navy is kept', (await navyNow()) === navyBefore && navyBefore.includes('"west"'));
  const sea = await page.evaluate(() => {
    const { campaign, provinces } = window.GAME;
    const { navy } = campaign.mine();
    const look = (id) => campaign.getSeas().find((s) => s.id === id);
    const text = ({ fleets, ruler }) => fleets.map((f) => f.nation.id + f.strength).join('/') + (ruler && ' ' + ruler);
    const found = [text(look('adriatic'))];
    navy.fleets[0].ships = [1, 2, 1, 0, 0];
    found.push(text(look('adriatic')));
    const far = campaign.routesOf({ sea: 'east' }).map((s) => s.id).join('/');
    campaign.state.turn = 24;
    navy.building = [];
    navy.projects = ['design'];
    campaign.layDown(window.CONTENT.navy.ships[2], 'Battle Fleet');
    return [...found, far, navy.building.length, provinces.length > 0].join();
  });
  check('a dreadnought outdates battleships, and rules the sea: ' + sea, sea === 'austria7/italy6,austria12/italy4 austria,west/adriatic,1,true');
  await page.click('#btnCabinet');
  check('destroyers escort large ships, one for each', await page.evaluate(() => {
    const { fleets } = window.GAME.campaign.mine().navy;
    const kept = fleets.map((f) => f.ships);
    const strengthIn = (sea, ships) => {
      fleets.forEach((f, i) => { f.ships = i ? [0, 0, 0, 0] : ships; f.sea = sea; });
      return window.GAME.campaign.strengthIn(sea);
    };
    const found = [[0, 0, 0, 3], [0, 2, 0, 1], [0, 2, 0, 3], [1, 0, 0, 1]].map((ships) => strengthIn('baltic', ships)).join();
    fleets.forEach((f, i) => { f.ships = kept[i]; f.sea = 'adriatic'; });
    return found;
  }) === '0,5,6,1');
  check('once designed they are there', await page.locator('[aria-label="Dreadnought: Lay Down"]').count() === 1);
  await page.keyboard.press('Escape');
  // Trying for projects, and warfare under the sea
  const tries = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { projects, advances } = window.CONTENT.navy;
    const { navy } = campaign.mine();
    const sub = projects.find((p) => p.id === 'submarine');
    const was = campaign.state.turn;
    const found = [campaign.isUndersea(), campaign.openAdvances().length];
    Math.random = () => 0; // every die is a 1
    navy.points = 20;
    found.push(campaign.tryProject(sub, 4).isSuccess, navy.points, campaign.projectObstacle(sub));
    navy.hasTried = [];
    found.push(campaign.tryProject(sub, 5).isSuccess, navy.points, navy.fleets[0].ships[4], campaign.openProjects().includes(sub));
    const values = () => ['austria', 'britain', 'serbia'].map((id) => campaign.getUndersea(id).map(([, n]) => n).join('/')).join(' ');
    found.push(values());
    campaign.state.turn = 48; // 1912
    navy.points = 21;
    found.push(campaign.openAdvances().length);
    for (const a of advances) campaign.buyAdvance(a);
    found.push(values(), navy.points);
    campaign.state.turn = 28; // 1907
    navy.advances = [];
    found.push(campaign.openAdvances().map((a) => a.id).join('/'));
    campaign.state.turn = was;
    // Another power was first: it can still be completed, without a prototype
    const other = campaign.getSave().realms.britain.navy;
    other.projects.push('submarine');
    navy.projects = navy.projects.filter((id) => id !== 'submarine');
    Object.assign(navy, { hasTried: [], points: 10 });
    campaign.state.turn = 48;
    found.push(campaign.openAdvances().map((a) => a.id).join('/')); // only against submarines
    campaign.state.turn = was;
    found.push(campaign.openProjects().includes(sub));
    const second = campaign.tryProject(sub, 5);
    found.push(second.isSuccess, second.isFirst, navy.fleets[0].ships[4], values());
    other.projects.pop();
    return found.join();
  });
  check('the submarine: ' + tries, tries === 'false,0,false,11,One try each season,true,1,1,false,1/0 0/0 0/0,6,5/4 0/0 0/0,0,rams/periscopes,rams/nets/hydrophones,true,true,false,1,1/0 1/0 0/0');
  check('times to build', (await page.evaluate(() => window.CONTENT.navy.ships.map((s) => s.seasons || 0).join())) === '2,4,5,1,0');
  // Orders and projects. The campaign is in the spring of 1906
  const orders = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { navy } = campaign.mine();
    const [battle, cruisers] = navy.fleets;
    Math.random = () => 0; // no ambition succeeds meanwhile
    const found = [];
    const note = () => found.push(campaign.fleetStrength(battle));
    Object.assign(battle, { ships: [1, 4, 0, 0], order: 'patrol' });
    note();
    campaign.commandFleet('Battle Fleet', 'train');
    note();
    const news = [...campaign.endSeason(), ...campaign.endSeason()];
    campaign.commandFleet('Battle Fleet', 'patrol');
    note();
    navy.points = 20;
    campaign.beginProject(window.CONTENT.navy.projects.find((p) => p.id === 'gunnery'));
    found.push(campaign.projectObstacle(window.CONTENT.navy.projects.find((p) => p.id === 'slipway')));
    campaign.endSeason();
    campaign.endSeason();
    note();
    Object.assign(battle, { ships: [1, 9, 9, 0] });
    campaign.commandFleet('Battle Fleet', 'trade');
    campaign.commandFleet('Cruiser Squadron', 'trade');
    found.push(battle.order, cruisers.order);
    Object.assign(cruisers, { sea: 'black', ships: [1, 0, 0, 0] });
    found.push(campaign.portsOf(cruisers).join('/'));
    for (let i = 0; i < 4; i++) news.push(...campaign.endSeason());
    found.push(news.some((t) => t.includes('Protected trade')));
    campaign.commandFleet('Cruiser Squadron', 'flag', campaign.portsOf(cruisers)[0]);
    news.push(...campaign.endSeason());
    found.push(news.some((t) => /The Cruiser Squadron has visited Russia/.test(t)), news.some((t) => t.includes('better trained')));
    cruisers.sea = 'adriatic';
    Object.assign(battle, { ships: [1, 2, 1, 0], skill: 0 });
    navy.projects = ['design'];
    return found.join();
  });
  check('fleets train, protect trade and show the flag, and projects help: ' + orders, orders === '9,4.5,10,One project at a time,12,trade,patrol,russia/ottoman,true,true,true');
  const guns = await page.evaluate(() => {
    const { campaign, armies, project } = window.GAME;
    window.CONTENT.wars.push({ name: 'A war', year: 1906, turn: 0, members: ['austria', 'italy'] });
    Object.assign(armies.find((a) => a.name === 'Army of Vienna'), project(11.2, 45.3));
    return campaign.endSeason().find((t) => t.startsWith('Battle')) || '';
  });
  check('ruling the sea helps in battles on its coast', /Austria-Hungary [\d.]+( \+ War Plan 1)? \+ Coastal Guns 1/.test(guns) && !/Italy[^.]*Coastal Guns/.test(guns));

  // The Head of Government
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Ernest von Koerber');
  await page.click('#btnCabinet');
  const bills = () => page.evaluate(() => window.GAME.campaign.getOpenBills().map((b) => b.id).join());
  const atHome = () => page.evaluate(() => window.GAME.campaign.mine().moods.join('') + ' ' + window.CONTENT.statistics.austria.stability);
  const parliament = await cabinet();
  check('the Head of Government sees the peoples', /Stability: 4 of 8, Shaky/.test(parliament) && /Czechs\s+2 Angry/.test(parliament) && /Germans\s+4 Content/.test(parliament));
  check('and the bills of 1900, with one because the Czechs are angry', (await bills()) === 'railways,language,army,university' && /Czechs 2 or less/i.test(parliament));
  await rolls(2);
  await page.click('[aria-label="Railways and Canals: Vote"]');
  check('2 + 1 is voted down', /Voted down\. Railways and Canals: rolled 2 \+ 1 = 3, and needed 4/.test(await cabinet()) && (await atHome()) === '43243 4');
  check('one bill each season', await page.locator('#cabinet .give:enabled').count() === 0);
  await rolls(3); // moods do not drift then. But Serbia joins, and the Triple Alliance is renewed
  await next('Railways and Canals: Vote');
  check('3 + 1 passes, and pleases Czechs and Poles', /Passed! Railways and Canals/.test(await cabinet()) && (await atHome()) === '43354 4');
  await rolls(3);
  check('then the bill for the angry is gone, and one for the happy is there', (await bills()) === 'language,army,legions');
  await next('Army Bill: Decree');
  check('a decree costs stability, and a bill can anger', (await atHome()) === '62354 3' && /by emergency decree/.test(await cabinet()) && (await ofAustria('manpower')) === 14
    && (await bills()) === 'language,loan,command,legions');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('peoples and laws are kept', (await atHome()) === '62354 3' && (await bills()) === 'language,loan,command,legions' && (await page.evaluate(() => window.GAME.campaign.mine().laws.length)) === 2);
  const unrest = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { statistics, parliament: rules } = window.CONTENT;
    const realm = campaign.mine();
    Math.random = () => 0.4; // a 3: no drift
    realm.moods = [3, 1, 3, 3, 3];
    realm.used.push('frontier'); // fortifications would add to stability
    realm.laws.push({ id: 'command', turn: campaign.state.turn });
    statistics.austria.stability = 6;
    const has = (id) => campaign.getOpenBills().some((b) => b.id === id);
    const found = [has('command')];
    campaign.endSeason();
    found.push(statistics.austria.stability);
    realm.moods = [3, 4, 3, 3, 3];
    found.push(has('suffrage'), has('compromise'));
    while (campaign.yearOf(campaign.state.turn) < 1907) campaign.endSeason();
    found.push(has('suffrage'), has('compromise'), has('diet'), statistics.austria.stability);
    for (let i = 0; i < 4; i++) campaign.endSeason();
    found.push(statistics.austria.stability, realm.moods[1], has('compromise'));
    const { bills: all, peoples } = rules.nations.austria;
    found.push(all.length, peoples.every((p) => all.some((b) => b.when?.people === p.id && b.when.atMost) && all.some((b) => b.when?.people === p.id && b.when.atLeast)));
    return found.join();
  });
  check('riots, years and deadlines ' + unrest, unrest === 'true,5,false,false,true,true,false,6,4,2,false,20,true');

  // The Head of State
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.evaluate(() => { Math.random = () => 0; });
  await page.click('#start >> text=Franz Joseph I');
  await page.click('#btnCabinet');
  const crown = await cabinet();
  const atCourt = () => page.evaluate(() => {
    const r = window.GAME.campaign.mine();
    const s = window.CONTENT.statistics.austria;
    return [r.prestige, s.morale, s.stability, r.matter].join();
  });
  check('the Head of State sees his ministers', /Prestige: 5 of 10/.test(crown) && /Alfred von Kropatschek\s+3\s+Armaments Minister/.test(crown) && await page.locator('#cabinet .minister').count() === 5);
  check('a matter is on his desk', /On the Emperor’s Desk\s+Budapest demands Hungarian/i.test(crown) && await page.locator('#cabinet .answers .give').count() === 2);
  check('he can begin a war', await page.isEnabled('[aria-label="Declare War or Ask for Peace: Declare War"]') && /War on Serbia/.test(await cabinet()));
  await page.click('#cabinet .answers >> text=Allow it');
  check('his answer has its price', (await atCourt()) === '5,7,4,' && /are dealt with/.test(await cabinet()) && (await atHome()).startsWith('44'));
  const pick = (label, value) => page.selectOption('#cabinet [aria-label="' + label + '"]', value);
  await pick('Minister to advise', 'Armaments Minister');
  await pick('Priority', 'Heavy Industry');
  await rolls(4);
  await order('Council: Hold Council');
  check('a minister may ignore him, and the council still costs morale', /Alfred von Kropatschek ignores you\. Rolled 4, and needed 3 or less/.test(await cabinet()) && (await atCourt()) === '5,6,4,');
  check('one decree each season', await page.locator('#cabinet .decrees .give:enabled').count() === 0);
  await rolls(3);
  await next('Council: Hold Council');
  check('or listen, for a year', /Alfred von Kropatschek will see to it/.test(await cabinet()) && /► Heavy Industry, until Autumn, 1901/.test(await cabinet()));
  const wasAtCourt = (await atCourt()).split(',');
  const heavy = async () => Number((await made()).split(',')[3]);
  const wasHeavy = await heavy();
  await next();
  check('then he does as he was asked, a point each season', await heavy() === wasHeavy + 1);
  check('a matter that is left costs prestige', /You left a matter on your desk: −1 Prestige/.test(await news()) && Number((await atCourt()).split(',')[0]) < Number(wasAtCourt[0]) + 1);
  await pick('Minister to replace', 'Chief of Staff of the Army');
  await pick('Successor', 'conrad');
  check('a successor has a strength and a weakness', /Loyalty 2\. Each spring: −1 Stability, \+3 Military Directives\./.test(await cabinet()));
  const beforeReplacing = Number((await atCourt()).split(',')[0]);
  await order('Replace a Minister: Appoint');
  check('Conrad takes over from Beck', /Franz Conrad von Hötzendorf\s+2\s+Chief of Staff/.test(await cabinet()) && Number((await atCourt()).split(',')[0]) === beforeReplacing - 2);
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  await rolls(3);
  const conrad = () => page.evaluate(() => window.GAME.characters.austria.map((p) => p.name + ': ' + p.offices[0].title).join());
  check('and he still has it when the campaign is loaded', (await conrad()).includes('Franz Conrad von Hötzendorf: Chief of the General Staff') && !(await conrad()).includes('Beck-Rzikowsky'));
  const reign = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { statistics, crown: rules, commanders } = window.CONTENT;
    const realm = campaign.mine();
    const found = [];
    const fresh = () => { Object.assign(realm, { hasDecreed: false, prestige: 5 }); };
    while (campaign.seasonOf(campaign.state.turn) !== 'Winter, 1900') campaign.endSeason();
    statistics.austria.stability = 5;
    realm.military = 0;
    campaign.endSeason();
    found.push(realm.military >= 2); // Conrad brings 3 in spring, and may call up a class for 1
    fresh();
    const [army] = Object.keys(commanders.austria);
    realm.generals[army].favor = 6;
    campaign.honor(army);
    found.push(realm.generals[army].favor, realm.prestige);
    fresh();
    statistics.austria.morale = 10;
    statistics.austria.stability = 5;
    campaign.goOnTour();
    found.push(statistics.austria.morale, statistics.austria.stability, realm.prestige);
    fresh();
    realm.fulfilled = [];
    const ambition = window.CONTENT.ambitions.austria[0];
    const before = campaign.bonusOf(ambition);
    campaign.visitPower('spain');
    found.push(realm.visit === '');
    campaign.visitPower('russia');
    found.push(campaign.bonusOf(ambition) - before, realm.prestige);
    realm.political = 3;
    campaign.attempt(ambition);
    found.push(realm.visit === '', realm.prestige);
    const ids = new Set();
    for (let i = 0; i < 70; i++) {
      Math.random = () => (i * 0.37) % 1;
      if (campaign.getMatter()) { ids.add(realm.matter); campaign.answer(i % 2); }
      campaign.endSeason();
    }
    found.push(ids.size === rules.nations.austria.matters.length, realm.matters.filter((m) => m.id === 'jubilee').length);
    return found.join();
  });
  check('honors, tours, visits and matters ' + reign, reign === 'true,7,4,11,6,3,true,1,4,true,5,true,1');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));

  check('no errors on the page', errors.length === 0);
  if (errors.length) console.log(errors.join('\n'));
  // The Ottoman Empire
  const ottoman = async (name) => {
    await page.reload();
    await page.evaluate(() => { Math.random = () => 0.4; }); // every die is a 3
    await page.click('#start >> text=Start Campaign');
    await page.click('#start >> text=Ottoman Empire');
    await page.click('#start >> text=' + name);
    await page.click('#btnCabinet');
    return cabinet();
  };
  const sultan = await ottoman('Abdul Hamid II');
  check('the Sultan has his own desk', /On the Sultan’s Desk/i.test(sultan) && /The Friday Procession/i.test(sultan) && /Debt: 6 of 12/.test(sultan) && await page.locator('#cabinet .minister').count() === 5);
  const crete = await ottoman('Ahmed Tevfik Pasha');
  check('penalties make them harder', await page.locator('#cabinet li.penalty').count() === 15 && await page.locator('#cabinet li.penalty.on').count() === 8
    && /Bring Crete Back[\s\S]*?Roll 1D6\. Success on 6\. Chance now: 17%/i.test(crete) && /Restore Rule over Egypt[\s\S]*?Roll 1D6 − 1\. Success on 5 or more\. Chance now: 17%/i.test(crete));
  check('the Ottoman Foreign Minister has seven ambitions', await page.locator('#cabinet .ambition').count() === 7 && /Success on 5 or more/.test(crete) && /Crete goes to Ottoman Empire/.test(crete));
  check('Crete can be taken back, and is kept', (await page.evaluate(() => {
    const { campaign, provinces, armies } = window.GAME;
    campaign.mine().political = 5;
    Math.random = () => 0.9; // a 6
    campaign.attempt(campaign.getOpenAmbitions().find((a) => a.id === 'crete'));
    return provinces.find((v) => v.name === 'Crete').nation.id + armies.find((a) => a.nation.id === 'crete').strength;
  })) === 'ottoman0');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('also when loaded', (await page.evaluate(() => window.GAME.provinces.find((v) => v.name === 'Crete').nation.id)) === 'ottoman');

  const ownDesks = { 'Mehmed Rıza Pasha': /Order of Battle[\s\S]*Led by Marshal Mehmed Rauf Pasha/i, 'Edhem Pasha': /War Office[\s\S]*Plan for the Caucasus/i,
    'Mustafa Zeki Pasha': /Total Allocated: 2 \/ 2[\s\S]*Army Expansion/i, 'Hasan Hüsnü Pasha': /The Admiralty[\s\S]*Fleet of the Golden Horn[\s\S]*Aegean Squadron/i };
  for (const [name, shows] of Object.entries(ownDesks)) {
    check(name + ' has a desk', shows.test(await ottoman(name)) && await page.waitForFunction(() => [...document.querySelectorAll('#cabinet img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 5000 }).then(() => true, () => false));
    await page.keyboard.press('Escape');
    for (let i = 0; i < 4; i++) await end();
  }

  const porte = await ottoman('Halil Rifat Pasha');
  check('the Grand Vizier sees treasury and edicts', /The Sublime Porte/i.test(porte) && /Suspicion\s+2 of 5/.test(porte) && /He signs on a roll of 3 or more\. Chance: 67%/.test(porte) && await page.locator('#cabinet .bill').count() === 9);
  const books = () => page.evaluate(() => { const { gold, debt, suspicion } = window.GAME.campaign.mine().porte; return [gold, debt, suspicion, window.GAME.campaign.mine().moods.join('')].join(); });
  await page.click('[aria-label="Borrow from London"]');
  check('a loan brings gold, debt and suspicion, once a season', (await books()) === '8,8,3,44224' && await page.isDisabled('[aria-label="Repay the Banks"]'));
  await page.click('[aria-label="New Schools: Ask for the Seal"]');
  check('the Sultan refuses on a 3, and the gold is kept', /Refused\. New Schools: rolled 3, and needed 4 or more/.test(await cabinet()) && (await books()) === '8,8,3,44224' && await page.locator('#cabinet .bill .give:enabled').count() === 0);
  await next('Gifts for the Palace: Ask for the Seal');
  check('what pleases him he signs ' + await books(), /Signed! Gifts/.test(await cabinet()) && (await books()) === '8,8,1,44224');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('the treasury is kept', (await books()) === '8,8,1,44224');
  const reformed = await page.evaluate(() => {
    Math.random = () => 0.4;
    const { campaign } = window.GAME;
    const { statistics } = window.CONTENT;
    const realm = campaign.mine();
    const has = (id) => campaign.getOpenBills().some((b) => b.id === id);
    const found = [has('constitution')];
    realm.fulfilled.push({ id: 'railway', turn: 0, isPartner: true }); // a success abroad would calm the Young Turks
    campaign.state.turn = 3;
    realm.moods = [4, 4, 4, 4, 4];
    Object.assign(realm.porte, { gold: 0, debt: 9 });
    campaign.endSeason();
    found.push(realm.porte.gold, realm.porte.debt, realm.moods.join('')); // 1 of taxes, 3 of interest
    Object.assign(realm.porte, { debt: 12 });
    statistics.ottoman.stability = 6;
    campaign.endSeason();
    found.push(realm.porte.debt, statistics.ottoman.stability);
    campaign.state.turn = 24; // 1906
    found.push(has('constitution'), has('elections'), has('gifts'));
    realm.porte.suspicion = 4;
    const edict = campaign.getOpenBills().find((b) => b.id === 'constitution');
    found.push(campaign.edictObstacle(edict));
    campaign.state.turn = 35; // the end of 1908
    statistics.ottoman.stability = 2;
    realm.moods = [2, 4, 4, 4, 4];
    realm.porte.revolution = 5;
    found.push(campaign.getSigns().length); // stability, the Turks and suspicion
    campaign.endSeason();
    found.push(realm.porte.revolution);
    const arrest = campaign.getOpenBills().find((b) => b.id === 'arrest');
    realm.porte.gold = 5;
    campaign.issue(arrest);
    found.push(realm.porte.revolution, campaign.state.events.some((e) => e.text.includes('revolution')));
    realm.porte.revolution = 10;
    campaign.endSeason();
    found.push(realm.laws.some((l) => l.id === 'constitution'), realm.porte.suspicion, has('elections'), has('gifts'), campaign.state.events.some((e) => e.text.includes('revolution')));
    return found.join();
  });
  check('interest, bankruptcy and revolution ' + reformed, reformed === 'false,0,11,44344,6,4,true,false,true,Not enough Gold,3,8,5,false,true,0,true,false,true');

  // The Young Turks, as the Sultan sees them
  await ottoman('Abdul Hamid II');
  const isHidden = await page.locator('#revolution').isHidden();
  const marched = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const realm = campaign.mine();
    campaign.state.turn = 18; // 1904
    window.CONTENT.statistics.ottoman.stability = 5;
    realm.moods = [3, 3, 3, 3, 3];
    Object.assign(realm.porte, { revolution: 8, suspicion: 0, debt: 0, gold: 1 });
    campaign.endSeason();
    return campaign.getMatter()?.id;
  });
  await page.keyboard.press('Escape');
  await page.click('#btnCabinet');
  check('the revolution is in the top bar from 1904', isHidden && /Revolution: \d+ of 10/.test(await page.locator('#revolution').textContent()));
  await page.click('#cabinet [aria-label="Restore the constitution"]');
  check('the Sultan can restore the constitution', marched === 'march' && await page.evaluate(() => window.GAME.campaign.isFree()) && await page.locator('#revolution').isHidden());

  // Peace. Austria-Hungary holds two provinces of Italy, and has the upper hand by 4
  const warWithItaly = () => page.evaluate(() => {
    const { campaign, provinces } = window.GAME;
    const { nation } = window.GAME.armies.find((a) => a.nation.id === 'austria');
    campaign.state.turn = 5;
    window.CONTENT.wars.push({ name: 'A war', year: 1900, turn: 0, members: ['austria', 'italy'] });
    Object.assign(campaign.mine(), { political: 5, prestige: 5, petition: null });
    for (const v of provinces) if (['Lombardy and Venetia', 'Piedmont and Liguria'].includes(v.name)) v.occupier = nation;
  });
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Agenor');
  await warWithItaly();
  await page.click('#btnCabinet');
  const demand = (name) => page.click('[aria-label="We demand: ' + name + '"]');
  check('the Foreign Minister sees who has the upper hand', /Upper Hand: Austria-Hungary \+4\s+Austria-Hungary: 2 provinces held \+4\.\s+Italy: nothing\./.test(await cabinet())
    && /we should demand more/.test(await cabinet()) && await page.isDisabled('[aria-label="Peace with Italy: Send"]'));
  await demand('Lombardy and Venetia');
  await demand('Piedmont and Liguria');
  check('too much is refused', /Italy would refuse: it is 2 too much/.test(await cabinet()));
  await page.click('[aria-label="Peace with Italy: Send"]');
  check('and then there is a wait', /Italy has refused the peace/.test(await cabinet()) && /The next petition can be sent in Summer, 1902/.test(await cabinet()) && await page.evaluate(() => window.GAME.campaign.mine().political) === 4);
  const signed = await page.evaluate(() => {
    const { campaign, provinces } = window.GAME;
    const { statistics, wars, alliances } = window.CONTENT;
    campaign.state.turn = 9;
    const ships = () => campaign.getNavies().filter((n) => ['austria', 'italy'].includes(n.nation.id)).map((n) => n.ships[1]).join('/');
    const before = ships() + ' ' + statistics.italy.industry;
    const isFree = alliances[0].members.includes('italy');
    const { isSigned } = campaign.proposePeace('italy', { asks: ['battleship', 'alliance:Triple Alliance'], gives: [] });
    const first = [isSigned, before, ships(), isFree, alliances[0].members.join('/'), provinces.some((v) => v.occupier), wars.length, campaign.mine().prestige];
    // And one who is losing can buy peace
    wars.push({ name: 'A war', year: 1900, turn: 0, members: ['austria', 'italy'] });
    const v = provinces.find((p) => p.name === 'Styria and the Littoral');
    v.occupier = provinces.find((p) => p.nation.id === 'italy').nation;
    Object.assign(campaign.mine(), { prestige: 5, political: 1 });
    const industry = () => statistics.austria.industry + '/' + statistics.italy.industry;
    const was = industry();
    const paid = campaign.proposePeace('italy', { asks: [], gives: ['reparations'] });
    const points = window.CONTENT.production.points.austria.reduce((a, b) => a + b, 0);
    return [...first, paid.isSigned, was, industry(), points <= statistics.austria.industry, v.nation.id, campaign.mine().prestige].join();
  });
  check('ships, alliances and industry change hands ' + signed, /^true,(\d+)\/(\d+) \d+,\d+\/\d+,true,(germany\/austria),false,0,2,true,(\d+)\/(\d+),\d+\/\d+,true,austria,1$/.test(signed));
  await page.keyboard.press('Escape');
  await end();
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('an alliance stays broken', await page.evaluate(() => window.CONTENT.alliances[0].members.join()) === 'germany,austria');

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Franz Joseph I');
  await warWithItaly();
  await page.evaluate(() => window.GAME.campaign.decideWar('italy'));
  await page.click('#btnCabinet');
  check('the Head of State approves what the Foreign Minister puts together', /From the Foreign Minister\s+Peace with Italy/i.test(await cabinet()) && /Italy would sign/.test(await cabinet()));
  await page.click('[aria-label="Peace with Italy: Reject"]');
  check('or rejects it, and nothing is sent', await page.evaluate(() => window.CONTENT.wars.length === 1 && !window.CONTENT.wars[0].petitions));
  await page.keyboard.press('Escape');
  const ends = await page.evaluate(() => {
    const { campaign, armies } = window.GAME;
    const { statistics, wars } = window.CONTENT;
    for (const a of armies) if (['austria', 'italy'].includes(a.nation.id)) a.units = [0, 0, 0, 0];
    const found = [campaign.endSeason().filter((t) => /weary/.test(t)).join()];
    statistics.italy.morale = 0;
    for (const f of campaign.mine().navy.fleets) f.ships.fill(0); // a victory at sea would cheer Italy up
    campaign.mine().offer = null;
    const news = campaign.endSeason();
    found.push(news.some((t) => /Italy is beaten, and has to sign/.test(t)), wars.length, Boolean(campaign.getPetition()));
    const { isSigned, text } = campaign.decidePetition(true);
    found.push(isSigned, /Austria-Hungary has won the war against Italy\. Italy gives up .*Lombardy and Venetia/.test(text), wars.length);
    // An offer of the enemy waits for an answer, and is kept
    wars.push({ name: 'A war', year: 1900, turn: campaign.state.turn, members: ['austria', 'russia'] });
    campaign.mine().offer = { from: 'russia', terms: { asks: ['humiliate'], gives: [] } };
    statistics.austria.stability = 4;
    return found.join(' | ');
  });
  check('long wars tire, and who is beaten must sign ' + ends, ends === 'Austria-Hungary is weary of a war in its second year: −1 Morale. | true | 1 | true | true | true | 0');
  await page.click('#btnCabinet');
  await page.click('[aria-label="Russia proposes peace: Sign"]');
  check('the Head of State signs for the enemy', await page.evaluate(() => window.CONTENT.wars.length + '' + window.CONTENT.statistics.austria.stability) === '03');

  // World events
  const setTurn = (turn) => page.evaluate((t) => { window.GAME.campaign.state.turn = t; }, turn);
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Franz Joseph I');
  await setTurn(11);
  await end();
  check('nothing happens in Belgrade before the summer of 1903', !(await page.isVisible('#worldEvent')));
  const stable = await page.evaluate(() => {
    window.GAME.campaign.mine().political = -9; // no ambition changes Serbia in the same season
    return window.CONTENT.statistics.serbia.stability;
  });
  await end();
  const coup = (await page.innerText('#worldEvent')).replace(/\s+/g, ' ');
  check('a world event is shown, with its nation and flag: ' + coup, /^Summer, 1903 THE MAY COUP SERBIA .*Serbia: −1 Stability, now a Parliamentary Monarchy\. .*Acknowledge$/i.test(coup) && await page.isVisible('#worldEvent .flag svg')
    && await page.evaluate(() => window.CONTENT.statistics.serbia.stability) === Math.max(1, stable - 1) && /The nation of Serbia has a new king/.test(await events()));
  check('and the Foreign Minister has answered', /The Foreign Minister has answered: (Recognize King Peter|Say Nothing)/.test(coup));
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('it waits until it is acknowledged', await page.isVisible('#worldEvent'));
  await page.click('#worldEvent >> text=Acknowledge');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('and then it is over', !(await page.isVisible('#worldEvent')) && await page.evaluate(() => window.CONTENT.statistics.serbia.government) === 'Parliamentary Monarchy');

  // Answers to it
  const serbia = () => page.evaluate(() => {
    const { campaign } = window.GAME;
    return campaign.bonusOf(window.CONTENT.ambitions.austria.find((a) => a.id === 'serbia')) - (window.CONTENT.statistics.serbia.stability < 4) - (window.CONTENT.statistics.russia.stability < 5);
  });
  const toCoup = async (nation, person) => {
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.click('#start >> text=Start Campaign');
    await page.click('#start >> text=' + nation);
    await page.click('#start >> text=' + person);
    await setTurn(12);
    await page.evaluate(() => { window.CONTENT.production.points.austria = [0, 0, 0, 0, 5, 0, 0, 0, 0]; });
  };
  await toCoup('Austria-Hungary', 'Agenor');
  await page.evaluate(() => { window.GAME.campaign.mine().political = 1; });
  await end();
  check('the Foreign Minister can answer', !/Acknowledge/.test(await page.innerText('#worldEvent')) && await page.locator('#worldEvent .give').count() === 4);
  await page.click('#worldEvent >> text=Decide Later');
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  await page.click('#btnCabinet');
  check('or decide later: it waits in the Cabinet', !(await page.isVisible('#worldEvent')) && /World Event\s+The May Coup/i.test(await cabinet()));
  await page.click('[aria-label="The May Coup: Answer"]');
  const bonusBefore = await serbia();
  const purse = await page.evaluate(() => window.GAME.campaign.mine().political);
  await page.click('#worldEvent >> text=Recognize King Peter');
  check('recognizing the king costs a directive, and helps with Serbia', !(await page.isVisible('#worldEvent')) && bonusBefore === 0 && await serbia() === 1
    && await page.evaluate(() => window.GAME.campaign.mine().political) === purse - 1 && /Austria-Hungary has recognized King Peter/.test(await events()));
  await page.reload();
  await page.click('#start >> text=Load Campaign');
  check('the answer is kept', await serbia() === 1 && !(await page.isVisible('#worldEvent')));
  await toCoup('Austria-Hungary', 'Agenor');
  const silent = await page.evaluate(() => { window.GAME.campaign.endSeason(); return window.GAME.campaign.endSeason()[0]; });
  check('no answer is an answer too', await serbia() === -1 && silent === 'The May Coup: you gave no answer, and so it is: Say Nothing.');

  await toCoup('Ottoman', 'Abdul Hamid');
  await page.evaluate(() => { window.GAME.campaign.mine().prestige = 5; });
  await end();
  check('the top bar shows prestige', /National Prestige: \d/.test((await page.locator('#tools').textContent()).replace(/\s+/g, ' ')));
  await page.click('#worldEvent >> text=Purge the Officer Corps');
  const purged = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { porte, prestige } = campaign.mine();
    const found = [prestige, porte.early, document.getElementById('prestige').textContent];
    campaign.mine().laws = [];
    return found.join();
  });
  check('the Sultan purges his officers ' + purged, purged === '2,-2,2');

  // The Armaments Minister of Germany
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Germany');
  check('Germany has three offices', named(await choices(':enabled')) === 'head of government,foreign minister,armaments minister');
  await page.click('#start >> text=Friedrich Alfred Krupp');
  await page.click('#btnCabinet');
  const krupp = await cabinet();
  check('who works in Essen, with 6 points', /Krupp Works, Essen/.test(krupp) && /Total Allocated: 6 \/ 6/.test(krupp)
    && await page.waitForFunction(() => [...document.querySelectorAll('#cabinet img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 5000 }).then(() => true, () => false));
  for (const kind of ['Consumer Goods', 'Armed Forces Training', 'Logistics & Supply', 'Heavy Industry', 'Shipbuilding', 'Political Directives', 'Military Directives']) await slide(kind, 0);
  await slide('Production Directives', 6);
  await page.click('#cabinet .commit');
  await give('State Arsenal Expansion: Give Directive');
  await give('Army Modernization: Upgrade 3 Standard to Veteran');
  check('the arsenals cost 3', /Available Directives: 0/.test(await cabinet()) && /State Arsenal Expansion: done in Summer, 1900/.test(await cabinet()));
  await page.keyboard.press('Escape');
  await end();
  check('and a season later there is more industry, and 2 units', /State Arsenal Expansion: \+1 Industrial Production\. 2 Standard units joined the Force Pool\. There is a new point to allocate\./.test(await news())
    && await page.evaluate(() => [window.CONTENT.statistics.germany.industry, ...window.GAME.campaign.mine().pool].join()) === '7,0,0,2,0');
  await page.click('#btnCabinet');
  check('the new point can be allocated', /Total Allocated: 6 \/ 7/.test(await cabinet()));
  await page.keyboard.press('Escape');
  check('other nations build arsenals too', await page.evaluate(() => {
    for (let i = 0; i < 24; i++) {
      for (const s of Object.values(window.CONTENT.statistics)) s.morale = 15; // it costs some, and luck decides who has it
      window.GAME.campaign.endSeason();
    }
    const { realms } = window.GAME.campaign.getSave();
    return Object.values(realms).filter((r) => r.used.includes('arsenals')).length;
  }) === 8);

  // Fortifications: a card is drawn, and the lowest discarded
  const dugIn = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const realm = campaign.mine();
    const { germany } = window.CONTENT.statistics;
    realm.used = [];
    realm.projects = [];
    realm.directives = 4;
    germany.stability = 5;
    const generals = Object.values(realm.generals);
    for (const g of generals) Object.assign(g, { command: 2, hand: [1, 3] });
    campaign.give(campaign.directiveOf('frontier'));
    const found = [realm.directives, realm.projects[0].left];
    campaign.endSeason();
    campaign.endSeason();
    found.push(generals.every((g) => g.hand.join() === '1,3'), germany.stability);
    Math.random = () => 0.99; // a 5
    const told = campaign.endSeason().find((t) => t.startsWith('Frontier')) || '';
    found.push(generals.every((g) => g.hand.join() === '3,5'), germany.stability - 5);
    return found.join() + ' ' + told;
  });
  check('fortifications ' + dugIn, dugIn.startsWith('0,3,true,') && dugIn.includes(',true,') && /\+1 Stability\. Every commander drew a Battle Card, and discarded their lowest\.$/.test(dugIn));

  // The Chancellor of Germany
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Germany');
  await page.click('#start >> text=Prince Hohenlohe');
  await page.evaluate(() => { window.CONTENT.statistics.germany.morale = 16; });
  await page.click('#btnCabinet');
  const reichstag = await cabinet();
  check('the Chancellor faces the parties', /The Reichstag/i.test(reichstag) && /Mood of the Parties/i.test(reichstag) && /Social Democrats\s+2 Angry/.test(reichstag)
    && await page.waitForFunction(() => [...document.querySelectorAll('#cabinet img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 5000 }).then(() => true, () => false));
  check('with the bills of 1900, one as morale is high', (await bills()) === 'navy,army,insurance,veterans,miners,lessons' && /Morale 15 or more/i.test(reichstag));
  const years = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { statistics, wars, parliament: rules } = window.CONTENT;
    const { turn } = campaign.state;
    const { germany } = statistics;
    const kept = { ...germany };
    const realm = campaign.mine();
    const was = [...realm.moods];
    const ids = () => campaign.getOpenBills().map((b) => b.id);
    const missing = [];
    for (let year = 1900; year <= 1920; year++) {
      campaign.state.turn = (year - 1900) * 4;
      if (!rules.nations.germany.bills.some((b) => (b.from || 1900) === year || b.due?.includes(year)) || !ids().length) missing.push(year);
    }
    campaign.state.turn = 0;
    realm.moods = [3, 3, 3, 3, 3];
    const at = (changes) => {
      Object.assign(germany, { stability: 5, morale: 12, manpower: 9, resources: 13, industry: 6 }, changes);
      return ids().filter((id) => !['navy', 'army', 'insurance'].includes(id)).join('+');
    };
    const found = [at({}), at({ stability: 3 }), at({ morale: 9 }), at({ morale: 17, stability: 6 }), at({ industry: 9 }), at({ resources: 12 })];
    wars.push({ members: ['germany', 'france'] });
    found.push(at({}), at({ morale: 10, manpower: 3, stability: 3 }));
    campaign.state.turn = 68;
    found.push(ids().includes('peace'), ids().includes('homes'));
    wars.pop();
    found.push(ids().includes('peace'), ids().includes('homes'));
    campaign.state.turn = turn;
    Object.assign(germany, kept);
    realm.moods = was;
    return missing.join() + ' | ' + found.join(',');
  });
  check('there are new bills every year until 1920, and some need war, peace, or good or bad times: ' + years,
    years === ' | ,subversion,works,veterans+exhibition,surplus,mines,warCredits+partyTruce,warCredits+partyTruce+bread+landsturm+siege,true,false,false,true');
  await rolls(2);
  const ships = () => page.evaluate(() => window.GAME.campaign.mine().navy.points);
  const had = await ships();
  await page.click('[aria-label="Second Navy Law: Vote"]');
  check('the navy law brings ship points, and angers the workers', /Passed! Second Navy Law: rolled 2 \+ 2 = 4/.test(await cabinet()) && await ships() === had + 4 && await page.evaluate(() => window.GAME.campaign.mine().moods.join('')) === '45512');
  await rolls(3);
  await page.keyboard.press('Escape');
  await end();
  check('a hostile party costs stability', /The Social Democrats have called a general strike: −1 Stability/.test(await news()));
  await page.click('#btnCabinet');
  await page.click('[aria-label="Workers’ Insurance: Decree"]');
  check('he can dissolve the Reichstag', /Passed! Workers’ Insurance, after new elections/.test(await cabinet())
    && await page.evaluate(() => window.GAME.campaign.state.events[0].text) === 'The nation of Germany has dissolved the Reichstag, and passed a bill: Workers’ Insurance.');
  check('each party has a bill when angry and when happy', await page.evaluate(() => {
    const { bills: all, peoples } = window.CONTENT.parliament.nations.germany;
    return peoples.every((p) => all.some((b) => b.when?.people === p.id && b.when.atMost) && all.some((b) => b.when?.people === p.id && b.when.atLeast))
      && all.every((b) => [...b.pleases, ...(b.angers || [])].every((id) => peoples.some((p) => p.id === id)));
  }));
  await page.keyboard.press('Escape');

  // War at sea
  await page.reload();
  await page.click('#start >> text=Start Campaign');
  await page.click('#start >> text=Austria-Hungary');
  await page.click('#start >> text=Hermann von Spaun');
  const atSea = await page.evaluate(() => {
    const { campaign } = window.GAME;
    const { statistics, wars } = window.CONTENT;
    Math.random = () => 0.4;
    const realm = campaign.mine();
    const [battle, cruisers, destroyers] = realm.navy.fleets;
    const found = [campaign.fleetObstacle(battle, 'engage')];
    wars.push({ name: 'A war', year: 1900, turn: 0, members: ['austria', 'italy'] });
    Object.assign(statistics.austria, { morale: 10 });
    Object.assign(statistics.italy, { morale: 10 });
    campaign.setTactic('torpedo');
    window.isDealt = realm.navy.fleets.every((f) => f.admiral.hand.length === f.admiral.command + 2);
    for (const f of [battle, cruisers, destroyers]) f.admiral = { command: f === battle ? 3 : 1, hand: [1, 4, 5, 1] };
    campaign.playNavalCards('Battle Fleet', [5, 1]);
    const kept = JSON.parse(JSON.stringify(campaign.getSave())).realms.austria.navy.fleets[0].admiral.play.join();
    campaign.commandFleet('Battle Fleet', 'engage');
    found.push(battle.order, campaign.fleetObstacle(battle, 'blockade'));
    const news = campaign.endSeason();
    found.push(news.find((t) => t.startsWith('Battle in')));
    const { hand, play } = battle.admiral;
    found.push(kept + ' ' + hand.slice(0, 2).join() + ' ' + hand.length + ' ' + play);
    // In harbor nobody can fight them
    for (const f of [battle, cruisers, destroyers]) campaign.commandFleet(f.name, 'harbor');
    found.push(campaign.getFronts('italy').find((f) => f.sea.id === 'adriatic').ours);
    // And with a great fleet they blockade
    battle.ships = [5, 9, 0, 0, 0];
    campaign.commandFleet('Battle Fleet', 'patrol');
    campaign.commandFleet('Battle Fleet', 'blockade');
    found.push(battle.order);
    found.push(campaign.endSeason().some((t) => /Austria-Hungary blockades Italy in the Adriatic: −2 Consumer Goods\./.test(t)));
    realm.navy.projects = ['submarine'];
    realm.navy.advances = ['periscopes', 'diesel', 'torpedoes'];
    campaign.setHunt('trade');
    found.push(campaign.huntChance('italy'), campaign.endSeason().some((t) => /Submarines of Austria-Hungary: rolled 3, and needed 5 or less\. They sink merchant ships/.test(t)));
    return found;
  });
  check('a battle at sea ' + atSea.join(' / '), atSea[0] === 'We are at peace' && atSea[1] === 'engage' && atSea[2] === 'You are not 3 stronger than the enemy here'
    && /^Battle in the Adriatic\. Austria-Hungary 7 \+ Torpedo Attack \d( \(cancelled\))? \+ Battle Cards 5 \+ 1 = \d+, Italy/.test(atSea[3]));
  check('the cards of an admiral are kept, played and spent, and one is drawn ' + atSea[4], atSea[4] === '5,1 4,1 3 undefined');
  check('harbor, blockade and submarines', atSea.slice(5).join() === '0,blockade,true,5,true');
  await page.click('#btnCabinet');
  check('the Admiralty shows the war at sea', /War at Sea\s+Against Italy[\s\S]*Adriatic: Austria-Hungary [\d.]+, Italy [\d.]+\. You command this sea\.[\s\S]*Submarines hunt/i.test(await cabinet()));
  const admirals = await page.evaluate(() => {
    const { campaign, drawCard } = window.GAME;
    const realm = campaign.mine();
    const [battle] = realm.navy.fleets;
    window.isFair = window.CONTENT.war.odds.join() === '5,4,3,2,1' && Object.values(realm.generals).every((g) => g.hand.length <= g.command);
    const drawn = Array.from({ length: 15 }, (_, i) => drawCard(() => i + 1)).join('');
    battle.order = 'patrol';
    const isLed = campaign.leaderOf('adriatic') === battle;
    battle.admiral = { command: 2, hand: [5, 1, 4, 1] };
    campaign.playNavalCards('Battle Fleet', [5, 4, 1]);
    campaign.playNavalCards('Battle Fleet', [3]);
    const isRefused = !battle.admiral.play;
    // A blockade takes a point of Consumer Goods, and Morale if there is none
    const points = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const yields = (goods) => campaign.yieldOf(Object.assign([...points], { [window.CONTENT.production.kinds.indexOf('Consumer Goods')]: goods })).morale;
    const open = [0, 1, 2, 3].map(yields).join();
    realm.blockades = 2;
    const shut = [0, 1, 2, 3, 4, 5].map(yields).join();
    realm.blockades = 0;
    return [drawn, window.isDealt && window.isFair && isLed, isRefused, open, shut].join(' ');
  });
  check('admirals have cards, and blockades take Consumer Goods ' + admirals, admirals === '111112222333445 true true 0,0,1,2 -2,-1,0,0,1,2');
  await page.click('[aria-label="War at sea: Admirals decide"]'); // shows the desk anew
  await page.click('[aria-label="Battle Fleet: Battle Card +5"]');
  await page.click('[aria-label="Battle Fleet: Battle Card +1"] >> nth=0');
  check('the cards for a battle can be chosen, up to Command', await page.evaluate(() => window.GAME.campaign.mine().navy.fleets[0].admiral.play.join()) === '5,1' && await page.isDisabled('[aria-label="Battle Fleet: Battle Card +4"]'));
  await page.click('[aria-label="War at sea: Line of Battle"]');
  check('a tactic can be chosen', await page.evaluate(() => window.GAME.campaign.mine().navy.tactic) === 'line');
  const landed = await page.evaluate(() => {
    const { campaign, armies, project, provinceAt } = window.GAME;
    const army = armies.find((a) => a.name === 'Army of Vienna');
    Object.assign(army, project(13.9, 45.7), { route: [], gone: 0 }); // by Trieste
    const open = campaign.getLandings(army);
    const south = open.find((v) => v.nation.id === 'italy');
    const isDone = campaign.land(army, south);
    return [open.length > 0, isDone, provinceAt(army) === south, campaign.getLandings(army).length].join();
  });
  check('an army can land where the navy commands the sea ' + landed, landed === 'true,true,true,0');
}

/** Campaigns of their own, each for something else. */
async function checkCampaigns({ browser, check, errors, greet }) {
  // What was found in the review of V0.33.2, each in a campaign of its own
  const campaignAs = async (power, office) => {
    const context = await browser.newContext({ viewport: { width: 1500, height: 900 } });
    const other = await context.newPage();
    await greet(other);
    other.on('pageerror', (e) => errors.push(e.message));
    await other.goto('file://' + path.join(__dirname, '..', 'index.html'));
    await other.click('text=Start Campaign');
    await other.click('#start >> text=' + power);
    await other.click('#start .choice:has(.above:text-is("' + office + '"))');
    return other;
  };
  const reader = await campaignAs('Ottoman', 'Foreign Minister');
  await reader.evaluate(() => { sessionStorage.keepWelcome = 1; localStorage.clear(); });
  await reader.goto(reader.url() + '?new');
  await reader.evaluate(() => localStorage.clear());
  await reader.reload();
  await reader.click('text=Start Campaign');
  await reader.click('#start >> text=Austria-Hungary');
  await reader.click('#start .choice:has(.above:text-is("Foreign Minister"))');
  const welcome = (await reader.innerText('#worldEvent')).replace(/\s+/g, ' ');
  check('a character is welcomed: ' + welcome.slice(0, 90), /^Welcome Agenor Gołuchowski, You are the Foreign Minister of Austria-Hungary\. Your responsibilities include pursuing .+, and .+\. It is Spring, 1900\. Three years ago .+ Acknowledge$/i.test(welcome));
  await reader.reload();
  await reader.click('#start >> text=Load Campaign');
  check('until they acknowledge it', await reader.isVisible('#worldEvent .welcome'));
  await reader.click('#worldEvent >> text=Acknowledge');
  await reader.reload();
  await reader.click('#start >> text=Load Campaign');
  check('and then no more', !(await reader.isVisible('#worldEvent')));
  const unread = await reader.evaluate(() => {
    const { characters, offices, welcomes } = window.CONTENT;
    const names = new Set(Object.values(characters).flat().map((c) => c.name));
    return [names.size, [...names].filter((n) => !welcomes.situations[n]), Object.keys(welcomes.situations).filter((n) => !names.has(n)), offices.filter((o) => !welcomes.duties[o])].join('|');
  });
  check('every character has a welcome ' + unread, unread === '54|||');
  // Casus belli, names, and the filters of events
  const caliph = await campaignAs('Ottoman', 'Head of State');
  const unnamed = await caliph.evaluate(() => {
    const { armies } = window.GAME;
    const { commanders, admirals } = window.CONTENT;
    return [...armies.filter((a) => !commanders[a.nation.id]?.[a.name]).map((a) => a.name),
      ...window.GAME.campaign.getNavies().flatMap(({ nation }) => window.GAME.campaign.getSave().realms[nation.id].navy.fleets.filter((f) => !admirals[nation.id]?.[f.name]).map((f) => f.name))].join();
  });
  check('every general and admiral has a name ' + unnamed, unnamed === '');
  await caliph.evaluate(() => Object.assign(window.CONTENT.statistics.ottoman, { stability: 6 }));
  await caliph.click('#btnCabinet');
  await caliph.selectOption('#cabinet [aria-label="War or peace"]', 'bulgaria');
  const toWar = '#cabinet [aria-label="Declare War or Ask for Peace: Declare War"]';
  const afterwards = () => caliph.evaluate(() => [window.CONTENT.wars.length, window.CONTENT.statistics.ottoman.stability].join());
  await caliph.click(toWar);
  const question = (await caliph.innerText('#worldEvent')).replace(/\s+/g, ' ');
  check('a war without a casus belli is asked about: ' + question, /You have no Casus Belli\. Are you prepared to do this\? −2 Stability/i.test(question) && await afterwards() === '0,6');
  await caliph.click('#worldEvent >> text=Not Now');
  check('not now changes nothing', await afterwards() === '0,6' && await caliph.isVisible('#cabinet'));
  await caliph.click(toWar);
  await caliph.click('#worldEvent >> text=Declare War');
  check('it costs 2 stability', await afterwards() === '1,4' && /There was no casus belli: −2 Stability/.test(await caliph.innerText('#cabinet')));
  const grounds = await caliph.evaluate(() => {
    const { campaign, provinces, nations } = window.GAME;
    const found = [campaign.casusOf('greece')];
    const realm = campaign.mine();
    realm.failures.push({ id: 'crete', turn: campaign.state.turn });
    found.push(campaign.casusOf('greece'));
    campaign.state.turn += 9;
    found.push(campaign.casusOf('greece'));
    const v = provinces.find((p) => p.nation === realm.nation);
    window.GAME.cede(v, nations.find((n) => n.id === 'greece'));
    found.push(campaign.casusOf('greece') === 'Greece holds ' + v.name + ', which is ours.');
    window.GAME.cede(v, realm.nation);
    window.CONTENT.alliances.push({ name: 'Test', year: 1900, members: ['ottoman', 'romania'] });
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: 0, members: ['greece', 'romania'] });
    found.push(campaign.casusOf('greece'));
    window.CONTENT.wars.pop();
    window.CONTENT.alliances.pop();
    Object.assign(realm, { hasDecreed: false, prestige: 9 });
    realm.failures[realm.failures.length - 1].turn = campaign.state.turn;
    found.push(campaign.decideWar('greece'));
    return [...found, window.CONTENT.statistics.ottoman.stability].join('|');
  });
  check('what gives a casus belli ' + grounds, /^\|They have defied us: [^|]+\|\|true\|Greece is at war with Romania, our ally\.\|Ottoman Empire is at war with Greece\.\|4$/.test(grounds));
  await caliph.keyboard.press('Escape');
  const stories = async () => (await caliph.locator('#events article').allInnerTexts()).map((t) => t.replace(/\s+/g, ' '));
  await caliph.evaluate(() => window.GAME.campaign.state.events.unshift({ turn: 0, nation: 'germany', text: 'The nation of Germany has chosen Army Expansion!' }));
  await caliph.click('#events [aria-label="Filter"]');
  const everything = (await stories()).length;
  await caliph.click('#events .filters [aria-label="Wars"]');
  const warStories = await stories();
  check('events can be filtered by wars', warStories.length === 2 && warStories.every((t) => /has declared war on/.test(t)) && everything > 2);
  await caliph.click('#events .filters [aria-label="Wars"]');
  await caliph.click('#events .filters [aria-label="Alliances"]');
  check('and alliances', (await stories()).length === 0 && /Nothing of this kind/.test(await caliph.innerText('#events .list')));
  await caliph.click('#events .filters [aria-label="Show All"]');
  await caliph.click('#events .filters [aria-label="Nations"]');
  await caliph.click('#events .filters [aria-label="Germany"]');
  const germanStories = await stories();
  check('and nations', germanStories.length > 0 && germanStories.length < everything && germanStories.every((t) => /Germany/i.test(t)));
  await caliph.click('#events .filters [aria-label="Show All"]');
  check('and all are shown again', (await stories()).length === everything);
  // The Foreign Minister of Germany
  const bulow = await campaignAs('Germany', 'Foreign Minister');
  await bulow.click('#btnCabinet');
  const berlin = await bulow.innerText('#cabinet');
  check('the Foreign Minister of Germany has a desk', /Bernhard von Bülow — Foreign Minister/i.test(berlin) && /Available Political Directives: 2/.test(berlin) && /The Yangtze Agreement[\s\S]*Until the end of 1902/i.test(berlin)
    && await bulow.locator('#cabinet .ambition').count() === 3 && /On the Horizon[\s\S]*Renew the Triple Alliance[\s\S]*from 1901/i.test(berlin) && /Stand by Vienna[\s\S]*once Austria-Hungary has annexed Bosnia/.test(berlin));
  const sound = await bulow.evaluate(() => {
    const { ambitions, parliament } = window.CONTENT;
    const { nations } = window.GAME;
    const ours = ambitions.germany;
    const found = [];
    const known = (id) => nations.some((n) => n.id === id);
    if (new Set(ours.map((a) => a.id)).size !== ours.length) found.push('an id is used twice');
    for (const a of ours) {
      if (a.opens > a.closes) found.push(a.id + ' closes before it opens');
      for (const id of [...(a.against || []), ...(a.peace || []), ...a.effects.flatMap((e) => [e.add, ...(e.members || [])]).filter(Boolean)]) if (!known(id)) found.push(a.id + ': ' + id);
      for (const c of [...a.bonuses, ...(a.penalties || []), ...(a.needs || [])]) {
        if (c.fulfilled && !ambitions[c.fulfilled[0]].some((x) => x.id === c.fulfilled[1])) found.push(a.id + ': ' + c.fulfilled);
        if (c.law && !parliament.nations[c.law[0]].bills.some((x) => x.id === c.law[1])) found.push(a.id + ': ' + c.law);
      }
      for (const people of Object.keys(parliament.reactions[a.id] || {})) if (!parliament.nations.germany.peoples.some((p) => p.id === people)) found.push(a.id + ': ' + people);
    }
    for (let year = 1900; year <= 1920; year++) if (ours.filter((a) => !(year < a.opens || year > a.closes) && !a.needs).length < 2) found.push('little to do in ' + year);
    return found.join('; ');
  });
  check('its ambitions are sound ' + sound, sound === '');
  const times = await bulow.evaluate(() => {
    const { campaign } = window.GAME;
    const { wars, statistics } = window.CONTENT;
    const found = [];
    const has = (id) => campaign.getOpenAmbitions().some((a) => a.id === id);
    const at = (year) => { campaign.state.turn = (year - 1900) * 4; };
    found.push(has('tangier'));
    at(1905);
    found.push(has('tangier'), has('yangtze'));
    at(1908);
    found.push(has('tangier'));
    at(1917);
    found.push(has('sealedTrain'));
    wars.push({ name: 'War', year: 1917, turn: 68, members: ['germany', 'russia'] });
    found.push(has('sealedTrain'), has('poland'), has('grainTreatyAgain'));
    wars.pop();
    at(1905);
    Object.assign(campaign.mine(), { political: 20 });
    Object.assign(statistics.germany, { morale: 15 });
    const luck = Math.random;
    Math.random = () => 0;
    found.push(campaign.attempt(window.CONTENT.ambitions.germany.find((a) => a.id === 'tangier')).isSuccess, campaign.casusOf('france'), statistics.germany.morale);
    at(1900);
    Math.random = luck;
    return found.join();
  });
  check('they come and go with the years, and with war ' + times, times === 'false,true,false,false,false,true,true,false,false,They have defied us: The Kaiser Lands in Tangier.,13');
  // The railway needs both Foreign Ministers
  const porte = await campaignAs('Ottoman', 'Foreign Minister');
  const post = () => porte.evaluate(() => {
    const { campaign } = window.GAME;
    const { realms } = campaign.getSave();
    const has = (id) => realms[id].fulfilled.some((f) => f.id === 'railway');
    return [campaign.mine().political, campaign.mine().request?.from || '', has('ottoman'), has('germany'), window.CONTENT.alliances.filter((a) => a.name === 'German-Ottoman Alliance').length].join();
  });
  const send = (from, to) => porte.evaluate(([a, b]) => {
    const { campaign } = window.GAME;
    campaign.mine().political = 1;
    campaign.restore({ ...campaign.getSave(), realms: { ...campaign.getSave().realms, [b]: { ...campaign.getSave().realms[b], request: { from: a, id: 'railway', until: campaign.state.turn + 2 } } } });
  }, [from, to]);
  await send('germany', 'ottoman');
  await porte.click('#btnCabinet');
  const asks = (await porte.innerText('#cabinet')).replace(/\s+/g, ' ');
  check('another Foreign Minister asks for approval', /A Request from Germany Berlin–Baghdad Railway Result: New alliance: German-Ottoman Alliance/i.test(asks) && /by the end of Autumn, 1900/.test(asks)
    && await porte.isDisabled('#cabinet [aria-label="Berlin–Baghdad Railway: Approve"]') && await porte.locator('#cabinet [aria-label="Berlin–Baghdad Railway: Roll the Die"]').count() === 0);
  await porte.keyboard.press('Escape');
  await porte.evaluate(() => { window.GAME.campaign.mine().political = 5; });
  await porte.click('#btnCabinet');
  await porte.click('#cabinet [aria-label="Berlin–Baghdad Railway: Approve"]');
  check('approving it costs directives, and fulfils it for both ' + await post(), await post() === '3,,true,true,1');
  await porte.keyboard.press('Escape');
  await porte.click('#btnEnd');
  await porte.reload();
  await porte.click('#start >> text=Load Campaign');
  check('and there is one alliance of it after loading ' + await post(), /,,true,true,1$/.test(await post()));
  const railways = await porte.evaluate(() => {
    const { campaign } = window.GAME;
    const railway = window.CONTENT.ambitions.ottoman.find((a) => a.id === 'railway');
    const found = [];
    const luck = Math.random;
    const berlin = (change) => {
      const kept = campaign.getSave();
      campaign.restore({ ...kept, realms: { ...kept.realms, germany: { ...kept.realms.germany, fulfilled: [], setbacks: {}, ...change } } });
    };
    const reset = () => {
      window.CONTENT.alliances.splice(0, 9, { name: 'Triple Alliance', year: 1882, members: ['germany', 'italy', 'austria'] });
      Object.assign(campaign.mine(), { fulfilled: [], failures: [], setbacks: {}, political: 9, request: null });
      window.CONTENT.statistics.ottoman.morale = 12;
    };
    const berlinHas = () => campaign.getSave().realms.germany;
    // We ask, and they pay
    reset();
    berlin({ political: 6, request: null });
    Math.random = () => 0.99;
    const { isSuccess } = campaign.attempt(railway);
    found.push(isSuccess, campaign.mine().fulfilled.length, campaign.mine().political, berlinHas().request.from, campaign.ambitionObstacle(railway));
    const news = campaign.endSeason().join(' ');
    found.push(campaign.mine().fulfilled.length, /Germany has approved/.test(news), window.CONTENT.alliances.some((a) => a.name === 'German-Ottoman Alliance'));
    // They ask, and nobody answers
    reset();
    Math.random = () => 0;
    berlin({});
    campaign.mine().request = { from: 'germany', id: 'railway', until: campaign.state.turn + 2 };
    const waits = [0, 1, 2].map(() => /no approval has come from Ottoman Empire/.test(campaign.endSeason().join(' ')));
    found.push(waits.join('/'), campaign.mine().request, berlinHas().failures.some((f) => f.id === 'railway'));
    // And once more, and we refuse
    campaign.mine().request = { from: 'germany', id: 'railway', until: campaign.state.turn + 2 };
    campaign.consent(false);
    found.push(campaign.mine().request, campaign.state.events[0].text.includes('has refused'));
    Math.random = luck;
    return found.join();
  });
  check('a request is approved, lost or refused ' + railways, railways === 'true,0,6,ottoman,It waits for an answer,1,true,true,false/false/true,,true,,true');
  // Requests and advice
  const forge = await campaignAs('Germany', 'Armaments Minister');
  const advised = (advice) => forge.evaluate((a) => { Object.assign(window.GAME.campaign.mine(), { advice: a }); }, advice);
  const standing = () => forge.evaluate(() => window.GAME.campaign.mine().favor);
  await advised({ from: 'Head of State', kind: 8, points: 2 });
  await forge.click('#btnCabinet');
  const wishes = (await forge.innerText('#cabinet')).replace(/\s+/g, ' ');
  check('the other offices ask for production', ['Head of Government', 'Head of the Army', 'Chief of Staff of the Army', 'Foreign Minister', 'Head of the Navy'].every((o) => wishes.includes(o)) && (wishes.match(/Requesting Production for/g) || []).length === 5
    && /Foreign Minister Political Directives: 1 Requesting Production for The Yangtze Agreement\./.test(wishes) && await forge.locator('#cabinet .request').count() === 5);
  check('and the Head of State advises', /Wilhelm II, Head of State, advises you: “Allocate at least 2 to Shipbuilding\.” If you do: \+1 Favor\. If not: a 50% chance of −1 Favor/.test(wishes) && /Favor: 3 of 7/.test(wishes));
  const ticked = async () => forge.locator('#cabinet .advice.met').count();
  const wasTicked = await ticked();
  await forge.fill('#cabinet [aria-label="Armed Forces Training"]', '1');
  await forge.fill('#cabinet [aria-label="Shipbuilding"]', '2');
  check('the advice is ticked as soon as it is followed', wasTicked === 0 && await ticked() === 1);
  await forge.click('#cabinet .commit');
  await forge.keyboard.press('Escape');
  await forge.click('#btnEnd');
  check('who follows it gains favor', await standing() === 4 && /The Head of State is pleased with Shipbuilding\. \+1 Favor\./.test(await forge.innerText('#news')));
  const ignored = await forge.evaluate(() => {
    const { campaign } = window.GAME;
    const luck = Math.random;
    const found = [];
    for (const die of [0.4, 0.6]) {
      campaign.mine().advice = { from: 'Head of Government', kind: 4, points: 9 };
      Math.random = () => die;
      found.push(campaign.endSeason().find((t) => t.includes('advised')), campaign.mine().favor);
    }
    Math.random = luck;
    const unfair = [];
    for (let i = 0; i < 30; i++) {
      const { kind, points, from } = campaign.getAdvice();
      const [, most] = campaign.limitsOf(kind);
      if (points > most || points < 1 || !/^Head of (State|Government)$/.test(from)) unfair.push(kind + ':' + points);
      campaign.endSeason();
    }
    return [...found, unfair.length, campaign.getSave().realms.germany.favor === campaign.mine().favor].join('|');
  });
  check('who ignores it may lose some, and it can always be followed ' + ignored, ignored === 'The Head of Government has not got what was advised for Consumer Goods. −1 Favor.|3|The Head of Government has not got what was advised for Consumer Goods. You keep your Favor.|3|0|true');
  // Production moves step by step
  const works = await campaignAs('Austria-Hungary', 'Armaments Minister');
  const bar = (kind) => '#cabinet [aria-label="' + kind + '"]';
  const pull = async (kind, to) => {
    await works.fill(bar(kind), String(to));
    return Number(await works.inputValue(bar(kind)));
  };
  await works.click('#btnCabinet');
  const freely = [await pull('Armed Forces Training', 0), await pull('Consumer Goods', 3)];
  await works.click('#cabinet .commit');
  await works.keyboard.press('Escape');
  await works.click('#btnEnd');
  await works.click('#btnCabinet');
  const held = [await pull('Consumer Goods', 0), await pull('Consumer Goods', 2), await pull('Shipbuilding', 3), await pull('Shipbuilding', 0), await pull('Heavy Industry', 1)];
  await works.click('#cabinet .commit');
  const divided = await works.evaluate(() => window.CONTENT.production.points.austria.join());
  check('production is free at first, and then moves by 1 ' + [freely, held, divided], freely.join() === '0,3' && held.join() === '2,2,1,0,1' && divided === '0,1,0,1,2,0,0,0,0');
  const leaps = await works.evaluate(() => {
    const { points } = window.CONTENT.production;
    const { campaign } = window.GAME;
    const found = [];
    for (let i = 0; i < 24; i++) {
      const before = structuredClone(points);
      campaign.endSeason();
      for (const [id, now] of Object.entries(points)) {
        if (now.some((n, kind) => Math.abs(n - before[id][kind]) > 1)) found.push(id + ' ' + before[id] + ' > ' + now);
        // What is gained after the minister has acted waits for the next season
        if (id !== 'austria' && Math.abs(window.CONTENT.statistics[id].industry - now.reduce((a, b) => a + b, 0)) > 1 && window.GAME.nations.find((n) => n.id === id).provinces.length) found.push(id + ' has points left');
      }
    }
    return found.join('; ');
  });
  check('and so it does for the ministers of the game ' + leaps, leaps === '');
  // The desks of the others
  const visitor = await campaignAs('Ottoman', 'Head of State');
  const maker = await campaignAs('Germany', 'Armaments Minister');
  const looks = [];
  for (const who of [visitor, maker]) {
    const kept = () => who.evaluate(() => JSON.stringify(window.GAME.campaign.getSave()));
    const before = await kept();
    await who.click('#btnCabinet');
    const own = await who.getAttribute('#cabinet .tab[aria-current]', 'aria-label');
    const others = (await who.$$eval('#cabinet .tab:enabled', (all) => all.map((t) => t.getAttribute('aria-label')))).filter((t) => t !== own);
    let isLocked = true;
    for (const name of others) {
      await who.click('#cabinet .tab[aria-label="' + name + '"]');
      const armies = who.locator('#cabinet .army-choice');
      if (await armies.count()) await armies.last().click(); // the desk is drawn anew, and stays locked
      isLocked &&= /View only/.test(await who.innerText('#cabinet')) && await who.locator('#cabinet .panel :is(button, select, input):enabled:not(.close, .army-choice)').count() === 0;
    }
    await who.click('#cabinet .tab[aria-label="' + own + '"]');
    looks.push(own, others.length, isLocked, before === await kept(), !/View only/.test(await who.innerText('#cabinet')) && await who.locator('#cabinet .panel :is(button, select, input):enabled').count() > 1);
  }
  check('the other offices can be looked at, and nothing done there: ' + looks, looks.join() === 'Head of State: Abdul Hamid II (you),6,true,true,true,Armaments Minister: Friedrich Alfred Krupp (you),5,true,true,true');
  await visitor.keyboard.press('Escape');
  const successor = await visitor.evaluate(() => {
    const { campaign } = window.GAME;
    campaign.mine().prestige = 9;
    const [one] = campaign.candidatesOf('Foreign Minister');
    campaign.replaceMinister('Foreign Minister', one.id);
    return one.name;
  });
  await visitor.click('#btnCabinet');
  await visitor.click('#cabinet .tab:has-text("Foreign Minister")');
  check('a new minister is at their desk, without a portrait ' + successor, (await visitor.innerText('#cabinet .who')).toLowerCase().includes(successor.toLowerCase()) && await visitor.isVisible('#cabinet .nobody'));
  const chancellor = await campaignAs('Germany', 'Head of Government');
  await chancellor.evaluate(() => { window.GAME.campaign.mine().prestige = 9; });
  await chancellor.reload();
  await chancellor.click('#start >> text=Load Campaign');
  check('prestige is kept where there is no court', await chancellor.textContent('#prestige') === '9');
  await chancellor.dblclick('#btnEnd');
  check('a double click ends one season', await chancellor.evaluate(() => window.GAME.campaign.state.turn) === 1);
  const gone = await chancellor.evaluate(() => {
    const { campaign, nations, armies, cede } = window.GAME;
    const [spain, france] = ['spain', 'france'].map((id) => nations.find((n) => n.id === id));
    for (const v of [...spain.provinces]) cede(v, france);
    for (const army of armies.filter((a) => a.nation === spain)) army.units.fill(0);
    for (let i = 0; i < 4; i++) campaign.endSeason();
    return [...armies.filter((a) => a.nation === spain).map((a) => a.strength), ...campaign.getNavies().find((n) => n.nation === spain).ships].join('');
  });
  check('a great power without land is gone ' + gone, /^0+$/.test(gone));

  const minister = await campaignAs('Austria-Hungary', 'Armaments Minister');
  const upgraded = await minister.evaluate(() => {
    const { campaign } = window.GAME;
    const realm = campaign.mine();
    const list = campaign.getArmies();
    realm.directives = 20;
    list.forEach((a, i) => { a.units[3] = i ? 0 : 3; });
    campaign.give(window.CONTENT.directives['Armaments Minister'].find((d) => d.id === 'modernization'), 0);
    list[0].units[3] = 1; // the others fall before it is done
    const news = [1, 2, 3].flatMap(() => campaign.endSeason());
    return [list.every((a) => a.units.every((n) => n >= 0)), news.find((t) => t.startsWith('Army Modernization:'))].join(' ');
  });
  check('only units that still live are upgraded: ' + upgraded, upgraded === 'true Army Modernization: 1 Conscript unit is now Standard.');

  const emperor = await campaignAs('Austria-Hungary', 'Head of State');
  const open = await emperor.evaluate(() => {
    const { campaign, nations, cede } = window.GAME;
    const has = (id) => campaign.getOpenAmbitions().some((a) => a.id === id);
    const found = [has('serbia')];
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: 0, members: ['austria', 'serbia'] });
    found.push(has('serbia'));
    window.CONTENT.wars.length = 0;
    const serbia = nations.find((n) => n.id === 'serbia');
    for (const v of [...serbia.provinces]) cede(v, campaign.mine().nation);
    found.push(has('serbia'));
    campaign.mine().fulfilled = window.CONTENT.ambitions.austria.map(({ id }) => ({ id, turn: 0 }));
    return found.join();
  });
  check('no pact with an enemy, or with a nation that is gone ' + open, open === 'true,false,false');
  await emperor.click('#btnCabinet');
  await emperor.selectOption('[aria-label="Minister to advise"]', 'Foreign Minister');
  check('no council about nothing', await emperor.isDisabled('[aria-label="Council: Hold Council"]'));

  // Borders, morale and defeat, since V0.34.0
  const general = await campaignAs('Austria-Hungary', 'Head of the Army');
  const borders = await general.evaluate(() => {
    const { campaign, nations, armies, provinces, march, provinceAt } = window.GAME;
    const city = (id) => nations.find((n) => n.id === id).cities[0];
    const army = armies.find((a) => a.name === 'Royal Hungarian Honvéd');
    const found = [armies.every((a) => campaign.mayEnter(a, provinceAt(a))), march(army, city('serbia')), march(army, city('germany'))];
    const africa = armies.find((a) => a.nation.id === 'france');
    found.push(campaign.mayEnter(africa, city('tunisia').province), campaign.mayEnter(africa, city('egypt').province));
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: 0, members: ['austria', 'serbia'] }, { name: 'War', year: 1900, turn: 0, members: ['austria', 'france'] });
    // Serbia is next door. France is behind neutral countries
    found.push(march(army, city('serbia')), march(army, city('france')));
    Object.assign(army, { x: city('serbia').x, y: city('serbia').y, route: [] });
    campaign.recall();
    found.push(provinceAt(army).nation.id);
    window.CONTENT.wars.length = 0;
    campaign.recall();
    found.push(provinceAt(army).nation.id, provinces.length);
    return found.join();
  });
  check('armies enter only their own land and that of enemies ' + borders, borders === 'true,false,false,true,false,true,false,serbia,austria,133');
  const ruin = await general.evaluate(() => {
    const { campaign, armies, nations } = window.GAME;
    const city = nations.find((n) => n.id === 'serbia').cities[0];
    const s = window.CONTENT.statistics;
    const army = armies.find((a) => a.name === 'Royal Hungarian Honvéd');
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: campaign.state.turn - 1, members: ['austria', 'serbia'] });
    Object.assign(army, { x: city.x, y: city.y, route: [], units: [0, 0, 0, 20] });
    armies.filter((a) => a.nation.id === 'serbia').forEach((a, i) => Object.assign(a, { x: city.x, y: city.y, route: [], units: [i ? 0 : 1, 0, 0, 0] }));
    Object.assign(s.serbia, { stability: 6 });
    campaign.mine().generals[army.name].hand = []; // two Trench cards would be a stalemate, and an army that is not mobilized could be held up by a Flanking March
    const news = campaign.endSeason().join(' ');
    const after = s.serbia.stability;
    window.CONTENT.wars.length = 0;
    campaign.recall();
    return after + ' ' + (news.match(/Destroyed: [^.]+\. Serbia: −1 Stability\./g) || []).length;
  });
  check('an army destroyed in battle costs stability ' + ruin, ruin === '5 1');
  const siege = await general.evaluate(() => {
    const { campaign, armies, provinces, provinceAt, project, KM } = window.GAME;
    const army = armies.find((a) => a.name === 'Royal Hungarian Honvéd');
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: campaign.state.turn, members: ['austria', 'russia'] });
    armies.filter((a) => a.nation.id === 'russia').forEach((a) => Object.assign(a, project(37.6, 55.7), { route: [] }));
    const poland = provinces.find((v) => v.nation.id === 'russia' && v.cities[0].name === 'Warsaw');
    const [city] = poland.cities;
    const at = (km) => {
      for (let i = 0; i < 64; i++) {
        const p = { x: city.x + Math.cos(i / 10) * km * KM, y: city.y + Math.sin(i / 10) * km * KM };
        if (provinceAt(p) === poland) return p;
      }
      return null;
    };
    const found = [campaign.getPrizes(army).some((p) => p.city === city)];
    for (const km of [110, 90]) {
      Object.assign(army, at(km), { route: [], units: [0, 0, 0, 20] });
      const note = campaign.prospectOf(army, army);
      const news = campaign.endSeason().join(' ');
      found.push(note.slice(0, 9), /has to end a season within 100 km/.test(news), poland.occupier?.id);
    }
    window.CONTENT.wars.length = 0;
    poland.occupier = null;
    campaign.recall();
    return found.join();
  });
  check('a province falls within 100 km of its capital ' + siege, siege === 'true,Too far f,true,,Close eno,false,austria');
  // Orders, and trains
  await general.evaluate(() => {
    const { armies, campaign, project, provinces } = window.GAME;
    for (const v of provinces) v.occupier = null;
    window.CONTENT.wars.push({ name: 'War', year: 1900, turn: campaign.state.turn, members: ['austria', 'serbia'] });
    armies.filter((a) => a.nation.id === 'serbia').forEach((a) => Object.assign(a, project(21.9, 43.1), { route: [], units: [0, 0, 1, 0] }));
    const ours = campaign.getArmies();
    ours.forEach((a) => Object.assign(a, project(...a.at), { route: [], gone: 0, byTrain: false, order: null }));
    Object.assign(ours.find((a) => a.name === 'Royal Hungarian Honvéd'), project(20.1, 46.3), { units: [0, 0, 0, 20] });
    for (const g of Object.values(campaign.mine().generals)) Object.assign(g, { command: 3, hand: [] });
    window.CONTENT.statistics.austria.morale = 20;
    window.CONTENT.statistics.serbia.morale = 15;
  });
  await general.click('#btnCabinet');
  await general.click('#cabinet [aria-label="Select: Royal Hungarian Honvéd"]');
  const honved = (label) => '#cabinet [aria-label="' + label + ': Royal Hungarian Honvéd"]';
  await general.click(honved('Conquer a Province'));
  const targets = await general.locator('#cabinet [aria-label="Conquer a Province: Target"] option').allInnerTexts();
  await general.click(honved('Give Order'));
  check('an army is told to conquer a province ' + targets, targets.join() === 'Belgrade and Šumadija, Serbia,Niš and the South, Serbia' && /Order: Conquer Belgrade and Šumadija/.test(await general.innerText('#cabinet'))
    && await general.evaluate(() => window.GAME.armies.find((a) => a.name === 'Royal Hungarian Honvéd').route.length > 0));
  await general.click('#cabinet [aria-label="Select: Army of Galicia"]');
  await general.click('#cabinet [aria-label="Protect Capital: Army of Galicia"]');
  check('another protects the capital', /Order: Protect Vienna/.test(await general.innerText('#cabinet')));
  const railed = async () => general.evaluate(() => { const a = window.GAME.armies.find((x) => x.name === 'Army of Galicia'); return [a.byTrain, Math.round(a.route.reduce(([from, sum], p) => [p, sum + Math.hypot(p.x - from.x, p.y - from.y)], [a, 0])[1] / 0.357) > 320].join(); });
  const walks = await railed();
  await general.evaluate(() => { window.CONTENT.production.points.austria[1] = 1; });
  const redeploy = '#cabinet [aria-label="Strategic Redeployment: Army of Galicia"]';
  await general.click('#cabinet [aria-label="Select: Army of Galicia"]');
  await general.click(redeploy);
  const rides = await railed();
  await general.keyboard.press('Escape');
  await general.click('#btnEnd');
  const after = await general.evaluate(() => {
    const { campaign, provinces, armies } = window.GAME;
    const army = armies.find((a) => a.name === 'Royal Hungarian Honvéd');
    return [provinces.find((v) => v.name === 'Belgrade and Šumadija').occupier?.id, army.order, ...Object.values(campaign.mine().generals).map((g) => g.hand.length)].join();
  });
  check('strategic redeployment takes the train ' + [walks, rides], walks === 'false,false' && rides === 'true,true');
  check('a Head of the Army at war has a train', await general.evaluate(() => window.CONTENT.production.points.austria[1] > 0));
  check('the province is taken, the order is done, and there were no spare trains ' + after, after === 'austria,,1,1,1' && /Royal Hungarian Honvéd is done with its order: Conquer a Province \(Belgrade and Šumadija\)/.test(await general.innerText('#news')));
  const fed = await general.evaluate(() => {
    const { campaign, armies } = window.GAME;
    window.CONTENT.production.points.austria[1] = 2;
    const news = campaign.endSeason().join(' ');
    const hands = ['Army of Vienna', 'Army of Galicia', 'Royal Hungarian Honvéd'].map((name) => campaign.mine().generals[name].hand.length);
    const kept = armies.find((a) => a.name === 'Army of Galicia').order?.kind;
    window.CONTENT.wars.length = 0;
    campaign.getArmies().forEach((a) => { a.order = null; });
    campaign.recall();
    return [...hands, kept, /Unused trains brought supplies/.test(news)].join();
  });
  check('unused trains bring cards to armies at home, and not abroad ' + fed, /^3,3,[12],capital,true$/.test(fed));
  const comfort = await general.evaluate(() => {
    const { production: { points, kinds }, statistics } = window.CONTENT;
    return [13, 14, 20].map((morale) => {
      Object.assign(statistics.italy, { morale, industry: 8 });
      for (let i = 0; i < 8; i++) window.GAME.campaign.open(); // the ministers of the game divide production, a step at a time
      return points.italy[kinds.indexOf('Consumer Goods')] > 0;
    }).join();
  });
  check('the game makes no consumer goods from 14 morale ' + comfort, comfort === 'true,false,false');
  const spirit = await campaignAs('Austria-Hungary', 'Foreign Minister');
  const costs = await spirit.evaluate(() => {
    const { campaign } = window.GAME;
    const s = window.CONTENT.statistics.austria;
    const bosnia = campaign.getOpenAmbitions().find((a) => a.id === 'bosnia');
    campaign.mine().political = 5;
    s.morale = 1;
    const found = [campaign.attempt(bosnia), campaign.ambitionObstacle(bosnia)];
    s.morale = 9;
    const { isSuccess } = campaign.attempt(bosnia) || {};
    found.push(s.morale - (isSuccess ? 1 : 0));
    campaign.mine().used = [];
    campaign.mine().directives = 5;
    s.morale = 9;
    campaign.give(window.CONTENT.directives['Armaments Minister'][0]);
    return [...found, s.morale].join();
  });
  check('ambitions and directives cost morale ' + costs, costs === ',Not enough Morale,7,7');
  await spirit.evaluate(() => {
    const { campaign, nations, cede } = window.GAME;
    const { nation } = campaign.mine();
    for (const v of [...nation.provinces]) cede(v, nations.find((n) => n.id === 'russia'));
  });
  await spirit.click('#btnEnd');
  check('without land the game is over', /Game Over[\s\S]*Austria-Hungary has lost all its land[\s\S]*Foreign Minister, Spring, 1900 to Summer, 1900/i.test(await spirit.innerText('#start')));
  await spirit.click('#start >> text=Back to the Menu');
  await spirit.waitForSelector('#start >> text=Start Campaign');
  check('and its save is gone', /No campaign saved yet/.test(await spirit.innerText('#start')));
}

const PARTS = [checkWorld, checkCampaigns];

async function run(part) {
  let failed = 0;
  const check = (name, ok) => {
    if (!ok) failed++;
    console.log((ok ? 'ok   ' : 'FAIL ') + name);
  };
  const browser = await chromium.launch();
  const errors = [];
  // The welcome of a new campaign is acknowledged at once, save where it is looked at itself
  const greet = (target) => target.addInitScript(() => {
    window.addEventListener('DOMContentLoaded', () => {
      const dialog = document.getElementById('worldEvent');
      new MutationObserver(() => {
        if (dialog.open && dialog.querySelector('.welcome') && !sessionStorage.keepWelcome) dialog.querySelector('.give').click();
      }).observe(dialog, { attributes: true });
    });
  });
  await part({ browser, check, errors, greet });
  check('no errors in ' + part.name + ' ' + errors, errors.length === 0);
  await browser.close();
  process.exit(failed ? 1 : 0);
}

// The parts need nothing of each other, so they run at the same time, each as a process of its own
const which = process.argv[2];
if (which) run(PARTS[which - 1]);
else {
  for (const part of PARTS.keys()) {
    spawn(process.execPath, [__filename, part + 1], { stdio: 'inherit' }).on('exit', (code) => { if (code !== 0) process.exitCode = 1; });
  }
}

/* Opens the map in a real browser and tries it: node checks/run.js (needs Playwright). */
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  let failed = 0;
  const check = (name, ok) => {
    if (!ok) failed++;
    console.log((ok ? 'ok   ' : 'FAIL ') + name);
  };
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  const errors = [];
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
      homes: provinces.every((v) => v.cities.length > 0),
      paris: provinceAt(cities.find((c) => c.name === 'Paris'))?.name,
      atSea: provinceAt(window.GAME.project(-15, 45))
    };
  });
  check('33 nations', world.nations === 33);
  check('every nation has a colour', world.coloured);
  check('every nation has one capital', world.capitals);
  check('every province has a city', world.homes);
  check('Paris is in Île-de-France', world.paris === 'Île-de-France');
  check('the sea belongs to nobody', world.atSea === null);

  // The colour each nation is drawn in, over the land, at its capital's province
  const france = await page.evaluate(() => {
    const { canvas, ctx, toScreen, project, viewport } = window.GAME;
    const p = toScreen(project(0.5, 46.3));
    return [...ctx.getImageData(p.x * viewport.dpr, p.y * viewport.dpr, 1, 1).data].slice(0, 3).concat(canvas.width);
  });
  check('France is drawn blue', france[2] > france[0] + 30);

  const start = await cam();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, -600);
  await page.waitForFunction((s) => window.GAME.cam.scale > s, start.scale);
  const near = await cam();
  await page.mouse.down();
  await page.mouse.move(600, 350, { steps: 4 });
  await page.mouse.up();
  check('dragging moves the map', (await cam()).x > near.x);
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
  check('Whole Map goes back', Math.abs((await cam()).scale - start.scale) < 1e-6);
  await page.setViewportSize({ width: 1100, height: 700 });
  await page.waitForFunction(() => window.GAME.isSharp());
  check('no errors on the page', errors.length === 0);
  if (errors.length) console.log(errors.join('\n'));
  await browser.close();
  process.exit(failed ? 1 : 0);
})();

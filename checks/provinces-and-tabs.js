/* Provinces, the top bar and its tabs.
 * Parts: geo, bar, prov */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  const at = (lon, lat) => ev(`toScreen(project(${lon},${lat}))`);
  if (part === 'geo') {
    await go('#campaign/east');
    const g = await ev(
      `(()=>{const o={none:[],multi:[],n:0};for(let lon=-11;lon<44;lon+=.23)for(let lat=22.5;lat<56;lat+=.19){const p=project(lon,lat),h=q=>hitTest.isPointInPath(q,p.x,p.y);if(!h(empirePath)||!h(landPath))continue;o.n++;const m=provinces.filter(v=>h(v.path)&&h(v.power.path));if(!m.length)o.none.push([+lon.toFixed(1),+lat.toFixed(1)]);if(m.length>1)o.multi.push([m.map(v=>v.name).join('/'),+lon.toFixed(1),+lat.toFixed(1)])}return o})()`
    );
    ok('every point in exactly one province', !g.none.length && !g.multi.length, {
      points: g.n,
      none: g.none.slice(0, 12),
      nn: g.none.length,
      multi: g.multi.slice(0, 12)
    });
    ok(
      'labels inside own province',
      await ev(`CAMPAIGN.regions.every(([n,a,b])=>provinceAt(project(a,b))?.name===n)`)
    );
    console.log(
      JSON.stringify(
        await ev(
          `(()=>{const o={};for(const c of DATA.cities){const v=provinces.find(v=>hitTest.isPointInPath(v.path,c.x,c.y)&&v.power===powerAt(c.lon,c.lat));(o[v?v.name:'-']??=[]).push(c.name)}return o})()`
        ),
        null,
        0
      ).replace(/\],/g, '],\n')
    );
    console.log(
      'islands',
      JSON.stringify(
        await ev(
          `[['Sicily',14,37.5],['Sardinia',9,40],['Corsica',9.1,42.2],['Mallorca',3,39.6],['Crete',24.9,35.2],['Cyprus',33,35],['Rhodes',28,36.2],['Lesbos',26.2,39.2],['Naxos',25.5,37.05],['Euboea',23.9,38.5],['Gallipoli',26.45,40.33],['Troad',26.4,39.9],['Istanbul',28.9,41.05],['Chalcedon',29.1,41.0],['Sinai',33.8,29]].map(([n,a,b])=>n+':'+provinceAt(project(a,b))?.name)`
        )
      )
    );
  }
  if (part === 'bar') {
    await go('');
    await pg.click('#btnStart');
    await wait(800);
    await pg.click('.era:has-text("Fall of the Empire")');
    await wait(800);
    await shot('t0');
    await pg.locator('.faction').nth(1).click();
    await wait(2300);
    await ev('for (const t of TRIBES) for (const p of CAMPAIGN.powers) if (p.playable) setLevel(t, p, 3)'); // so nobody asks to settle
    ok('starts Spring 395', (await txt('#date')) === 'Spring, 395 AD', await txt('#date'));
    await shot('t1');
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await pg.click('#btnTurn');
      seen.push(await txt('#date'));
    }
    ok(
      'turns',
      seen.join('|') === 'Summer, 395 AD|Autumn, 395 AD|Winter, 395 AD|Spring, 396 AD|Summer, 396 AD',
      seen
    );
    const h = await pg.evaluate(() => history.length);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(400);
    ok('refresh keeps date', (await txt('#date')) === 'Summer, 396 AD');
    for (const n of ['Characters', 'Court', 'Treasury', 'Diplomacy']) {
      await pg.click(`#topBar nav >> text=${n}`);
      ok('tab ' + n, (await txt('#pageTitle')) === n && !(await vis('#tools')) && (await vis('#btnTurn')));
    }
    await shot('t2');
    const x = await ev('cam.x');
    await pg.keyboard.press('d', { delay: 150 });
    ok('map keys off on other tabs', (await ev('cam.x')) === x);
    await pg.click('#topBar nav >> text=Map');
    ok('tab Map', !(await vis('#page')) && (await vis('#tools')));
    await pg.goBack();
    await wait(500);
    ok('back -> factions', await vis('#factions'));
    await pg.locator('.faction').nth(1).click();
    await wait(400);
    ok('new campaign resets date', (await txt('#date')) === 'Spring, 395 AD');
    for (const w of [1920, 1440, 1366, 1280, 1100, 900]) {
      await pg.setViewportSize({ width: w, height: 800 });
      await wait(150);
      const r = await pg.evaluate(() => {
        const q = (s) => document.querySelector(s).getBoundingClientRect();
        return {
          nav: q('#topBar nav').right,
          d0: q('#date').left,
          d1: q('#date').right,
          b0: q('#moraleBox').left,
          b1: q('#btnTurn').right,
          off: Math.round((q('#date').left + q('#date').right) / 2 - innerWidth / 2)
        };
      });
      ok('bar fits ' + w, r.nav <= r.d0 && r.d1 <= r.b0 && r.b1 <= w, r.off);
    }
  }
  if (part === 'prov') {
    await go('#campaign/east');
    let p = await at(32, 39.2);
    await pg.mouse.move(p.x, p.y);
    ok(
      'hover',
      (await ev('hovered.province?.name')) === 'Pontica' || (await ev('hovered.province?.name')),
      await ev('hovered.province?.name')
    );
    p = await at(29.4, 37.3);
    await pg.mouse.click(p.x, p.y);
    await wait(100);
    ok(
      'click province',
      (await txt('#provinceCard')).includes('Asiana') && (await txt('#provinceHolder')).endsWith('(you)'),
      await txt('#provinceCard')
    );
    const box = await pg.locator('#provinceCard').boundingBox();
    ok('box on right', box.x + box.width > 1480);
    await shot('t3');
    p = await ev(`toScreen(DATA.cities.find(c=>c.name==='Alexandria'))`);
    await pg.mouse.click(p.x, p.y);
    ok('city replaces province', (await vis('#cityCard')) && !(await vis('#provinceCard')));
    p = await at(14, 41.6);
    await pg.mouse.click(p.x, p.y);
    ok(
      'western province, not yours',
      (await txt('#provinceCard')).includes('Italia') &&
        !(await txt('#provinceHolder')).includes('you') &&
        !(await vis('#cityCard'))
    );
    await pg.keyboard.press('Escape');
    ok('esc', !(await vis('#provinceCard')));
    p = await at(29.4, 37.3);
    await pg.mouse.click(p.x, p.y);
    await pg.click('#btnCloseProvince');
    ok('x closes', !(await vis('#provinceCard')));
    p = await at(20, 34);
    await pg.mouse.click(p.x, p.y);
    ok('sea selects nothing', !(await vis('#provinceCard')));
    p = await at(24, 47);
    await pg.mouse.click(p.x, p.y);
    ok('outside selects nothing', !(await vis('#provinceCard')));
    p = await at(29.4, 37.3);
    await pg.mouse.click(p.x, p.y);
    console.log(
      'frame ms with highlight',
      await ev(
        `(()=>{const t=performance.now();for(let i=0;i<20;i++){draw();ctx.getImageData(0,0,1,1)}return (performance.now()-t)/20})()`
      )
    );
    await go('#campaign/west');
    p = await at(-4, 40.7 + 0.8);
    await pg.mouse.click(p.x, p.y);
    await wait(300);
    await shot('t4');
  }
});

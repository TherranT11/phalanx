/* Parthia: its provinces and armies, and what the player may not see.
 * Parts: geo, ui */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  await go('#campaign/east');
  if (part === 'geo') {
    const g = await ev(
      `(()=>{const o={none:[],multi:[],n:0};for(let lon=-11.013;lon<62.5;lon+=.247)for(let lat=22.517;lat<56;lat+=.197){const p=project(lon,lat),h=q=>hitTest.isPointInPath(q,p.x,p.y);if(!h(empirePath)||!h(landPath))continue;o.n++;const m=provinces.filter(v=>h(v.path)&&h(v.power.path));if(!m.length)o.none.push([+lon.toFixed(1),+lat.toFixed(1)]);if(m.length>1)o.multi.push([m.map(v=>v.name).join('/'),+lon.toFixed(1),+lat.toFixed(1)])}return o})()`
    );
    ok('every point in one province', !g.none.length && !g.multi.length, {
      n: g.n,
      none: g.none.slice(0, 12),
      nn: g.none.length,
      multi: g.multi.slice(0, 12)
    });
    ok(
      '26 provinces labelled inside themselves',
      await ev(
        `provinces.length===26&&CAMPAIGN.regions.every(([n,a,b])=>provinceAt(project(a,b))?.name===n)`
      ),
      await ev(`CAMPAIGN.regions.filter(([n,a,b])=>provinceAt(project(a,b))?.name!==n)`)
    );
    console.log(
      JSON.stringify(
        await ev(
          `(()=>{const o={};for(const c of DATA.cities){const w=powerAt(c.lon,c.lat);if(w&&w.id!=='parthia')continue;const v=provinces.find(v=>v.power===w&&hitTest.isPointInPath(v.path,c.x,c.y));(o[v?v.name:'outside']??=[]).push(c.name+(governs.get(c)?'*':''))}return o})()`
        )
      )
    );
    ok(
      'capitals in own province',
      await ev(`provinces.filter(v=>!v.power.playable).every(v=>provinceAt(v.capital)===v)`)
    );
    ok(
      'armies on legal ground at home',
      await ev(`armies.every(a=>!ground.problemAt(a)&&provinceAt(a)?.power===a.power)`),
      await ev(
        `armies.filter(a=>ground.problemAt(a)||provinceAt(a)?.power!==a.power).map(a=>a.name+' '+ground.problemAt(a))`
      )
    );
    console.log(
      'dist',
      JSON.stringify(
        await ev(
          `armies.filter(a=>!a.power.playable).map(a=>a.name+': '+DATA.cities.map(c=>[c.name,Math.round(Math.hypot(c.x-a.x,c.y-a.y))]).sort((p,q)=>p[1]-q[1])[0])`
        )
      )
    );
  }
  if (part === 'ui') {
    await ev('Object.assign(cam,wholeEmpire());clampCamera()');
    await wait(500);
    await shot('p1');
    await ev(
      `(()=>{const p=project(49.5,34.3);Object.assign(cam,{x:p.x,y:p.y,scale:minScale()*2.2});clampCamera()})()`
    );
    await wait(500);
    await shot('p2');
    const q = await ev(
      `(()=>{const b=armyBox(armies.find(a=>a.id==='parthia-1'));return{x:b.p.x,y:b.y+b.h*.6}})()`
    );
    await pg.mouse.click(q.x, q.y);
    await wait(150);
    const t = await txt('#armyCard');
    ok(
      'unknown strength only',
      t.includes('Unknown Strength') &&
        t.includes('Parthian Empire') &&
        !/Legions|Food|men|Orders|march/i.test(t),
      t
    );
    await shot('p3');
    await ev(`(()=>{Object.assign(cam,{x:army.x,y:army.y,scale:minScale()*7});clampCamera()})()`);
    await wait(500);
    await shot('p4');
    const x0 = await ev('JSON.stringify([army.x,army.y])');
    await pg.mouse.click(900, 600, { button: 'right' });
    ok('cannot order them', (await ev('army.stops.length')) === 0);
    await ev('select({province:provinces.find(v=>v.name==="Persis")})');
    ok(
      'province card hides stores',
      (await txt('#provinceCard')).split('Unknown').length === 2,
      await txt('#provinceCard')
    );
    for (let i = 0; i < 9; i++) await ev('advanceTurn()');
    ok(
      'they hold and never starve',
      (await ev(`armies.filter(a=>!a.power.playable).every(a=>!a.hungry)`)) &&
        (await ev(
          `JSON.stringify([armies.find(a=>a.id==='parthia-1').x,armies.find(a=>a.id==='parthia-1').y])`
        )) === x0
    );
    await ev(`select({army:armies.find(a=>a.id==='east-IV')});orderMarch(project(44.0,33.6))`);
    ok('can march into Parthia', (await ev('army.stops.length')) > 0, await txt('#armyOrders'));
    await go('#campaign/parthia');
    ok('not playable', (await vis('#factions')) && (await pg.locator('.faction').count()) === 2);
    await pg.locator('.faction').nth(1).click();
    await wait(1800);
    await shot('p5');
    for (const w of [1100, 2560]) {
      await pg.setViewportSize({ width: w, height: w === 1100 ? 760 : 1080 });
      await ev('Object.assign(cam,wholeEmpire());clampCamera()');
      await wait(600);
      await shot('p6_' + w);
    }
  }
});

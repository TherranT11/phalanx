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
        t.includes(await ev(`characterWith(armies.find((a) => a.id === 'parthia-1')).name`)) &&
        !/Legions|Food|men\b|Orders|march/i.test(t),
      t
    );
    await shot('p3');
    await ev(`(()=>{Object.assign(cam,{x:army.x,y:army.y,scale:minScale()*7});clampCamera()})()`);
    await wait(500);
    await shot('p4');
    await pg.mouse.click(900, 600, { button: 'right' });
    ok('cannot order them', (await ev('army.stops.length')) === 0);
    await ev('select({province:provinces.find(v=>v.name==="Persis")})');
    ok(
      'province card hides stores',
      (await txt('#provinceCard')).split('Unknown').length === 2,
      await txt('#provinceCard')
    );
    await ev('UNREST.rollForRevolt = () => 0'); // a battle would hold up the turns
    for (let i = 0; i < 9; i++) await ev('advanceTurn()');
    ok('Parthian armies eat, and stay fed', await ev(`armies.filter((a) => a.power.id === "parthia").length === 6 && armies.filter((a) => a.power.id === "parthia").every((a) => !a.hungry && a.food <= SUPPLY.capacity(a))`),
      await ev('armies.filter((a) => a.power.id === "parthia").map((a) => [a.food, SUPPLY.need(a)])'));
    const goals = await ev(`(() => {
      const a = armies.find((o) => o.id === 'parthia-1'), own = provinces.filter((v) => v.power === a.power);
      const what = (g) => !g ? 'stay' : g === a.post ? 'post' : own.some((v) => v.capital === g) ? 'store' : farms.includes(g) ? 'farm' : '?';
      const out = [], was = own.map((v) => v.store), at = { x: a.x, y: a.y };
      a.food = 0; Object.assign(a, project(49.0, 37.6)); for (const v of own) v.store = 90;
      out.push(what(supplyGoal(a)));
      for (const v of own) v.store = 0;
      const [x, y] = [a.x, a.y]; Object.assign(a, project(60.5, 30.5)); out.push(what(supplyGoal(a)));
      Object.assign(a, { x, y, food: SUPPLY.capacity(a) }); out.push(what(supplyGoal(a)));
      Object.assign(a, a.post); out.push(what(supplyGoal(a)));
      own.forEach((v, i) => { v.store = was[i]; });
      return out;
    })()`);
    ok('they seek stores, then farms, then go back to their posts', goals.join() === 'store,farm,post,stay', goals);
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

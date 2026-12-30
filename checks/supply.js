/* Food: farms, requisition, harvest and starvation.
 * Parts: flow, starve, west */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  await go('#campaign/' + (part === 'west' ? 'west' : 'east'));
  const turn = async () => {
    await pg.click('#btnTurn');
  };
  const clickArmy = async (id) => {
    await ev('select()');
    const q = await ev(
      `(()=>{const b=armyBox(armies.find(a=>a.id==='${id}'));return{x:b.p.x,y:b.y+b.h*.6}})()`
    );
    await pg.mouse.click(q.x, q.y);
  };
  if (part === 'flow') {
    await shot('s1');
    ok('26 capitals, 105 farms', await ev('governs.size===26&&farms.length===105'));
    ok(
      'farms on legal ground in own province',
      await ev('farms.every(f=>!ground.problemAt(f)&&provinceAt(f)===f.province)')
    );
    await clickArmy('east-V');
    ok('no requisition in spring', !(await vis('#btnRequisition')), await txt('#armyCard'));
    await turn();
    ok('summer; ate one season', (await ev('army.food')) === 2, await txt('#notice'));
    await wait(300);
    ok('requisition offered', await vis('#btnRequisition'));
    await shot('s2');
    const f0 = await ev('army.food');
    await pg.click('#btnRequisition');
    const g = (await ev('army.food')) - f0;
    ok(
      'requisition 1-6 & strips farm',
      g >= 1 && g <= 4 && (await ev('farms.filter(f=>f.stripped).length')) === 1,
      await txt('#notice')
    );
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok(
      'refresh keeps food and stripped farm',
      (await ev(`armies.find(a=>a.id==='east-V').food`)) === f0 + g &&
        (await ev('farms.filter(f=>f.stripped).length')) === 1
    );
    const fp = await ev(`farmBox(farms.find(f=>f.stripped)).p`);
    await pg.mouse.click(fp.x, fp.y);
    ok('stripped farm card', (await txt('#farmCard')).includes('Stripped'), await txt('#farmCard'));
    const f2 = await ev(
      `(()=>{const a=armies.find(a=>a.id==='east-II');const f=SUPPLY.farmsNear(a,farms).find(f=>!armiesAt(farmBox(f).p.x,farmBox(f).p.y).length&&!cityAt(farmBox(f).p.x,farmBox(f).p.y));return farmBox(f).p})()`
    );
    await pg.mouse.click(f2.x, f2.y);
    ok(
      'farm card offers army',
      (await txt('#farmTakers')).includes('Army of Thrace'),
      await txt('#farmTakers')
    );
    await shot('s3');
    const st = await ev(
      `({s:provinces.reduce((n,v)=>n+v.store,0),f:armies.reduce((n,a)=>n+a.food,0),id:farms.find(f=>f.stripped).id})`
    );
    await turn();
    const loads = await ev(`carting.loads.map(l=>l.grain)`);
    const sum = loads.reduce((a, b) => a + b, 0);
    await wait(1300);
    await shot('s4');
    const st2 = await ev(`({s:provinces.reduce((n,v)=>n+v.store,0),f:armies.reduce((n,a)=>n+a.food,0)})`);
    ok('stripped farm gave none', await ev(`!carting||!carting.loads.some(l=>l.road[0].id==='${st.id}')`));
    ok(
      'armies fed at harvest',
      await ev(`armies.filter(a=>a.power.playable&&SUPPLY.farmsNear(a,farms).length>=2).every(a=>a.food>=SUPPLY.need(a))`),
      { sum, st, st2 }
    );
    console.log(await txt('#notice'));
    await wait(2500);
    ok('wagons finish', await ev('carting===null'));
    await shot('s5');
    await turn();
    ok('fields sown again', await ev('farms.every(f=>!f.stripped)'));
    await wait(300);
    await shot('s6');
    await pg.keyboard.press('Escape');
    let q = await ev(`toScreen(DATA.cities.find(c=>c.name==='Alexandria'))`);
    await pg.mouse.click(q.x, q.y);
    ok(
      'city card',
      (await txt('#cityCard')).includes('Capital of') && (await txt('#cityStore')).includes('grain'),
      await txt('#cityCard')
    );
    await ev('select({province:provinces.find(v=>v.name==="Aegyptus")})');
    ok('province card', (await txt('#provinceCard')).includes('Alexandria'), await txt('#provinceCard'));
  }
  if (part === 'starve') {
    await clickArmy('east-IV');
    let q = await ev(`toScreen(project(41.5,32))`);
    await ev(`orderMarch(project(41.5,32))`);
    const n0 = await ev('army.stops.length');
    const seen = [];
    for (let i = 0; i < 5; i++) {
      await ev('advanceTurn()');
      seen.push(await ev('[army.food,army.hungry,army.men]'));
    }
    ok(
      'desert army starves: half speed then 10% losses',
      seen[2][1] === 1 && seen[2][2] === 20000 && seen[3][2] === 18000 && seen[4][2] === 16200,
      seen
    );
    await wait(1500);
    await shot('s7');
    const full = await ev(
      `(()=>{const r=ground.findRoute(army,project(37,36));return [ground.plan(army,r,1).length,ground.plan(army,r,.5).length]})()`
    );
    await ev('orderMarch(project(37,36))');
    ok('half speed when hungry', (await ev('army.stops.length')) === full[1] && full[1] > full[0], full);
    for (let i = 0; i < 5 && (await ev('army.stops.length')); i++) await ev('advanceTurn()');
    await ev('advanceTurn()');
    ok('recovers at Antiochia', await ev('army.hungry===0&&army.food>0'), await ev('[army.food,army.men]'));
  }
  if (part === 'west') {
    await ev('advanceTurn()');
    await clickArmy('west-VI');
    for (let i = 0; i < 4; i++) {
      const p = await ev('toScreen(army)');
      await pg.mouse.move(p.x, p.y);
      await pg.mouse.wheel(0, -150);
    }
    await wait(600);
    await shot('s8');
    await ev('advanceTurn()');
    await wait(900);
    await shot('s9');
    await ev('select();Object.assign(cam,wholeEmpire());clampCamera()');
    await wait(400);
    await shot('s10');
    const ms = await ev(
      `(()=>{const t=performance.now();for(let i=0;i<20;i++){draw();ctx.getImageData(0,0,1,1)}return (performance.now()-t)/20})()`
    );
    console.log('frame ms', ms);
    for (const w of [1100, 1280]) {
      await pg.setViewportSize({ width: w, height: 800 });
      await ev(`turn=1;notify(reportTurn([],[]));select({army:armies[0]})`);
      await wait(150);
      const r = await pg.evaluate(() =>
        ['#tools', '#notice', '#armyCard', '#legend'].map((s) => {
          const q = document.querySelector(s).getBoundingClientRect();
          return [q.left, q.right, q.top, q.bottom].map(Math.round);
        })
      );
      ok('panels clear at ' + w, r[0][1] <= r[1][0] && r[1][1] <= r[2][0] && r[2][3] <= r[3][2], r);
    }
  }
});

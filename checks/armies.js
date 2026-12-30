/* Marching: routes, orders, refusals and saving.
 * Parts: nav, ui, look */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  const at = (lon, lat) => ev(`toScreen(project(${lon},${lat}))`);
  const box = (id) =>
    ev(`(()=>{const b=armyBox(armies.find(a=>a.id==='${id}'));return{x:b.p.x,y:b.y+b.h*.6}})()`);
  if (part === 'nav') {
    await go('#campaign/east');
    ok(
      'all start on legal ground',
      await ev(`armies.every(a=>!ground.problemAt(a))`),
      await ev(`armies.filter(a=>ground.problemAt(a)).map(a=>a.id+ground.problemAt(a))`)
    );
    ok(
      'legions match cards',
      await ev(
        `CAMPAIGN.powers.filter(p=>p.playable).every(p=>armies.filter(a=>a.power===p).reduce((n,a)=>n+a.legions,0)===p.legions)`
      )
    );
    const P = {
      Constantinople: [28.6, 41.2],
      Antioch: [36.6, 36.0],
      Alexandria: [30.3, 30.9],
      London: [-0.3, 51.7],
      Paris: [2.6, 48.7],
      Milan: [9.4, 45.2],
      Rome: [12.7, 41.9],
      Sicily: [14.2, 37.5],
      Carthage: [9.9, 36.6],
      Spain: [-3.9, 40.6],
      Tangier: [-5.6, 35.5],
      Crete: [24.95, 35.15],
      Cyprus: [33.2, 35.1],
      Sardinia: [9, 40.2],
      Ireland: [-7.5, 53.2],
      Goths: [29, 47.8],
      Ctesiphon: [44, 33.3],
      Arabia: [42, 28],
      Athens: [23.6, 38.2]
    };
    for (const [f, t] of [
      ['Constantinople', 'Antioch'],
      ['Antioch', 'Alexandria'],
      ['Milan', 'Rome'],
      ['Paris', 'London'],
      ['Paris', 'Milan'],
      ['Paris', 'Spain'],
      ['Spain', 'Tangier'],
      ['Rome', 'Sicily'],
      ['Carthage', 'Alexandria'],
      ['Constantinople', 'Goths'],
      ['Antioch', 'Ctesiphon'],
      ['Constantinople', 'Athens'],
      ['Ctesiphon', 'Arabia'],
      ['Antioch', 'Cyprus'],
      ['Athens', 'Crete'],
      ['Rome', 'Sardinia'],
      ['London', 'Ireland'],
      ['Sicily', 'Carthage']
    ]) {
      const r = await ev(
        `(()=>{const a=project(...${JSON.stringify(P[f])}),z=project(...${JSON.stringify(P[t])});const e=[ground.problemAt(a),ground.problemAt(z)];const t0=performance.now();const r=ground.findRoute(a,z);const ms=Math.round(performance.now()-t0);if(!r)return{no:1,ms,e};const st=ground.plan(a,r);const end=st.at(-1).at;return{seasons:st.length,ms,e,arrives:Math.hypot(end.x-z.x,end.y-z.y)<.01,legal:st.every(q=>!ground.problemAt(q.at))}})()`
      );
      const sea = t === 'Cyprus';
      ok(f + ' -> ' + t, sea ? r.no : r.arrives && r.legal && !r.e[0] && !r.e[1], r);
    }
    const fuzz = await ev(
      `(()=>{let n=0,bad=[],slow=0,none=0;let s=5;const R=()=>(s=s*16807%2147483647)/2147483647;const pick=()=>{for(;;){const p=project(-9+R()*50,24+R()*32);if(!ground.problemAt(p))return p}};for(let i=0;i<150;i++){const a=pick(),z=pick(),t=performance.now(),r=ground.findRoute(a,z);slow=Math.max(slow,performance.now()-t);if(!r){none++;continue}n++;const st=ground.plan(a,r),e=st.at(-1)?.at||a;if(st.some(q=>ground.problemAt(q.at))||Math.hypot(e.x-z.x,e.y-z.y)>.01)bad.push([a,z])}return{n,none,bad:bad.length,slowest:Math.round(slow)}})()`
    );
    ok('150 random marches end legally at target', fuzz.bad === 0 && fuzz.n > 80, fuzz);
  }
  if (part === 'ui') {
    await go('#factions');
    await pg.locator('.faction').nth(1).click();
    await wait(2300);
    await ev('for (const t of TRIBES) for (const p of CAMPAIGN.powers) if (p.playable) setLevel(t, p, 3)');
    await shot('a1');
    let q = await box('east-IV');
    await pg.mouse.click(q.x, q.y);
    ok('select own', (await txt('#armyName')) === 'Army of the East', await txt('#armyCard'));
    const p0 = await ev(`({x:army.x,y:army.y})`);
    let p = await at(31.2, 39.2);
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    await wait(150);
    ok('order', (await ev('army.stops.length')) > 0 && (await vis('#btnHalt')), await txt('#armyOrders'));
    await shot('a2');
    const n = await ev('army.stops.length');
    await pg.click('#btnTurn');
    ok(
      'date & moved',
      (await txt('#date')) === 'Summer, 395 AD' &&
        (await ev(`army.x!==${p0.x}`)) &&
        (await ev('army.stops.length')) === n - 1,
      await txt('#armyOrders')
    );
    await wait(500);
    await shot('a3');
    await wait(900);
    const s1 = await ev(`armies.map(a=>[a.x,a.y,a.stops.length])`);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    await ev('COURT.RULES.ordersByCourier = false');
    ok(
      'refresh keeps armies, orders, date',
      JSON.stringify(await ev(`armies.map(a=>[a.x,a.y,a.stops.length])`)) === JSON.stringify(s1) &&
        (await txt('#date')) === 'Summer, 395 AD'
    );
    q = await box('east-IV');
    await pg.mouse.click(q.x, q.y);
    const route = () => ev('JSON.stringify(army.route)');
    const r0 = await route();
    const pk = await ev(`toScreen({x:peaks[90].x,y:peaks[90].y})`);
    const pv = await ev(
      `(()=>{const m=peaks.map(k=>({k,p:toScreen(k)})).find(o=>o.p.x>300&&o.p.x<1100&&o.p.y>150&&o.p.y<700&&!armiesAt(o.p.x,o.p.y).length);return m.p})()`
    );
    await pg.mouse.click(pv.x, pv.y, { button: 'right' });
    ok(
      'mountain refused',
      (await txt('#armyHint')).includes('mountains') && (await route()) === r0,
      await txt('#armyHint')
    );
    p = await at(20, 34.5);
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    ok('sea refused', (await txt('#armyHint')).includes('water') && (await route()) === r0);
    p = await at(33.0, 35.05);
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    ok('island refused', (await txt('#armyHint')).includes('ships'), await txt('#armyHint'));
    if (await vis('#btnHalt')) await pg.click('#btnHalt');
    ok(
      'cancel',
      (await ev('army.stops.length')) === 0 &&
        !(await vis('#btnHalt')) &&
        (await txt('#armyOrders')) === 'Holding position'
    );
    const east = (p) => p;
    q = await box('west-I');
    await pg.mouse.click(q.x, q.y);
    ok(
      'other side: view only',
      (await txt('#armyName')) === 'Army of Italy' && !(await vis('#armyHint')) && !(await vis('#armyOrders'))
    );
    p = await at(12, 44);
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    ok('cannot order them', await ev('armies.every(a=>a.power===player||!a.stops.length)'));
    await pg.keyboard.press('Escape');
    ok('esc', !(await vis('#armyCard')));
    const c = await ev('cam.x');
    p = await at(33, 31.9);
    await pg.mouse.move(p.x, p.y);
    await pg.mouse.down();
    await pg.mouse.move(p.x + 80, p.y, { steps: 3 });
    await pg.mouse.up();
    ok('drag still pans', (await ev('cam.x')) < c);
    await ev(`(()=>{const [a,b]=armies.filter(a=>a.power===player);b.x=a.x;b.y=a.y;needsDraw=true})()`);
    q = await box('east-I');
    await pg.mouse.click(q.x, q.y);
    const m = await txt('#armyName');
    await pg.mouse.click(q.x, q.y);
    ok('stacked armies cycle', m !== (await txt('#armyName')));
    await pg.goBack();
    await wait(400);
    await pg.locator('.faction').nth(1).click();
    await wait(500);
    ok(
      'choosing again restarts',
      (await txt('#date')) === 'Spring, 395 AD' &&
        (await ev(`Math.abs(armies.find(a=>a.id==='east-IV').x-${p0.x})<.01`))
    );
  }
  if (part === 'look') {
    await go('#campaign/west');
    await shot('a4');
    let q = await box('west-I');
    await pg.mouse.click(q.x, q.y);
    let p = await at(-1, 48.2);
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    for (let i = 0; i < 5; i++) {
      p = await at(8, 46.5);
      await pg.mouse.move(p.x, p.y);
      await pg.mouse.wheel(0, -120);
    }
    await wait(700);
    await shot('a5');
    await ev('Object.assign(cam,wholeEmpire());clampCamera()');
    await wait(500);
    await shot('a6');
  }
});

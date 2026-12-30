/* Characters, travel and ageing, and Parthian farms.
 * Parts: people, west, farms */
const check = require('./helper');

check(async ({ part, pg, ok, ev, vis, txt, wait, shot, go }) => {
  const city = (n) => ev(`toScreen(DATA.cities.find(c=>c.name==='${n}'))`);
  if (part === 'people') {
    await go('#campaign/east');
    await pg.click('#topBar nav >> text=Characters');
    const t = await txt('#sheets');
    ok(
      'Arcadius sheet',
      [
        'Arcadius',
        'Emperor',
        'Constantinopolis',
        'Paranoid',
        'Youth',
        '18 years old. Young Adult in 8 turns.',
        '14 / 20',
        '2 / 10',
        '9 / 20',
        'Aelia Eudoxia',
        'Action 1 | None',
        'Action 2 | None'
      ].every((x) => t.includes(x)),
      t
    );
    ok('one box', (await pg.locator('.sheet').count()) === 1);
    await shot('c1');
    await pg.click('.sheet .btn');
    await wait(1000);
    ok('go to on map', (await vis('#characterCard')) && (await vis('#tools')), await txt('#characterCard'));
    ok('no sprite in city', await ev('!onRoad(characters[0])'));
    await shot('c2');
    await ev(`Object.assign(cam,{scale:minScale()*1.5});clampCamera()`);
    let p = await city('Antiochia');
    await pg.mouse.click(p.x, p.y, { button: 'right' });
    await wait(100);
    ok(
      'travel ordered',
      (await txt('#characterAction')).startsWith('Travel to Antiochia'),
      await txt('#characterAction')
    );
    const n = await ev('character.stops.length');
    await pg.click('#btnTurn');
    await wait(1500);
    ok(
      'leaves city; sprite shows',
      (await ev('onRoad(characters[0])&&!characters[0].city')) && n > 1,
      await txt('#characterPlace')
    );
    await shot('c3');
    const s0 = await ev(
      'JSON.stringify([character.x,character.y,character.stops.length,character.bound.name])'
    );
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    ok(
      'refresh keeps journey',
      (await ev('(c=>JSON.stringify([c.x,c.y,c.stops.length,c.bound.name]))(characters[0])')) === s0
    );
    const q = await ev('(b=>({x:b.p.x,y:b.y+b.h*.5}))(characterBox(characters[0]))');
    await pg.mouse.click(q.x, q.y);
    ok('click sprite', (await txt('#characterName')) === 'Arcadius');
    await pg.click('#btnDetails');
    ok('action shown in queue', (await txt('.slots')).includes('Travel to Antiochia'), await txt('.slots'));
    await shot('c4');
    for (let i = 1; i < n; i++) await pg.click('#btnTurn');
    ok(
      'sheet updates on arrival',
      (await txt('.sheet .facts >> nth=0')).includes('Antiochia') &&
        (await txt('.slots')).includes('Action 1 | None')
    );
    await pg.click('#topBar nav >> text=Map');
    await wait(1400);
    ok('sprite gone in city', await ev('!onRoad(characters[0])'));
    p = await city('Antiochia');
    await ev(`select({city:DATA.cities.find(c=>c.name==='Antiochia')})`);
    ok('city card lists him', (await txt('#cityPeople')) === 'Emperor Arcadius');
    await pg.click('#cityPeople button');
    await ev(`orderTravel(project(20,34.5))`);
    ok('sea refused', (await txt('#characterHint')).includes('water'), await txt('#characterHint'));
    await ev(`orderTravel(null,{city:DATA.cities.find(c=>c.name==='Constantinopolis')})`);
    const m = await ev('character.stops.length');
    await pg.click('#btnStay');
    ok('cancel', await ev('character.stops.length===0'));
    await ev(`orderTravel(null,{city:DATA.cities.find(c=>c.name==='Constantinopolis')})`);
    for (let i = 0; i < m; i++) await ev('advanceTurn()');
    ok('home to Constantinople', (await ev(`characters[0].city?.name`)) === 'Constantinopolis', m);
    const ages = await ev(
      `[0,7,8,47,48,127,128,167,168,400].map(t=>{const a=PEOPLE.ageOf(PEOPLE.PEOPLE[0],t);return t+':'+a.years+' '+a.name+' '+a.stage+'/6 next '+a.turnsToNext})`
    );
    ok(
      'ages',
      ages[1].includes('Youth') &&
        ages[2].includes('Young Adult') &&
        ages[4].includes('Middle') &&
        ages[5].includes('Middle') &&
        ages[6].includes('Elderly') &&
        ages[8].includes('Infirm') &&
        ages[9].includes('6/6'),
      ages
    );
    const all = await ev(
      `(()=>{const h=DATA.cities.find(c=>c.name==='Constantinopolis'),bad=[],none=[];for(const c of DATA.cities){if(c===h)continue;const r=ground.findRoute(h,c);if(!r){none.push(c.name);continue}const st=ground.plan(h,r,1,true),e=st.at(-1).at;if(Math.hypot(e.x-c.x,e.y-c.y)>.01||st.length>12)bad.push(c.name+st.length)}return{bad,none}})()`
    );
    ok('every reachable city can be entered', !all.bad.length, all);
  }
  if (part === 'west') {
    await go('#campaign/west');
    await pg.click('#topBar nav >> text=Characters');
    ok(
      'Honorius',
      (await txt('#sheets')).includes('Honorius') &&
        (await txt('#sheets')).includes('Mediolanum') &&
        !(await txt('#sheets')).includes('Arcadius')
    );
    for (const [w, h] of [
      [1100, 640],
      [1920, 1000]
    ]) {
      await pg.setViewportSize({ width: w, height: h });
      const r = await pg.evaluate(() => {
        const p = document.querySelector('#page'),
          s = document.querySelector('.sheet').getBoundingClientRect();
        return {
          sw: p.scrollWidth - p.clientWidth,
          scrolls: p.scrollHeight >= p.clientHeight,
          right: s.right,
          over: [...document.querySelectorAll('.sheet *')].filter(
            (e) => e.getBoundingClientRect().right > s.right
          ).length
        };
      });
      ok('sheet fits ' + w, r.sw === 0 && !r.over, r);
    }
    await pg.click('#topBar nav >> text=Court');
    ok('other tabs still empty', (await vis('#pageEmpty')) && !(await vis('#sheets')));
  }
  if (part === 'farms') {
    await go('#campaign/east');
    ok(
      '100 farms legal, own province',
      await ev('farms.every(f=>!ground.problemAt(f)&&provinceAt(f)===f.province)'),
      await ev(
        'farms.filter(f=>ground.problemAt(f)||provinceAt(f)!==f.province).map(f=>f.id+ground.problemAt(f))'
      )
    );
    console.log(
      await ev('farms.length'),
      JSON.stringify(
        await ev(
          `farms.filter(f=>!f.province.power.playable).flatMap(f=>[...farms,...DATA.cities,...armies].filter(o=>o!==f&&Math.hypot(o.x-f.x,o.y-f.y)<20).map(o=>f.id+'~'+(o.name||o.id)))`
        )
      )
    );
    ok(
      'all reach their capital',
      await ev('farms.filter(f=>!f.province.power.playable).every(f=>ground.findRoute(f,f.province.capital))')
    );
    await ev(
      `advanceTurn();(()=>{const a=armies.find(a=>a.id==='east-IV');Object.assign(a,project(44.9,32.8));a.food=1;select({army:a});Object.assign(cam,{...project(48,34),scale:minScale()*2.4});const p=project(48,34);cam.x=p.x;cam.y=p.y;clampCamera()})()`
    );
    await wait(500);
    ok('can strip Parthian farms', await vis('#btnRequisition'), await txt('#armySources'));
    await shot('c5');
    await pg.click('#btnRequisition');
    ok('took grain', (await ev('army.food')) > 1, await txt('#notice'));
    await ev('advanceTurn()');
    await wait(900);
    await shot('c6');
    ok(
      'enemy harvest does not feed you',
      (await ev(`carting===null||carting.loads.filter(l=>l.hidden).length>0`)) &&
        (await ev('army.food')) <= 8,
      await txt('#notice')
    );
    await ev(`select({farm:farms.find(f=>f.id==='Media-0')})`);
    console.log(await txt('#farmCard'));
    await ev(`select({province:provinces.find(v=>v.name==='Media')})`);
    ok('store still hidden', (await txt('#provinceCard')).includes('Unknown'), await txt('#provinceCard'));
  }
});

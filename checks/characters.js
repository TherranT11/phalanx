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
        'Wealth | 4 |',
        '4 of 4. Nobody can hold more',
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
    ok('city card lists him', (await txt('#cityPeople')).startsWith('Emperor Arcadius'));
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
        !(await txt('.roster')).includes('Arcadius')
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
  if (part === 'titles') {
    await go('#campaign/east');
    const deal = () => ev(`characters.map((c) => [c.id, c.sex, c.years, c.power.id, c.office, c.title, c.province?.name, c.city?.name, c.army?.id, c.command, c.influence, c.wealth])`);
    const all = await deal();
    const women = all.filter((c) => c[1] === 'f');
    ok('92 people, men and women, all ages', all.length === 92 && women.length >= 10 && all.some((c) => c[2] < 10) && all.some((c) => c[2] > 70), women.length);
    ok('wealth is 1 to 4', all.every((c) => c[11] >= 1 && c[11] <= 4));
    const list = await ev('PEOPLE.OFFICES.map((o) => o.id)');
    ok('all titles exist', list.join() === 'emperor,heir,pretender,magister,prefect,aerarii,domina,legate,governor,ruler,captain,rebel');
    ok('heir and pretender titles', await ev(`(() => { const o = { name: 'x', power: CAMPAIGN.powers[0] }; PEOPLE.appoint(o, 'heir'); return o.title; })()`) === 'Heir to the Western Roman Empire');
    // Many deals of the titles: the rules must hold in every one
    const seen = new Set();
    const bad = [];
    for (let i = 0; i < 25; i++) {
      await ev(`sessionStorage.clear(); loadCampaign()`);
      const people = await deal();
      for (const [side, govs] of [['west', 9], ['east', 8]]) {
        const of = (id) => people.filter((c) => c[3] === side && c[4] === id);
        const want = { emperor: 1, magister: 1, prefect: 1, aerarii: 1, domina: 1, legate: 5, governor: govs, heir: 0, pretender: 0 };
        for (const [id, n] of Object.entries(want)) if (of(id).length !== n) bad.push([side, id, of(id).length]);
        if (new Set(of('governor').map((c) => c[6])).size !== govs) bad.push('provinces');
        if (new Set([...of('legate'), ...of('magister')].map((c) => c[8])).size !== 6) bad.push('armies');
        seen.add(side + of('magister')[0][0]);
        seen.add(side + of('domina')[0][0]);
      }
      const persian = people.filter((c) => c[3] === 'parthia');
      const generals = persian.filter((c) => c[4] === 'legate');
      const satraps = persian.filter((c) => c[4] === 'governor');
      if (new Set(generals.map((c) => c[8])).size !== 6 || new Set(satraps.map((c) => c[6])).size !== satraps.length || generals.length + satraps.length !== persian.filter((c) => c[4]).length) bad.push('parthia');
      if (!(await ev(`provinces.every((v) => governorOf(v)) && armies.every((a) => characterWith(a))`))) bad.push('vacant');
      if (people.some((c) => c[4] !== 'ruler' && (c[4] === 'domina') !== (c[1] === 'f' && Boolean(c[4])))) bad.push('sex');
      if (people.some((c) => c[4] && c[4] !== 'emperor' && c[2] < 16)) bad.push('child');
      if (people.some((c) => c[4] === 'governor' && !c[7])) bad.push('post');
    }
    ok('titles follow the rules every time', !bad.length, bad.slice(0, 5));
    ok('and vary from game to game', seen.size > 5, [...seen]);
    const before = JSON.stringify(await ev('(changed(), 1)') && await deal());
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(600);
    ok('refresh keeps titles', JSON.stringify(await deal()) === before);
    await pg.click('#topBar nav >> text=Characters');
    ok('title and lineage have columns', (await pg.locator('.roster th').allInnerTexts()).join() === 'Name,Title,Lineage,Location,Age,Command,Influence,Wealth' && !(await pg.locator('.roster button small').count()));
    const rowOf = (name) => pg.locator('.roster tr', { has: pg.locator(`button:text-is("${name}")`) }).innerText();
    ok('each with their own', /Goth|Barbarian/.test(await rowOf('Gainas')) && /Half Roman/.test(await rowOf('Aelia Eudoxia')) && /\tRoman/.test(await rowOf('Rufinus')), await rowOf('Gainas'));
    ok('list shows your side', (await pg.locator('.roster button').count()) === 27 && (await pg.locator('.sheet').count()) === 1);
    await shot('c7');
    await pg.click('.roster tr:has-text("Aelia Eudoxia")');
    const sheet = await txt('.sheet');
    ok('choosing opens their box', sheet.startsWith('Aelia Eudoxia | Domina') && sheet.includes('Spouse | Arcadius') && sheet.includes('Female'), sheet);
    await shot('c8');
    await pg.click('.sheet .btn');
    await wait(900);
    ok('goes to them on the map', (await txt('#characterName')) === 'Aelia Eudoxia');
    await shot('c9');
    await ev(`(() => { const at = (id, lon, lat) => Object.assign(characters.find((c) => c.id === id), { city: null, army: null, ...project(lon, lat) }); at('eudoxia', 31, 40); at('rufinus', 32.2, 40); at('arcadius', 33.4, 40); Object.assign(cam, { ...project(32, 40), scale: minScale() * 6 }); clampCamera(); needsDraw = true; })()`);
    await wait(400);
    await shot('c10');
    for (const w of [1100, 1300]) {
      await pg.setViewportSize({ width: w, height: 700 });
      await pg.click('#topBar nav >> text=Characters');
      const r = await pg.evaluate(() => { const p = document.querySelector('#page'), a = document.querySelector('.roster').getBoundingClientRect(), b = document.querySelector('.sheet').getBoundingClientRect(); return [p.scrollWidth - p.clientWidth, Math.round(a.right), Math.round(b.left), Math.round(b.right)]; });
      ok('page fits at ' + w, r[0] === 0 && r[1] <= r[2] && r[3] <= w, r);
    }
    await shot('c11');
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

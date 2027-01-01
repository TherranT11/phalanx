// Choosing an era, the map and people of 300 BC, and the map of 1789.
const check = require('./helper');

check(async ({ begin, part, pg, ev, ok, vis, txt, wait, shot, go }) => {
  if (part === 'map') {
    for (const id of ['rome', 'carthage']) {
      await go('#campaign/' + id);
      const bad = await ev(`(() => {
        const out = [];
        for (const v of provinces) {
          if (!v.power) out.push(v.name + ' belongs to nobody');
          else if (!v.capital) out.push(v.name + ' has no capital');
          else if (provinceAt(v.capital) !== v) out.push(v.name + ' capital lies in ' + provinceAt(v.capital)?.name);
          for (const f of farmsOf(v)) {
            if (provinceAt(f) !== v) out.push(f.id + ' lies in ' + provinceAt(f)?.name);
            if (ground.problemAt(f)) out.push(f.id + ': ' + ground.problemAt(f));
          }
        }
        for (const a of armies) {
          const here = provinceAt(a);
          if (here?.power !== a.power) out.push(a.name + ' stands in ' + here?.name);
          if (ground.problemAt(a)) out.push(a.name + ': ' + ground.problemAt(a));
          if (!hasCommand(a)) out.push(a.name + ' has no commander');
        }
        for (const t of TRIBES) {
          const seat = DATA.cities.find((c) => c.name === t.seat[0]);
          if (provinceAt(seat)?.power !== t) out.push(t.name + ' seat lies in ' + provinceAt(seat)?.name);
          for (const p of EMPIRES) {
            const { level, near } = t.relations[p.id];
            if (near.some((n) => provinceNamed(n)?.power !== p)) out.push(t.name + ' near ' + near);
            if ([0, 1, 5].includes(level) && !near.length) out.push(t.name + ' has no province to raid or settle in');
          }
        }
        for (const c of DATA.cities) if (!provinceAt(c)) out.push(c.name + ' is at sea or in no land');
        for (const p of CAMPAIGN.powers) if (armies.filter((a) => a.power === p).reduce((n, a) => n + a.legions, 0) !== p.legions) out.push(p.name + ' legions do not add up');
        const names = DATA.cities.map((c) => c.name);
        out.push(...names.filter((n, i) => names.indexOf(n) !== i));
        for (const c of characters) for (const [who] of c.relationships) if (!person(who) && !/deceased/.test(who)) out.push(c.name + ' is kin to nobody called ' + who);
        return out;
      })()`);
      ok(id + ': everything is where it should be', !bad.length, bad);
    }
    await go('#campaign/rome');
    const reach = await ev(`(() => {
      const from = armies.find((a) => a.power === player);
      const at = (n) => DATA.cities.find((c) => c.name === n);
      return ['Capua', 'Taras', 'Mediolanon', 'Rhegium', 'Syrakousai', 'Lilybaeum', 'Carthago', 'Caralis'].filter((n) => ground.findRoute(from, at(n)));
    })()`);
    const seasons = await ev(`(() => {
      const from = armies.find((a) => a.power === player);
      return ['Lilybaeum', 'Carthago'].map((n) => ground.plan(from, ground.findRoute(from, DATA.cities.find((c) => c.name === n))).length);
    })()`);
    ok('Sicily is a season or more away, and Spain the long way round', seasons[0] < seasons[1] / 2, seasons);
    ok('Rome can walk to Sicily by the strait, and to Carthage by way of Spain, but not to Sardinia', reach.join() === 'Capua,Taras,Mediolanon,Rhegium,Syrakousai,Lilybaeum,Carthago', reach);
  }

  if (part === 'nations') {
    await go('#eras');
    await pg.click('.era:has-text("Age of Revolution")');
    await wait(1500);
    ok('asks for a nation', (await txt('#chooser h1')) === 'Choose Your Nation' && !(await vis('#chosen')));
    ok('one card each, the great powers first', (await pg.locator('.nation').count()) === (await ev('CAMPAIGN.powers.length')) &&
      (await pg.$$eval('.nations:first-of-type .name', (l) => l.map((e) => e.textContent).join())) === 'Kingdom of France,Great Britain and Ireland,Kingdom of Spain,Habsburg Monarchy,Kingdom of Prussia,Russian Empire,Ottoman Empire');
    await shot('e-nations');
    await pg.click('.nation:has-text("Kingdom of France")');
    await wait(2300);
    ok('opens in 1789', (await txt('#date')) === 'Spring, 1789' && (await txt('.names')).includes('Louis XVI'), [await txt('#date'), await txt('.names')]);
    ok('with nothing on show that needs a game', !(await vis('#btnTurn')) && !(await vis('#topBar nav')) && !(await vis('#hand')) && !(await vis('#crisis')) && !(await vis('#treasuryBox')));
    await shot('e-france');
    const bad = await ev(`(() => {
      const out = [];
      for (const v of provinces) {
        if (!v.power) out.push(v.name + ' belongs to nobody');
        else if (!v.capital) out.push(v.name + ' has no capital');
        else if (provinceAt(v.capital) !== v) out.push(v.name + ' capital lies in ' + provinceAt(v.capital)?.name);
        if (v.cities.length < 2) out.push(v.name + ' has ' + v.cities.length + ' cities');
        const [, lon, lat] = CAMPAIGN.regions.find((r) => r[0] === v.name);
        if (provinceAt(project(lon, lat)) !== v) out.push(v.name + ' is named outside itself');
      }
      for (const c of DATA.cities) if (provinces.filter((v) => v.cities.includes(c)).length !== 1 || !provinceAt(c)?.cities.includes(c)) out.push(c.name + ' is not in one province');
      for (const p of CAMPAIGN.powers) if (powerAt(...p.at) !== p) out.push(p.name + ' is named outside itself');
      const twice = (list) => list.filter((n, i) => list.indexOf(n) !== i);
      out.push(...twice(DATA.cities.map((c) => c.name)), ...twice(provinces.map((v) => v.name)), ...twice(CAMPAIGN.powers.map((p) => TONES[p.tone].swatch)));
      return out;
    })()`);
    ok('every city and province is where it should be', !bad.length, bad);
    const held = await ev(`Object.fromEntries(Object.entries({ Strasbourg: 'france', Nice: 'sardinia', Brussels: 'austria', Milan: 'austria', Venice: 'venice', Breslau: 'prussia',
      Warsaw: 'poland', Danzig: 'poland', Lemberg: 'austria', Smolensk: 'russia', Kiev: 'russia', Helsingfors: 'sweden', Bergen: 'denmark', Athens: 'ottoman', Belgrade: 'ottoman', Cairo: 'egypt',
      Dublin: 'britain', Palma: 'spain', Hanover: 'hanover', Ragusa: 'ragusa' }).map(([n, id]) => [n, powerAt(DATA.cities.find((c) => c.name === n).lon, DATA.cities.find((c) => c.name === n).lat).id === id || id]).filter(([, r]) => r !== true))`);
    ok('the borders are those of 1789', !Object.keys(held).length, held);
    await ev(`select({ province: provinces.find((v) => v.name === 'Brittany') })`);
    ok('a province lists its cities', (await txt('#provinceCard')).includes('Nantes') && !(await txt('#provinceCard')).includes('Unrest'), await txt('#provinceCard'));
    await shot('e-brittany');
    await pg.click('#provinceCities button:has-text("Nantes")');
    ok('and each opens its own card', (await txt('#cityName')).toLowerCase() === 'nantes' && !(await txt('#cityCard')).includes('store'), await txt('#cityCard'));
    await pg.click('#btnWhole');
    await wait(1300);
    await shot('e-europe');
    for (const [name, lon, lat, zoom] of [['germany', 11, 50, 3.6], ['italy', 12.5, 43, 3.6], ['balkans', 25, 41, 2.6], ['baltic', 22, 57, 2.2], ['africa', 10, 33, 1.8], ['east', 42, 36, 2]]) {
      await ev(`select(), Object.assign(cam, { ...project(${lon}, ${lat}), scale: minScale() * ${zoom} }), clampCamera()`);
      await wait(700);
      await shot('e-' + name);
    }
    await go('#campaign/malta');
    ok('a nation has an address of its own', (await ev('ERA.id + game.player.id')) === 'age-of-revolutionmalta');
    await pg.click('#btnGear');
    await pg.click('#btnQuitGame');
    await wait(900);
    ok('and quitting goes back to the nations', await vis('.nation'));
  }

  if (part === 'choose') {
    await go('');
    ok('the new name', (await pg.title()) === 'ROME: Rise and Fall' && (await txt('#home h1')).replace(/ \| /, ' ').toLowerCase() === 'rome: rise and fall', await txt('#home h1'));
    await shot('e-home');
    await pg.click('#btnStart');
    await wait(700);
    ok('Start Campaign asks for an era', (await vis('#eras')) && (await txt('#eras h1')) === 'Select Era');
    const eras = await pg.$$eval('.era', (l) => l.map((e) => [e.querySelector('.name').textContent, e.querySelector('.years').textContent, e.disabled].join('|')));
    ok('five eras, two greyed out', eras.join('; ') === 'Rise of the Republic|300 BC to 146 BC|false; Fall of the Republic|146 BC to 16 AD|true; Rise of the Empire|16 AD to 300 AD|true; Fall of the Empire|300 AD to 476 AD|false; Age of Revolution|1789, a test of the map|false', eras);
    await shot('e-eras');
    await pg.locator('.era').nth(1).click({ force: true });
    await wait(300);
    ok('a greyed out era does nothing', await vis('#eras'));
    await pg.click('.era:has-text("Rise of the Republic")');
    await wait(1200);
    ok('Rome and Carthage', (await vis('#chooser')) && (await pg.$$eval('.side .name', (l) => l.map((e) => e.textContent).join())) === 'Roman Republic,Carthage');
    await shot('e-factions');
    await pg.click('#chooser a');
    await wait(700);
    ok('back to the eras', await vis('#eras'));
    await pg.click('.era:has-text("Fall of the Empire")');
    await wait(1200);
    ok('West and East', (await vis('#chooser')) && (await pg.$$eval('.side .name', (l) => l.map((e) => e.textContent).join())) === 'Western Roman Empire,Eastern Roman Empire');
    await go('#factions');
    ok('the old address still means 395 AD', (await txt('#chooserEra')).includes('Fall of the Empire'));
    await go('#choose/fall-of-the-republic');
    ok('an era that is not ready cannot be reached by its address', !(await txt('#chooserEra')).includes('Republic'));
  }

  if (part === 'rome' || part === 'carthage') {
    await go('#choose/rise-of-the-republic');
    await begin(part === 'rome' ? 'Marcus Valerius Corvus' : 'Hanno');
    await wait(2300);
    ok('opens in 300 BC', (await txt('#date')) === 'Spring, 300 BC', await txt('#date'));
    await shot('e-' + part);
    const seen = [];
    for (const tab of ['characters', 'treasury', 'diplomacy', 'court']) {
      await ev(`showTab('${tab}')`);
      await wait(250);
      seen.push(await txt('body'));
      await shot('e-' + part + '-' + tab);
    }
    const wrong = seen.join(' ').match(/Emperor|Empire|Augusta|Magister Militum|Praetorian|Aerarii|Foederati|undefined|Stilicho| AD\b/gi);
    ok('nothing named after the Empire', !wrong, wrong);
    ok('titles of its own', (await ev('rulerOf(player).title')) === (part === 'rome' ? 'Consul' : 'Suffete'));
    await ev(`showTab('map'); select({ army: armies.find((a) => a.power === player) })`);
    await wait(300);
    await shot('e-' + part + '-army');
    const dates = [];
    for (let i = 0; i < 5; i++) {
      dates.push(await ev(`(() => { advanceTurn(); while (nextPetition()) answerPetition(nextPetition(), false); while (nextRequest()) answerRequest(nextRequest(), 1); return document.getElementById('date').textContent; })()`));
    }
    ok('years count down', dates.join() === 'Summer, 300 BC,Autumn, 300 BC,Winter, 300 BC,Spring, 299 BC,Summer, 299 BC', dates);
    ok('and there was no year 0', (await ev('[dateOf(299 * 4), dateOf(300 * 4)].join()')) === 'Spring, 1 BC,Spring, 1 AD');
    const next = await ev(`(() => {
      const c = rulerOf(player);
      characters.splice(characters.indexOf(c), 1);
      const best = characters.filter((o) => o.power === player && o.sex === 'm' && o.office !== 'emperor' && !o.army && !o.termEnds && PEOPLE.suits(o, PEOPLE.officeNamed('emperor'), game.turn)).sort((a, b) => (b.career === 'senator') - (a.career === 'senator') || PEOPLE.readyToRule(b) - PEOPLE.readyToRule(a) || b.influence - a.influence)[0];
      return succeed(player) === best && best.title;
    })()`);
    ok('when one dies the Senate chooses the most influential man at home who is ready for it', next === (part === 'rome' ? 'Consul' : 'Suffete'), next);
  }

  if (part === 'saves') {
    await go('#campaign/rome');
    ok('saved', await ev('advanceTurn(), !saveGame()'));
    const saved = await ev('JSON.stringify(snapshot())');
    await pg.evaluate(() => { window.location.hash = 'campaign/west'; });
    await wait(1800);
    ok('another era, another map', (await txt('#date')) === 'Spring, 395 AD' && (await ev('ERA.id')) === 'fall-of-the-empire');
    ok('listed under its own name and date', (await ev('titleOfSave(savedGames()[0])')) === 'Roman Republic, Summer, 300 BC');
    await ev('loadGame(savedGames()[0]), 1').catch(() => {}); // the page loads again under it
    await wait(2000);
    ok('loads across eras, exactly', (await txt('#date')) === 'Summer, 300 BC' && (await ev('JSON.stringify(snapshot())')) === saved, await txt('#date'));
  }
});

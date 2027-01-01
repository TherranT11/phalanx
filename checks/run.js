/*
 * Checks the whole game in a real browser. Needs Playwright:
 *   node checks/run.js            (SHOTS=folder to keep screenshots as well)
 */
const path = require('path');
const { chromium } = require('playwright');

const PAGE = 'file://' + path.join(__dirname, '..', 'index.html');
let passed = 0;
let failed = 0;
function check(what, good, seen) {
  if (good) passed++;
  else failed++;
  console.log((good ? 'PASS ' : 'FAIL ') + what + (good || seen === undefined ? '' : ': ' + JSON.stringify(seen)));
}

(async () => {
  const browser = await chromium.launch();
  const helping = [0, 1, 2].map(() => chromium.launch());
  const page = await browser.newPage({ viewport: { width: 1500, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // Fonts come from the web, and may be out of reach here
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.setDefaultTimeout(5000);
  /** What can be done with a page. */
  const handle = (page) => {
    const shot = (name) => (process.env.SHOTS ? page.waitForTimeout(900).then(() => page.screenshot({ path: path.join(process.env.SHOTS, name + '.png') })) : null);
    const texts = (selector) => page.locator(selector).allInnerTexts();
    const arrive = (screen) => page.waitForFunction((s) => window.GAME.game.screen === s, screen);
    const ask = (f, arg) => page.evaluate(f, arg);

    /** On to the next season. If the army you serve in fights, its staff does it for you. */
    async function advance() {
      await page.click('#btnAdvance');
      await battles();
      // France may have something to decide, which the checks stay out of
      for (;;) {
        await page.waitForTimeout(20); // one window opens a moment after another has closed
        const open = await page.evaluate(() => {
          const G = window.GAME;
          const [news] = G.game.life.news;
          if (!document.getElementById('newsWindow').open || !news) return '';
          return news.options ? 'choice' : G.REVOLUTION.events.some((e) => e.title === news.title) ? 'result' : '';
        });
        if (!open) return;
        await page.click(open === 'choice' ? '#newsOptions .option:enabled >> nth=-1' : '#btnNewsYes');
      }
    }
    async function battles() {
      if (!(await page.isVisible('#battleWindow'))) return;
      if (await page.isVisible('#btnStaff')) {
        await page.click('#btnStaff');
        await page.click('#btnBattleOver');
      }
      // and reports of battles in your nation
      while (await page.isVisible('#battleWindow')) {
        await page.click('#btnResult');
        await page.click('#btnBattleOver');
      }
    }
    const actions = () => page.innerText('#actions');
    return { shot, texts, arrive, ask, advance, actions };
  };
  const { shot, texts, arrive, ask, advance, actions } = handle(page);

  try {
    // The long ones, which need nothing but the rules, each in a page of their own at the same time
    // and shared between three browsers, as pages of one take turns. Whichever is free takes the next
    const queue = [];
    const aside = (f) => new Promise((resolve, reject) => { queue.push({ f, resolve, reject }); });
    const serve = async (launching) => {
      const helper = await launching;
      while (queue.length) {
        const { f, resolve, reject } = queue.shift();
        try {
          const own = await helper.newPage({ viewport: { width: 1500, height: 900 } });
          own.on('pageerror', (e) => errors.push(e.message));
          own.setDefaultTimeout(5000);
          await own.goto(PAGE, { waitUntil: 'domcontentloaded' });
          await own.evaluate(() => { window.GAME.REVOLUTION.votes.luck = 0; }); // so that France decides as it did
          resolve(await f(own));
          await own.close();
        } catch (e) { reject(e); }
      }
    };
    // In two parts, as this is the longest: everything but lives of fighting, and those
    const army = (part) => aside((own) => own.evaluate((fights) => {
        const G = window.GAME;
        const { game } = G;
        const begin = (key) => {
          game.you = G.personByKey(key);
          game.nation = game.you.nation;
          game.turn = 0;
          G.setLife(G.newLife(game.you));
        };
        const out = { places: {}, lost: [], noSuperior: [], odd: [] };
        for (const p of G.people.filter((q) => q.standing.id === 'officers')) {
          begin(G.keyOf(p));
          const { ladder, rank } = game.life;
          out.places[p.position] = ladder + ' ' + rank;
          if (!G.superiors().length) out.noSuperior.push(p.name);
          if (!(game.life.men > 0 && game.life.command > 0 && G.promotionChance() >= 5 && G.promotionChance() <= 90)) out.odd.push(p.name);
        }
        const names = new Set(G.provinces.map((v) => v.name));
        for (const f of G.OFFICERS.fronts) {
          for (const n of f.in) if (!names.has(n)) out.lost.push(n);
          for (const n of f.sides) if (!G.nationNamed(n)) out.lost.push(n);
        }

        // A thousand lives of fighting, to see that the odds are what the tab says
        begin('austria/Joseph Radetzky'); // at Temesvár, where the war is
        const tally = { dead: 0, wounded: 0, won: 0, said: G.victoryChance(), lives: 1000 };
        for (let i = 0; i < tally.lives; i++) {
          G.setLife(G.newLife(game.you));
          const { command } = game.life;
          if (!G.act('danger')) break;
          if (game.life.dead) tally.dead++;
          else {
            if (game.life.command > command) tally.won++;
            if (game.life.wounded) tally.wounded++;
          }
        }
        out.tally = tally;

        // Napoleon's way up, asking a general every season he can
        // With no armies about, whose wars are checked elsewhere, this is ten times as fast
        window.CONTENT.armies.most = { others: 0 }; // nor any new ones
        const still = Object.fromEntries(G.armies.map((a) => [a.id, { ...a.first, men: 0 }]));
        const climb = (key, seed, fights) => {
          begin(key);
          game.life.luck = 'check' + seed;
          game.life.armies = still;
          const post = game.you.home;
          for (let turn = 0; turn < 16 && !game.life.dead; turn++) {
            game.life.at = post.id;
            G.act('study');
            if (game.life.men < G.fullStrength() / 2) G.act('recruit');
            // In a fighting life he wins once a year
            if (fights && turn % 4 === 2) { game.life.deeds++; game.life.command++; }
            if (G.superiors()[0]) game.life.at = G.superiors()[0].home.id;
            G.act('promotion');
            G.passSeason();
          }
          return game.life;
        };
        const seeds = Array.from({ length: 200 }, (_, i) => i);
        const mean = (fights) => seeds.reduce((n, i) => n + climb('france/Napoleone Buonaparte', i, fights).rank, 0) / seeds.length;
        if (fights) {
          const rank = mean(true);
          G.setLife(null);
          return rank;
        }
        out.climbs = [mean(false)];
        begin('france/Napoleone Buonaparte');
        out.titles = [1, 2, 3, 4, 5, 6].map((r) => G.titleAt(r));
        climb('britain/Horatio Nelson', 1);
        out.nelson = G.careerOf(game.you);
        // Setbacks cost Legacy, but never below nothing
        begin('austria/Joseph Radetzky');
        game.life.legacy = -G.legacyOf(game.you);
        const words = G.gainLegacy(-1);
        out.floor = G.legacyOf(game.you) === 0 && words === '';
        begin('france/Napoleone Buonaparte');
        out.refused = ![G.act('danger'), G.act('run', 'trade'), G.act('bid')].some(Boolean) && game.life.left === 3;
        game.life.wounded = true;
        G.passSeason();
        out.wound = game.life.left === 1 && game.life.wealth === 3;
        G.setLife(null);
        return out;
      }, part));
    const apart = {
      army: army(false),
      fighters: army(true),
      world: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const { people: own } = window.CONTENT.stats;
        const { provinces: levels, nations: usual } = window.CONTENT.unrest;
        const begin = (key, luck) => {
          game.you = G.personByKey(key);
          game.nation = game.you.nation;
          game.turn = 0;
          G.setLife({ ...G.newLife(game.you), luck });
        };
        const whole = (n, most) => Number.isInteger(n) && n >= 0 && n <= most;
        const named = G.nations.flatMap((n) => Object.keys(own[n.id]).map((name) => n.id + '/' + name));
        const names = G.provinces.map((v) => v.name);
        const out = {
          napoleon: G.statsAtFirst(G.personByKey('france/Napoleone Buonaparte')),
          unknown: named.filter((k) => !G.personByKey(k)),
          without: G.people.filter((p) => p.real && !own[p.nation.id][p.name]).map((p) => p.name),
          odd: G.everyone().filter((p) => { const s = G.statsAtFirst(p); return !whole(s.wealth, 40) || !whole(s.influence, 10) || !whole(s.command, 10); }).map((p) => p.name),
          twins: names.filter((n, i) => names.indexOf(n) !== i),
          lost: [...Object.keys(levels), ...G.timeline.flatMap((e) => e.unrest || [])].filter((n) => !names.includes(n)),
          blank: G.provinces.filter((v) => !whole(G.unrestAtFirst(v), 6)).map((v) => v.name),
          idle: G.nations.filter((n) => !(n.id in usual)).map((n) => n.id)
        };

        // The die, many times at each level
        begin('france/Napoleone Buonaparte', 'dice');
        const v = G.provinces.find((o) => o.name === 'Brittany');
        out.dice = [1, 2, 3, 4, 5, 6].map((level) => {
          let revolts = 0;
          for (let i = 0; i < 1200; i++) {
            game.life.revolts = {};
            game.life.unrest = { Brittany: level - 1 };
            G.raiseUnrest(v, 'check' + i);
            if (G.revoltIn(v)) {
              revolts++;
              if (G.revoltIn(v) !== level * 10000 || G.unrestIn(v) !== 0) return 'wrong size';
            } else if (G.unrestIn(v) !== level) return 'not raised';
          }
          return revolts / 1200;
        });
        // A revolt is not stirred further, an officer's win shrinks it, and so does time
        game.life.revolts = { Brittany: 40000 };
        G.raiseUnrest(v, 'again');
        G.beatRevolt(v);
        out.beaten = G.revoltIn(v);
        game.life.revolts = { Brittany: 10000 };
        game.life.log = [];
        G.passSeason();
        out.over = G.revoltIn(v) === 0 && game.life.log.some((e) => /The revolt (in Brittany )?is over\.$/.test(e.text) && e.nation === 'france');

        // How restless the world is over four years
        const runs = 60;
        out.revolts = 0;
        out.french = 0;
        for (let i = 0; i < runs; i++) {
          begin('france/Napoleone Buonaparte', 'world' + i);
          for (let t = 0; t < 15; t++) G.passSeason();
          const all = game.life.log.filter((e) => /rise in revolt/.test(e.text));
          out.revolts += all.length / runs;
          out.french += all.filter((e) => e.nation === 'france').length / runs;
        }
        G.setLife(null);
        return out;
      })),
      standing: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const { armies: text, looks } = window.CONTENT.armies;
        const begin = (key) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife(G.newLife(game.you)); };
        begin('france/Napoleone Buonaparte');
        const name = (a) => a.nation.id + ' ' + a.name;
        const led = (who) => { const a = G.armyOf(G.personByKey(who)); return a && a.name + (G.leaderOf(a).name === who.split('/')[1] ? ' led' : '') + ' ' + G.nearestCity(a).name; };
        const out = {
          count: G.armies.length, men: G.armies.reduce((n, a) => n + a.men, 0),
          none: G.nations.filter((n) => !text[n.id] || !looks[n.id] || !G.armies.some((a) => a.nation === n)).map((n) => n.id),
          broken: G.armies.filter((a) => !(a.men >= 1000) || !a.start || a.leaders.some(([, p]) => !p) || a.sent.some((p) => !p)).map(name),
          leaderless: G.armies.filter((a) => !G.leaderOf(a)).map(name),
          idle: G.people.filter((p) => p.standing.id === 'officers' && !G.placeOf(p).ladder.endsWith('avy') && !G.armyOf(p)).map((p) => p.name),
          sailors: G.people.filter((p) => p.standing.id === 'officers' && G.placeOf(p).ladder.endsWith('avy') && G.armyOf(p)).map((p) => p.name),
          abroad: G.armies.flatMap((a) => G.officersOf(a).filter((p) => p.nation !== a.nation)).map((p) => p.name),
          spring: [led('france/Napoleone Buonaparte'), led('austria/Ernst Gideon von Laudon'), led('russia/Alexander Suvorov')],
          twice: []
        };
        for (; game.turn < 16; game.turn++) {
          const leaders = G.armies.map(G.leaderOf).filter(Boolean);
          out.twice.push(...leaders.filter((p, i) => leaders.indexOf(p) !== i || G.diedOn(p) !== null).map((p) => p.name + game.turn));
          if (game.turn === 2) out.autumn = [led('austria/Ernst Gideon von Laudon'), led('poland/Tadeusz Kościuszko')];
        }
        game.turn = 14;
        G.setLife(G.newLife(game.you)); // a campaign that knows what France decided until then
        out.lafayette = G.armyOf(G.personByKey('france/Gilbert, Marquis of Lafayette'))?.name ?? null;
        G.setLife(null);
        return out;
      })),
      posts: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const begin = (key) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck: 'posts' }); };
        const out = { empty: [], twice: [], news: [], players: [] };
        begin('france/Christophe-Philippe Oberkampf');
        for (let t = 0; t < 15; t++) {
          G.passSeason();
          out.empty.push(...G.armies.filter((a) => !G.leaderOf(a)).map((a) => a.id + game.turn));
          const leaders = G.armies.map(G.leaderOf).filter(Boolean);
          out.twice.push(...leaders.filter((p, i) => leaders.indexOf(p) !== i || G.diedOn(p) !== null).map((p) => p.name + game.turn));
        }
        out.news = game.life.log.filter((e) => /given command/.test(e.text)).map((e) => e.turn + ' ' + e.text);
        // A life kept and loaded again has the same generals
        const before = G.armies.map((a) => G.leaderOf(a).name).join();
        G.setLife(JSON.parse(JSON.stringify(game.life)));
        out.kept = before === G.armies.map((a) => G.leaderOf(a).name).join();
        // A young officer is passed over, and a general is not
        begin('france/Nicolas Saint-Aubin');
        G.passSeason();
        out.players.push(G.armyOf(game.you).name + (G.leaderOf(G.armyOf(game.you)) === game.you));
        begin('france/Nicolas Saint-Aubin');
        game.life.rank = G.OFFICERS.ladders.army.length - 1;
        out.players.push(G.careerNow());
        game.life.command = 10; // the best they have, when its general dies
        game.life.died = { 'france/Gottfried von Kessel': 0 };
        G.recount();
        G.passSeason();
        out.players.push(G.armyOf(game.you).name + (G.leaderOf(G.armyOf(game.you)) === game.you), game.life.log.some((e) => e.text === 'You are given command of the Army of Provence.'));
        G.setLife(null);
        return out;
      })),
      coast: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const box = document.createElement('canvas').getContext('2d');
        const { x0, x1, y0, y1 } = G.WORLD;
        let odd = 0;
        for (let i = 0; i < 6000; i++) {
          const p = { x: x0 + (x1 - x0) * ((i * 0.618034) % 1), y: y0 + (y1 - y0) * i / 6000 };
          if (G.isLand(p) !== box.isPointInPath(G.landPath, p.x, p.y)) odd++;
        }
        return odd;
      })),
      war: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const begin = (key, luck = 'war') => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); return G.yourArmy(); };
        const km = (a, b) => Math.round(G.far(a, b) / G.KM);
        const city = (name) => G.cities.find((c) => c.name === name);
        const out = { bad: [], km: km(city('Paris'), city('Strasbourg')) };
        // Winter halves a march, and forced marches go half as far again
        begin('france/Victor François, Duke of Broglie');
        const ranges = [0, 3].flatMap((t) => { game.turn = t; return [false, true].map((f) => Math.round(G.marchOf(f) / G.KM)); });
        out.ranges = ranges.join();
        // Borders and seas
        const mine = begin('france/Victor François, Duke of Broglie');
        const can = (army, name) => G.reach(army, city(name), 1e4 * G.KM).whole;
        out.ways = [can(mine, 'Paris'), can(mine, 'Madrid'), can(mine, 'London'), can(mine, 'Frankfurt'), can(mine, 'Palermo'), can(mine, 'Turin')].join();
        out.wars = ['france/austria', 'russia/ottoman', 'austria/ottoman', 'austria/russia'].map((p) => { const [a, b] = p.split('/').map(G.nationNamed); return G.atWar(a, b) + '' + G.allied(a, b); }).join();
        // An enemy's zone stops a march, and there is a battle whoever marched
        const seen = { zones: 0, battles: 0, walls: 0, jumps: 0 };
        const many = (n) => n.toLocaleString('en-US');
        for (let k = 0; k < 6; k++) {
          begin('france/Christophe-Philippe Oberkampf', 'war' + k);
          for (let t = 0; t < 15; t++) {
            const was = G.snapshot();
            const size = new Map(G.armies.map((a) => [a, a.men]));
            const coming = new Map(G.armies.map((a) => [a, G.columnsTo(a).reduce((m, c) => m + c.men, 0)]));
            const range = G.marchOf(false) * 1.01 + G.BATTLES.retreat * G.marchOf(false);
            G.passSeason();
            const fought = game.life.log.filter((e) => e.turn === game.turn && /^Battle/.test(e.text));
            seen.battles += fought.length;
            for (const a of G.standing()) {
              if (G.far(a, was.get(a)) > range) seen.jumps++;
              const morale = G.moraleOf(a.nation);
              if (!(morale >= 0 && morale <= 15 && Number.isInteger(morale)) || a.men % 100 || a.men < 1000 || !G.provinceAt(a)) out.bad.push(a.id + ' ' + game.turn + ' ' + a.men + ' ' + morale + ' ' + a.x + ',' + a.y);
              if (a.men > size.get(a) + 40000 + coming.get(a)) out.bad.push('grew ' + a.id);
              const p = G.leaderOf(a);
              if (p && G.handOf(p).length > G.statsOf(p).command) out.bad.push('hand ' + p.name);
              if (p && G.statsOf(p).wealth < 0) out.bad.push('poor ' + p.name);
            }
            for (const v of G.inRevolt()) if (G.unrestIn(v) !== 0) out.bad.push('unrest ' + v.name);
            for (const e of fought) if (/undefined|NaN|null/.test(e.text) || !/\(\d+\),? beat /.test(e.text)) out.bad.push(e.text);
          }
        }
        out.seen = seen;

        // A battle whose every number is known
        const table = (mineMen, theirs, cards, plays, morale) => {
          const army = begin('austria/Franz Moritz von Lacy', 'table');
          const foe = G.armyById('ottoman/Army of Bosnia');
          for (const a of G.armies) if (a !== army && a !== foe) G.changeArmy(a, { men: 0 });
          G.recount();
          G.changeArmy(army, { men: mineMen, x: foe.x + 20, y: foe.y });
          G.changeArmy(foe, { men: theirs });
          game.life.morale = { austria: morale, ottoman: 0 }; // the enemy drills, and has 1
          game.life.hands['austria/Franz Moritz von Lacy'] = cards;
          const others = [G.leaderOf(foe), ...G.officersOf(army), ...G.officersOf(foe)].map(G.keyOf);
          const d = G.far(army, foe);
          G.passSeason();
          const b = game.life.battle;
          for (const who of others) game.life.hands[who] = []; // nobody else has cards
          const waits = !b.over && army.men === mineMen;
          for (const c of plays) { while (!b.over && !G.isYourTurn(b)) G.playOne(b); G.move(b, c); }
          while (!b.over) { if (G.isYourTurn(b)) G.move(b, null); else G.playOne(b); }
          const [s, t] = [b.sides[b.mine], b.sides[1 - b.mine]];
          return [waits, b.winner === b.mine, ...s.cards.map(([c]) => c), 'total', G.totalOf(s), G.totalOf(t), 'men', army.men, foe.men, 'morale', G.moraleOf(army.nation), G.moraleOf(foe.nation), 'hand', G.handOf(game.you).length, G.far(army, foe) > d, game.life.legacy].join(' ');
        };
        out.win = table(40000, 50000, [7, 4, 2, 0], [7, 2], 5); // 4 + 4 + 2 against 5
        out.lose = table(20000, 60000, [7, 4, 2, 0], [0], 5); // 2 + 1 against 6
        out.tired = table(40000, 50000, [7, 4, 2, 0], [7, 4], 0); // no Morale, no cards
        // Turns: the attacker first, then the other, until both pass in a row; then one card each from the others, within their Command
        const turns = { bad: [], officers: 0, kept: 0 };
        for (let k = 0; k < 60; k++) {
          const army = begin('austria/Franz Moritz von Lacy', 'turn' + k);
          const foe = G.armyById('ottoman/Army of Bosnia');
          G.changeArmy(army, { x: foe.x + 20, y: foe.y });
          G.passSeason();
          const b = game.life.battle;
          if (!b) continue;
          const before = new Map(b.sides.flatMap((s) => [s.leader, ...s.officers]).filter(Boolean).map((p) => [p, G.statsOf(G.personByKey(p)).command]));
          G.playOut(b);
          let passes = 0;
          let generals = true;
          b.moves.forEach(([side, who, card], i) => {
            if (generals) {
              if (side !== i % 2 || who !== b.sides[side].leader) turns.bad.push('turn ' + i);
              passes = card === null ? passes + 1 : 0;
              if (passes === 2) generals = false;
            } else {
              turns.officers++;
              if (!b.sides[side].officers.includes(who) || b.moves.slice(0, i).some(([, w], n) => w === who && n > 1 && b.sides[side].officers.includes(w))) turns.bad.push('officer');
              if (card !== null && G.valueOf(card) > before.get(who)) turns.bad.push('too good ' + who);
            }
          });
          if (b.sides.some((s) => s.morale < 0)) turns.bad.push('morale');
          const w = b.sides[b.winner];
          if (b.rolls.length !== (w.leader ? 1 : 0) + w.officers.length) turns.bad.push('rolls');
          for (const r of b.rolls) {
            const due = before.get(r.who) < 10 && r.roll >= (r.who === w.leader ? 9 : 10);
            if (due !== r.gained || G.statsOf(G.personByKey(r.who)).command - before.get(r.who) !== (due ? 1 : 0)) turns.bad.push('learned ' + r.who + r.roll);
            if (r.gained) turns.kept++;
          }
        }
        out.turns = turns;
        // A season that ends before you have fought leaves it to your staff
        begin('austria/Franz Moritz von Lacy', 'left');
        G.changeArmy(G.yourArmy(), { x: G.armyById('ottoman/Army of Bosnia').x + 20, y: G.armyById('ottoman/Army of Bosnia').y });
        G.passSeason();
        const unfought = game.life.battle;
        G.passSeason();
        out.left = Boolean(unfought) && unfought.over && game.life.battle !== unfought;
        out.many = many(1);
        G.setLife(null);
        return out;
      })),
      general: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); return G.yourArmy(); };
        const out = {};
        let army = begin('france/Victor François, Duke of Broglie', 'g');
        const { life } = game;
        out.start = [army.name, army.men, G.moraleOf(army.nation), G.handOf(game.you).length, life.command, G.whereIs(game.you).name].join();
        const paid = [];
        for (let i = 0; i < 3; i++) { const was = life.wealth; G.act('raise'); paid.push(was - life.wealth); }
        out.raise = paid.join() + ' ' + army.men + ' ' + life.left;
        life.left = 3;
        out.full = G.act('train', 'cards') === false && life.left === 3;
        life.hands['france/Victor François, Duke of Broglie'] = [0];
        G.act('train', 'cards');
        G.act('train', 'morale');
        out.drill = G.handOf(game.you).length + ' ' + G.moraleOf(army.nation) + ' ' + G.act('train', 'morale');
        G.passSeason();
        out.renewed = G.raiseCost() === 1 && life.wealth === 16 - 6 + 3;
        // Requests are granted as often as they say, and the men arrive
        const tries = (key) => {
          begin(key, '');
          let yes = 0;
          for (let i = 0; i < 1500; i++) { game.life.luck = 'r' + i; game.life.left = 3; game.life.columns = []; game.life.reserves = {}; G.act('request', G.yourArmy()); yes += game.life.columns.length; }
          return [G.requestChance(), Math.round(yes / 15)];
        };
        out.chances = [tries('france/Victor François, Duke of Broglie'), tries('russia/Grigory Potemkin'), G.act('request', G.armyById('russia/Suvorov’s Corps'))];
        begin('ottoman/Selim III', '');
        out.sultan = G.act('request', G.yourArmy()) || G.canRequest(G.yourArmy());
        army = begin('france/Victor François, Duke of Broglie', 'sent');
        for (const a of G.armies) if (a !== army) G.changeArmy(a, { men: 0 });
        game.life.columns = [{ army: army.id, men: 10000, x: game.nation.capital.x, y: game.nation.capital.y }];
        const men = army.men;
        let seasons = 0;
        while (game.life.columns.some((c) => c.army === army.id) && seasons < 9) { G.passSeason(); seasons++; }
        out.arrived = [seasons, army.men - men].join();
        // You keep your army, whatever history had in mind, and officers and captains have none
        begin('austria/Andreas Hadik', 'keep');
        for (let i = 0; i < 4; i++) G.passSeason();
        out.keeps = G.yourArmy()?.name;
        begin('france/Napoleone Buonaparte', 'n');
        out.not = ['march', 'raise', 'train', 'patrol', 'request'].some((w) => G.act(w, G.armies[0]));
        G.setLife(null);
        return out;
      }))
    };
    Object.assign(apart, {
      // Land that cannot be kept, what armies cost, wars told in full, and generals in peacetime
      borders: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const n = G.nationNamed;
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); return G.yourArmy(); };
        const province = (name) => G.provinces.find((v) => v.name === name);
        const [russia, ottoman] = [n('russia'), n('ottoman')];
        const again = () => { game.life.left = 9; game.life.ran = []; };
        const out = {};
        // Thrace is across the sea from Russia, and Yedisan beside it
        let army = begin('russia/Grigory Potemkin', 'x');
        const [thrace, yedisan] = [province('Thrace'), province('Yedisan')];
        G.changeArmy(army, { x: thrace.capital.x, y: thrace.capital.y });
        out.thrace = [G.mayTake(russia, thrace), G.mayTake(russia, yedisan), Boolean(G.act('besiege')), /border/.test(G.whyNoSiege())].join();
        begin('russia/Catherine II', 'y');
        out.ask = [G.askable(russia, ottoman).length > 0, G.askable(russia, ottoman).every((v) => G.mayTake(russia, v)), G.askable(russia, ottoman).includes(thrace)].join();
        out.orders = [G.choicesFor(G.yourArmies()[0], 'conquer').some(([v]) => v === 'Thrace'), G.choicesFor(G.yourArmies()[0], 'conquer').some(([v]) => v === 'Yedisan')].join();
        // If it was taken all the same, as in older saves, it goes back with the peace, and what borders Russia does not
        for (const v of [thrace, yedisan]) { G.hand(v, russia); G.scored(russia, ottoman, v); }
        const war = G.warBetween(russia, ottoman);
        G.tally(war, { russia: 1000, ottoman: 2500 });
        out.returning = G.returning(russia, ottoman).map((v) => v.name).join();
        for (let i = 0; G.atWar(russia, ottoman) && i < 400; i++) { game.life.luck = 'q' + i; again(); G.act('peace', russia, ottoman, { kind: 'keep' }); }
        out.peace = [thrace.nation.id, yedisan.nation.id, thrace.nation === thrace.home].join();
        out.told = game.life.news.filter((o) => o.large).map((o) => o.text + o.rows.flat().join('|')).join();
        // War is told too, once
        again();
        game.life.news = [];
        G.act('declare', russia, n('persia'));
        G.passSeason();
        out.war = game.life.news.filter((o) => o.title === 'War is declared').map((o) => o.text).filter((t) => /Persia/.test(t)).join();
        // What armies cost, and what comes of not paying
        begin('denmark/Christian VII', 'u');
        const denmark = game.nation;
        const danes = () => G.standing().filter((a) => a.nation === denmark);
        out.upkeep = [danes().reduce((m, a) => m + Math.ceil(a.men / 20000), 0) === G.upkeepOf(denmark), G.upkeepOf(denmark) > 0].join();
        game.life.treasury.denmark = 0;
        G.changeArmy(danes()[0], { men: 400000 });
        G.passSeason();
        out.unpaid = [G.treasuryOf(denmark), game.life.log.some((e) => /cannot pay its armies/.test(e.text)), G.moraleOf(denmark) === 8].join();
        // An army is disbanded by order, and its men are not lost
        begin('france/Louis XVI', 'd');
        const france = game.nation;
        const first = G.yourArmies().sort((a, b) => Math.hypot(a.x - G.here().x, a.y - G.here().y) - Math.hypot(b.x - G.here().x, b.y - G.here().y))[0];
        const general = G.leaderOf(first);
        const [men, reserve, cost] = [first.men, G.reserveOf(france), G.upkeepOf(france)];
        G.giveOrder(first, 'disband', '');
        out.disband = [first.men, G.reserveOf(france) - reserve === men, G.upkeepOf(france) < cost, G.leaderOf(first) === null, G.unassigned(france).includes(general), G.standing().includes(first)].join();
        // Raising 10,000 men takes 1 Manpower, and none can be raised without
        army = begin('france/Victor François, Duke of Broglie', 'm');
        const pool = () => G.reserveOf(game.nation);
        const start = pool();
        game.life.wealth = 50;
        again();
        G.act('raise');
        const after = pool();
        const grows = G.recruitsOf(game.nation);
        game.life.reserves.france = 9999;
        out.manpower = [start, start - after, grows, G.act('raise'), /less than 1 Manpower/.test(G.whyNoRaise()), G.asManpower(13900)].join();
        // Generals: order, walls and war
        army = begin('france/Victor François, Duke of Broglie', 'g');
        const v = G.groundOfYours();
        game.life.unrest[v.name] = 3;
        const length = G.siegeLength(v);
        again();
        out.order = [G.act('keepOrder'), G.unrestIn(v), G.act('keepOrder')].join();
        out.build = [G.act('build'), G.act('build'), G.siegeLength(v) - length].join();
        again();
        G.act('build');
        again();
        out.most = [G.act('build'), G.siegeLength(v) - length, /as strong/.test(G.whyNoFort())].join();
        const on = G.prey()[0];
        let yes = 0;
        for (let i = 0; i < 1500; i++) { game.life.luck = 'w' + i; again(); game.life.declared = []; game.life.log = []; G.act('press', on); if (game.life.declared.length) yes++; }
        out.press = [G.pressChance(), Math.round(yes / 15)];
        out.beside = G.prey().every((o) => G.provincesOf(o).some((a) => G.provincesOf(france).some((b) => G.areNeighbours(a, b)))) && !G.prey().includes(n('russia'));
        game.life.declared = [['france', on.id]];
        G.passSeason();
        out.pressed = G.atWar(france, on);
        // In whole campaigns nobody ever holds land they could not reach
        out.cut = [];
        for (let k = 0; k < 6; k++) {
          begin('france/Napoleone Buonaparte', 'cut' + k);
          for (let t = 0; t < 15; t++) {
            G.passSeason();
            for (const o of G.provinces) if (o.nation !== o.home && !G.atWar(o.nation, o.home) && !G.provincesOf(o.nation).some((p) => p !== o && G.areNeighbours(p, o))) out.cut.push(o.name + game.turn);
          }
        }
        G.setLife(null);
        return out;
      })),
      sieges: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); return G.yourArmy(); };
        const province = (name) => G.provinces.find((v) => v.name === name);
        const alone = (...kept) => { for (const a of G.armies) if (!kept.includes(a)) G.changeArmy(a, { men: 0 }); G.recount(); };
        const out = {};
        const yedisan = province('Yedisan');
        const camp = (luck) => { const army = begin('russia/Grigory Potemkin', luck); alone(army); G.changeArmy(army, { x: yedisan.capital.x, y: yedisan.capital.y }); return army; };
        let army = camp('s');
        out.before = [yedisan.nation.id, G.siegeFor(army) === yedisan, G.siegeLength(yedisan)].join();
        out.same = Boolean(G.act('besiege')) && !G.act('march', { x: army.x + 5, y: army.y });
        G.passSeason();
        out.one = JSON.stringify(G.siegeOf(yedisan));
        G.act('besiege');
        G.passSeason();
        out.fell = [yedisan.nation.id, yedisan.home.id, game.life.legacy, game.life.news.map((n) => n.title)].join();
        out.occupied = G.isOccupied(yedisan);
        const kept = JSON.parse(JSON.stringify(game.life));
        G.setLife(null);
        out.reset = yedisan.nation.id;
        G.setLife({ ...G.newLife(game.you), ...kept });
        out.saved = yedisan.nation.id;
        // Beside one of your own side, the credit is yours
        army = begin('russia/Grigory Potemkin', 'b');
        const suvorov = G.armyById('russia/Suvorov’s Corps');
        alone(army, suvorov);
        for (const a of [army, suvorov]) G.changeArmy(a, { x: yedisan.capital.x, y: yedisan.capital.y });
        for (let i = 0; i < 2; i++) { G.act('besiege'); G.passSeason(); }
        out.credit = game.life.news.map((n) => n.title).join();
        // It is lifted when nobody goes on with it, and an enemy nearby spoils a season
        camp('l');
        G.act('besiege');
        G.passSeason();
        G.passSeason();
        out.lifted = G.siegeOf(yedisan) === null && game.life.log.some((e) => /siege of Ochakov is lifted/.test(e.text));
        army = camp('e');
        const foe = G.armyById('ottoman/Army of Bosnia');
        G.changeArmy(foe, { men: 1000, x: army.x - 20, y: army.y });
        G.changeArmy(army, { men: 90000 });
        G.act('besiege');
        G.passSeason();
        out.spoiled = [G.siegeOf(yedisan) === null, G.far(foe, yedisan.capital) < G.ZONE || !foe.men].join();
        // Whole campaigns: nothing breaks, something falls, and the partition of Poland goes through
        out.falls = 0;
        out.bad = [];
        for (let k = 0; k < 4; k++) {
          begin('france/Christophe-Philippe Oberkampf', 'c' + k);
          for (let t = 0; t < 15; t++) G.passSeason();
          const { log, owners, orders } = game.life;
          out.falls += log.filter((e) => / falls .*of siege/.test(e.text)).length;
          if (owners['Greater Poland'] !== 'prussia') out.bad.push('Poland ' + k);
          for (const [name, id] of Object.entries(owners)) if (!province(name) || !G.nationNamed(id) || province(name).home.id === id) out.bad.push(name + id);
          if (orders.some((o) => !G.armyById(o.army))) out.bad.push('order');
          for (const e of log) if (/undefined|NaN|null|\[object/.test(e.text)) out.bad.push(e.text);
        }
        G.setLife(null);
        return out;
      })),
      orders: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); return G.yourArmy(); };
        const out = {};
        begin('russia/Catherine II', 'o');
        const yours = G.yourArmies();
        out.yours = yours.length > 2 && yours.every((a) => a.nation.id === 'russia');
        const suvorov = yours.find((a) => G.leaderOf(a)?.name === 'Alexander Suvorov');
        const left = game.life.left;
        out.given = [0, 1, 2, 3].map((i) => G.giveOrder(yours[i], 'free', '')).join() + ' ' + (left === game.life.left);
        G.passSeason();
        out.again = G.ordersLeft();
        out.wrong = G.giveOrder(suvorov, 'conquer', 'Savoy') || G.giveOrder(G.armyById('ottoman/Army of Bosnia'), 'free', '');
        // Every kind makes sense for some army
        out.kinds = Object.keys(G.ORDER_KINDS).map((k) => k + (k === 'suppress' || yours.some((a) => G.choicesFor(a, k).length) ? '' : ' none')).join();
        // A courier in danger is caught about once in six seasons, and otherwise arrives when said
        let [caught, came, late] = [0, 0, 0];
        for (let i = 0; i < 150; i++) {
          begin('russia/Catherine II', 'c' + i);
          const army = G.armyById(suvorov.id);
          G.giveOrder(army, 'conquer', 'Yedisan');
          const due = G.ridesFor(G.here(), army);
          for (let t = 0; t < 3 && G.couriers().some((o) => o.yours); t++) G.passSeason();
          const log = game.life.log.map((e) => e.text).join(' ');
          if (/courier to .* is caught/.test(log)) caught++;
          else if (/Your order reaches/.test(log)) { came++; if (game.turn > due + 1) late++; } else late++;
        }
        out.couriers = { caught, came, late };
        // An army does what it is told
        begin('russia/Catherine II', 'd');
        const army = G.armyById(suvorov.id);
        for (const a of G.armies) if (a !== army) G.changeArmy(a, { men: 0 });
        game.life.at = G.nearestCity(army).id;
        G.changeArmy(army, { x: G.here().x, y: G.here().y });
        G.giveOrder(army, 'conquer', 'Yedisan');
        out.atOnce = G.orderOf(army)?.kind;
        for (let t = 0; t < 7; t++) G.passSeason();
        out.obeyed = [game.life.owners.Yedisan, G.orderOf(army) === null, game.life.log.some((e) => /has carried out your order/.test(e.text))].join();
        // Your own ruler's orders: some come, and whoever ignores them answers for it
        const ends = { got: 0, sacked: 0, forgiven: 0, without: 0 };
        for (let i = 0; i < 24; i++) {
          begin('russia/Alexander Suvorov', 'p' + i);
          for (let t = 0; t < 12; t++) {
            G.passSeason();
            if (G.orderOf(G.yourArmy() || {})) ends.got++;
            if (game.life.barred > game.turn) { ends.sacked++; if (!G.yourArmy()) ends.without++; break; }
          }
          if (game.life.log.some((e) => /You keep your command/.test(e.text))) ends.forgiven++;
        }
        // With Influence as great as your ruler's you may be forgiven
        for (let i = 0; i < 20; i++) {
          const army = begin('russia/Alexander Suvorov', 'f' + i);
          game.life.influence = 8;
          game.life.orders = [{ army: army.id, nation: 'russia', kind: 'march', target: '', x: 0, y: 0, sent: 0, arrived: 0, due: 1, from: 'Catherine II' }];
          game.life.orders[0].target = G.cities.find((c) => c.name === 'Moscow').id;
          G.passSeason();
          if (game.life.log.some((e) => /You keep your command/.test(e.text))) ends.forgiven++;
        }
        // and with none you lose your command, more often than not
        for (let i = 0; i < 20; i++) {
          const army = begin('russia/Alexander Suvorov', 'n' + i);
          game.life.influence = 1;
          game.life.orders = [{ army: army.id, nation: 'russia', kind: 'march', target: G.cities.find((c) => c.name === 'Moscow').id, x: 0, y: 0, sent: 0, arrived: 0, due: 1, from: 'Catherine II' }];
          G.passSeason();
          if (game.life.barred > game.turn) { ends.sacked++; if (!G.yourArmy()) ends.without++; }
        }
        out.ends = ends;
        begin('russia/Alexander Suvorov', 'done');
        game.life.orders = [{ army: G.yourArmy().id, nation: 'russia', kind: 'march', target: G.nearestCity(G.yourArmy()).id, x: 0, y: 0, sent: 0, arrived: 0, due: 4, from: 'Catherine II' }];
        const [fame, sway] = [game.life.legacy, game.life.influence];
        G.changeArmy(G.yourArmy(), { x: G.nearestCity(G.yourArmy()).x, y: G.nearestCity(G.yourArmy()).y });
        for (const a of G.armies) if (a !== G.yourArmy()) G.changeArmy(a, { men: 0 });
        G.passSeason();
        out.reward = [game.life.legacy - fame, game.life.influence - sway].join();
        // Coalitions
        G.setLife(null);
        game.turn = 0;
        const members = () => G.coalitions.map((c) => c.head.id + ':' + G.membersOf(c).slice(1).map((n) => n.id).sort().join('+')).join(' ');
        out.first = members();
        game.turn = 15;
        out.last = members();
        out.clash = [];
        for (game.turn = 0; game.turn <= 15; game.turn++) for (const c of G.coalitions) for (const a of G.membersOf(c)) for (const b of G.membersOf(c)) if (G.atWar(a, b)) out.clash.push(a.id + b.id + game.turn);
        game.turn = 0;
        G.setLife(null);
        return out;
      })),
      // Few armies, National Morale, and generals without an army of their own
      fewer: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const n = G.nationNamed;
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); };
        const count = (id) => G.standing().filter((a) => a.nation === n(id)).length;
        const out = { bad: [] };
        begin('france/Napoleone Buonaparte', 'f');
        out.counts = ['france', 'britain', 'russia', 'austria', 'spain', 'prussia', 'ottoman'].map(count).join();
        out.others = G.nations.filter((o) => !['france', 'britain', 'russia', 'austria', 'spain', 'prussia', 'ottoman'].includes(o.id) && count(o.id) !== 1).map((o) => o.id);
        out.men = G.armies.reduce((m, a) => m + a.men, 0);
        // A general without an army serves in another, and may ask for it
        begin('russia/Mikhail Kutuzov', 'k');
        const corps = G.armyById('russia/Suvorov’s Corps');
        out.corps = [G.careerNow(), G.yourArmy() === null, G.postOf() === corps, G.here().name].join();
        const home = G.cities.find((c) => c.name === 'Elizavetgrad');
        G.changeArmy(corps, { x: home.x, y: home.y });
        const wealth = game.life.wealth;
        out.does = [G.act('raise'), corps.men, wealth - game.life.wealth, G.act('train', 'morale'), G.moraleOf(n('russia')), G.act('march', corps, false)].join();
        let won = 0;
        for (let i = 0; i < 600; i++) {
          begin('russia/Mikhail Kutuzov', 'ask' + i);
          if (!i) out.said = G.commandChance();
          G.act('takeCommand');
          if (G.yourArmy() === corps) { won++; if (G.armyOf(G.personByKey('russia/Alexander Suvorov')) !== corps || G.careerNow() !== 'general') out.bad.push('suvorov'); }
          else if (G.act('takeCommand')) out.bad.push('twice');
        }
        out.won = Math.round(won / 6);
        // A battle changes the Morale of every nation in it, and of no others
        begin('sweden/Gustav III', 'm');
        const [a, b] = ['austria/Army of the Danube', 'ottoman/Army of Bosnia'].map(G.armyById);
        out.shared = [G.moraleOf(a.nation), G.moraleOf(b.nation)].join();
        for (const o of G.armies) if (![a, b].includes(o)) G.changeArmy(o, { men: 0 });
        G.recount();
        game.life.morale = { austria: 15, ottoman: 15 };
        G.changeArmy(a, { men: 90000, x: b.x + 20, y: b.y });
        G.changeArmy(b, { men: 20000 });
        for (const o of [a, b].flatMap((x) => [G.leaderOf(x), ...G.officersOf(x)])) game.life.hands[G.keyOf(o)] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        G.passSeason();
        out.after = [G.moraleOf(a.nation), G.moraleOf(b.nation), G.moraleOf(n('france'))].join();
        // Officers are with their army, drill for it, and go where it goes; in peace rulers keep armies busy
        begin('france/Napoleone Buonaparte', 'o');
        const provence = G.armyOf(game.you);
        const kessel = G.leaderOf(provence);
        out.officer = [G.here().name, game.life.command, G.act('drill', 'cards')].join();
        game.life.hands[G.keyOf(kessel)] = [0];
        out.drills = [G.act('drill', 'cards'), G.handOf(kessel).length, game.life.command, G.act('drill', 'morale'), G.superiorHere() === kessel].join();
        out.follows = 0;
        out.orders = 0;
        for (let t = 0; t < 12; t++) {
          const was = G.nearestCity(provence);
          G.passSeason();
          game.life.news = [];
          out.orders += game.life.orders.filter((o) => o.quiet).length;
          if (game.life.battle) { G.playOut(game.life.battle); game.life.battle = null; }
          if (G.nearestCity(provence) !== was && game.turn < 9) out.follows++;
          if (G.here() !== G.nearestCity(provence) && G.far(G.here(), provence) > 60) out.bad.push('left behind ' + game.turn);
        }
        // A nation that has lost its army raises another
        begin('sweden/Gustav III', 'r');
        G.changeArmy(G.armyById('portugal/Army of Lisbon'), { men: 0 });
        G.recount();
        for (let t = 0; t < 4; t++) { G.passSeason(); game.life.news = []; }
        out.raised = [count('portugal'), G.standing().filter((o) => o.nation === n('portugal')).every((o) => G.leaderOf(o) && o.men > 1000)].join();
        // An older save: armies that have since joined others bring their men, orders and reinforcements, and you their command
        game.you = G.personByKey('france/Antoine Lemoine');
        game.nation = game.you.nation;
        game.turn = 6;
        const old = { ...G.newLife(game.you), luck: 'old', army: 'france/Army of Brittany', generals: { 'france/Army of Brittany': ['france/Antoine Lemoine', 2] },
          armies: { 'france/Army of Brittany': { x: 500, y: 500, men: 20000, morale: 8 }, 'france/new 1': { x: 510, y: 500, men: 7000, morale: 6 } },
          founded: [{ id: 'france/new 1', name: 'Army of Anjou', nation: 'france', city: G.cities.find((c) => c.name === 'Rennes').id, men: 11000, turn: 3 }],
          columns: [{ army: 'france/Army of Brittany', men: 10000, x: 480, y: 480 }], orders: [{ army: 'france/Army of Brittany', kind: 'free', target: '', arrived: 3 }] };
        G.setLife(old);
        const mine = G.yourArmy();
        out.old = [mine?.name, mine?.men, mine?.x, count('france'), game.life.founded.length, game.life.columns[0].army, game.life.orders.length, G.armyById('france/Army of Lorraine').men].join();
        G.setLife(JSON.parse(JSON.stringify(game.life)));
        out.once = G.yourArmy().men;
        for (let t = 0; t < 3; t++) { G.passSeason(); game.life.news = []; }
        G.setLife(null);
        return out;
      })),
      revolution: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const out = { bad: [], ends: {}, steered: {}, alone: [0, 0] };
        window.CONTENT.armies.most = { others: 0 }; // nor any new ones
        const still = Object.fromEntries(G.armies.map((a) => [a.id, { ...a.first, men: 0 }]));
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck, armies: still, merged: true }); };
        /** Read all there is to read, and answer as told. Returns the titles. */
        const read = (choose) => {
          const titles = [];
          for (let n; (n = game.life.news.shift());) {
            titles.push(n.title);
            if (/undefined|NaN|\bnull\b|KING|\[object/.test([n.title, n.text, ...(n.rows || []).flat(), ...(n.options || []).flatMap((o) => [o.label, o.about])].join(' '))) out.bad.push(n.text);
            if (n.ask) G.answer(n, n.options ? choose(n) : false);
          }
          return titles;
        };
        const first = (n) => n.options.find((o) => !o.off).id;
        const years = (choose, until = 47) => { const all = []; while (game.turn < until && !game.life.dead) { G.passSeason(); all.push(...read(choose)); } return all; };
        const regime = () => G.revolution().regime;
        const LUCK = 60;
        // As it was, with no luck: every season in order
        begin('swiss/' + G.nationNamed('swiss').people.slice().sort((a, b) => G.yearsOf(a) - G.yearsOf(b))[0].name, 'h');
        const way = [];
        for (let t = 0; t < 47; t++) { G.passSeason(); read(first); if (way.at(-1) !== regime()) way.push(regime()); }
        out.way = way.join();
        // The King decides for himself, and keeps or loses it
        begin('france/Louis XVI', 'k');
        G.passSeason();
        out.king = [game.life.news[0].say, game.life.news[0].options.length].join();
        read((n) => (n.ask.event === 'oath' ? 'charter' : first(n)));
        out.charter = [regime(), G.nationName(game.nation), G.isYours(game.nation)].join();
        begin('france/Louis XVI', 'k');
        game.life.influence = 0;
        const fate = years((n) => ({ varennes: 'stay' })[n.ask.event] || first(n), 16);
        out.fall = [fate.includes('The Trial of Louis Capet'), /^Guillotined in Paris/.test(game.life.dead), G.isYours(game.nation)].join();
        // Everybody takes part in their own way
        out.says = ['Maximilien Robespierre', 'Gilbert, Marquis of Lafayette', 'Jean-Frédéric Perregaux', 'Louis Joseph'].map((name) => { begin('france/' + name, 's'); G.passSeason(); return game.life.news[0].say?.split('. ')[1] || 'only told'; });
        begin('france/Jean-Frédéric Perregaux', 's');
        G.passSeason();
        const wealth = game.life.wealth;
        const asked = game.life.news.shift();
        G.answer(asked, asked.options[0].id);
        out.paid = wealth - game.life.wealth;
        // A season that ends with something open settles it, without you
        begin('france/Maximilien Robespierre', 'o');
        G.passSeason();
        G.passSeason();
        out.open = [G.decisionsSoFar().some(([id]) => id === 'oath'), game.life.news.filter((n) => n.options).length].join();
        // Terror, and then none
        begin('france/Emmanuel Joseph Sieyès', 't');
        years(first, 19);
        const before = G.isAfterTerror();
        years(first, 30);
        out.terror = [before, G.isAfterTerror()].join();
        // Saved, and from before there was any of this
        begin('france/Lazare Carnot', 'v');
        years(first, 22);
        const kept = JSON.parse(JSON.stringify(game.life));
        const at = [regime(), G.diedOn(G.personByKey('france/Louis XVI')), G.decisionsSoFar().length].join();
        G.setLife(kept);
        out.kept = at === [regime(), G.diedOn(G.personByKey('france/Louis XVI')), G.decisionsSoFar().length].join();
        delete kept.revolution;
        game.turn = 15;
        G.setLife({ ...G.newLife(game.you), ...kept });
        out.old = [regime(), G.diedOn(G.personByKey('france/Louis XVI'))].join();
        // Whoever is given the Army of Italy leaves the one they had, which somebody else takes
        const italy = (key, t) => {
          begin(key, 'i');
          game.life.armies = {};
          game.life.revolution = { past: [] };
          game.turn = t;
          const alsace = G.armyById('france/Army of Alsace');
          if (key.includes('Buonaparte')) { game.life.rank = G.OFFICERS.ladders[game.life.ladder].length - 1; game.life.army = alsace.id; } else G.appoint(G.personByKey('france/Napoleone Buonaparte'), alsace);
          G.recount();
          G.appointGenerals();
          const was = G.leaderOf(alsace).name;
          game.life.revolution.past = [['oath', 'sit', 1, null, null]];
          game.life.victories['france/Napoleone Buonaparte'] = 10; // or the vote goes against him
          game.life.news = [{ title: 'Who Commands in Italy?', ask: { kind: 'revolution', event: 'italy' } }];
          G.answer(game.life.news.shift(), 'buonaparte');
          const provence = G.armyById('france/Army of Provence');
          return [was, provence.name, G.leaderOf(provence).name, G.leaderOf(alsace) && G.leaderOf(alsace).name !== was, G.yourArmy() === provence, G.here().name].join();
        };
        out.italy = [italy('france/Napoleone Buonaparte', 28), italy('france/Lazare Carnot', 28)];
        // As is one in a campaign saved when he stayed where he was
        begin('france/Napoleone Buonaparte', 'j');
        const before96 = { ...JSON.parse(JSON.stringify(game.life)), army: 'france/Army of Alsace', armies: {}, rank: 9, revolution: { past: [['italy', 'buonaparte', 28, null, null]] } };
        before96.rank = G.OFFICERS.ladders[game.life.ladder].length - 1;
        delete before96.renamed;
        game.turn = 29;
        G.setLife({ ...G.newLife(game.you), ...before96 });
        out.italy.push(G.yourArmy()?.name);
        // With luck: it can end in every way there is, and Napoleon's name is made by his commands
        G.REVOLUTION.votes.luck = LUCK;
        const wishes = ['buonaparte', 'egypt', 'sword', 'directory', 'republic', 'falls', 'consul', 'emperor'];
        for (let k = 0; k < 90; k++) {
          begin('france/Napoleone Buonaparte', 'n' + k);
          years((n) => (wishes.find((w) => n.options.some((o) => o.id === w && !(n.ask.event === 'crown' && w === 'consul'))) || first(n)));
          const triumph = G.revolution().triumph && G.decisionsSoFar().some(([id, o, , w]) => id === 'toulon' && o === 'buonaparte' && w === 0);
          if (triumph) out.steered[regime()] = (out.steered[regime()] || 0) + 1;
        }
        const young = G.keyOf(G.nationNamed('swiss').people.slice().sort((a, b) => G.yearsOf(a) - G.yearsOf(b))[0]);
        for (let k = 0; k < 130; k++) {
          begin(young, 'w' + k);
          years(first);
          out.ends[regime()] = (out.ends[regime()] || 0) + 1;
          if (!G.decisionsSoFar().some(([id, o]) => id === 'italy' && o === 'buonaparte')) { out.alone[0]++; if (regime() === 'empire') out.alone[1]++; }
        }
        return out;
      })),
      rulers: aside((own) => own.evaluate(() => {
        const G = window.GAME;
        const { game } = G;
        const n = G.nationNamed;
        const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); game.life.left = 99; };
        const out = {};
        // Goodwill, and throws that come out as often as they say
        begin('russia/Catherine II', 'a');
        const [russia, sweden, denmark, ottoman, poland, venice] = ['russia', 'sweden', 'denmark', 'ottoman', 'poland', 'venice'].map(n);
        out.first = [G.goodwill(russia, ottoman), G.goodwill(ottoman, russia), G.goodwill(russia, venice)].join();
        out.odds = [];
        for (const to of [ottoman, venice, n('austria')]) {
          let yes = 0;
          for (let i = 0; i < 1200; i++) { game.life.luck = 'e' + i; game.life.left = 9; game.life.ran = []; game.life.goodwill = {}; const was = G.goodwill(russia, to); G.act('envoy', russia, to); if (G.goodwill(russia, to) > was) yes++; game.life.log = []; }
          game.life.goodwill = {};
          out.odds.push([G.dealChance(russia, to), Math.round(yes / 12)]);
        }
        begin('russia/Catherine II', 'b');
        const rich = [G.treasuryOf(russia), G.treasuryOf(poland)];
        out.subsidy = [G.act('subsidy', russia, poland), G.act('subsidy', russia, poland), G.treasuryOf(russia) - rich[0], G.treasuryOf(poland) - rich[1], G.goodwill(russia, poland)].join();
        game.life.treasury.russia = 19;
        out.poor = Boolean(G.act('subsidy', russia, sweden) || G.act('subsidy', russia, denmark));
        G.passSeason();
        out.income = [G.treasuryOf(russia) - 19, G.incomeOf(russia) - G.upkeepOf(russia)].join();
        out.never = G.act('declare', sweden, denmark) || G.act('envoy', ottoman, russia) || G.act('declare', russia, sweden);
        // An attack on a member brings in its coalition, one with a grudge is put out, and it costs the attacker
        begin('russia/Catherine II', 'c');
        const prussia = n('prussia');
        G.addGoodwill(n('portugal'), prussia, -1);
        const aid = G.aidFor(prussia, russia);
        out.aid = [G.names(aid.come), G.names(aid.stay)].join('/');
        const before = G.goodwill(russia, n('britain'));
        out.declared = G.act('declare', russia, prussia) && !G.act('declare', russia, prussia) && !G.atWar(russia, prussia);
        G.passSeason();
        const war = G.warBetween(russia, prussia);
        out.war = [war.a.join('+'), war.b.slice().sort().join('+'), G.coalitionOf(n('portugal')), G.goodwill(russia, n('britain')) < before].join();
        // Terms: what is taken counts for the winner, and can be kept, or given back
        game.life.left = 9;
        const province = (name) => G.provinces.find((v) => v.name === name);
        for (const v of G.provincesOf(poland)) G.hand(v, russia); // so that the two are neighbours
        const east = G.askable(russia, prussia)[0];
        G.hand(east, russia);
        G.scored(russia, prussia, east);
        const sum = (kind, more) => G.bonusOf(russia, prussia, { kind, province: more });
        out.terms = [sum('keep'), sum('back'), sum('wealth'), sum('province', G.askable(russia, prussia)[0].name) < sum('keep')].join();
        for (let i = 0; G.atWar(russia, prussia) && i < 300; i++) { game.life.luck = 'p' + i; game.life.ran = []; game.life.left = 9; G.act('peace', russia, prussia, { kind: 'back' }); }
        out.calm = !G.isOccupied(east);
        out.peace = [east.nation.id, G.enemiesOf(prussia).length, G.truceOf(russia, prussia) - game.turn, G.whyNoWar(russia, prussia).slice(0, 17), G.atWar(russia, n('britain'))].join();
        // Coalitions
        begin('britain/George III', 'd');
        const britain = n('britain');
        for (let i = 0; !G.coalitionOf(russia) && i < 300; i++) { game.life.luck = 'i' + i; game.life.ran = []; game.life.left = 9; G.act('invite', britain, russia); }
        out.invited = G.coalitionOf(russia)?.id;
        out.barred = Boolean(G.act('invite', britain, n('spain')) || G.act('quit', britain));
        out.expelled = G.act('expel', britain, russia) && G.coalitionOf(russia) === null;
        G.act('declare', britain, n('france'));
        G.passSeason();
        const french = G.warBetween(britain, n('france'));
        out.french = [french.a.join(), french.b.length].join('/');
        game.life.left = 9;
        out.call = [G.act('call', britain, french.id), french.a.length > 1, G.act('call', britain, french.id)].join();
        begin('prussia/Frederick William II', 'q');
        const friend = G.goodwill(prussia, britain);
        out.quit = [G.act('quit', prussia), G.coalitionOf(prussia), friend - G.goodwill(prussia, britain)].join();
        // You are asked: a partner attacked, history's wars, treaties. Nothing happens until you answer
        begin('russia/Catherine II', 'h');
        const asked = [];
        for (let t = 0; t < 15; t++) {
          G.passSeason();
          for (const q of game.life.news.splice(0)) if (q.ask) { asked.push(q.ask.kind + game.turn); G.answer(q, false); }
        }
        out.refused = [['peace5', 'war12', 'treaty15'].every((k) => asked.includes(k)), G.atWar(russia, sweden), G.atWar(russia, poland), province('Greater Poland').nation.id, game.life.log.some((e) => /divide up half/.test(e.text)), G.eventsSoFar().some((e) => /divide up half|Sweden make peace/.test(e.text))].join();
        begin('russia/Catherine II', 'h');
        for (let t = 0; t < 15; t++) { G.passSeason(); for (const q of game.life.news.splice(0)) if (q.ask) G.answer(q, true); }
        out.agreed = [G.atWar(russia, sweden), province('Greater Poland').nation.id, G.eventsSoFar().filter((e) => /divide up half|Sweden make peace/.test(e.text)).length].join();
        // The most influential politician speaks for the French Republic
        begin('france/Emmanuel Joseph Sieyès', 'r');
        const france = n('france');
        const led = [];
        for (let t = 0; t < 15; t++) { G.passSeason(); led.push(G.isYours(france)); }
        out.republic = [led[11], led[13], game.life.news.some((q) => q.title === 'Power is yours'), G.yourArmies().length > 3].join();
        // Left alone, history goes as it did; and wars of rulers' making end some day
        out.history = [];
        for (let k = 0; k < 3; k++) {
          begin('swiss/' + n('swiss').people[3].name, 'k' + k);
          for (let t = 0; t < 15; t++) G.passSeason();
          out.history.push([G.atWar(russia, ottoman), G.atWar(france, n('austria')), G.atWar(france, britain), province('Greater Poland').nation.id, G.membersOf(G.coalitions[0]).length, game.life.news.filter((o) => !o.large && !/^Orders from|^You are (dismissed|forgiven)/.test(o.title)).length].join()); // but for a soldier's own affairs
          for (const e of game.life.log) if (/undefined|NaN|null|\[object/.test(e.text)) out.history.push(e.text);
        }
        out.size = JSON.stringify(game.life).length;
        G.setLife(null);
        return out;
      }))
    });
    apart.politics = aside((own) => own.evaluate(() => {
      const G = window.GAME;
      const { game } = G;
      const n = G.nationNamed;
      const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); };
      const again = (i) => { game.life.luck = 'x' + i; game.life.ran = []; game.life.left = 3; game.life.log = []; };
      const last = () => game.life.log.at(-1)?.text || '';
      const france = n('france');
      const province = (name) => G.provinces.find((v) => v.name === name);
      const out = { bad: [] };
      const MIRABEAU = 'france/Honoré, Count of Mirabeau';
      const NECKER = 'france/Jacques Necker';
      // Speeches come out as often as they say, calm or stir, and a 1 while stirring means prison
      begin(MIRABEAU, 'a');
      const v = G.here().province;
      game.life.influence = 6;
      const said = G.speechChance();
      const count = { calm: 0, jailed: 0, once: true };
      for (let i = 0; i < 600; i++) { again(i); game.life.unrest = {}; const was = G.unrestIn(v); G.act('speak', false); if (G.unrestIn(v) === was - 1) count.calm++; if (G.act('speak', false)) count.once = false; }
      for (let i = 0; i < 600; i++) { again(i); game.life.unrest = {}; game.life.revolts = {}; game.life.arrested = false; G.act('speak', true); if (game.life.arrested) count.jailed++; if (game.life.arrested !== /Rolled|arrested/.test(last())) out.bad.push(last()); }
      out.speech = [said, Math.round(count.calm / 6), Math.round(count.jailed / 6), count.once];
      game.life.arrested = true;
      G.passSeason();
      out.jail = game.life.left;
      // A pamphlet
      begin(MIRABEAU, 'b');
      let read = 0;
      for (let i = 0; i < 600; i++) { again(i); game.life.wealth = 1; game.life.influence = 5; G.act('publish'); read += game.life.influence - 5; if (game.life.wealth) out.bad.push('free pamphlet'); }
      out.pamphlet = Math.round(read / 6);
      // Laws: one a year, and each does what it says
      const law = (id, setUp) => {
        for (let i = 0; i < 200; i++) {
          begin(MIRABEAU, 'law' + id + i);
          game.life.treasury.france = 50;
          if (setUp) setUp();
          const was = { unrest: new Map(G.provinces.map((o) => [o, G.unrestIn(o)])), men: new Map(G.armies.map((a) => [a, a.men])), income: G.incomeOf(france), influence: game.life.influence, legacy: game.life.legacy };
          G.act('propose', id);
          if (!/It passes/.test(last())) continue;
          const changed = G.provinces.filter((o) => G.unrestIn(o) !== was.unrest.get(o) || G.revoltIn(o));
          return [changed.length, changed.every((o) => o.nation === france && (G.revoltIn(o) || Math.abs(G.unrestIn(o) - was.unrest.get(o)) === 1)), G.treasuryOf(france), G.incomeOf(france) >= was.income + 5 - changed.length ? 'richer' : G.incomeOf(france) - was.income,
            G.armies.filter((a) => a.men === was.men.get(a) + 10000).length > 2, game.life.influence - was.influence, game.life.legacy - was.legacy, Boolean(G.whyNoLaw(france, id))].join();
        }
        return 'never';
      };
      out.laws = ['nobles', 'bread', 'militia', 'trade'].map((id) => law(id));
      out.earns = G.fromLaws(france, 'earns');
      // Restless provinces make the ruler listen
      begin(MIRABEAU, 'c');
      const before = [G.crisis(france), G.appealChance()];
      for (const o of G.provincesOf(france)) game.life.unrest[o.name] = 4;
      out.crisis = [...before, G.crisis(france), G.appealChance()];
      // Denouncing: one loses 1 Influence, and a minister with none falls
      const necker = G.personByKey(NECKER);
      let won = 0;
      const told = G.denounceChance(necker);
      for (let i = 0; i < 600; i++) { again(i); game.life.sway = {}; const was = [game.life.influence, G.statsOf(necker).influence]; G.act('accuse', necker); const d = [game.life.influence - was[0], G.statsOf(necker).influence - was[1]]; if (d[1] === -1 && !d[0]) won++; else if (d[0] !== -1 || d[1]) out.bad.push('denounced ' + d); game.life.influence = was[0]; }
      out.denounce = [told, Math.round(won / 6)];
      game.life.sway = { [NECKER]: 1 - G.statsAtFirst(necker).influence };
      for (let i = 0; G.standingOf(necker) === 'ministers' && i < 50; i++) { again(i); G.act('accuse', necker); }
      out.fell = [G.careerOf(necker), G.standingOf(necker), G.ministers(france).includes(necker), G.act('accuse', necker)].join();
      // Office: only in the capital. Whoever held it goes, and you act as a minister
      begin(MIRABEAU, 'd');
      game.life.at = G.cities.find((c) => c.name === 'Marseille').id;
      const away = G.act('seek', 'finance');
      game.life.at = france.capital.id;
      const puysegur = G.holderOf(france, 'war');
      for (let i = 0; G.careerNow() === 'notables' && i < 100; i++) { again(i); G.act('seek', 'war'); }
      out.office = [away, G.careerNow(), G.careerOf(game.you), G.officeOf(game.you), G.careerOf(puysegur), G.act('publish')].join();
      // 1 Wealth for 15,000 men under a minister of war, and no more than 50,000 a season
      game.life.left = 3;
      game.life.treasury.france = 20;
      game.life.reserves.france = 100000;
      const army = G.fundable(france)[0];
      const deals = JSON.stringify(G.funding(game.you));
      G.act('fund', army, 30000);
      G.act('fund', army, 15000);
      out.fund = [deals, JSON.stringify(G.funding(game.you)), G.treasuryOf(france), G.columnsTo(army).map((c) => c.men).join('+'), G.act('fund', army, 15000)].join();
      // Ministers: taxes, works, pockets
      begin(NECKER, 'e');
      game.life.treasury.france = 20;
      const calmest = G.taxable()[0];
      const quiet = G.unrestIn(calmest);
      G.act('tax', calmest);
      out.tax = [G.treasuryOf(france), G.revoltIn(calmest) ? 'revolt' : G.unrestIn(calmest) - quiet, G.act('tax', calmest)].join();
      const angriest = G.improvable()[0];
      const angry = G.unrestIn(angriest);
      G.act('works', angriest);
      out.works = [G.treasuryOf(france), G.unrestIn(angriest) - angry].join();
      game.life.reserves.france = 100000;
      out.ordinary = G.funding(game.you).map((d) => d.join(':')).join();
      let caught = 0;
      for (let i = 0; i < 600; i++) {
        again(i); game.life.posts = {}; game.life.influence = 7; game.life.wealth = 0; game.life.treasury.france = 5;
        G.act('pocket');
        if (G.careerNow() === 'notables') { caught++; if (game.life.influence !== 5 || game.life.wealth || G.treasuryOf(france) !== 5) out.bad.push('caught'); } else if (game.life.wealth !== 3 || G.treasuryOf(france)) out.bad.push('pocketed');
      }
      out.caught = Math.round(caught / 6);
      // Advice: the nation does it, not you
      begin('france/Armand, Count of Montmorin', 'f');
      game.life.treasury.france = 40;
      const [spain, prussia] = [n('spain'), n('prussia')];
      const wish = (what, to, done) => { for (let i = 0; i < 300 && !done(); i++) { again(i); G.act('advise', what, to); } return last(); };
      out.advice = [wish('subsidy', spain, () => G.treasuryOf(france) === 20), G.goodwill(france, spain), wish('declare', prussia, () => game.life.declared.length)].join('|');
      G.passSeason();
      out.war = G.atWar(france, prussia);
      wish('peace', prussia, () => !G.atWar(france, prussia));
      out.peace = [G.atWar(france, prussia), G.act('declare', france, n('sweden')), G.officeOf(game.you)].join();
      // In the Republic a second arrest can be the last
      begin('france/Emmanuel Joseph Sieyès', 'g');
      for (let t = 0; t < 14; t++) G.passSeason();
      out.blade = [0, 0];
      const monarchy = G.isRepublic(n('spain'));
      for (let i = 0; i < 600; i++) { game.life.luck = 'b' + i; game.life.dead = ''; game.life.arrests = i % 2; G.jail(false); if (game.life.dead) out.blade[i % 2]++; }
      out.blade = [out.blade[0], Math.round(out.blade[1] / 3), monarchy, G.isRepublic(france)].join();
      // Your subjects ask you to sign their laws, and your ministers leave your treasury alone
      begin('russia/Catherine II', 'h');
      let asked = 0;
      for (let t = 0; t < 15; t++) {
        G.passSeason();
        for (const q of game.life.news.splice(0)) if (q.ask) { if (q.ask.kind === 'law') asked++; G.answer(q, q.ask.kind === 'law'); }
      }
      out.signed = [asked > 0, G.lawsOf(n('russia')).passed.length > 0, game.life.log.some((e) => /^You sign/.test(e.text))].join();
      // The computer's people: some rise, some fall, and nobody breaks anything
      out.rivals = { laws: 0, falls: 0, offices: 0, denounced: 0 };
      for (let k = 0; k < 6; k++) {
        begin(k % 2 ? NECKER : MIRABEAU, 'z' + k);
        for (let t = 0; t < 15; t++) {
          G.passSeason();
          const copy = JSON.parse(JSON.stringify(game.life));
          G.setLife(copy);
          for (const p of G.people) { const i = G.statsOf(p).influence; if (!(i >= 0 && i <= Math.max(10, G.statsAtFirst(p).influence))) out.bad.push(p.name + ' ' + i); }
          for (const o of G.nations) if (!(G.treasuryOf(o) >= 0)) out.bad.push('treasury ' + o.id);
          for (const c of game.life.columns) if (!(c.men > 0)) out.bad.push('column');
        }
        for (const e of game.life.log) {
          if (/undefined|NaN|null|\[object/.test(e.text)) out.bad.push(e.text);
          if (/passes a law/.test(e.text)) out.rivals.laws++;
          if (/fall from office/.test(e.text)) out.rivals.falls++;
          if (/ is now .*in place of/.test(e.text)) out.rivals.offices++;
          if (/ denounces you /.test(e.text)) out.rivals.denounced++;
        }
      }
      G.setLife(null);
      return out;
    }));
    // A politician and a minister, as they are played
    apart.reign = aside((own) => own.evaluate(() => {
      const G = window.GAME;
      const { game } = G;
      const n = G.nationNamed;
      const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); };
      const out = {};
      const [turks, russia] = ['ottoman', 'russia'].map(n);
      const province = (name) => G.provinces.find((v) => v.name === name);
      // Reinforcements come out of the reserves, for your own armies only
      begin('ottoman/Selim III', 'a');
      const army = G.armyById('ottoman/Army of Bosnia');
      const had = G.reserveOf(turks);
      out.send = [G.detachments(turks).at(-1) === had, G.act('send', army, had + 10000), G.act('send', G.armyById('russia/Suvorov’s Corps'), 10000), G.act('send', army, 30000), had - G.reserveOf(turks), game.life.left,
        G.columnsTo(army).map((c) => c.men + '@' + c.x.toFixed()).join() === '30000@' + turks.capital.x.toFixed()].join();
      const due = G.recruitsOf(turks);
      const now = G.reserveOf(turks);
      G.passSeason();
      out.grows = due > 9000 && G.reserveOf(turks) === now + due;
      // A new army: the cost, its men, and an officer promoted to lead it
      begin('ottoman/Selim III', 'b');
      const officer = G.unassigned(turks).find((p) => !G.aGeneral(p));
      out.cap = G.whyNoArmy(turks);
      window.CONTENT.armies.most.ottoman = 4;
      const was = [G.treasuryOf(turks), G.reserveOf(turks), { ...G.statsOf(officer) }, G.armies.length];
      const city = province('Anatolia').capital;
      out.refused = [G.act('found', turks, city, 20000, G.leaderOf(army)), G.act('found', russia, russia.capital, 10000, G.unassigned(russia)[0]), G.act('found', turks, G.cities.find((c) => c.name === 'Brusa' || c.name === 'Kherson'), 999, officer)].join();
      G.act('found', turks, city, 20000, officer);
      const fresh = G.armies.at(-1);
      const after = G.statsOf(officer);
      out.found = [G.armies.length - was[3], fresh.name, fresh.men, G.nearestCity(fresh) === city, G.leaderOf(fresh) === officer, G.aGeneral(officer), was[0] - G.treasuryOf(turks), was[1] - G.reserveOf(turks), after.wealth - was[2].wealth, after.influence - was[2].influence].join();
      const general = G.unassigned(turks).find(G.aGeneral);
      const plain = general && [G.treasuryOf(turks), G.statsOf(general).influence];
      if (general) G.act('found', turks, city, 10000, general);
      out.plain = !general || (plain[0] - G.treasuryOf(turks) === 3 && G.statsOf(general).influence === plain[1] && G.armies.at(-1).name === 'Second Army of Anatolia');
      for (let t = 0; t < 4; t++) G.passSeason();
      out.joined = [G.armyById(fresh.id).men, G.leaderOf(G.armyById(fresh.id)) === officer].join();
      // It is there after loading, and gone in another life
      const kept = JSON.parse(JSON.stringify(game.life));
      const count = G.armies.length;
      begin('ottoman/Selim III', 'c');
      const gone = G.armies.length;
      G.setLife(kept);
      out.kept = [count - gone > 0, G.armies.length === count, G.armyById(fresh.id).men].join();
      // Peace: a province beside the enemy can be given, and makes it easier
      begin('ottoman/Selim III', 'd');
      const gifts = G.concedable(turks, russia);
      const gift = gifts.find((v) => v.name === 'Yedisan');
      out.gifts = [gifts.length > 0, gifts.every((v) => v.nation === turks && G.provincesOf(russia).some((o) => G.areNeighbours(v, o))), G.bonusOf(turks, russia, { kind: 'concede', province: 'Yedisan' }) - G.bonusOf(turks, russia, { kind: 'keep' }) === G.siegeLength(gift), G.act('peace', turks, russia, { kind: 'concede', province: 'Lower Egypt' })].join();
      for (let i = 0; G.atWar(turks, russia) && i < 200; i++) { game.life.luck = 'p' + i; game.life.left = 3; game.life.ran = []; G.act('peace', turks, russia, { kind: 'concede', province: 'Yedisan' }); }
      out.given = [gift.nation.id, G.atWar(turks, russia), G.isOccupied(gift)].join();
      // Cards lie face down: what the computer does must not depend on which ones you have played
      const play = (value) => {
        begin('austria/Franz Moritz von Lacy', 'hidden');
        const foe = G.armyById('ottoman/Army of Bosnia');
        const mine = G.yourArmy();
        for (const a of G.armies) if (a !== mine && a !== foe) G.changeArmy(a, { men: 0 });
        G.recount();
        G.changeArmy(mine, { men: 30000, x: foe.x + 20, y: foe.y });
        game.life.hands['austria/Franz Moritz von Lacy'] = [value, value, value];
        G.passSeason();
        const b = game.life.battle;
        const answers = [];
        for (let k = 0; k < 3; k++) { while (!G.isYourTurn(b) && !b.over) { G.playOne(b); answers.push(b.moves.at(-1)[2]); } if (G.areHidden(b)) G.move(b, G.playable(b)[0] ?? null); }
        return answers.join();
      };
      out.blind = play(0) === play(7);
      // Beaten armies fall back towards a capital of their own, and not onto the enemy
      begin('austria/Franz Moritz von Lacy', 'hidden');
      const loser = G.armyById('ottoman/Army of Bosnia');
      const me = G.yourArmy();
      for (const a of G.armies) if (a !== me && a !== loser) G.changeArmy(a, { men: 0 });
      G.recount();
      G.changeArmy(me, { men: 30000, x: loser.x + 20, y: loser.y });
      game.life.hands['austria/Franz Moritz von Lacy'] = [7, 7, 7, 7];
      G.passSeason();
      const fight = game.life.battle;
      game.life.morale.ottoman = 0;
      const spot = { x: loser.x, y: loser.y };
      G.playOut(fight);
      const capitals = G.provincesOf(turks).map((v) => v.capital);
      const fell = G.far(loser, spot) / G.KM;
      out.retreat = [fight.winner === fight.mine, G.far(loser, me) > G.ZONE, fell > 60 && fell < 455, capitals.some((c) => G.far(c, loser) < G.far(c, spot) - 1)].join();
      // You read about battles on your own land, and about no others
      begin('ottoman/Selim III', 'e');
      const told = { some: 0, wrong: 0, left: 0 };
      for (let t = 0; t < 10; t++) {
        G.passSeason();
        for (const b of game.life.reports) {
          told.some++;
          if (b.land !== 'ottoman' || b.turn !== game.turn || !b.over || b.mine >= 0 || !game.life.log.some((o) => o.turn === game.turn && o.text.startsWith('Battle of ' + b.place))) told.wrong++;
        }
      }
      out.told = told;
      G.setLife(null);
      return out;
    }));
    const played = (who, tries) => aside(async (own) => {
      await own.evaluate((h) => { window.location.hash = h; }, 'play/' + who);
      await own.click('#btnBegin');
      await own.click('#tabActions');
      const titles = await own.locator('#actionList h3').allInnerTexts();
      const results = [];
      for (const text of tries) {
        await own.click(`#actionList button:enabled:text-is("${text}")`);
        results.push(await own.innerText('#actionResult'));
      }
      return [titles.join(), ...results];
    });
    apart.mirabeau = played('france/honore-count-of-mirabeau', ['Calm: −1 Unrest', 'Join', 'Propose']);
    apart.club = aside(async (own) => {
      await own.evaluate(() => { window.location.hash = 'play/france/honore-count-of-mirabeau'; });
      await own.click('#btnBegin');
      await own.click('#tabActions');
      await own.evaluate(() => { const G = window.GAME; G.game.life.wealth = 9; G.game.life.at = G.nationNamed('france').capital.id; G.fillActions(); });
      await own.fill('input[aria-label="Name of your faction"]', 'The <b>Lanterns</b>');
      await own.selectOption('select[aria-label="Cause"]', 'order');
      const kept = await own.inputValue('input[aria-label="Name of your faction"]');
      await own.click('#actionList button:text-is("Found It")');
      const founded = await own.innerText('#actionResult');
      await own.evaluate(() => { const G = window.GAME; G.game.life.support.own = 10; G.fillActions(); });
      await own.selectOption('select[aria-label="Demand"]', { label: 'Dismiss Jacques Necker' });
      await own.click('#actionList button:text-is("March!")');
      const marched = await own.innerText('#newsWindow');
      await own.click('#btnNewsYes');
      await own.click('#tabPolitics');
      return { kept, founded, marched, politics: await own.innerText('#politics'), bold: await own.locator('#politics b b').count() };
    });
    apart.factions = aside((own) => own.evaluate(() => {
      const G = window.GAME;
      const { game } = G;
      const france = G.nationNamed('france');
      const begin = (key, luck, turn = 0) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = turn; G.setLife({ ...G.newLife(game.you), luck }); game.life.at = game.nation.capital.id; };
      const again = (i) => { game.life.luck = 'x' + i; game.life.ran = []; game.life.left = 3; game.life.news = []; game.life.arrested = false; };
      const named = (list) => list.map((f) => f.id).join();
      const out = { bad: [] };
      const ROBESPIERRE = 'france/Maximilien Robespierre';
      begin(ROBESPIERRE, 'a');
      out.start = named(G.factionsOf(france));
      // Only the influential can found one
      game.life.wealth = 9;
      out.poor = [G.act('foundFaction', 'Mine', 'people'), (game.life.influence = 8, G.act('foundFaction', '  ', 'people')), G.act('foundFaction', 'Mine', 'people'), game.life.wealth, G.leadsFaction(), G.supportOf(G.yourFaction()), G.act('joinFaction', 'jacobins')].join();
      G.act('leaveFaction');
      out.left = [G.yourFaction(), named(G.factionsOf(france))].join('|');
      // Joining, and what it is worth
      game.life.left = 3;
      const before = G.appealChance();
      G.act('joinFaction', 'jacobins');
      game.life.support.jacobins = 6;
      out.joined = [G.leaderOfFaction(G.yourFaction()).name, G.leadsFaction(), G.backing(), G.backing('nobles'), G.backing('trade'), G.appealChance() > before, G.factionVotes(1), G.factionVotes(-1), /need|lead/i.test(G.whyNoUprising())].join();
      game.turn = 5;
      out.byTurn = [G.leaderOfFaction(G.yourFaction())?.name, named(G.factionsOf(france))].join('|'); // you have not earned it
      // Taking it over, as often as it says
      let won = 0;
      game.life.influence = 5;
      const said = G.takeoverChance();
      for (let i = 0; i < 400; i++) { again(i); game.life.influence = 5; game.life.faction = { id: 'jacobins', leads: false, tried: null }; G.act('takeOver'); if (G.leadsFaction()) won++; else if (game.life.influence !== 4 || G.act('takeOver')) out.bad.push('tried twice'); }
      out.takeover = [said, won / 4];
      // Rallying
      begin(ROBESPIERRE, 'b');
      G.act('joinFaction', 'jacobins');
      let more = 0;
      const rallies = G.rallyChance();
      for (let i = 0; i < 400; i++) { again(i); game.life.support.jacobins = 4; G.act('rally'); more += G.supportOf(G.yourFaction()) - 4; }
      out.rally = [rallies, more / 4];
      // Marching: as often as it says, and only where the government is
      const march = (set, demand) => {
        begin(ROBESPIERRE, 'm');
        game.life.faction = { id: 'jacobins', leads: true, tried: null };
        set();
        game.life.support.jacobins = 6;
        const chance = G.marchChance();
        const guard = G.guardOf();
        let wins = 0;
        let jailed = 0;
        for (let i = 0; i < 400; i++) {
          again(i); game.life.posts = {}; game.life.laws = {}; game.life.unrest = {}; game.life.revolts = {}; game.life.support.jacobins = 6; game.life.treasury.france = 99;
          if (!G.act('march', demand)) { out.bad.push('no march'); break; }
          const text = game.life.log.at(-1).text;
          const good = /gives way/.test(text);
          if (good) wins++; else if (game.life.arrested) jailed++;
          if (G.supportOf(G.yourFaction()) !== 3 || !game.life.news.length || good !== (demand.startsWith('law') ? /becomes law/ : demand.startsWith('office') ? /You are now/ : /dismissed/).test(text)) out.bad.push(text);
          if (/undefined|NaN|null/.test(text)) out.bad.push(text);
        }
        return [chance, wins / 4, jailed > 0, guard.total, guard.men];
      };
      out.law = march(() => {}, 'law:bread');
      out.won = march(() => { game.life.garrison = 0; }, 'law:nobles');
      out.office = march(() => { game.life.garrison = 0; }, 'office:war');
      out.dismiss = march(() => { game.life.garrison = 0; }, 'dismiss:france/Jacques Necker');
      game.life.at = G.cities.find((c) => c.name === 'Lyon').id;
      again(1);
      game.life.support.jacobins = 9;
      out.far = [G.act('march', 'law:bread'), G.whyNoUprising()].join();
      // The soldiers stay won over for a season more, and no longer
      begin(ROBESPIERRE, 'g');
      game.life.faction = { id: 'jacobins', leads: true, tried: null };
      for (let i = 0; i < 300 && !G.isWonOver(); i++) { again(i); game.life.wealth = 5; game.life.influence = 6; G.act('winGarrison'); if (!G.isWonOver() && !game.life.arrested) out.bad.push('let off'); }
      out.garrison = [G.isWonOver(), game.life.wealth, (G.passSeason(), G.isWonOver()), (G.passSeason(), G.isWonOver())].join();
      // History's leaders begin with theirs, and keep it
      begin('britain/Charles James Fox', 'f');
      out.fox = [G.yourFaction().id, G.leadsFaction(), G.factionVotes(0)].join();
      // The computer's rise too, and everything stays within bounds
      out.risings = 0;
      for (let k = 0; k < 3; k++) {
        begin('russia/Catherine II', 'w' + k);
        for (let t = 0; t < 30; t++) {
          G.passSeason();
          for (const q of game.life.news.splice(0)) if (q.ask) G.answer(q, false);
          for (const f of G.nations.flatMap(G.factionsOf)) if (!(G.supportOf(f) >= 0 && G.supportOf(f) <= 10)) out.bad.push(f.id);
        }
        out.risings += game.life.log.filter((e) => /leads .* through /.test(e.text)).length;
      }
      G.setLife(null);
      return out;
    }));
    apart.necker = played('france/jacques-necker', ['Levy', 'Fund', 'Advise']);
    apart.years = aside((own) => own.evaluate(() => {
      const G = window.GAME;
      const { game } = G;
      const begin = (key, luck) => { game.you = G.personByKey(key); game.nation = game.you.nation; game.turn = 0; G.setLife({ ...G.newLife(game.you), luck }); };
      const out = {};
      const everyone = G.everyone();
      // Everybody is a year older every four seasons, and has one birthday in them
      out.older = everyone.every((p) => G.yearsOf(p, 4) === G.yearsOf(p, 0) + 1 && G.yearsOf(p, 41) === G.yearsOf(p, 1) + 10);
      // Birthdays after the 65th are fatal one time in six, and nobody younger dies of age
      let [birthdays, deaths] = [0, 0];
      out.young = 0;
      out.wrong = [];
      for (let k = 0; k < 24; k++) {
        begin('france/Napoleone Buonaparte', 'age' + k);
        for (let t = 0; t < 12; t++) {
          const old = everyone.filter((p) => G.diedOn(p) === null);
          if (k < 3) G.passSeason();
          else { game.turn++; G.growOld(); } // the rest of a season is slow, and has nothing to do with it
          const gone = new Set(Object.keys(game.life.died).filter((key) => game.life.died[key] === game.turn));
          const due = old.filter((p) => G.yearsOf(p) > 65 && G.yearsOf(p) > G.yearsOf(p, game.turn - 1) && (G.diedOn(p) === null || gone.has(G.keyOf(p))));
          birthdays += due.length;
          deaths += gone.size;
          out.young += [...gone].filter((key) => !due.includes(G.personByKey(key))).length;
          if (G.standing().some((a) => G.leaderOf(a) && G.diedOn(G.leaderOf(a)) !== null)) out.wrong.push('led by the dead');
          for (const n of G.nations) {
            const crown = G.crownOf(n);
            if (crown && game.life.crowned[n.id] && G.diedOn(crown) !== null) out.wrong.push(n.id + ' is ruled by the dead');
          }
        }
      }
      out.rate = deaths / birthdays;
      // What somebody did in history does not happen once they are dead, nor does whatever follows from it
      begin('france/Napoleone Buonaparte', 'x');
      const says = (text) => G.eventsSoFar().some((e) => e.text.includes(text));
      game.turn = 9;
      out.history = [says('The old Dey dies'), says('Adam Smith dies')];
      game.life.died = { 'algiers/Muhammad ben Othman': 2, 'britain/Adam Smith': 2 };
      out.history.push(says('The old Dey dies'), says('Adam Smith dies'), G.diedOn(G.personByKey('britain/Adam Smith')));
      out.history = out.history.join();
      // You grow old as well, and sons follow their fathers
      const fates = { lived: 0, died: 0 };
      out.heir = '';
      const grow = () => { for (let t = 0; t < 4; t++) { game.turn++; G.growOld(); } };
      for (let k = 0; k < 60; k++) {
        begin('georgia/Prince Giorgi', 'heir' + k);
        grow();
        if (!out.heir && game.life.died['georgia/Erekle II']) out.heir = [G.headOf(game.nation) === game.you, G.careerOf(game.you), G.isYours(game.nation), game.life.news.some((o) => o.title === 'Power is yours')].join();
        begin('georgia/Erekle II', 'old' + k);
        grow();
        fates[game.life.dead ? 'died' : 'lived']++;
        if (game.life.dead) out.dead = game.life.dead;
      }
      out.fates = fates;
      // Marriage: women of 16 to 45, in every nation, and never family, the married or the enemy
      begin('france/Napoleone Buonaparte', 'm');
      const all = G.matches();
      out.matches = [all.length > 300, all.every((p) => p.sex === 'f' && G.yearsOf(p) >= 16 && G.yearsOf(p) <= 45), new Set(all.map((p) => p.nation)).size === G.nations.length, all.some((p) => G.isParent(p)),
        G.relationsOf(game.you).some((q) => all.includes(q.person))].join();
      const bride = all.find((p) => p.nation === game.nation && p.stats && p.stats[0] > 3);
      const said = G.marriageChance(bride);
      let yes = 0;
      for (let i = 0; i < 1500; i++) {
        begin('france/Napoleone Buonaparte', 'b' + i);
        G.act('marry', bride);
        yes += game.life.marriages.length;
      }
      out.chance = [said, Math.round(yes / 15)];
      for (let i = 0; !game.life.marriages.length || !out.once; i++) {
        begin('france/Napoleone Buonaparte', 'c' + i);
        G.act('marry', bride);
        if (!game.life.marriages.length) out.once = G.act('marry', all[5]) === false && game.life.left === 2;
      }
      const now = G.relationsOf(game.you).find((q) => q.person === bride);
      out.wed = [now.what, G.relationsOf(bride).some((q) => q.person === game.you && q.what === 'Husband'), game.life.wealth === 2 + bride.stats[0], G.whereIs(bride) === game.you.home, G.whyNoMarriage() !== '', G.act('marry', all[6])].join();
      game.life.died = { [G.keyOf(bride)]: 0 };
      out.widowed = G.whyNoMarriage() === '' && !G.matches().includes(bride);
      const why = (key) => { begin(key, 'w'); return G.whyNoMarriage(); };
      out.why = [/^You are married to Marie Antoinette/.test(why('france/Louis XVI')), /Church/.test(why('papal/Pius VI')), /too young/.test(why('france/Louis Joseph'))].join();
      const woman = G.people.find((p) => !p.real && p.sex === 'f' && !G.isParent(p) && G.yearsOf(p, 0) < 45) || G.personByKey('britain/Mary Wollstonecraft');
      begin(G.keyOf(woman), 'w');
      out.men = G.matches().length > 50 && G.matches().every((p) => p.sex === 'm' && G.yearsOf(p) >= 16);
      // Overdue orders
      begin('russia/Catherine II', 'o');
      const army = G.armyById('russia/Suvorov’s Corps');
      const far = G.choicesFor(army, 'conquer').at(-1)[0];
      G.giveOrder(army, 'conquer', far);
      for (let t = 0; t < 4 && !G.orderOf(army); t++) G.passSeason();
      const order = G.orderOf(army);
      out.order = Boolean(order) && [G.deadlineOf(order) === G.dateOf(order.due), G.wordsOf(order) === 'Conquer ' + far].join();
      if (order) order.due = game.turn;
      out.overdue = Boolean(order) && / \(overdue\)$/.test(G.deadlineOf(order));
      G.setLife(null);
      return out;
    }));
    apart.suitor = aside(async (own) => {
      await own.evaluate(() => { window.location.hash = 'play/france/napoleone-buonaparte'; });
      await own.click('#btnBegin');
      await own.click('#tabActions');
      const box = '#actionList section:has(h3:text-is("Seek Marriage"))';
      const text = await own.innerText(box);
      await own.click(box + ' .link');
      const sheet = [await own.innerText('#sheetAge'), await own.innerText('#btnMarry')].join();
      await own.click('#btnMarry');
      const answer = await own.innerText('#actionResult');
      const wed = await own.evaluate(() => Boolean(window.GAME.spouseOf(window.GAME.game.you)));
      const gone = (await own.locator(box).count()) === 0;
      await own.evaluate(() => { const G = window.GAME; G.select({ army: G.standing().find((a) => a.nation === G.game.nation && !G.orderOf(a)) }); });
      const ours = await own.innerText('#card');
      await own.evaluate(() => {
        const G = window.GAME;
        const a = G.standing().find((o) => o.nation === G.game.nation);
        G.game.life.orders = [{ army: a.id, nation: 'france', kind: 'defend', target: 'Burgundy', x: 0, y: 0, sent: 0, arrived: 0, due: 4, from: 'Louis XVI' }];
        G.select({ army: a });
      });
      const ordered = await own.innerText('#card');
      await own.evaluate(() => { const G = window.GAME; G.select({ army: G.standing().find((a) => a.nation.id === 'russia') }); });
      return { text, sheet, answer, wed, gone, ours, ordered, theirs: await own.innerText('#card') };
    });
    apart.sultan = aside(async (own) => {
      await own.evaluate(() => { window.location.hash = 'play/ottoman/selim-iii'; });
      await own.click('#btnBegin');
      await own.click('#tabPolitics');
      const empty = await own.innerText('#politics');
      await own.click('#tabActions');
      const closed = !(await own.isVisible('#politics'));
      const titles = await own.locator('#actionList h3').allInnerTexts();
      await own.selectOption('select[aria-label="How many"]', '20000');
      await own.click('#actionList button:text-is("Send")');
      const sent = await own.innerText('#actionResult');
      const full = await own.innerText('#actionList section:has(h3:text-is("Create New Army"))');
      await own.evaluate(() => { window.CONTENT.armies.most.ottoman = 3; window.GAME.fillActions(); });
      await own.click('#actionList button:text-is("Create Army")');
      const made = await own.innerText('#actionResult');
      await own.selectOption('select[aria-label="Nation"]', 'russia');
      await own.selectOption('select[aria-label="Terms"]', 'concede');
      const terms = [await own.locator('select[aria-label="Terms"] option').allInnerTexts(), await own.innerText('#actionList section:has(h3:text-is("Offer Peace"))')].join(' ');
      await own.evaluate(() => { const G = window.GAME; G.select({ army: G.armyById('ottoman/Army of Bosnia') }); });
      const card = await own.isVisible('#card button:text-is("Send Reinforcements")');
      // Seasons until there is a battle at home
      const reports = [];
      for (let t = 0; t < 8 && !reports.length; t++) {
        await own.click('#btnAdvance');
        for (let k = 0; k < 40 && await own.locator('dialog[open]').count(); k++) {
          if (await own.isVisible('#btnStaff')) await own.click('#btnStaff');
          else if (await own.isVisible('#btnResult')) {
            reports.push(await own.innerText('#battleWindow'));
            await own.click('#btnResult');
            reports.push(await own.innerText('#battleWindow'));
          } else if (await own.isVisible('#btnBattleOver')) await own.click('#btnBattleOver');
          else await own.click('#btnNewsYes');
        }
      }
      return { full, empty, closed, titles: titles.join(), sent, made, terms, card, reports: reports.slice(0, 2), shut: !(await own.locator('dialog[open]').count()) };
    });
    apart.nations = aside(async (own) => {
      const lost = [];
      for (const hash of await own.evaluate(() => window.GAME.nations.map((n) => 'play/' + n.id + '/' + n.people[0].id))) {
        await own.evaluate((h) => { window.location.hash = h; }, hash);
        await own.waitForTimeout(60);
        if (!(await own.evaluate(() => window.GAME.game.screen === 'map' && Number.isFinite(window.GAME.cam.scale)))) lost.push(hash);
      }
      return lost;
    });
    helping.forEach(serve);
    Object.values(apart).forEach((p) => p.catch(() => {})); // each is waited for below

    await page.goto(PAGE, { waitUntil: 'domcontentloaded' });
    check('home offers three things, in order', (await texts('#home nav button')).join('|') === 'Join the Online World|Load Campaign|Start Campaign', await texts('#home nav button'));
    await shot('home');
    await page.click('#btnOnline');
    check('the online world says it is not open', /not open yet/.test(await page.innerText('#onlineWindow')));
    await page.click('#onlineWindow button');
    await page.click('#btnLoad');
    check('with nothing saved, it says so', await page.isVisible('#noSaves'));
    await page.click('#loadWindow form button');

    const data = await ask(() => {
      const { nations, people, provinces, cities, provinceAt } = window.GAME;
      const c = window.CONTENT;
      const known = nations.flatMap((n) => Object.values(c.people[n.id]).flat().length).reduce((a, b) => a + b, 0);
      return {
        nations: nations.length, provinces: provinces.length, cities: cities.length, people: people.length, known, real: people.filter((p) => p.real).length,
        homeless: people.filter((p) => !p.home).map((p) => p.name),
        twins: nations.flatMap((n) => n.people.filter((p, i) => n.people.findIndex((q) => q.id === p.id) !== i).map((p) => p.name)),
        odd: people.filter((p) => !/^[a-z0-9-]+$/.test(p.id) || !p.born || /undefined|\/|^ | $|,$|--/.test(p.name + p.id)).map((p) => p.name),
        few: nations.filter((n) => n.people.length < 15).map((n) => n.id + n.people.length),
        gaps: nations.flatMap((n) => window.GAME.standings.filter((s) => s.id !== 'notables' && !n.people.some((p) => p.standing === s)).map((s) => n.id + ' ' + s.id)),
        strays: cities.filter((city) => { const v = provinceAt(city); return v !== city.province; }).map((city) => city.name),
        counts: nations.map((n) => n.id + ' ' + n.people.length).join(', ')
      };
    });
    console.log('     ' + JSON.stringify({ ...data, twins: undefined, strays: undefined }));
    check('33 nations', data.nations === 33, data.nations);
    check('everyone in data/people.js is in the game', data.known === data.real, [data.known, data.real]);
    check('everybody has a home', !data.homeless.length, data.homeless);
    check('no two in a nation share an address', !data.twins.length, data.twins);
    check('every name is whole', !data.odd.length, data.odd);
    check('every nation has at least 15 people', !data.few.length, data.few);
    check('every nation has all standings', !data.gaps.length, data.gaps);
    check('every city stands in its own province', !data.strays.length, data.strays);

    await page.click('#btnStart');
    await arrive('nations');
    check('Start Campaign leads to the factions', await page.isVisible('#nations') && (await texts('.nation')).length === 33);
    await shot('nations');
    await page.click('.nation:has-text("Kingdom of France")');
    await arrive('people');
    const list = await texts('.person');
    check('France lists the King first', list[0].startsWith('Louis XVI'), list[0]);
    check('and a business owner last', (await ask(() => window.GAME.game.nation.people.at(-1).standing.id)) === 'business');
    check('standings run from the top down', (await texts('#peopleList h2')).join('|').toUpperCase() === 'THE THRONE|MINISTERS AND COURT|GENERALS AND ADMIRALS|VOICES OF THE NATION|LOCAL ELITES|OFFICERS|BUSINESS OWNERS', await texts('#peopleList h2'));
    await shot('people');
    await page.click('#paths button:has-text("Military")');
    check('Military shows only the forces', (await texts('#peopleList h2')).length === 2, await texts('#peopleList h2'));
    await page.click('.person:has-text("Buonaparte")');
    await arrive('map');
    check('choosing someone leads to the map', await page.isVisible('#topBar') && page.url().endsWith('#play/france/napoleone-buonaparte'), page.url());
    check('the bar shows the National Treasury and Manpower, left of the date', /National Treasury\s+\d+ \([+−]?\d+\)\s+Manpower\s+[\d.]+ \(\+[\d.]+\)\s+Spring, 1789/i.test(await page.innerText('#topMiddle')), await page.innerText('#topMiddle'));
    check('the bar says who you are', /Napoleone Buonaparte\s+Second Lieutenant of Artillery/i.test(await page.innerText('#you')), await page.innerText('#you'));
    check('the year is announced', /The year is 1789/i.test(await page.innerText('#openingWindow')) && /Estates General/.test(await page.innerText('#openingText')));
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    check('and only OK closes it', await page.isVisible('#openingWindow'));
    await page.waitForTimeout(700);
    await shot('opening');
    await page.click('#btnBegin');
    check('which it does', !(await page.isVisible('#openingWindow')));
    await page.waitForTimeout(700);
    await shot('map');

    await page.click('#you');
    check('your name opens the character tab', await page.isVisible('#character') && (await page.getAttribute('#tabCharacter', 'aria-expanded')) === 'true');
    await page.click('#tabCharacter');
    check('the Character tab closes it', !(await page.isVisible('#character')));
    await page.click('#tabCharacter');
    const sheet = () => page.innerText('#character');
    check('the character tab opens on you', /This is you/.test(await sheet()) && (await page.innerText('#sheetAge')) === '19' && (await page.innerText('#sheetLegacy')) === '8' && /Second Lieutenant/.test(await sheet()), await sheet());
    check('with your family', /Joseph Buonaparte, 21, Brother[\s\S]*Pauline Buonaparte, 8, Sister/.test(await sheet()) && /Letizia Buonaparte, 38, Mother/.test(await sheet()), await sheet());
    await shot('character');
    await page.click('#sheetRelations li:has-text("Letizia") button');
    check('Go to Character leads to them', /LETIZIA/i.test(await page.innerText('#sheetName')) && /Napoleone Buonaparte, 19, Son \(you\)/.test(await sheet()), await sheet());
    await page.click('#btnBackToYou');
    await page.click('#sheetHome');
    await page.click('#btnCloseCharacter');
    check('your home opens, with you in it', /Living here/.test(await page.innerText('#card')) && /Buonaparte/.test(await page.innerText('#card')));
    await page.click('#card .link:has-text("Provence")');
    check('then its province', (await page.innerText('#cardTitle')).toUpperCase() === 'PROVENCE');
    await page.click('#card .link:has-text("Kingdom of France")');
    const france = await page.innerText('#card');
    check('and its nation, with its Manpower and Treasury', /Manpower\s+[\d.]+, \+1\.3 a season/.test(france) && /National Treasury\s+\d+ Wealth, [+−]?\d+ a season/.test(france) && /Army of Lorraine/.test(france), france);
    await page.click('#btnNation');
    await page.waitForTimeout(900);
    check('which My Nation opens as well', /Manpower/.test(await page.innerText('#card')));
    await shot('card');
    await page.click('#btnCloseCard');
    const at = await ask(() => { const { cities, toScreen } = window.GAME; return toScreen(cities.find((c) => c.name === 'Lyon')); });
    await page.mouse.click(at.x, at.y);
    check('a city on the map can be clicked', (await page.innerText('#cardTitle')).toUpperCase() === 'LYON');
    await page.keyboard.press('Escape');
    check('Escape closes the card', !(await page.isVisible('#card')));
    const before = await ask(() => window.GAME.cam.scale);
    await page.click('#btnZoomIn');
    check('zooming works', (await ask(() => window.GAME.cam.scale)) > before);
    await page.click('#btnWhole');
    await page.waitForTimeout(900);
    await shot('whole');

    // Seasons and events
    const events = () => page.innerText('#eventList');
    check('spring has its events', /Spring, 1789/.test(await events()) && /Estates General open/.test(await events()));
    await ask(() => window.GAME.select({ city: window.GAME.game.you.home }));
    await advance();
    check('and what is selected stays so', await page.isVisible('#card'));
    await page.click('#btnCloseCard');
    check('a season passes', (await page.innerText('#date')).toUpperCase() === 'SUMMER, 1789' && /^Summer, 1789[\s\S]*Bastille[\s\S]*Spring, 1789/.test(await events()), await events());
    await page.selectOption('#eventNation', 'spain');
    check('events can be read by nation', /Malaspina/.test(await events()) && !/Bastille/.test(await events()), await events());
    await page.selectOption('#eventNation', '');
    await page.click('#you');
    await shot('summer');
    await page.click('#btnCloseCharacter');
    await page.click('#btnEvents');
    await advance();
    check('minimized, the tab counts what is new', /\d new/.test(await page.innerText('#btnEvents')) && !(await page.isVisible('#eventList')), await page.innerText('#btnEvents'));
    await shot('minimized');
    await page.click('#btnEvents');
    await page.click('#btnGear');
    await page.click('#btnHome');
    check('leaving unsaved asks first', await page.isVisible('#quitWindow'));
    await page.click('#quitWindow button:has-text("Keep Playing")');
    await page.click('#btnGear');
    await page.click('#btnSave');
    check('a campaign can be saved', (await page.innerText('#saveStatus')) === 'Saved.');
    await page.reload({ waitUntil: 'domcontentloaded' });
    check('a refresh keeps your place', /Buonaparte/.test(await page.innerText('#you')) && /AUTUMN/i.test(await page.innerText('#date')) && !(await page.isVisible('#openingWindow')));
    await page.click('#btnGear');
    await page.click('#btnHome');
    await arrive('home');
    check('quitting leads home', await page.isVisible('#home'));
    await page.click('#btnLoad');
    check('the save is listed', /Napoleone Buonaparte[\s\S]*Kingdom of France, Autumn, 1789/.test(await page.innerText('#savedList')), await page.innerText('#savedList'));
    await shot('load');
    await page.click('#savedList button:has-text("Load")');
    await arrive('map');
    check('and loads', /AUTUMN/i.test(await page.innerText('#date')) && !(await page.isVisible('#openingWindow')));
    await page.goBack();
    await arrive('home');
    await page.click('#btnLoad');
    await page.click('#savedList .plain');
    check('deleting asks first', (await texts('#savedList li')).length === 1);
    await page.click('#savedList .plain');
    check('then deletes', (await texts('#savedList li')).length === 0 && await page.isVisible('#noSaves'));

    for (const [hash, shown] of [['#play/france/nobody', '#people'], ['#people/nowhere', '#nations'], ['#campaign/west', '#nations'], ['#play/%', '#nations']]) {
      await page.goto('about:blank');
      await page.goto(PAGE + hash, { waitUntil: 'domcontentloaded' });
      check('the address ' + hash + ' leads somewhere sensible', await page.isVisible(shown));
    }

    // History, as different people would live it
    const as = (who, turn) => ask(([key, t]) => {
      const G = window.GAME;
      G.game.you = G.personByKey(key);
      G.game.nation = G.game.you.nation;
      G.game.turn = t;
      G.setLife(G.newLife(G.game.you)); // begun so late, France has decided as it did
      const of = (k) => { const p = G.personByKey(k); return [G.careerOf(p), G.diedOn(p)]; };
      return {
        louis: of('france/Louis XVI'), leopold: of('tuscany/Peter Leopold'), francis: of('austria/Archduke Francis'), louisCharles: of('france/Louis Charles'),
        france: G.nationName(G.nationNamed('france')), austria: G.rulerOf(G.nationNamed('austria')), events: G.eventsSoFar().length
      };
    }, [who, turn]);
    const asNelson = await as('britain/Horatio Nelson', 15);
    check('by 1792 history has run its course', asNelson.louis[1] === 15 && asNelson.leopold[1] === 12 && /Francis II/.test(asNelson.francis[0]) && asNelson.france === 'French Republic' && asNelson.austria === 'Francis II', asNelson);
    const asLouis = await as('france/Louis XVI', 15);
    check('but not for Louis, if you are him', asLouis.louis[1] === null && /^King of/.test(asLouis.louis[0]) && !/Republic/.test(asLouis.france), asLouis);
    const asJoseph = await as('austria/Joseph II', 15);
    check('nor for Joseph', asJoseph.leopold[0] === 'Grand Duke of Tuscany' && asJoseph.leopold[1] === null && asJoseph.austria === 'Joseph II', asJoseph);
    const facts = await ask(() => {
      const G = window.GAME;
      G.game.turn = 0;
      G.game.you = null;
      const bad = { age: [], alone: [], families: [], keys: [], legacy: [] };
      const num = (p) => Number(G.ageOf(p).replace('about ', ''));
      for (const p of G.everyone()) {
        if (!(num(p) >= 0 && num(p) < 90)) bad.age.push(p.name);
        if (!Number.isInteger(G.legacyOf(p)) || G.legacyOf(p) < 0) bad.legacy.push(p.name);
        for (const { person, what } of G.relationsOf(p)) {
          const gap = num(person) - num(p);
          if (/^(Father|Mother)$/.test(what) && (gap < 14 || gap > 65)) bad.families.push([p.name, person.name, gap]);
          if (!p.real && /^(Husband|Wife|Father|Mother|Son|Daughter|Brother|Sister)$/.test(what) && !G.relationsOf(person).some((r) => r.person === p)) bad.families.push([p.name, person.name]);
        }
        if (!p.real && !p.stats && !G.relationsOf(p).length) bad.alone.push(p.name);
      }
      for (const e of G.timeline) for (const k of [e.who, e.crown, ...(e.dies || []), ...Object.keys(e.becomes || {})]) if (k && !G.personByKey(k)) bad.keys.push(k);
      for (const k of [...window.CONTENT.women, ...Object.keys(window.CONTENT.legacyOf)]) if (!G.personByKey(k)) bad.keys.push(k);
      for (const e of G.timeline) if (!e.nation || (e.after && !G.timeline.some((o) => o.id === e.after && o.turn <= e.turn))) bad.keys.push(e.text);
      for (const n of G.nations) if (!(window.CONTENT.openings[n.id] || '').length) bad.keys.push(n.id + ' opening');
      const of = (k) => G.legacyOf(G.personByKey(k));
      return { bad, everyone: G.everyone().length, legacy: [of('france/Louis XVI'), of('france/Napoleone Buonaparte'), of('france/Christophe-Philippe Oberkampf')], noKin: G.people.filter((p) => p.real && !G.relationsOf(p).length).length };
    });
    console.log('     ' + JSON.stringify({ everyone: facts.everyone, noKin: facts.noKin }));
    for (const [what, list] of Object.entries(facts.bad)) check('nothing odd about ' + what, !list.length, list.slice(0, 12));
    check('Legacy: a King 25, Napoleon 8, a cotton printer 2', facts.legacy.join() === '25,8,2', facts.legacy);

    await ask(() => {
      window.sessionStorage.setItem('crowns-and-cannon-current-1', JSON.stringify({ nation: 'france', person: 'marie-antoinette', turn: 15, begun: true, unsaved: false }));
      window.location.hash = 'play/france/marie-antoinette';
    });
    await page.waitForTimeout(100);
    await page.reload({ waitUntil: 'domcontentloaded' });
    check('your career is up to date after a refresh', /Prisoner/.test(await page.innerText('#youCareer')), await page.innerText('#youCareer'));
    await ask(() => { window.location.hash = 'play/saxony/camillo-marcolini'; });
    await page.waitForTimeout(100);
    check('a long career leaves the date alone', await ask(() => document.getElementById('topLeft').getBoundingClientRect().right < document.getElementById('date').getBoundingClientRect().left));

    // Assets
    const property = await ask(() => {
      const G = window.GAME;
      G.game.turn = 0;
      G.game.you = null;
      const count = {};
      for (const a of G.assets) count[a.kind.id] = (count[a.kind.id] || 0) + 1;
      const at = (v, id) => v.cities.flatMap(G.assetsIn).filter((a) => a.kind.id === id);
      const owner = (name) => { const o = G.ownerOf(G.assets.find((a) => a.name === name)); return o.name || o; };
      const names = G.assets.map((a) => a.name + '/' + a.city.name);
      const before = owner('The Hofburg');
      G.game.turn = 15;
      G.game.you = G.nationNamed('swiss').people[0];
      G.setLife(G.newLife(G.game.you));
      const after = [owner('The Hofburg'), owner('Palace of Versailles')];
      G.game.turn = 0;
      G.game.you = null;
      G.setLife(null);
      const wanted = Object.entries(window.CONTENT.assets.owners).flatMap(([kind, posts]) => G.people.filter((p) => posts.includes(p.position)).map((p) => [kind, p]));
      return {
        count, total: G.assets.length,
        bare: G.provinces.filter((v) => !at(v, 'capitol').length || !at(v, 'farm').length || v.capital !== at(v, 'capitol').find((a) => a.city === v.capital)?.city).map((v) => v.name),
        noPort: G.cities.filter((c) => c.port !== G.assetsIn(c).some((a) => a.kind.id === 'port')).map((c) => c.name),
        twice: names.filter((n, i) => names.indexOf(n) !== i),
        unknown: Object.keys(window.CONTENT.assets.land).filter((n) => !G.provinces.some((v) => v.name === n)),
        landless: wanted.filter(([kind, p]) => !G.assetsOf(p).some((a) => a.kind.id === kind)).map(([kind, p]) => p.nation.id + ' ' + p.position),
        owners: [owner('Jouy Cotton Works'), owner('Palace of Versailles'), before, ...after]
      };
    });
    console.log('     ' + JSON.stringify(property));
    check('every province has a capitol building and farms', !property.bare.length && !property.unknown.length, property);
    check('every harbour has a port, and nothing is there twice', !property.noPort.length && !property.twice.length, property);
    check('everyone whose living needs an asset has one', !property.landless.length, property.landless);
    check('owners are right, and change with the crown', property.owners.join() === 'Christophe-Philippe Oberkampf,Louis XVI,Joseph II,Archduke Francis,The State', property.owners);

    await ask(() => { window.location.hash = 'play/france/christophe-philippe-oberkampf'; });
    await page.waitForTimeout(100);
    await page.click('#btnBegin');
    await page.click('#tabCharacter');
    await page.click('#sheetAssets button');
    await page.waitForTimeout(950);
    check('Go to Asset leads to it', /Jouy Cotton Works/i.test(await page.innerText('#cardTitle')) && /Printed cottons/.test(await page.innerText('#card')), await page.innerText('#card'));
    await shot('asset');
    await page.click('#card .link:has-text("Versailles")');
    check('a city lists its assets', /Palace of Versailles/.test(await page.innerText('#card')) && /Sèvres/.test(await page.innerText('#card')));
    await page.click('#btnCloseCharacter');
    await page.click('#btnNation');
    await page.waitForTimeout(850);
    await shot('assets-nation');
    const badge = await ask(() => {
      const G = window.GAME;
      for (let y = 140; y < 800; y += 6) for (let x = 400; x < 1100; x += 6) { const a = G.assetAt(x, y); if (a) return { x, y, name: a.name }; }
      return null;
    });
    await page.mouse.click(badge.x, badge.y);
    check('a badge on the map opens its asset', (await page.innerText('#cardTitle')).toLowerCase() === badge.name.toLowerCase(), badge);
    await page.selectOption('#assetFilter', 'shipyard');
    await page.click('#btnWhole');
    await page.waitForTimeout(850);
    await shot('shipyards');
    await page.selectOption('#assetFilter', 'close');

    // What the map shows
    await page.click('#btnNation');
    await page.waitForTimeout(850);
    const onMap = () => ask(() => {
      const G = window.GAME;
      G.drawLabels();
      const found = { armies: 0, assets: 0 };
      for (let y = 140; y < 800; y += 6) for (let x = 400; x < 1100; x += 6) { if (G.armyAt(x, y)) found.armies++; if (G.assetAt(x, y)) found.assets++; }
      return found;
    });
    const layer = (name) => page.click('[data-layer="' + name + '"]');
    const both = await onMap();
    await layer('armies');
    const noArmies = await onMap();
    await layer('assets');
    const neither = await onMap();
    await layer('armies');
    const noAssets = await onMap();
    await shot('no-assets');
    check('Armies and Assets each turn on and off', both.armies > 0 && both.assets > 0 && noArmies.armies === 0 && noArmies.assets > 0 && !neither.armies && !neither.assets && noAssets.armies > 0 && noAssets.assets === 0, { both, noArmies, neither, noAssets });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await arrive('map');
    check('and stay so after a refresh', (await page.getAttribute('[data-layer="assets"]', 'aria-pressed')) === 'false' && await page.isDisabled('#assetFilter') && (await page.getAttribute('[data-layer="armies"]', 'aria-pressed')) === 'true');
    await layer('assets');

    // Actions: everywhere, by the rules
    const rules = await ask(() => {
      const G = window.GAME;
      const was = { you: G.game.you, life: G.game.life, nation: G.game.nation, turn: G.game.turn };
      const bad = { stranded: [], slow: 0, seas: [], build: [], goods: [], wealth: [] };
      G.game.you = G.personByKey('france/Christophe-Philippe Oberkampf');
      G.game.nation = G.game.you.nation;
      G.setLife(G.newLife(G.game.you));
      const links = new Map();
      for (const c of G.cities) {
        G.game.life.at = c.id;
        const near = G.withinReach();
        links.set(c, near);
        if (!near.length) bad.stranded.push(c.name);
        if (!G.buildable().length || G.buildable().some((o) => !o.cost || !o.name || o.name.includes('undefined'))) bad.build.push(c.name);
        if (c.port && (!G.goodsHere().length || G.goodsHere().some((g) => !(g.cost > 0)))) bad.goods.push(c.name);
      }
      const seen = new Set([G.nationNamed('france').capital]);
      for (const c of seen) for (const d of links.get(c)) seen.add(d);
      const cut = G.cities.filter((c) => !seen.has(c)).map((c) => c.name);
      const named = new Set([...G.cities.map((c) => c.name), ...G.provinces.map((v) => v.name)]);
      bad.seas = Object.values(G.RULES.seas).flat().filter((n) => !named.has(n));
      for (const p of G.people) if (!(G.newLife(p).wealth > 0) && parseInt(G.ageOf(p, 0).replace('about ', ''), 10) >= 16) bad.wealth.push(p.name);
      const way = (a, b) => { G.game.life.at = a; return G.wayTo(G.cityNamed(b)); };
      const ways = [way('france/Paris', 'france/Rouen'), way('france/Paris', 'france/Marseille'), way('france/Nantes', 'portugal/Lisbon'), way('venice/Venice', 'hanover/Hamburg'), way('britain/London', 'france/Calais'), way('egypt/Suez', 'egypt/Alexandria')];
      const ids = new Set(G.cities.map((c) => c.id));
      const assetIds = new Set(G.assets.map(G.assetId));
      Object.assign(G.game, was);
      G.setLife(was.life);
      return { bad, cut, ways, unique: ids.size === G.cities.length && assetIds.size === G.assets.length };
    });
    for (const k of ['stranded', 'seas', 'build', 'goods', 'wealth']) check('actions work from everywhere: ' + k, !rules.bad[k].length, rules.bad[k]);
    check('the whole world can be reached', !rules.cut.length && rules.unique, rules.cut);
    check('by road next door, by sea within range, and no further', rules.ways.join() === 'road,,sea,,sea,road', rules.ways);

    // Actions: through the tab, as a cotton printer
    await ask(() => {
      window.sessionStorage.clear();
      window.location.hash = 'people/france';
    });
    await arrive('people');
    await page.click('#peopleList a:has-text("Oberkampf")');
    await arrive('map');
    await page.click('#btnBegin');
    await page.click('#tabActions');
    const wealth = async () => Number(await page.innerText('[data-fact="Wealth"]'));
    check('a cotton printer has six actions, and three to spend', (await page.locator('#actionList h3').allInnerTexts()).join() === 'Travel,Run Your Business,Expand or Build,Trade Goods,Lend Money,Bid for a Contract,Seek Marriage' && /3 left/.test(await actions()) && (await wealth()) === 8, await actions());
    await page.waitForTimeout(1450);
    await shot('actions');
    await page.click('#actionList button:has-text("Run: +3")');
    check('running the works earns', (await wealth()) === 11 && /You run Jouy Cotton Works/.test(await actions()) && /2 left/.test(await actions()), await actions());
    check('but once a season', await page.isDisabled('#actionList button:has-text("Run: +3")'));
    await page.click('#actionList button:has-text("Expand: 5")');
    check('expanding costs, and earns more', (await wealth()) === 6 && (await page.isVisible('#actionList button:has-text("Run: +4")')), await actions());
    await page.click('#actionList button:has-text("Lend 3")');
    check('money can be lent', (await wealth()) === 3 && /They owe you 4 in Spring, 1790/.test(await actions()), await actions());
    check('three actions, and no more', await ask(() => [...document.querySelectorAll('#actionList .btn')].every((b) => b.disabled)) && /0 actions left/.test(await page.innerText('#btnAdvance')));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.click('#tabActions');
    check('a refresh gives none back', (await wealth()) === 3 && /None left/.test(await actions()), await actions());
    check('your deeds are among the events', /You run Jouy/.test(await events()));
    await page.click('#tabCharacter');
    check('and your debtors on your sheet', /Owes you 4/.test(await sheet()) && !(await page.isVisible('#actions')), await sheet());
    await advance();

    // A voyage: Paris is on no sea, so by road to Rouen, then by ship
    const travelTo = async (name) => {
      await ask((n) => { const G = window.GAME; G.select({ city: G.cities.find((c) => c.name === n) }); }, name);
      await page.click('#card .btn:has-text("Travel Here")');
    };
    await page.click('#tabActions');
    await travelTo('Rouen');
    check('the card takes you there', (await page.innerText('[data-fact="Location"]')) === 'Rouen' && /You are here/.test(await page.innerText('#card')), await page.innerText('#card'));
    await page.click('#actionList button:has-text("Buy 1")');
    const paid = 3 - (await wealth());
    check('goods can be bought at a port', paid > 0 && /You paid/.test(await actions()), await actions());
    await ask(() => { const G = window.GAME; G.select({ city: G.cities.find((c) => c.name === 'Lisbon') }); });
    check('and ports say what they pay', /Pays for/.test(await page.innerText('#card')), await page.innerText('#card'));
    await page.waitForTimeout(850);
    await shot('trade');
    await travelTo('Lisbon');
    await advance();
    const purse = await wealth();
    await page.click('#actionList button:has-text("Sell for")');
    check('and sold at another for more', (await wealth()) > purse + paid && /a profit of/.test(await actions()), await actions());
    check('nobody bids for contracts abroad', /in your own nation/.test(await actions()));
    await page.click('#btnGear');
    await page.click('#btnSave');
    const saved = await ask(() => JSON.stringify(window.GAME.game.life));
    await page.click('#btnHome');
    await arrive('home');
    await page.click('#btnLoad');
    await page.click('#savedList button:has-text("Load")');
    await arrive('map');
    check('a saved campaign keeps it all', saved === await ask(() => JSON.stringify(window.GAME.game.life)));

    // A longer life, straight through the rules
    const years = await ask(() => {
      const G = window.GAME;
      const { game } = G;
      const begin = (key) => {
        game.you = G.personByKey(key);
        game.nation = game.you.nation;
        game.turn = 0;
        G.setLife(G.newLife(game.you));
      };
      const out = {};
      begin('france/Christophe-Philippe Oberkampf');
      game.life.wealth = 40;
      out.start = G.legacyOf(game.you);
      const plan = G.buildable().find((o) => o.kind === 'manufactory');
      out.built = G.act('build', plan) && G.assetsOf(game.you).length === 2 && !G.act('build', plan);
      out.notYet = !G.act('run', G.businesses().find((b) => b.why.startsWith('Being built')).id);
      out.refused = [G.act('sell'), G.act('travel', G.cityNamed('russia/Moscow')), G.act('lend', G.borrowers()[0], 5)].some(Boolean) === false && game.life.left === 2;
      G.passSeason();
      out.ready = G.businesses().filter((b) => !b.why).length === 2;
      game.life.at = 'france/Paris';
      let tries = 0;
      while (game.life.contract === null && tries++ < 40) if (!G.act('bid')) G.passSeason();
      out.won = game.life.contract !== null;
      const at = game.life.legacy;
      for (let i = 0; i < 4; i++) G.passSeason();
      out.kept = game.life.contract === null && game.life.legacy === at + 1;
      out.legacy = G.legacyOf(game.you) - out.start;
      const debtors = G.borrowers().slice(0, 12);
      game.life.wealth = 100;
      for (const p of debtors) { if (game.life.left === 0) G.passSeason(); G.act('lend', p, 6); }
      for (let i = 0; i < 6; i++) G.passSeason();
      out.settled = !game.life.loans.length;
      out.unpaid = game.life.favours.length;
      // Everyone in business has something to run, in the city they start in or another
      out.idle = G.people.filter((p) => p.standing.id === 'business').filter((p) => { begin(G.keyOf(p)); return !G.businesses().length; }).map((p) => p.name);
      begin('france/Napoleone Buonaparte');
      out.soldier = !G.act('run', 'trade') && !G.act('build', G.buildable()[0]) && G.act('travel', G.withinReach()[0]);
      // Three ways to spend two years
      const year = (key, play) => { begin(key); for (let i = 0; i < 8; i++) { play(); G.passSeason(); } return game.life.wealth; };
      const steady = () => {
        for (const a of G.expandable()) G.act('expand', a);
        for (const b of G.businesses()) G.act('run', b.id);
      };
      const builder = () => {
        for (const b of G.businesses()) G.act('run', b.id);
        for (const a of G.expandable()) G.act('expand', a);
        const o = G.buildable().find((p) => p.kind === 'manufactory' && p.cost <= game.life.wealth);
        if (o) G.act('build', o);
      };
      out.two_years = [year('france/Christophe-Philippe Oberkampf', steady), year('france/Christophe-Philippe Oberkampf', builder), G.businesses().reduce((n, b) => n + b.earns, 0), year('britain/James Watt', steady)];
      G.setLife(null);
      return out;
    });
    console.log('     ' + JSON.stringify(years));
    for (const k of ['built', 'notYet', 'refused', 'ready', 'won', 'kept', 'settled', 'soldier']) check('a life in business: ' + k, years[k], years);
    check('Legacy grows with what you do', years.legacy >= 2, years);
    check('nobody in business is idle', !years.idle.length, years.idle);

    // Officers: the rules
    const mirabeau = await apart.mirabeau;
    check('a politician has six actions and Travel', mirabeau[0].startsWith('Travel,Give a Speech,Publish a Pamphlet,Join or Found a Faction,Petition the Ruler,Lead a March,Denounce a Minister') && /^You speak to the people of Provence/.test(mirabeau[1]) && /^You join the Jacobins, led by Emmanuel Joseph Sieyès/.test(mirabeau[2]) && /^You propose a law, Tax the Nobles/.test(mirabeau[3]), mirabeau);
    const fac = await apart.factions;
    const asSaid = ([said, was]) => Math.abs(said - was) < 7;
    check('founding a faction takes Influence 8, 3 Wealth and a name', fac.start === 'jacobins,court' && fac.poor === 'false,false,true,6,true,2,false' && fac.left === '|jacobins,court', fac);
    check('a faction helps with petitions and votes, but not against its cause', fac.joined === 'Emmanuel Joseph Sieyès,false,2,3,2,true,6,0,true' && fac.byTurn === 'Emmanuel Joseph Sieyès|jacobins,court,cordeliers,society', fac);
    check('taking one over and rallying work as often as they say', asSaid(fac.takeover) && asSaid(fac.rally), fac);
    check('marches work as often as they say, and do what was asked', [fac.law, fac.won, fac.office, fac.dismiss].every((m) => asSaid(m) && m[2]) && fac.law[4] > 0 && !fac.won[4] && fac.won[0] > fac.law[0] && /^false,Go to Paris/.test(fac.far), fac);
    check('soldiers are won over for two seasons', fac.garrison === 'true,4,true,false', fac.garrison);
    check('leaders of 1789 begin with their factions, and the computer’s march too', fac.fox === 'whigs,true,10' && fac.risings > 0 && !fac.bad.length, fac);
    const club = await apart.club;
    check('a faction can be founded and led from the tab', club.kept === 'The <b>Lanterns</b>' && /^You found a faction in Paris: The <b>Lanterns<\/b>/.test(club.founded) && /Jacques Necker is dismissed/.test(club.marched) && /\(yours\)/.test(club.politics) && /Jacobins/.test(club.politics) && !club.bold, club);
    const neckers = await apart.necker;
    check('a minister has five actions and Travel', neckers[0] === 'Travel,Levy a Tax,Public Works,Fund an Army,Advise the Ruler,Line Your Pockets' && /\+15 to the National Treasury/.test(neckers[1]) && /^You spend 2 .*10,000 men form up in Paris/.test(neckers[2]) && /^You advise Louis XVI/.test(neckers[3]), neckers);
    const aged = await apart.years;
    check('everybody is a year older every four seasons', aged.older);
    check('after 65, one birthday in six is the last', Math.abs(aged.rate - 1 / 6) < 0.03 && !aged.young && !aged.wrong.length, aged);
    check('the dead take no part in history', aged.history === 'true,true,false,false,2', aged.history);
    check('you grow old too, and heirs follow', aged.heir === 'true,King of Kartli and Kakheti,true,true' && aged.fates.died > 2 && aged.fates.lived > 30 && /^Died in .+ at the age of 69\.$/.test(aged.dead), aged);
    check('women of 16 to 45 can be asked, in every nation', aged.matches === 'true,true,true,false,false' && aged.men, aged);
    check('proposals are accepted as often as they say', Math.abs(aged.chance[0] - aged.chance[1]) < 5, aged.chance);
    check('a marriage brings a dowry, and only one at a time', aged.wed === 'Wife,true,true,true,true,false' && aged.once && aged.widowed && aged.why === 'true,true,true', aged);
    check('orders have a deadline', aged.order === 'true,true' && aged.overdue, aged);
    const suitor = await apart.suitor;
    check('Seek Marriage is in the actions tab and on her page', /Chance: \d+%/.test(suitor.text) && /^\d\d,Seek Marriage \(\d+%\)$/.test(suitor.sheet) && (suitor.wed ? /^You marry / : / turns you down /).test(suitor.answer) && suitor.gone === suitor.wed, suitor);
    check('an army’s box shows its orders and their deadline', /Current Orders\s+None: its general decides/.test(suitor.ours) && /Current Orders\s+Defend Burgundy\s+Deadline\s+Spring, 1790/.test(suitor.ordered) && /Current Orders\s+Unknown/.test(suitor.theirs), suitor);
    const sultan = await apart.sultan;
    check('the Politics tab shows the Revolution', /The French Revolution[\s\S]*Kingdom of France[\s\S]*Decided so far/.test(sultan.empty) && sultan.closed, sultan);
    check('a monarch sends reinforcements and creates armies, if there are not too many', /no more than 2 armies/.test(sultan.full) && /Send Reinforcements,Create New Army/.test(sultan.titles) && !/Request/.test(sultan.titles) && /^You send reinforcements\. 20,000 men leave Constantinople/.test(sultan.sent) && /^You found the (Second )?Army of/.test(sultan.made) && sultan.card, sultan);
    check('peace offers the status quo, or a concession', /Status Quo,Offer Territorial Concession/.test(sultan.terms) && /gives up/.test(sultan.terms), sultan.terms);
    check('a report names the sides, and keeps the result until you ask', sultan.reports.length === 2 && /Battle of .+ \(1[78]\d\d\)/i.test(sultan.reports[0]) && /vs/.test(sultan.reports[0]) && !/Victory|fallen/.test(sultan.reports[0]) && /: Victory[\s\S]*fallen/.test(sultan.reports[1]) && sultan.shut, sultan.reports);
    const reign = await apart.reign;
    check('rulers send 10,000 or more from the reserves, which grow', reign.send === 'true,false,false,true,30000,2,true' && reign.grows, reign);
    check('rulers found new armies', reign.cap === 'Your nation can have no more than 2 armies at once.' && reign.refused === 'false,false,false' && reign.found === '1,Army of Anatolia,1000,true,true,true,4,20000,1,1' && reign.plain, reign);
    check('the troops join them, and they are saved', reign.joined === '21000,true' && reign.kept === 'true,true,21000', reign);
    check('a province beside the enemy can be offered for peace', reign.gifts === 'true,true,true,false' && reign.given === 'russia,false,false', reign);
    check('nobody looks at cards face down', reign.blind, reign.blind);
    check('beaten armies fall back to a provincial capital', reign.retreat === 'true,true,true,true', reign.retreat);
    check('battles on your land are reported', reign.told.some > 2 && !reign.told.wrong, reign.told);
    const pol = await apart.politics;
    const about = (a, b) => Math.abs(a - b) < 7;
    check('speeches work as often as they say, once a season in each province, and a 1 is prison', about(pol.speech[0], pol.speech[1]) && pol.speech[0] > 10 && about(pol.speech[2], 17) && pol.speech[3] && pol.jail === 1, pol);
    check('a pamphlet is read on a 5 or 6', about(pol.pamphlet, 33), pol.pamphlet);
    check('laws do what they say, one a year', pol.laws[0].startsWith('2,true,50,') && /,1,3,true$/.test(pol.laws[0]) && /^\d\d?,true,20,/.test(pol.laws[1]) && /^3,true,50,.*,true,1,3,true$/.test(pol.laws[2]) && pol.laws[3] === '0,true,50,-3,false,1,3,true' && pol.earns === 1, pol.laws);
    check('unrest makes the ruler listen', pol.crisis[2] === 3 && pol.crisis[3] > pol.crisis[1] + 20, pol.crisis);
    check('denouncing costs one side Influence, and ministers fall', about(...pol.denounce) && pol.fell === 'Former minister,notables,false,false', [pol.denounce, pol.fell]);
    check('office is won in the capital, and its holder goes', pol.office === 'false,ministers,Minister of War,war,Former minister,false', pol.office);
    check('2 Wealth raises 10,000 men, or 15,000 for a minister of war, up to 50,000', pol.fund === '[[2,15000],[4,30000],[6,45000],[8,50000]],[[2,5000]],14,30000+15000,false' && pol.ordinary === '2:10000,4:20000,6:30000,8:40000,10:50000', [pol.fund, pol.ordinary]);
    check('taxes, works and pockets', /^35,(1|revolt),false$/.test(pol.tax) && pol.works === '25,-1' && about(pol.caught, 17), pol);
    check('rulers follow advice', /sends 20 Wealth from its treasury.*\|3\|.*declares war on Prussia/.test(pol.advice) && pol.war && pol.peace === 'false,false,foreign', [pol.advice, pol.war, pol.peace]);
    check('a second arrest in the Republic can be the last', /^0,(2[6-9]|3\d|40),false,true$/.test(pol.blade), pol.blade);
    check('a ruler is asked to sign laws', pol.signed === 'true,true,true', pol.signed);
    check('the computer’s politicians and ministers scheme, and break nothing', !pol.bad.length && Object.values(pol.rivals).every((k) => k > 0), [pol.bad.slice(0, 5), pol.rivals]);
    const career = await apart.army;
    career.climbs.push(await apart.fighters);
    console.log('     ' + JSON.stringify(career));
    check('every officer has a rank, and somebody over them', !career.noSuperior.length && !career.odd.length && !career.lost.length, career);
    const near = (n, percent) => Math.abs(n / 10 - percent) < 5;
    check('fights go as often as they say', career.tally.dead > 15 && career.tally.dead < 70 && near(career.tally.wounded, 15) && near(career.tally.won / (1 - career.tally.dead / 1000), career.tally.said), career.tally);
    check('nobody passes Captain without a victory, those who win do, and all keep their arm', career.climbs[0] > 2.5 && career.climbs[0] <= 3 && career.climbs[1] > 4 && career.titles.join() === 'Second Lieutenant of Artillery,Lieutenant of Artillery,Captain of Artillery,Major of Artillery,Colonel of Artillery,Major-General', [career.climbs, career.titles]);
    check('setbacks, wounds and other careers’ actions', career.floor && career.wound && career.refused, career);

    // Wealth, Influence and Command for everybody, and unrest everywhere
    const world = await apart.world;
    console.log('     ' + JSON.stringify(world));
    check('Napoleon begins with 2 Wealth, 1 Influence and 4 Command', JSON.stringify(world.napoleon) === '{"wealth":2,"influence":1,"command":4}', world.napoleon);
    check('everybody has all three, and every real person their own', ![world.unknown, world.without, world.odd].some((l) => l.length), world);
    check('every province has unrest', ![world.twins, world.lost, world.blank, world.idle].some((l) => l.length), world);
    check('a roll below the unrest is a revolt of its size', world.dice.every((share, i) => Math.abs(share - i / 6) < 0.05), world.dice);
    check('revolts are beaten, and wear down', world.beaten === 30000 && world.over, world);

    const unknown = require('fs').readdirSync(path.join(__dirname, '..')).filter((d) => ['game', 'map', 'ui'].includes(d)).flatMap((d) => require('fs').readdirSync(path.join(__dirname, '..', d)).map((f) => d + '/' + f));
    const order = [...require('fs').readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').matchAll(/src="((?:game|map|ui)\/[^"]+)"/g)].map((m) => m[1]);
    const adds = new Map(); // name: the place of the file that adds it
    const missing = [];
    for (const [i, f] of order.entries()) {
      const code = require('fs').readFileSync(path.join(__dirname, '..', f), 'utf8');
      const wanted = code.match(/const \{([^=]*?)\} = window\.GAME;/)?.[1].replace(/\/\/.*/g, '').split(',').map((w) => w.split(':')[0].trim()).filter(Boolean) || [];
      for (const w of wanted) if (!adds.has(w)) missing.push(f + ': ' + w);
      const given = code.match(/(?:Object\.assign\(window\.GAME, |window\.GAME = )\{[^]*$/)?.[0] || '';
      for (const [w] of given.matchAll(/[\w$]+/g)) if (!adds.has(w)) adds.set(w, i);
    }
    check('every file uses only what those before it have added', !missing.length && unknown.length === order.length, missing);

    // Borders, budgets, war and peace, and generals in peacetime
    const b = await apart.borders;
    console.log('     ' + JSON.stringify(b));
    check('nobody can besiege, demand or be sent to conquer land that does not border their own', b.thrace === 'false,true,false,true' && b.ask === 'true,true,false' && b.orders === 'false,true' && !b.cut.length, b);
    check('land cut off by the sea goes back with a peace, and the rest is kept', b.returning === 'Thrace' && b.peace === 'ottoman,russia,true', b);
    check('a peace is told in full', /^The war between Russia and the Ottoman Empire has ended\.Total Battles\|1\|Russia Men Lost\|1,000\|Ottoman Empire Men Lost\|2,500\|Result of Peace\|Russia gains Yedisan from the Ottoman Empire\.$/.test(b.told), b.told);
    check('and so is a war', b.war === 'Russia goes to war with Persia. Your nation is at war.', b.war);
    check('armies cost 1 Wealth for every 20,000 men, and lose heart unpaid', b.upkeep === 'true,true' && b.unpaid.startsWith('0,true'), b);
    check('an army is disbanded by order', b.disband === '0,true,true,true,true,false', b.disband);
    check('10,000 men take 1 Manpower, which every province adds to', b.manpower === '40000,10000,13000,false,true,1.3', b.manpower);
    check('generals keep order and build walls, once a season', b.order === 'true,2,false' && b.build === 'true,false,1' && b.most === 'false,2,true', b);
    check('and press for war with neighbours as often as they say', Math.abs(b.press[0] - b.press[1]) < 5 && b.beside && b.pressed, b);

    // The standing armies
    const standing = await apart.standing;
    console.log('     ' + JSON.stringify(standing));
    check('every nation has an army, in a real place, under real people', standing.count === 48 && !standing.none.length && !standing.broken.length, standing);
    check('nearly every army has a general, and nobody has two', standing.leaderless.length <= 5 && !standing.twice.length, standing);
    check('every officer on land serves in an army of their own, and sailors in none', ![standing.idle, standing.sailors, standing.abroad].some((l) => l.length), standing);
    check('generals change as history did', standing.spring.join() === 'Army of Provence Toulon,Army of the Danube Temesvár,Suvorov’s Corps led Galatz' &&
      standing.autumn.join() === 'Army of the Danube led Temesvár,Crown Army Bila Tserkva' && standing.lafayette === null, standing);

    // Nations appoint generals
    const posts = await apart.posts;
    console.log('     ' + JSON.stringify(posts));
    check('from the first new season, every army has a general of its own', !posts.empty.length && !posts.twice.length && posts.news.length >= 1, posts);
    check('appointments are kept with a campaign', posts.kept);
    check('a general is given an army when its command falls empty, if they are the best there is, and an officer is not', posts.players.join() === 'Army of Provencefalse,corps,Army of Provencetrue,true', posts.players);

    // Land and sea are told apart as they are drawn
    const coast = await apart.coast;
    check('land and sea are told apart as they are drawn', coast === 0, coast);

    // Marching, zones and battles
    const war = await apart.war;
    console.log('     ' + JSON.stringify(war));
    check('armies march 300 km, 450 if forced, and half of it in winter', war.ranges === '300,450,150,225' && Math.abs(war.km - 397) < 12, war);
    check('borders and seas stop them, but not those of friends or the small German states', war.ways === 'true,true,false,true,false,false', war.ways);
    check('wars are as history has them, and make friends', war.wars === 'falsetrue,truefalse,truefalse,falsetrue', war.wars);
    check('four years of war break no rules, and no revolt leaves Unrest behind', !war.bad.length && war.seen.battles > 200 && !war.seen.jumps, war);
    check('a battle counts men and cards, and nothing else', war.win === 'true true 7 2 total 10 5 men 36000 37500 morale 4 0 hand 2 true 2', war.win);
    check('losing costs men, Morale and Legacy, and ground', war.lose === 'true false 0 total 3 6 men 15000 55000 morale 3 2 hand 3 true -1', war.lose);
    check('generals take turns until both pass, then officers play one card within their Command, and victors roll to learn', !war.turns.bad.length && war.turns.officers > 20 && war.turns.kept > 0, war.turns);
    check('a battle you leave is fought by your staff', war.left, war.left);
    check('without Morale no cards are played', /^true false total 4 5 men 30000 45000 morale 0 2 hand 4/.test(war.tired), war.tired);

    // A general's actions
    const general = await apart.general;
    console.log('     ' + JSON.stringify(general));
    check('a general begins with an army, National Morale 9, and a card for each Command', general.start === 'Army of Lorraine,38000,9,8,8,Metz', general.start);
    check('raising troops costs 1, 2, then 3 Wealth', general.raise === '1,2,3 68000 0' && general.renewed, general);
    check('drill adds 1 card, or 1 National Morale once a season', general.full && general.drill === '2 10 false', general);
    check('requests are granted as often as they say', !general.sultan && general.chances.slice(0, 2).every(([said, is]) => Math.abs(said - is) < 5) && general.chances[0][0] === 17, general.chances);
    check('and the men march to the army', general.arrived === '1,10000', general.arrived);
    check('your army stays yours, and nobody else can command one', general.keeps === 'Army of the Danube' && !general.not, general);

    // A general, through the page
    await ask(() => { window.sessionStorage.clear(); window.location.hash = 'people/russia'; });
    await arrive('people');
    const s = await apart.sieges;
    const o = await apart.orders;
    check('a siege takes a province, and is saved', s.before === 'ottoman,true,2' && s.same && s.one === '{"by":"russia","done":1}' && /^russia,ottoman,3,.*Yedisan is taken/.test(s.fell) && s.occupied && s.reset === 'ottoman' && s.saved === 'russia', s);
    check('and the credit is yours, whoever besieges beside you', /Yedisan is taken/.test(s.credit), s.credit);
    check('a siege is lifted if left, and spoiled by an enemy nearby', s.lifted && (s.spoiled === 'true,true' || s.spoiled === 'false,false'), s);
    check('provinces change hands in whole campaigns', s.falls > 4 && !s.bad.length, s);
    check('a ruler gives three orders a season, to their own armies, for no action', o.yours && o.given === 'true,true,true,false true' && o.again === 3 && !o.wrong && !/none/.test(o.kinds), o);
    check('couriers arrive, or are caught', o.couriers.late === 0 && o.couriers.came > 75 && o.couriers.caught > 0, o.couriers);
    check('armies do as they are told', o.atOnce === 'conquer' && o.obeyed === 'russia,true,true', o);
    check('your own ruler gives you orders, and keeps count', o.ends.got > 10 && o.ends.sacked > 15 && o.ends.without === o.ends.sacked && o.ends.forgiven > 4 && o.ends.forgiven < 20 && o.reward === '2,1', o);
    check('coalitions have their heads, and never fight within', /^france:austria.* britain:dutch/.test(o.first) && /^france: britain:austria/.test(o.last) && !o.clash.length, o);
    const few = await apart.fewer;
    console.log('     ' + JSON.stringify(few));
    check('nations have no more armies than they may, and no men were lost', few.counts === '6,3,4,3,2,2,2' && !few.others.length && few.men === 1699000, few);
    check('a general without an army serves in another, and may ask for it', few.corps === 'corps,true,true,Galatz' && few.does === 'true,36000,1,true,10,false' && Math.abs(few.said - few.won) < 6 && !few.bad.length, few);
    check('Morale belongs to nations, and battles change it by 1', few.shared === '9,9' && few.after === '15,14,9', few);
    check('officers drill for their army, not themselves, and march with it', few.officer === 'Toulon,4,false' && few.drills === 'true,2,4,false,true' && few.follows > 0 && !few.bad.length, few);
    check('rulers give armies something to do in peace', few.orders > 100, few.orders);
    check('a nation that has lost its army raises another', few.raised === '1,true', few.raised);
    check('older saves have their armies joined up, once', few.old === 'Army of Normandy,37000,500,6,0,france/Army of Normandy,0,38000' && few.once === 37000, few);
    const v = await apart.revolution;
    console.log('     ' + JSON.stringify(v));
    check('with no luck the Revolution goes as it did, up to an emperor', v.way.startsWith('kingdom,constitutional,fallen,republic,directory,') && !v.bad.length, v);
    check('the King decides for himself, and what he decides counts', /You wear the crown, and you decide.*,3$/.test(v.king) && v.charter === 'constitutional,Kingdom of the French,true' && v.fall === 'true,true,false', v);
    check('whoever is given the Army of Italy leaves the army they had', v.italy[0].startsWith('Napoleone Buonaparte,Army of Italy,Napoleone Buonaparte,true,true,Toulon') && v.italy[1].startsWith('Napoleone Buonaparte,Army of Italy,Napoleone Buonaparte,true,false') && v.italy[2] === 'Army of Italy', v.italy);
    check('others vote with Influence, Command or Wealth, and children are told', /^Influence 3 is worth 9/.test(v.says[0]) && /Your men stand behind you/.test(v.says[1]) && /^2 Wealth/.test(v.says[2]) && v.says[3] === 'only told' && v.paid === 2, v);
    check('nothing is left open when a season ends', v.open === 'true,1', v.open);
    check('the guillotine rests after the Terror', v.terror === 'false,true', v.terror);
    check('decisions are saved, and older saves have had their history', v.kept && v.old === 'republic,15', v);
    check('it can end in every way', ['kingdom', 'constitutional', 'republic', 'directory', 'empire'].every((id) => v.ends[id]), v.ends);
    const won = Object.values(v.steered).reduce((n, m) => n + m, 0);
    check('given his commands, and winning, Napoleon is Emperor about 7 times in 10, and else seldom', v.steered.empire / won > 0.55 && v.steered.empire / won < 0.88 && v.alone[1] / v.alone[0] < 0.2, v);
    const r = await apart.rulers;
    check('Goodwill begins as history had it, and throws come out as often as they say', r.first === '-3,-3,0' && r.odds.every(([said, is]) => Math.abs(said - is) < 5), r);
    check('a subsidy of 20 from the treasury buys Goodwill, and provinces fill the treasury', r.subsidy === 'true,false,-20,20,0' && !r.poor && r.income.split(',')[0] === r.income.split(',')[1], r);
    check('you act only for a nation you rule', r.never === false, r.never);
    check('whoever attacks a member fights its coalition', r.aid === 'Great Britain, Dutch Republic and Hanover/Portugal' && r.declared && r.war === 'russia,britain+dutch+hanover+prussia,,true', r);
    check('peace has terms, and a truce', r.terms === '0,1,-1,true' && r.peace === 'prussia,0,4,You have a truce ,false', r);
    check('heads invite, expel and call, and members leave', r.invited === 'british' && !r.barred && r.expelled && /^britain\/[2-9]/.test(r.french) && /^true,true,false/.test(r.call) && r.quit === 'true,,2', r);
    check('rulers are asked before history takes its course', r.refused === 'true,true,false,poland,false,false' && r.agreed === 'false,prussia,2', r);
    check('the most influential politician leads the French Republic', r.republic === 'false,true,true,true', r.republic);
    check('left alone, history goes as it did', r.history.length === 3 && r.history.every((h) => h === 'false,true,true,prussia,1,0') && r.size < 60000, r);
    await page.click('#peopleList a:has-text("Alexander Suvorov")');
    await arrive('map');
    await page.click('#btnBegin');
    await page.click('#tabActions');
    check('a general has the actions of one, and no Travel', (await page.locator('#actionList h3').allInnerTexts()).join() === 'Battle Cards,March,Besiege,Drill,Raise Troops,Keep Order,Fortify,Press for War,Cavalry Patrols,Request Reinforcements', await page.locator('#actionList h3').allInnerTexts());
    await ask(() => { const G = window.GAME; const a = G.yourArmy(); G.flyTo({ x: a.x, y: a.y, scale: G.minScale() * 4 }, 0.01); });
    await page.waitForTimeout(300);
    await shot('general');
    await page.click('#actionList button:has-text("Send Patrols")');
    check('patrols report on enemies', /Your patrols return\. .*\): \d+ cards/.test(await actions()), await actions());
    await ask(() => { const G = window.GAME; G.select({ army: G.armyById('ottoman/Army of the Grand Vizier') }); });
    check('and their card shows it', /At war with you/.test(await page.innerText('#card')) && /National Morale\s+9 of 15\s+Battle Cards\s+\d/.test(await page.innerText('#card')), await page.innerText('#card'));
    await ask(() => window.GAME.select({ army: window.GAME.armyById('russia/Suvorov’s Corps') }));
    check('reinforcements can be asked for from an army’s card', await page.isVisible('#card button:has-text("Request Reinforcements (")'));
    await page.click('#actionList button:text-is("March")');
    await page.waitForTimeout(100);
    await shot('aiming');
    const spot = (key) => ask((k) => { const G = window.GAME; const p = G.toScreen(G.armyById(k)); return { x: p.x, y: p.y }; }, key);
    const far = await spot('russia/Army of Ekaterinoslav');
    await page.mouse.click(Math.max(390, Math.min(1180, far.x)), Math.max(130, Math.min(880, far.y)));
    check('a place too far is refused', /too far|barred/.test(await actions()) && /3 left|2 left/.test(await actions()), await actions());
    const foe = await spot('ottoman/Army of the Grand Vizier');
    await page.mouse.click(foe.x, foe.y);
    check('a click on the map orders the march', /You order your army (to|towards) /.test(await actions()) && /Ordered towards/.test(await actions()) && /1 left/.test(await actions()), await actions());
    await page.click('#actionList button:has-text("Call It Off")');
    check('which can be taken back', /2 left/.test(await actions()) && !/Ordered towards/.test(await actions()), await actions());
    await page.click('#actionList button:text-is("March")');
    await page.mouse.click(foe.x, foe.y);
    check('the cards you hold are shown', (await page.locator('#actionList .battle-card').count()) > 4, await actions());
    await shot('plan');
    await page.click('#btnAdvance');
    await page.waitForSelector('#battleWindow[open]');
    check('the battle has its name, both sides and their strength', /^Battle of .+ \(1789\)$/i.test(await page.innerText('#battleTitle')) && (await page.locator('#battleSides .strength').count()) === 2 && /Attacker[\s\S]*Defender/.test(await page.innerText('#battleSides')), await page.innerText('#battleWindow'));
    await page.waitForSelector('#btnPass:not([hidden])');
    await page.keyboard.press('Escape');
    check('and has to be fought', await page.isVisible('#battleWindow'));
    await shot('battle-turn');
    await page.locator('#battleHand button:enabled').first().click();
    check('a card you play is on the table', await ask(() => { const b = window.GAME.game.life.battle; return b.sides[b.mine].cards.length === 1; }));
    await page.click('#btnStaff');
    check('and it ends with what came of it', /(Victory|Defeat)[\s\S]* fallen[\s\S]*(\+2|−1) Legacy[\s\S]*roll 1D10/.test(await page.innerText('#battleText')), await page.innerText('#battleText'));
    await shot('battle');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await arrive('map');
    check('a refresh keeps it until you have read it', await page.isVisible('#battleWindow'));
    await page.click('#btnBattleOver');
    check('the battle is among the events, as yours', /^Summer, 1789\s+You\s+Battle of/.test(await events()), (await events()).slice(0, 300));
    await shot('after');

    // Officers: through the tab, as Napoleon
    await ask(() => {
      window.sessionStorage.clear();
      window.location.hash = 'people/france';
    });
    await arrive('people');
    await page.click('#peopleList a:has-text("Buonaparte")');
    await arrive('map');
    await page.click('#btnBegin');
    await page.click('#tabActions');
    await page.click('#tabCharacter');
    check('the sheet has Wealth, Influence and Command above Legacy', /WEALTH\s+2\s+INFLUENCE\s+1\s+COMMAND\s+4\s+LEGACY\s+8/i.test(await sheet()), await sheet());
    await page.click('#sheetArmy');
    await page.waitForTimeout(1000);
    const card = () => page.innerText('#card');
    check('his sheet leads to his army', /Army of Provence/.test(await card()) && /You serve in this army/.test(await card()) && /Led by\s+Gottfried von Kessel/.test(await card()) && /28,000/.test(await card()) && /Nicolas Lefort/.test(await card()), await card());
    await shot('army');
    await ask(() => window.GAME.select());
    const camp = await ask(() => {
      const G = window.GAME;
      const start = performance.now();
      for (let i = 0; i < 20; i++) G.drawLabels();
      const each = (performance.now() - start) / 20;
      for (let y = 120; y < 800; y += 6) for (let x = 400; x < 1100; x += 6) if (G.armyAt(x, y)?.name === 'Army of Provence') return { x: x + 6, y: y + 6, each };
      return { each };
    });
    await page.mouse.click(camp.x, camp.y);
    check('clicking an army on the map opens it', /Army of Provence/.test(await card()), [camp, await card()]);
    check('a frame is drawn in good time', camp.each < 30, camp);
    await page.click('#card button:has-text("Gottfried von Kessel")');
    check('and its general’s sheet says so', /ARMY\s+Army of Provence\s+Leads 28,000 men/i.test(await sheet()), await sheet());
    await page.click('#btnNation');
    await page.waitForTimeout(900);
    await ask(() => { const G = window.GAME; G.game.life.revolts = { Brittany: 50000 }; G.select({ province: G.provinces.find((v) => v.name === 'Brittany') }); });
    check('a province shows its unrest and revolt', /Unrest\s+4 of 6\s+Revolt\s+50,000 in arms/.test(await page.innerText('#card')), await page.innerText('#card'));
    const clicked = await ask(() => {
      const G = window.GAME;
      const v = G.provinces.find((o) => o.name === 'Brittany');
      G.select();
      const sizes = [5000, 10000, 20000, 60000, 90000].map((n) => G.groupSize(n, 1).figures);
      // The first soldier's flag must fit in the picture, down to its far end
      const pixels = (n) => {
        G.ctx.save();
        G.ctx.setTransform(1, 0, 0, 1, 0, 0);
        G.ctx.fillStyle = '#00ff00';
        G.ctx.fillRect(0, 0, 800, 600);
        G.drawSoldiers(G.nationNamed('france'), n, 400, 300, 2);
        const { data } = G.ctx.getImageData(0, 0, 800, 600);
        G.ctx.restore();
        let red = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] === 216 && data[i + 1] === 52 && data[i + 2] === 58) red++;
        return red;
      };
      const flag = pixels(5000);
      G.redraw();
      const p = G.toScreen(v.middle);
      const start = performance.now();
      for (const o of G.provinces) G.drawRebels(o, 60000, 700, 400, 0.5);
      return { flag, sizes, x: p.x + 4, y: p.y - 8, each: (performance.now() - start) / G.provinces.length, hit: G.revoltAt(p.x, p.y)?.name, miss: G.revoltAt(p.x, p.y + 300) };
    });
    check('a figure stands for every 10,000 rebels', clicked.sizes.join() === '1,1,2,6,6' && clicked.hit === 'Brittany' && clicked.miss === null && clicked.each < 5, clicked);
    check('a lone flag is drawn whole', clicked.flag > 800, clicked.flag);
    await page.mouse.click(clicked.x, clicked.y);
    check('clicking the rebels opens their province', /50,000 in arms/.test(await page.innerText('#card')), await page.innerText('#card'));
    await ask(() => { const G = window.GAME; G.game.life.revolts = {}; G.select(); });
    await page.click('#tabActions');
    check('an officer has six actions', (await page.locator('#actionList h3').allInnerTexts()).join() === 'Travel,Drill Your Men,Study,Recruit,Seek Promotion,Volunteer for Danger,Seek Marriage' && /24 of 30/.test(await actions()), await actions());
    await page.click('#actionList button:has-text("Drill")');
    check('drill adds National Morale, and no Command', (await page.innerText('[data-fact="Command"]')) === '4' && (await page.innerText('[data-fact="National Morale"]')) === '10 of 15', await actions());
    await page.click('#actionList button:has-text("Study")');
    await page.click('#actionList button:has-text("Recruit")');
    check('recruits join', /30 of 30/.test(await actions()) && /with the Army of Provence, now at Toulon/.test(await actions()), await actions());
    await advance();
    await page.waitForTimeout(1450);
    await shot('officer');
    check('his own general can promote him, and the tab says where the fighting is', /Ask Gottfried von Kessel/.test(await actions()) && /peasant risings: /.test(await actions()), await actions());
    await travelTo('Lyon');
    check('away from his army it says where the generals are', /Nearest: /.test(await actions()) && /You would fight in the (peasant risings|revolt)/.test(await actions()), await actions());
    // So that he lives through this one, and is promoted
    await ask(() => {
      const G = window.GAME;
      const { life } = G.game;
      for (let i = 0; ; i++) {
        life.luck = 'kind' + i;
        if (!G.lucky('death1', 4) && G.lucky('danger1', G.victoryChance()) && !G.lucky('wound1', 15) && G.lucky('promotion1', 50)) break;
      }
      life.command = 9;
      life.left = 3; // the way here was on the house
    });
    await page.click('#actionList button:has-text("Volunteer")');
    check('he fights, and wins', /win notice for your courage/.test(await actions()) && /\+2 Legacy/.test(await actions()), await actions());
    await shot('fought');
    await travelTo('Toulon');
    await page.click('#actionList button:has-text("Ask Gottfried")');
    check('and is promoted', /promotes you to Lieutenant of Artillery/.test(await actions()) && (await page.innerText('#youCareer')) === 'Lieutenant of Artillery', await actions());
    await page.click('#tabCharacter');
    check('his sheet follows', /Lieutenant of Artillery/.test(await sheet()) && /COMMAND\s+10/i.test(await sheet()) && (await page.innerText('#sheetLegacy')) === '11', await sheet());
    await advance();
    await ask(() => {
      const G = window.GAME;
      const { life } = G.game;
      for (let i = 0; ; i++) { life.luck = 'cruel' + i; if (G.lucky('death2', 4)) break; }
      life.at = G.nationNamed('france').capital.id; // where there is still trouble
    });
    await page.click('#tabActions');
    await page.click('#actionList button:has-text("Volunteer")');
    check('he can be killed', /is dead/.test(await page.innerText('#deathWindow')) && /Legacy of 11/.test(await page.innerText('#deathWindow')), await page.innerText('#deathWindow'));
    await shot('death');
    await page.keyboard.press('Escape');
    await page.reload({ waitUntil: 'domcontentloaded' });
    check('and a refresh does not undo it', await page.isVisible('#deathWindow'));
    await page.click('#btnDeathLoad');
    await arrive('home');
    await page.waitForTimeout(100);
    check('but a saved campaign can be loaded', await page.isVisible('#savedList button:has-text("Load")'));
    await page.click('#loadWindow form button');

    // A ruler: diplomacy and orders
    await ask(() => { window.location.hash = 'play/russia/catherine-ii'; });
    await page.waitForFunction(() => window.GAME.game.you?.name === 'Catherine II');
    await page.click('#btnBegin');
    await page.click('#tabDiplomacy');
    const deal = await page.innerText('#diplomacy');
    check('the diplomacy tab shows both coalitions, the wars and every nation', /French Coalition/i.test(deal) && /British Coalition/i.test(deal) && /Russian Empire is at war with/.test(deal) && (await texts('#dealNations .stand')).length === 32 && /At War\s+Goodwill −3\s+Deal$/.test((await texts('#dealNations .stand'))[0].trim()), deal.slice(0, 500));
    check('France and Britain are the heads', (await texts('.coalition .stand:has(.head)')).map((t) => t.replace(/\s+/g, ' ')).join() === 'France Head,Great Britain Head', await texts('.coalition .stand:has(.head)'));
    await shot('diplomacy');
    await page.click('#tabActions');
    check('one tab at a time', !(await page.isVisible('#diplomacy')) && await page.isVisible('#actions'));
    await page.click('#tabActions');
    const chosen = await ask(() => { const G = window.GAME; const a = G.yourArmies().at(-1); G.select({ army: a }); return a.id; });
    await page.click('#tabActions');
    check('orders are for the army that is selected', (await page.inputValue('select[aria-label="Army"]')) === chosen);
    await page.selectOption('select[aria-label="Order"]', 'conquer');
    check('conquering lists enemy provinces that border your own', (await page.locator('select[aria-label="Target"] option').count()) > 0);
    await page.selectOption('select[aria-label="Order"]', 'disband');
    check('disbanding says what it means', /go back to your Manpower/.test(await actions()));
    await page.click('#actionList button:has-text("Send Order")');
    check('an order is sent, and no action spent', /2 of 3 left/.test(await page.innerText('#actionList')) && /^3/.test((await page.innerText('#actionsLeft')).replace(/\D*/, '')), await page.innerText('#actions'));
    await shot('orders');
    await page.selectOption('select[aria-label="Nation"]', 'denmark');
    await page.click('#actionList button:has-text("Pay 20 Wealth")');
    check('a subsidy is paid from the tab', /You send 20 Wealth from your treasury to that of Denmark/.test(await page.innerText('#actionResult')), await page.innerText('#actionResult'));
    await page.click('#tabDiplomacy');
    await page.click('button[aria-label="Deal with Prussia"]');
    check('Deal leads to what you can do', (await page.inputValue('select[aria-label="Nation"]')) === 'prussia' && /would come to their aid/.test(await page.innerText('#actionList')));
    await page.click('#actionList button:has-text("Declare War")');
    await shot('rulers');
    await ask(() => { const G = window.GAME; G.game.life.news.push({ title: 'War?', text: 'A question.', yes: 'Go to war', no: 'Keep the peace', turn: 0, ask: { kind: 'war', front: 8, nation: 'russia', others: ['russia'], restore: [] } }); G.showNews(); });
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    check('a question has to be answered', await page.isVisible('#newsWindow') && await page.isVisible('#btnNewsNo'));
    await shot('question');
    await page.click('#btnNewsYes');
    await page.waitForFunction(() => window.GAME.atWar(window.GAME.nationNamed('russia'), window.GAME.nationNamed('poland')));
    check('and the answer counts, which opens a large window', /War breaks out between Poland-Lithuania and Russia/.test(await page.innerText('#newsWindow.large')) && !(await page.isVisible('#btnNewsNo')));
    await page.click('#btnNewsYes');
    check('until it is read', !(await page.isVisible('#newsWindow')));
    await page.click('#tabActions');

    // As one person from every nation, in turn
    const lost = await apart.nations;
    check('every nation can be played', !lost.length, lost);
    for (const hash of ['people/ragusa', 'people/ottoman', 'play/malta/emmanuel-de-rohan-polduc', 'play/russia/' + 'catherine-ii']) {
      await ask((h) => { window.location.hash = h; }, hash);
      if (process.env.SHOTS) await page.waitForTimeout(700);
      await shot(hash.replace(/\W/g, '-'));
    }
  } catch (e) {
    check('stopped early: ' + e.message, false);
  }
  check('no errors on the page', !errors.length, errors);
  await browser.close();
  for (const helper of helping) await (await helper).close();
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exitCode = failed ? 1 : 0;
})();

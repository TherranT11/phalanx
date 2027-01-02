/*
 * The wars: who can fight whom, how the armies of the game march, the battles at the end of each
 * season, the land that is occupied, and peace. It is given what it needs by campaign.js.
 */
(() => {
  const { CONTENT, armies, nations, provinces, provinceAt, isDry, project, march, findRoute, KM, setBorders, cede, refreshOverview } = window.GAME;
  const { war: rules, wars } = CONTENT;

  /** A battle card for a general or an admiral, from 1 to 5: the higher, the rarer. */
  function drawCard(between) {
    const { odds } = CONTENT.war;
    let n = between([1, odds.reduce((a, b) => a + b, 0)]);
    return odds.findIndex((o) => (n -= o) <= 0) + 1;
  }

  function makeWars({ state, realms, change, announce, strengthOf, between, yearOf, isLed, gain, gunsFor, onVictory, coastsOf, isFortress, commands, seasOf, dictate }) {
    const SPENT = 1e6; // how far an army counts as having come after a landing: it goes nowhere else this season
    const minors = {}; // the generals of nations that are not great powers, by nation and army: { command, hand }
    const nationOf = (id) => nations.find((n) => n.id === id);
    const nameOf = (id) => nationOf(id).short;
    const realmOf = (id) => realms.find((r) => r.nation.id === id);
    const isAlive = (army) => army.strength > 0;
    const armiesOf = (id) => armies.filter((a) => a.nation.id === id && isAlive(a));
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const powerOf = (list) => sum(list.map((a) => strengthOf(a.units)));
    const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');

    // --- Battle cards --------------------------------------------------------

    const deal = (count) => Array.from({ length: count }, () => drawCard(between));
    function generalOf(army) {
      const realm = realmOf(army.nation.id);
      if (realm) return realm.generals[army.name];
      const key = army.nation.id + '/' + army.name;
      minors[key] ||= { command: rules.command, hand: deal(rules.command) };
      return minors[key];
    }
    /** Every general draws a card, up to their command. */
    function drawCards() {
      for (const general of [...realms.flatMap((r) => Object.values(r.generals)), ...Object.values(minors)]) {
        if (general.hand.length < general.command) general.hand.push(drawCard(between));
      }
    }
    /** Trains that carry no army bring supplies: each army at home draws a card more, if its general can hold it. */
    function supply(nation) {
      const fed = armies.filter((a) => a.nation === nation && isAlive(a) && isHome(nation, provinceAt(a))).filter((a) => {
        const { hand, command } = generalOf(a);
        if (hand.length >= command) return false;
        hand.push(drawCard(between));
        return true;
      });
      return fed.map((a) => a.name);
    }
    const hasMoved = (army) => Boolean(army.moved);
    const canPlay = (army, card) => generalOf(army).hand.includes(card) && !(rules.cards[card].still && hasMoved(army));

    /** What one side plays: { army, card }, or null. The player's choice comes first, and then the best general chooses for themselves. */
    function playOf(side) {
      const told = side.filter((a) => realmOf(a.nation.id) && generalOf(a).play !== undefined && isLed(a.nation));
      const ordered = told.find((a) => canPlay(a, generalOf(a).play));
      if (ordered) return { army: ordered, card: generalOf(ordered).play };
      // Who is left to choose does not spend the last morale of the nation on a card
      const free = side.filter((a) => !told.includes(a) && CONTENT.statistics[a.nation.id].morale > rules.spare && generalOf(a).hand.some((c) => canPlay(a, c)))
        .sort((a, b) => generalOf(b).command - generalOf(a).command);
      if (!free.length) return null;
      const cards = generalOf(free[0]).hand.filter((c) => canPlay(free[0], c));
      return { army: free[0], card: cards[between([0, cards.length - 1])] };
    }

    // --- Who fights whom -----------------------------------------------------

    const warOf = (a, b) => wars.find((w) => w.members.includes(a) && w.members.includes(b));
    const warsOf = (id) => wars.filter((w) => w.members.includes(id));
    const enemyIn = (war, id) => war.members.find((m) => m !== id);
    const enemiesOf = (id) => warsOf(id).map((w) => enemyIn(w, id));
    const areAllies = (a, b) => CONTENT.alliances.some((l) => l.members.includes(a) && l.members.includes(b)) || nationOf(a).under === b || nationOf(b).under === a
      || (nationOf(a).under && nationOf(a).under === nationOf(b).under);

    /** Whether a province belongs to a nation, or to one under its protection. */
    const isOwn = (id, { nation }) => nation.id === id || nation.under === id;
    /** Whether the armies of a nation may enter a province: its own land and that of its enemies. Everyone else is neutral, allies as well. */
    const mayEnter = (id, province) => isOwn(id, province) || Boolean(warOf(id, province.nation.id));
    /** Land of its own where an army is at home: no enemy holds it. */
    const isHome = (nation, province) => Boolean(province) && isOwn(nation.id, province) && (!province.occupier || province.occupier === nation);
    setBorders(({ id }) => (province) => mayEnter(id, province), isHome);

    /** The nations that can be reached over land from next door, and then those on a sea where there are ships to go there. None of them are allies. */
    function targetsOf(id) {
      const open = nations.filter((n) => n.id !== id && n.provinces.length && !warOf(id, n.id) && !areAllies(id, n.id));
      const ours = provinces.filter((v) => isOwn(id, v));
      const byLand = open.filter((n) => n.provinces.some((v) => ours.some((o) => areNeighbors(o, v))));
      const seas = realmOf(id) ? seasOf(realmOf(id)) : new Set();
      const bySea = open.filter((n) => !byLand.includes(n) && n.provinces.some((v) => coastsOf(v).some((sea) => seas.has(sea))));
      return [...byLand, ...bySea].map((n) => n.id);
    }
    const borders = new Map(); // by two provinces: whether an army can walk from one into the other. It never changes
    function areNeighbors(a, b) {
      const key = [provinces.indexOf(a), provinces.indexOf(b)].sort((x, y) => x - y).join();
      if (!borders.has(key)) {
        const isNear = a.box.x0 - 6 < b.box.x1 && b.box.x0 - 6 < a.box.x1 && a.box.y0 - 6 < b.box.y1 && b.box.y0 - 6 < a.box.y1;
        borders.set(key, isNear && Boolean(findRoute(a.cities[0], b.cities[0], (v) => v === a || v === b)));
      }
      return borders.get(key);
    }

    function declare(id, enemy) {
      wars.push({ name: nameOf(id) + '–' + nameOf(enemy) + ' War', year: yearOf(state.turn), turn: state.turn, members: [id, enemy] });
      announce({ nation: nationOf(id) }, 'has declared war on ' + nameOf(enemy) + '!');
    }

    // --- Battles -------------------------------------------------------------

    /** One side of a battle: what it is worth, and why. */
    function sideOf(war, id, list, province) {
      const realm = realmOf(id);
      const isReady = !realm || realm.readiness === CONTENT.warOffice.readiness.length - 1 || state.turn > war.turn;
      const base = powerOf(list) * (isReady ? 1 : rules.unready);
      const plan = realm?.plan && CONTENT.warOffice.plans[id].find((p) => p.id === realm.plan.id).enemy === enemyIn(war, id) ? rules.plan : 0;
      return { id, list, base, plan, guns: gunsFor(id, province), isReady, play: playOf(list) };
    }

    /** Takes units from a side, the weakest first, from wherever there are most of them. Returns how many it has lost. */
    function lose(side, count) {
      let lost = 0;
      for (; lost < count && side.list.some(isAlive); lost++) {
        const worst = Math.max(...side.list.filter(isAlive).map((a) => a.units.findLastIndex((n) => n > 0)));
        side.list.reduce((a, b) => (b.units[worst] > a.units[worst] ? b : a)).units[worst]--;
      }
      return lost;
    }

    function fight(war, province, groups) {
      const sides = war.members.map((id, i) => sideOf(war, id, groups[i], province));
      sides.forEach((side, i) => {
        const card = rules.cards[side.play?.card];
        side.isCancelled = Boolean(card) && rules.cards[sides[1 - i].play?.card]?.cancels === side.play.card;
        side.total = side.base + side.plan + side.guns + (card && !side.isCancelled ? card.adds : 0);
      });
      const [winner, loser] = sides[0].total >= sides[1].total ? sides : [sides[1], sides[0]];
      const isTrench = sides.every((s) => s.play?.card === rules.trench);
      const result = isTrench ? rules.results[rules.results.length - 1] : rules.results.find((r) => winner.total - loser.total >= r.from);
      const cardOf = (side) => rules.cards[side.play?.card] || {};
      const isWon = result.loser > 0;
      const fighting = sides.map((s) => s.list.filter(isAlive));
      winner.lost = lose(winner, result.winner + (cardOf(winner).costs || 0));
      loser.lost = lose(loser, result.loser + (cardOf(loser).costs || 0) + (isWon && !winner.isCancelled ? cardOf(winner).breaks || 0 : 0));
      if (isWon) {
        change(winner.id, 'morale', rules.won);
        change(loser.id, 'morale', rules.lost);
      }
      // An army that is destroyed shakes its nation
      const destroyed = fighting.flat().filter((a) => !isAlive(a));
      for (const army of destroyed) change(army.nation.id, 'stability', -rules.destroyed);
      for (const { play } of sides) {
        if (!play) continue;
        change(play.army.nation.id, 'morale', -rules.cardMorale);
        const general = generalOf(play.army);
        general.hand.splice(general.hand.indexOf(play.card), 1);
        delete general.play;
      }
      const place = province.cities[0].name;
      const told = (side) => nameOf(side.id) + ' ' + side.base + (side.isReady ? '' : ' (not mobilized)') + (side.plan ? ' + War Plan ' + side.plan : '') + (side.guns ? ' + Coastal Guns ' + side.guns : '')
        + (side.play ? ' + ' + cardOf(side).name + ' ' + (side.isCancelled ? '0 (cancelled)' : cardOf(side).adds) : '') + ' = ' + side.total;
      const spent = sides.filter((s) => s.play).map((s) => nameOf(s.id) + ' −' + rules.cardMorale).join(', ');
      const gone = (side) => nameOf(side.id) + ' lost ' + (side.lost ? plural(side.lost, 'unit') : 'nobody') + (side.list.some(isAlive) ? '' : ', and its army there is no more');
      const text = 'Battle of ' + place + '. ' + sides.map(told).join(', ') + '. ' + result.name + (isWon ? ' for ' + nameOf(winner.id) : '') + ': '
        + gone(winner) + ', ' + gone(loser) + '.'
        + (isWon ? ' Morale: ' + nameOf(winner.id) + ' +' + rules.won + ', ' + nameOf(loser.id) + ' ' + String(rules.lost).replace('-', '−') + '.' : '') + (spent ? ' Morale for Battle Cards: ' + spent + '.' : '')
        + destroyed.map((a) => ' Destroyed: ' + a.name + '. ' + nameOf(a.nation.id) + ': −' + rules.destroyed + ' Stability.').join('');
      announce({ nation: nationOf(isWon ? winner.id : war.members[0]) }, (isWon ? 'has won the battle of ' + place + ' against ' + nameOf(loser.id)
        : 'fights on at ' + place + ' against ' + nameOf(enemyIn(war, war.members[0])) + ', and neither side gains') + '. Units lost: ' + sides.map((s) => nameOf(s.id) + ' ' + s.lost).join(', ') + '.'
        + destroyed.map((a) => ' ' + a.name + ' was destroyed.').join(''));
      return { members: war.members, text };
    }

    // --- Land ----------------------------------------------------------------

    /** Who holds a province now: whoever has occupied it, or else its owner. */
    const holderOf = (province) => province.occupier || province.nation;
    const isCapital = (province) => province.cities.some((c) => c.isCapital && c.province.home === province.nation);

    /** How many km it is to the capital of a province. */
    const kmTo = (point, province) => Math.round(Math.hypot(point.x - province.cities[0].x, point.y - province.cities[0].y) / KM);
    /** Whether an army that stands there can take the province, if no enemy is in it. */
    const isInReach = (point, province) => kmTo(point, province) <= rules.reach;
    /** The capitals that an army could take in its wars. */
    function getPrizes(army) {
      const enemies = enemiesOf(army.nation.id);
      return provinces.filter((v) => enemies.includes(holderOf(v).id) && mayEnter(army.nation.id, v)).map((v) => ({ city: v.cities[0], km: rules.reach }));
    }

    /** What an army can hope for where it is sent: a sentence, or nothing if no enemy holds that land. */
    function prospectOf(army, point) {
      const province = provinceAt(point);
      if (!province || !enemiesOf(army.nation.id).includes(holderOf(province).id)) return undefined;
      const city = province.cities[0].name;
      return isInReach(point, province) ? 'Close enough to ' + city + ' to take ' + province.name + ', if no enemy army is left in it when the season ends.'
        : 'Too far from ' + city + ' to take ' + province.name + ': ' + kmTo(point, province) + ' km, and it must be within ' + rules.reach + ' km.';
    }

    /** Armies that are close to the capital of a province, with no enemy in it, take it from enemies, or free it. Returns reports. */
    function occupy() {
      const reports = [];
      for (const army of armies.filter((a) => isAlive(a) && warsOf(a.nation.id).length)) {
        const { nation } = army;
        const province = provinceAt(army);
        if (!province) continue;
        const holder = holderOf(province);
        if (holder === nation || !warOf(holder.id, nation.id)) continue;
        if (armiesOf(holder.id).some((a) => provinceAt(a) === province)) continue;
        const isFreed = province.nation === nation;
        if (!isFreed && !warOf(province.nation.id, nation.id)) continue;
        if (!isInReach(army, province)) {
          const city = province.cities[0].name;
          const isHelped = armiesOf(nation.id).some((a) => provinceAt(a) === province && isInReach(a, province));
          if (!isHelped) reports.push({ members: [nation.id], text: army.name + ' is ' + kmTo(army, province) + ' km from ' + city + '. It has to end a season within ' + rules.reach + ' km to ' + (isFreed ? 'free ' : 'take ') + province.name + '.' });
          continue;
        }
        province.occupier = isFreed ? null : nation;
        const by = isCapital(province) ? rules.morale.capital : rules.morale.province;
        change(province.nation.id, 'morale', isFreed ? -by : by);
        announce(army, (isFreed ? 'has freed ' : 'has occupied ') + province.name + (isFreed ? '.' : ', in ' + nameOf(province.nation.id) + '.'));
        reports.push({
          members: [nation.id, holder.id],
          text: nameOf(nation.id) + (isFreed ? ' has freed ' : ' has occupied ') + province.name + '. ' + nameOf(province.nation.id) + ': ' + (isFreed ? '+' : '−') + Math.abs(by) + ' Morale.'
        });
      }
      if (reports.length) refreshOverview();
      return reports;
    }

    /** An army goes back to where it was in 1900, or to any land that its nation still has. */
    function sendHome(army) {
      const home = project(...army.at);
      const { x, y } = provinceAt(home)?.nation === army.nation ? home : army.nation.provinces[0].cities[0];
      Object.assign(army, { x, y, route: [] });
    }

    /** Armies that stand where they may not be any more, as a war is over, leave: a step back over the border, or home. */
    function recall() {
      for (const army of armies.filter((a) => isAlive(a) && a.nation.provinces.length)) {
        const isFine = (p) => isDry(p) && (!provinceAt(p) || mayEnter(army.nation.id, provinceAt(p)));
        if (isFine(army)) continue;
        const near = Array.from({ length: 8 }, (_, i) => ({ x: army.x + Math.cos(i * Math.PI / 4) * 3, y: army.y + Math.sin(i * Math.PI / 4) * 3 })).find(isFine);
        if (near) Object.assign(army, near, { route: [] });
        else sendHome(army);
      }
    }

    // --- Landings ------------------------------------------------------------

    /** Where an army can land now, from any coast: provinces on the seas where its navy commands. Enemy ones first, and then its own. */
    function landingsOf(army) {
      const { id } = army.nation;
      const enemies = enemiesOf(id);
      const from = provinceAt(army);
      if (!realmOf(id) || !enemies.length || !from || !isAlive(army) || army.gone > 0.5 || army.route.length) return [];
      if (!coastsOf(from).length) return [];
      const isOpen = (province, against) => coastsOf(province).some((sea) => against.every((enemy) => commands(id, enemy, sea)));
      const theirs = provinces.filter((v) => v !== from && enemies.includes(holderOf(v).id) && mayEnter(id, v) && !isFortress(v.nation.id) && isOpen(v, [holderOf(v).id]));
      return [...theirs, ...provinces.filter((v) => v !== from && holderOf(v) === army.nation && isOpen(v, enemies))];
    }
    /** An army crosses the sea. It cannot march any more this season. */
    function land(army, province) {
      if (!landingsOf(army).includes(province)) return false;
      const city = province.cities.find((c) => c.port) || province.cities[0];
      Object.assign(army, besides(city, province, armies.indexOf(army) % 3), { route: [], gone: SPENT });
      if (holderOf(province) !== army.nation) announce(army, 'has landed in ' + province.name + '!');
      return true;
    }

    /** A province changes hands for good. */
    function take(province, id) {
      province.occupier = null;
      cede(province, nationOf(id));
    }

    /** Ends a war. `handOver` gives each side what the terms say, and all other land goes back. Returns a report. */
    function makePeace(war, winner = '', terms = 'White peace: all land goes back.', handOver = () => {}) {
      handOver();
      for (const v of provinces) if (v.occupier && war.members.includes(v.occupier.id) && war.members.includes(v.nation.id)) v.occupier = null;
      wars.splice(wars.indexOf(war), 1);
      refreshOverview();
      if (winner) {
        change(winner, 'morale', rules.morale.victory);
        onVictory(winner, enemyIn(war, winner));
      }
      const fallen = war.members.filter((id) => !nationOf(id).provinces.length);
      for (const id of fallen) for (const army of armiesOf(id)) army.units.fill(0);
      // Armies go home from the land of the enemy
      for (const army of war.members.filter((id) => !fallen.includes(id)).flatMap(armiesOf)) {
        const here = provinceAt(army);
        if (here && here.nation !== army.nation && war.members.includes(here.nation.id)) sendHome(army);
      }
      const end = fallen.map((id) => ' ' + nameOf(id) + ' is no more.').join('');
      const [a, b] = winner ? [winner, enemyIn(war, winner)] : war.members;
      announce({ nation: nationOf(a) }, (winner ? 'has won its war against ' : 'has made peace with ') + nameOf(b) + '. ' + terms + end);
      return { members: war.members, text: (winner ? nameOf(a) + ' has won the war against ' + nameOf(b) : nameOf(a) + ' and ' + nameOf(b) + ' have made peace') + '. ' + terms + end };
    }

    // --- Seasons -------------------------------------------------------------

    /** The season ends: battles, then land, then hunger and peace. Returns reports: { members, text }. */
    function resolve() {
      const reports = [];
      for (const war of [...wars]) {
        const groups = war.members.map((id) => armiesOf(id));
        for (const province of new Set(groups[0].map(provinceAt))) {
          const here = groups.map((list) => list.filter((a) => isAlive(a) && provinceAt(a) === province));
          if (province && here.every((list) => list.length)) reports.push(fight(war, province, here));
        }
      }
      reports.push(...occupy());
      const isWinter = state.turn % 4 === 3;
      // The longer a war, the more tired the people. Of several wars, the longest counts
      for (const id of new Set(wars.flatMap((w) => w.members))) {
        const year = Math.max(...warsOf(id).map((w) => Math.floor((state.turn - w.turn) / 4)));
        const tired = rules.weariness[Math.min(year, rules.weariness.length - 1)];
        if (!tired) continue;
        change(id, 'morale', -tired);
        reports.push({ members: [id], text: nameOf(id) + ' is weary of a war in its ' + (year > 2 ? 'fourth year or later' : ['first', 'second', 'third'][year] + ' year') + ': −' + tired + ' Morale.' });
      }
      for (const war of [...wars]) {
        if (isWinter) for (const id of war.members) change(id, 'morale', rules.morale.winter);
        if (isWinter) reports.push({ members: war.members, text: 'A winter at war: ' + rules.morale.winter.toString().replace('-', '−') + ' Morale.' });
        const isBeaten = (id) => CONTENT.statistics[id].morale === 0 || nationOf(id).provinces.every((v) => v.occupier);
        const beaten = war.members.filter(isBeaten);
        if (beaten.length) reports.push(beaten.length === 1 ? dictate(war, enemyIn(war, beaten[0])) : makePeace(war));
      }
      // What is destroyed is raised again at home, if there is a home
      for (const army of armies.filter((a) => !isAlive(a) && a.nation.provinces.length)) {
        sendHome(army);
      }
      return reports;
    }

    /** Small nations at war call up what men they have. */
    function levy() {
      for (const id of new Set(wars.flatMap((w) => w.members))) {
        const [army] = armies.filter((a) => a.nation.id === id).sort((a, b) => b.strength - a.strength);
        if (realmOf(id) || !army) continue;
        const count = Math.min(rules.levy, CONTENT.statistics[id].manpower);
        if (count) gain(army, count);
        change(id, 'manpower', -count);
      }
    }

    /** A place in a province for an army to stand, beside a point and not on it. */
    function besides(point, province, i) {
      for (const far of [13, 20, 9]) {
        for (let k = 0; k < 8; k++) {
          const angle = (k + i * 3) * Math.PI / 4;
          const p = { x: point.x + Math.cos(angle) * far, y: point.y + Math.sin(angle) * far };
          if (isDry(p) && provinceAt(p) === province) return p;
        }
      }
      return { x: point.x, y: point.y };
    }

    /** The armies that the game leads march: first against enemies in their own land, and then, if they are strong enough, into the enemy's. */
    function marchArmies() {
      for (const id of new Set(wars.flatMap((w) => w.members))) {
        const nation = nationOf(id);
        if (isLed(nation)) continue;
        const enemies = enemiesOf(id);
        const foes = enemies.flatMap(armiesOf);
        const ours = armiesOf(id).filter((a) => !foes.some((f) => provinceAt(f) === provinceAt(a)));
        if (!ours.length) continue;
        const gap = (a, p) => Math.hypot(a.x - p.x, a.y - p.y);
        // Those that stand alone in a province of the enemy go for its capital
        for (const army of [...ours]) {
          const here = provinceAt(army);
          if (!here || !enemies.includes(holderOf(here).id) || isInReach(army, here)) continue;
          if (march(army, besides(here.cities[0], here, 0))) ours.splice(ours.indexOf(army), 1);
        }
        if (!ours.length) continue;
        const nearest = (list) => [...list].sort((a, b) => Math.min(...ours.map((o) => gap(o, a))) - Math.min(...ours.map((o) => gap(o, b))));
        const intruders = foes.filter((f) => provinceAt(f)?.nation === nation);
        const isBold = powerOf(armiesOf(id)) >= powerOf(foes);
        const lost = nation.provinces.filter((v) => v.occupier).map((v) => v.cities[0]);
        const open = provinces.filter((v) => enemies.includes(holderOf(v).id) && !foes.some((f) => provinceAt(f) === v)).map((v) => v.cities[0]);
        const goals = [...nearest(intruders), ...nearest(lost), ...(isBold ? [...nearest(foes.filter((f) => enemies.includes(provinceAt(f)?.nation.id))), ...nearest(open)] : [])];
        for (const goal of goals) {
          const province = goal.province || provinceAt(goal);
          const need = goal.units ? 2 * powerOf(foes.filter((f) => provinceAt(f) === province)) : 1;
          let sent = 0;
          for (const army of [...ours].sort((a, b) => gap(a, goal) - gap(b, goal))) {
            if (sent >= need) break;
            if (!march(army, besides(goal, province, sent ? ours.indexOf(army) : 0), true)) continue;
            sent += strengthOf(army.units);
            ours.splice(ours.indexOf(army), 1);
          }
          if (!ours.length) break;
        }
        // One of those with nothing to do may cross the sea, if it is strong enough for what waits there, and another stays at home
        if (!isBold && ours.length < 2) continue;
        for (const army of [...ours].sort((a, b) => strengthOf(b.units) - strengthOf(a.units))) {
          const guards = (v) => powerOf(foes.filter((f) => provinceAt(f) === v));
          const open = landingsOf(army).filter((v) => enemies.includes(holderOf(v).id) && guards(v) * rules.landing < strengthOf(army.units)).sort((a, b) => guards(a) - guards(b));
          if (open.length && land(army, open[0])) break;
        }
      }
    }

    // --- Standing orders -----------------------------------------------------

    /*
     * What the Head of the Army has told an army to do: { kind, target }. It marches on, season after season, until it is
     * done. `options` are the targets: { id, text, point, province }, the nearest first. Each kind says when it `isDone`.
     */
    const keyOf = (army) => army.nation.id + '/' + army.name;
    const toProvince = (v, text = v.name) => ({ id: v.name, text, point: v.cities[0], province: v });
    const holdsOut = (nation) => nation.provinces.filter((v) => isHome(nation, v));
    const KINDS = {
      attack: {
        name: 'Attack an Army', none: 'There is no enemy army',
        options: ({ nation }) => enemiesOf(nation.id).flatMap(armiesOf).filter(isAlive).map((a) => ({
          id: keyOf(a), text: a.name + ', ' + nameOf(a.nation.id) + ', strength ' + strengthOf(a.units), point: a, province: provinceAt(a), isArmy: true
        })),
        told: (t) => 'Attack the ' + t.id.split('/')[1]
      },
      conquer: {
        name: 'Conquer a Province', none: 'There is no enemy land to take',
        options: (army) => getPrizes(army).map(({ city: { province: v } }) => toProvince(v, v.name + ', ' + (v.nation === army.nation ? 'ours' : nameOf(v.nation.id)))),
        told: (t) => 'Conquer ' + t.id
      },
      defend: {
        name: 'Defend a Province', none: 'There is no land of ours to defend', stays: true,
        options: ({ nation }) => holdsOut(nation).map((v) => toProvince(v)),
        told: (t) => 'Defend ' + t.id
      },
      capital: {
        name: 'Protect Capital', none: 'The enemy holds our capital', stays: true,
        options: ({ nation }) => holdsOut(nation).filter(isCapital).map((v) => toProvince(v)),
        told: (t) => 'Protect ' + t.province.cities[0].name
      }
    };
    /** The orders that an army can be given, each with its targets, or with the reason that there are none. */
    const ordersFor = (army) => Object.entries(KINDS).map(([kind, { name, none, options }]) => {
      const far = (t) => Math.hypot(t.point.x - army.x, t.point.y - army.y);
      const targets = options(army).sort((a, b) => far(a) - far(b));
      return { kind, name, targets, obstacle: targets.length ? '' : none };
    });
    const targetOf = (army, { kind, target }) => KINDS[kind]?.options(army).find((t) => t.id === target);
    /** The order of an army in words, or nothing. */
    function orderText(army) {
      const target = army.order && targetOf(army, army.order);
      return target ? KINDS[army.order.kind].told(target) : '';
    }
    /** An army sets off to where its order leads, unless it is there. Returns whether there is a way. */
    function follow(army) {
      const target = targetOf(army, army.order);
      const { point, province } = target;
      const isThere = target.isArmy ? provinceAt(army) === province && Boolean(province) : provinceAt(army) === province && isInReach(army, province);
      if (isThere) {
        army.route = [];
        return true;
      }
      return march(army, province ? besides(point, province, armies.indexOf(army)) : point);
    }
    /** Gives an army an order, or none. Returns what stands in the way, or nothing. */
    function orderArmy(army, order) {
      const had = army.order;
      army.order = order;
      if (!order) {
        army.route = [];
        return '';
      }
      if (targetOf(army, order) && follow(army)) return '';
      army.order = had;
      return 'There is no way there over land, without crossing a country that we are not at war with.';
    }
    /** A new season: the armies of a nation go on with what they were told. Returns news of those that are done. */
    function followOrders(nation) {
      const news = [];
      for (const army of armies.filter((a) => a.nation === nation && a.order)) {
        const { kind, target } = army.order;
        const isLost = !isAlive(army);
        if (!isLost && targetOf(army, army.order)) {
          if (!follow(army)) news.push(army.name + ': there is no way over land to where its order leads. It waits.');
          continue;
        }
        army.order = null;
        const what = KINDS[kind] ? KINDS[kind].name + ' (' + target.split('/').pop() + ')' : 'its order';
        news.push(army.name + (isLost ? ' is destroyed, and its order with it.' : ' is done with its order: ' + what + '. It needs a new one.'));
      }
      return news;
    }

    // --- Saving --------------------------------------------------------------

    const getSave = () => ({
      wars, minors,
      land: Object.fromEntries(provinces.filter((v) => v.nation !== v.home).map((v) => [v.name, v.nation.id])),
      occupied: Object.fromEntries(provinces.filter((v) => v.occupier).map((v) => [v.name, v.occupier.id]))
    });
    function restore(kept) {
      if (!kept) return;
      if (Array.isArray(kept.wars)) wars.push(...kept.wars.filter((w) => w?.members?.length === 2 && w.members.every(nationOf)));
      for (const [key, { command, hand }] of Object.entries(kept.minors || {})) if (Array.isArray(hand) && hand.every((c) => rules.cards[c])) minors[key] = { command, hand };
      for (const province of provinces) {
        const owner = nationOf(kept.land?.[province.name]) || province.home;
        if (owner !== province.nation) cede(province, owner);
        province.occupier = nationOf(kept.occupied?.[province.name]) || null;
      }
      refreshOverview();
    }

    return { deal, generalOf, areAllies, drawCards, canPlay, warOf, warsOf, enemiesOf, targetsOf, declare, isCapital, take, makePeace, resolve, recall, mayEnter, getPrizes, prospectOf, ordersFor, orderText, orderArmy, followOrders, supply, levy, marchArmies, landingsOf, land, getSave, restore };
  }

  Object.assign(window.GAME, { drawCard, makeWars });
})();

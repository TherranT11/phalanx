/*
 * Battles on the map: finding where opposing armies meet, then fighting them out
 * one at a time. The card rules are in rules/battle.js.
 */
(() => {
  const {
    BATTLE, SUPPLY, CAMPAIGN, EVERYONE, game, cardsOf, drawFor, sideOf, picked, hovered, changed, provinceAt, ground, setJourney,
    charactersWith, characterWith, succeed, PEOPLE, isYours, rollForSoldiers, leadsIt, yourself, inherit, willPass, takeOffence, sueForPeace, rememberVictory, remember, edgesFor, markBattle
  } = window.PHALANX;

  const SIDES = ['attacker', 'defender'];
  const otherSide = (who) => (who === 'attacker' ? 'defender' : 'attacker');

  /** How many more cards the attacker or defender can play in this battle. */
  const cardsLeftFor = (who) => BATTLE.cardsLeft(game.battle.players[who], game.battle.side[who].morale);

  /** Every card they could play now, the lowest first: [{ value, by, index }], `index` being its place in that hand. */
  function playable(who) {
    const { players, side } = game.battle;
    if (side[who].morale <= 0) return [];
    return players[who].filter((p) => p.left > 0)
      .flatMap((by) => by.hand.map((value, index) => ({ value, by, index })))
      .sort((a, b) => a.value - b.value);
  }

  /** Who plays cards for an army: its commander, as many as his Command, and each Legate with him, one of his own. */
  function playersOf(a) {
    const leader = characterWith(a);
    if (!leader) return [];
    const legates = charactersWith(a).filter((c) => c !== leader && c.office === 'legate');
    return [{ c: leader, left: leader.command }, ...legates.map((c) => ({ c, left: 1 }))]
      .map((p) => ({ ...p, hand: cardsOf(p.c).hand }));
  }

  /** Every faction's Morale, and any cards settlers have brought it, for a new game. */
  function newSides() {
    return Object.fromEntries(EVERYONE.map((p) => [p.id, { morale: BATTLE.RULES.morale, settlers: [] }]));
  }

  function commanderOf(a) {
    const leader = characterWith(a);
    if (leader) return { name: PEOPLE.styled(leader), command: leader.command };
    return { name: 'No commander', command: 0 };
  }

  // --- Meeting ----------------------------------------------------------------

  /**
   * Follow this turn's marches side by side. Opposing armies that come close stop
   * there. Returns the battles in the order they happen. Call once armies have moved.
   */
  function findMeetings() {
    const STEPS = 110;
    const meetings = [];
    const halted = new Map(); // army -> where along its trail it stopped
    const indexAt = (a, s) => halted.get(a) ?? Math.round((s / STEPS) * (a.trail.length - 1));
    const placeAt = (a, s) => (a.trail ? a.trail[indexAt(a, s)] : a);
    const met = new Set();
    for (let s = 0; s <= STEPS; s++) {
      game.armies.forEach((a, i) => {
        for (const b of game.armies.slice(i + 1)) {
          if (met.has(a.id + b.id) || willPass(a, b)) continue;
          const p = placeAt(a, s);
          const q = placeAt(b, s);
          if (Math.hypot(p.x - q.x, p.y - q.y) > BATTLE.RULES.meet) continue;
          met.add(a.id + b.id);
          for (const c of [a, b]) if (c.trail && !halted.has(c)) halted.set(c, indexAt(c, s));
          // The attacker is whoever was ordered to attack, or else marched further.
          // Rebels attack if neither moved.
          const marched = (c, foe) => (c.target === foe ? 1e6 : 0) + (c.trail ? c.trail.length : 0) + (c.rising ? 0.5 : 0);
          const [attacker, defender] = marched(b, a) > marched(a, b) ? [b, a] : [a, b];
          meetings.push({ attacker, defender });
        }
      });
    }
    for (const [a, stop] of halted) {
      let n = stop;
      while (n > 0 && ground.problemAt(a.trail[n])) n -= 1; // back to somewhere it can stand
      if (n === a.trail.length - 1) continue;
      // Afterwards it marches on, unless this enemy was all it came for.
      if (!a.target) a.resume = a.route.length ? a.route[a.route.length - 1] : a.trail[a.trail.length - 1];
      a.trail = a.trail.slice(0, n + 1);
      Object.assign(a, { x: a.trail[n].x, y: a.trail[n].y, route: [], stops: [] });
    }
    return meetings;
  }

  // --- Fighting ---------------------------------------------------------------

  let queue = [];
  let news = []; // what to report once the turn is over
  let whenOver = null;

  /** Fight every battle in turn, then call `done` with lines describing them. */
  function fightAll(meetings, done) {
    queue = meetings.slice();
    news = [];
    whenOver = done;
    nextBattle();
  }

  function nextBattle() {
    game.battle = null;
    while (queue.length) {
      const { attacker, defender } = queue.shift();
      if (![attacker, defender].every((a) => game.armies.includes(a))) continue;
      const offence = takeOffence(attacker, defender);
      if (offence) news.push(offence);
      begin(attacker, defender);
      if (game.battle.player) {
        changed();
        return; // the player decides from here
      }
      game.battle = null;
    }
    const done = whenOver;
    whenOver = null;
    if (done) done(news);
  }

  function begin(attacker, defender) {
    const armies = { attacker, defender };
    const each = (f) => ({ attacker: f(attacker), defender: f(defender) });
    for (const a of [attacker, defender]) {
      const leader = a.rising && characterWith(a);
      while (leader && cardsOf(leader).hand.length < BATTLE.RULES.rebelHand && drawFor(leader));
    }
    const edges = edgesFor(attacker, defender);
    const strengthOf = (who) => Math.max(1, BATTLE.strengthOf(armies[who]) + edges[who].reduce((sum, e) => sum + e.n, 0));
    game.battle = {
      armies,
      edges,
      place: provinceAt(defender)?.name || 'the lands beyond the frontier',
      player: SIDES.find((who) => leadsIt(armies[who])) || null, // others fight their own
      strength: { attacker: strengthOf('attacker'), defender: strengthOf('defender') },
      commander: each(commanderOf),
      side: each(sideOf),
      players: each(playersOf),
      played: each(() => []),
      passed: each(() => false),
      turn: 'attacker',
      result: null
    };
    carryOn();
  }

  /** Let the computer move until the player must decide or the battle is over. */
  function carryOn() {
    const b = game.battle;
    while (!b.result) {
      const who = b.turn;
      const foe = otherSide(who);
      if (b.passed.attacker && b.passed.defender) {
        finish();
        return;
      }
      if (b.passed[who]) {
        b.turn = foe;
        continue;
      }
      if (!cardsLeftFor(who)) {
        b.passed[who] = true;
        continue;
      }
      if (who === b.player) return;
      move(who, BATTLE.choose({
        cards: playable(who).map((o) => o.value),
        best: BATTLE.bestOf(b.players[who], b.side[who].morale),
        strength: b.strength[who],
        played: b.played[who],
        foeStrength: b.strength[foe],
        foeCards: b.played[foe].length,
        foeCanPlay: b.passed[foe] ? 0 : cardsLeftFor(foe),
        winsTies: who === 'defender'
      }));
    }
  }

  /** Play the card at `index` of those `playable`, or pass if it is -1. */
  function move(who, index) {
    const b = game.battle;
    if (index < 0) b.passed[who] = true;
    else {
      const { by, index: place } = playable(who)[index];
      const card = BATTLE.play(b.side[who], place, by.hand);
      by.left -= 1;
      b.played[who].push(card);
      cardsOf(by.c).discard.push(card);
    }
    b.turn = otherSide(who);
  }

  /** The player's choice: a place among those `playable`, or -1 to pass. */
  function playerMove(index) {
    const b = game.battle;
    if (!b || b.result || b.turn !== b.player) return;
    move(b.player, index);
    carryOn();
    changed();
  }

  function finish() {
    const b = game.battle;
    const total = {};
    for (const who of SIDES) total[who] = b.strength[who] + BATTLE.sum(b.played[who]);
    const winner = total.attacker > total.defender ? 'attacker' : 'defender'; // defenders win ties
    const victor = b.armies[winner];
    const beaten = b.armies[otherSide(winner)];

    const lost = BATTLE.winnersLoss(victor.legions);
    victor.legions -= lost;
    victor.men = Math.max(CAMPAIGN.menPerLegion, victor.men - lost * CAMPAIGN.menPerLegion);
    if (!victor.rising) victor.food = Math.min(victor.food, SUPPLY.capacity(victor));
    const honor = rememberVictory(victor, beaten);
    const soldiers = rollForSoldiers(charactersWith(victor), charactersWith(beaten));
    for (const c of soldiers.spared) c.army = null; // given another as the turn ends
    const fallen = [...charactersWith(beaten), ...soldiers.fallen];
    const you = yourself();
    const ours = SIDES.some((who) => isYours(b.armies[who]));
    const leader = characterWith(victor);
    for (const c of charactersWith(victor)) {
      remember(c, (c === leader ? 'Commanded the ' : 'Fought in the ') + victor.name + ', which destroyed the ' + beaten.name + ' in ' + b.place + '.');
    }
    for (const c of soldiers.spared) remember(c, 'Survived the defeat of the ' + beaten.name + ' in ' + b.place + '.');
    destroy(beaten);
    bury(soldiers.fallen);

    const drew = {};
    const learner = victor.rising ? null : characterWith(victor);
    for (const who of SIDES) drew[who] = who === winner && learner ? drawFor(learner) : null;
    const emperors = fallen.filter((c) => c.office === 'emperor').map((emperor) => ({ emperor, successor: succeed(emperor.power) }));
    const heritage = you && fallen.includes(you) ? inherit(you) : null;
    const promoted = soldiers.promoted.filter((c) => c.power === game.player);
    b.result = { total, winner, lost, drew, fallen, emperors, heritage, promoted };

    const score = total[winner] + ' to ' + total[otherSide(winner)];
    news.push(victor.name + ' destroyed ' + beaten.name + ' in ' + b.place +
      (ours ? ', ' + score + ', losing ' + lost + (lost === 1 ? ' legion.' : ' legions.') : '.'));
    if (honor) news.push(honor);
    news.push(...markBattle(victor, beaten, b.armies.attacker));
    const peace = beaten.power.tribal && sueForPeace(beaten.power);
    if (peace) news.push(peace);
    for (const c of fallen) {
      if (c.office === 'emperor') {
        const { successor } = emperors.find((e) => e.emperor === c);
        news.push(PEOPLE.styled(c) + ' has fallen in battle. ' + (successor
          ? successor.name + ' is now ' + successor.title + '.'
          : 'With no ' + CAMPAIGN.words.heir + ', the ' + c.power.name + ' is in a Succession Crisis.'));
      } else if (c.power === game.player) news.push(PEOPLE.styled(c) + ' has fallen in battle.');
    }
    for (const c of promoted) news.push(c.name + ' has learned from the battle, and gains 1 Command.');
    if (heritage) news.push(heritage);
  }

  function bury(dead) {
    game.characters = game.characters.filter((c) => !dead.includes(c));
    for (const held of [picked, hovered]) if (dead.includes(held.character)) held.character = null;
  }

  /** Remove a beaten army. Everyone still with it dies, an emperor included. */
  function destroy(a) {
    game.armies = game.armies.filter((o) => o !== a);
    bury(charactersWith(a));
    for (const c of game.characters) if (c.joining === a) setJourney(c, []);
    for (const o of game.armies) if (o.target === a) o.target = null;
    if (picked.army === a) picked.army = null;
    if (hovered.army === a) hovered.army = null;
  }

  /** Close a finished battle and move on to the next, or to the end of the turn. */
  function leaveBattle() {
    if (game.battle?.result) nextBattle();
  }

  /** Drop everything: the player has left the campaign mid-battle. */
  function abandonBattles() {
    game.battle = null;
    queue = [];
    whenOver = null;
  }

  Object.assign(window.PHALANX, {
    newSides, cardsLeftFor, playable, playersOf, commanderOf, findMeetings, fightAll, playerMove, leaveBattle, abandonBattles
  });
})();

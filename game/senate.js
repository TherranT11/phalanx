/*
 * The Senate at work: speeches, bribes and votes. `game.senates` has, for each power:
 *   swayed   by bill, the seats won over since it was last voted on
 *   held     by bill, the turn it was last voted on
 *   roll     the last vote: { bill, turn, votes }
 *   victories  what generals may still be honored for: { who, foe, legions, rebels, turn }
 *   seats    each party's, by id, and `moods`, how many more or fewer of it favor every bill
 *   log      what has happened, newest first: { turn, text, tone }; **names** are bold
 *
 * A speech or a bribe takes one of a character's two actions and works at once. Whoever
 * is Consul, Praetor or Tribune calls votes. Where the player has none, the computer's consuls
 * call one each Winter. An era without a Senate has no `content`, and none of this runs.
 */
(() => {
  const {
    PEOPLE, EMPIRES, UNREST, game, person, characterWith, changed, dateOf, isOwn, yourself, canAct, freeSlots, provinceAt,
    CAMPAIGN, rulersOf, provincesOf, remember, hasAnnals, provinceNamed
  } = window.PHALANX;
  const SENATE = window.EMPIRE_SENATE;
  const { RULES, content } = SENATE;
  const HAS_SENATE = Boolean(content);
  const BILLS = content?.bills || [];
  const LOG_KEPT = 40;
  const WINTER = 3;

  const { laws, RULES: YEARLY } = window.EMPIRE_ANNALS;
  const billNamed = (id) => [...BILLS, ...laws].find((b) => b.id === id) || null;
  const senateOf = (power) => game.senates[power.id];
  /** Its names, and its parties with the seats they hold now. */
  function houseOf(power) {
    const house = content.powers[power.id];
    return { ...house, parties: house.parties.map((p) => ({ ...p, seats: senateOf(power)?.seats[p.id] ?? p.seats })) };
  }
  const billTitle = (bill, power) => houseOf(power).titles[bill.id] || bill.title;

  function loadSenates(saved) {
    game.senates = Object.fromEntries((HAS_SENATE ? EMPIRES : []).map((p) => [p.id, {
      swayed: {}, held: {}, roll: null, victories: [], moods: {},
      seats: Object.fromEntries(content.powers[p.id].parties.map((o) => [o.id, o.seats])),
      log: [{ turn: 0, text: 'The ' + houseOf(p).house + ' is convened, with **100 Senators** seated.', tone: 'plain' }],
      ...saved?.[p.id]
    }]));
  }

  function note(power, text, tone = 'plain') {
    const senate = senateOf(power);
    senate.log = [{ turn: game.turn, text, tone }, ...senate.log].slice(0, LOG_KEPT);
  }

  // --- Seats and votes ------------------------------------------------------------

  const sits = (c) => c.sex === 'm' && Boolean(c.power.playable) && canAct(c) && (Boolean(c.office) || c.career === 'senator');

  /** Every seat, with the character in it if there is one. */
  function seatsOf(power) {
    const men = game.characters.filter((c) => c.power === power && sits(c));
    const first = PEOPLE.PEOPLE.filter((c) => c.power === power.id && c.sex === 'm').map((c) => c.id);
    return SENATE.seatsOf(power.id, [...first, ...men.map((c) => c.id).filter((id) => !first.includes(id))], men, senateOf(power).seats);
  }

  const votesOn = (bill, power) => SENATE.votesOn(bill, seatsOf(power), senateOf(power).swayed[bill.id], senateOf(power).moods);
  const tallyOn = (bill, power) => SENATE.tally(votesOn(bill, power));

  /** Win over up to `n` of the seats that would not vote for a bill. Returns how many. */
  function sway(bill, power, n, { party = null, speaker = null } = {}) {
    const votes = votesOn(bill, power);
    const open = seatsOf(power).filter((s) => votes[s.seat] !== 'aye' && (!party || s.party.id === party))
      .map((s) => ({ s, luck: s.c && s.c === speaker ? -1 : Math.random() })) // a speaker is for it himself
      .sort((a, b) => a.luck - b.luck).slice(0, n).map(({ s }) => s.seat);
    const { swayed } = senateOf(power);
    swayed[bill.id] = [...(swayed[bill.id] || []), ...open];
    return open.length;
  }

  // --- What a bill does -------------------------------------------------------------

  const armyFor = (power) => game.armies.filter((a) => a.power === power)
    .sort((a, b) => (provinceAt(b)?.power === power) - (provinceAt(a)?.power === power) || b.legions - a.legions)[0] || null;

  /** The victory a bill would honor, the greatest first, or null. */
  const victoryFor = (bill, power) => senateOf(power).victories
    .filter((w) => w.rebels === (bill.honors === 'rebels') && game.turn <= w.turn + RULES.remembered && person(w.who)?.power === power)
    .sort((a, b) => b.legions - a.legions || b.turn - a.turn)[0] || null;

  const unearned = (bill) => 'No general has destroyed ' + RULES.worthy + ' or more legions of ' + (bill.honors === 'rebels' ? 'rebels' : 'an enemy') +
    ' in one battle in the last year.';

  /** Whom a bill would honor and for what, or why nobody; null if it honors no one. */
  function honorOf(bill, power) {
    if (!bill.honors) return null;
    const w = victoryFor(bill, power);
    return w ? 'For ' + person(w.who).name + ', who destroyed the ' + w.foe + ' (' + w.legions + ' legions). To be voted on by ' +
      dateOf(w.turn + RULES.remembered) + '.' : unearned(bill);
  }

  /** A battle is won. Returns a line of news if the player's Senate could honor it, or null. */
  function rememberVictory(victor, beaten) {
    const general = characterWith(victor);
    if (!HAS_SENATE || !general || !senateOf(victor.power) || beaten.legions < RULES.worthy) return null;
    const rebels = Boolean(beaten.rising);
    senateOf(victor.power).victories.push({ who: general.id, foe: beaten.name, legions: beaten.legions, rebels, turn: game.turn });
    return victor.power === game.player ? general.name + ' has earned the right to ask for ' + (rebels ? 'an Ovation' : 'a Triumph') + ', until ' +
      dateOf(game.turn + RULES.remembered) + '.' : null;
  }

  /** Forget victories too old to honor, and whatever was said for generals who have none left. */
  function forgetVictories() {
    for (const power of EMPIRES) {
      const senate = senateOf(power);
      senate.victories = senate.victories.filter((w) => game.turn <= w.turn + RULES.remembered && person(w.who));
      for (const bill of BILLS) if (bill.honors && !victoryFor(bill, power)) delete senate.swayed[bill.id];
    }
  }

  /** What a bill would do now, in a few words each. */
  function effectsOf(bill, power) {
    if (bill.law) {
      return [bill.cost && '−' + bill.cost + ' Wealth', ...outcomeOf(resultOf(bill, true), power), 'If it fails: ' + outcomeOf(resultOf(bill, false), power).join(', ')].filter(Boolean);
    }
    const general = bill.honors && person(victoryFor(bill, power)?.who);
    return [
      '−' + bill.cost + ' Wealth',
      bill.unrest && (bill.unrest > 0 ? '+' : '−') + Math.abs(bill.unrest) + ' Unrest in every province',
      bill.legions && armyFor(power) && '+' + bill.legions + ' legions for the ' + armyFor(power).name,
      general && '+' + bill.influence + ' Influence for ' + general.name
    ].filter(Boolean);
  }

  // --- The laws the year's events bring ---------------------------------------------

  /** The law that must be voted on before this turn ends, or null. */
  const lawBefore = (power) => (hasAnnals(power) && game.annals.law ? billNamed(game.annals.law) : null);

  /** What passing or failing a law brings. One the people have left the city over is voted on until it passes. */
  function resultOf(law, passed) {
    if (!law.failed.secession || !game.annals.secession) return passed ? law.passed : law.failed;
    return passed ? { ...law.passed, morale: -law.failed.morale } : { still: true };
  }

  const signed = (n) => (n > 0 ? '+' : '−') + Math.abs(n);

  /** What follows a vote on a law, in a few words each. */
  function outcomeOf({ seats, morale, mood, unrest, colony, wealth, fines, watch, debt, secession, still }, power) {
    const called = (id) => houseOf(power).parties.find((p) => p.id === id).name;
    return [
      seats && seats[2] + (seats[2] === 1 ? ' seat' : ' seats') + ' from the ' + called(seats[0]) + ' to the ' + called(seats[1]),
      wealth && signed(wealth) + ' Wealth',
      morale && signed(morale) + ' Morale',
      mood && -mood[1] + ' fewer ' + called(mood[0]) + ' for every bill',
      unrest && signed(unrest[1]) + ' Unrest in ' + unrest[0],
      colony && 'a colony at ' + colony + ': each year −1 Unrest in the provinces near it, and one raid on them stopped',
      fines && '+' + YEARLY.fines + ' Wealth from each estate when next taxed',
      watch && 'the first rise of Unrest in ' + watch + ' each year is ' + YEARLY.watch + ' smaller',
      debt && '+1 Unrest in ' + debt + ' if the treasury is empty as the year ends',
      secession && 'the people leave the city, and the law returns each Spring until it passes',
      still && 'the people stay away, and the law returns next Spring'
    ].filter(Boolean);
  }

  function follow({ seats, morale, mood, unrest, colony, wealth, fines, watch, debt, secession }, power) {
    const senate = senateOf(power);
    if (seats) {
      const [from, to, most] = seats;
      const n = Math.min(most, senate.seats[from]);
      senate.seats = { ...senate.seats, [from]: senate.seats[from] - n, [to]: senate.seats[to] + n };
    }
    if (morale) game.sides[power.id].morale = Math.max(0, game.sides[power.id].morale + morale);
    if (wealth) game.treasury[power.id] += wealth;
    if (fines) game.annals.fines = provincesOf(power).map((v) => v.name);
    if (watch) game.annals.watch = { province: watch, was: provinceNamed(watch).unrest, next: 0 };
    if (debt) game.annals.debt = { province: debt, turn: game.turn + YEARLY.year - game.turn % YEARLY.year };
    if (secession) game.annals.secession = 1;
    if (mood) senate.moods[mood[0]] = (senate.moods[mood[0]] || 0) + mood[1];
    if (unrest && provinceNamed(unrest[0]).power === power) UNREST.stir(provinceNamed(unrest[0]), unrest[1]);
    if (colony) game.annals.colony = { city: colony, since: game.turn, guards: 0 };
  }

  function moveSeat(power, from, to) {
    follow({ seats: [from, to, 1] }, power);
  }

  /** Put a law before the Senate. Those who back it speak at once, but for the player's own. `more` give way to it unasked.
   *  Returns lines of news. */
  function introduceLaw(law, power, more = 0) {
    game.annals.law = law.id;
    note(power, 'The Senate is to vote on **' + law.title + '** before the season ends.');
    const lines = [];
    if (more) lines.push(sway(law, power, more) + ' senators give way to the people.');
    for (const c of game.characters.filter((o) => o.power === power && o.office === law.backers && !isOwn(o) && canAct(o))) {
      if (Math.random() >= window.EMPIRE_ANNALS.RULES.backerSpeaks) continue;
      const n = sway(law, power, SENATE.roll(RULES.swayed), { speaker: c });
      remember(c, 'Spoke for ' + law.title + '.');
      note(power, '**' + c.name + '** speaks for ' + law.title + ': +' + n + ' Aye.');
      lines.push(PEOPLE.titleOf(c.office, power) + ' ' + c.name + ' speaks for it, and wins ' + n + ' votes.');
    }
    const { aye } = tallyOn(law, power);
    return [...lines, 'As the Senate stands, ' + aye + ' of the ' + RULES.majority + ' needed are for it.'];
  }

  /** The turn ends: a law nobody called a vote on is voted on now. Returns news. */
  function settleLaw() {
    for (const power of HAS_SENATE ? EMPIRES : []) {
      const law = lawBefore(power);
      if (!law) continue;
      const { line } = hold(law, power, null);
      return power === game.player ? [line] : [];
    }
    return [];
  }

  function enact(bill, power) {
    game.treasury[power.id] -= bill.cost;
    for (const v of provincesOf(power)) UNREST.stir(v, bill.unrest);
    if (bill.legions) {
      const army = armyFor(power);
      army.legions += bill.legions;
      army.men += bill.legions * CAMPAIGN.menPerLegion;
    }
    if (bill.influence) {
      const general = person(victoryFor(bill, power).who);
      general.influence = Math.min(PEOPLE.MOST_INFLUENCE, general.influence + bill.influence);
    }
  }

  /** Why a bill cannot be put to a vote now, whoever asks, or null. */
  function billProblem(bill, power) {
    if (bill.law) return game.treasury[power.id] < bill.cost ? 'The treasury cannot pay for it. It needs ' + bill.cost + ' Wealth, or it fails as the turn ends.' : null;
    if (bill.honors && !victoryFor(bill, power)) return unearned(bill);
    const last = bill.honors ? undefined : senateOf(power).held[bill.id]; // each victory is asked about once instead
    if (last !== undefined && game.turn < last + RULES.rest) return 'Voted on already. It can return in ' + dateOf(last + RULES.rest) + '.';
    if (senateOf(power).roll?.turn === game.turn) return 'The ' + houseOf(power).body + ' votes only once a turn.';
    if (game.treasury[power.id] < bill.cost) return 'The treasury cannot pay for it. It needs ' + bill.cost + ' Wealth.';
    if (bill.legions && !armyFor(power)) return 'There is no army for the legions to join.';
    return null;
  }

  /** Count the votes, and do what was decided. Returns { passed, line }. */
  function hold(bill, power, chair) {
    const senate = senateOf(power);
    const votes = votesOn(bill, power);
    const { aye, nay, abstain } = SENATE.tally(votes);
    const unpaid = game.treasury[power.id] < bill.cost; // only a law can come to a vote like this
    const passed = aye >= RULES.majority && !unpaid;
    const result = bill.law && resultOf(bill, passed);
    const effects = (bill.law ? [passed && bill.cost && '−' + bill.cost + ' Wealth', ...outcomeOf(result, power)].filter(Boolean)
      : passed ? effectsOf(bill, power) : []).join(', ');
    if (passed) enact(bill, power);
    if (bill.law) {
      follow(result, power);
      if (passed && bill.failed.secession) game.annals.secession = 0;
      game.annals.law = null;
    }
    if (bill.honors) {
      const honored = victoryFor(bill, power);
      senate.victories = senate.victories.filter((w) => w !== honored); // win or lose
    }
    senate.roll = { bill: bill.id, turn: game.turn, votes };
    senate.held[bill.id] = game.turn;
    delete senate.swayed[bill.id];
    const title = billTitle(bill, power);
    note(power, '**' + (passed ? 'Passed' : 'Defeated') + ':** ' + title + ' (' + aye + ' Aye, ' + nay + ' Nay, ' + abstain + ' Abstain).' +
      (unpaid ? ' The treasury could not pay for it.' : '') + (effects ? ' ' + effects + '.' : ''), passed ? 'good' : 'bad');
    remember(chair, 'Called a vote on ' + title + ': ' + (passed ? 'passed' : 'rejected') + ', ' + aye + ' to ' + nay + '.');
    return { passed, line: 'The ' + houseOf(power).body + (passed ? ' passes ' : ' rejects ') + title + ', ' + aye + ' to ' + nay + '.' + (unpaid ? ' The treasury could not pay for it.' : '') + (effects ? ' ' + effects[0].toUpperCase() + effects.slice(1) + '.' : '') };
  }

  // --- The player ---------------------------------------------------------------------

  /** The player's own people who fit, themselves first, and those with an action left before others. */
  const ownWho = (test) => game.characters.filter((c) => c.power === game.player && isOwn(c) && test(c))
    .sort((a, b) => (freeSlots(b) > 0) - (freeSlots(a) > 0) || (b === yourself()) - (a === yourself()) || b.influence - a.influence)[0] || null;

  const speaker = () => ownWho(sits);
  const briber = () => ownWho((c) => rulersOf(c.power).includes(c));
  const presides = (c) => rulersOf(c.power).includes(c) || ['prefect', 'tribune'].includes(c.office);
  const presider = () => ownWho((c) => canAct(c) && presides(c));

  const noAction = (c) => (freeSlots(c) > 0 ? null : c.name + ' has no action left this turn.');
  const lacks = (what) => 'Only a ' + what + ' can do this.';
  const consul = () => PEOPLE.titleOf('emperor', game.player);

  function speechProblem(bill) {
    if (game.battle) return 'Not during a battle.';
    const c = speaker();
    if (!c) return 'Nobody in your family sits here.';
    if (bill.honors && !victoryFor(bill, game.player)) return unearned(bill);
    return noAction(c) || (tallyOn(bill, game.player).aye === 100 ? 'Everyone is for it already.' : null);
  }

  function bribeProblem(bill, party) {
    if (game.battle) return 'Not during a battle.';
    const c = briber();
    if (!c) return lacks(consul());
    if (bill.honors && !victoryFor(bill, game.player)) return unearned(bill);
    if (noAction(c)) return noAction(c);
    if (game.treasury[game.player.id] < RULES.bribe) return 'The treasury needs ' + RULES.bribe + ' Wealth.';
    const votes = votesOn(bill, game.player);
    return seatsOf(game.player).some((s) => s.party.id === party && votes[s.seat] !== 'aye') ? null : 'All of them are for it already.';
  }

  function voteProblem(bill) {
    if (game.battle) return 'Not during a battle.';
    if (!presider()) {
      const titles = ['emperor', 'prefect', 'tribune'].filter((id) => PEOPLE.hasOffice(id, game.player)).map((id) => PEOPLE.titleOf(id, game.player));
      return lacks(titles.join(', ').replace(/, ([^,]*)$/, ' or $1'));
    }
    return billProblem(bill, game.player);
  }

  /** What is done takes a slot for the turn, and cannot be cancelled. */
  function spend(c, what) {
    c.orders.push({ kind: 'senate', cost: 0, done: true, what });
    remember(c, what + '.');
  }

  /** Each of these returns why not, or null. */
  function giveSpeech(bill) {
    const problem = speechProblem(bill);
    if (problem) return problem;
    const c = speaker();
    const n = sway(bill, game.player, SENATE.roll(RULES.swayed), { speaker: c });
    spend(c, 'Spoke for ' + billTitle(bill, game.player));
    note(game.player, '**' + c.name + '** speaks for ' + billTitle(bill, game.player) + ': +' + n + ' Aye.');
    changed();
    return null;
  }

  function bribeParty(bill, party) {
    const problem = bribeProblem(bill, party);
    if (problem) return problem;
    const c = briber();
    const { name } = houseOf(game.player).parties.find((p) => p.id === party);
    game.treasury[game.player.id] -= RULES.bribe;
    const n = sway(bill, game.player, SENATE.roll(RULES.bribed), { party });
    spend(c, 'Bribed the ' + name);
    note(game.player, '**' + c.name + '** bribes the ' + name + ' with ' + RULES.bribe + ' Wealth: +' + n + ' Aye for ' + billTitle(bill, game.player) + '.');
    changed();
    return null;
  }

  function callVote(bill) {
    const problem = voteProblem(bill);
    if (problem) return problem;
    hold(bill, game.player, presider());
    changed();
    return null;
  }

  // --- The computer's consuls -----------------------------------------------------------

  const nextSession = () => game.turn + ((WINTER - game.turn % 4 + 4) % 4 || 4);

  const legionsOf = (power) => game.armies.filter((a) => a.power === power).reduce((n, a) => n + a.legions, 0);

  /** What a consul would put to the vote: first what others have spoken for, then what is needed. */
  function agenda(power) {
    const { swayed } = senateOf(power);
    const restless = provincesOf(power).reduce((n, v) => n + v.unrest, 0) >= 3;
    const rival = EMPIRES.find((p) => p !== power);
    const needed = [...(restless ? ['grain_dole', 'lex_agraria'] : []),
      ...(legionsOf(power) < legionsOf(rival) ? ['emergency_levy'] : []), 'grant_triumph', 'grant_ovation'].map(billNamed);
    const urged = BILLS.filter((b) => swayed[b.id]?.length).sort((a, b) => swayed[b.id].length - swayed[a.id].length);
    return [...urged, ...needed];
  }

  /** Each Winter the consuls who are not the player's call a vote. Returns news for the player. */
  function holdSessions() {
    if (!HAS_SENATE) return [];
    forgetVictories();
    if (game.turn % 4 !== WINTER) return [];
    const news = [];
    for (const power of EMPIRES) {
      const [chair] = rulersOf(power);
      if (!chair || game.characters.some((c) => c.power === power && isOwn(c) && presides(c))) continue;
      const short = (b) => RULES.majority - tallyOn(b, power).aye;
      const bill = agenda(power).find((b) => !billProblem(b, power) && short(b) <= RULES.swayed[0]);
      if (!bill) continue;
      if (short(bill) > 0) {
        const n = sway(bill, power, SENATE.roll(RULES.swayed), { speaker: chair });
        remember(chair, 'Spoke for ' + billTitle(bill, power) + '.');
        note(power, '**' + chair.name + '** speaks for ' + billTitle(bill, power) + ': +' + n + ' Aye.');
      }
      const { line } = hold(bill, power, chair);
      if (power === game.player) news.push(line);
    }
    return news;
  }

  Object.assign(window.PHALANX, {
    HAS_SENATE, BILLS, billNamed, billTitle, senateOf, houseOf, loadSenates, note, seatsOf, votesOn, tallyOn, effectsOf, honorOf, victoryFor, rememberVictory,
    speaker, briber, presider, speechProblem, bribeProblem, voteProblem, giveSpeech, bribeParty, callVote, nextSession, holdSessions, lawBefore, introduceLaw, moveSeat, settleLaw
  });
})();

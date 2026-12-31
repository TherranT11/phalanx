/*
 * The Senate at work: speeches, bribes and votes. `game.senates` has, for each power:
 *   swayed   by bill, the seats won over since it was last voted on
 *   held     by bill, the turn it was last voted on
 *   roll     the last vote: { bill, turn, votes }
 *   log      what has happened, newest first: { turn, text, tone }; **names** are bold
 *
 * A speech or a bribe takes one of a character's two actions and works at once. Whoever
 * is Consul, Praetor or Tribune calls votes. Where the player has none, the computer's consuls
 * call one each Winter. An era without a Senate has no `content`, and none of this runs.
 */
(() => {
  const {
    PEOPLE, EMPIRES, game, changed, dateOf, isOwn, yourself, canAct, freeSlots, provinceAt,
    CAMPAIGN, rulersOf, provincesOf
  } = window.PHALANX;
  const SENATE = window.EMPIRE_SENATE;
  const { RULES, content } = SENATE;
  const HAS_SENATE = Boolean(content);
  const BILLS = content?.bills || [];
  const LOG_KEPT = 40;
  const WINTER = 3;

  const billNamed = (id) => BILLS.find((b) => b.id === id) || null;
  const senateOf = (power) => game.senates[power.id];
  const houseOf = (power) => content.powers[power.id];
  const billTitle = (bill, power) => houseOf(power).titles[bill.id] || bill.title;

  function loadSenates(saved) {
    game.senates = Object.fromEntries((HAS_SENATE ? EMPIRES : []).map((p) => [p.id, {
      swayed: {}, held: {}, roll: null,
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
    return SENATE.seatsOf(power.id, [...first, ...men.map((c) => c.id).filter((id) => !first.includes(id))], men);
  }

  const votesOn = (bill, power) => SENATE.votesOn(bill, seatsOf(power), senateOf(power).swayed[bill.id]);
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

  const generalOf = (power) => game.characters.filter((c) => c.power === power && c.army && PEOPLE.leads(c) && canAct(c))
    .sort((a, b) => b.command - a.command || b.influence - a.influence)[0] || null;

  /** What a bill would do now, in a few words each. */
  function effectsOf(bill, power) {
    const general = bill.influence && generalOf(power);
    return [
      '−' + bill.cost + ' Wealth',
      bill.unrest && (bill.unrest > 0 ? '+' : '−') + Math.abs(bill.unrest) + ' Unrest in every province',
      bill.legions && armyFor(power) && '+' + bill.legions + ' legions for the ' + armyFor(power).name,
      general && '+' + bill.influence + ' Influence for ' + general.name
    ].filter(Boolean);
  }

  function enact(bill, power) {
    game.treasury[power.id] -= bill.cost;
    for (const v of provincesOf(power)) v.unrest = Math.max(0, v.unrest + bill.unrest);
    if (bill.legions) {
      const army = armyFor(power);
      army.legions += bill.legions;
      army.men += bill.legions * CAMPAIGN.menPerLegion;
    }
    if (bill.influence) {
      const general = generalOf(power);
      general.influence = Math.min(PEOPLE.MOST_INFLUENCE, general.influence + bill.influence);
    }
  }

  /** Why a bill cannot be put to a vote now, whoever asks, or null. */
  function billProblem(bill, power) {
    const last = senateOf(power).held[bill.id];
    if (last !== undefined && game.turn < last + RULES.rest) return 'Voted on already. It can return in ' + dateOf(last + RULES.rest) + '.';
    if (senateOf(power).roll?.turn === game.turn) return 'The ' + houseOf(power).body + ' votes only once a turn.';
    if (game.treasury[power.id] < bill.cost) return 'The treasury cannot pay for it. It needs ' + bill.cost + ' Wealth.';
    if (bill.legions && !armyFor(power)) return 'There is no army for the legions to join.';
    if (bill.influence && !generalOf(power)) return 'There is no general in the field to honor.';
    return null;
  }

  /** Count the votes, and do what was decided. Returns { passed, line }. */
  function hold(bill, power) {
    const senate = senateOf(power);
    const votes = votesOn(bill, power);
    const { aye, nay, abstain } = SENATE.tally(votes);
    const passed = aye >= RULES.majority;
    const effects = effectsOf(bill, power).join(', ');
    if (passed) enact(bill, power);
    senate.roll = { bill: bill.id, turn: game.turn, votes };
    senate.held[bill.id] = game.turn;
    delete senate.swayed[bill.id];
    const title = billTitle(bill, power);
    note(power, '**' + (passed ? 'Passed' : 'Defeated') + ':** ' + title + ' (' + aye + ' Aye, ' + nay + ' Nay, ' + abstain + ' Abstain).' +
      (passed ? ' ' + effects + '.' : ''), passed ? 'good' : 'bad');
    return { passed, line: 'The ' + houseOf(power).body + (passed ? ' passes ' : ' rejects ') + title + ', ' + aye + ' to ' + nay + '.' + (passed ? ' ' + effects + '.' : '') };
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
    return noAction(c) || (tallyOn(bill, game.player).aye === 100 ? 'Everyone is for it already.' : null);
  }

  function bribeProblem(bill, party) {
    if (game.battle) return 'Not during a battle.';
    const c = briber();
    if (!c) return lacks(consul());
    if (noAction(c)) return noAction(c);
    if (game.treasury[game.player.id] < RULES.bribe) return 'The treasury needs ' + RULES.bribe + ' Wealth.';
    const votes = votesOn(bill, game.player);
    return seatsOf(game.player).some((s) => s.party.id === party && votes[s.seat] !== 'aye') ? null : 'All of them are for it already.';
  }

  function voteProblem(bill) {
    if (game.battle) return 'Not during a battle.';
    if (!presider()) {
      const praetor = PEOPLE.titleOf('prefect', game.player);
      const tribunes = game.characters.some((c) => c.power === game.player && c.office === 'tribune');
      return lacks(consul() + (tribunes ? ', ' + praetor + ' or ' + PEOPLE.titleOf('tribune', game.player) : ' or ' + praetor));
    }
    return billProblem(bill, game.player);
  }

  /** What is done takes a slot for the turn, and cannot be cancelled. */
  const spend = (c, what) => c.orders.push({ kind: 'senate', cost: 0, done: true, what });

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
    hold(bill, game.player);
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
      ...(legionsOf(power) < legionsOf(rival) ? ['emergency_levy'] : []), 'grant_triumph'].map(billNamed);
    const urged = BILLS.filter((b) => swayed[b.id]?.length).sort((a, b) => swayed[b.id].length - swayed[a.id].length);
    return [...urged, ...needed];
  }

  /** Each Winter the consuls who are not the player's call a vote. Returns news for the player. */
  function holdSessions() {
    if (!HAS_SENATE || game.turn % 4 !== WINTER) return [];
    const news = [];
    for (const power of EMPIRES) {
      const [chair] = rulersOf(power);
      if (!chair || game.characters.some((c) => c.power === power && isOwn(c) && presides(c))) continue;
      const short = (b) => RULES.majority - tallyOn(b, power).aye;
      const bill = agenda(power).find((b) => !billProblem(b, power) && short(b) <= RULES.swayed[0]);
      if (!bill) continue;
      if (short(bill) > 0) {
        const n = sway(bill, power, SENATE.roll(RULES.swayed), { speaker: chair });
        note(power, '**' + chair.name + '** speaks for ' + billTitle(bill, power) + ': +' + n + ' Aye.');
      }
      const { line } = hold(bill, power);
      if (power === game.player) news.push(line);
    }
    return news;
  }

  Object.assign(window.PHALANX, {
    HAS_SENATE, BILLS, billNamed, billTitle, senateOf, houseOf, loadSenates, note, seatsOf, votesOn, tallyOn, effectsOf,
    speaker, briber, presider, speechProblem, bribeProblem, voteProblem, giveSpeech, bribeParty, callVote, nextSession, holdSessions
  });
})();

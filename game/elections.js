/*
 * Elections, in the Republic: the offices with `elected` in rules/characters.js are filled
 * every five years, in both powers. A man stands by giving an order:
 *   { kind: 'run', cost, office }     cost is his own Wealth, spent on the vote
 * and then waits in `game.candidates`: { who, office, wealth }. The computer's own
 * candidates come forward on the day. In between, the consuls can fill an empty office.
 */
(() => {
  const { COURT, PEOPLE, EMPIRES, game, dateOf, person, isOwn, canAct, holderOf, grant, HAS_SENATE, note } = window.PHALANX;
  const RULES = COURT.RULES.elections;
  const ELECTED = PEOPLE.OFFICES.filter((o) => o.elected);

  const isElectionDay = (turn) => turn >= RULES.first && (turn - RULES.first) % RULES.every === 0;
  function nextElection() {
    let turn = game.turn + 1;
    while (!isElectionDay(turn)) turn += 1;
    return turn;
  }

  const mayRun = (c) => ELECTED.length > 0 && canAct(c) && c.sex === 'm' && Boolean(c.power.playable) && c.office !== 'emperor';
  const candidacyOf = (c) => game.candidates.find((k) => k.who === c.id) || null;

  /** What a candidate's votes are shared out by. */
  const appealOf = (c, wealth) => Math.max(1, c.influence + wealth * RULES.perWealth);

  /** Why he cannot stand, or null. */
  function runProblem(c, { office, cost }) {
    if (!ELECTED.some((o) => o.id === office)) return 'That office is not elected.';
    if (c.orders.some((o) => o.kind === 'run')) return c.name + ' is putting his name forward already.';
    const standing = candidacyOf(c);
    if (standing && standing.office !== office) return c.name + ' is already standing for ' + PEOPLE.titleOf(standing.office, c.power) + '.';
    if (standing && !cost) return c.name + ' is standing already. Put up more Wealth, or wait.';
    return cost > c.wealth ? c.name + ' does not have that much Wealth.' : null;
  }

  function carryOutRun(c, { office, cost }) {
    const title = PEOPLE.titleOf(office, c.power);
    const standing = candidacyOf(c);
    if (c.office === 'emperor') {
      c.wealth += cost;
      return c.name + ' is ' + c.title + ' now, and no longer stands for ' + title + '.';
    }
    if (standing) standing.wealth += cost;
    else game.candidates.push({ who: c.id, office, wealth: cost });
    return c.name + (standing ? ' puts another ' + cost + ' Wealth into his bid for ' : ' stands for ') + title + '. The election is in ' +
      dateOf(isElectionDay(game.turn + 1) ? game.turn + 1 : nextElection()) + '.';
  }

  /** The computer's candidates: whoever holds the office, and the most influential men without one. */
  function rivalsFor(office, power) {
    const free = game.characters.filter((c) => c.power === power && !isOwn(c) && !candidacyOf(c) &&
      PEOPLE.suits(c, PEOPLE.officeNamed(office), game.turn) && (!c.office || c.office === office));
    return free.sort((a, b) => (b.office === office) - (a.office === office) || b.influence - a.influence).slice(0, RULES.rivals)
      .map((c) => {
        const wealth = Math.floor(Math.random() * (c.wealth + 1));
        c.wealth -= wealth;
        return { who: c.id, office, wealth };
      });
  }

  /** Share out every vote by appeal. Returns [{ c, votes }], the winner first. */
  function count(candidates) {
    const all = candidates.map((k) => ({ c: person(k.who), appeal: appealOf(person(k.who), k.wealth) }));
    const total = all.reduce((n, o) => n + o.appeal, 0);
    const shares = all.map((o) => ({ ...o, votes: Math.floor(RULES.votes * o.appeal / total) }));
    shares.sort((a, b) => b.appeal - a.appeal || b.c.influence - a.c.influence);
    shares[0].votes += RULES.votes - shares.reduce((n, o) => n + o.votes, 0);
    return shares;
  }

  function elect(office, power) {
    const own = game.candidates.filter((k) => k.office === office && person(k.who)?.power === power && person(k.who).office !== 'emperor');
    const all = [...own, ...rivalsFor(office, power)];
    game.candidates = game.candidates.filter((k) => !own.includes(k));
    if (!all.length) return null; // whoever holds it stays
    const [{ c: winner, votes }, ...losers] = count(all);
    const holder = holderOf(office, power);
    if (holder !== winner) {
      if (holder) PEOPLE.appoint(holder, null); // his term is over
      grant(winner, { office, place: null });
    }
    const line = '**' + winner.name + '** is ' + (holder === winner ? 're-elected ' : 'elected ') + PEOPLE.titleOf(office, power) + ', with ' + votes +
      ' of ' + RULES.votes + ' votes' + (losers.length ? '. ' + losers.map((o) => o.c.name + ' had ' + o.votes).join(', ') : '') + '.';
    if (HAS_SENATE) note(power, line, 'good');
    return line.replaceAll('**', '');
  }

  /** Hold any elections that are due. Returns news for the player. */
  function holdElections() {
    game.candidates = game.candidates.filter((k) => person(k.who));
    if (!ELECTED.length || !isElectionDay(game.turn)) return [];
    return EMPIRES.flatMap((power) => ELECTED.map((o) => elect(o.id, power)).filter((line) => line && power === game.player));
  }

  Object.assign(window.PHALANX, {
    ELECTED, nextElection, mayRun, candidacyOf, appealOf, runProblem, carryOutRun, holdElections
  });
})();

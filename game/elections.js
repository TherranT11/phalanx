/*
 * Elections for Quaestor, in the Republic: every five years, up to five at once, in both
 * powers. Any senator without another title may stand. The player's family do it by order:
 *   { kind: 'run', cost, office }     cost is his own Wealth, spent on the vote
 * and then wait in `game.candidates`: { who, office, wealth }. Every other senator who can
 * stand does so on the day. An office is elected if it has `elected` in rules/characters.js,
 * which is how many can hold it.
 */
(() => {
  const { COURT, PEOPLE, EMPIRES, game, dateOf, person, isOwn, canAct, grant, addInfluence, HAS_SENATE, note } = window.PHALANX;
  const RULES = COURT.RULES.elections;
  const ELECTED = PEOPLE.OFFICES.find((o) => o.elected) || null;

  const isElectionDay = (turn) => turn >= RULES.first && (turn - RULES.first) % RULES.every === 0;
  function nextElection() {
    let turn = game.turn + 1;
    while (!isElectionDay(turn)) turn += 1;
    return turn;
  }

  /** Senators without a title, and those whose term is ending. */
  const mayRun = (c) => Boolean(ELECTED) && canAct(c) && c.career === 'senator' && (!c.office || c.office === ELECTED.id);
  const candidacyOf = (c) => game.candidates.find((k) => k.who === c.id) || null;

  /** Votes go by this. */
  const appealOf = (c, wealth) => Math.max(1, c.influence + wealth * RULES.perWealth);

  /** Why he cannot stand, or null. */
  function runProblem(c, { office, cost }) {
    if (office !== ELECTED?.id) return 'That office is not elected.';
    if (c.orders.some((o) => o.kind === 'run')) return c.name + ' is putting his name forward already.';
    if (candidacyOf(c) && !cost) return c.name + ' is standing already. Put up more Wealth, or wait.';
    return cost > c.wealth ? c.name + ' does not have that much Wealth.' : null;
  }

  function carryOutRun(c, { office, cost }) {
    const title = PEOPLE.titleOf(office, c.power);
    if (!mayRun(c)) {
      c.wealth += cost;
      return c.name + ' can no longer stand for ' + title + '.';
    }
    const standing = candidacyOf(c);
    if (standing) standing.wealth += cost;
    else game.candidates.push({ who: c.id, office, wealth: cost });
    return c.name + (standing ? ' puts another ' + cost + ' Wealth into his bid for ' : ' stands for ') + title + '. The election is in ' +
      dateOf(nextElection()) + '.';
  }

  /** Everyone standing for a power, those the player has put forward and all others who can. */
  function candidatesOf(power) {
    const men = game.characters.filter((c) => c.power === power && mayRun(c));
    return men.flatMap((c) => {
      const own = candidacyOf(c);
      if (own || isOwn(c)) return own ? [{ c, wealth: own.wealth }] : [];
      const wealth = Math.floor(Math.random() * (c.wealth + 1));
      c.wealth -= wealth;
      return [{ c, wealth }];
    });
  }

  /** Share out every vote by appeal. Returns [{ c, votes }], the most first. */
  function count(candidates) {
    const all = candidates.map(({ c, wealth }) => ({ c, appeal: appealOf(c, wealth) }));
    const total = all.reduce((n, o) => n + o.appeal, 0);
    const shares = all.map((o) => ({ ...o, votes: Math.floor(RULES.votes * o.appeal / total) }));
    shares.sort((a, b) => b.appeal - a.appeal || b.c.influence - a.c.influence);
    shares[0].votes += RULES.votes - shares.reduce((n, o) => n + o.votes, 0);
    return shares;
  }

  function elect(power) {
    const candidates = candidatesOf(power);
    const holders = game.characters.filter((c) => c.power === power && c.office === ELECTED.id);
    const shares = candidates.length ? count(candidates) : [];
    const winners = shares.slice(0, ELECTED.elected);
    for (const c of holders) if (!winners.some((o) => o.c === c)) PEOPLE.appoint(c, null); // his term is over
    for (const { c } of winners) {
      if (holders.includes(c)) addInfluence(c, ELECTED.gain);
      else grant(c, { office: ELECTED.id, place: null });
    }
    if (!winners.length) return null;
    const lost = shares.filter((o) => isOwn(o.c) && !winners.includes(o));
    const line = 'Elected ' + PEOPLE.titleOf(ELECTED.id, power) + ': ' + winners.map(({ c, votes }) => '**' + c.name + '** (' + votes + ')').join(', ') + '.' +
      lost.map(({ c, votes }) => ' ' + c.name + ' had only ' + votes + ' of ' + RULES.votes + ' votes.').join('');
    if (HAS_SENATE) note(power, line, 'good');
    return line.replaceAll('**', '');
  }

  /** Hold any election that is due. Returns news for the player. */
  function holdElections() {
    game.candidates = game.candidates.filter((k) => person(k.who) && k.office === ELECTED?.id);
    if (!ELECTED || !isElectionDay(game.turn)) return [];
    const news = EMPIRES.map((power) => [power, elect(power)]).filter(([power, line]) => line && power === game.player);
    game.candidates = [];
    return news.map(([, line]) => line);
  }

  Object.assign(window.PHALANX, { ELECTED, nextElection, mayRun, candidacyOf, appealOf, runProblem, carryOutRun, holdElections });
})();

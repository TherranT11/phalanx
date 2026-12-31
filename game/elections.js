/*
 * Elections, in the Republic, for both powers. An office is elected if it has `elected` in
 * rules/characters.js: how many can hold it. Consuls are chosen every year and the rest every
 * five, but an office nobody holds is filled at the next yearly election. The way up:
 *   a senator may stand for Quaestor or Aedile;
 *   whoever is or has been either, for Praetor, or if a Plebeian for Tribune of the Plebs;
 *   whoever is or has been Praetor, and is 35, for Consul.
 * A consul serves one year and cannot be one again until `termEnds`, five years later. A Roman
 * is Proconsul until then, and may stand for nothing. Carthage has no Praetor, Tribune or
 * Proconsul, so its Treasurers and Overseers may stand for Suffete.
 * The player's family stand by order:
 *   { kind: 'run', cost, office }     cost is his own Wealth, spent on the vote
 * and then wait in `game.candidates`: { who, office, wealth }, one for each office. All others
 * who can stand do so on the day, for the highest office first, and then for the next.
 */
(() => {
  const {
    COURT, PEOPLE, EMPIRES, game, dateOf, person, isOwn, canAct, grant, charactersWith, electConsuls, lineageOf, HAS_SENATE, note, remember
  } = window.PHALANX;
  const RULES = COURT.RULES.elections;
  const CONSUL = 'emperor';
  const ENTRY = ['aerarii', 'aedile'];
  // The highest first
  const ELECTED = PEOPLE.OFFICES.filter((o) => o.elected);

  const holdersOf = (office, power) => game.characters.filter((c) => c.power === power && c.office === office);
  const electedIn = (power) => ELECTED.filter((o) => PEOPLE.hasOffice(o.id, power));
  const termOf = (office) => (office === CONSUL ? RULES.consuls : RULES.every);

  function isElectionDay(turn, office, power) {
    const since = turn - RULES.first;
    return since >= 0 && (since % termOf(office) === 0 || (since % RULES.consuls === 0 && !holdersOf(office, power).length));
  }
  function nextElection(office, power) {
    let turn = game.turn + 1;
    while (!isElectionDay(turn, office, power)) turn += 1;
    return turn;
  }

  // --- Who may stand ------------------------------------------------------------------

  const isFree = (c) => !c.office || c.office === 'legate' || ELECTED.some((o) => o.id === c.office);

  /** Whether someone may stand for an office, by what he has been before. */
  function mayStandFor(c, office) {
    if (!canAct(c) || c.sex !== 'm' || c.career !== 'senator' || !isFree(c) || c.office === CONSUL || !PEOPLE.hasOffice(office, c.power)) return false;
    if (office === CONSUL) return PEOPLE.readyToRule(c) && !c.termEnds && PEOPLE.ageOf(c, game.turn).years >= RULES.consulAge;
    if (ENTRY.includes(office)) return !PEOPLE.hasBeen(c, 'aerarii');
    return PEOPLE.hasBeen(c, 'aerarii') && (office !== 'tribune' || lineageOf(c) === 'Plebeian');
  }

  /** The offices under Run for Office; Consul is apart. */
  const officesFor = (c) => ELECTED.map((o) => o.id).filter((id) => id !== CONSUL && mayStandFor(c, id)).reverse();
  const mayRun = (c) => officesFor(c).length > 0;
  const mayRunForConsul = (c) => ELECTED.length > 0 && mayStandFor(c, CONSUL);

  const candidaciesOf = (c) => game.candidates.filter((k) => k.who === c.id);
  const candidacyFor = (c, office) => candidaciesOf(c).find((k) => k.office === office) || null;

  /** Votes go by this. */
  const appealOf = (c, wealth) => Math.max(1, c.influence + wealth * RULES.perWealth);

  /** Why he cannot stand, or null. */
  function runProblem(c, { office, cost }) {
    if (!mayStandFor(c, office)) return c.name + ' cannot stand for that office.';
    if (c.orders.some((o) => o.kind === 'run' && o.office === office)) return c.name + ' is putting his name forward already.';
    if (candidacyFor(c, office) && !cost) return c.name + ' is standing already. Put up more Wealth, or wait.';
    return cost > c.wealth ? c.name + ' does not have that much Wealth.' : null;
  }

  function carryOutRun(c, { office, cost }) {
    const title = PEOPLE.titleOf(office, c.power);
    if (!mayStandFor(c, office)) {
      c.wealth += cost;
      return c.name + ' can no longer stand for ' + title + '.';
    }
    remember(c, 'Stood for ' + title + (cost ? ', with ' + cost + ' Wealth' : '') + '.');
    const standing = candidacyFor(c, office);
    if (standing) standing.wealth += cost;
    else game.candidates.push({ who: c.id, office, wealth: cost });
    return c.name + (standing ? ' puts another ' + cost + ' Wealth into his bid for ' : ' stands for ') + title + '. The election is in ' +
      dateOf(nextElection(office, c.power)) + '.';
  }

  // --- Election day ----------------------------------------------------------------------

  /**
   * Everyone standing for an office: [{ c, wealth, last }]. The player's family stand only if
   * told to, and nobody in `placed`, who have won a higher office today. `last` are the
   * computer's men who win only seats that nobody else wants: for the lowest offices, those who have been higher.
   */
  function candidatesFor(office, power, bids, placed) {
    const higher = ELECTED.slice(0, ELECTED.findIndex((o) => o.id === office)).map((o) => o.id);
    return game.characters.filter((c) => c.power === power && !placed.has(c)).flatMap((c) => {
      if (isOwn(c)) {
        const own = candidacyFor(c, office);
        return own && mayStandFor(c, office) ? [{ c, wealth: own.wealth, last: false }] : [];
      }
      if (c.office === 'legate' || higher.includes(c.office)) return []; // he stays where he is
      const over = ENTRY.includes(office) && !c.office && c.career === 'senator' && canAct(c) && PEOPLE.hasBeen(c, 'aerarii');
      if (!over && !mayStandFor(c, office)) return [];
      if (!bids.has(c)) { // he spends it all on the first office he tries for
        const wealth = Math.floor(Math.random() * (c.wealth + 1));
        c.wealth -= wealth;
        bids.set(c, wealth);
        return [{ c, wealth, last: over }];
      }
      return [{ c, wealth: 0, last: over }];
    });
  }

  /** Share out every vote by appeal. Returns [{ c, votes, last }], the most first. */
  function count(candidates) {
    const all = candidates.map((k) => ({ ...k, appeal: appealOf(k.c, k.wealth) }));
    const total = all.reduce((n, o) => n + o.appeal, 0);
    const shares = all.map((o) => ({ ...o, votes: Math.floor(RULES.votes * o.appeal / total) }));
    shares.sort((a, b) => b.appeal - a.appeal || b.c.influence - a.c.influence);
    if (shares.length) shares[0].votes += RULES.votes - shares.reduce((n, o) => n + o.votes, 0);
    return shares;
  }

  /** His term is over. A Proconsul at the head of an army stays with it as its Legate. */
  function retire(c) {
    const { title } = c;
    if (c.office === CONSUL) {
      PEOPLE.appoint(c, PEOPLE.hasOffice('proconsul', c.power) ? 'proconsul' : null);
      c.termEnds = game.turn + RULES.rest;
      remember(c, 'Finished a year as ' + title + (c.title ? ', and became ' + c.title : '') + '.');
      return;
    }
    const stays = c.office === 'proconsul' && c.army && !charactersWith(c.army).some((o) => o !== c && PEOPLE.leads(o));
    PEOPLE.appoint(c, stays ? 'legate' : null);
    remember(c, 'Finished a term as ' + title + '.');
  }

  /** Returns a line about it, or null if nobody stood. */
  function elect({ id: office, elected: seats }, power, bids, placed) {
    const everyone = candidatesFor(office, power, bids, placed);
    const first = everyone.filter((k) => !k.last);
    const candidates = first.length >= seats ? first : everyone;
    const shares = count(candidates).sort((a, b) => a.last - b.last); // otherwise as they were
    const winners = shares.slice(0, seats);
    const holders = holdersOf(office, power);
    for (const c of holders) if (!winners.some((o) => o.c === c)) retire(c);
    for (const { c } of winners) placed.add(c);
    const title = PEOPLE.titleOf(office, power);
    for (const { c, votes } of winners) {
      const how = 'Elected ' + title + ', with ' + votes + ' of ' + RULES.votes + ' votes';
      if (holders.includes(c)) remember(c, how + '.');
      else grant(c, { office, place: null }, how);
    }
    const chosen = office === CONSUL ? electConsuls(power) : [];
    if (!winners.length && !chosen.length) return null;
    const done = office === CONSUL ? holders.filter((c) => c.office).map((c) => ' ' + c.name + ' is now ' + c.title + ', until ' + dateOf(c.termEnds) + '.').join('') : '';
    const lost = shares.filter((o) => isOwn(o.c) && !winners.includes(o));
    for (const { c, votes } of lost) remember(c, 'Lost the election for ' + title + ', with ' + votes + ' of ' + RULES.votes + ' votes.');
    return 'Elected ' + title + ': ' + [...winners.map(({ c, votes }) => '**' + c.name + '** (' + votes + ')'), ...chosen.map((c) => '**' + c.name + '**')].join(', ') + '.' +
      lost.map(({ c, votes }) => ' ' + c.name + ' had only ' + votes + ' of ' + RULES.votes + ' votes.').join('') + done;
  }

  /** Hold any elections that are due. Returns news for the player. */
  function holdElections() {
    const news = [];
    game.candidates = game.candidates.filter((k) => person(k.who));
    for (const power of EMPIRES) {
      const bids = new Map();
      const placed = new Set();
      for (const office of electedIn(power)) {
        if (!isElectionDay(game.turn, office.id, power)) continue;
        const line = elect(office, power, bids, placed);
        game.candidates = game.candidates.filter((k) => k.office !== office.id || person(k.who).power !== power);
        if (!line) continue;
        if (HAS_SENATE) note(power, line, 'good');
        if (power === game.player) news.push(line.replaceAll('**', ''));
      }
      for (const c of bids.keys()) if (!placed.has(c) && !c.office) remember(c, 'Stood for office, and was not elected.');
    }
    return [...news, ...endTerms(), ...reminders()];
  }

  /** After the day's elections: whoever was head of state five years ago may be again. */
  function endTerms() {
    const over = game.characters.filter((c) => game.turn >= c.termEnds);
    for (const c of over) {
      c.termEnds = undefined;
      if (c.office === 'proconsul') retire(c);
    }
    return over.filter(isOwn).map((c) => c.name + ' may run for ' + PEOPLE.titleOf(CONSUL, c.power) + ' again.');
  }

  /** What becomes of a consul. */
  const afterwards = (power) => (PEOPLE.hasOffice('proconsul', power) ? 'He is then ' + PEOPLE.titleOf('proconsul', power) + ' for ' + RULES.rest / 4 + ' years, and' : 'He') +
    ' cannot run again ' + (PEOPLE.hasOffice('proconsul', power) ? 'until that is over.' : 'for ' + RULES.rest / 4 + ' years.');

  /** A season's warning to any of the player's family whose term is ending. */
  function reminders() {
    return game.characters.filter((c) => isOwn(c) && ELECTED.some((o) => o.id === c.office) &&
      nextElection(c.office, c.power) === game.turn + 1 && !candidacyFor(c, c.office))
      .map((c) => c.name + '’s term as ' + c.title + ' ends next season.' + (c.office === CONSUL ? ' ' + afterwards(c.power) : mayStandFor(c, c.office) ? ' To keep it, he must run again now.' : ''));
  }

  Object.assign(window.PHALANX, {
    ELECTED, electedIn, termOf, nextElection, officesFor, mayRun, mayRunForConsul, candidaciesOf, candidacyFor, appealOf, afterwards, runProblem, carryOutRun, holdElections
  });
})();

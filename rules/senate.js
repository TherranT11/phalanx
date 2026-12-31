/*
 * How the Senate votes: who sits in it, how they lean, and what it takes to change
 * their minds. The parties and bills are with each era, in senate.js.
 */
(() => {
  const RULES = {
    majority: 51,      // of 100
    bribe: 15,         // Wealth from the treasury
    bribed: [4, 6],    // seats a bribe wins over, at least and at most
    swayed: [3, 5],    // and a speech
    rest: 4,           // turns before a bill can be voted on again
    worthy: 5,         // legions a general must destroy in one battle to be honored for it
    remembered: 4      // turns the Senate then has to do so
  };

  const { content } = window.EMPIRE_SENATE;
  const roll = ([least, most]) => least + Math.floor(Math.random() * (most - least + 1));

  /**
   * The 100 seats of a power's Senate, party by party. Each belongs to someone in `men`,
   * or to a senator who has only a name. `everyone` is every man the power began with,
   * so that a death leaves the other seats as they were. `count` is each party's seats.
   */
  function seatsOf(powerId, everyone, men, count) {
    const { members, names } = content.powers[powerId];
    const parties = content.powers[powerId].parties.map((p) => ({ ...p, seats: count[p.id] }));
    const joined = (id) => parties.find((p) => members[p.id]?.includes(id)) || parties[0];
    // A party that has lost seats has no room for its last few men, who sit with the first
    const crowded = everyone.filter((id) => everyone.filter((o) => joined(o) === joined(id)).indexOf(id) >= joined(id).seats);
    const partyOf = (id) => (crowded.includes(id) ? parties[0] : joined(id));
    let i = 0;
    return parties.flatMap((party) => {
      const known = everyone.filter((id) => partyOf(id) === party);
      return Array.from({ length: party.seats }, (_, n) => {
        const seat = i++;
        const c = men.find((o) => o.id === known[n]) || null;
        const name = names.map((list, k) => list[(seat * [5, 3, 7][k] + n * k) % list.length]).join(' ');
        return { seat, party, c, name: c ? c.name : name, influence: c ? Math.ceil(c.influence / 4) : 1 + (seat * 13 + n * 3) % 5 };
      });
    });
  }

  /** How each seat would vote on a bill: 'aye', 'nay' or 'abstain'. `swayed` have been won over, and
   *  `moods` is how many more or fewer of a party favor every bill. */
  function votesOn(bill, seats, swayed = [], moods = {}) {
    const votes = [];
    const salt = bill.salt || 1 + content.bills.indexOf(bill);
    const place = ({ seat }) => ((seat + 7) * 389 * salt + seat * 151) % 1009; // scattered, but always the same
    for (const party of new Set(seats.map((s) => s.party))) {
      const own = seats.filter((s) => s.party === party).sort((a, b) => place(a) - place(b) || a.seat - b.seat);
      const [aye, abstain] = bill.rates[party.id].map((rate) => Math.round(own.length * rate));
      const willing = aye + (moods[party.id] || 0);
      own.forEach(({ seat }, i) => { votes[seat] = i < willing ? 'aye' : i < aye + abstain ? 'abstain' : 'nay'; });
    }
    for (const seat of swayed) votes[seat] = 'aye';
    return votes;
  }

  function tally(votes) {
    const count = { aye: 0, nay: 0, abstain: 0 };
    for (const v of votes) count[v] += 1;
    return count;
  }

  Object.assign(window.EMPIRE_SENATE, { RULES, roll, seatsOf, votesOn, tally });
})();

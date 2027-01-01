/*
 * How nations stand with each other: at war, in the same coalition, or neutral.
 * All of it follows from the season, in data/diplomacy.js and data/officers.js.
 */
(() => {
  const { CONTENT, game, nations, nationNamed } = window.GAME;

  /** The wars between nations that are going on: { name, one, others }. `one` fights all the others. */
  const warsNow = () => CONTENT.officers.fronts.filter((f) => !f.rising && f.sides.length > 1 && f.from <= game.turn && (f.to === null || game.turn <= f.to))
    .map((f) => ({ name: f.name, one: nationNamed(f.sides[0]), others: f.sides.slice(1).map(nationNamed) }));
  let known = { turn: -1, wars: [] };
  const wars = () => {
    if (known.turn !== game.turn) known = { turn: game.turn, wars: warsNow() };
    return known.wars;
  };
  const atWar = (a, b) => a !== b && wars().some((w) => (w.one === a && w.others.includes(b)) || (w.one === b && w.others.includes(a)));
  const enemiesOf = (nation) => nations.filter((n) => atWar(n, nation));

  const coalitions = CONTENT.diplomacy.coalitions.map((c) => ({ ...c, head: nationNamed(c.head) }));
  /** Everybody in a coalition now, its head first. */
  const membersOf = (c) => [c.head, ...nations.filter((n) => {
    const time = c.members[n.id];
    return time && time[0] <= game.turn && (time[1] === null || game.turn < time[1]);
  })];
  const coalitionOf = (nation) => coalitions.find((c) => membersOf(c).includes(nation)) || null;

  /** How two nations stand: 'war', 'coalition' or 'neutral'. */
  function relationOf(a, b) {
    if (atWar(a, b)) return 'war';
    return coalitionOf(a) && coalitionOf(a) === coalitionOf(b) ? 'coalition' : 'neutral';
  }
  /** Friends let each other's armies through: those of one coalition, or with an enemy in common. */
  const allied = (a, b) => a !== b && !atWar(a, b) && (relationOf(a, b) === 'coalition' || enemiesOf(a).some((n) => atWar(n, b)));

  Object.assign(window.GAME, { wars, atWar, enemiesOf, coalitions, membersOf, coalitionOf, relationOf, allied });
})();

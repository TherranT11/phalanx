/*
 * What the events of each year have left behind, and how it bears on everything else.
 * `game.annals` has:
 *   done      ids of the events that have come up, whether or not they happened
 *   showing   for the player to read: { id, lines, choosing }, `choosing` while a decision waits
 *   law       the id of a law the Senate must vote on before the turn ends
 *   war       { tribe, since }, the great war that only taking the enemy's city can end
 *   missions  armies with orders of their own: { army, kind, … }. `raid` goes to a city and turns
 *             for home, `home` is on its way there, `advance` nears Rome a stage at a time, and
 *             `hunt` seeks an army to fight
 *   untaxed   by province, the turn it can next be taxed
 *   omen      whether an unanswered omen hangs over the next attack
 *   edge      the turn until which armies fight better in the great war
 *   plague    the turn until which soldiers cost more
 *   colony    { city, since, guards }, `guards` being the turn it can next stop a raid
 * What the events do is in game/year-events.js.
 */
(() => {
  const { COURT, game } = window.PHALANX;
  const { RULES, content } = window.EMPIRE_ANNALS;

  const NOTHING_YET = {
    done: [], showing: [], law: null, war: null, missions: [], untaxed: {}, omen: false, edge: 0, plague: 0, colony: null
  };

  function loadAnnals(saved) {
    game.annals = { ...JSON.parse(JSON.stringify(NOTHING_YET)), ...saved };
  }

  /** Whether they happen to this power. */
  const hasAnnals = (power) => Boolean(content) && power?.id === content.power;

  const missionOf = (a) => game.annals.missions.find((m) => m.army === a.id) || null;
  /** An army come to plunder or to fight, whatever relations say. Anyone may attack it. */
  const isRaiding = (a) => Boolean(missionOf(a));

  /** Whether a power is in a war with a people that no envoy can end. */
  const inGreatWar = (tribe, power) => hasAnnals(power) && game.annals.war?.tribe === tribe.id;

  const canBeTaxed = (v) => (game.annals.untaxed[v.name] || 0) <= game.turn;

  const plagueCost = (power) => (hasAnnals(power) && game.annals.plague > game.turn ? RULES.plague.cost : 0);
  const legionCost = (power) => COURT.RULES.legionCost + plagueCost(power);
  const cohortsCost = (power) => COURT.RULES.cohortsCost + plagueCost(power);

  /** What the events add to each side's Strength in a battle: { attacker: [{ n, why }], defender }. */
  function edgesFor(attacker, defender) {
    const { omen, edge } = game.annals;
    const fighting = (a, foe) => (hasAnnals(a.power) && edge > game.turn && foe.power.id === 'samnites' ? [{ n: RULES.breakthrough, why: 'Aquilonia' }] : []);
    return {
      attacker: [...(omen && hasAnnals(attacker.power) ? [{ n: RULES.omen.strength, why: 'ill omens' }] : []), ...fighting(attacker, defender)],
      defender: fighting(defender, attacker)
    };
  }

  Object.assign(window.PHALANX, {
    loadAnnals, hasAnnals, missionOf, isRaiding, inGreatWar, canBeTaxed, legionCost, cohortsCost, edgesFor
  });
})();

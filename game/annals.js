/*
 * What the events of each year have left behind, and how it bears on everything else.
 * `game.annals` has:
 *   done      ids of the events that have come up, whether or not they happened
 *   showing   for the player to read: { id, lines, choosing }, `choosing` while a decision waits
 *   law       the id of a law the Senate must vote on before the turn ends
 *   wars      [{ tribe, since, home, waits }], those no envoy can end; `home` is where an army that came by
 *             sea belongs, and `waits` the turn it first leaves its base
 *   missions  armies with orders of their own: { army, kind, … }. `raid` goes to a city and turns
 *             for home, `home` is on its way there, `advance` nears Rome a stage at a time, and
 *             `hunt` seeks an army to fight, and `name` says which event it is of
 *   untaxed   by province, the turn it can next be taxed
 *   omen      whether an unanswered omen hangs over the next attack
 *   edge      the turn until which armies fight better in the great war
 *   plague    the turn until which soldiers cost more
 *   push      { tribe, until }, the people Rome is pressing, or null
 *   watch     { province, was, next }: its Unrest a turn ago, and when patrols can next lower it, or null
 *   debt      { province, turn }: where an empty treasury will be felt, and when, or null
 *   dark      whether the next harvest will be poor
 *   fines     names of provinces whose estates owe more when next taxed
 *   secession years since the people left the city, counting this one, or 0: they stay away until a law is passed
 *   ultimatum { tribe, turn }: who goes to war then unless bribed, or null
 *   shock     the turn in which losing a battle costs more
 *   colony    { city, since, guards }, `guards` being the turn it can next stop a raid
 * What the events do is in game/year-events.js.
 */
(() => {
  const { COURT, game, provinceAt, TRIBES } = window.PHALANX;
  const { RULES, content } = window.EMPIRE_ANNALS;

  const NOTHING_YET = {
    done: [], showing: [], law: null, wars: [], missions: [], untaxed: {}, omen: false, edge: 0, plague: 0, colony: null,
    push: null, watch: null, debt: null, dark: false, fines: [], secession: 0, ultimatum: null, shock: null
  };

  function loadAnnals(saved) {
    const { war, ...rest } = saved || {}; // there was once only the one
    game.annals = { ...JSON.parse(JSON.stringify(NOTHING_YET)), ...(war && { wars: [war] }), ...rest };
  }

  /** Whether they happen to this power. */
  const hasAnnals = (power) => Boolean(content) && power?.id === content.power;

  const missionOf = (a) => game.annals.missions.find((m) => m.army === a.id) || null;
  /** An army come to plunder or to fight, whatever relations say. Anyone may attack it. */
  const isRaiding = (a) => Boolean(missionOf(a));

  /** Whether a power is in a war with a people that no envoy can end. */
  const inGreatWar = (tribe, power) => hasAnnals(power) && game.annals.wars.some((w) => w.tribe === tribe.id);
  /** What would end a war there is no talking out of, in words. */
  const endOfWar = (tribe) => {
    const great = game.annals.wars.some((w) => w.tribe === tribe.id) && RULES.wars[tribe.id];
    if (tribe.breakaway || (great && !great.base)) return 'This war can only end in ' + tribe.seat[0] + '.';
    return 'This war only ends when their army is destroyed, or ' + (great?.base || tribe.seat[0]) + ' is taken.';
  };
  /** Whether a people will go to war with a power unless it is bribed. */
  const isThreatening = (tribe, power) => hasAnnals(power) && game.annals.ultimatum?.tribe === tribe.id;

  /** Whether the Senate has sent a power's armies against a people, so that attacking it unannounced is no disgrace. */
  const isPressing = (tribe, power) => hasAnnals(power) && game.annals.push?.tribe === tribe.id && game.annals.push.until > game.turn;

  /** Wealth the estates of a province owe on top of their tax, once. */
  const finesDue = (v) => (game.annals.fines.includes(v.name) ? v.estates * RULES.fines : 0);
  function finesPaid(v) { game.annals.fines = game.annals.fines.filter((name) => name !== v.name); }

  /** How much less grain a farm brings in at the coming harvest. */
  const blightOn = (farm) => (game.annals.dark && hasAnnals(farm.province.power) && RULES.dark.near.includes(farm.province.name) ? RULES.dark.grain : 0);

  const canBeTaxed = (v) => (game.annals.untaxed[v.name] || 0) <= game.turn;

  const plagueCost = (power) => (hasAnnals(power) && game.annals.plague > game.turn ? RULES.plague.cost : 0);
  const legionCost = (power) => COURT.RULES.legionCost + plagueCost(power);
  const cohortsCost = (power) => COURT.RULES.cohortsCost + plagueCost(power);

  /** What the events add to each side's Strength in a battle: { attacker: [{ n, why }], defender }. */
  function edgesFor(attacker, defender) {
    const { omen, edge, push, wars } = game.annals;
    const fighting = (a, foe) => [
      ...(hasAnnals(a.power) && edge > game.turn && foe.power.id === 'samnites' ? [{ n: RULES.breakthrough, why: 'Aquilonia' }] : []),
      ...(RULES.wars[a.power.id]?.phalanx && wars.some((w) => w.tribe === a.power.id) ? [{ n: RULES.wars[a.power.id].phalanx, why: 'phalanx' }] : [])
    ];
    const pressing = () => {
      if (!push || push.until <= game.turn || !hasAnnals(attacker.power)) return false;
      const place = provinceAt(defender);
      const people = TRIBES.find((t) => t.id === push.tribe);
      return defender.power === people || place?.power === people || people.relations[attacker.power.id].near.includes(place?.name);
    };
    return {
      attacker: [...(omen && hasAnnals(attacker.power) ? [{ n: RULES.omen.strength, why: 'ill omens' }] : []), ...(pressing() ? [{ n: RULES.push.strength, why: 'Sabine push' }] : []), ...fighting(attacker, defender)],
      defender: fighting(defender, attacker)
    };
  }

  Object.assign(window.PHALANX, {
    loadAnnals, hasAnnals, missionOf, isRaiding, inGreatWar, endOfWar, isThreatening, isPressing, finesDue, finesPaid, blightOn, canBeTaxed, legionCost, cohortsCost, edgesFor
  });
})();

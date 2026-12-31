/*
 * Which armies the computer sends against rebels, and against provinces that have broken
 * away. The nearest that stands a fair chance goes; the rest stay where they are.
 */
(() => {
  const {
    UNREST, BATTLE, DIPLOMACY, CAMPAIGN, TRIBES, game, provinceNamed, provinceAt, ground, rebelsIn, invaderIn, hasCommand, obeysYou,
    levelOf, courierTo, standingRoomNear, territories, hasAnnals, atTheGates, capitalOf, isToTheEnd
  } = window.PHALANX;

  const FAIR = 0.9;    // of the enemy's strength, which cards can make up for
  const MEANWHILE = 4; // legions rebels are likely to gain before help from elsewhere arrives

  /** In the great war of the year's events, the enemy's land is to be taken as well. */
  function greatWar(power) {
    if (!hasAnnals(power)) return [];
    return game.annals.wars.map(({ tribe }) => ({
      v: territories.find((t) => t.power.id === (window.EMPIRE_ANNALS.RULES.wars[tribe].hosts || tribe)),
      foe: game.armies.find((a) => a.power.id === tribe) || null
    }));
  }

  /** In a war to the end somebody has to stay by the player's capital, fit to face the strongest host that could come. */
  function garrison(power) {
    if (power !== game.player || atTheGates(power).length) return [];
    const [against] = game.armies.filter((a) => isToTheEnd(a.power, power) && !a.power.breakaway).sort((a, b) => b.men - a.men);
    return against ? [{ v: capitalOf(power), foe: null, against }] : [];
  }

  /** Everything a power has to put right: { v, foe }, where foe is null if only the city is left to take or hold. */
  const troubles = (power) => [
    // While the capital is being lost, everyone goes, whatever the odds
    ...atTheGates(power).map((foe) => ({ v: capitalOf(power), foe, last: power === game.player && Boolean(game.siege) })),
    ...game.armies.filter((a) => a.rising?.power === power).map((foe) => ({ v: foe.rising, foe })),
    ...TRIBES.filter((t) => t.breakaway?.from === power.id && (!power.playable || levelOf(t, power) === DIPLOMACY.WAR))
      .map((t) => provinceNamed(t.breakaway.province))
      .map((v) => ({ v, foe: game.armies.find((a) => a.power === v.power && provinceAt(a) === v) || null })),
    ...greatWar(power),
    ...garrison(power)
  ];

  /** Whether an army stands a fair chance against rebels, or has nobody to fight. */
  function isFit(a, { v, foe: enemy, against, last }) {
    const foe = enemy || against;
    if (!foe || last) return true;
    const legions = foe.rising ? UNREST.swell(foe.legions, provinceAt(a) === v ? 1 : MEANWHILE) : foe.legions;
    const strength = (men) => BATTLE.strengthOf({ men });
    return strength(a.men) >= FAIR * strength(legions * CAMPAIGN.menPerLegion);
  }

  /** Armies the computer can send: those with a commander that are not the player's to order. */
  const free = (power) => game.armies.filter((a) => a.power === power && hasCommand(a) && !obeysYou(a));

  /** Where each army of the computer's should go, as a Map of army -> { foe, city }. */
  function planRelief() {
    const plan = new Map();
    for (const power of CAMPAIGN.powers) {
      for (const trouble of troubles(power)) {
        const { v, foe } = trouble;
        const city = foe ? null : standingRoomNear(v.capital);
        const goal = foe || city;
        const far = (a) => Math.hypot(a.x - goal.x, a.y - goal.y);
        const onIt = (a) => Boolean(foe) && (a.target === foe || courierTo(a)?.order.target === foe.id);
        const fit = free(power).filter((a) => {
          const here = provinceAt(a);
          const busy = here && here !== v && here.power === power && (rebelsIn(here) || invaderIn(here));
          return !plan.has(a) && !busy && isFit(a, trouble);
        }).sort((a, b) => onIt(b) - onIt(a) || far(a) - far(b));
        // All that are there already join in; failing that one comes from elsewhere
        const there = fit.filter((a) => provinceAt(a) === v);
        const able = there.length && !trouble.last ? there : fit.filter((a) => ground.findRoute(a, goal));
        for (const a of there.length || trouble.last ? able : able.slice(0, 1)) plan.set(a, { foe, city });
      }
    }
    return plan;
  }

  /** Whether a power has rebels to fight, or a province to win back, that none of its armies is fit to. */
  const isOverwhelmed = (power) => troubles(power).some((t) => !game.armies.some((a) => a.power === power && hasCommand(a) && isFit(a, t)));

  /** Its strongest army, or null. */
  const mainArmy = (power) => free(power).sort((a, b) => b.men - a.men)[0] || null;

  Object.assign(window.PHALANX, { planRelief, isOverwhelmed, mainArmy });
})();

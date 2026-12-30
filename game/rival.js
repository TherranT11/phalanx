/*
 * How the other emperor uses the same actions as the player. Each turn, with
 * whatever slots and Wealth there are, in this order:
 *   1. Patronage: fill empty posts, those that lead armies first.
 *   2. Raise Legions: against rebels, in restless provinces, or to match the player.
 *   3. Donative: when Morale is low.
 *   4. Train Army: when short of battle cards.
 * If he is under 18, his regent does it for him.
 */
(() => {
  const {
    BATTLE, COURT, PEOPLE, CAMPAIGN, SUPPLY, game, holderOf, rulerOf, freeSlots, canAct, cardsToDraw, rebelsIn, isGuarded, placeOrder, vacancies,
    canHold, newLegates, provincesOf, armiesIn, newArmyId, pending
  } = window.PHALANX;

  const PLAN = {
    lowMorale: 10,      // a donative is worth it below this
    goodMorale: 15,     // and aims for this
    reserve: 6,         // Wealth kept back, except when rebels are in the field
    restless: 2         // Unrest at which a province needs a garrison
  };

  // Who an emperor would rather have after him: his own family, then a boy, which
  // leaves grown men free to lead armies, then the influential
  const KIN = { Child: 200, Sibling: 100 };
  const URGENCY = ['legate', 'magister', 'heir', 'governor', 'prefect', 'aerarii', 'domina'];

  /** The best person without a title for the most urgent empty post, or null. */
  function appointment(c) {
    const emperor = holderOf('emperor', c.power);
    const promised = pending().flatMap((o) => [o.to, o.legate]);
    const idle = game.characters.filter((o) => o.power === c.power && !o.office && !promised.includes(o.id));
    const posts = vacancies(c.power).sort((a, b) => URGENCY.indexOf(a.office) - URGENCY.indexOf(b.office));
    for (const post of posts) {
      const by = PEOPLE.OFFICES.find((o) => o.id === post.office).by || 'influence';
      const kin = (o) => (post.office !== 'heir' ? 0
        : (KIN[emperor.relationships.find(([id]) => id === o.id)?.[1]] || 0) + (canAct(o) ? 0 : 50));
      const [best] = idle.filter((o) => canHold(o, post)).sort((a, b) => kin(b) + b[by] - kin(a) - a[by]);
      if (best) return { kind: 'patronage', cost: 0, to: best.id, was: null, ...post };
    }
    return null;
  }

  const legionsOf = (power) => game.armies.filter((a) => a.power === power).reduce((n, a) => n + a.legions, 0) +
    pending().filter((o) => o.kind === 'raise' && provincesOf(power).some((v) => v.name === o.province)).length;

  /** A legion where it is most needed, or null if none is, or none can be paid for. */
  function levy(c) {
    const { power } = c;
    const own = provincesOf(power);
    const wealth = game.treasury[power.id];
    const beingRaised = (v) => pending().some((o) => o.kind === 'raise' && o.province === v.name);
    const danger = (v) => (rebelsIn(v) ? 100 : 0) + (!isGuarded(v) && v.unrest >= PLAN.restless ? v.unrest : 0);
    const [worst] = own.filter((v) => danger(v) && !beingRaised(v)).sort((a, b) => danger(b) - danger(a));
    const spare = (v) => v.store - SUPPLY.provinceNeed(v);
    const [fullest] = own.filter((v) => armiesIn(v).length).sort((a, b) => spare(b) - spare(a));
    const outnumbered = legionsOf(power) < Math.min(legionsOf(game.player), power.legions);
    const v = worst || (outnumbered && fullest && spare(fullest) > 0 ? fullest : null);
    if (!v || wealth < COURT.RULES.legionCost + (rebelsIn(v) ? 0 : PLAN.reserve)) return null;

    const order = { kind: 'raise', cost: COURT.RULES.legionCost, province: v.name, army: null, name: null, legate: null };
    const [army] = armiesIn(v);
    if (army) return { ...order, army: army.id };
    const [legate] = newLegates(power).sort((a, b) => b.command - a.command);
    if (!legate) return null; // an army nobody can command is no use
    const taken = [...game.armies, ...pending()].map((o) => o.name);
    const name = ['Army of ', 'New Army of ', 'Second Army of '].map((s) => s + v.name).find((n) => !taken.includes(n));
    return name ? { ...order, army: newArmyId(power), name, legate: legate.id } : null;
  }

  function donative(c) {
    const { morale } = game.sides[c.power.id];
    if (morale >= PLAN.lowMorale) return null;
    const { wealthPerMorale } = COURT.RULES;
    const points = Math.min(PLAN.goodMorale - morale, Math.floor(game.treasury[c.power.id] / wealthPerMorale));
    return points > 0 && !c.orders.some((o) => o.kind === 'donative')
      ? { kind: 'donative', cost: points * wealthPerMorale } : null;
  }

  function training(c) {
    const { wealthPerCard } = COURT.RULES;
    const missing = BATTLE.RULES.hand - game.sides[c.power.id].hand.length;
    const cards = Math.min(missing, cardsToDraw(c.power),
      Math.floor((game.treasury[c.power.id] - PLAN.reserve) / wealthPerCard));
    return cards > 0 && !c.orders.some((o) => o.kind === 'train') ? { kind: 'train', cost: cards * wealthPerCard } : null;
  }

  /** Give orders for every emperor but the player's. Call as a turn begins. */
  function rivalsAct() {
    for (const power of CAMPAIGN.powers.filter((p) => p.playable && p !== game.player)) {
      const c = rulerOf(power);
      while (c && freeSlots(c)) {
        const order = appointment(c) || levy(c) || donative(c) || training(c);
        if (!order || placeOrder(c, order)) break;
      }
    }
  }

  Object.assign(window.PHALANX, { rivalsAct });
})();

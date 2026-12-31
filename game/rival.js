/*
 * How everyone but the player and their family uses the same actions: the other
 * faction, and the rest of the player's own. Each turn a ruler, with
 * whatever slots and Wealth there are, in this order:
 *   1. Patronage: fill empty posts, those that lead armies first.
 *   2. Raise Legions: against rebels, in restless provinces, or to match the other faction.
 *   3. Donative: when Morale is low.
 *   4. Train Army: when short of battle cards. His generals do the same.
 * Governors tax quiet provinces, build estates and sometimes skim, and the
 * Praefectus Aerarii collects from the richest. In the Republic the Quaestor, Censor
 * and Aedile do that work for every province.
 * If he is under 18, his regent does it for him.
 */
(() => {
  const {
    BATTLE, COURT, PEOPLE, SUPPLY, EMPIRES, game, isOwn, holderOf, rulersOf, mayOrder, isTaxed, freeSlots, canAct, cardsToDraw, cardsOf, bribable, askPrice, levelOf, taxOf, roomForWork, governorOf, rebelsIn, isGuarded, placeOrder, vacancies,
    canHold, newLegates, provincesOf, provinceAt, armiesIn, newArmyId, pending, isOverwhelmed, mainArmy
  } = window.PHALANX;

  const PLAN = {
    lowMorale: 10,      // a donative is worth it below this
    goodMorale: 15,     // and aims for this
    reserve: 6,         // Wealth kept back, except to match rebels
    collect: 3,         // provincial Wealth worth asking for
    enough: 150,        // imperial Wealth at which nothing is asked of the provinces
    provinceKeeps: 50,  // provincial Wealth at which a governor stops taxing
    estates: 3,         // built before saving for farms
    skimOdds: 1 / 3,    // how often a governor helps himself
    bribeOdds: 0.25,    // how often he offers one, if there is anyone to bribe
    mostBribe: 12,
    restless: 2         // Unrest at which a province needs a garrison
  };

  // Who an emperor would rather have after him: his own family, then a boy, which
  // leaves grown men free to lead armies, then the influential
  const KIN = { Child: 200, Sibling: 100 };
  const rivalOf = (power) => EMPIRES.find((p) => p !== power);
  const URGENCY = ['legate', 'magister', 'heir', 'governor', 'aerarii', 'aedile', 'censor', 'prefect', 'domina'];

  /** The best person without a title for the most urgent empty post, or null. */
  function appointment(c) {
    if (PEOPLE.IS_REPUBLIC) return null; // see fillPosts in game/titles.js
    const emperor = holderOf('emperor', c.power);
    const promised = pending().flatMap((o) => [o.to, o.legate]);
    const idle = game.characters.filter((o) => o.power === c.power && (!o.office || o.office === 'proconsul') && !promised.includes(o.id));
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
    // Against rebels no army is fit to face, its strongest is built up, not a lone legion raised
    const main = isOverwhelmed(power) && mainArmy(power);
    const base = main && provinceAt(main);
    if (base && base.power === power && !beingRaised(base) && wealth >= COURT.RULES.legionCost) {
      return { kind: 'raise', cost: COURT.RULES.legionCost, province: base.name, army: main.id, name: null, legate: null };
    }
    const danger = (v) => (!rebelsIn(v) && !isGuarded(v) && v.unrest >= PLAN.restless ? v.unrest : 0);
    const [worst] = own.filter((v) => danger(v) && !beingRaised(v)).sort((a, b) => danger(b) - danger(a));
    const spare = (v) => v.store - SUPPLY.provinceNeed(v);
    const [fullest] = own.filter((v) => armiesIn(v).length).sort((a, b) => spare(b) - spare(a));
    const outnumbered = legionsOf(power) < Math.min(legionsOf(rivalOf(power)), power.legions);
    const v = worst || (outnumbered && fullest && spare(fullest) > 0 ? fullest : null);
    if (!v || wealth < COURT.RULES.legionCost + PLAN.reserve) return null;

    const order = { kind: 'raise', cost: COURT.RULES.legionCost, province: v.name, army: null, name: null, legate: null };
    const [army] = armiesIn(v);
    if (army) return { ...order, army: army.id };
    const [legate] = newLegates(power).sort((a, b) => b.command - a.command);
    if (!legate) return null; // an army nobody can command is no use
    const taken = [...game.armies, ...pending()].map((o) => o.name);
    const name = ['Army of ', 'New Army of ', 'Second Army of '].map((s) => s + v.name).find((n) => !taken.includes(n));
    return name ? { ...order, army: newArmyId(power), name, legate: legate.id } : null;
  }

  /** A side's Morale once every order already given for it is carried out. */
  const moraleToCome = (power) => game.sides[power.id].morale + game.characters.filter((c) => c.power === power).flatMap((c) => c.orders)
    .reduce((n, o) => n + (o.kind === 'donative' ? o.cost / COURT.RULES.wealthPerMorale : o.kind === 'cohorts' && o.gain === 'morale' ? 1 : 0), 0);

  function donative(c) {
    const morale = moraleToCome(c.power);
    if (morale >= PLAN.lowMorale) return null;
    const { wealthPerMorale } = COURT.RULES;
    const points = Math.min(PLAN.goodMorale - morale, Math.floor(game.treasury[c.power.id] / wealthPerMorale));
    return points > 0 && !c.orders.some((o) => o.kind === 'donative')
      ? { kind: 'donative', cost: points * wealthPerMorale } : null;
  }

  function training(c) {
    const { wealthPerCard } = COURT.RULES;
    const missing = BATTLE.RULES.hand - cardsOf(c).hand.length;
    const cards = Math.min(missing, cardsToDraw(c),
      Math.floor((game.treasury[c.power.id] - PLAN.reserve) / wealthPerCard));
    return cards > 0 && !c.orders.some((o) => o.kind === 'train') ? { kind: 'train', cost: cards * wealthPerCard } : null;
  }

  /** A Legate's cheaper training: for Morale if it is low, or for the one card he is short of. */
  function cohorts(c) {
    const cost = COURT.RULES.cohortsCost;
    if (!mayOrder(c, 'cohorts') || game.treasury[c.power.id] - PLAN.reserve < cost) return null;
    const gain = moraleToCome(c.power) < PLAN.lowMorale ? 'morale'
      : cardsToDraw(c) >= 1 && cardsOf(c).hand.length === BATTLE.RULES.hand - 1 ? 'card' : null;
    return gain && { kind: 'cohorts', cost, gain };
  }

  /** Buy off a people at war with him or raiding, if the price is right. */
  function bribe(c) {
    const [tribe] = bribable(c.power).filter((t) => !t.breakaway).sort((a, b) => levelOf(a, c.power) - levelOf(b, c.power));
    if (!tribe || Math.random() >= PLAN.bribeOdds) return null;
    const cost = askPrice(tribe, c.power);
    const spare = game.treasury[c.power.id] - PLAN.reserve;
    return cost <= Math.min(spare, PLAN.mostBribe) ? { kind: 'bribe', cost, tribe: tribe.id } : null;
  }

  /** Build something in one of the provinces in someone's care, the richest first. */
  function build(c, inCare) {
    const { works } = COURT.RULES;
    for (const v of inCare.slice().sort((a, b) => b.treasury - a.treasury)) {
      const work = v.estates < PLAN.estates ? 'estate' : roomForWork(v, 'farm') > 0 ? 'farm' : 'monument';
      if (v.treasury < works[work].cost) continue;
      placeOrder(c, { kind: 'develop', cost: works[work].cost, province: v.name, work });
      return;
    }
  }

  /** Tax whichever of them can best bear it. */
  function levyTax(c, inCare) {
    const [v] = inCare.filter((o) => !o.unrest && taxOf(o) >= 1 && !isTaxed(o.name) && o.treasury < PLAN.provinceKeeps &&
      o.store >= SUPPLY.provinceNeed(o)).sort((a, b) => taxOf(b) - taxOf(a));
    if (!v) return;
    const amount = taxOf(v);
    const skim = Math.random() < PLAN.skimOdds ? 1 + Math.floor(Math.random() * Math.min(COURT.RULES.mostSkimmed, amount)) : 0;
    placeOrder(c, { kind: 'tax', cost: 0, province: v.name, amount, skim });
  }

  function collect(c) {
    if (game.treasury[c.power.id] >= PLAN.enough) return;
    const asked = (v) => pending().some((o) => o.kind === 'remit' && o.provinces.includes(v.name)); // by another Quaestor
    const rich = provincesOf(c.power).filter((v) => (!PEOPLE.HAS_GOVERNORS || governorOf(v)) && v.treasury >= PLAN.collect && !asked(v))
      .sort((a, b) => b.treasury - a.treasury).slice(0, COURT.RULES.mostRemitted);
    if (rich.length) placeOrder(c, { kind: 'remit', cost: 0, provinces: rich.map((v) => v.name) });
  }

  /** Give orders for everyone in the two factions but the player's own. Call as a turn begins. */
  function rivalsAct() {
    for (const power of EMPIRES) {
      const rulers = rulersOf(power);
      for (const c of rulers.filter((o) => !isOwn(o))) {
        while (freeSlots(c)) {
          const order = appointment(c) || levy(c) || donative(c) || training(c) || bribe(c);
          if (!order || placeOrder(c, order)) break;
        }
      }
      for (const c of game.characters.filter((o) => o.power === power && !rulers.includes(o) && !isOwn(o) && canAct(o))) {
        const inCare = c.province ? [c.province] : provincesOf(power);
        if (mayOrder(c, 'remit')) collect(c);
        if (mayOrder(c, 'develop')) build(c, inCare);
        if (mayOrder(c, 'tax')) levyTax(c, inCare);
        const drill = cohorts(c) || (mayOrder(c, 'train') && training(c));
        if (drill) placeOrder(c, drill);
      }
    }
  }

  Object.assign(window.PHALANX, { rivalsAct });
})();

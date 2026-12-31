/*
 * Governing a province: taxes, building, and answering the Praefectus Aerarii.
 * Each province has a treasury of its own. The numbers are in rules/court.js.
 *
 *   { kind: 'tax', cost, province, amount, skim }     skim goes to the governor
 *   { kind: 'develop', cost, province, work }         cost is met by the province
 *   { kind: 'remit', cost, provinces }                names of up to three
 */
(() => {
  const {
    COURT, PEOPLE, game, changed, isOwn, provinces, farms, farmsOf, provinceAt, ground, rebelsIn, governorOf, remember, canBeTaxed, finesDue, finesPaid
  } = window.PHALANX;

  const { RULES } = COURT;
  const provinceNamed = (name) => provinces.find((v) => v.name === name) || null;

  /** Wealth a province would yield if taxed now. */
  const taxOf = (v) => (rebelsIn(v) || !canBeTaxed(v) ? 0 : COURT.tax({ farms: farmsOf(v).length, unrest: v.unrest, estates: v.estates }) + finesDue(v));

  // --- Building -----------------------------------------------------------------

  const builtFarms = (v) => farmsOf(v).filter((f) => f.built);
  const ordered = (v, kind, work) => game.characters.flatMap((c) => c.orders)
    .filter((o) => o.kind === kind && o.province === v.name && o.work === work).length;
  /** How many more of a work a province has room for. */
  const roomForWork = (v, work) => {
    const most = RULES.works[work].most ?? Infinity;
    const has = { farm: builtFarms(v).length, estate: v.estates, monument: v.monuments }[work];
    return most - has - ordered(v, 'develop', work);
  };

  function addFarm(v, { x, y }) {
    const n = farmsOf(v).length;
    farms.push({ id: v.name + '-' + n, province: v, stripped: false, built: true, x, y });
  }

  /** Open ground in a province, clear of its cities and other farms. */
  function siteFor(v) {
    const landmarks = [...farmsOf(v), ...v.cities];
    for (const gap of [24, 16, 9]) {
      for (let i = 0; i < 120; i++) {
        const near = landmarks[i % landmarks.length];
        const angle = Math.random() * Math.PI * 2;
        const d = gap + Math.random() * 45;
        const p = { x: near.x + Math.cos(angle) * d, y: near.y + Math.sin(angle) * d };
        const clear = [...farms, ...v.cities].every((o) => Math.hypot(o.x - p.x, o.y - p.y) >= gap);
        if (clear && provinceAt(p) === v && !ground.problemAt(p)) return p;
      }
    }
    return v.capital;
  }

  // --- Carrying orders out ------------------------------------------------------

  /** Returns a line of news. Skimming is recorded, and never reported. */
  function carryOutTax(c, { province, amount, skim }) {
    const v = provinceNamed(province);
    if (finesDue(v) && amount >= taxOf(v)) finesPaid(v); // not if it was ordered before they were owed
    v.treasury += amount - skim;
    v.taxed = true; // its people hold it against you when the season ends
    if (skim) {
      c.wealth += skim;
      game.skims.push({ turn: game.turn, who: c.id, province, amount: skim });
    }
    remember(c, 'Taxed ' + province + ' for ' + amount + ' Wealth' + (skim && isOwn(c) ? ', and kept ' + skim : '') + '.');
    return c.name + ' taxes ' + province + '. Its treasury receives ' + (amount - skim) + ' Wealth, and Unrest grows.';
  }

  function carryOutWork(c, { province, work }) {
    const v = provinceNamed(province);
    if (work === 'farm') addFarm(v, siteFor(v));
    if (work === 'estate') v.estates += 1;
    if (work === 'monument') {
      v.monuments += 1;
      c.influence = Math.min(PEOPLE.MOST_INFLUENCE, c.influence + 1);
    }
    remember(c, 'Built ' + RULES.works[work].name + ' in ' + province + '.');
    return c.name + ' has built ' + RULES.works[work].name + ' in ' + province + '.';
  }

  /** Ask each governor for taxes. The player answers for themselves and their family.
   *  In the Republic there are none to ask, and all of it comes. */
  function carryOutRemit(c, order) {
    if (!PEOPLE.HAS_GOVERNORS) {
      const sum = order.provinces.reduce((n, name) => n + send(provinceNamed(name), Infinity), 0);
      remember(c, 'Brought ' + sum + ' Wealth to the treasury from ' + order.provinces.join(', ') + '.');
      return c.name + ' brings ' + sum + ' Wealth to the treasury from ' + order.provinces.join(', ') + '.';
    }
    remember(c, 'Asked for the taxes of ' + order.provinces.join(', ') + '.');
    for (const name of order.provinces) {
      const v = provinceNamed(name);
      if (!governorOf(v)) continue;
      if (isOwn(governorOf(v))) game.requests.push({ province: name, from: c.id });
      else remember(governorOf(v), 'Sent ' + send(v, Math.round(v.treasury * (0.5 + Math.random() * 0.5))) + ' Wealth from ' + name + ' to the treasury.');
    }
    return null;
  }

  function send(v, amount) {
    const sent = Math.max(0, Math.min(v.treasury, amount));
    v.treasury -= sent;
    game.treasury[v.power.id] += sent;
    return sent;
  }

  /** The next request a governor of the player's must answer, or null. */
  function nextRequest() {
    game.requests = game.requests.filter((r) => { const c = governorOf(provinceNamed(r.province)); return c && isOwn(c); });
    return game.requests[0] || null;
  }

  function answerRequest(request, amount) {
    const v = provinceNamed(request.province);
    remember(governorOf(v), 'Sent ' + send(v, amount) + ' Wealth from ' + v.name + ' to the treasury.');
    game.requests = game.requests.filter((r) => r !== request);
    changed();
  }

  // --- Saving ------------------------------------------------------------------

  const saveWorks = () => provinces.map((v) => ({
    treasury: v.treasury, estates: v.estates, monuments: v.monuments, farms: builtFarms(v).map(({ x, y }) => ({ x, y }))
  }));

  /** Set every province's works from a save, or clear them for a new game. */
  function loadWorks(saved) {
    for (let i = farms.length - 1; i >= 0; i--) if (farms[i].built) farms.splice(i, 1);
    provinces.forEach((v, i) => {
      const was = saved?.[i];
      Object.assign(v, {
        treasury: was?.treasury || 0, estates: was?.estates || 0, monuments: was?.monuments || 0, taxed: false
      });
      for (const p of was?.farms || []) addFarm(v, p);
    });
  }

  Object.assign(window.PHALANX, {
    provinceNamed, taxOf, roomForWork, carryOutTax, carryOutWork, carryOutRemit, nextRequest, answerRequest,
    saveWorks, loadWorks
  });
})();

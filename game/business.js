/*
 * What business owners can do: run what they own, build, trade, lend, and supply the army.
 */
(() => {
  const {
    CONTENT, game, cityNamed, keyOf, personByKey, legacyOf, peopleOf, careerOf, standingOf, fromLaws, assetId, assetsIn, assetsOf, setBuilt, levelOf, dateOf,
    RULES, addCareer, here, far, note, lucky, pay, gainLegacy
  } = window.GAME;
  const { farms, works, land } = CONTENT.assets;

  const begin = () => ({
    cargo: null, // { makes, base, from, loads, paid }
    loans: [], // { who, owes, due }
    favours: [], // people who never paid you back
    contract: null // the last turn it pays on
  });

  const isReady = (a) => (a.ready || 0) <= game.turn;
  const isHarvest = () => game.turn % 4 === 2;
  const earnings = (a) => RULES.earns[a.kind.id] + levelOf(a) - 1 + (a.kind.id === 'farm' && isHarvest() ? RULES.harvest : 0) + fromLaws(game.nation, 'earns');
  const working = () => assetsOf(game.you).filter((a) => RULES.earns[a.kind.id]);
  const hasTrade = () => !working().some((a) => !a.built);
  const TRADE = 'trade';

  /** Everything of yours that could be run: { id, name, city, earns, why } with `why` not, if it cannot be now. */
  function businesses() {
    const all = working().map((a) => ({
      id: assetId(a), name: a.name, city: a.city, earns: earnings(a), why: isReady(a) ? '' : 'Being built until ' + dateOf(a.ready)
    }));
    if (hasTrade()) all.unshift({ id: TRADE, name: 'your trade as ' + careerOf(game.you).toLowerCase(), city: game.you.home, earns: RULES.trade + fromLaws(game.nation, 'earns'), why: '' });
    for (const b of all) {
      if (b.city !== here()) b.why ||= 'You are not in ' + b.city.name;
      if (game.life.ran.includes(b.id)) b.why ||= 'Done for this season';
    }
    return all;
  }

  const costToExpand = (a) => RULES.expand * levelOf(a);
  const expandable = () => working().filter((a) => a.city === here() && isReady(a) && levelOf(a) < RULES.largest);

  const surname = () => game.you.name.split(',')[0].split(' ').at(-1);
  /** What you could build here: { kind, makes, name, cost }. */
  function buildable() {
    const city = here();
    const grown = (province, i) => (land[province.name].split(' | ')[i] || '').split(', ').filter(Boolean).map((t) => t.split(' @')[0]);
    const options = [];
    for (const [kind, names, i] of [['farm', farms, 0], ['manufactory', works, 1]]) {
      let goods = grown(city.province, i);
      if (!goods.length) goods = city.province.home.provinces.flatMap((v) => grown(v, i));
      for (const makes of new Set(goods)) if (!RULES.arms.includes(makes)) options.push({ kind, makes, name: surname() + '’s ' + names[makes] });
    }
    if (city.port) options.push({ kind: 'shipyard', makes: '', name: surname() + '’s Shipyard' });
    return options.filter((o) => !assetsIn(city).some((a) => a.name === o.name)).map((o) => ({ ...o, cost: RULES.build[o.kind] }));
  }

  const basePrice = (makes, kind) => RULES.goods[makes] || (kind === 'farm' ? 2 : 3);
  const made = (province) => province.cities.flatMap(assetsIn).filter((a) => a.makes && !a.built && !RULES.arms.includes(a.makes));
  /** What the port you are in sells: { makes, base, cost } for one load. Your own goods are cheaper. */
  function goodsHere() {
    const { province } = here();
    const mine = new Set(working().filter((a) => a.city.province === province && isReady(a)).map((a) => a.makes));
    const goods = new Map();
    for (const a of [...made(province), ...working().filter((w) => w.makes && w.city.province === province && isReady(w) && !RULES.arms.includes(w.makes))]) {
      const base = basePrice(a.makes, a.kind.id);
      goods.set(a.makes, { makes: a.makes, base, cost: base - (mine.has(a.makes) ? 1 : 0) });
    }
    return [...goods.values()];
  }
  /** What a port pays for each load you carry. Nobody pays much for what they make themselves. */
  function offerFor(cargo, city) {
    if (made(city.province).some((a) => a.makes === cargo.makes)) return Math.max(1, cargo.base - 1);
    return Math.round(cargo.base * (1 + Math.min(1, far(cityNamed(cargo.from), city) / RULES.doubleAt)));
  }

  const owing = (p) => game.life.loans?.find((l) => l.who === keyOf(p)) || null;
  const owesFavour = (p) => Boolean(game.life) && (Boolean(owing(p)) || game.life.favours?.includes(keyOf(p)));
  const borrowers = () => peopleOf(here()).filter((p) => p !== game.you && !owesFavour(p));

  const isInOffice = (p) => ['rulers', 'ministers', 'commanders'].includes(standingOf(p)) || careerOf(p).startsWith('Governor of');
  function bidChance() {
    const { chance: first, perLegacy, favour, most } = RULES.contract;
    const friend = game.nation.people.some((p) => isInOffice(p) && owesFavour(p));
    return Math.min(most, first + perLegacy * legacyOf(game.you) + (friend ? favour : 0));
  }
  /** Why you cannot bid here now, or ''. */
  function whyNoBid() {
    if (game.life.contract !== null) return 'You have a contract until ' + dateOf(game.life.contract) + '.';
    if (here().province.nation !== game.nation || !assetsIn(here()).some((a) => a.kind.id === 'capitol')) return 'Go to a Capitol Building in your own nation, such as the one in ' + game.you.home.province.capital.name + '.';
    return game.life.wealth < RULES.contract.bid ? 'You need ' + RULES.contract.bid + ' Wealth.' : '';
  }

  const doing = {
    run(id) {
      const b = businesses().find((o) => o.id === id && !o.why);
      if (!b) return '';
      game.life.ran.push(id);
      game.life.wealth += b.earns;
      return 'You run ' + b.name + '. +' + b.earns + ' Wealth.';
    },
    expand(asset) {
      const cost = costToExpand(asset);
      if (!expandable().includes(asset) || !pay(cost)) return '';
      const size = levelOf(asset) + 1;
      game.life.sizes[assetId(asset)] = size;
      return 'You expand ' + asset.name + ' to size ' + size + ' for ' + cost + ' Wealth.' + (size === RULES.largest ? gainLegacy(1) : '');
    },
    build({ name }) {
      const plan = buildable().find((o) => o.name === name);
      if (!plan || !pay(plan.cost)) return '';
      const { kind, makes, cost } = plan;
      game.life.built.push({ kind, name, makes, city: here().id, ready: game.turn + 1 });
      setBuilt(game.life.built);
      return 'You begin building ' + name + ' in ' + here().name + ' for ' + cost + ' Wealth.' + gainLegacy(1);
    },
    buy(makes, loads) {
      const goods = goodsHere().find((g) => g.makes === makes);
      if (!here().port || game.life.cargo || !goods || !(loads >= 1 && loads <= RULES.loads) || !pay(goods.cost * loads)) return '';
      game.life.cargo = { makes, base: goods.base, from: here().id, loads, paid: goods.cost * loads };
      return 'You buy ' + loads + (loads === 1 ? ' load' : ' loads') + ' of ' + makes + ' in ' + here().name + ' for ' + goods.cost * loads + ' Wealth.';
    },
    sell() {
      const { cargo } = game.life;
      if (!here().port || !cargo) return '';
      const price = offerFor(cargo, here()) * cargo.loads;
      const profit = price - cargo.paid;
      game.life.wealth += price;
      game.life.cargo = null;
      return 'You sell your ' + cargo.makes + ' in ' + here().name + ' for ' + price + ' Wealth, ' +
        (profit > 0 ? 'a profit of ' + profit : profit < 0 ? 'a loss of ' + -profit : 'what you paid') + '.' + (profit >= RULES.famousProfit ? gainLegacy(1) : '');
    },
    lend(person, amount) {
      const terms = RULES.loans.find(([lent]) => lent === amount);
      if (!terms || !borrowers().includes(person) || !pay(amount)) return '';
      const due = game.turn + 4;
      game.life.loans.push({ who: keyOf(person), owes: terms[1], due });
      return 'You lend ' + person.name + ' ' + amount + ' Wealth. They owe you ' + terms[1] + ' in ' + dateOf(due) + '.';
    },
    bid() {
      if (whyNoBid()) return '';
      const won = lucky('bid' + game.turn + game.life.left, bidChance());
      pay(RULES.contract.bid);
      if (!won) return 'You bid to supply the army for ' + RULES.contract.bid + ' Wealth, but somebody else is chosen.';
      const { pays, seasons } = RULES.contract;
      game.life.contract = game.turn + seasons;
      return 'You win a contract to supply the army. It pays ' + pays + ' Wealth a season until ' + dateOf(game.life.contract) + '.';
    }
  };

  function season() {
    const { life } = game;
    for (const b of life.built) if (b.ready === game.turn) note(b.name + ' is ready to run.');
    if (life.contract !== null) {
      const last = life.contract === game.turn;
      life.wealth += RULES.contract.pays;
      note('The army pays you ' + RULES.contract.pays + ' Wealth.' + (last ? ' Your contract ends, well kept.' + gainLegacy(1) : ''));
      if (last) life.contract = null;
    }
    for (const loan of life.loans.filter((l) => l.due === game.turn)) {
      const p = personByKey(loan.who);
      life.loans = life.loans.filter((l) => l !== loan);
      if (lucky('loan' + loan.who + loan.due, RULES.risk[p.standing.id])) {
        life.favours.push(loan.who);
        note(p.name + ' cannot pay you back, and owes you a favour instead.');
      } else {
        life.wealth += loan.owes;
        note(p.name + ' pays you back ' + loan.owes + ' Wealth.');
      }
    }
  }

  addCareer('business', { begin, doing, season });
  Object.assign(window.GAME, {
    businesses, costToExpand, expandable, buildable, goodsHere, offerFor, owing, owesFavour, borrowers, bidChance, whyNoBid
  });
})();

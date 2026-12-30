/*
 * Actions: what fills a character's action slots besides travel, and what comes of
 * them. An emperor, or his regent, has Donative, Patronage, Raise Legions and Train
 * Army. A Legate or Magister Militum has Train Army alone.
 *
 * An order is plain data in `c.orders`, paid for when given and refunded if
 * cancelled. It is carried out as the turn advances:
 *   { kind: 'donative', cost }
 *   { kind: 'train', cost }
 *   { kind: 'patronage', cost, to, office, place }   office null takes the title away
 *   { kind: 'raise', cost, province, army, name, legate }   name only for a new army
 * `place` is a province's name for a governor, or an army's id for a legate.
 */
(() => {
  const {
    BATTLE, COURT, PEOPLE, SUPPLY, CAMPAIGN, game, changed, provinces, provinceAt, ground, voyage, setJourney,
    travelTo, join, isBeside, freeSlots, canAct, tooYoung, rebelsIn, inCrisis, holderOf, rulerOf, succeed
  } = window.PHALANX;

  const { RULES } = COURT;
  const FIELD_ROLES = ['legate', 'magister'];
  const person = (id) => game.characters.find((c) => c.id === id) || null;
  const armyById = (id) => game.armies.find((a) => a.id === id) || null;
  const provinceNamed = (name) => provinces.find((v) => v.name === name) || null;
  const officeNamed = (id) => PEOPLE.OFFICES.find((o) => o.id === id);
  const provincesOf = (power) => provinces.filter((v) => v.power === power);
  const incomeOf = (power) => COURT.income(provincesOf(power).filter((v) => !rebelsIn(v)).length);

  /** Every order given or under way: queued, with a courier, or being mustered. */
  const pending = () => [
    ...game.characters.flatMap((c) => c.orders), ...game.couriers.filter((k) => !k.arrived).map((k) => k.order),
    ...game.musters
  ];

  // --- Giving orders ----------------------------------------------------------

  /** Whether a character's position, and age, let them give a kind of order. */
  const mayOrder = (c, kind) => canAct(c) &&
    (rulerOf(c.power) === c || (kind === 'train' && FIELD_ROLES.includes(c.office)));

  /** Queue an order for a character. Returns why it was refused, or null. */
  function placeOrder(c, order) {
    if (game.battle) return 'Not during a battle.';
    if (!canAct(c)) return tooYoung(c);
    if (!mayOrder(c, order.kind)) return c.name + ' has no authority to do that.';
    if (order.kind === 'train' && order.cost / RULES.wealthPerCard > cardsToDraw(c.power)) return 'There are not that many cards left to draw.';
    if (!freeSlots(c)) return 'Both action slots are taken this turn.';
    if (order.cost > game.treasury[c.power.id]) return 'The treasury does not have enough Wealth.';
    game.treasury[c.power.id] -= order.cost;
    c.orders.push(order);
    return null;
  }

  /** The same, for the player. */
  function giveOrder(c, order) {
    const problem = placeOrder(c, order);
    if (!problem) changed();
    return problem;
  }

  function cancelOrder(c, order) {
    if (game.battle) return;
    c.orders = c.orders.filter((o) => o !== order);
    game.treasury[c.power.id] += order.cost;
    changed();
  }

  /** Battle cards an empire could still draw, beyond any it is already training for. */
  function cardsToDraw(power) {
    const { deck, discard } = game.sides[power.id];
    const training = game.characters.filter((c) => c.power === power).flatMap((c) => c.orders)
      .filter((o) => o.kind === 'train').reduce((n, o) => n + o.cost, 0);
    return deck.length + discard.length - training / RULES.wealthPerCard;
  }

  // --- Titles ----------------------------------------------------------------

  const placeName = ({ office, place }) => (office === 'legate' ? armyById(place)?.name || 'a lost army' : place);

  /** 'Governor of Thracia', 'Legate of the Army of Dacia', 'Praetorian Prefect'. */
  function roleName(role, power) {
    const title = officeNamed(role.office).title({ power, province: { name: role.place } });
    return role.office === 'legate' ? title + ' of the ' + placeName(role) : title;
  }

  const sameRole = (a, b) => a.office === b.office && a.place === b.place;

  /** Titles nobody holds, as { office, place }, leaving out any already promised. */
  function vacancies(power, promised = pending()) {
    const roles = ['heir', 'magister', 'prefect', 'aerarii', 'domina']
      .filter((office) => !holderOf(office, power)).map((office) => ({ office, place: null }));
    for (const v of provincesOf(power)) {
      if (!game.characters.some((c) => c.office === 'governor' && c.province === v)) {
        roles.push({ office: 'governor', place: v.name });
      }
    }
    for (const a of game.armies.filter((o) => o.power === power)) {
      const led = game.characters.some((c) => FIELD_ROLES.includes(c.office) && (c.army === a || c.joining === a));
      if (!led) roles.push({ office: 'legate', place: a.id });
    }
    return roles.filter((r) => !promised.some((o) => o.kind === 'patronage' && o.office && sameRole(o, r) &&
      person(o.to)?.power === power));
  }

  function canHold(c, { office }) {
    if (c.office === 'emperor' || c.sex !== (officeNamed(office).sex || 'm')) return false;
    if (c.office === office && office !== 'governor' && office !== 'legate') return false;
    return PEOPLE.oldEnough(officeNamed(office), PEOPLE.ageOf(c, game.turn).years);
  }

  /** Characters free to lead a new army: grown men with no title, and none on the way. */
  const newLegates = (power) => game.characters.filter((c) => c.power === power && !c.office &&
    canHold(c, { office: 'legate' }) && !pending().some((o) => o.to === c.id || o.legate === c.id));

  const addInfluence = (c, n) => {
    c.influence = Math.max(0, Math.min(PEOPLE.MOST_INFLUENCE, c.influence + n));
  };

  /** Give someone a title and send them to their post. */
  function grant(c, role) {
    const army = role.office === 'legate' ? armyById(role.place) : null;
    const province = role.office === 'governor' ? provinceNamed(role.place) : null;
    const keepsArmy = role.office === 'magister' || role.office === 'heir' || (army && c.army === army);
    PEOPLE.appoint(c, role.office, province);
    addInfluence(c, officeNamed(role.office).gain);
    if (!keepsArmy) c.army = null;
    if (army && c.army !== army) {
      if (isBeside(c, army)) join(c, army);
      else travelTo(c, { army });
    }
    if (province && c.city !== province.capital) travelTo(c, { city: province.capital });
  }

  function takeTitle(c) {
    if (FIELD_ROLES.includes(c.office)) {
      c.army = null;
      if (c.joining) setJourney(c, []);
    }
    PEOPLE.appoint(c, null);
    addInfluence(c, -RULES.influenceLost);
  }

  /** A courier has arrived. Returns a line of news. */
  function deliver({ order }) {
    const c = person(order.to);
    if (!order.office) {
      if (c.office !== order.was) return 'The courier found that ' + c.name + ' no longer held that title.';
      const { title } = c;
      takeTitle(c);
      return c.name + ' is no longer ' + title + ', and loses ' + RULES.influenceLost + ' Influence.';
    }
    const others = pending().filter((o) => o !== order);
    if (!canHold(c, order) || !vacancies(c.power, others).some((r) => sameRole(r, order))) {
      return 'The courier reached ' + c.name + ', but the title was no longer free.';
    }
    grant(c, order);
    const line = c.name + ' is now ' + roleName(order, c.power) + ', and gains ' + officeNamed(order.office).gain + ' Influence.';
    // The Heir a dead emperor chose, told too late to have been crowned at once
    if (order.office === 'heir' && inCrisis(c.power)) {
      succeed(c.power);
      return line + ' With the throne empty, ' + c.name + ' becomes Emperor.';
    }
    return line;
  }

  // --- Couriers ---------------------------------------------------------------

  const courierRoute = (from, c) => ground.plan(from, voyage(from, c), RULES.courierSpeed, true);
  /** Turns for a courier to reach someone, where they stand now. */
  const courierTurns = (from, c) => (isBeside(from, c) ? 1 : courierRoute(from, c).length);

  /** One season's ride. Call once characters have moved. Returns lines of news. */
  function moveCouriers() {
    const news = [];
    const still = [];
    for (const k of game.couriers) {
      const c = person(k.order.to);
      if (!c) {
        if (k.power === game.player.id) news.push('A courier turned back: ' + k.name + ' is dead.');
        continue;
      }
      const [season] = isBeside(k, c) ? [] : courierRoute(k, c);
      k.trail = season ? season.covered : null;
      if (season) Object.assign(k, season.at);
      if (isBeside(k, c)) {
        const line = deliver(k);
        if (k.power === game.player.id) news.push(line);
        k.arrived = true; // it stays only while its last ride is drawn
      }
      still.push(k);
    }
    game.couriers = still;
    return news;
  }

  // --- Legions ----------------------------------------------------------------

  /** The player's armies in a province, then any new one already being raised there. */
  const armiesIn = (v) => [
    ...game.armies.filter((a) => a.power === v.power && provinceAt(a) === v),
    ...pending().filter((o) => o.kind === 'raise' && o.name && o.province === v.name)
      .map((o) => ({ id: o.army, name: o.name, raising: true }))
  ];

  function makeArmy({ id, number, name, power, legions, x, y }) {
    const a = {
      id, number, name, legions, power, x, y,
      post: { x, y },
      men: legions * CAMPAIGN.menPerLegion,
      hungry: 0, // seasons in a row without enough food
      route: [],
      stops: []
    };
    a.food = SUPPLY.need(a) * SUPPLY.RULES.startSeasons;
    return a;
  }

  /** An id for a new army that no other has, such as 'east-VII'. */
  function newArmyId(power) {
    const taken = [...game.armies.map((a) => a.id), ...pending().map((o) => o.army)];
    for (let n = CAMPAIGN.armies.filter(([owner]) => owner === power.id).length + 1; ; n++) {
      const id = power.id + '-' + COURT.roman(n);
      if (!taken.includes(id)) return id;
    }
  }

  function standingRoomNear(p) {
    for (let r = 0; r < 60; r += 4) {
      for (let k = 0; k < 16; k++) {
        const q = { x: p.x + Math.cos(k * 0.4) * r, y: p.y + Math.sin(k * 0.4) * r };
        if (!ground.problemAt(q)) return q;
      }
    }
    return p;
  }

  /** Legions whose time has come take the field. Returns lines of news. */
  function musterLegions() {
    const ready = game.musters.filter((m) => m.due <= game.turn);
    game.musters = game.musters.filter((m) => m.due > game.turn);
    return ready.map((m) => {
      const line = muster(m);
      return provinceNamed(m.province).power === game.player ? line : null;
    }).filter(Boolean);
  }

  /** One new legion takes the field. Returns a line of news. */
  function muster(m) {
    const v = provinceNamed(m.province);
    const here = game.armies.filter((a) => a.power === v.power && provinceAt(a) === v);
    // If the army it was meant for has gone, it joins another, or stands alone.
    const army = m.name ? null : here.find((a) => a.id === m.army) || here[0];
    if (army) {
      army.legions += 1;
      army.men += CAMPAIGN.menPerLegion;
      return 'A new legion has joined the ' + army.name + ' in ' + v.name + '.';
    }
    const id = m.name ? m.army : newArmyId(v.power);
    const made = makeArmy({
      id, number: id.split('-')[1], name: m.name || 'Levy of ' + v.name, power: v.power, legions: 1,
      ...standingRoomNear(v.capital)
    });
    game.armies.push(made);
    const legate = m.legate && person(m.legate);
    if (legate?.office === 'legate' && !legate.army) {
      if (isBeside(legate, made)) join(legate, made);
      else travelTo(legate, { army: made });
    }
    return 'The ' + made.name + ' has been raised in ' + v.name + '.' +
      (legate && !legate.army ? ' ' + legate.name + ' is on the way to lead it.' : '');
  }

  // --- Carrying orders out ------------------------------------------------------

  /** Carry out every queued order as a turn begins. Returns lines of news. */
  function carryOutOrders() {
    game.couriers = game.couriers.filter((k) => !k.arrived);
    const news = [];
    for (const c of game.characters) {
      const { orders } = c;
      c.orders = [];
      for (const order of orders) {
        if (order.kind === 'donative') {
          const gain = order.cost / RULES.wealthPerMorale;
          game.sides[c.power.id].morale += gain;
          if (c.power === game.player) news.push('A donative of ' + order.cost + ' Wealth raises Morale by ' + gain + '.');
        } else if (order.kind === 'train') {
          const drawn = Array.from({ length: order.cost / RULES.wealthPerCard }, () => BATTLE.draw(game.sides[c.power.id]))
            .filter(Boolean);
          if (c.power === game.player) news.push(c.name + ' trains the army and draws ' + (drawn.length === 1 ? 'a card: ' : drawn.length + ' cards: ') + drawn.join(', ') + '.');
        } else if (order.kind === 'patronage') {
          game.couriers.push({ power: c.power.id, x: c.x, y: c.y, trail: null, name: person(order.to)?.name, order });
        } else {
          const legate = order.legate && person(order.legate);
          if (legate) {
            PEOPLE.appoint(legate, 'legate');
            addInfluence(legate, officeNamed('legate').gain);
            const { capital } = provinceNamed(order.province);
            if (legate.city !== capital) travelTo(legate, { city: capital });
          }
          game.musters.push({ ...order, due: game.turn + RULES.musterTurns });
        }
      }
    }
    return news;
  }

  function collectIncome() {
    for (const power of CAMPAIGN.powers.filter((p) => p.playable)) game.treasury[power.id] += incomeOf(power);
  }

  /** An order in a few words, for its action slot. */
  function describeOrder(o) {
    if (o.kind === 'donative') return 'Donative of ' + o.cost + ' Wealth';
    if (o.kind === 'train') return 'Train Army for ' + o.cost + ' Wealth';
    if (o.kind === 'raise') return 'Raise a legion in ' + o.province;
    const c = person(o.to);
    return o.office
      ? 'Patronage: make ' + c.name + ' ' + roleName(o, c.power)
      : 'Patronage: remove ' + c.name + ' as ' + c.title;
  }

  Object.assign(window.PHALANX, {
    mayOrder, cardsToDraw, placeOrder, giveOrder, cancelOrder, describeOrder, vacancies, canHold, roleName, newLegates, provincesOf, incomeOf,
    courierTurns, moveCouriers, armiesIn, makeArmy, newArmyId, musterLegions, carryOutOrders, collectIncome, pending
  });
})();

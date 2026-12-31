/*
 * Titles: who can hold them, which are free, and giving and taking them away.
 * What each is called and worth is in OFFICES, in rules/characters.js.
 * A role is { office, place }: a province's name for a governor, an army's id for a legate.
 */
(() => {
  const {
    COURT, PEOPLE, CAMPAIGN, game, person, armyById, pending, provincesOf, provinceNamed, setJourney, travelTo, join,
    isBeside, inCrisis, holderOf, succeed, remember
  } = window.PHALANX;

  const { RULES } = COURT;

  const { officeNamed } = PEOPLE;

  const placeName = ({ office, place }) => (office === 'legate' ? armyById(place)?.name || 'a lost army' : place);

  /** 'Governor of Thracia', 'Legate of the Army of Dacia', 'Praetorian Prefect'. */
  function roleName(role, power) {
    const title = officeNamed(role.office).title({ power, province: { name: role.place } });
    return role.office === 'legate' ? title + ' of the ' + placeName(role) : title;
  }

  const sameRole = (a, b) => a.office === b.office && a.place === b.place;

  /** Titles nobody holds, as { office, place }, leaving out any already promised. */
  function vacancies(power, promised = pending()) {
    const roles = PEOPLE.OFFICES.filter((o) => o.seat).map((o) => o.id)
      .filter((office) => !holderOf(office, power)).map((office) => ({ office, place: null }));
    for (const v of PEOPLE.HAS_GOVERNORS ? provincesOf(power) : []) {
      if (!game.characters.some((c) => c.office === 'governor' && c.province === v)) {
        roles.push({ office: 'governor', place: v.name });
      }
    }
    for (const a of game.armies.filter((o) => o.power === power)) {
      const led = game.characters.some((c) => PEOPLE.leads(c) && (c.army === a || c.joining === a));
      if (!led) roles.push({ office: 'legate', place: a.id });
    }
    return roles.filter((r) => !promised.some((o) => o.kind === 'patronage' && o.office && sameRole(o, r) &&
      person(o.to)?.power === power));
  }

  function canHold(c, { office }) {
    if (c.office === 'emperor' || c.enlisted) return false;
    if (c.office === 'proconsul') return office === 'legate' && !c.army && !c.joining; // see lead
    if (c.office === office && office !== 'governor' && office !== 'legate') return false;
    return PEOPLE.suits(c, officeNamed(office), game.turn);
  }

  /** Characters free to lead a new army: Proconsuls, and grown men with no title, but none on the way. */
  const newLegates = (power) => game.characters.filter((c) => c.power === power && (!c.office || c.office === 'proconsul') &&
    canHold(c, { office: 'legate' }) && !pending().some((o) => o.to === c.id || o.legate === c.id));

  const addInfluence = (c, n) => {
    c.influence = Math.max(0, Math.min(PEOPLE.MOST_INFLUENCE, c.influence + n));
  };

  /** Make someone a Legate. A Proconsul can lead an army as he is. */
  function lead(c) {
    if (c.office === 'proconsul') return;
    addInfluence(c, PEOPLE.gainFor(c, 'legate'));
    PEOPLE.appoint(c, 'legate');
  }

  /** Give someone a title and send them to their post. `how` is for their history. */
  function grant(c, role, how = null) {
    const army = role.office === 'legate' ? armyById(role.place) : null;
    const province = role.office === 'governor' ? provinceNamed(role.place) : null;
    const keepsArmy = role.office === 'magister' || role.office === 'emperor' || role.office === 'heir' || (army && c.army === army);
    if (army) lead(c);
    else {
      addInfluence(c, PEOPLE.gainFor(c, role.office));
      PEOPLE.appoint(c, role.office, province);
    }
    remember(c, (how || (army && c.office === 'proconsul' ? 'Took command of the ' + army.name : 'Became ' + roleName(role, c.power))) + '.');
    if (!keepsArmy) c.army = null;
    if (army && c.army !== army) {
      if (isBeside(c, army)) join(c, army);
      else travelTo(c, { army });
    }
    if (province && c.city !== province.capital) travelTo(c, { city: province.capital });
  }

  /** Name someone to lead an army now being raised, and send them to where it will gather. */
  function makeLegate(c, { name, capital }) {
    lead(c);
    remember(c, 'Named to lead a new army in ' + name + '.');
    if (c.city !== capital) travelTo(c, { city: capital });
  }

  function takeTitle(c) {
    remember(c, 'Lost the title of ' + c.title + '.');
    if (PEOPLE.leads(c)) {
      c.army = null;
      if (c.joining) setJourney(c, []);
    }
    PEOPLE.appoint(c, null);
    addInfluence(c, -RULES.influenceLost);
  }

  /** A courier has brought someone news of a title. Returns a line of news. */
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
    const gain = PEOPLE.gainFor(c, order.office);
    grant(c, order);
    const line = c.name + (c.office === 'proconsul' ? ' now commands the ' + placeName(order) : ' is now ' + roleName(order, c.power)) + (gain ? ', and gains ' + gain + ' Influence.' : '.');
    // The Heir a dead emperor chose, told too late to have been crowned at once
    if (order.office === 'heir' && inCrisis(c.power)) {
      succeed(c.power);
      return line + ' ' + CAMPAIGN.words.vacant + ', ' + c.name + ' becomes ' + c.title + '.';
    }
    return line;
  }

  // Posts that are neither elected nor given out by a ruler of the two factions. Parthia's
  // are all filled so, since nobody gives orders for it.
  const FILLED = PEOPLE.IS_REPUBLIC ? ['legate', 'censor'] : ['heir', 'legate', 'governor'];

  /** As a turn ends, name the best man for each such post that is empty. Returns news for the player. */
  function fillPosts() {
    const news = [];
    for (const power of CAMPAIGN.powers.filter((p) => PEOPLE.IS_REPUBLIC || !p.playable)) {
      for (const role of vacancies(power).filter((r) => FILLED.includes(r.office))) {
        const by = officeNamed(role.office).by || 'influence';
        const promised = pending().flatMap((o) => [o.to, o.legate]);
        const [best] = game.characters.filter((c) => c.power === power && (!c.office || c.office === 'proconsul') && canHold(c, role) && !promised.includes(c.id))
          .sort((a, b) => b[by] - a[by]);
        if (!best) continue;
        const name = roleName(role, power);
        grant(best, role);
        if (power === game.player) news.push(best.name + ' is named ' + name + '.');
      }
    }
    return news;
  }

  Object.assign(window.PHALANX, {
    fillPosts, roleName, vacancies, canHold, newLegates, makeLegate, grant, addInfluence, deliver
  });
})();

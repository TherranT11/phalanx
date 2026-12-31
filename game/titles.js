/*
 * Titles: who can hold them, which are free, and giving and taking them away.
 * What each is called and worth is in OFFICES, in rules/characters.js.
 * A role is { office, place }: a province's name for a governor, an army's id for a legate.
 */
(() => {
  const {
    COURT, PEOPLE, CAMPAIGN, game, person, armyById, pending, provincesOf, provinceNamed, setJourney, travelTo, join,
    isBeside, inCrisis, holderOf, succeed
  } = window.PHALANX;

  const { RULES } = COURT;

  const FIELD_ROLES = ['legate', 'magister'];
  const officeNamed = (id) => PEOPLE.OFFICES.find((o) => o.id === id);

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

  /** Name someone to lead an army now being raised, and send them to where it will gather. */
  function makeLegate(c, { capital }) {
    PEOPLE.appoint(c, 'legate');
    addInfluence(c, officeNamed('legate').gain);
    if (c.city !== capital) travelTo(c, { city: capital });
  }

  function takeTitle(c) {
    if (FIELD_ROLES.includes(c.office)) {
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
    grant(c, order);
    const line = c.name + ' is now ' + roleName(order, c.power) + ', and gains ' + officeNamed(order.office).gain + ' Influence.';
    // The Heir a dead emperor chose, told too late to have been crowned at once
    if (order.office === 'heir' && inCrisis(c.power)) {
      succeed(c.power);
      return line + ' ' + CAMPAIGN.words.vacant + ', ' + c.name + ' becomes ' + c.title + '.';
    }
    return line;
  }

  Object.assign(window.PHALANX, {
    FIELD_ROLES, roleName, vacancies, canHold, newLegates, makeLegate, deliver
  });
})();

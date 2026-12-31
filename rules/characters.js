/*
 * Characters: their titles, how they age, and how they look on the map.
 * The people themselves are in each era's folder in data/, as characters.js, and so are any titles
 * of its own, in world.js.
 */
(() => {
  // Everyone moves on one stage every 40 turns (ten years), so Middle Age,
  // which is listed twice, lasts twice as long.
  const AGES = ['Child', 'Youth', 'Young Adult', 'Middle Age', 'Middle Age', 'Elderly', 'Infirm'];
  const TURNS_PER_AGE = 40;
  const TURNS_PER_YEAR = 4;

  const MOST_INFLUENCE = 20;

  // name, colour and highest value, if there is one
  const STATS = [
    ['wealth', 'Wealth', '#cf9430', null],
    ['command', 'Command', '#a3302a', 10],
    ['influence', 'Influence', '#65397a', MOST_INFLUENCE]
  ];
  const ACTION_SLOTS = 2;
  const TRAVEL_SPEED = 1; // times the pace of a marching army
  const JOIN_RANGE = 10; // how near an army must be to join it at once (about 28 km)

  const PEOPLE = window.EMPIRE_PEOPLE;
  const ADULT = 18; // the age for holding a title, and for any action at all

  const one = ({ power }) => (power.playable ? 1 : 0);
  const named = (title) => () => title;

  /*
   * Titles, highest first. For each:
   *   count   how many a power hands out when a game starts; others must be won in play
   *   elected how many can hold it at once, voted in every few years: see game/elections.js
   *   seat    there is one for each power, which its ruler can give out
   *   by      what suits someone to it
   *   sex, age, stage, consular   who may hold it: 'f' for women, the youngest age if
   *           not ADULT, the first stage of life in AGES, and only those once Consul
   *   gain    the Influence it brings when a ruler grants it
   *   leads   an army takes orders with one of these at its head
   *   does    orders it lets someone give; a ruler can give most others as well
   *   duties  what its holder can do, for show
   */
  const EMPIRE = [
    { id: 'emperor', title: named('Emperor'), duties: 'Gives out titles, raises legions, pays Donatives, sends envoys and bribes, and sends the armies their orders.' },
    { id: 'heir', seat: true, gain: 3, age: 0, title: ({ power }) => 'Heir to the ' + power.name, duties: 'Takes the throne when the Emperor dies.' },
    { id: 'pretender', title: named('Pretender') },
    { id: 'magister', seat: true, gain: 3, title: named('Magister Militum'), count: one, by: 'command', leads: true, duties: 'Commands the largest army, and trains its cohorts for a card or for Morale.' },
    { id: 'prefect', seat: true, gain: 2, title: named('Praetorian Prefect'), count: one, by: 'influence', duties: 'A chief officer of the court. Acts for a child Emperor if nobody else can.' },
    { id: 'aerarii', seat: true, gain: 2, title: named('Praefectus Aerarii'), count: one, by: 'influence', does: ['remit'], duties: 'Asks the Governors to send taxes to the treasury.' },
    { id: 'domina', seat: true, gain: 2, age: 16, title: named('Domina'), count: one, by: 'influence', sex: 'f', duties: 'The first lady of the court. An honour, with no orders to give.' },
    // Parthia has generals instead, one for every army
    { id: 'legate', gain: 1, title: ({ power }) => (power.playable ? 'Legate' : 'General'), count: ({ armies, power }) => armies.length - one({ power }), by: 'command', leads: true, duties: 'Commands one army, and trains its cohorts for a card or for Morale.' },
    { id: 'governor', gain: 1, title: ({ province }) => 'Governor of ' + province.name, count: ({ provinces }) => provinces.length, by: 'influence', does: ['tax', 'develop'], duties: 'Taxes and develops one province.' }
  ];
  const CONSULS = 2;
  // The same ids are used where the work is the same, so the rest of the game need not care
  const REPUBLIC = [
    { id: 'emperor', elected: 2, gain: 3, title: named('Consul'), leads: true, duties: 'One of two. Raises legions, sends envoys and bribes, sends the armies their orders, and calls votes.' },
    { id: 'proconsul', title: named('Proconsul'), leads: true, duties: 'Has just been head of state, and cannot be again until this term is over. Can lead an army and train its cohorts.' },
    { id: 'censor', seat: true, gain: 3, title: named('Censor'), count: one, by: 'influence', stage: 'Infirm', consular: true, does: ['tax'], duties: 'Taxes any province. Only for the Infirm who have been head of state.' },
    { id: 'prefect', elected: 3, gain: 2, title: named('Praetor'), count: one, by: 'influence', duties: 'Second only to the consuls. Calls votes in the Senate.' },
    { id: 'tribune', elected: 2, gain: 2, title: named('Tribune of the Plebs'), count: () => 2, by: 'influence', lineage: 'Plebeian', duties: 'Speaks for the common people. Calls votes in the Senate.' },
    { id: 'aedile', elected: 5, gain: 2, title: named('Aedile'), count: one, by: 'influence', does: ['develop'], duties: 'Builds farms, estates and monuments in any province.' },
    { id: 'aerarii', elected: 5, gain: 1, title: named('Quaestor'), count: one, by: 'influence', does: ['tax', 'remit'], duties: 'Taxes any province, and brings the provinces’ Wealth to the treasury.' },
    { id: 'legate', gain: 1, title: named('Legate'), count: ({ armies, power }) => armies.length - (power.civil ? 0 : CONSULS), by: 'command', leads: true, duties: 'Commands one army, and trains its cohorts for a card or for Morale.' }
  ];
  const { campaign } = window.EMPIRE_DATA;
  const IS_REPUBLIC = Boolean(campaign.republic);
  const OFFICES = [
    ...(IS_REPUBLIC ? REPUBLIC : EMPIRE),
    { id: 'ruler', title: ({ power }) => power.rulerTitle, leads: true },
    { id: 'captain', title: named('War Leader'), leads: true }, // of a force the year's events raise
    { id: 'rebel', title: named('Rebel Leader') }
  ];
  // An era may call them something else
  for (const [id, title] of Object.entries(campaign.titles || {})) OFFICES.find((o) => o.id === id).title = title;

  const officeNamed = (id) => OFFICES.find((o) => o.id === id) || null;
  /** Whether provinces have governors, or are looked after from the capital. */
  const HAS_GOVERNORS = Boolean(officeNamed('governor'));
  /** What an office is called: 'Magister Militum'. Not for a governor, who needs a province. */
  const titleOf = (id, power) => officeNamed(id).title({ power });
  const officeOf = (c) => officeNamed(c.office);
  /** Whether a power has an office at all, and whether its holders can lead armies. */
  const hasOffice = (id, power) => Boolean(officeNamed(id)) && !power.without?.includes(id);
  const leadsIn = (id, power) => Boolean(officeNamed(id)?.leads) && hasOffice(id, power) && !(power.civil && id === 'emperor');
  const leads = (c) => leadsIn(c.office, c.power);
  /** Who can lead a power's armies: 'Legate or Magister Militum'. */
  const leadersOf = (power) => OFFICES.filter((o) => leadsIn(o.id, power) && !['ruler', 'captain'].includes(o.id)).reverse().map((o) => o.title({ power })).join(' or ');
  const rankOf = (c) => (c.office ? OFFICES.findIndex((o) => o.id === c.office) : OFFICES.length);

  /** Whether someone may hold an office, `turn` seasons into the campaign. */
  function suits(c, office, turn) {
    const age = ageOf(c, turn);
    return c.sex === (office.sex || 'm') && age.years >= (office.age ?? ADULT) &&
      (!office.stage || age.stage >= AGES.indexOf(office.stage)) && (!office.consular || Boolean(c.consular)) && (!office.lineage || c.lineage === office.lineage) &&
      (!IS_REPUBLIC || !(office.seat || office.elected) || office.id === 'emperor' || c.career === 'senator');
  }

  // Those this old when the campaign opens have done their military service
  const VETERAN = 32;
  const careerAt = (c, turn) => (IS_REPUBLIC && c.power.playable && c.sex === 'm' && ageOf(c, turn).years >= VETERAN ? 'senator' : null);

  /** In the Republic a man who has done his service can sit in the Senate: see game/service.js. */
  const isSenator = (c) => IS_REPUBLIC && c.career === 'senator' && !c.office;

  /** What someone can do, in words. */
  const dutiesOf = (c) => (officeOf(c)?.duties ? officeOf(c).duties + (IS_REPUBLIC && c.office === 'emperor' && leads(c) ? ' Can lead an army in person and train its cohorts.' : '') : isSenator(c)
    ? 'Speaks in the Senate, and may be chosen for an office. Can travel, and join armies.'
    : 'Holds no office. Can travel, and join armies.');

  const LUCK = 6; // how far chance can outweigh a character's command or influence

  // From the lowest rung to the highest. Only a step up brings Influence.
  const LADDER = IS_REPUBLIC ? ['legate', 'aerarii', 'aedile', 'tribune', 'prefect', 'emperor', 'censor']
    : ['governor', 'legate', 'aerarii', 'domina', 'prefect', 'magister', 'heir', 'emperor'];
  // `peak` is the id of the highest title someone has had. It was a number before there were tribunes.
  const rungOf = (peak) => (typeof peak === 'number' ? peak + (IS_REPUBLIC && peak > 2 ? 1 : 0) : LADDER.indexOf(peak));
  /** The highest rung someone has ever stood on, or -1. */
  const peakOf = (c) => Math.max(rungOf(c.peak), LADDER.indexOf(c.office), c.consular ? LADDER.indexOf('emperor') : -1);
  /** Whether someone has, or has had, a title or a higher one. */
  const hasBeen = (c, id) => peakOf(c) >= LADDER.indexOf(id);
  /** Whether someone has climbed high enough to be head of state. */
  const readyToRule = (c) => hasBeen(c, hasOffice('prefect', c.power) ? 'prefect' : 'aerarii');
  /** The Influence a title would bring someone: none if they have been as high before. */
  const gainFor = (c, id) => (LADDER.indexOf(id) > peakOf(c) ? officeNamed(id).gain || 0 : 0);

  /** Give a character a title, or take it away with null. Only women can be Domina. */
  function appoint(c, id, province = null) {
    c.peak = LADDER[Math.max(peakOf(c), LADDER.indexOf(id))] || null;
    c.office = id;
    c.province = province;
    c.title = id ? officeOf(c).title(c) : '';
    if (IS_REPUBLIC && id === 'emperor') c.consular = true; // for good
  }

  /**
   * Hand out the titles for one power at the start of a game: the able are likelier
   * to be chosen, but every game differs. Those who lead armies get one each, the
   * highest in rank the largest. Returns nothing; the characters are changed.
   */
  function handOutTitles(people, realm) {
    const free = people.filter((c) => !c.office && !c.enlisted);
    for (const office of OFFICES.filter((o) => o.count && hasOffice(o.id, realm.power))) {
      const emperor = people.find((c) => c.office === 'emperor');
      const worth = (c) => c[office.by] + Math.random() * LUCK +
        (office.id === 'domina' && c.relationships.some(([id, r]) => id === emperor?.id && r === 'Spouse') ? 100 : 0);
      const chosen = free
        .filter((c) => suits(c, office, 0))
        .map((c) => ({ c, worth: worth(c) }))
        .sort((a, b) => b.worth - a.worth)
        .slice(0, office.count(realm))
        .map(({ c }) => c);
      chosen.forEach((c, i) => {
        free.splice(free.indexOf(c), 1);
        appoint(c, office.id, office.id === 'governor' ? realm.provinces[i] : null);
      });
    }
    const armies = realm.armies.slice().sort((a, b) => b.men - a.men);
    const generals = OFFICES.filter((o) => leadsIn(o.id, realm.power)).flatMap((o) => people.filter((c) => c.office === o.id));
    generals.forEach((c, i) => { c.army = armies[i] || null; });
  }

  const between = (low, high) => low + Math.floor(Math.random() * (high - low + 1));

  /** Someone new to lead a revolt that breaks out on `turn`. */
  const rebelLeader = (id, names, turn) => ({
    id,
    name: names[between(0, names.length - 1)],
    sex: 'm',
    years: between(20, 55) - turn / TURNS_PER_YEAR, // age when the campaign opened
    wealth: between(1, 2),
    command: between(1, 5),
    influence: between(1, 8),
    relationships: []
  });

  /** 'Emperor Arcadius', 'Probus, Legate' or just 'Marsa'. */
  function styled(c) {
    if (!c.title) return c.name;
    return c.office === 'emperor' ? c.title + ' ' + c.name : c.name + ', ' + c.title;
  }

  /** Age of a person after `turn` seasons: in years, as a stage, and turns to the next. */
  function ageOf(person, turn) {
    const lived = person.years * TURNS_PER_YEAR + turn;
    const stage = Math.min(AGES.length - 1, Math.floor(lived / TURNS_PER_AGE));
    const last = stage === AGES.length - 1;
    return {
      years: Math.floor(lived / TURNS_PER_YEAR),
      stage,
      name: AGES[stage],
      // Turns until the name changes, so the two Middle Ages count as one
      next: last ? null : AGES.find((name, i) => i > stage && name !== AGES[stage]),
      turnsToNext: last ? null
        : AGES.findIndex((name, i) => i > stage && name !== AGES[stage]) * TURNS_PER_AGE - lived
    };
  }

  const wearsCrown = (c) => c.office === 'emperor' && !IS_REPUBLIC;

  // --- Artwork --------------------------------------------------------------

  const ART_W = 64;
  const ART_H = 72;

  // An emperor in purple and gold on a white horse, facing left
  const EMPEROR = `
    <g stroke="#261911" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="33" cy="66" rx="25" ry="4.500" fill="rgba(20, 14, 10, 0.38)" stroke="none"/>
      <path d="M20 50V64M27 52V65M42 52V65M49 50V64" stroke-width="7"/>
      <path d="M20 50V63M27 52V64M42 52V64M49 50V63" stroke="#f4efe4" stroke-width="3.600"/>
      <path d="M52 40Q61 44 57 57" fill="none" stroke-width="6"/>
      <path d="M52 40Q61 44 57 56" fill="none" stroke="#d8cfbd" stroke-width="3"/>
      <path d="M16 40Q30 34 52 38Q56 47 50 54Q34 58 19 54Q14 48 16 40Z" fill="#f4efe4"/>
      <path d="M26 42L18 24L6 32L8 38L16 36L17 48Z" fill="#f4efe4"/>
      <path d="M18 24L20 18L23 26Q29 31 28 40" fill="#d8cfbd"/>
      <circle cx="14" cy="30.500" r="1.300" fill="#261911" stroke="none"/>
      <path d="M9 34L30 40M15 27L17 36" stroke="#b8862b" stroke-width="2"/>
      <path d="M31 22Q50 22 55 50Q44 55 36 48Z" fill="#5a2a7d"/>
      <path d="M53.500 47Q45 52 37 46" fill="none" stroke="#f4cf5e" stroke-width="2"/>
      <path d="M26 23H40L41 42H26Z" fill="#7a3fa3"/>
      <path d="M27 28L40 36" stroke="#f4cf5e" stroke-width="2.600"/>
      <path d="M28 40L25 52H32L36 41Z" fill="#7a3fa3"/>
      <path d="M27 27L17 25" stroke-width="6"/><path d="M27 27L17 25" stroke="#e6be9a" stroke-width="3"/>
      <path d="M16 34V10" stroke-width="4.400"/><path d="M16 34V10" stroke="#f4cf5e" stroke-width="2.200"/>
      <circle cx="16" cy="8" r="3.400" fill="#f4cf5e" stroke-width="1.600"/>
      <circle cx="33" cy="14.500" r="7" fill="#e6be9a"/>
      <path d="M26 13Q27 5 34 6Q42 7 40.500 17Q38 13 26 13Z" fill="#5b3a20" stroke-width="1.600"/>
      <path d="M25.500 11L27 3L30.500 7L33.500 1.500L36.500 7L40.500 3.500L41 12Z" fill="#f4cf5e" stroke-width="1.700"/>
    </g>`;

  const without = (art, ...starts) => art.split('\n')
    .filter((line) => !starts.some((start) => line.includes(start))).join('\n');
  // Everyone else rides a brown horse, with no crown or sceptre
  const RIDER = without(EMPEROR, 'M25.500 11L27', 'M16 34V10', 'cx="16" cy="8"')
    .replaceAll('#f4efe4', '#a9774a').replaceAll('#d8cfbd', '#5b3a20');
  const MAN = RIDER.replaceAll('#5a2a7d', '#8c3226').replaceAll('#7a3fa3', '#e4d6b4').replaceAll('#f4cf5e', '#b8862b');
  const WOMAN = RIDER.replaceAll('#5a2a7d', '#2f6a68').replaceAll('#7a3fa3', '#7fb0a2')
    .replace('<path d="M26 13Q27 5', '<path d="M36 7Q45 8 43 24Q38 26 37 14Z" fill="#6b3f1e" stroke-width="1.600"/><path d="M26 13Q27 5');

  // Couriers wear plain green and carry a white scroll
  const COURIER = RIDER.replaceAll('#5a2a7d', '#4d6b2c').replaceAll('#7a3fa3', '#8aa35a')
    .replace('</g>', '<path d="M9 18L20 12L23 18L12 24Z" fill="#fffaf0" stroke-width="1.700"/><path d="M14 18.500L18 16.500" stroke="#a3302a"/></g>');
  const BOAT = `<g stroke="#261911" stroke-width="2" stroke-linejoin="round">
      <path d="M3 54H61L53 68H13Z" fill="#8a5a2e"/><path d="M5 59H59" stroke="#d9b259"/></g>`;

  function paint(art, onReady) {
    const picture = document.createElement('canvas');
    picture.width = ART_W * 3;
    picture.height = ART_H * 3;
    const image = new Image();
    image.onload = () => {
      picture.getContext('2d').drawImage(image, 0, 0);
      onReady();
    };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ART_W} ${ART_H}"
        width="${ART_W * 3}" height="${ART_H * 3}">${art}</svg>`);
    return picture;
  }

  /** Draws the riders, and the boat they cross water in, once each. */
  function paintRiders(onReady) {
    const [emperor, man, woman, courier, boat] = [EMPEROR, MAN, WOMAN, COURIER, BOAT].map((art) => paint(art, onReady));
    const riderOf = (c) => (wearsCrown(c) ? emperor : c.sex === 'f' ? woman : man);
    return { riderOf, courier, boat };
  }

  window.EMPIRE_CHARACTERS = {
    AGES, STATS, ACTION_SLOTS, TRAVEL_SPEED, JOIN_RANGE, PEOPLE, ageOf, OFFICES, IS_REPUBLIC, HAS_GOVERNORS, CONSULS, officeNamed, titleOf, leads,
    leadersOf, rankOf, suits, careerAt, VETERAN, hasBeen, readyToRule, hasOffice, gainFor, isSenator, dutiesOf, wearsCrown, ADULT, MOST_INFLUENCE,
    appoint, handOutTitles, rebelLeader, styled, ART_W, ART_H, paintRiders
  };
})();

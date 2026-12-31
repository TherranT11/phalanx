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

  /**
   * Titles, highest first. `count` is how many an empire hands out when a game
   * starts; those without one must be won in play. `by` is what suits someone to it.
   * `age` is the youngest who may hold it, if not ADULT.
   * `gain` is the Influence it brings when an emperor grants it.
   */
  const OFFICES = [
    { id: 'emperor', title: () => 'Emperor' },
    { id: 'heir', gain: 3, age: 0, title: ({ power }) => 'Heir to the ' + power.name },
    { id: 'pretender', title: () => 'Pretender' },
    { id: 'magister', gain: 3, title: () => 'Magister Militum', count: ({ power }) => (power.playable ? 1 : 0), by: 'command' },
    { id: 'prefect', gain: 2, title: () => 'Praetorian Prefect', count: ({ power }) => (power.playable ? 1 : 0), by: 'influence' },
    { id: 'aerarii', gain: 2, title: () => 'Praefectus Aerarii', count: ({ power }) => (power.playable ? 1 : 0), by: 'influence' },
    { id: 'domina', gain: 2, age: 16, title: () => 'Domina', count: ({ power }) => (power.playable ? 1 : 0), by: 'influence', sex: 'f' },
    // Parthia has generals instead, one for every army
    { id: 'legate', gain: 1, title: ({ power }) => (power.playable ? 'Legate' : 'General'), count: ({ armies, power }) => armies.length - (power.playable ? 1 : 0), by: 'command' },
    { id: 'governor', gain: 1, title: ({ province }) => 'Governor of ' + province.name, count: ({ provinces }) => provinces.length, by: 'influence' },
    { id: 'ruler', title: ({ power }) => power.rulerTitle },
    { id: 'rebel', title: () => 'Rebel Leader' }
  ];
  // An era may call them something else
  for (const [id, title] of Object.entries(window.EMPIRE_DATA.campaign.titles || {})) {
    OFFICES.find((o) => o.id === id).title = title;
  }
  /** What an office is called: 'Magister Militum'. Not for a governor, who needs a province. */
  const titleOf = (id, power) => OFFICES.find((o) => o.id === id).title({ power });
  const oldEnough = (office, years) => years >= (office.age ?? ADULT);
  const officeOf = (c) => OFFICES.find((o) => o.id === c.office) || null;
  const rankOf = (c) => (c.office ? OFFICES.findIndex((o) => o.id === c.office) : OFFICES.length);
  const LUCK = 6; // how far chance can outweigh a character's command or influence

  /** Give a character a title, or take it away with null. Only women can be Domina. */
  function appoint(c, id, province = null) {
    c.office = id;
    c.province = province;
    c.title = id ? officeOf(c).title(c) : '';
  }

  /**
   * Hand out the titles for one power at the start of a game: the able are likelier
   * to be chosen, but every game differs. Generals get armies, the largest going to
   * the Magister Militum. Returns nothing; the characters are changed.
   */
  function handOutTitles(people, realm) {
    const free = people.filter((c) => !c.office);
    for (const office of OFFICES.filter((o) => o.count)) {
      const emperor = people.find((c) => c.office === 'emperor');
      const worth = (c) => c[office.by] + Math.random() * LUCK +
        (office.id === 'domina' && c.relationships.some(([id, r]) => id === emperor?.id && r === 'Spouse') ? 100 : 0);
      const chosen = free
        .filter((c) => c.sex === (office.sex || 'm') && oldEnough(office, c.years))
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
    const generals = ['magister', 'legate'].flatMap((id) => people.filter((c) => c.office === id));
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
    const riderOf = (c) => (c.office === 'emperor' ? emperor : c.sex === 'f' ? woman : man);
    return { riderOf, courier, boat };
  }

  window.EMPIRE_CHARACTERS = {
    AGES, STATS, ACTION_SLOTS, TRAVEL_SPEED, JOIN_RANGE, PEOPLE, ageOf, OFFICES, titleOf, rankOf, oldEnough, ADULT, MOST_INFLUENCE,
    appoint, handOutTitles, rebelLeader, styled, ART_W, ART_H, paintRiders
  };
})();

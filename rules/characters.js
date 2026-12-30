/*
 * Characters: who they are, how they age, and how an emperor looks on the map.
 * Edit the people here. Wealth, command and influence are game values.
 */
(() => {
  // Everyone moves on one stage every 40 turns (ten years), so Middle Age,
  // which is listed twice, lasts twice as long.
  const AGES = ['Child', 'Youth', 'Young Adult', 'Middle Age', 'Middle Age', 'Elderly', 'Infirm'];
  const TURNS_PER_AGE = 40;
  const TURNS_PER_YEAR = 4;

  // name, colour and highest value
  const STATS = [
    ['wealth', 'Wealth', '#cf9430', 20],
    ['command', 'Command', '#a3302a', 10],
    ['influence', 'Influence', '#65397a', 20]
  ];
  const ACTION_SLOTS = 2;
  const TRAVEL_SPEED = 1; // times the pace of a marching army
  const JOIN_RANGE = 10; // how near an army must be to join it at once (about 28 km)

  const PEOPLE = [
    {
      id: 'arcadius',
      name: 'Arcadius',
      title: 'Emperor',
      power: 'east',
      home: 'Constantinopolis',
      personality: 'Paranoid', // emperors only
      years: 18, // age when the campaign opens
      wealth: 14,
      command: 2,
      influence: 9,
      relationships: [['Aelia Eudoxia', 'Spouse'], ['Theodosius I (deceased)', 'Parent']]
    },
    {
      id: 'honorius',
      name: 'Honorius',
      title: 'Emperor',
      power: 'west',
      home: 'Mediolanum',
      personality: 'Timid',
      years: 10,
      wealth: 11,
      command: 1,
      influence: 7,
      relationships: [['Theodosius I (deceased)', 'Parent']]
    }
  ];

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

  /** Draws the emperor once and returns the picture as a canvas. */
  function paintEmperor(onReady) {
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
        width="${ART_W * 3}" height="${ART_H * 3}">${EMPEROR}</svg>`);
    return picture;
  }

  window.EMPIRE_CHARACTERS = {
    AGES, STATS, ACTION_SLOTS, TRAVEL_SPEED, JOIN_RANGE, PEOPLE, ageOf, ART_W, ART_H, paintEmperor
  };
})();

/*
 * The peoples beyond the frontiers. Each holds one territory, with a seat, a ruler
 * and an army that defends it.
 *
 * Outlines are [longitude, latitude] and overrun the empires on purpose: the map
 * shows only what lies outside them, so the two never leave a gap. Neighbours
 * share the same line. Some rulers are attested in or near 395 AD; for peoples
 * whose rulers are unknown the name is only of the right kind.
 */
(() => {
  const back = (line) => [...line].reverse();

  const saxonesFranci = [[3.5, 52.9], [7.0, 52.9], [8.5, 52.4], [10.2, 52.0]];
  const franciAlamanni = [[10.0, 51.0], [8.8, 50.2], [7.9, 49.6]];
  const marcomanniVandali = [[18.6, 49.7], [18.9, 47.6]];
  const vandaliGepidae = [[22.4, 49.7], [22.0, 47.6], [21.4, 45.0]];
  const gepidaeGothi = [[25.6, 49.0], [25.8, 46.0], [25.5, 43.5]];
  const gothiHunni = [[31.5, 49.5], [31.5, 46.0], [31.6, 44.0]];
  const hunniAlani = [[38.5, 49.5], [39.2, 47.2], [37.0, 45.3], [36.8, 44.6]];
  const alaniIberia = [[39.5, 43.4], [42.5, 43.3], [44.5, 42.9], [46.0, 42.3]];
  const mauriGaetuli = [[-1.8, 35.0], [-1.0, 33.0], [-2.5, 31.0]];
  const gaetuliGaramantes = [[8.8, 33.4], [9.0, 31.0], [8.5, 28.5]];

  /*
   * id, people, territory and where its name goes, colour, seat (name, modern
   * name, longitude, latitude, people), ruler (name, title, age, Command,
   * Influence, Wealth), army (longitude, latitude, legions), outline
   */
  const rows = [
    ['picti', 'Picts', ['Picti', -4.0, 57.0], '#4d7f86', ['Bannatia', 'near Perth', -3.4, 56.4, 4000],
      ['Drust', 'King', 38, 5, 6, 1], [-3.9, 55.6, 6],
      [[-3, 54.3], [-5.2, 54.5], [-5.6, 55.2], [-6.6, 55.6], [-9, 56.5], [-9, 59.5], [0, 59.5], [0.5, 55]]],
    ['scotti', 'Scotti', ['Scotti', -7.8, 53.3], '#5d8a4a', ['Temair', 'Tara', -6.61, 53.58, 3000],
      ['Niall', 'High King', 35, 6, 7, 2], [-7.2, 53.4, 4],
      [[-11.5, 51], [-5.9, 51.8], [-5.6, 53.5], [-5.4, 54.6], [-5.8, 55.2], [-6.8, 55.6], [-11.5, 55.8]]],
    ['saxones', 'Saxons', ['Saxones', 9.2, 53.3], '#b08a35', ['Treva', 'Hamburg', 10.0, 53.55, 5000],
      ['Hadugat', 'War Leader', 41, 5, 5, 1], [8.9, 53.2, 8],
      [...saxonesFranci, [11.2, 52.6], [11.4, 54.2], [11, 58.5], [7.5, 58.5], [3.5, 54.5]]],
    ['franci', 'Franks', ['Franci', 7.9, 51.5], '#3f6fa0', ['Budoris', 'near Büderich', 7.5, 51.5, 6000],
      ['Marcomer', 'Duke', 44, 6, 6, 2], [8.3, 51.4, 10],
      [...saxonesFranci, ...franciAlamanni, [5, 50.5], [3, 51.5]]],
    ['alamanni', 'Alamanni', ['Alamanni', 9.3, 48.9], '#a8662f', ['Glauberg', 'near Büdingen', 9.0, 50.0, 6000],
      ['Suomar', 'King', 47, 6, 6, 2], [9.5, 49.4, 12],
      [...franciAlamanni, [7, 48], [8, 47], [10.7, 47.9], [10.6, 49.4]]],
    ['marcomanni', 'Marcomanni', ['Marcomanni', 15.0, 49.7], '#6c8f58', ['Marobudum', 'Prague', 14.4, 50.05, 5000],
      ['Tudric', 'King', 40, 4, 5, 1], [15.4, 49.3, 7],
      [[12.4, 50.4], [14.5, 51.0], [16.5, 50.3], ...marcomanniVandali, [17, 47.6], [14.5, 48], [12.8, 48.5]]],
    ['vandali', 'Vandals', ['Vandali', 20.6, 48.4], '#a5524a', ['Setovia', 'near Košice', 21.0, 48.0, 5000],
      ['Godigisel', 'King', 36, 5, 6, 2], [20.4, 47.5, 8],
      [...marcomanniVandali, [18.8, 45.2], ...back(vandaliGepidae)]],
    ['gepidae', 'Gepids', ['Gepidae', 23.6, 46.8], '#7a6a9c', ['Napoca', 'Cluj-Napoca', 23.59, 46.6, 4000],
      ['Fastida', 'King', 50, 4, 5, 1], [23.0, 46.4, 6],
      [...vandaliGepidae, [21.4, 43.8], ...back(gepidaeGothi)]],
    ['gothi', 'Goths', ['Gothi', 28.8, 47.4], '#c0923c', ['Danparstadir', 'on the Dniester', 29.6, 47.0, 8000],
      ['Viderich', 'King', 27, 6, 7, 2], [28.0, 46.5, 14],
      [...gepidaeGothi, [28, 44.4], [30, 44.4], ...back(gothiHunni)]],
    ['hunni', 'Huns', ['Hunni', 34.5, 47.6], '#8a4f3a', ['Ordu Uldin', 'on the Dnieper', 35.1, 47.6, 9000],
      ['Uldin', 'King', 39, 8, 8, 3], [34.0, 47.2, 16],
      [...gothiHunni, [33, 43.6], ...back(hunniAlani)]],
    ['alani', 'Alans', ['Alani', 41.5, 45.4], '#4f8a78', ['Magas', 'on the Kuban', 41.4, 44.6, 5000],
      ['Respendial', 'King', 34, 6, 6, 2], [42.2, 45.0, 9],
      [...hunniAlani, ...alaniIberia, [48.2, 42.6], [48.2, 44.8], [47.5, 48.5]]],
    ['iberia', 'Iberians', ['Iberia', 43.4, 42.1], '#94713f', ['Armazi', 'Mtskheta', 44.7, 41.8, 15000],
      ['Trdat', 'King', 52, 4, 7, 3], [43.7, 41.7, 5],
      [...alaniIberia, [46.3, 41.0], [45, 40.6], [41, 40.6], [39.6, 41.2]]],
    ['saraceni', 'Saracens', ['Saraceni', 40.6, 31.6], '#b5763a', ['Dumatha', 'Dumat al-Jandal', 39.87, 29.81, 6000],
      ['Mavia', 'Queen', 45, 7, 8, 3, 'f'], [39.6, 31.0, 7],
      [[35.2, 27.8], [35.4, 31], [37, 34], [39.5, 35.7], [42.5, 34.6], [44, 32.6], [46.6, 30.9], [47.6, 28.5], [44, 26.5], [38, 26.4]]],
    ['blemmyes', 'Blemmyes', ['Blemmyes', 34.0, 22.95], '#5f7d3d', ['Primis', 'Qasr Ibrim', 32.0, 22.8, 4000],
      ['Isemne', 'King', 37, 5, 5, 1], [33.2, 23.2, 4],
      [[30, 24.8], [36.8, 24.8], [38, 22], [36, 20], [30, 20]]],
    ['garamantes', 'Garamantes', ['Garamantes', 14.2, 28.2], '#a9803a', ['Garama', 'Germa', 13.06, 26.54, 6000],
      ['Zirgan', 'King', 43, 3, 5, 2], [13.6, 27.4, 3],
      [...back(gaetuliGaramantes), [12.5, 32.2], [18.5, 30.8], [19, 26.5], [16, 25], [10, 25.5]]],
    ['mauri', 'Moors', ['Mauri', -5.0, 32.8], '#8c5a72', ['Tasaccora', 'on the Moulouya', -4.6, 33.0, 8000],
      ['Nubel', 'Chief', 48, 5, 6, 2], [-5.0, 33.6, 5],
      [[-11, 34.2], [-5, 34.6], ...mauriGaetuli, [-8, 29.5], [-11.5, 30]]],
    ['gaetuli', 'Gaetulians', ['Gaetuli', 3.6, 33.6], '#6f8246', ['Vescera', 'Biskra', 5.73, 33.6, 4000],
      ['Masties', 'Chief', 40, 4, 5, 1], [4.6, 33.2, 4],
      [...mauriGaetuli, [2, 29], ...back(gaetuliGaramantes), [6, 35], [2, 35.8]]]
  ];

  /*
   * Where relations stand in the spring of 395, on the scale in rules/diplomacy.js:
   * 0 War, 1 Open Raids, 2 Aggressive, 3 Neutral, 4 Warm, 5 Conciliatory, 6 Allied.
   * id: kin (whose names their children bear), then for the West and the East the
   * level, and the provinces they raid or ask to settle in.
   */
  const relations = {
    picti: ['celtic', [1, 'Britanniae'], [3]],
    scotti: ['celtic', [1, 'Britanniae'], [3]],
    saxones: ['germanic', [1, 'Britanniae', 'Galliae'], [3]],
    franci: ['germanic', [2, 'Galliae'], [3]],
    alamanni: ['germanic', [2, 'Galliae', 'Italia'], [3]],
    marcomanni: ['germanic', [5, 'Pannonia'], [3]], // their queen turned to Rome soon after
    vandali: ['germanic', [3, 'Pannonia'], [3, 'Dacia']],
    gepidae: ['germanic', [3, 'Pannonia'], [2, 'Dacia']],
    gothi: ['germanic', [2, 'Pannonia'], [0, 'Thracia', 'Dacia']], // Alaric's revolt
    hunni: ['steppe', [3], [1, 'Pontica', 'Oriens', 'Thracia']], // over the Caucasus, in 395
    alani: ['steppe', [3], [2, 'Pontica']],
    iberia: ['eastern', [3], [4, 'Pontica']],
    saraceni: ['eastern', [3], [5, 'Oriens']], // Mavia had made her peace
    blemmyes: ['african', [3], [1, 'Aegyptus']],
    garamantes: ['african', [3, 'Tripolitania'], [3, 'Libya']],
    mauri: ['african', [2, 'Mauretania', 'Hispaniae'], [3]],
    gaetuli: ['african', [4, 'Africa', 'Mauretania'], [3]]
  };
  const standing = ([level, ...near]) => ({ level, near });

  window.EMPIRE_TRIBES = rows.map(([id, name, region, colour, seat, ruler, army, outline]) => ({
    id, name, region, colour, seat, army, outline,
    tone: id,
    playable: false,
    tribal: true,
    kin: relations[id][0],
    relations: { west: standing(relations[id][1]), east: standing(relations[id][2]) },
    overseas: id === 'scotti', // no road to the empires
    letter: region[0][0],
    rulerTitle: ruler[1] + ' of the ' + name,
    ruler: {
      id: 'ruler-' + id, name: ruler[0], sex: ruler[6] || 'm', years: ruler[2], command: ruler[3],
      influence: ruler[4], wealth: ruler[5], office: 'ruler', power: id, home: seat[0], relationships: []
    }
  }));
})();

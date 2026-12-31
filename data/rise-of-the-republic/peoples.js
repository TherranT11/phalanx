/*
 * The peoples and cities around Rome and Carthage in 300 BC. Each holds one territory,
 * with a seat, a ruler and an army that defends it. Greek leagues and kingdoms are here
 * too: they are neighbours to deal with, and cannot be played.
 *
 * Outlines are [longitude, latitude] and overrun the two powers on purpose: the map
 * shows only what lies outside them. Neighbours share the same line. Rulers marked with
 * a star in the comments are attested in or near 300 BC; the other names are only of
 * the right kind.
 */
(() => {
  const back = (line) => [...line].reverse();

  // Italy, from the north
  const poValley = [[9.6, 44.6], [10.0, 45.05]];
  const boiiVeneti = [[10.0, 45.05], [10.8, 45.0], [11.6, 44.95], [12.3, 44.9], [13, 44.9]];
  const insubresVeneti = [[10.0, 45.05], [10.2, 45.5], [10.3, 46.2]];
  const liguresInsubres = [[7.2, 45.2], [7.8, 44.8], [8.7, 44.75], [9.6, 44.6]];
  const liguresBoii = [[9.6, 44.6], [10.2, 44.3], [10.6, 44.05]];
  const boiiEtrusci = [[10.6, 44.05], [11.3, 44.05], [11.9, 43.85]];
  const boiiSenones = [[11.9, 43.85], [12.0, 44.05], [12.3, 44.2], [13, 44.5]];
  const etrusciUmbri = [[11.9, 43.85], [12.1, 43.5], [12.35, 43.1], [12.4, 42.7], [12.45, 42.35], [12.6, 41.95]];
  const umbriSenones = [[11.9, 43.85], [12.4, 43.75], [12.8, 43.5]];
  const umbriPicentes = [[12.8, 43.5], [13.0, 43.1], [13.1, 42.8], [13.1, 42.3]];
  const senonesPicentes = [[12.8, 43.5], [13.2, 43.55], [13.6, 43.65], [14.2, 43.8]];
  const samnitesLucani = [[14.4, 40.3], [14.95, 40.5], [15.25, 40.65], [15.6, 40.85], [15.85, 40.95]];
  const lucaniTarentini = [[15.85, 40.95], [16.1, 40.75], [16.35, 40.5], [16.7, 40.25], [17, 40.0]];
  const lucaniBruttii = [[14.5, 39.7], [15.5, 39.7], [15.85, 39.85], [16.3, 39.8], [16.9, 39.75], [17.6, 39.7]];
  const strait = [[15.5, 39.4], [15.4, 38.7], [15.7, 38.28], [15.62, 38.2], [15.6, 38.0], [15.6, 37.75], [16, 37]];

  // Greece
  const illyriiEpirotae = [[19.2, 40.0], [19.9, 40.3], [20.6, 40.1]];
  const illyriiMacedones = [[20.6, 40.1], [20.6, 41.0], [20.6, 42.0]];
  const epirotaeMacedones = [[20.6, 40.1], [21.0, 39.9], [21.2, 39.3], [21.2, 39.0]];
  const macedonesGraeci = [[21.2, 39.0], [22.2, 38.85], [22.9, 38.9], [23.5, 39.0], [24.9, 38.9]];
  const epirotaeGraeci = [[19.2, 38.8], [20.5, 38.8], [21.0, 38.9], [21.2, 39.0]];

  // Gaul and Hispania
  const pyrenees = [[-1.2, 42.4], [0.6, 42.7], [3.3, 42.43], [4, 42.6]];
  const volcaeNorth = [[-2, 44.3], [-1.3, 44.3], [1, 44.3], [3.2, 44.4], [4.6, 44.5]];
  const volcaeMassalia = [[4.6, 44.5], [4.7, 43.75], [4.5, 42.6]];
  const massaliaNorth = [[4.7, 43.75], [5.4, 43.85], [6.6, 44.2]];
  const massaliaLigures = [[6.6, 44.2], [6.7, 43.6], [7.0, 43.0]];
  const alpsWest = [[6.6, 44.2], [6.9, 44.7], [7.2, 45.2]];
  const arverniAllobroges = [[4.6, 44.5], [4.8, 45.7], [4.2, 46.6], [3.8, 47.0], [3.6, 48.5]];
  const turdetaniNorth = [[-7.4, 36.4], [-7.4, 37.6], [-6.6, 38.2], [-5, 38.3], [-3.4, 38.2], [-2.2, 37.9]];
  const turdetaniIberi = [[-2.2, 37.9], [-1.6, 37.5], [-1.2, 37.4], [-0.9, 36.6]];
  const iberiCeltiberi = [[-2.2, 37.9], [-1.6, 39.0], [-1.3, 40.3], [-1.4, 41.4], [-1.2, 42.4]];
  const celtiberiLusitani = [[-5, 38.3], [-5, 39.5], [-5.2, 41], [-5.5, 43], [-5.5, 44.4]];

  // Africa
  const numidaeMauri = [[-2, 35.9], [-1.8, 34.5], [-1.8, 30.5]];

  /*
   * id, people, territory and where its name goes, colour, seat (name, modern name,
   * longitude, latitude, people, tier), ruler (name, title, age, Command, Influence,
   * Wealth, sex if not a man), army (longitude, latitude, legions), outline
   */
  const rows = [
    ['etrusci', 'Etruscans', ['Etruria', 11.35, 43.15], '#4f8a78', ['Velzna', 'near Orvieto', 11.99, 42.65, 25000, 2],
      ['Vel Saties', 'Zilath', 51, 5, 8, 4], [11.7, 42.75, 13],
      [...boiiEtrusci, ...etrusciUmbri, [12.2, 41.6], [10.8, 41.4], [9.98, 42.3], [9.98, 43.8], [10.2, 43.95]]],
    ['umbri', 'Umbrians', ['Umbria', 12.62, 43.0], '#8a7f3c', ['Iguvium', 'Gubbio', 12.58, 43.35, 6000],
      ['Volsus Propertius', 'Uhtur', 43, 4, 5, 1], [12.75, 42.75, 5],
      [...umbriSenones, ...umbriPicentes, [12.6, 41.95], ...back(etrusciUmbri)]],
    ['picentes', 'Picentes', ['Picenum', 13.5, 43.15], '#7a6a9c', ['Asculum', 'Ascoli Piceno', 13.57, 42.85, 8000],
      ['Vidacilius', 'Meddix', 47, 4, 5, 2], [13.55, 43.05, 4],
      [...senonesPicentes, [15, 43.4], [15, 42.4], [13.1, 42.3], ...back(umbriPicentes)]],
    ['senones', 'Senones', ['Senones', 12.95, 43.75], '#a5524a', ['Sena', 'Senigallia', 13.2, 43.71, 5000],
      ['Britomaris', 'King', 36, 7, 6, 2], [12.75, 43.75, 10], // *
      [...umbriSenones, ...senonesPicentes, [14.2, 44.5], ...back(boiiSenones)]],
    ['boii', 'Boii', ['Boii', 11.1, 44.55], '#b08a35', ['Felsina', 'Bologna', 11.34, 44.49, 10000],
      ['Atis', 'King', 42, 6, 6, 2], [10.8, 44.7, 9],
      [...poValley, ...boiiVeneti, [13, 44.5], ...back(boiiSenones), ...back(boiiEtrusci), ...back(liguresBoii)]],
    ['insubres', 'Insubres', ['Insubres', 9.0, 45.3], '#6c8f58', ['Mediolanon', 'Milan', 9.19, 45.46, 10000],
      ['Viridomaros', 'King', 39, 6, 6, 2], [8.8, 45.2, 9],
      [...liguresInsubres, ...poValley, ...insubresVeneti, [9.2, 46.5], [8.2, 46.2], [7.6, 45.8]]],
    ['veneti', 'Veneti', ['Venetia', 11.7, 45.5], '#3f6fa0', ['Patavium', 'Padua', 11.88, 45.41, 15000],
      ['Antenor', 'King', 55, 4, 7, 4], [11.4, 45.25, 6],
      [...boiiVeneti, [13.6, 45.2], [13.9, 45.7], [13.6, 46.4], [12.4, 46.6], [11.2, 46.6], ...back(insubresVeneti)]],
    ['ligures', 'Ligurians', ['Liguria', 8.4, 44.45], '#7d7a4a', ['Genua', 'Genoa', 8.93, 44.41, 6000],
      ['Ennanatus', 'Chief', 44, 5, 4, 1], [8.3, 44.65, 5],
      [...massaliaLigures, [8.5, 43.6], [9.9, 43.7], [10.2, 43.95], ...back(liguresBoii), ...back(liguresInsubres), ...back(alpsWest)]],
    ['samnites', 'Samnites', ['Samnium', 14.75, 41.3], '#a8662f', ['Bovianum', 'Bojano', 14.47, 41.49, 15000, 2],
      ['Gellius Egnatius', 'Meddix Tuticus', 45, 8, 9, 2], [14.6, 41.33, 16], // *
      [...samnitesLucani, [15.9, 41.3], [15, 41.95], [13.6, 41.95], [13.6, 41.3], [14.3, 40.7]]],
    ['lucani', 'Lucanians', ['Lucania', 15.85, 40.35], '#5d8a4a', ['Potentia', 'Potenza', 15.8, 40.64, 8000],
      ['Stenius Statilius', 'Meddix', 41, 5, 5, 2], [15.75, 40.45, 7], // *
      [...samnitesLucani, ...lucaniTarentini, ...back(lucaniBruttii), [14.4, 39.9]]],
    ['bruttii', 'Bruttians', ['Bruttium', 16.4, 39.0], '#8a4f3a', ['Consentia', 'Cosenza', 16.25, 39.3, 8000],
      ['Nauklos', 'Chief', 38, 5, 4, 1], [16.45, 39.15, 5],
      [[15.5, 39.7], [15.85, 39.85], [16.3, 39.8], [16.9, 39.75], [17.6, 39.7], [17.6, 38.8], [16.6, 37.6], ...back(strait)]],
    ['tarentini', 'Tarentines', ['Magna Graecia', 17.3, 40.75], '#b5763a', ['Taras', 'Taranto', 17.23, 40.47, 60000, 2],
      ['Philokles', 'Strategos', 46, 5, 7, 4], [17.0, 40.62, 9],
      [...lucaniTarentini, [18.6, 39.5], [18.9, 40.5], [17.5, 41.6], [16.9, 41.9], [16.1, 41.6], [15.9, 41.3]]],
    ['syracusani', 'Syracusans', ['Syracusae', 14.6, 37.5], '#3f7f8c', ['Syrakousai', 'Syracuse', 15.29, 37.07, 120000, 1],
      ['Agathokles', 'King', 61, 8, 10, 4], [14.35, 37.55, 13], // *
      [...strait, [15.3, 36.2], [13, 36.6], [12.2, 37.5], [12.2, 38.4], [13.9, 38.9], [15.2, 39.0]]],

    // Across the Adriatic
    ['illyrii', 'Illyrians', ['Illyria', 17.6, 43.55], '#6f8246', ['Skodra', 'Shkodër', 19.5, 42.07, 8000],
      ['Glaukias', 'King', 58, 5, 6, 2], [19.7, 41.7, 7], // *
      [...illyriiEpirotae, ...illyriiMacedones, [19.5, 42.9], [18, 43.6], [16.5, 44.4], [15, 45.3], [13.9, 45.7],
        [13.6, 45.2], [13.9, 44.3], [15.5, 43.1], [17.6, 41.9]]],
    ['epirotae', 'Epirots', ['Epirus', 20.55, 39.55], '#8c5a72', ['Ambrakia', 'Arta', 20.99, 39.16, 20000],
      ['Neoptolemos', 'King', 33, 4, 7, 3], [20.6, 39.75, 9], // *
      [...illyriiEpirotae, ...epirotaeMacedones, ...back(epirotaeGraeci)]],
    ['macedones', 'Macedonians', ['Macedonia', 22.0, 40.9], '#a08a3a', ['Pella', 'Pella', 22.52, 40.76, 30000, 2],
      ['Kassandros', 'King', 55, 7, 12, 4], [22.2, 40.65, 20], // *
      [...back(illyriiMacedones), ...epirotaeMacedones, ...macedonesGraeci, [24.9, 40.6], [24.7, 41.4], [23.5, 41.7], [22, 42.1]]],
    ['graeci', 'Greek Leagues', ['Graecia', 22.3, 37.7], '#5f7fa8', ['Korinthos', 'Corinth', 22.88, 37.91, 50000],
      ['Demochares', 'Strategos', 50, 5, 9, 3], [22.4, 38.45, 10],
      [...epirotaeGraeci, ...macedonesGraeci, [24.9, 38.0], [24.6, 37.2], [23.6, 35.9], [21.2, 36.2], [20.2, 37.6]]],

    // Gaul
    ['massilienses', 'Massaliotes', ['Massalia', 5.9, 43.6], '#4d7f86', ['Massalia', 'Marseille', 5.37, 43.3, 30000, 2],
      ['Pytheas', 'Timouchos', 50, 3, 9, 4], [5.3, 43.6, 4], // *
      [...massaliaNorth, ...massaliaLigures, [6, 42.6], [4.5, 42.6]]],
    ['volcae', 'Volcae', ['Volcae', 1.9, 43.6], '#94713f', ['Tolosa', 'Toulouse', 1.44, 43.6, 6000],
      ['Bituitos', 'King', 40, 5, 5, 2], [1.9, 43.4, 7],
      [...pyrenees, [4.5, 42.6], ...back(volcaeMassalia), ...back(volcaeNorth), [-2, 43.4], [-1.8, 43.3]]],
    ['arverni', 'Arverni', ['Arverni', 2.4, 45.6], '#5f7d3d', ['Nemossos', 'near Clermont-Ferrand', 3.1, 45.75, 8000],
      ['Luernios', 'King', 45, 6, 7, 3], [2.8, 45.95, 10],
      [...volcaeNorth, ...arverniAllobroges, [-4, 48.5], [-4, 44.3]]],
    ['allobroges', 'Allobroges', ['Allobroges', 5.6, 45.35], '#7f6a58', ['Vienna', 'Vienne', 4.87, 45.52, 5000],
      ['Brancus', 'King', 37, 5, 5, 1], [5.3, 45.3, 7],
      [...massaliaNorth, ...alpsWest, [7.6, 45.8], [7.0, 46.4], [7.4, 47.6], [7.4, 48.5], ...back(arverniAllobroges)]],

    // Hispania
    ['iberi', 'Iberians', ['Iberi', -0.5, 40.6], '#b5763a', ['Arse', 'Sagunto', -0.28, 39.68, 8000],
      ['Edeco', 'Prince', 41, 4, 5, 2], [-0.8, 39.7, 6],
      [...back(turdetaniIberi), ...iberiCeltiberi, ...pyrenees, [4.6, 41], [4.8, 38.6], [0.6, 37.8]]],
    ['celtiberi', 'Celtiberians', ['Celtiberi', -3.2, 41.1], '#8a5a3f', ['Numantia', 'near Soria', -2.44, 41.81, 5000],
      ['Karos', 'War Leader', 38, 6, 5, 1], [-3.0, 40.9, 8],
      [[-5, 38.3], [-3.4, 38.2], ...iberiCeltiberi, [-1.8, 43.3], [-2, 44.4], ...back(celtiberiLusitani)]],
    ['lusitani', 'Lusitanians', ['Lusitani', -7.4, 39.9], '#4f7a52', ['Evion', 'Alcácer do Sal', -8.51, 38.37, 4000],
      ['Punikos', 'Chief', 35, 5, 4, 1], [-7.2, 39.3, 6],
      [...turdetaniNorth.slice(0, 4), ...celtiberiLusitani, [-11, 44.4], [-11, 36.4]]],
    ['turdetani', 'Turdetani', ['Turdetania', -5.2, 37.65], '#a5803a', ['Carmo', 'Carmona', -5.64, 37.47, 12000],
      ['Argantonios', 'King', 57, 4, 7, 4], [-5.2, 37.5, 6],
      [...turdetaniNorth, ...turdetaniIberi, [-5.2, 35.97]]],

    // Africa
    ['numidae', 'Numidians', ['Numidia', 5.2, 35.8], '#a9803a', ['Cirta', 'Constantine', 6.61, 36.36, 15000],
      ['Ailymas', 'King', 48, 7, 7, 2], [6.4, 35.9, 10], // *
      [...numidaeMauri, [10.6, 30.5], [10.6, 32.8], [9.4, 34.6], [8.8, 36.6], [7.8, 37.6], [5, 37.7], [1, 37.1]]],
    ['mauri', 'Moors', ['Mauri', -4.6, 34.3], '#6a5f8c', ['Volubilis', 'near Meknes', -5.55, 34.07, 5000],
      ['Bagas', 'King', 44, 4, 5, 2], [-4.9, 34.2, 5],
      [...numidaeMauri, [-11, 30.5], [-11, 35], [-6.6, 36.0], [-5.2, 35.95]]]
  ];

  /*
   * Where relations stand in the spring of 300 BC, on the scale in rules/diplomacy.js:
   * 0 War, 1 Open Raids, 2 Aggressive, 3 Neutral, 4 Warm, 5 Conciliatory, 6 Allied.
   * id: kin (whose names their children bear), then for Rome and for Carthage the
   * level, and the provinces they raid or ask to settle in.
   */
  const relations = {
    etrusci: ['etruscan', [2, 'Latium'], [4, 'Sardinia']], // old friends of Carthage
    umbri: ['italic', [1, 'Latium', 'Marsica'], [3]], // Rome is besieging Nequinum
    picentes: ['italic', [5, 'Frentania', 'Marsica'], [3]], // allies of Rome from 299
    senones: ['gallic', [1, 'Latium', 'Marsica'], [3]], // who had burned Rome once
    boii: ['gallic', [2, 'Marsica'], [3]],
    insubres: ['gallic', [3], [3]],
    veneti: ['italic', [4, 'Frentania'], [3]],
    ligures: ['gallic', [3], [3, 'Sardinia']],
    samnites: ['italic', [2, 'Campania', 'Daunia', 'Latium'], [3]], // at peace since 304, for now
    lucani: ['italic', [4, 'Campania', 'Daunia'], [3]],
    bruttii: ['italic', [3, 'Campania'], [3, 'Sicilia']],
    tarentini: ['greek', [3, 'Daunia'], [3, 'Sicilia']],
    syracusani: ['greek', [3], [1, 'Sicilia']], // Agathocles had carried the war to Africa
    illyrii: ['greek', [3, 'Daunia'], [3]],
    epirotae: ['greek', [3, 'Daunia'], [3]],
    macedones: ['greek', [3], [3]],
    graeci: ['greek', [3], [3]],
    massilienses: ['greek', [4, 'Latium'], [2, 'Sardinia']],
    volcae: ['gallic', [3], [3, 'Iberia']],
    arverni: ['gallic', [3], [3]],
    allobroges: ['gallic', [3], [3]],
    iberi: ['iberian', [3], [3, 'Iberia']],
    celtiberi: ['iberian', [3], [2, 'Iberia']],
    lusitani: ['iberian', [3], [2, 'Iberia']],
    turdetani: ['iberian', [3], [5, 'Iberia']],
    numidae: ['african', [3], [2, 'Africa', 'Byzacium']],
    mauri: ['african', [3], [3, 'Iberia', 'Africa']]
  };
  const standing = ([level, ...near]) => ({ level, near });

  window.EMPIRE_CONTENT['rise-of-the-republic'].tribes = rows.map(([id, name, region, colour, seat, ruler, army, outline]) => ({
    id, name, region, colour, seat, army, outline,
    tone: id,
    playable: false,
    tribal: true,
    kin: relations[id][0],
    relations: { rome: standing(relations[id][1]), carthage: standing(relations[id][2]) },
    letter: name[0],
    rulerTitle: ruler[1] + ' of the ' + name,
    ruler: {
      id: 'ruler-' + id, name: ruler[0], sex: ruler[6] || 'm', years: ruler[2], command: ruler[3],
      influence: ruler[4], wealth: ruler[5], office: 'ruler', power: id, home: seat[0], relationships: []
    }
  }));
})();

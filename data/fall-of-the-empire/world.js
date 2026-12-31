/*
 * The Roman world as data: cities, frontiers, peoples and place names.
 * Everything is positioned by [longitude, latitude], so it can be edited
 * without touching the drawing code in the map folder.
 */
(() => {
  // name, modern name, longitude, latitude, tier (1 = always labelled), port
  const cities = [
    // Italia and the islands
    ['Roma', 'Rome', 12.48, 41.89, 1],
    ['Mediolanum', 'Milan', 9.19, 45.46, 2],
    ['Aquileia', 'Aquileia', 13.37, 45.77, 2, 1],
    ['Ravenna', 'Ravenna', 12.20, 44.42, 2, 1],
    ['Genua', 'Genoa', 8.93, 44.41, 3, 1],
    ['Pisae', 'Pisa', 10.40, 43.72, 3, 1],
    ['Neapolis', 'Naples', 14.25, 40.85, 2, 1],
    ['Brundisium', 'Brindisi', 17.94, 40.64, 2, 1],
    ['Tarentum', 'Taranto', 17.23, 40.47, 3, 1],
    ['Rhegium', 'Reggio Calabria', 15.65, 38.11, 3, 1],
    ['Messana', 'Messina', 15.55, 38.19, 3, 1],
    ['Syracusae', 'Syracuse', 15.29, 37.07, 2, 1],
    ['Aleria', 'Aléria', 9.51, 42.10, 3, 1],
    ['Caralis', 'Cagliari', 9.11, 39.22, 3, 1],

    // Britannia
    ['Londinium', 'London', -0.09, 51.51, 1, 1],
    ['Eburacum', 'York', -1.08, 53.96, 2],
    ['Deva', 'Chester', -2.89, 53.19, 3, 1],
    ['Camulodunum', 'Colchester', 0.90, 51.89, 3],

    // Gallia and Germania
    ['Lutetia', 'Paris', 2.35, 48.85, 2],
    ['Lugdunum', 'Lyon', 4.83, 45.76, 1],
    ['Augusta Treverorum', 'Trier', 6.64, 49.76, 2],
    ['Colonia Agrippina', 'Cologne', 6.96, 50.94, 2],
    ['Mogontiacum', 'Mainz', 8.14, 49.97, 2],
    ['Argentoratum', 'Strasbourg', 7.75, 48.58, 3],
    ['Noviomagus', 'Nijmegen', 5.86, 51.84, 3],
    ['Gesoscribate', 'Brest', -4.49, 48.39, 3, 1],
    ['Rotomagus', 'Rouen', 1.10, 49.44, 3, 1],
    ['Avaricum', 'Bourges', 2.40, 47.08, 3],
    ['Vesontio', 'Besançon', 6.02, 47.24, 3],
    ['Burdigala', 'Bordeaux', -0.58, 44.84, 2, 1],
    ['Narbo', 'Narbonne', 3.00, 43.18, 3, 1],
    ['Arelate', 'Arles', 4.63, 43.68, 3, 1],
    ['Massilia', 'Marseille', 5.37, 43.30, 2, 1],

    // Hispania
    ['Tarraco', 'Tarragona', 1.25, 41.12, 2, 1],
    ['Caesaraugusta', 'Zaragoza', -0.88, 41.66, 3],
    ['Legio', 'León', -5.57, 42.60, 3],
    ['Bracara', 'Braga', -8.42, 41.55, 3],
    ['Brigantium', 'A Coruña', -8.40, 43.36, 3, 1],
    ['Toletum', 'Toledo', -4.02, 39.86, 3],
    ['Emerita Augusta', 'Mérida', -6.34, 38.92, 2],
    ['Olisipo', 'Lisbon', -9.14, 38.71, 3, 1],
    ['Corduba', 'Córdoba', -4.78, 37.88, 3],
    ['Hispalis', 'Seville', -5.99, 37.39, 3, 1],
    ['Gades', 'Cádiz', -6.29, 36.53, 2, 1],
    ['Carthago Nova', 'Cartagena', -0.98, 37.60, 2, 1],
    ['Valentia', 'Valencia', -0.38, 39.47, 3, 1],
    ['Palma', 'Palma', 2.65, 39.57, 3, 1],

    // Africa
    ['Tingis', 'Tangier', -5.80, 35.78, 2, 1],
    ['Sala', 'Rabat', -6.83, 34.01, 3, 1],
    ['Caesarea', 'Cherchell', 2.19, 36.61, 2, 1],
    ['Hippo Regius', 'Annaba', 7.75, 36.88, 3, 1],
    ['Carthago', 'Carthage', 10.32, 36.85, 1, 1],
    ['Hadrumetum', 'Sousse', 10.64, 35.82, 3, 1],
    ['Theveste', 'Tébessa', 8.12, 35.40, 3],
    ['Tacape', 'Gabès', 10.10, 33.88, 3, 1],
    ['Lepcis Magna', 'Al-Khums', 14.29, 32.64, 2, 1],
    ['Berenice', 'Benghazi', 20.07, 32.12, 3, 1],
    ['Cyrene', 'Shahhat', 21.86, 32.82, 2],

    // The Danube and the Balkans
    ['Augusta Vindelicum', 'Augsburg', 10.90, 48.37, 3],
    ['Castra Regina', 'Regensburg', 12.10, 49.02, 3],
    ['Lauriacum', 'Enns', 14.47, 48.22, 3],
    ['Vindobona', 'Vienna', 16.37, 48.21, 3],
    ['Carnuntum', 'Petronell', 16.86, 48.12, 2],
    ['Aquincum', 'Budapest', 19.05, 47.56, 2],
    ['Sirmium', 'Sremska Mitrovica', 19.61, 44.97, 2],
    ['Singidunum', 'Belgrade', 20.46, 44.82, 3],
    ['Viminacium', 'Kostolac', 21.22, 44.74, 3],
    ['Sarmizegetusa', 'Ulpia Traiana', 22.79, 45.51, 2],
    ['Porolissum', 'Moigrad', 23.16, 47.18, 3],
    ['Naissus', 'Niš', 21.90, 43.32, 3],
    ['Serdica', 'Sofia', 23.32, 42.70, 2],
    ['Novae', 'Svishtov', 25.39, 43.61, 3],
    ['Dorostorum', 'Silistra', 27.26, 44.12, 3],
    ['Tomis', 'Constanța', 28.66, 44.17, 2, 1],
    ['Hadrianopolis', 'Edirne', 26.56, 41.68, 3],
    ['Salona', 'Solin', 16.48, 43.54, 2, 1],
    ['Dyrrachium', 'Durrës', 19.45, 41.32, 3, 1],
    ['Thessalonica', 'Thessaloniki', 22.94, 40.64, 1, 1],
    ['Athenae', 'Athens', 23.73, 37.98, 1, 1],
    ['Corinthus', 'Corinth', 22.88, 37.91, 3, 1],
    ['Gortyna', 'Gortyn', 24.95, 35.06, 3],
    ['Chersonesus', 'Sevastopol', 33.49, 44.61, 3, 1],
    ['Panticapaeum', 'Kerch', 36.47, 45.35, 3, 1],

    // Asia Minor
    ['Constantinopolis', 'Istanbul', 28.98, 41.01, 1, 1],
    ['Nicaea', 'İznik', 29.72, 40.43, 3],
    ['Pergamon', 'Bergama', 27.18, 39.12, 3],
    ['Smyrna', 'İzmir', 27.14, 38.42, 3, 1],
    ['Ephesus', 'Selçuk', 27.34, 37.94, 2, 1],
    ['Rhodos', 'Rhodes', 28.22, 36.44, 3, 1],
    ['Ancyra', 'Ankara', 32.86, 39.94, 2],
    ['Iconium', 'Konya', 32.49, 37.87, 3],
    ['Caesarea Mazaca', 'Kayseri', 35.49, 38.73, 2],
    ['Sinope', 'Sinop', 35.15, 42.02, 3, 1],
    ['Trapezus', 'Trabzon', 39.72, 41.00, 2, 1],
    ['Paphos', 'Paphos', 32.41, 34.76, 3, 1],
    ['Salamis', 'near Famagusta', 33.90, 35.18, 3, 1],

    // The East
    ['Antiochia', 'Antakya', 36.16, 36.20, 1],
    ['Edessa', 'Şanlıurfa', 38.79, 37.16, 3],
    ['Amida', 'Diyarbakır', 40.23, 37.91, 3],
    ['Nisibis', 'Nusaybin', 41.22, 37.07, 2],
    ['Palmyra', 'Tadmur', 38.27, 34.55, 2],
    ['Damascus', 'Damascus', 36.31, 33.51, 2],
    ['Tyrus', 'Tyre', 35.20, 33.27, 3, 1],
    ['Caesarea Maritima', 'Caesarea', 34.89, 32.50, 3, 1],
    ['Hierosolyma', 'Jerusalem', 35.23, 31.78, 2],
    ['Bostra', 'Bosra', 36.48, 32.52, 3],
    ['Petra', 'Petra', 35.44, 30.33, 3],
    ['Aila', 'Aqaba', 35.00, 29.53, 3, 1],
    ['Artaxata', 'Artashat', 44.55, 39.89, 2],
    ['Ctesiphon', 'Salman Pak', 44.58, 33.09, 1],
    ['Charax', 'near Basra', 47.58, 30.89, 3, 1],

    // Parthia
    ['Singara', 'Sinjar', 41.86, 36.32, 3],
    ['Arbela', 'Erbil', 44.01, 36.19, 2],
    ['Ganzaca', 'near Miandoab', 46.10, 36.97, 3],
    ['Ecbatana', 'Hamadan', 48.52, 34.80, 1],
    ['Rhagae', 'Rey', 51.44, 35.59, 2],
    ['Aspadana', 'Isfahan', 51.67, 32.65, 2],
    ['Susa', 'Shush', 48.25, 32.19, 2],
    ['Istakhr', 'near Persepolis', 52.91, 29.98, 2],
    ['Siraf', 'near Taheri', 52.34, 27.67, 3, 1],
    ['Zadracarta', 'Gorgan', 54.43, 36.84, 3],
    ['Hecatompylos', 'near Damghan', 54.04, 35.96, 2],
    ['Susia', 'near Mashhad', 59.50, 36.50, 3],
    ['Carmana', 'Kerman', 57.08, 30.28, 2],
    ['Harmozia', 'near Minab', 57.05, 27.15, 3, 1],

    // Aegyptus
    ['Alexandria', 'Alexandria', 29.90, 31.20, 1, 1],
    ['Pelusium', 'Tell el-Farama', 32.55, 31.04, 3, 1],
    ['Memphis', 'Mit Rahina', 31.25, 29.85, 2],
    ['Paraetonium', 'Marsa Matruh', 27.24, 31.35, 3, 1],
    ['Ptolemais', 'El Mansha', 31.80, 26.48, 3],
    ['Thebae', 'Luxor', 32.64, 25.70, 2],
    ['Syene', 'Aswan', 32.90, 24.09, 2],
    ['Myos Hormos', 'near Quseir', 34.24, 26.16, 3, 1]
  ].map(([name, modern, lon, lat, tier, port]) => (
    {
      name, modern, lon, lat, tier,
      port: Boolean(port),
      population: window.EMPIRE_CONTENT['fall-of-the-empire'].population[name] * 1000
    }
  ));

  /*
   * Frontiers. Outlines run far out to sea on purpose: the map clips them to the
   * coast. `along` follows a real river course between the two given points.
   */
  const alongRhine = (from, to) => ({ along: 'rhine', from, to });
  const alongDanube = (from, to) => ({ along: 'danube', from, to });

  const BRITAIN_TO_RHINE = [
    [-4.0, 54.6], [-3.3, 54.95], [-2.3, 55.0], [-1.3, 55.0], [0.8, 54.6], [2.6, 52.6], [3.6, 52.1]
  ];
  const SAHARA_WEST = [
    [18.6, 29.9], [16.5, 30.6], [14.5, 31.2], [12.5, 31.5], [10.8, 31.9], [9.4, 32.6],
    [8.6, 33.6], [6.5, 34.3], [4.5, 34.8], [2, 35.1], [0, 34.8], [-1.8, 34.6], [-3.5, 34.6],
    [-5.2, 33.9], [-6.9, 33.8]
  ];
  const ATLANTIC = [
    [-10.5, 34], [-12, 44], [-7, 48.3], [-7, 50], [-5.6, 52], [-5.2, 53.5], [-4.0, 53.7]
  ];
  const EAST_WEST_SPLIT = [
    [20.2, 44.9], [19.4, 44.7], [19.3, 44.0], [19.5, 43.2], [19.2, 42.4], [18.9, 41.8],
    [18.9, 40], [19.2, 37], [19.2, 30.25]
  ];

  const ROME_PARTHIA = [
    [41.9, 40.4], [41.7, 39.6], [41.1, 38.6], [41.2, 37.9], [41.0, 37.3], [40.9, 36.5], [40.6, 35.1]
  ];

  const campaign = {
    // The area the camera may show: Atlantic to eastern Persia, Caledonia to Nubia. The
    // four are where its left, right, top and bottom are measured.
    bounds: [[-11.5, 38], [60, 29], [19, 57.5], [33, 22.4]],
    mapScale: 1,
    // What things are called in this era
    words: {
      ruler: 'Emperor', heir: 'Heir', treasury: 'Roman Treasury', settle: 'Offer Foederati Settlement', pacts: 'foederati',
      vacant: 'With the throne empty'
    },
    /*
     * Rome's two halves can be played; Parthia cannot, and its strength is hidden.
     * Provinces are not listed here: they are the
     * `regions` below that fall inside each outline. Legion counts are modern
     * estimates from the Notitia Dignitatum: about 180 in all, about 92 eastern.
     */
    powers: [
      {
        id: 'west',
        name: 'Western Roman Empire',
        ruler: 'Honorius',
        rulerNote: 'Aged 10. The general Stilicho holds real power.',
        legions: 88,
        regent: 'stilicho', // acts for an emperor under 18
        treasury: 30, // Wealth when the campaign opens
        difficulty: 'Hard',
        difficultyNote: 'A long Rhine and Danube frontier, fed by African grain.',
        tone: 'west',
        adjective: 'Western', short: 'the West', kind: 'Roman', envoysFrom: 'Imperial Chancellery · Mediolanum',
        playable: true,
        outline: [
          ...BRITAIN_TO_RHINE,
          alongRhine([4.0, 51.9], [7.6, 47.6]),
          [8.5, 47.57], [9.2, 47.65], [9.7, 47.5], [10.1, 47.8],
          alongDanube([10.0, 48.4], [20.2, 45.1]),
          ...EAST_WEST_SPLIT, ...SAHARA_WEST, ...ATLANTIC
        ]
      },
      {
        id: 'east',
        name: 'Eastern Roman Empire',
        ruler: 'Arcadius',
        rulerNote: 'Aged about 18. The prefect Rufinus holds real power.',
        legions: 92,
        treasury: 125,
        difficulty: 'Medium',
        difficultyNote: 'Rich Egyptian grain, but Goths, Huns and Parthians to face.',
        tone: 'east',
        adjective: 'Eastern', short: 'the East', kind: 'Roman', envoysFrom: 'Imperial Chancellery · Constantinople',
        playable: true,
        outline: [
          alongDanube([20.2, 45.1], [28.7, 45.2]),
          [29.9, 45.25], [31, 44], [33.5, 43.4], [38, 43], [41, 42], [41.6, 41.5],
          ...ROME_PARTHIA, [39.2, 34.2], [38.6, 33.2], [37.2, 32.2], [36.9, 31.2], [36.2, 30.0],
          [35.6, 29.2], [34.6, 28.0], [34.8, 26.6], [36, 24.3], [33.4, 23.9], [32.4, 23.9],
          [31.6, 24.7], [29.8, 25.0], [28.3, 26.8], [27.8, 28.6], [25, 29.0], [22, 30.0],
          ...[...EAST_WEST_SPLIT].reverse()
        ]
      },
      {
        id: 'parthia',
        name: 'Parthian Empire',
        tone: 'parthia',
        playable: false,
        outline: [
          ...[...ROME_PARTHIA].reverse(),
          // The Caucasus and the Caspian
          [43.0, 41.0], [44.6, 41.1], [45.8, 40.9], [47.0, 40.3], [48.2, 39.9], [49.8, 39.3],
          [51.5, 38.0], [53.4, 37.6], [54.4, 37.6], [55.6, 38.1], [57.5, 38.3], [59.6, 37.8],
          // The eastern marches
          [61.5, 38.3], [63.0, 37.2], [62.6, 35.0], [61.6, 33.0], [61.4, 30.4], [62.2, 27.6], [61.8, 24.4],
          // The Gulf, then up the desert side of the Euphrates
          [58.5, 25.0], [57.2, 25.9], [56.7, 26.6], [56.0, 26.5], [54.6, 26.0], [53.2, 26.4],
          [52.0, 27.2], [50.8, 28.4], [49.6, 29.3], [48.7, 29.6], [48.0, 29.9], [47.2, 30.3],
          [46.0, 30.9], [44.6, 31.5], [43.5, 32.6], [42.4, 33.4], [41.4, 34.2]
        ]
      }
    ],
    capitals: ['Mediolanum', 'Constantinopolis', 'Ctesiphon'],
    provincialCapitals: {
      Britanniae: 'Londinium', Galliae: 'Augusta Treverorum', Viennensis: 'Arelate',
      Hispaniae: 'Emerita Augusta', Italia: 'Mediolanum', Africa: 'Carthago',
      Mauretania: 'Caesarea', Tripolitania: 'Lepcis Magna', Pannonia: 'Sirmium',
      Dacia: 'Serdica', Macedonia: 'Thessalonica', Thracia: 'Constantinopolis',
      Asiana: 'Ephesus', Pontica: 'Ancyra', Oriens: 'Antiochia',
      Aegyptus: 'Alexandria', Libya: 'Cyrene',
      Armenia: 'Artaxata', Atropatene: 'Ganzaca', Mesopotamia: 'Nisibis', Babylonia: 'Ctesiphon',
      Media: 'Ecbatana', Susiana: 'Susa', Persis: 'Istakhr', Parthia: 'Hecatompylos',
      Carmania: 'Carmana'
    },
    // Farms by province, as [longitude, latitude]. Richer provinces have more.
    farms: {
      Britanniae: [[-0.2, 52.6], [-1.9, 51.5], [-1.9, 53.4]],
      Galliae: [[3.2, 49.7], [1.3, 48.2], [-1.6, 48.1], [4.3, 48.3], [6.3, 48.4]],
      Viennensis: [[0.6, 43.9], [0.4, 46.3], [2.0, 43.4], [4.9, 44.5]],
      Hispaniae: [[-5.2, 37.4], [-4.7, 41.9], [-2.9, 41.0], [-1.5, 41.2], [-8.1, 39.3]],
      Italia: [[8.3, 45.2], [11.6, 45.2], [11.0, 44.5], [15.5, 41.4], [14.1, 37.4],
        [13.3, 37.7], [17.0, 40.8], [11.9, 42.7]],
      Africa: [[9.3, 36.5], [9.8, 35.8], [8.0, 36.3], [9.0, 35.4], [10.3, 34.9], [6.9, 36.2]],
      Mauretania: [[3.3, 36.3], [-0.4, 35.5]],
      Tripolitania: [[13.3, 32.6], [11.4, 33.1]],
      Pannonia: [[18.6, 46.6], [16.8, 46.5], [18.9, 45.4], [16.6, 47.5]],
      Dacia: [[21.2, 44.2], [22.6, 43.7], [21.2, 43.0]],
      Macedonia: [[22.4, 39.5], [22.0, 40.9], [22.3, 37.2], [20.0, 40.6]],
      Thracia: [[25.2, 42.2], [26.6, 42.3], [27.4, 43.6], [25.8, 43.1], [27.0, 41.2],
        [26.1, 41.3], [28.1, 43.8]],
      Asiana: [[28.2, 38.5], [30.0, 38.2], [31.7, 38.5], [28.1, 39.6]],
      Pontica: [[31.7, 40.2], [34.2, 39.4], [37.2, 40.2], [37.8, 39.4]],
      Oriens: [[37.2, 36.5], [38.8, 36.6], [36.8, 34.9], [35.7, 32.7], [35.5, 37.0]],
      Aegyptus: [[30.6, 31.0], [31.6, 30.8], [31.8, 30.3], [30.8, 29.2], [30.8, 28.2], [31.1, 27.2], [32.9, 25.1]],
      Libya: [[21.0, 32.3], [22.6, 32.5]],
      Armenia: [[43.3, 40.2], [46.9, 40.1], [44.7, 40.6]],
      Atropatene: [[46.6, 38.2], [47.9, 37.5], [46.9, 36.8]],
      Mesopotamia: [[42.8, 35.7], [43.2, 36.9], [44.4, 35.5]],
      Babylonia: [[44.4, 32.3], [45.4, 32.4], [46.2, 32.0], [45.8, 31.3], [44.2, 33.7], [46.9, 31.3]],
      Susiana: [[48.6, 31.4], [48.9, 32.3]],
      Media: [[48.8, 34.2], [50.6, 35.0], [51.3, 33.4], [47.5, 34.9]],
      Persis: [[52.2, 29.4], [53.7, 30.5], [51.2, 29.8]],
      Parthia: [[55.3, 36.2], [58.0, 36.2], [59.0, 35.4]],
      Carmania: [[59.2, 31.5], [57.6, 31.0], [58.6, 30.2]]
    },
    /*
     * Starting armies: owner, number, name, longitude, latitude, legions.
     * Each side's legions add up to the total on its faction card. Parthian
     * strengths are guesses, and stay hidden from the player until a battle reveals
     * them. Commanders are characters: see handOutTitles in rules/characters.js.
     * A legion of this period is about 1,000 men.
     */
    menPerLegion: 1000,
    // Names for rebel leaders, by who rules the province
    // What a province calls itself, and its people, if rebels take its capital, and its colour then
    breakaways: {
      Britanniae: ['Prydain', 'Britons', '#2f7f6d'], Galliae: ['Imperium Galliarum', 'Gauls', '#3d6fa8'],
      Viennensis: ['Aquitania', 'Aquitanians', '#c28a2c'], Hispaniae: ['Regnum Hispanum', 'Hispanians', '#b8862b'],
      Italia: ['Regnum Italiae', 'Italians', '#3f8a4c'], Africa: ['Africa Libera', 'Africans', '#c47f2a'],
      Mauretania: ['Altava', 'Mauretanians', '#5c7d3c'], Tripolitania: ['Regio Syrtica', 'Tripolitans', '#3f8294'],
      Pannonia: ['Regnum Pannoniae', 'Pannonians', '#4a7fa0'], Dacia: ['Dacia Libera', 'Dacians', '#b98d2e'],
      Macedonia: ['Makedonia', 'Macedonians', '#3b78b5'], Thracia: ['Thrakia', 'Thracians', '#2f8577'],
      Asiana: ['Ionia', 'Ionians', '#3a86b0'], Pontica: ['Kappadokia', 'Cappadocians', '#b57a2e'],
      Oriens: ['Suria', 'Syrians', '#4c8a4a'], Aegyptus: ['Keme', 'Egyptians', '#c9a227'],
      Libya: ['Kyrenaia', 'Cyrenaeans', '#3c8a8a'], Armenia: ['Hayk', 'Armenians', '#c07a2a'],
      Atropatene: ['Adurbadagan', 'Atropatenians', '#4f8a5a'], Mesopotamia: ['Osroene', 'Osroenians', '#3f79a5'],
      Babylonia: ['Babil', 'Babylonians', '#b8922f'], Media: ['Mada', 'Medes', '#3f8a80'],
      Susiana: ['Elymais', 'Elymaeans', '#7d8a34'], Persis: ['Parsa', 'Persians', '#2f6f9f'],
      Parthia: ['Hyrcania', 'Hyrcanians', '#4d8a45'], Carmania: ['Kerman', 'Carmanians', '#c08432']
    },
    rebelLeaders: {
      west: ['Tibatto', 'Amandus', 'Maternus', 'Firmus', 'Vindex', 'Sacrovir', 'Florus', 'Calpurnius'],
      east: ['Theodoros', 'Leontios', 'Zenon', 'Eunus', 'Patricius', 'Longinus', 'Barsabas', 'Kyrillos'],
      parthia: ['Mazdak', 'Bahram', 'Gushnasp', 'Farrukh', 'Artaban', 'Mihran', 'Rostam', 'Kaveh']
    },
    armies: [
      ['west', 'I', 'Army of Italy', 10.6, 45.1, 24],
      ['west', 'II', 'Army of Gaul', 5.0, 49.2, 22],
      ['west', 'III', 'Army of Pannonia', 17.7, 47.0, 14],
      ['west', 'IV', 'Army of Britain', -1.5, 52.6, 7],
      ['west', 'V', 'Army of Hispania', -3.9, 41.4, 8],
      ['west', 'VI', 'Army of Africa', 8.8, 36.1, 13],
      ['east', 'I', 'Imperial Army', 27.9, 41.4, 24],
      ['east', 'II', 'Army of Thrace', 26.8, 43.0, 19],
      ['east', 'III', 'Army of Dacia', 21.6, 43.7, 15],
      ['east', 'IV', 'Army of the East', 37.25, 35.9, 20],
      ['east', 'V', 'Army of Armenia', 38.6, 39.7, 6],
      ['east', 'VI', 'Army of Egypt', 30.9, 30.4, 8],
      ['parthia', '1', 'Royal Army', 45.5, 33.2, 22],
      ['parthia', '2', 'Army of Mesopotamia', 42.4, 36.7, 14],
      ['parthia', '3', 'Army of the Araxes', 45.8, 39.6, 10],
      ['parthia', '4', 'Army of Media', 49.6, 34.7, 12],
      ['parthia', '5', 'Army of Persis', 53.4, 29.2, 9],
      ['parthia', '6', 'Army of the Eastern March', 56.6, 36.4, 15]
    ],
    settling: true, // peoples may be let in to settle
    // First names for children born during the game
    babyNames: {
      west: {
        m: ['Valentinian', 'Gratian', 'Maximus', 'Petronius', 'Avitus', 'Majorian', 'Severus', 'Anthemius', 'Glycerius', 'Romulus', 'Ambrosius', 'Paulinus', 'Ausonius', 'Decentius', 'Felix', 'Lucius', 'Marcus', 'Julianus'],
        f: ['Justina', 'Constantia', 'Eudocia', 'Honoria', 'Marcella', 'Paula', 'Melania', 'Fabiola', 'Lucilla', 'Aurelia', 'Flavia', 'Julia', 'Valeria', 'Severa', 'Justa', 'Clementia']
      },
      east: {
        m: ['Theodosius', 'Marcian', 'Leo', 'Zeno', 'Basil', 'Gregory', 'Constantine', 'Procopius', 'Themistius', 'Alexander', 'Priscus', 'Nestor', 'Eusebius', 'Hermias', 'Isidore', 'Demetrius', 'Theon', 'Cyrus'],
        f: ['Pulcheria', 'Flaccilla', 'Marina', 'Arcadia', 'Athenais', 'Macrina', 'Euphemia', 'Ariadne', 'Verina', 'Helena', 'Theodora', 'Sophia', 'Irene', 'Anastasia', 'Thekla', 'Zoe']
      },
      parthia: {
        m: ['Ardashir', 'Shapur', 'Narseh', 'Bahram', 'Yazdegerd', 'Peroz', 'Kavad', 'Khosrow', 'Mithridates', 'Vologases', 'Artabanus', 'Orodes', 'Pacorus', 'Farrukh'],
        f: ['Shirin', 'Purandokht', 'Azarmidokht', 'Anahita', 'Mihrdokht', 'Narsedokht', 'Roxana', 'Rodogune', 'Ifra', 'Musa', 'Yazdandokht']
      }
    },
    regions: [
      ['Britanniae', -1.6, 52.6], ['Galliae', 3.2, 48.0], ['Viennensis', 1.4, 44.6],
      ['Hispaniae', -4.0, 40.7], ['Italia', 11.6, 43.3], ['Africa', 7.4, 35.9],
      ['Mauretania', 0.4, 35.5], ['Pannonia', 17.3, 46.4], ['Dacia', 22.4, 43.9],
      ['Macedonia', 21.4, 41.5], ['Thracia', 26.1, 42.4], ['Asiana', 29.4, 38.5],
      ['Pontica', 36.6, 40.0], ['Oriens', 38.7, 35.4], ['Aegyptus', 30.3, 27.9],
      ['Tripolitania', 13.2, 32.0], ['Libya', 23.2, 31.4],
      ['Armenia', 43.4, 40.3], ['Atropatene', 47.2, 37.8], ['Mesopotamia', 42.9, 35.4],
      ['Babylonia', 45.2, 32.0], ['Media', 50.3, 33.9], ['Susiana', 49.0, 31.4],
      ['Persis', 52.6, 30.9], ['Parthia', 58.0, 34.4], ['Carmania', 57.4, 31.5]
    ],
    // Peoples with no part in the game yet. The rest are in peoples.js.
    peoples: [
      ['Burgundiones', 12.2, 49.9], ['Thuringi', 12.0, 51.7], ['Langobardi', 15.4, 51.8],
      ['Albania', 47.6, 41.0], ['Chionitae', 58.5, 40.6]
    ]
  };

  const seas = [
    ['Oceanus Atlanticus', -8.9, 46.6], ['Mare Germanicum', 3.6, 55.4],
    ['Mare Internum', 18.6, 34.9], ['Mare Tyrrhenum', 12.0, 40.0],
    ['Mare Adriaticum', 15.5, 42.9], ['Pontus Euxinus', 34.2, 43.2],
    ['Mare Caspium', 50.6, 42.6], ['Mare Suebicum', 18.6, 56.2],
    ['Sinus Arabicus', 36.6, 24.3], ['Mare Aegaeum', 25.0, 38.7],
    ['Sinus Persicus', 51.2, 27.6]
  ];

  window.EMPIRE_CONTENT['fall-of-the-empire'].data = { campaign, cities, seas };
})();

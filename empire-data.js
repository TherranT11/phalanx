/*
 * The Roman world as data: cities, frontiers, peoples and place names.
 * Everything is positioned by [longitude, latitude], so it can be edited
 * without touching the drawing code in empire.js.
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
    ['Hadrianopolis', 'Edirne', 26.56, 41.68, 3, 0, { 117: 'Uscudama' }],
    ['Salona', 'Solin', 16.48, 43.54, 2, 1],
    ['Dyrrachium', 'Durrës', 19.45, 41.32, 3, 1],
    ['Thessalonica', 'Thessaloniki', 22.94, 40.64, 1, 1],
    ['Athenae', 'Athens', 23.73, 37.98, 1, 1],
    ['Corinthus', 'Corinth', 22.88, 37.91, 3, 1],
    ['Gortyna', 'Gortyn', 24.95, 35.06, 3],
    ['Chersonesus', 'Sevastopol', 33.49, 44.61, 3, 1],
    ['Panticapaeum', 'Kerch', 36.47, 45.35, 3, 1],

    // Asia Minor
    ['Constantinopolis', 'Istanbul', 28.98, 41.01, 1, 1, { 117: 'Byzantium' }],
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

    // Aegyptus
    ['Alexandria', 'Alexandria', 29.90, 31.20, 1, 1],
    ['Pelusium', 'Tell el-Farama', 32.55, 31.04, 3, 1],
    ['Memphis', 'Mit Rahina', 31.25, 29.85, 2],
    ['Paraetonium', 'Marsa Matruh', 27.24, 31.35, 3, 1],
    ['Ptolemais', 'El Mansha', 31.80, 26.48, 3],
    ['Thebae', 'Luxor', 32.64, 25.70, 2],
    ['Syene', 'Aswan', 32.90, 24.09, 2],
    ['Myos Hormos', 'near Quseir', 34.24, 26.16, 3, 1]
  ].map(([name, modern, lon, lat, tier, port, names]) => (
    { name, modern, lon, lat, tier, port: Boolean(port), names: names || {} }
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

  const eras = {
    395: {
      note: 'The Empire divided',
      powers: [
        {
          name: 'Western Empire',
          tone: 'west',
          outline: [
            ...BRITAIN_TO_RHINE,
            alongRhine([4.0, 51.9], [7.6, 47.6]),
            [8.5, 47.57], [9.2, 47.65], [9.7, 47.5], [10.1, 47.8],
            alongDanube([10.0, 48.4], [20.2, 45.1]),
            ...EAST_WEST_SPLIT, ...SAHARA_WEST, ...ATLANTIC
          ]
        },
        {
          name: 'Eastern Empire',
          tone: 'east',
          outline: [
            alongDanube([20.2, 45.1], [28.7, 45.2]),
            [29.9, 45.25], [31, 44], [33.5, 43.4], [38, 43], [41, 42], [41.6, 41.5],
            [41.9, 40.4], [41.7, 39.6], [41.1, 38.6], [41.2, 37.9], [41.0, 37.3], [40.9, 36.5],
            [40.6, 35.1], [39.2, 34.2], [38.6, 33.2], [37.2, 32.2], [36.9, 31.2], [36.2, 30.0],
            [35.6, 29.2], [34.6, 28.0], [34.8, 26.6], [36, 24.3], [33.4, 23.9], [32.4, 23.9],
            [31.6, 24.7], [29.8, 25.0], [28.3, 26.8], [27.8, 28.6], [25, 29.0], [22, 30.0],
            ...[...EAST_WEST_SPLIT].reverse()
          ]
        }
      ],
      capitals: ['Mediolanum', 'Constantinopolis'],
      regions: [
        ['Britanniae', -1.6, 52.6], ['Galliae', 3.2, 48.0], ['Viennensis', 1.4, 44.6],
        ['Hispaniae', -4.0, 40.7], ['Italia', 11.6, 43.3], ['Africa', 7.4, 35.9],
        ['Mauretania', 0.4, 35.5], ['Pannonia', 17.3, 46.4], ['Dacia', 22.4, 43.9],
        ['Macedonia', 21.4, 41.5], ['Thracia', 26.1, 42.4], ['Asiana', 29.4, 38.5],
        ['Pontica', 36.6, 40.0], ['Oriens', 38.7, 35.4], ['Aegyptus', 30.3, 27.9],
        ['Tripolitania', 13.2, 32.0], ['Libya', 23.2, 31.4]
      ],
      peoples: [
        ['Picti', -4.0, 57.0], ['Scotti', -7.8, 53.3], ['Saxones', 9.2, 53.3],
        ['Franci', 7.9, 51.5], ['Alamanni', 9.3, 48.9], ['Burgundiones', 10.6, 50.1],
        ['Thuringi', 11.7, 51.4], ['Langobardi', 15.4, 51.6], ['Marcomanni', 15.0, 49.7],
        ['Vandali', 20.6, 48.4], ['Gepidae', 22.8, 47.4], ['Ostrogothi', 29.6, 47.4],
        ['Hunni', 33.5, 47.6], ['Alani', 41.5, 45.4], ['Iberia', 44.4, 41.9],
        ['Albania', 47.6, 41.0], ['Armenia', 43.8, 40.6], ['Sasanian Empire', 47.0, 34.6],
        ['Saraceni', 40.6, 31.6], ['Mauri', -3.4, 33.2], ['Gaetuli', 3.6, 33.6],
        ['Garamantes', 14.2, 28.2], ['Blemmyes', 34.0, 22.9]
      ]
    },
    117: {
      note: 'The Empire at its greatest extent',
      powers: [
        {
          name: 'Roman Empire',
          tone: 'west',
          outline: [
            ...BRITAIN_TO_RHINE,
            alongRhine([4.0, 51.9], [7.35, 50.5]),
            [8.0, 50.25], [8.5, 50.4], [8.95, 50.45], [9.0, 49.95], [9.4, 49.4], [9.7, 48.85],
            [10.6, 49.05], [11.4, 48.95],
            alongDanube([11.8, 48.9], [20.5, 44.85]),
            [21.3, 44.85], [21.4, 45.7], [22.0, 46.6], [22.8, 47.25], [23.8, 47.45],
            [24.8, 47.2], [25.7, 46.4], [26.1, 45.8], [25.2, 45.4], [24.8, 44.6],
            alongDanube([24.7, 43.7], [28.7, 45.2]),
            [29.9, 45.25], [31, 44], [33.5, 43.4], [38, 43], [41, 42.4], [41.7, 42.1],
            [43.2, 41.7], [45.0, 41.4], [46.5, 41.0], [48.2, 40.2], [49.5, 39.5], [48.8, 38.5],
            [47.2, 38.6], [45.9, 37.6], [45.6, 36.4], [45.9, 35.2], [46.0, 34.0], [46.8, 33.0],
            [47.9, 31.6], [48.8, 30.4], [49, 29.7], [47.9, 29.9], [46.6, 30.6], [45, 31.2],
            [43.6, 32.4], [42.0, 33.6], [40.6, 34.2], [39.4, 33.6], [38.8, 32.4], [39.3, 31.2],
            [40.4, 30.2], [40.0, 28.8], [38.9, 27.2], [37.6, 25.9], [36.6, 25.4], [36, 24],
            [35.9, 23.6], [34, 23.3], [32.8, 22.9], [32.2, 23.4], [31, 24.4], [29.8, 24.9],
            [28.3, 26.8], [26.5, 28.3], [24, 29.2], [22, 30], [19.2, 30.2],
            ...SAHARA_WEST, ...ATLANTIC
          ]
        },
        {
          name: 'Client peoples: Jazyges',
          tone: 'client',
          outline: [
            alongDanube([19.0, 47.75], [20.5, 44.85]),
            [21.3, 44.85], [21.4, 45.7], [22.0, 46.6], [22.8, 47.25], [21.5, 48.0], [20, 48.1]
          ]
        },
        {
          name: 'Client peoples: Roxolani',
          tone: 'client',
          outline: [
            alongDanube([24.7, 43.7], [28.1, 45.45]),
            [27.9, 46.0], [26.3, 46.2], [26.1, 45.8], [25.2, 45.4], [24.8, 44.6]
          ]
        },
        {
          name: 'Client kingdom: Bosporus',
          tone: 'client',
          outline: [
            [34.6, 45.5], [36.7, 45.7], [38.0, 45.5], [38.2, 44.3], [37.3, 44.3], [35.2, 44.3],
            [33.2, 44.2], [33.2, 44.9]
          ]
        },
        {
          name: 'Client kingdoms: Caucasus',
          tone: 'client',
          outline: [
            [38.5, 44.0], [41, 43.6], [43.5, 43.0], [45.5, 42.7], [47.5, 42.0], [49.5, 41.6],
            [50.6, 40.3], [49.5, 39.5], [48.2, 40.2], [46.5, 41.0], [45.0, 41.4], [43.2, 41.7],
            [41.7, 42.1], [41, 42.4], [39, 43.3]
          ]
        }
      ],
      capitals: ['Roma'],
      regions: [
        ['Britannia', -1.6, 52.6], ['Gallia', 3.0, 48.0], ['Aquitania', 0.3, 45.7],
        ['Germania', 7.2, 49.3], ['Tarraconensis', -2.4, 41.5], ['Lusitania', -7.6, 39.6],
        ['Baetica', -4.9, 37.3], ['Italia', 11.6, 43.3], ['Mauretania', 0.4, 35.5],
        ['Africa', 9.0, 35.8], ['Raetia', 10.6, 47.6], ['Noricum', 14.2, 47.3],
        ['Pannonia', 17.6, 46.6], ['Dalmatia', 17.4, 44.2], ['Dacia', 24.0, 46.3],
        ['Moesia', 23.4, 43.3], ['Thracia', 26.0, 42.0], ['Macedonia', 21.4, 41.5],
        ['Achaia', 22.2, 38.6], ['Asia', 28.8, 38.6], ['Galatia', 32.6, 39.0],
        ['Cappadocia', 36.6, 39.4], ['Armenia', 43.0, 40.2], ['Syria', 38.5, 35.4],
        ['Mesopotamia', 42.4, 36.2], ['Assyria', 44.3, 35.0], ['Babylonia', 45.6, 31.9],
        ['Judaea', 35.9, 30.8], ['Arabia', 37.9, 29.6], ['Aegyptus', 30.3, 27.9],
        ['Cyrenaica', 22.6, 31.2], ['Tripolitania', 13.2, 32.0]
      ],
      peoples: [
        ['Caledonii', -4.0, 57.0], ['Hiberni', -7.8, 53.3], ['Frisii', 6.0, 53.0],
        ['Chatti', 9.3, 51.2], ['Cherusci', 9.7, 52.3], ['Suebi', 12.5, 52.4],
        ['Hermunduri', 11.3, 50.3], ['Marcomanni', 14.6, 49.8], ['Quadi', 17.8, 48.9],
        ['Burgundiones', 16.4, 52.4], ['Lugii', 18.6, 51.3], ['Jazyges', 20.3, 46.7],
        ['Roxolani', 26.6, 44.9], ['Bastarnae', 28.3, 47.2], ['Sarmatae', 34.5, 47.8],
        ['Alani', 41.5, 45.4], ['Iberia', 44.2, 42.3], ['Albania', 47.6, 41.5],
        ['Parthian Empire', 49.0, 34.4], ['Mauri', -3.4, 33.2], ['Gaetuli', 3.6, 33.6],
        ['Garamantes', 14.2, 28.2]
      ]
    }
  };

  const seas = [
    ['Oceanus Atlanticus', -8.9, 46.6], ['Mare Germanicum', 3.6, 55.4],
    ['Mare Internum', 18.6, 34.9], ['Mare Tyrrhenum', 12.0, 40.0],
    ['Mare Adriaticum', 15.5, 42.9], ['Pontus Euxinus', 34.2, 43.2],
    ['Mare Caspium', 50.6, 42.6], ['Mare Suebicum', 18.6, 56.2],
    ['Sinus Arabicus', 36.6, 24.3], ['Mare Aegaeum', 25.0, 38.7]
  ];

  const rivers = [
    ['Rhenus', 7.9, 49.2], ['Danubius', 18.9, 46.7], ['Rhodanus', 4.8, 44.6],
    ['Liger', 0.6, 47.4], ['Padus', 10.6, 45.05], ['Iberus', -0.4, 41.4],
    ['Tagus', -5.4, 39.8], ['Nilus', 31.0, 28.0], ['Euphrates', 40.2, 34.9],
    ['Tigris', 43.3, 35.6]
  ];

  // Ridge lines, drawn as small peaks.
  const mountains = [
    { size: 1.3, line: [[6.6, 44.2], [6.9, 45.6], [8.4, 46.3], [10.5, 46.8], [12.6, 47.0], [14.4, 46.7]] },
    { size: 1.0, line: [[-1.2, 42.9], [0.4, 42.7], [2.2, 42.5]] },
    { size: 0.7, line: [[-6.8, 42.9], [-4.6, 43.0], [-3.2, 43.0]] },
    { size: 0.8, line: [[-4.2, 37.0], [-3.0, 37.1], [-2.2, 37.9]] },
    { size: 0.8, line: [[9.6, 44.4], [11.2, 44.0], [12.9, 43.1], [13.7, 42.2], [14.8, 41.3], [15.9, 40.4], [16.3, 39.3]] },
    { size: 0.9, line: [[14.8, 45.2], [16.4, 44.2], [18.0, 43.4], [19.8, 42.5]] },
    { size: 0.8, line: [[20.6, 41.2], [21.1, 40.0], [21.6, 38.9]] },
    { size: 0.8, line: [[23.2, 43.0], [24.8, 42.75], [26.6, 42.8]] },
    { size: 1.0, line: [[19.6, 49.2], [21.8, 49.0], [24.0, 48.2], [25.3, 47.2], [26.2, 46.0], [25.2, 45.55], [23.2, 45.4]] },
    { size: 1.1, line: [[-7.0, 31.4], [-5.2, 32.4], [-3.6, 33.6]] },
    { size: 0.8, line: [[1.2, 35.6], [3.8, 36.2], [6.2, 35.5]] },
    { size: 1.0, line: [[29.8, 36.9], [31.8, 37.0], [33.6, 37.0], [35.3, 37.7], [37.4, 38.1], [39.6, 38.5], [42.0, 38.1]] },
    { size: 0.8, line: [[36.2, 40.6], [38.4, 40.5], [40.6, 40.7]] },
    { size: 1.4, line: [[40.4, 43.5], [42.6, 43.0], [44.6, 42.7], [46.6, 42.1], [48.0, 41.4]] },
    { size: 1.2, line: [[45.0, 36.6], [46.4, 35.2], [48.0, 33.6], [50.2, 32.0], [51.8, 30.6]] },
    { size: 0.6, line: [[35.9, 33.6], [36.2, 34.4]] }
  ];

  window.EMPIRE_DATA = { defaultEra: 395, cities, eras, seas, rivers, mountains };
})();

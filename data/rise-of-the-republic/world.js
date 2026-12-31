/*
 * The western Mediterranean in 300 BC: cities, the two powers, their farms and armies.
 * Everything is positioned by [longitude, latitude].
 */
(() => {
  // name, modern name, longitude, latitude, tier (1 = always labelled), port, thousands of people
  const cities = [
    // Roman Italy
    ['Roma', 'Rome', 12.48, 41.89, 1, 0, 150],
    ['Ostia', 'Ostia Antica', 12.29, 41.76, 3, 1, 3],
    ['Caere', 'Cerveteri', 12.10, 42.00, 3, 0, 20],
    ['Praeneste', 'Palestrina', 12.89, 41.84, 3, 0, 15],
    ['Antium', 'Anzio', 12.63, 41.45, 3, 1, 8],
    ['Tarracina', 'Terracina', 13.24, 41.29, 3, 1, 5],
    ['Fregellae', 'near Ceprano', 13.55, 41.55, 3, 0, 10],
    ['Capua', 'Santa Maria Capua Vetere', 14.25, 41.09, 1, 0, 80],
    ['Neapolis', 'Naples', 14.25, 40.85, 2, 1, 40],
    ['Nola', 'Nola', 14.53, 40.93, 3, 0, 20],
    ['Alba Fucens', 'near Avezzano', 13.41, 42.08, 2, 0, 12],
    ['Sulmo', 'Sulmona', 13.93, 42.05, 3, 0, 6],
    ['Anxanum', 'Lanciano', 14.39, 42.23, 2, 0, 10],
    ['Histonium', 'Vasto', 14.71, 42.11, 3, 1, 6],
    ['Luceria', 'Lucera', 15.34, 41.51, 2, 0, 20],
    ['Arpi', 'near Foggia', 15.54, 41.57, 3, 0, 25],
    ['Canusium', 'Canosa di Puglia', 16.07, 41.22, 3, 0, 20],

    // Carthage and its lands
    ['Carthago', 'Carthage', 10.32, 36.85, 1, 1, 300],
    ['Utica', 'near Zana', 10.06, 37.06, 3, 1, 40],
    ['Hippo Diarrhytus', 'Bizerte', 9.86, 37.27, 3, 1, 15],
    ['Hippo Regius', 'Annaba', 7.75, 36.88, 3, 1, 20],
    ['Sicca', 'El Kef', 8.70, 36.18, 3, 0, 10],
    ['Aspis', 'Kelibia', 11.09, 36.84, 3, 1, 10],
    ['Hadrumetum', 'Sousse', 10.64, 35.82, 2, 1, 35],
    ['Thapsus', 'near Teboulba', 11.03, 35.62, 3, 1, 10],
    ['Tacape', 'Gabès', 10.10, 33.88, 3, 1, 10],
    ['Sabratha', 'Sabratha', 12.48, 32.79, 3, 1, 10],
    ['Oea', 'Tripoli', 13.19, 32.89, 3, 1, 15],
    ['Lepcis', 'Al-Khums', 14.29, 32.64, 2, 1, 25],
    ['Lilybaeum', 'Marsala', 12.44, 37.80, 2, 1, 30],
    ['Panormus', 'Palermo', 13.36, 38.12, 2, 1, 40],
    ['Selinus', 'Selinunte', 12.83, 37.59, 3, 1, 10],
    ['Caralis', 'Cagliari', 9.11, 39.23, 2, 1, 20],
    ['Tharros', 'near Oristano', 8.44, 39.87, 3, 1, 8],
    ['Olbia', 'Olbia', 9.50, 40.92, 3, 1, 6],
    ['Alalia', 'Aléria', 9.51, 42.10, 3, 1, 8],
    ['Gadir', 'Cádiz', -6.29, 36.52, 2, 1, 30],
    ['Malaka', 'Málaga', -4.42, 36.72, 3, 1, 10],
    ['Abdera', 'Adra', -3.02, 36.75, 3, 1, 6],

    // The rest of Italy and Sicily. The seats of the peoples are in peoples.js.
    ['Tarquinii', 'Tarquinia', 11.76, 42.25, 3, 0, 20],
    ['Arretium', 'Arezzo', 11.88, 43.46, 3, 0, 20],
    ['Pisae', 'Pisa', 10.40, 43.72, 3, 1, 10],
    ['Ariminum', 'Rimini', 12.57, 44.06, 3, 1, 5],
    ['Ancona', 'Ancona', 13.51, 43.61, 3, 1, 8],
    ['Mantua', 'Mantua', 10.79, 45.16, 3, 0, 6],
    ['Venusia', 'Venosa', 15.82, 40.96, 3, 0, 10],
    ['Poseidonia', 'Paestum', 15.00, 40.42, 3, 1, 12],
    ['Brundisium', 'Brindisi', 17.94, 40.64, 3, 1, 12],
    ['Croton', 'Crotone', 17.12, 39.08, 3, 1, 15],
    ['Rhegium', 'Reggio Calabria', 15.65, 38.11, 3, 1, 15],
    ['Messana', 'Messina', 15.55, 38.19, 3, 1, 15],
    ['Catana', 'Catania', 15.08, 37.50, 3, 1, 15],
    ['Akragas', 'Agrigento', 13.58, 37.31, 3, 1, 30],

    // Greece, Gaul, Hispania and Africa
    ['Epidamnos', 'Durrës', 19.45, 41.32, 3, 1, 10],
    ['Apollonia', 'near Fier', 19.47, 40.72, 3, 1, 10],
    ['Korkyra', 'Corfu', 19.92, 39.60, 3, 1, 12],
    ['Thessalonike', 'Thessaloniki', 22.94, 40.64, 3, 1, 20],
    ['Athenai', 'Athens', 23.73, 37.98, 2, 1, 100],
    ['Sparta', 'Sparti', 22.43, 37.08, 3, 0, 20],
    ['Narbo', 'Narbonne', 3.00, 43.18, 3, 1, 8],
    ['Emporion', 'Empúries', 3.11, 42.13, 3, 1, 6],
    ['Toletum', 'Toledo', -4.02, 39.86, 3, 0, 6],
    ['Olisipo', 'Lisbon', -9.14, 38.71, 3, 1, 6],
    ['Tingi', 'Tangier', -5.80, 35.78, 3, 1, 6]
  ].map(([name, modern, lon, lat, tier, port, thousands]) => (
    { name, modern, lon, lat, tier, port: Boolean(port), population: thousands * 1000 }
  ));

  const punic = (rome, carthage) => ({ power }) => (power.id === 'carthage' ? carthage : rome);

  const campaign = {
    // From the Atlantic to the Aegean, and the Alps to the Sahara: see fall-of-the-empire/world.js
    bounds: [[-9.8, 38], [25.6, 36], [8, 47.4], [8, 31.2]],
    mapScale: 2.2, // Rome is still small, so the map is drawn larger
    words: {
      ruler: 'Consul or Suffete', heir: 'successor', treasury: 'state treasury',
      vacant: 'With nobody at the head of the state'
    },
    ...window.EMPIRE_REPUBLIC,
    // Carthage had two heads of state as well, but they governed and left war to others. It has
    // fewer offices than Rome: see `without` and `civil` below.
    titles: {
      emperor: punic('Consul', 'Suffete'),
      censor: punic('Censor', 'Judge of the Hundred and Four'),
      aedile: punic('Aedile', 'Market Overseer'),
      aerarii: punic('Quaestor', 'Treasurer'),
      legate: punic('Legate', 'Commander')
    },
    // What a man may be when he enlists, by lineage
    service: {
      rome: {
        action: 'Enlist in Tres Militiae',
        ranks: {
          Patrician: ['Tribunus Angusticlavius'],
          other: ['Praefectus Cohortis', 'Praefectus Alae']
        }
      }
    },
    powers: [
      {
        id: 'rome',
        name: 'Roman Republic',
        adjective: 'Roman', short: 'Rome', kind: 'Roman', envoysFrom: 'The Senate · Roma',
        ruler: 'Marcus Valerius Corvus and Quintus Appuleius Pansa',
        rulerNote: 'The two consuls of the year.',
        legions: 34,
        treasury: 30,
        difficulty: 'Medium',
        difficultyNote: 'Compact, but Samnites, Etruscans and Gauls are all within a few days’ march.',
        tone: 'west',
        playable: true,
        families: [['Valerius', 'Valeria'], ['Fabius', 'Fabia'], ['Cornelius', 'Cornelia'],
          ['Claudius', 'Claudia'], ['Papirius', 'Papiria'], ['Decius', 'Decia']],
        outline: [
          [11.2, 41.7], [11.85, 42.15], [12.2, 42.28], [12.45, 42.35], [12.75, 42.3], [13.1, 42.45], [13.5, 42.5],
          [13.85, 42.35], [14.0, 42.5], [14.3, 42.75], [15, 43.0], [15.8, 42.5], [16.9, 41.9], [16.4, 41.3],
          [16.0, 41.1], [15.5, 41.1], [15.2, 41.3], [15.0, 41.5], [14.85, 41.7], [14.5, 41.8], [14.1, 41.85],
          [13.95, 41.75], [13.7, 41.7], [13.95, 41.5], [14.15, 41.35], [14.45, 41.15], [14.65, 40.95],
          [14.7, 40.75], [14.65, 40.62], [14.3, 40.3], [12.8, 40.6]
        ]
      },
      {
        id: 'carthage',
        without: ['proconsul', 'prefect', 'tribune'], // offices of Rome's that it has not
        civil: true, // its heads of state never lead armies
        name: 'Carthage',
        adjective: 'Carthaginian', short: 'Carthage', kind: 'Punic', envoysFrom: 'The Council of Elders · Carthago',
        ruler: 'Hanno and Abdmelqart',
        rulerNote: 'The two suffetes, or judges.',
        legions: 36,
        treasury: 70,
        difficulty: 'Medium',
        difficultyNote: 'Rich, but scattered across the sea, with Syracuse beside it in Sicily.',
        tone: 'east',
        playable: true,
        families: [['Hanno', 'Elissa'], ['Mago', 'Arishat'], ['Hamilcar', 'Batbaal'], ['Bomilcar', 'Sophonisba']],
        // Africa, western Sicily, Sardinia with Corsica, then the coast of Spain
        outline: [
          [7.3, 37.8], [7.4, 36.8], [7.9, 36.2], [8.4, 35.9], [8.3, 35.2], [8.6, 34.4], [9.2, 33.9], [9.6, 33.2],
          [10.6, 32.4], [12.5, 31.9], [14.5, 31.9], [15.8, 31.7], [17.5, 30.9], [19, 30.6], [19, 31.5], [16, 33.8],
          [12.3, 35.5], [12.6, 36.9], [13.1, 37.0], [13.35, 37.35], [13.6, 37.6], [13.85, 37.9], [13.95, 38.3],
          [11.5, 38.5], [10.2, 38.6], [9.95, 41.3], [9.9, 43.3], [8.2, 43.3], [7.8, 38.6],
          [-1.6, 36.95], [-2.2, 37.2], [-2.9, 37.05], [-3.7, 37.0], [-4.7, 36.95], [-5.5, 36.65], [-6.1, 36.95],
          [-6.7, 37.2], [-7.3, 36.9], [-6.6, 36.0], [-5.2, 35.97], [-1.6, 36.4]
        ]
      }
    ],
    capitals: ['Roma', 'Carthago'],
    provincialCapitals: {
      Latium: 'Roma', Campania: 'Capua', Marsica: 'Alba Fucens', Frentania: 'Anxanum', Daunia: 'Luceria',
      Africa: 'Carthago', Byzacium: 'Hadrumetum', Emporia: 'Lepcis', Sicilia: 'Lilybaeum', Sardinia: 'Caralis',
      Iberia: 'Gadir'
    },
    // Farms by province. Richer provinces have more.
    farms: {
      Latium: [[12.35, 42.05], [12.7, 41.65], [13.05, 41.6], [12.62, 42.12], [13.3, 41.55]],
      Campania: [[14.05, 41.05], [14.4, 41.02], [14.1, 41.3], [14.52, 40.78], [13.85, 41.3], [14.35, 40.93]],
      Marsica: [[13.6, 42.0], [13.2, 42.25], [13.75, 42.2]],
      Frentania: [[14.25, 42.35], [14.55, 42.05], [14.3, 42.05]],
      Daunia: [[15.6, 41.4], [15.8, 41.5], [15.3, 41.7], [15.9, 41.3], [15.15, 41.62]],
      Africa: [[9.6, 36.65], [9.2, 36.4], [10.0, 36.7], [8.4, 36.6], [10.6, 36.65], [9.7, 36.95]],
      Byzacium: [[10.4, 35.6], [10.1, 35.3], [10.6, 35.2], [9.6, 35.7]],
      Emporia: [[13.4, 32.7], [14.1, 32.5], [10.3, 33.6]],
      Sicilia: [[12.65, 37.85], [13.1, 37.75], [13.3, 37.95], [12.9, 37.95]],
      Sardinia: [[8.8, 39.5], [8.7, 39.9], [9.05, 40.3], [8.6, 40.7]],
      Iberia: [[-5.95, 36.75], [-4.6, 36.8]]
    },
    /*
     * Starting armies: owner, number, name, longitude, latitude, legions. As in 395 AD
     * a "legion" here is a body of 1,000 men, so that battles and supply work the same;
     * a real one of this time had about 4,200.
     */
    menPerLegion: 1000,
    warsToTheEnd: true, // no envoy or bribe ends a war; see game/wars.js
    // What a province calls itself, and its people, if rebels take its capital, and its colour then
    breakaways: {
      Latium: ['Nomen Latinum', 'Latins', '#3d6fa8'], Campania: ['Opicia', 'Campanians', '#2f8577'],
      Marsica: ['Viteliu', 'Marsi', '#b8862b'], Frentania: ['Frentrum', 'Frentani', '#3f8a4c'],
      Daunia: ['Apulia', 'Daunians', '#3a86b0'], Africa: ['Libya', 'Libyans', '#c9a227'],
      Byzacium: ['Byzacia', 'Byzacians', '#4d8a45'], Emporia: ['Syrtica', 'Syrticans', '#3f8294'],
      Sicilia: ['Sikania', 'Sicans', '#c28a2c'], Sardinia: ['Ichnusa', 'Sards', '#2f7f6d'],
      Iberia: ['Tartessos', 'Tartessians', '#b57a2e']
    },
    rebelLeaders: {
      rome: ['Vitruvius Vaccus', 'Oppius', 'Mettius', 'Numisius', 'Ovius Calavius', 'Herdonius', 'Pacuvius'],
      carthage: ['Bodashtart', 'Zarzas', 'Mathos', 'Ailymas', 'Baalyaton', 'Hampsicora', 'Autaritus']
    },
    armies: [
      ['rome', 'I', 'First Consular Army', 12.75, 41.98, 10],
      ['rome', 'II', 'Second Consular Army', 14.2, 41.22, 10],
      ['rome', 'III', 'Army of Luceria', 15.45, 41.42, 6],
      ['rome', 'IV', 'Army of the Marsi', 13.55, 42.2, 5],
      ['rome', 'V', 'Army of the Frentani', 14.5, 42.15, 3],
      ['carthage', 'I', 'Army of Carthage', 10.0, 36.55, 14],
      ['carthage', 'II', 'Army of Sicily', 13.2, 37.8, 10],
      ['carthage', 'III', 'Army of Byzacium', 10.3, 35.75, 4],
      ['carthage', 'IV', 'Army of Sardinia', 8.95, 39.7, 4],
      ['carthage', 'V', 'Army of Iberia', -5.8, 36.6, 4]
    ],
    // First names for children born during the game. Romans add their father's family name.
    babyNames: {
      rome: {
        surnames: true,
        m: ['Marcus', 'Gaius', 'Lucius', 'Publius', 'Quintus', 'Titus', 'Gnaeus', 'Sextus', 'Aulus', 'Spurius', 'Appius', 'Servius', 'Decimus', 'Tiberius', 'Manius', 'Numerius'],
        f: ['Prima', 'Secunda', 'Tertia', 'Quarta', 'Paulla', 'Maxima', 'Minor', 'Gaia', 'Lucia', 'Publia', 'Aula', 'Titia', 'Vibia', 'Postuma']
      },
      carthage: {
        m: ['Hannibal', 'Hanno', 'Mago', 'Hamilcar', 'Himilco', 'Hasdrubal', 'Bomilcar', 'Gisgo', 'Bostar', 'Adherbal', 'Maharbal', 'Carthalo', 'Mattan', 'Bodashtart', 'Abdeshmun', 'Germelqart', 'Sakarbaal'],
        f: ['Elissa', 'Sophonisba', 'Arishat', 'Batbaal', 'Himilce', 'Anna', 'Shibbolet', 'Muttunbaal', 'Amotmelqart', 'Gadnaam', 'Salambo', 'Yzebel', 'Abibaal']
      }
    },
    regions: [
      ['Latium', 12.85, 41.72], ['Campania', 14.15, 41.0], ['Marsica', 13.5, 42.32], ['Frentania', 14.4, 42.12],
      ['Daunia', 15.55, 41.55], ['Africa', 9.2, 36.5], ['Byzacium', 9.7, 35.3], ['Emporia', 12.6, 32.5],
      ['Sicilia', 13.0, 37.87], ['Sardinia', 9.0, 40.1], ['Iberia', -5.0, 36.75]
    ],
    // Peoples with no part in the game yet. The rest are in peoples.js.
    peoples: [
      ['Raeti', 10.6, 46.9], ['Norici', 14.0, 46.95], ['Pannonii', 17.0, 45.9], ['Dardani', 21.3, 42.6],
      ['Thraces', 25.0, 41.9], ['Creta', 24.9, 35.2], ['Aedui', 4.4, 47.1], ['Musulamii', 7.7, 34.1]
    ]
  };

  const seas = [
    ['Mare Internum', 17.6, 35.0], ['Mare Tyrrhenum', 11.6, 40.0], ['Mare Adriaticum', 15.7, 42.95],
    ['Mare Ionium', 18.4, 38.2], ['Mare Aegaeum', 24.6, 38.6], ['Mare Ligusticum', 8.4, 43.5],
    ['Mare Balearicum', 3.0, 40.6], ['Oceanus Atlanticus', -8.9, 45.4], ['Syrtis Maior', 17.6, 32.2]
  ];

  window.EMPIRE_CONTENT['rise-of-the-republic'].data = { campaign, cities, seas };
})();

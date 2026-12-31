/*
 * The Senate of each power in 300 BC: its parties, who sits with them, and what it can
 * vote on. How votes work is in rules/senate.js.
 */
(() => {
  // The parties always hold 100 seats between them. Those not listed sit with the first.
  const seats = { patricians: 75, trad: 20, plebeians: 5 };
  const colours = { patricians: '#5b3b6b', trad: '#6e6254', plebeians: '#8b2e2e' };
  const parties = (names) => Object.entries(names).map(([id, [name, note]]) => (
    { id, name, note, seats: seats[id], colour: colours[id] }));

  const rome = {
    house: 'Curia Hostilia', podium: 'Rostra', body: 'Senate',
    parties: parties({
      patricians: ['Patricians', 'Senatorial Aristocracy'],
      trad: ['Traditionalists', 'Mos Maiorum Bloc'],
      plebeians: ['Plebeians', 'Popular Representatives']
    }),
    members: {
      trad: ['rullianus', 'gurges', 'cursor', 'corvus', 'maximus', 'megellus', 'minucius', 'arvina', 'longus', 'torquatus', 'lentulus'],
      plebeians: ['dentatus', 'coruncanius', 'fabricius', 'ogulnius', 'flavius'] // all known as the people's men
    },
    // First, family and last names for the senators who are not characters
    names: [
      ['Marcus', 'Gaius', 'Lucius', 'Publius', 'Quintus', 'Titus', 'Gnaeus', 'Sextus', 'Aulus', 'Spurius', 'Appius', 'Servius'],
      ['Cornelius', 'Claudius', 'Fabius', 'Valerius', 'Sempronius', 'Aemilius', 'Calpurnius', 'Porcius', 'Mucius', 'Junius', 'Sulpicius', 'Licinius', 'Domitius', 'Cassius'],
      ['Rufus', 'Balbus', 'Naso', 'Crassus', 'Metellus', 'Frugi', 'Piso', 'Clemens', 'Longus', 'Paullus', 'Philo', 'Scaevola', 'Cotta']
    ],
    titles: { lex_agraria: 'Lex Agraria (Land Reform)' }
  };

  const carthage = {
    house: 'Council of Elders', podium: 'Tribunal', body: 'Council',
    parties: parties({
      patricians: ['Great Families', 'Merchant Princes'],
      trad: ['Traditionalists', 'Keepers of the Old Ways'],
      plebeians: ['Commons', 'Voices of the Assembly']
    }),
    members: { trad: ['abdmelqart', 'hiram', 'abdeshmun', 'gersakkon'], plebeians: ['maharbal', 'zaracas'] },
    names: [
      ['Hanno', 'Mago', 'Hamilcar', 'Bomilcar', 'Himilco', 'Gisgo', 'Bostar', 'Adherbal', 'Hasdrubal', 'Carthalo', 'Azrubaal', 'Shafat'],
      ['son of Bodashtart', 'son of Eshmunhalos', 'son of Abdmelqart', 'son of Mago', 'son of Hannibal', 'son of Baalyaton', 'son of Germelqart'],
      ['of Carthago', 'of Utica', 'the Elder', 'of Hadrumetum', 'the Younger']
    ],
    titles: { lex_agraria: 'Land Reform' }
  };

  /*
   * `cost` is Wealth from the state treasury, and `unrest` changes every province of the
   * power that passes it. `rates` is how a party leans: the part of it that votes for,
   * and the part that has not decided. The rest are against. One that `honors` a general
   * needs a victory over enemies or rebels.
   */
  const bills = [
    {
      id: 'lex_agraria', title: 'Land Reform', cost: 10, unrest: -1,
      about: 'Share out public land among landless citizens. Favored by the poor, and resisted by many of the rich.',
      rates: { patricians: [0.36, 0.16], trad: [0.45, 0.25], plebeians: [1, 0] }
    },
    {
      id: 'grain_dole', title: 'Fund Grain Dole', cost: 20, unrest: -1,
      about: 'Sell cheap wheat to the people at the treasury’s expense.',
      rates: { patricians: [0.48, 0.2], trad: [0.45, 0.3], plebeians: [1, 0] }
    },
    {
      id: 'emergency_levy', title: 'Emergency Levy of 2 Legions', cost: 25, unrest: 1, legions: 2,
      about: 'Two new legions join your largest army at once.',
      rates: { patricians: [0.78, 0.12], trad: [0.65, 0.2], plebeians: [0.2, 0.2] }
    },
    {
      id: 'grant_triumph', title: 'Grant Triumph', cost: 10, unrest: 0, influence: 2, honors: 'enemies',
      about: 'A procession through the city for a general who has destroyed an enemy army.',
      rates: { patricians: [0.76, 0.14], trad: [0.8, 0.1], plebeians: [0.4, 0.2] }
    },
    {
      id: 'grant_ovation', title: 'Grant Ovation', cost: 5, unrest: 0, influence: 1, honors: 'rebels',
      about: 'A lesser honor, for a general who has put down a revolt.',
      rates: { patricians: [0.76, 0.14], trad: [0.8, 0.1], plebeians: [0.4, 0.2] }
    }
  ];

  window.EMPIRE_CONTENT['rise-of-the-republic'].senate = { powers: { rome, carthage }, bills };
})();

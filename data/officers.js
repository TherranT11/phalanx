/*
 * What officers rise through, and where there is fighting. The rules are in game/officers.js.
 */
window.CONTENT.officers = {
  /*
   * Ranks from the lowest: [title, people under them at full strength, pay each season].
   * The highest of each is a general's or an admiral's.
   */
  ladders: {
    army: [['Sergeant', 12, 1], ['Second Lieutenant', 30, 1], ['Lieutenant', 50, 1], ['Captain', 120, 1], ['Major', 400, 2], ['Colonel', 900, 2], ['Major-General', 3000, 3]],
    navy: [['Midshipman', 12, 1], ['Naval Lieutenant', 40, 1], ['Captain of a frigate', 250, 2], ['Captain of a ship of the line', 600, 2], ['Rear-Admiral', 2500, 3]],
    eastArmy: [['Standard-bearer', 20, 1], ['Lieutenant', 60, 1], ['Captain', 150, 1], ['Fortress commander', 600, 2], ['Commander of the Cavalry', 3000, 3]],
    eastNavy: [['Naval Lieutenant', 30, 1], ['Ship’s captain', 200, 2], ['Admiral of the squadron', 1500, 3]]
  },
  // Kept as someone rises: a Lieutenant of Artillery becomes a Captain of Artillery
  arms: ['Infantry', 'Cavalry', 'Hussars', 'Artillery', 'Engineers', 'Fusiliers', 'Grenadiers', 'Musketeers'],
  // Where on the ladder other positions stand, by how they start
  alike: {
    army: { Soldier: 0, 'Warrant Officer': 0, Ensign: 1, 'Officer of': 2, 'Cossack officer': 2, 'Officer without a post': 3, 'Staff officer': 4 },
    navy: { 'Naval officer': 1, 'Naval Captain': 3, 'Captain on half pay': 3 },
    eastArmy: { Soldier: 0 },
    eastNavy: {}
  },

  // Command people begin with is 1, and 1 more for each rank, but for these
  commandOf: {
    'france/Napoleone Buonaparte': 5, 'france/Louis-Nicolas Davout': 4, 'france/André Masséna': 4, 'france/Jean-Baptiste Bernadotte': 3, 'france/Lazare Carnot': 5,
    'britain/Horatio Nelson': 7, 'britain/Cuthbert Collingwood': 5, 'britain/Arthur Wesley': 4, 'austria/Joseph Radetzky': 5, 'prussia/Gebhard Leberecht von Blücher': 5,
    'prussia/August Neidhardt von Gneisenau': 4, 'hanover/Gerhard Scharnhorst': 5, 'poland/Tadeusz Kościuszko': 7, 'russia/Michael Barclay de Tolly': 5, 'russia/Pyotr Bagration': 5,
    'russia/Matvei Platov': 5
  },

  drillTo: [5, 1], // drill teaches up to this much Command, and this much more for each rank
  recruit: { cost: 1, share: 0.25 }, // of full strength

  // `proven`: to lead this many or more, you must first have won a fight since your last promotion
  promotion: { proven: 400, chance: 5, perCommand: 6, perStudy: 8, mostStudies: 3, perDeed: 15, perRank: -14, least: 5, most: 90, legacy: 1, legacyAtTop: 3 },
  // When an army has places to fill: the nation, from which turn, how much better the chance is, and why
  vacancies: [['france', 9, 15, 'So many noble officers have fled France that places are open.']],

  danger: { chance: 30, perCommand: 6, fullStrength: 15, least: 10, most: 85, wound: 15, death: 4, legacy: 2, setback: -1, losses: [0.1, 0.3] },

  /*
   * Where there is fighting: from the first turn to the last, counted from 0 in the spring of
   * 1789, or null while nobody knows how it ends. Officers of nations not in a war can fight
   * in it as volunteers, but in a rising (`rising: true`) only for their own nation.
   */
  fronts: [
    { name: 'the Russo-Turkish War', from: 0, to: 9, sides: ['russia', 'ottoman'], in: ['Moldavia', 'Yedisan', 'Crimea', 'New Russia', 'Rumelia'] },
    { name: 'the Austro-Turkish War', from: 0, to: 5, sides: ['austria', 'ottoman'], in: ['Banat', 'Serbia', 'Wallachia', 'Bosnia', 'Croatia and Slavonia'] },
    { name: 'the Russo-Swedish War', from: 0, to: 5, sides: ['sweden', 'russia'], in: ['Finland', 'Ingria and Novgorod', 'Estonia and Livonia'] },
    { name: 'the war between Venice and Tunis', from: 0, to: 12, sides: ['venice', 'tunis'], in: ['Tunis and the Tell', 'Sahel and Kairouan'] },
    { name: 'the war for the throne of Persia', from: 0, to: null, sides: ['persia'], in: ['Fars', 'Persian Iraq'] },
    { name: 'the war of the beys', from: 0, to: 8, sides: ['egypt'], in: ['Upper Egypt', 'Middle Egypt'] },
    { name: 'the siege of Oran', from: 6, to: 10, sides: ['algiers', 'spain'], in: ['Oran and the West'] },
    { name: 'the war for the throne of Morocco', from: 12, to: null, sides: ['morocco'], in: ['Marrakesh', 'Fez'] },
    { name: 'the war for the Polish constitution', from: 12, to: 13, sides: ['poland', 'russia'], in: ['Volhynia', 'Podolia', 'Lithuania', 'Minsk and Polesia', 'Lesser Poland'] },
    { name: 'the war of France against the kings', from: 12, to: null, sides: ['france', 'austria', 'prussia'],
      in: ['Picardy and Flanders', 'Austrian Netherlands', 'Champagne and Lorraine', 'Alsace', 'Rhineland'] },
    { name: 'the French attack on Savoy and Nice', from: 14, to: null, sides: ['france', 'sardinia'], in: ['Savoy', 'Nice', 'Provence'] },

    { name: 'the troubles in Paris', from: 1, to: 2, sides: ['france'], in: ['Île-de-France'], rising: true },
    { name: 'the peasant risings', from: 1, to: 1, sides: ['france'], in: ['Burgundy', 'Lyonnais and Auvergne', 'Normandy'], rising: true },
    { name: 'the rising at Liège and Brabant', from: 1, to: 7, sides: ['austria'], in: ['Austrian Netherlands'], rising: true },
    { name: 'the mutiny at Nancy', from: 5, to: 5, sides: ['france'], in: ['Champagne and Lorraine'], rising: true },
    { name: 'the fighting at Avignon', from: 5, to: 11, sides: ['france'], in: ['Provence'], rising: true }
  ]
};

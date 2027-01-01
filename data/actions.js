/*
 * The numbers behind what people can do each season. The rules are in game/actions.js.
 */
window.CONTENT.actions = {
  perSeason: 3,

  // Wealth people begin with, by standing, then by how their position starts
  wealth: {
    rulers: 30, ministers: 15, commanders: 12, notables: 5, elites: 8, officers: 3, business: 6,
    posts: {
      Banker: 12, 'Court banker': 14, 'Merchant banker': 14, 'Money changer': 10, 'Banker and': 14, 'Tax farmer': 15, Shipowner: 9, 'Overseas trader': 8,
      Ironmaster: 10, 'Cotton mill owner': 10, 'Cotton printer': 8, Manufacturer: 10, Potter: 10, 'Textile manufacturer': 8, 'Mine owner': 9,
      Innkeeper: 4, 'Coffeehouse owner': 4, Printer: 4, Gunsmith: 4, 'Master shoemaker': 4
    }
  },

  // What running each kind of asset earns at its smallest size. Each size larger earns 1 more.
  earns: { farm: 2, manufactory: 3, shipyard: 3 },
  harvest: 1, // more from a farm in autumn
  trade: 2, // for someone in business who began without an asset

  build: { farm: 6, manufactory: 10, shipyard: 12 },
  expand: 5, // times the size it is now
  largest: 3,

  // What a load of goods costs where it is made: farm goods 2, others 3, unless they are here
  goods: {
    'raw silk': 4, tobacco: 3, sugar: 3, wine: 3, currants: 3, salt: 2, beer: 2,
    silks: 4, 'silk sashes': 4, lace: 4, carpets: 4, tapestries: 4, porcelain: 4, watches: 4, silver: 4, perfume: 4, 'mirrors and glass': 4,
    'glass and mirrors': 4, 'printed cottons': 4, books: 4
  },
  // Arms are for armies, and are not traded at ports
  arms: ['arms', 'cannon', 'gunpowder', 'muskets', 'swords', 'naval guns', 'muskets and sabres', 'cannon and shot', 'cannon and gunpowder', 'cannon and cylinders'],
  loads: 3, // the most one ship carries
  doubleAt: 900, // how far away goods sell for twice the price. 400 is about 1,100 km
  famousProfit: 10, // a sale people talk about: +1 Legacy

  // Lent, then owed a year later
  loans: [[3, 4], [6, 8]],
  // How often, in 100, a borrower never pays
  risk: { rulers: 25, ministers: 15, commanders: 15, notables: 30, elites: 15, officers: 30, business: 10 },

  contract: { bid: 1, chance: 25, perLegacy: 5, favour: 20, most: 90, pays: 2, seasons: 4 },

  /*
   * How far a ship goes in one action, and the seas: provinces or cities on each. All other
   * ports are on the Atlantic or the North Sea. `straits` join two seas at a place.
   */
  sail: 650,
  seas: {
    baltic: ['Pomerania', 'West Prussia', 'East Prussia', 'Mecklenburg', 'Greater Poland', 'Courland', 'Ingria and Novgorod', 'Estonia and Livonia', 'Svealand',
      'Norrköping', 'Kalmar', 'Visby', 'Scania and Blekinge', 'Norrland', 'Finland', 'Swedish Pomerania', 'Zealand', 'Aarhus', 'Fredericia', 'Kiel', 'Flensburg', 'Lübeck'],
    mediterranean: ['Provence', 'Corsica', 'Catalonia', 'Valencia and Murcia', 'Málaga', 'Almería', 'Balearics', 'Inner Austria', 'Croatia and Slavonia', 'Nice', 'Sardinia',
      'Western Riviera', 'Genoa and the Levant', 'Dogado and Veneto', 'Istria and Dalmatia', 'Ionian Islands', 'Ragusa', 'Lucca', 'Pisa', 'Siena', 'Latium', 'Marches', 'Romagna',
      'Terra di Lavoro', 'Abruzzo and Molise', 'Apulia and Basilicata', 'Calabria', 'Sicily', 'Malta', 'Thrace', 'Macedonia', 'Albania', 'Greece and the Morea', 'Archipelago',
      'Anatolia', 'Aidin', 'Karaman and Cilicia', 'Aleppo', 'Sidon', 'Cyprus', 'Alexandria', 'Rosetta', 'Damietta', 'El Arish', 'Libyan Desert', 'Tripolitania', 'Cyrenaica',
      'Tunis and the Tell', 'Sahel and Kairouan', 'Djerid', 'Algiers and Titteri', 'Oran and the West', 'Constantine'],
    black: ['New Russia', 'Crimea', 'Rumelia', 'Wallachia', 'Moldavia', 'Yedisan', 'Sivas and Trebizond', 'Imereti and Mingrelia'],
    caspian: ['Lower Volga', 'Erivan and Karabagh'],
    red: ['Suez', 'Upper Egypt', 'El Tor'],
    gulf: ['Baghdad', 'Fars']
  },
  straits: [['atlantic', 'baltic', 12.6, 56], ['atlantic', 'mediterranean', -5.6, 35.95], ['mediterranean', 'black', 29, 41.1]]
};

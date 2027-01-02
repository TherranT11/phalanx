/*
 * What the Chief of Staff can order from the War Office. Everything has a `cost` in military directives.
 *
 * plans       by nation: the enemies a war can be prepared against
 * orders      like the directives in data/directives.js, but they can be given again. `price` is
 *             what they cost in statistics as well, and `adds` has a fixed `count`
 * readiness   how ready the army is, from peace to war. `cost` is for changing to it, and `morale`
 *             is what it takes each `every` seasons
 */
window.CONTENT.warOffice = {
  planSeasons: 2, // how long a war plan takes to prepare
  planLasts: 5, // and for how many seasons it is ready then
  plans: {
    austria: [
      { id: 'R', name: 'Plan R', cost: 3, against: 'Russia', enemy: 'russia', about: 'Hold Galicia until Germany comes.' },
      { id: 'B', name: 'Plan B', cost: 2, against: 'Serbia', enemy: 'serbia', about: 'Strike across the Danube.' },
      { id: 'I', name: 'Plan I', cost: 2, against: 'Italy', enemy: 'italy', about: 'Our ally, but for how long?' }
    ],
    ottoman: [
      { id: 'C', name: 'Plan for the Caucasus', cost: 3, against: 'Russia', enemy: 'russia', about: 'Hold Erzurum until the snow comes.' },
      { id: 'T', name: 'Plan for Thrace', cost: 2, against: 'Bulgaria', enemy: 'bulgaria', about: 'Keep Adrianople, and with it the capital.' },
      { id: 'G', name: 'Plan for Thessaly', cost: 2, against: 'Greece', enemy: 'greece', about: 'The road that we took in 1897.' }
    ]
  },
  orders: [
    { id: 'callUp', name: 'Call Up a Class', cost: 1, seasons: 1, price: { manpower: 1 }, adds: { quality: 'Conscript', count: 4 } },
    { id: 'extend', name: 'Extend Service', cost: 2, seasons: 1, price: { morale: 1 }, upgrades: [{ count: 3, from: 'Conscript', to: 'Standard' }] }
  ],
  readiness: [
    { name: 'Peace', cost: 1, effect: 'In the first season of a war, armies fight at half strength.', news: 'has stood its army down.' },
    { name: 'Alert', cost: 2, effect: 'New units reach armies at once. −1 Morale each year, and still half strength at first.', morale: 1, every: 4, news: 'has put its army on alert!' },
    { name: 'Mobilized', cost: 3, effect: 'As Alert, and armies fight at full strength. −1 Morale each season.', morale: 1, every: 1, news: 'has mobilized!' }
  ]
};

/*
 * How restless each province is, from 0 to 6. The rules are in game/unrest.js.
 * Events raise it too: see `unrest` in data/timeline.js.
 */
window.CONTENT.unrest = {
  most: 6,
  sides: 6, // of the die rolled whenever unrest rises: less than the unrest is a revolt
  perLevel: 10000, // people in a revolt, for each level of unrest
  wornDown: 10000, // how many give up or are beaten each season after the first
  victory: 10000, // and how many more when an officer wins a fight there

  // Each season, how often in 100 a province grows more restless or calmer by itself
  drift: {
    recovering: 25, // +1, while it is calmer than it began, as after a revolt
    rising: 2, // +1, otherwise
    calming: 15 // −1, while it is more restless than it began
  },

  // Rebels on the map: three colours from the pole outwards, for a nation or a province.
  // Others carry their nation's colour, white and red.
  flags: {
    france: ['#2f55a4', '#f6f0e2', '#d8343a'],
    'Austrian Netherlands': ['#26221f', '#eac23e', '#c8302f'],
    Hungary: ['#3c8a52', '#f6f0e2', '#c8302f'],
    Leinster: ['#2f8a4e', '#f6f0e2', '#2f8a4e'], Ulster: ['#2f8a4e', '#f6f0e2', '#2f8a4e'], 'Munster and Connacht': ['#2f8a4e', '#f6f0e2', '#2f8a4e']
  },
  turbans: ['ottoman', 'egypt', 'tripoli', 'tunis', 'algiers', 'morocco', 'persia'], // where they wear them

  // In the spring of 1789: for a whole nation, then for provinces that differ
  nations: {
    france: 2, britain: 1, spain: 1, portugal: 1, dutch: 2, austria: 1, prussia: 1, saxony: 1, bavaria: 1, hanover: 0, germany: 1, poland: 2, russia: 1, sweden: 1, denmark: 0, swiss: 1,
    sardinia: 1, genoa: 1, venice: 1, ragusa: 0, duchies: 1, tuscany: 1, papal: 2, naples: 2, malta: 1, ottoman: 2, egypt: 3, tripoli: 3, tunis: 1, algiers: 2, morocco: 2, persia: 3, georgia: 2
  },
  provinces: {
    'Île-de-France': 4, 'Brittany': 4, 'Provence': 4, 'Burgundy': 3, 'Normandy': 3, 'Champagne and Lorraine': 3, 'Lyonnais and Auvergne': 3, 'Corsica': 3,
    'Ulster': 2, 'Leinster': 2, 'Munster and Connacht': 3, 'Catalonia': 2, 'Holland': 3, 'States Brabant': 3,
    'Austrian Netherlands': 5, 'Hungary': 4, 'Upper Hungary': 3, 'Transylvania': 3, 'Galicia': 3, 'Banat': 2, 'Croatia and Slavonia': 2, 'Bohemia': 2, 'Tyrol': 2,
    'Silesia': 2, 'Meissen': 2, 'Rhineland': 2, 'Volhynia': 3, 'Podolia': 3,
    'White Russia': 2, 'Little Russia': 2, 'Crimea': 3, 'Kazan': 2, 'Orenburg and Siberia': 2, 'Lower Volga': 2, 'Finland': 3, 'Akershus': 1, 'Bergenhus': 1,
    'Savoy': 2, 'Sardinia': 2, 'Istria and Dalmatia': 2, 'Florence': 2, 'Calabria': 3,
    'Serbia': 4, 'Albania': 4, 'Bosnia': 3, 'Greece and the Morea': 3, 'Rumelia': 3, 'Damascus': 3, 'Sidon': 3, 'Baghdad': 3, 'Diyarbekir': 3, 'Thrace': 1, 'Aidin': 1, 'Archipelago': 1,
    'Upper Egypt': 4, 'Sinai': 2, 'Constantine': 3, 'Sous and Draa': 3, 'Fars': 5, 'Persian Iraq': 4, 'Imereti and Mingrelia': 3
  }
};

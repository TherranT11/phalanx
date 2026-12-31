/*
 * What Rome's families own in the provinces: how each kind is named and described. What
 * they bring in is `assets` in rules/court.js, and game/assets.js deals them out.
 * An asset's name is the word for its kind and one of `families`, once each a province.
 */
(() => {
  window.EMPIRE_CONTENT['rise-of-the-republic'].assets = {
    power: 'rome',
    // The endings agree with the Latin before them: Fundus Aemilianus, Villa Aemiliana
    families: ['Aemilian', 'Fabian', 'Cornelian', 'Valerian', 'Claudian', 'Papirian', 'Sempronian', 'Junian', 'Postumian',
      'Manlian', 'Livian', 'Marcian', 'Sulpician', 'Fulvian', 'Genucian'],
    kinds: {
      quarry: {
        name: 'Quarry', word: 'Lapicidinae', ending: 'ae',
        about: ['Tufa cut by hand and hauled off by ox-cart.', 'Pale limestone, much in demand for temples.', 'A deep pit of basalt for paving roads.',
          'Old workings with good stone still to come.', 'Millstone grit, sold as far as the coast.']
      },
      farm: {
        name: 'Farm', word: 'Fundus', ending: 'us',
        about: ['Emmer wheat on well-drained ground.', 'A few fields of barley and beans, and a stubborn ox.', 'River land that floods, and is the richer for it.',
          'Wheat below, and sheep on the slope above.', 'A small holding worked by one family for generations.']
      },
      estate: {
        name: 'Estate', word: 'Villa', ending: 'a',
        about: ['Vines and olives around a handsome house.', 'Wide pastures, with tenants on every side.', 'Orchards, beehives and a well-stocked fishpond.',
          'An oil press that serves the whole valley.', 'Woods and vineyards, let out for good rents.']
      }
    }
  };
})();

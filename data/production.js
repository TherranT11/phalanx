/*
 * What the industry of each great power works on in 1900. Each point of industrial production, in
 * data/statistics.js, goes to one of these, so every row must add up to that number.
 */
(() => {
  window.CONTENT.production = {
    year: 1900,
    kinds: ['Armed Forces Training', 'Logistics & Supply', 'Aviation Manufacturing', 'Heavy Industry',
      'Consumer Goods', 'Production Directives', 'Political Directives', 'Military Directives', 'Shipbuilding'],
    order: [0, 1, 2, 3, 8, 4, 5, 6, 7], // in which they are shown
    // What a point does each season. Directives go to the offices that spend them
    training: { quality: 'Standard', manpower: 1 }, // a unit for each point, and what it takes from manpower
    /*
     * What the head of state or of government advises the Armaments Minister to do each season: to give a kind so many points, `most` at
     * the highest. Who follows it gains `favor`. Who does not may lose it, with that `chance`. The minister begins with `start`
     */
    advice: { most: 3, favor: 1, chance: 0.5, start: 3 },
    step: 1, // how far the points of a kind can move from one season to the next, once a nation has committed them for the first time
    heavy: 7, // this many points, over the seasons, add 1 to industrial production
    morale: { peace: [[1, 1]], war: [[3, 2], [2, 1]] }, // consumer goods: [points, morale], the largest first
    march: 300, // km that an army can march in a season
    train: 3, // how many times as far it gets by train. Each point of logistics is a train, for one army and only in its own land
    // The year from which a kind can be given points, where that is not from the start
    unlocks: { 'Aviation Manufacturing': 1912 },
    //        training  supply    aviation  heavy     consumer  product.  political military  ships
    points: {
      britain: [1,        1,        0,        1,        2,        0,        0,        0,        2],
      france:  [1,        1,        0,        0,        2,        0,        0,        0,        1],
      germany: [2,        1,        0,        1,        1,        0,        0,        0,        1],
      austria: [2,        1,        0,        0,        1,        0,        0,        0,        0],
      russia:  [2,        0,        0,        1,        0,        0,        0,        0,        1],
      italy:   [1,        1,        0,        0,        1,        0,        0,        0,        0],
      ottoman: [1,        0,        0,        0,        0,        0,        1,        0,        0],
      spain:   [1,        0,        0,        0,        2,        0,        0,        0,        0]
    }
  };
})();

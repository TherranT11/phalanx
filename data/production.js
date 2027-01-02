/*
 * What the industry of each great power works on in 1900. Each point of industrial production, in
 * data/statistics.js, goes to one of these, so every row must add up to that number.
 */
(() => {
  window.CONTENT.production = {
    year: 1900,
    kinds: ['Armed Forces Training', 'Logistics & Supply', 'Aviation Manufacturing', 'Strategic Manufacturing',
      'Consumer Goods', 'Production Directives', 'Political Directives', 'Military Directives'],
    // The year from which a kind can be given points, where that is not from the start
    unlocks: { 'Aviation Manufacturing': 1912 },
    //        training  supply   aviation  strategic  consumer  production  political  military
    points: {
      britain: [     2,       2,        0,         1,        2,          0,         0,         0],
      france:  [     2,       1,        0,         0,        2,          0,         0,         0],
      germany: [     2,       2,        0,         1,        1,          0,         0,         0],
      austria: [     2,       1,        0,         0,        1,          0,         0,         0],
      russia:  [     2,       1,        0,         1,        0,          0,         0,         0],
      italy:   [     1,       1,        0,         0,        1,          0,         0,         0],
      ottoman: [     1,       0,        0,         0,        0,          0,         1,         0],
      spain:   [     1,       0,        0,         0,        2,          0,         0,         0]
    }
  };
})();

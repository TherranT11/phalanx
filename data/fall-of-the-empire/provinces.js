/*
 * Province borders, as [longitude, latitude] lines.
 *
 * Neighbours share the same line, so moving a point here moves the border for
 * both and never leaves a gap. Lines run out to sea, and outlines run past the
 * frontier, on purpose: the map clips them to the coast and the Empire.
 */
(() => {
  const back = (line) => [...line].reverse();

  // Britain and the West
  const channel = [[-8, 49], [-2.5, 49.75], [0.3, 50.35], [1.45, 50.98], [2.4, 51.6], [3.4, 52.6]];
  const galliaeViennensis = [
    [-6, 46.8], [-2.3, 47.1], [-1.2, 47.1], [0.2, 47.1], [1.6, 47.5], [2.9, 47.4], [3.0, 46.5],
    [3.9, 45.9], [4.5, 45.3], [4.95, 45.6], [5.7, 45.7], [6.3, 46.25], [6.9, 45.85]
  ];
  const galliaeItalia = [[9.2, 47.65], [8.8, 47.2], [8.6, 46.65], [8.1, 46.35], [7.6, 45.95], [6.9, 45.85]];
  const viennensisItalia = [
    [6.9, 45.85], [6.9, 45.2], [6.8, 44.7], [6.95, 44.2], [7.45, 43.9], [7.6, 43.5], [7.6, 42.2], [6.5, 41]
  ];
  const viennensisHispaniae = [
    [-6, 44.2], [-1.8, 43.45], [-1.0, 43.0], [0.6, 42.7], [1.7, 42.5], [2.4, 42.4], [3.2, 42.43], [6.5, 41]
  ];
  const hispaniaeMauretania = [
    [6.5, 38], [2, 37.4], [-1.5, 36.3], [-4.5, 35.95], [-5.6, 35.95], [-12, 35.9]
  ];
  const mauretaniaAfrica = [[6.5, 38], [6.15, 36.9], [6.0, 36.0], [5.6, 35.2], [5.3, 33.5]];
  const africaItalia = [[6.5, 38], [9.5, 38.2], [11.2, 37.55], [11.5, 37.2], [12.3, 36.0], [12.5, 34.6]];
  const africaTripolitania = [[12.5, 34.6], [10.4, 34.15], [9.4, 33.9], [8.6, 33.0]];
  const italiaPannonia = [
    [13.5, 48.9], [13.3, 48.3], [12.2, 47.7], [12.0, 47.1], [12.6, 46.75], [13.6, 46.5], [14.2, 46.2],
    [14.3, 45.7], [14.35, 45.3], [14.15, 45.0], [13.6, 44.4], [15.0, 43.4], [17.3, 41.9], [19.5, 40.6]
  ];

  // The Balkans
  const daciaMacedonia = [
    [18.6, 41.75], [19.9, 41.9], [20.7, 41.9], [21.6, 41.9], [22.4, 41.8], [23.0, 41.7], [23.6, 41.9]
  ];
  const daciaThracia = [[23.6, 41.9], [23.9, 42.2], [24.1, 42.8], [24.7, 43.3], [24.8, 44.0]];
  const thraciaMacedonia = [[23.6, 41.9], [24.1, 41.5], [24.65, 41.2], [24.75, 40.7], [25.6, 40.2]];

  // The straits and Asia Minor
  const thraciaAsiana = [
    [25.6, 40.2], [26.0, 40.0], [26.19, 40.03], [26.32, 40.08], [26.385, 40.15], [26.38, 40.2],
    [26.55, 40.32], [26.68, 40.38], [26.95, 40.5], [27.8, 40.75], [28.6, 40.8]
  ];
  const thraciaPontica = [
    [28.6, 40.8], [28.98, 40.97], [29.03, 41.05], [29.06, 41.12], [29.1, 41.25], [29.5, 42.0], [33, 43.6]
  ];
  const macedoniaAsiana = [
    [25.6, 40.2], [25.65, 39.4], [25.2, 38.6], [25.1, 38.0], [25.75, 37.7], [26.1, 36.9],
    [26.1, 36.5], [26.7, 35.5], [26.9, 34.2]
  ];
  const asianaPontica = [
    [28.6, 40.8], [28.6, 40.4], [29.0, 39.95], [30.2, 39.6], [31.3, 39.1], [31.9, 38.6],
    [32.6, 38.7], [33.6, 38.3], [34.2, 37.75], [34.2, 37.4]
  ];
  const asianaOriens = [[34.2, 37.4], [33.4, 37.05], [32.7, 36.9], [32.3, 36.4], [32.0, 35.7], [31.2, 35.2], [29, 33.8]];
  const ponticaOriens = [
    [34.2, 37.4], [35.0, 37.75], [36.2, 38.0], [37.4, 38.05], [38.5, 38.2], [39.4, 38.3], [42.2, 38.4]
  ];

  // The South
  const oriensAegyptus = [
    [29, 33.8], [33.9, 31.9], [34.15, 31.25], [33.6, 30.6], [32.7, 30.0], [32.5, 29.7],
    [32.9, 29.0], [33.35, 28.3], [33.95, 27.6], [34.8, 26.4]
  ];
  const aegyptusLibya = [[28.6, 33], [28.6, 30.9], [28.3, 29.5], [27.6, 28.2]];

  // Parthia
  const armeniaMesopotamia = [[40.5, 38.3], [42.4, 38.15], [44.2, 38.2]];
  const armeniaAtropatene = [[44.2, 38.2], [45.2, 38.9], [46.4, 38.9], [47.6, 39.5], [48.6, 39.2], [50.5, 39.0]];
  const mesopotamiaAtropatene = [[44.2, 38.2], [44.6, 37.2], [45.2, 36.2], [45.6, 35.3]];
  const mesopotamiaMedia = [[45.6, 35.3], [45.5, 34.6]];
  const mesopotamiaBabylonia = [[40, 34.35], [42.5, 34.4], [44.2, 34.6], [45.5, 34.6]];
  const atropateneMedia = [[45.6, 35.3], [46.8, 36.1], [48.2, 36.4], [49.3, 36.9], [50.5, 37.6]];
  const babyloniaMedia = [[45.5, 34.6], [46.0, 33.9], [46.9, 33.0]];
  const babyloniaSusiana = [[46.9, 33.0], [47.3, 32.0], [47.7, 31.3], [48.1, 30.6], [48.5, 29.7], [49, 29]];
  const mediaSusiana = [[46.9, 33.0], [48.0, 33.1], [49.4, 32.7], [50.4, 31.9]];
  const susianaPersis = [[50.4, 31.9], [50.2, 31.0], [50.0, 30.2], [49.6, 29.4], [49, 29]];
  const mediaPersis = [[50.4, 31.9], [52.0, 31.6], [53.2, 31.7], [54.3, 32.2]];
  const mediaParthia = [[50.5, 37.6], [51.6, 36.9], [52.4, 36.2], [52.9, 35.3], [53.6, 33.6], [54.3, 32.2]];
  const parthiaCarmania = [[54.3, 32.2], [56.5, 32.6], [59, 32.6], [66, 32.4]];
  const persisCarmania = [[54.3, 32.2], [54.9, 30.6], [55.1, 29.0], [54.7, 27.6], [54.6, 25]];

  const outlines = {
    Britanniae: [...channel, [3.4, 56], [-8, 56]],
    Galliae: [...channel, [9.2, 52.6], ...galliaeItalia, ...back(galliaeViennensis), [-8, 46.8]],
    Viennensis: [...galliaeViennensis, ...viennensisItalia, ...back(viennensisHispaniae), [-8, 44.2], [-8, 46.8]],
    Hispaniae: [...viennensisHispaniae, ...hispaniaeMauretania, [-12, 44.2]],
    Mauretania: [...mauretaniaAfrica, [5.3, 32], [-12, 32], ...back(hispaniaeMauretania)],
    Africa: [...africaItalia, ...africaTripolitania, [8, 32], [5.3, 32], ...back(mauretaniaAfrica)],
    Tripolitania: [...back(africaTripolitania), [20, 34.3], [20, 28], [8, 28], [8, 32]],
    Italia: [
      ...back(galliaeItalia), [9.2, 49.5], [13.5, 49.5], ...italiaPannonia, [20, 40.6], [20, 34.3],
      ...back(africaItalia), ...back(viennensisItalia)
    ],
    Pannonia: [...back(italiaPannonia), [13.5, 49.5], [22, 49.5], [22, 40.6]],
    Dacia: [...daciaMacedonia, ...daciaThracia, [24.8, 46.5], [18, 46.5], [18, 41.75]],
    Macedonia: [
      ...back(daciaMacedonia), [18, 41.75], [18, 34.2], ...back(macedoniaAsiana), ...back(thraciaMacedonia)
    ],
    Thracia: [
      ...thraciaMacedonia, ...thraciaAsiana, ...thraciaPontica, [33, 46.5], [24.8, 46.5], ...back(daciaThracia)
    ],
    Asiana: [...macedoniaAsiana, [29, 33.8], ...back(asianaOriens), ...back(asianaPontica), ...back(thraciaAsiana)],
    Pontica: [...asianaPontica, ...ponticaOriens, [43, 38.4], [43, 43.6], ...back(thraciaPontica)],
    Oriens: [...asianaOriens, ...oriensAegyptus, [45, 26.4], [45, 38.4], ...back(ponticaOriens)],
    Aegyptus: [...back(oriensAegyptus), [28.6, 33.8], ...aegyptusLibya, [24, 26], [24, 20], [38, 20], [38, 26.4]],
    Libya: [...back(aegyptusLibya), [28.6, 34.2], [18, 34.2], [18, 28]],
    Armenia: [...armeniaMesopotamia, ...armeniaAtropatene, [50.5, 42], [40.5, 42]],
    Atropatene: [...armeniaAtropatene, ...back(atropateneMedia), ...back(mesopotamiaAtropatene)],
    Mesopotamia: [
      ...armeniaMesopotamia, ...mesopotamiaAtropatene, ...mesopotamiaMedia, ...back(mesopotamiaBabylonia)
    ],
    Babylonia: [...mesopotamiaBabylonia, ...babyloniaMedia, ...babyloniaSusiana, [49, 27], [40, 27]],
    Media: [
      ...atropateneMedia, ...mediaParthia, ...back(mediaPersis), ...back(mediaSusiana),
      ...back(babyloniaMedia), ...back(mesopotamiaMedia)
    ],
    Susiana: [...mediaSusiana, ...susianaPersis, ...back(babyloniaSusiana)],
    Persis: [...mediaPersis, ...persisCarmania, [49, 25], ...back(susianaPersis)],
    Parthia: [...back(mediaParthia), [50.5, 42], [66, 42], ...back(parthiaCarmania)],
    Carmania: [...parthiaCarmania, [66, 24], [54.6, 24], ...back(persisCarmania)]
  };

  const roman = [
    channel, galliaeViennensis, galliaeItalia, viennensisItalia, viennensisHispaniae,
    hispaniaeMauretania, mauretaniaAfrica, africaItalia, africaTripolitania, italiaPannonia,
    daciaMacedonia, daciaThracia, thraciaMacedonia, thraciaAsiana, thraciaPontica,
    macedoniaAsiana, asianaPontica, asianaOriens, ponticaOriens, oriensAegyptus, aegyptusLibya
  ];
  const parthian = [
    armeniaMesopotamia, armeniaAtropatene, mesopotamiaAtropatene, mesopotamiaMedia,
    mesopotamiaBabylonia, atropateneMedia, babyloniaMedia, babyloniaSusiana, mediaSusiana,
    susianaPersis, mediaPersis, mediaParthia, parthiaCarmania, persisCarmania
  ];
  // Drawn only inside their own power, so lines may overrun its frontier.
  const borders = { west: roman, east: roman, parthia: parthian };

  window.EMPIRE_CONTENT['fall-of-the-empire'].provinces = { outlines, borders };
})();

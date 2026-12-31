/*
 * Province borders in 300 BC, as [longitude, latitude] lines. Neighbours share the same
 * line. Lines and outlines overrun coasts and frontiers on purpose: the map clips them.
 */
(() => {
  const back = (line) => [...line].reverse();

  // Roman Italy
  const latiumMarsica = [[12.75, 42.9], [12.75, 42.3], [12.95, 42.05], [13.3, 41.9], [13.7, 41.7]];
  const latiumCampania = [[14.2, 41.6], [13.95, 41.5], [13.8, 41.25], [13.6, 41.05], [12.8, 40.4]];
  const marsicaFrentania = [[13.8, 42.9], [13.85, 42.35], [14.05, 42.1], [14.1, 41.85], [14.1, 41.6]];
  const frentaniaDaunia = [[14.85, 41.5], [14.85, 41.7], [15.05, 41.85], [15.3, 42.1], [15.8, 42.9]];

  // Carthage's Africa. The rest of its lands are apart, across the sea.
  const africaByzacium = [[7.9, 35.8], [8.4, 35.9], [9.3, 36.0], [10.2, 36.15], [10.7, 36.2], [11.6, 36.4], [12.4, 36.4]];
  const byzaciumEmporia = [[8.6, 33.8], [9.2, 33.9], [9.9, 34.1], [10.2, 34.3], [11.6, 34.7], [14, 34.8]];

  const outlines = {
    Latium: [...latiumMarsica, [13.95, 41.5], ...latiumCampania, [10.8, 41], [10.8, 42.9]],
    Campania: [...back(latiumCampania), [15, 41.6], [15, 40.2]],
    Marsica: [...latiumMarsica, [13.7, 41.6], ...back(marsicaFrentania)],
    Frentania: [...marsicaFrentania, ...frentaniaDaunia, [13.8, 43.2]],
    Daunia: [...back(frentaniaDaunia), [14.85, 41.0], [17.2, 41.0], [17.2, 42.9]],
    Africa: [...africaByzacium, [12.4, 38.2], [7, 38.2], [7, 35.8]],
    Byzacium: [...back(africaByzacium), [7.9, 33.8], ...byzaciumEmporia],
    Emporia: [...back(byzaciumEmporia), [8.6, 30], [20, 30], [20, 34.8]],
    Sicilia: [[11.7, 38.6], [14.4, 38.6], [14.4, 36.6], [12.42, 36.6], [11.7, 37.6]],
    Sardinia: [[7.5, 43.5], [10.1, 43.5], [10.1, 38.45], [7.5, 38.45]],
    Iberia: [[-8, 37.6], [-1, 37.6], [-1, 35.95], [-8, 35.95]]
  };

  // Drawn only inside their own power, so lines may overrun its frontier.
  const borders = {
    rome: [latiumMarsica, latiumCampania, marsicaFrentania, frentaniaDaunia],
    carthage: [africaByzacium, byzaciumEmporia]
  };

  window.EMPIRE_CONTENT['rise-of-the-republic'].provinces = { outlines, borders };
})();

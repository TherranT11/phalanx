/*
 * Europe, North Africa and the near East in the spring of 1789: a test of the map alone.
 * Nations, their provinces and cities are here; the shapes of them are in shapes.js.
 * Everything is positioned by [longitude, latitude].
 *
 * To add a city, give it a line in its province. Populations are rough, in thousands.
 * The smallest states of the Empire, and of northern Italy, are drawn together as one.
 */
(() => {
  /*
   * For each nation: `great` if it is one of the great powers, `at` where its name goes.
   * For each province: where its name goes, then its cities, the capital first, as
   * name, name today, longitude, latitude, thousands of people, and 1 for a port.
   */
  const nations = [
    {
      id: 'france', name: 'Kingdom of France', short: 'France', adjective: 'French', colour: '#3f67b0', great: true,
      ruler: 'Louis XVI', note: 'The crown is bankrupt, and the Estates General meet in May.',
      capital: 'Paris', at: [2.42, 46.73],
      provinces: [
        ['Île-de-France', [2.15, 48.45], [
          ['Paris', 'Paris', 2.35, 48.85, 550],
          ['Versailles', 'Versailles', 2.13, 48.8, 50],
          ['Orléans', 'Orléans', 1.9, 47.9, 45],
          ['Chartres', 'Chartres', 1.49, 48.45, 13],
          ['Beauvais', 'Beauvais', 2.08, 49.43, 13],
          ['Soissons', 'Soissons', 3.32, 49.38, 8]
        ]],
        ['Normandy', [1.02, 49.37], [
          ['Rouen', 'Rouen', 1.1, 49.44, 75, 1],
          ['Caen', 'Caen', -0.36, 49.19, 35],
          ['Le Havre', 'Le Havre', 0.12, 49.51, 18, 1],
          ['Cherbourg', 'Cherbourg', -1.62, 49.63, 10, 1],
          ['Alençon', 'Alençon', 0.08, 48.44, 13]
        ]],
        ['Brittany', [-1.85, 47.91], [
          ['Rennes', 'Rennes', -1.67, 48.11, 35],
          ['Nantes', 'Nantes', -1.55, 47.22, 80, 1],
          ['Brest', 'Brest', -4.48, 48.4, 30, 1],
          ['Saint-Malo', 'Saint-Malo', -2, 48.64, 15, 1],
          ['Lorient', 'Lorient', -3.37, 47.77, 20, 1],
          ['Vannes', 'Vannes', -2.75, 47.67, 9, 1]
        ]],
        ['Picardy and Flanders', [2.28, 50.31], [
          ['Lille', 'Lille', 3.06, 50.63, 60],
          ['Amiens', 'Amiens', 2.3, 49.9, 40],
          ['Dunkirk', 'Dunkerque', 2.38, 51.03, 27, 1],
          ['Calais', 'Calais', 1.86, 50.95, 8, 1],
          ['Arras', 'Arras', 2.78, 50.29, 20],
          ['Valenciennes', 'Valenciennes', 3.53, 50.35, 19]
        ]],
        ['Champagne and Lorraine', [4.81, 48.89], [
          ['Reims', 'Reims', 4.03, 49.25, 32],
          ['Nancy', 'Nancy', 6.18, 48.68, 30],
          ['Metz', 'Metz', 6.17, 49.12, 36],
          ['Troyes', 'Troyes', 4.08, 48.3, 28],
          ['Verdun', 'Verdun', 5.38, 49.17, 10],
          ['Châlons', 'Châlons-en-Champagne', 4.37, 48.95, 12]
        ]],
        ['Alsace', [7.22, 47.79], [
          ['Strasbourg', 'Strasbourg', 7.75, 48.58, 50],
          ['Colmar', 'Colmar', 7.37, 48.08, 13],
          ['Belfort', 'Belfort', 6.87, 47.63, 5],
          ['Mulhouse', 'Mulhouse', 7.33, 47.75, 7]
        ]],
        ['Burgundy', [5.34, 46.78], [
          ['Dijon', 'Dijon', 5.02, 47.32, 22],
          ['Besançon', 'Besançon', 6.02, 47.25, 30],
          ['Autun', 'Autun', 4.3, 46.95, 8],
          ['Auxerre', 'Auxerre', 3.57, 47.8, 12],
          ['Nevers', 'Nevers', 3.16, 46.99, 12],
          ['Mâcon', 'Mâcon', 4.83, 46.3, 9]
        ]],
        ['Anjou and Poitou', [-0.15, 46.7], [
          ['Poitiers', 'Poitiers', 0.33, 46.58, 20],
          ['Tours', 'Tours', 0.68, 47.38, 22],
          ['Angers', 'Angers', -0.55, 47.47, 30],
          ['Le Mans', 'Le Mans', 0.2, 48, 18],
          ['La Rochelle', 'La Rochelle', -1.14, 46.18, 18, 1],
          ['Rochefort', 'Rochefort', -0.98, 45.93, 18, 1],
          ['Angoulême', 'Angoulême', 0.15, 45.65, 13]
        ]],
        ['Lyonnais and Auvergne', [2.22, 46.05], [
          ['Lyon', 'Lyon', 4.85, 45.75, 145],
          ['Grenoble', 'Grenoble', 5.72, 45.17, 23],
          ['Clermont', 'Clermont-Ferrand', 3.09, 45.78, 24],
          ['Limoges', 'Limoges', 1.26, 45.83, 22],
          ['Bourges', 'Bourges', 2.4, 47.08, 18],
          ['Moulins', 'Moulins', 3.33, 46.57, 13],
          ['Saint-Étienne', 'Saint-Étienne', 4.39, 45.43, 20],
          ['Valence', 'Valence', 4.9, 44.93, 8]
        ]],
        ['Guyenne and Gascony', [-0.29, 43.88], [
          ['Bordeaux', 'Bordeaux', -0.58, 44.84, 110, 1],
          ['Bayonne', 'Bayonne', -1.48, 43.48, 13, 1],
          ['Pau', 'Pau', -0.37, 43.3, 9],
          ['Montauban', 'Montauban', 1.35, 44.02, 25],
          ['Périgueux', 'Périgueux', 0.72, 45.18, 6],
          ['Auch', 'Auch', 0.58, 43.65, 8],
          ['Cahors', 'Cahors', 1.44, 44.45, 10]
        ]],
        ['Languedoc', [2.02, 43.3], [
          ['Toulouse', 'Toulouse', 1.44, 43.6, 55],
          ['Montpellier', 'Montpellier', 3.88, 43.61, 31],
          ['Nîmes', 'Nîmes', 4.35, 43.83, 40],
          ['Carcassonne', 'Carcassonne', 2.35, 43.22, 11],
          ['Perpignan', 'Perpignan', 2.9, 42.7, 10],
          ['Béziers', 'Béziers', 3.21, 43.34, 13],
          ['Albi', 'Albi', 2.15, 43.93, 10]
        ]],
        ['Provence', [6.09, 43.67], [
          ['Aix', 'Aix-en-Provence', 5.45, 43.53, 24],
          ['Marseille', 'Marseille', 5.38, 43.3, 110, 1],
          ['Toulon', 'Toulon', 5.96, 43.13, 28, 1],
          ['Arles', 'Arles', 4.63, 43.68, 20],
          ['Avignon', 'Avignon', 4.82, 43.94, 24]
        ]],
        ['Corsica', [9.12, 42.26], [
          ['Bastia', 'Bastia', 9.44, 42.71, 8, 1],
          ['Ajaccio', 'Ajaccio', 8.73, 41.94, 4, 1],
          ['Calvi', 'Calvi', 8.75, 42.55, 1, 1],
          ['Corte', 'Corte', 9.15, 42.3, 2]
        ]]
      ]
    },
    {
      id: 'britain', name: 'Great Britain and Ireland', short: 'Great Britain', adjective: 'British', colour: '#b5343a', great: true,
      ruler: 'George III', note: 'Master of the sea, with Pitt the Younger as chief minister.',
      capital: 'London', at: [-1.25, 52.45],
      provinces: [
        ['London and the South East', [-0.34, 51.55], [
          ['London', 'London', -0.13, 51.51, 950, 1],
          ['Portsmouth', 'Portsmouth', -1.07, 50.8, 32, 1],
          ['Norwich', 'Norwich', 1.3, 52.63, 36],
          ['Oxford', 'Oxford', -1.26, 51.75, 11],
          ['Cambridge', 'Cambridge', 0.12, 52.2, 10],
          ['Dover', 'Dover', 1.3, 51.14, 7, 1],
          ['Brighton', 'Brighton', -0.14, 50.83, 5, 1],
          ['Colchester', 'Colchester', 0.9, 51.89, 11]
        ]],
        ['West Country', [-2.4, 51.14], [
          ['Bristol', 'Bristol', -2.6, 51.46, 60, 1],
          ['Plymouth', 'Plymouth', -4.14, 50.4, 40, 1],
          ['Bath', 'Bath', -2.36, 51.38, 30],
          ['Exeter', 'Exeter', -3.53, 50.72, 17, 1],
          ['Falmouth', 'Falmouth', -5.08, 50.15, 4, 1],
          ['Salisbury', 'Salisbury', -1.8, 51.07, 7]
        ]],
        ['Midlands', [-1.66, 52.7], [
          ['Birmingham', 'Birmingham', -1.9, 52.48, 70],
          ['Nottingham', 'Nottingham', -1.15, 52.95, 28],
          ['Coventry', 'Coventry', -1.51, 52.41, 16],
          ['Leicester', 'Leicester', -1.13, 52.64, 16],
          ['Lincoln', 'Lincoln', -0.54, 53.23, 7],
          ['Worcester', 'Worcester', -2.22, 52.19, 11],
          ['Derby', 'Derby', -1.48, 52.92, 10]
        ]],
        ['Northern England', [-1.99, 54.35], [
          ['York', 'York', -1.08, 53.96, 16],
          ['Liverpool', 'Liverpool', -2.97, 53.42, 75, 1],
          ['Manchester', 'Manchester', -2.24, 53.48, 70],
          ['Leeds', 'Leeds', -1.55, 53.8, 50],
          ['Newcastle', 'Newcastle upon Tyne', -1.61, 54.97, 28, 1],
          ['Sheffield', 'Sheffield', -1.47, 53.38, 40],
          ['Hull', 'Kingston upon Hull', -0.34, 53.75, 22, 1],
          ['Carlisle', 'Carlisle', -2.94, 54.9, 9]
        ]],
        ['Wales', [-3.64, 52.12], [
          ['Cardiff', 'Cardiff', -3.18, 51.48, 2, 1],
          ['Swansea', 'Swansea', -3.94, 51.63, 6, 1],
          ['Wrexham', 'Wrexham', -2.99, 53.05, 3],
          ['Aberystwyth', 'Aberystwyth', -4.07, 52.41, 2, 1],
          ['Bangor', 'Bangor', -4.13, 53.21, 2, 1]
        ]],
        ['Lowland Scotland', [-3.99, 55.48], [
          ['Edinburgh', 'Edinburgh', -3.2, 55.95, 80, 1],
          ['Glasgow', 'Glasgow', -4.26, 55.87, 70, 1],
          ['Aberdeen', 'Aberdeen', -2.1, 57.14, 25, 1],
          ['Dundee', 'Dundee', -2.98, 56.48, 24, 1],
          ['Perth', 'Perth', -3.43, 56.4, 14],
          ['Stirling', 'Stirling', -3.94, 56.12, 5],
          ['Dumfries', 'Dumfries', -3.61, 55.07, 6, 1]
        ]],
        ['Highlands', [-4.89, 57.29], [
          ['Inverness', 'Inverness', -4.22, 57.47, 8, 1],
          ['Fort William', 'Fort William', -5.1, 56.81, 1, 1],
          ['Stornoway', 'Stornoway', -6.38, 58.23, 1, 1],
          ['Kirkwall', 'Kirkwall', -2.96, 58.98, 2, 1]
        ]],
        ['Ulster', [-7.14, 54.45], [
          ['Belfast', 'Belfast', -5.93, 54.58, 18, 1],
          ['Londonderry', 'Derry', -7.31, 55, 10, 1],
          ['Newry', 'Newry', -6.34, 54.18, 9, 1],
          ['Armagh', 'Armagh', -6.67, 54.35, 2]
        ]],
        ['Leinster', [-6.87, 53.02], [
          ['Dublin', 'Dublin', -6.25, 53.33, 180, 1],
          ['Drogheda', 'Drogheda', -6.35, 53.72, 10, 1],
          ['Kilkenny', 'Kilkenny', -7.25, 52.65, 15],
          ['Wexford', 'Wexford', -6.48, 52.33, 9, 1],
          ['Athlone', 'Athlone', -7.92, 53.44, 4]
        ]],
        ['Munster and Connacht', [-8.58, 53.65], [
          ['Cork', 'Cork', -8.47, 51.9, 60, 1],
          ['Limerick', 'Limerick', -8.63, 52.66, 40, 1],
          ['Waterford', 'Waterford', -7.11, 52.24, 25, 1],
          ['Galway', 'Galway', -9.05, 53.3, 12, 1],
          ['Sligo', 'Sligo', -8.47, 54.26, 8, 1],
          ['Tralee', 'Tralee', -9.7, 52.27, 4, 1]
        ]]
      ]
    },
    {
      id: 'spain', name: 'Kingdom of Spain', short: 'Spain', adjective: 'Spanish', colour: '#d9a520', great: true,
      ruler: 'Charles IV', note: 'New to the throne, with the silver of the Americas behind it.',
      capital: 'Madrid', at: [-3.47, 39.99],
      provinces: [
        ['New Castile', [-3.01, 39.85], [
          ['Madrid', 'Madrid', -3.7, 40.42, 180],
          ['Toledo', 'Toledo', -4.02, 39.86, 18],
          ['Cuenca', 'Cuenca', -2.13, 40.07, 6],
          ['Guadalajara', 'Guadalajara', -3.16, 40.63, 6],
          ['Ciudad Real', 'Ciudad Real', -3.93, 38.99, 8],
          ['Aranjuez', 'Aranjuez', -3.6, 40.03, 4],
          ['Albacete', 'Albacete', -1.86, 38.99, 7]
        ]],
        ['Old Castile and León', [-4.92, 41.8], [
          ['Valladolid', 'Valladolid', -4.72, 41.66, 21],
          ['Burgos', 'Burgos', -3.68, 42.35, 9],
          ['Salamanca', 'Salamanca', -5.66, 40.97, 16],
          ['Segovia', 'Segovia', -4.12, 40.95, 10],
          ['León', 'León', -5.57, 42.6, 6],
          ['Santander', 'Santander', -3.84, 43.48, 5, 1],
          ['Zamora', 'Zamora', -5.74, 41.51, 9],
          ['Logroño', 'Logroño', -2.45, 42.47, 7]
        ]],
        ['Galicia and Asturias', [-7.77, 42.73], [
          ['Santiago', 'Santiago de Compostela', -8.55, 42.88, 15],
          ['La Coruña', 'A Coruña', -8.39, 43.37, 13, 1],
          ['Ferrol', 'Ferrol', -8.24, 43.5, 25, 1],
          ['Vigo', 'Vigo', -8.72, 42.23, 3, 1],
          ['Oviedo', 'Oviedo', -5.84, 43.36, 7],
          ['Gijón', 'Gijón', -5.66, 43.54, 4, 1]
        ]],
        ['Navarre and Biscay', [-1.9, 42.86], [
          ['Pamplona', 'Pamplona', -1.64, 42.82, 14],
          ['Bilbao', 'Bilbao', -2.93, 43.26, 11, 1],
          ['San Sebastián', 'Donostia/San Sebastián', -1.97, 43.31, 9, 1],
          ['Vitoria', 'Vitoria-Gasteiz', -2.67, 42.85, 6]
        ]],
        ['Aragon', [-0.57, 41.56], [
          ['Zaragoza', 'Zaragoza', -0.88, 41.66, 43],
          ['Huesca', 'Huesca', -0.41, 42.14, 7],
          ['Teruel', 'Teruel', -1.11, 40.35, 5],
          ['Calatayud', 'Calatayud', -1.64, 41.35, 7]
        ]],
        ['Catalonia', [1.29, 41.8], [
          ['Barcelona', 'Barcelona', 2.16, 41.39, 110, 1],
          ['Tarragona', 'Tarragona', 1.25, 41.13, 8, 1],
          ['Lérida', 'Lleida', 0.62, 41.62, 11],
          ['Gerona', 'Girona', 2.82, 41.98, 8],
          ['Reus', 'Reus', 1.11, 41.16, 14],
          ['Tortosa', 'Tortosa', 0.52, 40.81, 11]
        ]],
        ['Valencia and Murcia', [-1.2, 38.03], [
          ['Valencia', 'Valencia', -0.38, 39.47, 100, 1],
          ['Alicante', 'Alicante', -0.49, 38.37, 17, 1],
          ['Murcia', 'Murcia', -1.13, 37.99, 40],
          ['Cartagena', 'Cartagena', -0.99, 37.61, 50, 1],
          ['Elche', 'Elx', -0.7, 38.26, 17],
          ['Castellón', 'Castelló de la Plana', -0.03, 39.98, 11]
        ]],
        ['Extremadura', [-6.07, 39.24], [
          ['Badajoz', 'Badajoz', -6.97, 38.88, 11],
          ['Cáceres', 'Cáceres', -6.37, 39.48, 7],
          ['Mérida', 'Mérida', -6.34, 38.92, 4],
          ['Plasencia', 'Plasencia', -6.09, 40.03, 5]
        ]],
        ['Andalusia', [-4.84, 37.54], [
          ['Seville', 'Sevilla', -5.97, 37.38, 80, 1],
          ['Cádiz', 'Cádiz', -6.2, 36.54, 70, 1],
          ['Granada', 'Granada', -3.61, 37.19, 55],
          ['Málaga', 'Málaga', -4.42, 36.73, 50, 1],
          ['Córdoba', 'Córdoba', -4.77, 37.89, 35],
          ['Jaén', 'Jaén', -3.79, 37.77, 17],
          ['Almería', 'Almería', -2.46, 36.85, 8, 1]
        ]],
        ['Balearics', [2.98, 39.61], [
          ['Palma', 'Palma', 2.65, 39.57, 30, 1],
          ['Ibiza', 'Eivissa', 1.43, 38.92, 5, 1],
          ['Mahón', 'Maó', 4.26, 39.89, 12, 1]
        ]]
      ]
    },
    {
      id: 'portugal', name: 'Kingdom of Portugal', short: 'Portugal', adjective: 'Portuguese', colour: '#2f8a6b',
      ruler: 'Maria I', note: 'Britain\'s oldest ally, rich in Brazilian gold.',
      capital: 'Lisbon', at: [-7.71, 40.72],
      provinces: [
        ['Minho and Trás-os-Montes', [-6.93, 41.55], [
          ['Porto', 'Porto', -8.61, 41.15, 45, 1],
          ['Braga', 'Braga', -8.42, 41.55, 15],
          ['Bragança', 'Bragança', -6.76, 41.81, 4],
          ['Viana', 'Viana do Castelo', -8.83, 41.71, 8, 1],
          ['Guimarães', 'Guimarães', -8.3, 41.44, 6]
        ]],
        ['Beira', [-7.62, 40.46], [
          ['Coimbra', 'Coimbra', -8.42, 40.21, 15],
          ['Viseu', 'Viseu', -7.91, 40.66, 5],
          ['Guarda', 'Guarda', -7.27, 40.54, 3],
          ['Castelo Branco', 'Castelo Branco', -7.49, 39.82, 4],
          ['Leiria', 'Leiria', -8.81, 39.74, 3]
        ]],
        ['Lisbon and Estremadura', [-8.41, 39.43], [
          ['Lisbon', 'Lisbon', -9.13, 38.73, 180, 1],
          ['Setúbal', 'Setúbal', -8.89, 38.53, 12, 1],
          ['Santarém', 'Santarém', -8.68, 39.23, 8],
          ['Sintra', 'Sintra', -9.38, 38.8, 2]
        ]],
        ['Alentejo', [-7.7, 38.97], [
          ['Évora', 'Évora', -7.9, 38.57, 11],
          ['Elvas', 'Elvas', -7.16, 38.88, 10],
          ['Beja', 'Beja', -7.86, 38.02, 5],
          ['Portalegre', 'Portalegre', -7.43, 39.29, 6]
        ]],
        ['Algarve', [-7.86, 37.21], [
          ['Faro', 'Faro', -7.93, 37.03, 8, 1],
          ['Lagos', 'Lagos', -8.68, 37.11, 6, 1],
          ['Tavira', 'Tavira', -7.65, 37.13, 7, 1]
        ]]
      ]
    },
    {
      id: 'dutch', name: 'Dutch Republic', short: 'Dutch Republic', adjective: 'Dutch', colour: '#dd7a24',
      ruler: 'William V of Orange', note: 'The Stadtholder was put back by Prussian troops two years ago.',
      capital: 'Amsterdam', at: [6.27, 52.89],
      provinces: [
        ['Holland', [4.75, 52.13], [
          ['Amsterdam', 'Amsterdam', 4.89, 52.37, 217, 1],
          ['Rotterdam', 'Rotterdam', 4.48, 51.92, 53, 1],
          ['The Hague', 'The Hague', 4.3, 52.08, 38],
          ['Utrecht', 'Utrecht', 5.12, 52.09, 32],
          ['Leiden', 'Leiden', 4.49, 52.16, 31],
          ['Haarlem', 'Haarlem', 4.64, 52.38, 21],
          ['Middelburg', 'Middelburg', 3.61, 51.5, 20, 1]
        ]],
        ['Gelderland and Overijssel', [6.3, 52.25], [
          ['Arnhem', 'Arnhem', 5.91, 51.98, 9],
          ['Nijmegen', 'Nijmegen', 5.85, 51.84, 12],
          ['Zwolle', 'Zwolle', 6.09, 52.51, 12],
          ['Deventer', 'Deventer', 6.16, 52.26, 8],
          ['Zutphen', 'Zutphen', 6.2, 52.14, 7]
        ]],
        ['Friesland and Groningen', [6.55, 53.05], [
          ['Groningen', 'Groningen', 6.57, 53.22, 23],
          ['Leeuwarden', 'Leeuwarden', 5.81, 53.2, 15],
          ['Harlingen', 'Harlingen', 5.44, 53.16, 7, 1],
          ['Assen', 'Assen', 6.56, 53, 1]
        ]],
        ['States Brabant', [5.81, 51.47], [
          ['\'s-Hertogenbosch', '\'s-Hertogenbosch', 5.3, 51.7, 13],
          ['Breda', 'Breda', 4.78, 51.59, 8],
          ['Maastricht', 'Maastricht', 5.69, 50.85, 18],
          ['Bergen op Zoom', 'Bergen op Zoom', 4.3, 51.5, 5, 1],
          ['Venlo', 'Venlo', 6.17, 51.37, 4]
        ]]
      ]
    },
    {
      id: 'austria', name: 'Habsburg Monarchy', short: 'Austria', adjective: 'Austrian', colour: '#efe4c0', great: true,
      ruler: 'Joseph II', note: 'Emperor too. At war with the Ottomans, while Brabant and Hungary seethe.',
      capital: 'Vienna', at: [22.96, 48.13],
      provinces: [
        ['Austria', [15.76, 48.28], [
          ['Vienna', 'Vienna', 16.37, 48.21, 230],
          ['Linz', 'Linz', 14.29, 48.31, 17],
          ['Krems', 'Krems an der Donau', 15.61, 48.41, 4],
          ['Wiener Neustadt', 'Wiener Neustadt', 16.25, 47.8, 7],
          ['Steyr', 'Steyr', 14.42, 48.04, 7],
          ['Sankt Pölten', 'Sankt Pölten', 15.63, 48.2, 4]
        ]],
        ['Inner Austria', [14.82, 46.75], [
          ['Graz', 'Graz', 15.45, 47.07, 31],
          ['Trieste', 'Trieste', 13.79, 45.64, 25, 1],
          ['Laibach', 'Ljubljana', 14.51, 46.05, 10],
          ['Klagenfurt', 'Klagenfurt', 14.31, 46.62, 9],
          ['Marburg', 'Maribor', 15.65, 46.55, 5],
          ['Görz', 'Gorizia', 13.62, 45.94, 9],
          ['Villach', 'Villach', 13.86, 46.61, 3]
        ]],
        ['Tyrol', [11.22, 46.72], [
          ['Innsbruck', 'Innsbruck', 11.39, 47.26, 10],
          ['Bozen', 'Bolzano', 11.34, 46.49, 8],
          ['Trent', 'Trento', 11.12, 46.07, 11],
          ['Bregenz', 'Bregenz', 9.75, 47.5, 2],
          ['Brixen', 'Bressanone', 11.66, 46.72, 3]
        ]],
        ['Bohemia', [14, 49.79], [
          ['Prague', 'Prague', 14.42, 50.09, 75],
          ['Pilsen', 'Plzeň', 13.38, 49.75, 7],
          ['Budweis', 'České Budějovice', 14.47, 48.97, 5],
          ['Königgrätz', 'Hradec Králové', 15.83, 50.21, 5],
          ['Eger', 'Cheb', 12.37, 50.08, 7],
          ['Reichenberg', 'Liberec', 15.06, 50.77, 7],
          ['Leitmeritz', 'Litoměřice', 14.13, 50.53, 4]
        ]],
        ['Moravia', [17.44, 49.47], [
          ['Brünn', 'Brno', 16.61, 49.2, 20],
          ['Olmütz', 'Olomouc', 17.25, 49.6, 10],
          ['Iglau', 'Jihlava', 15.59, 49.4, 11],
          ['Troppau', 'Opava', 17.9, 49.94, 8],
          ['Teschen', 'Cieszyn', 18.63, 49.75, 5],
          ['Znaim', 'Znojmo', 16.05, 48.86, 5],
          ['Austerlitz', 'Slavkov u Brna', 16.88, 49.15, 2]
        ]],
        ['Hungary', [21.19, 47.27], [
          ['Buda', 'Budapest (Buda)', 19.03, 47.5, 25],
          ['Pest', 'Budapest (Pest)', 19.1, 47.49, 30],
          ['Debrecen', 'Debrecen', 21.63, 47.53, 29],
          ['Szeged', 'Szeged', 20.15, 46.25, 21],
          ['Raab', 'Győr', 17.64, 47.68, 12],
          ['Fünfkirchen', 'Pécs', 18.23, 46.08, 10],
          ['Grosswardein', 'Oradea', 21.93, 47.07, 7],
          ['Mohács', 'Mohács', 18.68, 45.99, 6],
          ['Neusatz', 'Novi Sad', 19.84, 45.25, 9]
        ]],
        ['Upper Hungary', [18.69, 48.72], [
          ['Pressburg', 'Bratislava', 17.11, 48.15, 29],
          ['Kaschau', 'Košice', 21.26, 48.71, 7],
          ['Tyrnau', 'Trnava', 17.59, 48.38, 7],
          ['Neusohl', 'Banská Bystrica', 19.15, 48.74, 5],
          ['Munkács', 'Mukachevo', 22.72, 48.44, 3],
          ['Eperies', 'Prešov', 21.23, 49, 7]
        ]],
        ['Transylvania', [24.38, 46.48], [
          ['Hermannstadt', 'Sibiu', 24.15, 45.8, 14],
          ['Klausenburg', 'Cluj-Napoca', 23.6, 46.77, 14],
          ['Brassó', 'Brașov', 25.61, 45.65, 18],
          ['Karlsburg', 'Alba Iulia', 23.58, 46.07, 5],
          ['Neumarkt', 'Târgu Mureș', 24.56, 46.54, 5]
        ]],
        ['Banat', [20.98, 45.37], [
          ['Temesvár', 'Timișoara', 21.23, 45.75, 10],
          ['Werschetz', 'Vršac', 21.3, 45.12, 7],
          ['Pancsova', 'Pančevo', 20.64, 44.87, 6],
          ['Lugos', 'Lugoj', 21.9, 45.69, 4]
        ]],
        ['Croatia and Slavonia', [16.52, 45.82], [
          ['Agram', 'Zagreb', 15.98, 45.81, 8],
          ['Fiume', 'Rijeka', 14.41, 45.34, 6, 1],
          ['Karlstadt', 'Karlovac', 15.55, 45.49, 4],
          ['Esseg', 'Osijek', 18.69, 45.55, 8],
          ['Warasdin', 'Varaždin', 16.34, 46.3, 5],
          ['Mitrowitz', 'Sremska Mitrovica', 19.61, 44.98, 5]
        ]],
        ['Galicia', [23.37, 49.91], [
          ['Lemberg', 'Lviv', 24.02, 49.84, 39],
          ['Brody', 'Brody', 25.15, 50.09, 15],
          ['Czernowitz', 'Chernivtsi', 25.94, 48.29, 5],
          ['Tarnów', 'Tarnów', 20.99, 50.01, 4],
          ['Przemyśl', 'Przemyśl', 22.77, 49.78, 5],
          ['Stanislau', 'Ivano-Frankivsk', 24.71, 48.92, 6],
          ['Zamość', 'Zamość', 23.25, 50.72, 5]
        ]],
        ['Austrian Netherlands', [4.68, 50.77], [
          ['Brussels', 'Brussels', 4.35, 50.85, 75],
          ['Antwerp', 'Antwerpen', 4.4, 51.22, 53, 1],
          ['Ghent', 'Gent', 3.72, 51.05, 51],
          ['Liège', 'Liège', 5.57, 50.63, 50],
          ['Bruges', 'Brugge', 3.22, 51.21, 31],
          ['Ostend', 'Oostende', 2.92, 51.21, 7, 1],
          ['Luxembourg', 'Luxembourg', 6.13, 49.61, 9],
          ['Namur', 'Namur', 4.87, 50.47, 15],
          ['Mons', 'Mons', 3.95, 50.45, 18]
        ]],
        ['Austrian Lombardy', [9.17, 45.38], [
          ['Milan', 'Milano', 9.19, 45.46, 131],
          ['Mantua', 'Mantova', 10.8, 45.16, 25],
          ['Cremona', 'Cremona', 10.02, 45.14, 22],
          ['Pavia', 'Pavia', 9.16, 45.19, 24],
          ['Como', 'Como', 9.08, 45.8, 14],
          ['Lodi', 'Lodi', 9.5, 45.31, 12]
        ]]
      ]
    },
    {
      id: 'prussia', name: 'Kingdom of Prussia', short: 'Prussia', adjective: 'Prussian', colour: '#3b4654', great: true,
      ruler: 'Frederick William II', note: 'Heir to Frederick the Great\'s army and his full war chest.',
      capital: 'Berlin', at: [14.88, 52.48],
      provinces: [
        ['Brandenburg', [13.45, 52.54], [
          ['Berlin', 'Berlin', 13.41, 52.52, 150],
          ['Potsdam', 'Potsdam', 13.07, 52.4, 27],
          ['Frankfurt an der Oder', 'Frankfurt (Oder)', 14.5, 52.34, 10],
          ['Brandenburg', 'Brandenburg an der Havel', 12.55, 52.41, 9],
          ['Küstrin', 'Kostrzyn nad Odrą', 14.65, 52.59, 5],
          ['Landsberg', 'Gorzów Wielkopolski', 15.23, 52.74, 6]
        ]],
        ['Pomerania', [15.52, 53.57], [
          ['Stettin', 'Szczecin', 14.55, 53.43, 17, 1],
          ['Kolberg', 'Kołobrzeg', 15.58, 54.18, 5, 1],
          ['Stargard', 'Stargard Szczeciński', 15.05, 53.34, 6],
          ['Köslin', 'Koszalin', 16.17, 54.19, 3]
        ]],
        ['Magdeburg', [11.65, 51.92], [
          ['Magdeburg', 'Magdeburg', 11.63, 52.13, 30],
          ['Halle', 'Halle', 11.97, 51.48, 20],
          ['Halberstadt', 'Halberstadt', 11.06, 51.9, 12],
          ['Dessau', 'Dessau', 12.25, 51.84, 8],
          ['Stendal', 'Stendal', 11.86, 52.61, 5]
        ]],
        ['Silesia', [17.13, 50.96], [
          ['Breslau', 'Wrocław', 17.03, 51.1, 57],
          ['Glogau', 'Głogów', 16.08, 51.66, 9],
          ['Schweidnitz', 'Świdnica', 16.49, 50.84, 9],
          ['Neisse', 'Nysa', 17.33, 50.47, 6],
          ['Oppeln', 'Opole', 17.93, 50.67, 3],
          ['Hirschberg', 'Jelenia Góra', 15.73, 50.9, 6],
          ['Gleiwitz', 'Gliwice', 18.68, 50.3, 2]
        ]],
        ['West Prussia', [17.71, 54.08], [
          ['Marienwerder', 'Kwidzyn', 18.93, 53.72, 4],
          ['Elbing', 'Elbląg', 19.25, 54.14, 16, 1],
          ['Bromberg', 'Bydgoszcz', 18.01, 53.12, 4],
          ['Graudenz', 'Grudziądz', 18.75, 53.48, 4],
          ['Kulm', 'Chełmno', 18.43, 53.35, 3],
          ['Marienburg', 'Malbork', 19.03, 54.04, 5]
        ]],
        ['East Prussia', [20.53, 54.1], [
          ['Königsberg', 'Kaliningrad', 20.51, 54.71, 56, 1],
          ['Memel', 'Klaipėda', 21.13, 55.73, 6, 1],
          ['Tilsit', 'Sovetsk', 21.88, 55.08, 8],
          ['Insterburg', 'Chernyakhovsk', 21.82, 54.63, 5],
          ['Allenstein', 'Olsztyn', 20.49, 53.78, 2],
          ['Eylau', 'Bagrationovsk', 20.64, 54.39, 2]
        ]],
        ['Cleves and Mark', [7.74, 51.44], [
          ['Wesel', 'Wesel', 6.62, 51.67, 5],
          ['Hamm', 'Hamm', 7.82, 51.68, 3],
          ['Duisburg', 'Duisburg', 6.77, 51.43, 4],
          ['Cleves', 'Kleve', 6.14, 51.79, 4]
        ]],
        ['East Frisia', [7.64, 53.4], [
          ['Emden', 'Emden', 7.21, 53.37, 8, 1],
          ['Aurich', 'Aurich', 7.48, 53.47, 2],
          ['Leer', 'Leer', 7.46, 53.23, 4]
        ]]
      ]
    },
    {
      id: 'saxony', name: 'Electorate of Saxony', short: 'Saxony', adjective: 'Saxon', colour: '#7fae54',
      ruler: 'Frederick Augustus III', note: 'Wealthy, careful, and wedged between Prussia and Austria.',
      capital: 'Dresden', at: [13.05, 50.98],
      provinces: [
        ['Meissen', [13.07, 50.97], [
          ['Dresden', 'Dresden', 13.74, 51.05, 53],
          ['Leipzig', 'Leipzig', 12.37, 51.34, 31],
          ['Freiberg', 'Freiberg', 13.34, 50.91, 9],
          ['Chemnitz', 'Chemnitz', 12.93, 50.84, 11],
          ['Meissen', 'Meissen', 13.47, 51.16, 4],
          ['Zwickau', 'Zwickau', 12.49, 50.73, 4]
        ]],
        ['Lusatia', [14.61, 51.26], [
          ['Bautzen', 'Bautzen', 14.43, 51.18, 7],
          ['Görlitz', 'Görlitz', 14.96, 51.17, 8],
          ['Zittau', 'Zittau', 14.8, 50.9, 8]
        ]]
      ]
    },
    {
      id: 'bavaria', name: 'Electorate of Bavaria', short: 'Bavaria', adjective: 'Bavarian', colour: '#6fb4d8',
      ruler: 'Charles Theodore', note: 'Austria has twice tried to trade for it.',
      capital: 'Munich', at: [12.02, 48.59],
      provinces: [
        ['Upper Bavaria', [11.69, 48.28], [
          ['Munich', 'München', 11.58, 48.14, 38],
          ['Ingolstadt', 'Ingolstadt', 11.42, 48.77, 8],
          ['Landshut', 'Landshut', 12.16, 48.53, 7],
          ['Passau', 'Passau', 13.43, 48.57, 8],
          ['Straubing', 'Straubing', 12.57, 48.88, 7],
          ['Rosenheim', 'Rosenheim', 12.12, 47.86, 2]
        ]],
        ['Upper Palatinate', [12.04, 49.43], [
          ['Amberg', 'Amberg', 11.86, 49.44, 6],
          ['Regensburg', 'Regensburg', 12.12, 49.03, 20],
          ['Weiden', 'Weiden in der Oberpfalz', 12.16, 49.68, 2],
          ['Cham', 'Cham', 12.66, 49.23, 2]
        ]]
      ]
    },
    {
      id: 'hanover', name: 'Electorate of Hanover', short: 'Hanover', adjective: 'Hanoverian', colour: '#cf6f63',
      ruler: 'George III', note: 'Ruled by the King of Great Britain, but governed apart.',
      capital: 'Hanover', at: [9.92, 52.7],
      provinces: [
        ['Calenberg and Brunswick', [9.97, 52.32], [
          ['Hanover', 'Hannover', 9.73, 52.37, 17],
          ['Brunswick', 'Braunschweig', 10.53, 52.27, 27],
          ['Göttingen', 'Göttingen', 9.93, 51.53, 9],
          ['Osnabrück', 'Osnabrück', 8.05, 52.28, 9],
          ['Celle', 'Celle', 10.08, 52.62, 8],
          ['Hildesheim', 'Hildesheim', 9.95, 52.15, 11]
        ]],
        ['Bremen and Verden', [9.11, 53.37], [
          ['Stade', 'Stade', 9.48, 53.59, 4, 1],
          ['Hamburg', 'Hamburg', 10.02, 53.58, 100, 1],
          ['Bremen', 'Bremen', 8.81, 53.08, 35, 1],
          ['Lüneburg', 'Lüneburg', 10.41, 53.25, 10],
          ['Verden', 'Verden', 9.23, 52.92, 3]
        ]]
      ]
    },
    {
      id: 'germany', name: 'German States', short: 'German States', adjective: 'German', colour: '#a98fc4',
      ruler: 'Princes, bishops and free cities', note: 'Some three hundred states of the Empire, drawn here as one.',
      capital: 'Frankfurt', at: [9.32, 49.87],
      provinces: [
        ['Swabia', [9.42, 48.66], [
          ['Stuttgart', 'Stuttgart', 9.18, 48.78, 20],
          ['Augsburg', 'Augsburg', 10.9, 48.37, 30],
          ['Ulm', 'Ulm', 9.99, 48.4, 13],
          ['Karlsruhe', 'Karlsruhe', 8.4, 49.01, 7],
          ['Freiburg', 'Freiburg im Breisgau', 7.85, 48, 9],
          ['Heilbronn', 'Heilbronn', 9.22, 49.14, 6],
          ['Mannheim', 'Mannheim', 8.48, 49.5, 22]
        ]],
        ['Franconia', [10.79, 49.6], [
          ['Nuremberg', 'Nürnberg', 11.08, 49.45, 30],
          ['Würzburg', 'Würzburg', 9.95, 49.79, 20],
          ['Bamberg', 'Bamberg', 10.9, 49.9, 18],
          ['Bayreuth', 'Bayreuth', 11.58, 49.95, 10],
          ['Ansbach', 'Ansbach', 10.59, 49.3, 12]
        ]],
        ['Hesse', [9.26, 50.8], [
          ['Kassel', 'Kassel', 9.5, 51.32, 20],
          ['Frankfurt', 'Frankfurt am Main', 8.68, 50.12, 36],
          ['Darmstadt', 'Darmstadt', 8.65, 49.87, 9],
          ['Hanau', 'Hanau', 8.92, 50.13, 11],
          ['Fulda', 'Fulda', 9.68, 50.55, 8],
          ['Marburg an der Lahn', 'Marburg', 8.77, 50.81, 6]
        ]],
        ['Rhineland', [7.16, 49.81], [
          ['Mainz', 'Mainz', 8.27, 49.97, 30],
          ['Trier', 'Trier', 6.64, 49.76, 8],
          ['Koblenz', 'Koblenz', 7.58, 50.35, 12],
          ['Worms', 'Worms', 8.35, 49.63, 6],
          ['Speyer', 'Speyer', 8.43, 49.32, 5],
          ['Saarbrücken', 'Saarbrücken', 6.98, 49.24, 3]
        ]],
        ['Westphalia', [6.6, 50.9], [
          ['Münster', 'Münster', 7.63, 51.96, 14],
          ['Cologne', 'Köln', 6.96, 50.94, 42],
          ['Düsseldorf', 'Düsseldorf', 6.78, 51.22, 20],
          ['Aachen', 'Aachen', 6.08, 50.78, 23],
          ['Paderborn', 'Paderborn', 8.75, 51.72, 5],
          ['Bonn', 'Bonn', 7.1, 50.73, 11]
        ]],
        ['Thuringia', [10.73, 50.94], [
          ['Weimar', 'Weimar', 11.33, 50.98, 6],
          ['Erfurt', 'Erfurt', 11.03, 50.98, 17],
          ['Gotha', 'Gotha', 10.7, 50.95, 11],
          ['Jena', 'Jena', 11.59, 50.93, 5],
          ['Eisenach', 'Eisenach', 10.32, 50.98, 8]
        ]],
        ['Mecklenburg', [12.44, 53.74], [
          ['Schwerin', 'Schwerin', 11.41, 53.63, 9],
          ['Rostock', 'Rostock', 12.14, 54.09, 11, 1],
          ['Wismar', 'Wismar', 11.45, 53.89, 6, 1],
          ['Neubrandenburg', 'Neubrandenburg', 13.28, 53.56, 4]
        ]],
        ['Salzburg', [13.28, 47.35], [
          ['Salzburg', 'Salzburg', 13.04, 47.8, 16],
          ['Hallein', 'Hallein', 13.1, 47.68, 5],
          ['Radstadt', 'Radstadt', 13.45, 47.38, 1]
        ]]
      ]
    },
    {
      id: 'poland', name: 'Poland-Lithuania', short: 'Poland-Lithuania', adjective: 'Polish', colour: '#d987a5',
      ruler: 'Stanisław II August', note: 'Its Great Sejm sits in Warsaw, writing reforms its neighbours dread.',
      capital: 'Warsaw', at: [25.79, 53.02],
      provinces: [
        ['Greater Poland', [18.42, 52.02], [
          ['Posen', 'Poznań', 16.93, 52.41, 15],
          ['Danzig', 'Gdańsk', 18.65, 54.35, 46, 1],
          ['Thorn', 'Toruń', 18.6, 53.01, 8],
          ['Kalisz', 'Kalisz', 18.09, 51.76, 7],
          ['Gnesen', 'Gniezno', 17.58, 52.53, 4],
          ['Sieradz', 'Sieradz', 18.73, 51.6, 2]
        ]],
        ['Lesser Poland', [22.83, 51.51], [
          ['Cracow', 'Kraków', 19.94, 50.06, 24],
          ['Lublin', 'Lublin', 22.57, 51.25, 9],
          ['Sandomierz', 'Sandomierz', 21.75, 50.69, 2],
          ['Kielce', 'Kielce', 20.63, 50.87, 2],
          ['Częstochowa', 'Częstochowa', 19.12, 50.8, 2]
        ]],
        ['Mazovia', [21.16, 52.47], [
          ['Warsaw', 'Warszawa', 21.01, 52.23, 100],
          ['Płock', 'Płock', 19.71, 52.55, 3],
          ['Białystok', 'Białystok', 23.16, 53.13, 4],
          ['Radom', 'Radom', 21.15, 51.4, 2],
          ['Łomża', 'Łomża', 22.06, 53.18, 2]
        ]],
        ['Lithuania', [24.75, 54.78], [
          ['Vilnius', 'Vilnius', 25.28, 54.69, 24],
          ['Grodno', 'Hrodna', 23.83, 53.69, 5],
          ['Kovno', 'Kaunas', 23.9, 54.9, 5],
          ['Nowogródek', 'Navahrudak', 25.82, 53.59, 3],
          ['Lida', 'Lida', 25.3, 53.88, 2],
          ['Šiauliai', 'Šiauliai', 23.32, 55.93, 2]
        ]],
        ['Minsk and Polesia', [28.19, 53.27], [
          ['Minsk', 'Minsk', 27.57, 53.9, 7],
          ['Brest-Litovsk', 'Brest', 23.69, 52.1, 4],
          ['Pinsk', 'Pinsk', 26.1, 52.12, 5],
          ['Slutsk', 'Slutsk', 27.56, 53.03, 5],
          ['Nesvizh', 'Nyasvizh', 26.68, 53.22, 3],
          ['Bobruisk', 'Babruysk', 29.22, 53.14, 2]
        ]],
        ['Volhynia', [25.61, 51.06], [
          ['Zhitomir', 'Zhytomyr', 28.68, 50.26, 6],
          ['Lutsk', 'Luts\'k', 25.34, 50.76, 3],
          ['Dubno', 'Dubno', 25.73, 50.42, 7],
          ['Rovno', 'Rivne', 26.23, 50.62, 3],
          ['Kovel', 'Kovel\'', 24.71, 51.22, 2]
        ]],
        ['Podolia', [28.44, 49.03], [
          ['Kamenets', 'Kamianets-Podilskyi', 26.58, 48.68, 9],
          ['Bratslav', 'Bratslav', 28.94, 48.82, 3],
          ['Vinnitsa', 'Vinnytsya', 28.48, 49.23, 4],
          ['Uman', 'Uman\'', 30.22, 48.75, 6],
          ['Bila Tserkva', 'Bila Tserkva', 30.11, 49.81, 5],
          ['Berdichev', 'Berdychiv', 28.57, 49.78, 5]
        ]],
        ['Courland', [21.92, 56.93], [
          ['Mitau', 'Jelgava', 23.71, 56.65, 10],
          ['Libau', 'Liepāja', 21.04, 56.54, 5, 1],
          ['Windau', 'Ventspils', 21.56, 57.39, 2, 1],
          ['Goldingen', 'Kuldīga', 21.96, 56.97, 3],
          ['Bauske', 'Bauska', 24.19, 56.41, 1]
        ]]
      ]
    },
    {
      id: 'russia', name: 'Russian Empire', short: 'Russia', adjective: 'Russian', colour: '#5f8f4e', great: true,
      ruler: 'Catherine II', note: 'At war with both the Ottomans and Sweden, and winning neither cheaply.',
      capital: 'Saint Petersburg', at: [40.66, 55.76],
      provinces: [
        ['Ingria and Novgorod', [29.57, 58.13], [
          ['Saint Petersburg', 'Saint Petersburg', 30.31, 59.94, 220, 1],
          ['Novgorod', 'Velikiy Novgorod', 31.27, 58.52, 7],
          ['Pskov', 'Pskov', 28.35, 57.81, 7],
          ['Vyborg', 'Vyborg', 28.75, 60.71, 3, 1],
          ['Kronstadt', 'Kronstadt', 29.76, 59.92, 10, 1],
          ['Gatchina', 'Gatchina', 30.13, 59.58, 3]
        ]],
        ['Estonia and Livonia', [26.05, 58.18], [
          ['Riga', 'Riga', 24.11, 56.95, 28, 1],
          ['Reval', 'Tallinn', 24.75, 59.43, 11, 1],
          ['Dorpat', 'Tartu', 26.73, 58.38, 4],
          ['Narva', 'Narva', 28.13, 59.39, 4, 1],
          ['Pernau', 'Pärnu', 24.5, 58.39, 2, 1],
          ['Arensburg', 'Kuressaare', 22.5, 58.25, 1, 1]
        ]],
        ['White Russia', [30.69, 53.7], [
          ['Mogilev', 'Mahilyow', 30.34, 53.92, 10],
          ['Vitebsk', 'Vitsyebsk', 30.2, 55.19, 11],
          ['Dünaburg', 'Daugavpils', 26.53, 55.88, 2],
          ['Gomel', 'Homyel\'', 30.99, 52.44, 4],
          ['Polotsk', 'Polatsk', 28.79, 55.49, 4]
        ]],
        ['Smolensk', [33.98, 54.31], [
          ['Smolensk', 'Smolensk', 32.04, 54.78, 12],
          ['Kaluga', 'Kaluga', 36.28, 54.53, 17],
          ['Bryansk', 'Bryansk', 34.37, 53.25, 4],
          ['Vyazma', 'Vyaz\'ma', 34.3, 55.21, 9],
          ['Maloyaroslavets', 'Maloyaroslavets', 36.47, 55.01, 2]
        ]],
        ['Moscow', [39.18, 55.63], [
          ['Moscow', 'Moscow', 37.62, 55.75, 175],
          ['Tula', 'Tula', 37.62, 54.2, 25],
          ['Tver', 'Tver', 35.9, 56.86, 15],
          ['Yaroslavl', 'Yaroslavl\'', 39.87, 57.63, 19],
          ['Vladimir', 'Vladimir', 40.4, 56.14, 4],
          ['Ryazan', 'Ryazan\'', 39.69, 54.63, 5],
          ['Borodino', 'Borodino', 35.82, 55.53, 1]
        ]],
        ['Archangel and Vologda', [42.97, 61.49], [
          ['Archangel', 'Arkhangel\'sk', 40.54, 64.54, 10, 1],
          ['Vologda', 'Vologda', 39.88, 59.22, 9],
          ['Kostroma', 'Kostroma', 40.93, 57.77, 9],
          ['Petrozavodsk', 'Petrozavodsk', 34.35, 61.78, 3],
          ['Veliky Ustyug', 'Velikiy Ustyug', 46.31, 60.76, 7]
        ]],
        ['Little Russia', [32.81, 50.73], [
          ['Kiev', 'Kyiv', 30.52, 50.45, 30],
          ['Kharkov', 'Kharkiv', 36.25, 49.98, 11],
          ['Poltava', 'Poltava', 34.54, 49.59, 8],
          ['Chernigov', 'Chernihiv', 31.28, 51.51, 4],
          ['Sumy', 'Sumy', 34.8, 50.92, 9],
          ['Nezhin', 'Nizhyn', 31.89, 51.05, 11]
        ]],
        ['New Russia', [40.56, 48.13], [
          ['Ekaterinoslav', 'Dnipro', 34.98, 48.45, 2],
          ['Kherson', 'Kherson', 32.62, 46.66, 20, 1],
          ['Elizavetgrad', 'Kropyvnytskyi', 32.26, 48.51, 5],
          ['Taganrog', 'Taganrog', 38.9, 47.24, 6, 1],
          ['Azov', 'Azov', 39.42, 47.11, 2, 1],
          ['Cherkassk', 'Starocherkasskaya', 40.04, 47.24, 10],
          ['Mariupol', 'Mariupol\'', 37.54, 47.1, 2, 1]
        ]],
        ['Crimea', [34.19, 45.35], [
          ['Simferopol', 'Simferopol\'', 34.11, 44.96, 2],
          ['Sevastopol', 'Sevastopol\'', 33.52, 44.59, 15, 1],
          ['Kaffa', 'Feodosiya', 35.38, 45.04, 3, 1],
          ['Kerch', 'Kerch', 36.47, 45.36, 2, 1],
          ['Bakhchisarai', 'Bakhchysaray', 33.86, 44.76, 6]
        ]],
        ['Voronezh', [39.59, 51.59], [
          ['Voronezh', 'Voronezh', 39.18, 51.67, 15],
          ['Kursk', 'Kursk', 36.19, 51.74, 17],
          ['Orel', 'Orël', 36.08, 52.97, 15],
          ['Tambov', 'Tambov', 41.44, 52.73, 10],
          ['Belgorod', 'Belgorod', 36.58, 50.61, 7],
          ['Penza', 'Penza', 45, 53.2, 9]
        ]],
        ['Kazan', [48.29, 56.38], [
          ['Kazan', 'Kazan\'', 49.12, 55.79, 25],
          ['Nizhny Novgorod', 'Nizhniy Novgorod', 44, 56.33, 11],
          ['Simbirsk', 'Ulyanovsk', 48.39, 54.33, 11],
          ['Vyatka', 'Kirov', 49.66, 58.6, 7],
          ['Perm', 'Perm\'', 56.25, 58.01, 3],
          ['Saransk', 'Saransk', 45.17, 54.18, 7]
        ]],
        ['Lower Volga', [44.64, 49.95], [
          ['Astrakhan', 'Astrakhan\'', 48.04, 46.35, 18, 1],
          ['Saratov', 'Saratov', 46.01, 51.54, 7],
          ['Tsaritsyn', 'Volgograd', 44.5, 48.72, 3],
          ['Samara', 'Samara', 50.15, 53.2, 4],
          ['Stavropol', 'Stavropol\'', 41.97, 45.04, 2]
        ]],
        ['Orenburg and Siberia', [74.37, 59.55], [
          ['Orenburg', 'Orenburg', 55.1, 51.77, 4],
          ['Ufa', 'Ufa', 55.97, 54.74, 2],
          ['Ekaterinburg', 'Yekaterinburg', 60.61, 56.85, 8],
          ['Chelyabinsk', 'Chelyabinsk', 61.43, 55.15, 2]
        ]]
      ]
    },
    {
      id: 'sweden', name: 'Kingdom of Sweden', short: 'Sweden', adjective: 'Swedish', colour: '#4fa3b5',
      ruler: 'Gustav III', note: 'At war with Russia, and the king has just humbled his nobles.',
      capital: 'Stockholm', at: [14.94, 62.07],
      provinces: [
        ['Svealand', [15.02, 60.1], [
          ['Stockholm', 'Stockholm', 18.06, 59.33, 72, 1],
          ['Uppsala', 'Uppsala', 17.64, 59.86, 5],
          ['Karlstad', 'Karlstad', 13.5, 59.39, 2],
          ['Falun', 'Falun', 15.63, 60.6, 5],
          ['Örebro', 'Örebro', 15.21, 59.27, 3],
          ['Nyköping', 'Nyköping', 17.01, 58.75, 2, 1],
          ['Västerås', 'Västerås', 16.55, 59.62, 3]
        ]],
        ['Götaland', [15.43, 57.56], [
          ['Gothenburg', 'Göteborg', 11.97, 57.71, 13, 1],
          ['Norrköping', 'Norrköping', 16.18, 58.59, 9, 1],
          ['Linköping', 'Linköping', 15.62, 58.41, 3],
          ['Jönköping', 'Jönköping', 14.15, 57.78, 3],
          ['Kalmar', 'Kalmar', 16.35, 56.67, 5, 1],
          ['Visby', 'Visby', 18.3, 57.63, 4, 1],
          ['Växjö', 'Växjö', 14.81, 56.88, 1]
        ]],
        ['Scania and Blekinge', [13.65, 55.93], [
          ['Malmö', 'Malmö', 13, 55.6, 4, 1],
          ['Karlskrona', 'Karlskrona', 15.61, 56.19, 10, 1],
          ['Lund', 'Lund', 13.19, 55.71, 3],
          ['Landskrona', 'Landskrona', 12.85, 55.9, 4, 1],
          ['Kristianstad', 'Kristianstad', 14.15, 56.03, 2]
        ]],
        ['Norrland', [15.7, 63.26], [
          ['Gävle', 'Gävle', 17.14, 60.67, 5, 1],
          ['Umeå', 'Umeå', 20.26, 63.83, 1, 1],
          ['Härnösand', 'Härnösand', 17.93, 62.64, 2, 1],
          ['Östersund', 'Östersund', 14.64, 63.18, 1],
          ['Hudiksvall', 'Hudiksvall', 17.1, 61.73, 1, 1]
        ]],
        ['Finland', [24.36, 62.16], [
          ['Åbo', 'Turku', 22.27, 60.45, 9, 1],
          ['Helsingfors', 'Helsinki', 24.94, 60.17, 3, 1],
          ['Sveaborg', 'Suomenlinna', 24.97, 60.2, 4, 1],
          ['Tavastehus', 'Hämeenlinna', 24.46, 61, 2],
          ['Vasa', 'Vaasa', 21.62, 63.1, 2, 1],
          ['Uleåborg', 'Oulu', 25.47, 65.01, 3, 1],
          ['Kuopio', 'Kuopio', 27.68, 62.89, 1],
          ['Jyväskylä', 'Jyväskylä', 25.75, 62.24, 1]
        ]],
        ['Swedish Pomerania', [12.94, 54.16], [
          ['Stralsund', 'Stralsund', 13.08, 54.31, 11, 1],
          ['Greifswald', 'Greifswald', 13.39, 54.09, 5, 1],
          ['Wolgast', 'Wolgast', 13.75, 54.07, 4, 1]
        ]]
      ]
    },
    {
      id: 'denmark', name: 'Denmark-Norway', short: 'Denmark-Norway', adjective: 'Danish', colour: '#a8554a',
      ruler: 'Christian VII', note: 'The king is mad; Crown Prince Frederick rules and frees the serfs.',
      capital: 'Copenhagen', at: [9.92, 61.53],
      provinces: [
        ['Zealand', [11.49, 55.5], [
          ['Copenhagen', 'København', 12.55, 55.69, 100, 1],
          ['Elsinore', 'Helsingør', 12.59, 56.03, 5, 1],
          ['Roskilde', 'Roskilde', 12.08, 55.64, 2],
          ['Rønne', 'Rønne', 14.71, 55.11, 2, 1]
        ]],
        ['Jutland and Funen', [9, 55.93], [
          ['Aarhus', 'Aarhus', 10.2, 56.16, 4, 1],
          ['Odense', 'Odense', 10.39, 55.4, 6],
          ['Aalborg', 'Aalborg', 9.92, 57.04, 5, 1],
          ['Viborg', 'Viborg', 9.4, 56.45, 2],
          ['Ribe', 'Ribe', 8.77, 55.33, 2],
          ['Fredericia', 'Fredericia', 9.74, 55.6, 3, 1]
        ]],
        ['Schleswig-Holstein', [9.42, 54.31], [
          ['Kiel', 'Kiel', 10.12, 54.32, 7, 1],
          ['Altona', 'Altona', 9.9, 53.65, 23, 1],
          ['Flensburg', 'Flensburg', 9.44, 54.78, 11, 1],
          ['Lübeck', 'Lübeck', 10.69, 53.87, 25, 1],
          ['Schleswig', 'Schleswig', 9.56, 54.52, 6],
          ['Glückstadt', 'Glückstadt', 9.43, 53.8, 5, 1]
        ]],
        ['Akershus', [9.55, 60.89], [
          ['Christiania', 'Oslo', 10.75, 59.91, 9, 1],
          ['Christiansand', 'Kristiansand', 7.99, 58.16, 4, 1],
          ['Drammen', 'Drammen', 10.2, 59.74, 5, 1],
          ['Fredrikstad', 'Fredrikstad', 10.93, 59.22, 2, 1],
          ['Kongsberg', 'Kongsberg', 9.65, 59.67, 7],
          ['Hamar', 'Hamar', 11.07, 60.79, 1]
        ]],
        ['Bergenhus', [6.9, 60.12], [
          ['Bergen', 'Bergen', 5.32, 60.39, 18, 1],
          ['Stavanger', 'Stavanger', 5.69, 58.97, 2, 1],
          ['Haugesund', 'Haugesund', 5.27, 59.41, 1, 1]
        ]],
        ['Trondhjem', [11.43, 63.19], [
          ['Trondhjem', 'Trondheim', 10.4, 63.43, 9, 1],
          ['Christiansund', 'Kristiansund', 7.73, 63.08, 2, 1],
          ['Molde', 'Molde', 7.16, 62.76, 1, 1],
          ['Røros', 'Røros', 11.38, 62.57, 1]
        ]],
        ['Iceland and the Faroes', [-18.93, 65], [
          ['Reykjavík', 'Reykjavík', -21.9, 64.14, 1, 1],
          ['Tórshavn', 'Tórshavn', -6.77, 62.01, 1, 1]
        ]]
      ]
    },
    {
      id: 'swiss', name: 'Swiss Confederacy', short: 'Switzerland', adjective: 'Swiss', colour: '#c7443c',
      ruler: 'The Federal Diet', note: 'Thirteen cantons with their subjects and allies. Nobody rules them all.',
      capital: 'Bern', at: [7.53, 46.72],
      provinces: [
        ['Bern and the West', [7.34, 46.89], [
          ['Bern', 'Bern', 7.45, 46.95, 12],
          ['Geneva', 'Genève', 6.15, 46.18, 26],
          ['Basel', 'Basel', 7.57, 47.56, 15],
          ['Lausanne', 'Lausanne', 6.64, 46.53, 9],
          ['Neuchâtel', 'Neuchâtel', 6.93, 46.99, 4],
          ['Fribourg', 'Fribourg', 7.15, 46.8, 5]
        ]],
        ['Zürich and the East', [8.84, 47.23], [
          ['Zürich', 'Zürich', 8.55, 47.37, 10],
          ['Lucerne', 'Luzern', 8.31, 47.05, 4],
          ['St. Gallen', 'Sankt Gallen', 9.37, 47.42, 8],
          ['Schaffhausen', 'Schaffhausen', 8.63, 47.7, 6],
          ['Winterthur', 'Winterthur', 8.73, 47.5, 3]
        ]],
        ['Alpine Leagues', [8.94, 46.46], [
          ['Chur', 'Chur', 9.53, 46.85, 2],
          ['Sion', 'Sion', 7.36, 46.23, 2],
          ['Lugano', 'Lugano', 8.96, 46.01, 3],
          ['Bellinzona', 'Bellinzona', 9.02, 46.19, 1]
        ]]
      ]
    },
    {
      id: 'sardinia', name: 'Kingdom of Sardinia', short: 'Sardinia', adjective: 'Sardinian', colour: '#8a5aa0',
      ruler: 'Victor Amadeus III', note: 'The house of Savoy, keeper of the Alpine passes.',
      capital: 'Turin', at: [7.72, 45.12],
      provinces: [
        ['Piedmont', [7.81, 45.1], [
          ['Turin', 'Torino', 7.69, 45.07, 82],
          ['Alessandria', 'Alessandria', 8.61, 44.91, 18],
          ['Cuneo', 'Cuneo', 7.55, 44.39, 9],
          ['Novara', 'Novara', 8.62, 45.45, 9],
          ['Asti', 'Asti', 8.21, 44.9, 11],
          ['Aosta', 'Aosta', 7.32, 45.74, 5],
          ['Marengo', 'Spinetta Marengo', 8.68, 44.89, 1]
        ]],
        ['Savoy', [6.34, 45.79], [
          ['Chambéry', 'Chambéry', 5.93, 45.57, 11],
          ['Annecy', 'Annecy', 6.12, 45.9, 5],
          ['Thonon', 'Thonon-les-Bains', 6.48, 46.36, 3],
          ['Saint-Jean-de-Maurienne', 'Saint-Jean-de-Maurienne', 6.35, 45.28, 2]
        ]],
        ['Nice', [7.17, 43.91], [
          ['Nice', 'Nice', 7.27, 43.71, 20, 1],
          ['Antibes', 'Antibes', 7.11, 43.58, 4, 1],
          ['Grasse', 'Grasse', 6.92, 43.67, 10]
        ]],
        ['Sardinia', [9.05, 40.41], [
          ['Cagliari', 'Cagliari', 9.13, 39.24, 20, 1],
          ['Sassari', 'Sassari', 8.55, 40.73, 15],
          ['Oristano', 'Oristano', 8.59, 39.9, 5],
          ['Alghero', 'Alghero', 8.33, 40.57, 6, 1],
          ['Nuoro', 'Nuoro', 9.31, 40.32, 3]
        ]]
      ]
    },
    {
      id: 'genoa', name: 'Republic of Genoa', short: 'Genoa', adjective: 'Genoese', colour: '#e8b7a0',
      ruler: 'The Doge', note: 'A banker\'s republic, living on old money.',
      capital: 'Genoa', at: [7.82, 43.97],
      provinces: [
        ['Western Riviera', [7.81, 43.97], [
          ['Savona', 'Savona', 8.47, 44.32, 9, 1],
          ['Sanremo', 'San Remo', 7.78, 43.83, 7, 1],
          ['Albenga', 'Albenga', 8.2, 44.06, 3, 1],
          ['Porto Maurizio', 'Imperia', 8.02, 43.9, 5, 1]
        ]],
        ['Genoa and the Levant', [9.3, 44.46], [
          ['Genoa', 'Genova', 8.93, 44.42, 80, 1],
          ['La Spezia', 'La Spezia', 9.83, 44.13, 4, 1],
          ['Chiavari', 'Chiavari', 9.33, 44.33, 6, 1],
          ['Sarzana', 'Sarzana', 9.97, 44.11, 4]
        ]]
      ]
    },
    {
      id: 'venice', name: 'Republic of Venice', short: 'Venice', adjective: 'Venetian', colour: '#2fa39a',
      ruler: 'Doge Ludovico Manin', note: 'The Serene Republic, a thousand years old and nearly spent.',
      capital: 'Venice', at: [12.63, 46.1],
      provinces: [
        ['Dogado and Veneto', [11.8, 45.56], [
          ['Venice', 'Venezia', 12.28, 45.49, 138, 1],
          ['Padua', 'Padova', 11.89, 45.41, 32],
          ['Vicenza', 'Vicenza', 11.55, 45.55, 29],
          ['Treviso', 'Treviso', 12.24, 45.67, 12],
          ['Chioggia', 'Chioggia', 12.3, 45.19, 20, 1],
          ['Belluno', 'Belluno', 12.21, 46.15, 6],
          ['Rovigo', 'Rovigo', 11.79, 45.07, 6]
        ]],
        ['Venetian Lombardy', [10.09, 45.8], [
          ['Verona', 'Verona', 10.98, 45.43, 52],
          ['Brescia', 'Brescia', 10.21, 45.54, 38],
          ['Bergamo', 'Bergamo', 9.67, 45.7, 31],
          ['Crema', 'Crema', 9.68, 45.46, 8],
          ['Rivoli', 'Rivoli Veronese', 10.81, 45.57, 1]
        ]],
        ['Friuli', [12.97, 46.21], [
          ['Udine', 'Udine', 13.24, 46.06, 14],
          ['Pordenone', 'Pordenone', 12.66, 45.96, 4],
          ['Cividale', 'Cividale del Friuli', 13.43, 46.09, 4]
        ]],
        ['Istria and Dalmatia', [15.87, 44.12], [
          ['Zara', 'Zadar', 15.25, 44.13, 6, 1],
          ['Spalato', 'Split', 16.49, 43.53, 7, 1],
          ['Sebenico', 'Šibenik', 15.91, 43.73, 4, 1],
          ['Pola', 'Pula', 13.85, 44.87, 1, 1],
          ['Cattaro', 'Kotor', 18.76, 42.42, 2, 1],
          ['Rovigno', 'Rovinj', 13.65, 45.07, 9, 1]
        ]],
        ['Ionian Islands', [20.67, 38.18], [
          ['Corfu', 'Kérkyra', 19.89, 39.61, 15, 1],
          ['Zante', 'Zákynthos', 20.89, 37.77, 8, 1],
          ['Argostoli', 'Argostólion', 20.51, 38.16, 4, 1],
          ['Santa Maura', 'Lefkada', 20.68, 38.82, 3, 1]
        ]]
      ]
    },
    {
      id: 'ragusa', name: 'Republic of Ragusa', short: 'Ragusa', adjective: 'Ragusan', colour: '#e3c25a',
      ruler: 'The Rector', note: 'One small city and a great merchant fleet, paying the Sultan to be left alone.',
      capital: 'Ragusa', at: [17.61, 43.05],
      provinces: [
        ['Ragusa', [17.61, 43.05], [
          ['Ragusa', 'Dubrovnik', 18.1, 42.67, 6, 1],
          ['Stagno', 'Ston', 17.7, 42.83, 1, 1],
          ['Cavtat', 'Cavtat', 18.25, 42.59, 1, 1]
        ]]
      ]
    },
    {
      id: 'duchies', name: 'Parma, Modena and Lucca', short: 'Modena', adjective: 'Emilian', colour: '#b98a4a',
      ruler: 'Dukes Ferdinand and Ercole III', note: 'Two duchies and a republic, drawn here as one.',
      capital: 'Parma', at: [10.25, 44.52],
      provinces: [
        ['Parma', [9.74, 44.77], [
          ['Parma', 'Parma', 10.33, 44.8, 34],
          ['Piacenza', 'Piacenza', 9.7, 45.04, 28],
          ['Borgo San Donnino', 'Fidenza', 10.07, 44.86, 4]
        ]],
        ['Modena', [10.73, 44.62], [
          ['Modena', 'Modena', 10.93, 44.65, 24],
          ['Reggio Emilia', 'Reggio nell\'Emilia', 10.63, 44.7, 16],
          ['Massa', 'Massa', 10.12, 44.03, 6],
          ['Carrara', 'Carrara', 10.06, 44.06, 5],
          ['Mirandola', 'Mirandola', 11.07, 44.89, 3]
        ]],
        ['Lucca', [10.44, 44.01], [
          ['Lucca', 'Lucca', 10.47, 43.85, 20],
          ['Viareggio', 'Viareggio', 10.26, 43.87, 2, 1]
        ]]
      ]
    },
    {
      id: 'tuscany', name: 'Grand Duchy of Tuscany', short: 'Tuscany', adjective: 'Tuscan', colour: '#c4b43e',
      ruler: 'Leopold', note: 'The Emperor\'s brother, who has abolished the death penalty.',
      capital: 'Florence', at: [11.27, 43.37],
      provinces: [
        ['Florence', [11.4, 43.85], [
          ['Florence', 'Firenze', 11.25, 43.77, 78],
          ['Arezzo', 'Arezzo', 11.87, 43.45, 9],
          ['Prato', 'Prato', 11.08, 43.87, 10],
          ['Pistoia', 'Pistoia', 10.92, 43.93, 10],
          ['Cortona', 'Cortona', 11.99, 43.27, 4]
        ]],
        ['Pisa', [10.62, 43.53], [
          ['Pisa', 'Pisa', 10.4, 43.71, 17],
          ['Leghorn', 'Livorno', 10.33, 43.55, 45, 1],
          ['Volterra', 'Volterra', 10.86, 43.4, 4],
          ['Piombino', 'Piombino', 10.52, 42.95, 1, 1],
          ['Portoferraio', 'Portoferraio', 10.3, 42.81, 3, 1]
        ]],
        ['Siena', [11.35, 42.98], [
          ['Siena', 'Siena', 11.33, 43.32, 16],
          ['Grosseto', 'Grosseto', 11.11, 42.77, 2],
          ['Montepulciano', 'Montepulciano', 11.79, 43.1, 3],
          ['Orbetello', 'Orbetello', 11.22, 42.44, 3, 1]
        ]]
      ]
    },
    {
      id: 'papal', name: 'Papal States', short: 'Papal States', adjective: 'Papal', colour: '#f0d060',
      ruler: 'Pope Pius VI', note: 'Priests govern, and half of Europe comes to see the ruins.',
      capital: 'Rome', at: [12.85, 43.15],
      provinces: [
        ['Latium', [12.62, 42], [
          ['Rome', 'Roma', 12.48, 41.89, 160],
          ['Viterbo', 'Viterbo', 12.11, 42.42, 11],
          ['Civitavecchia', 'Civitavecchia', 11.8, 42.1, 7, 1],
          ['Frosinone', 'Frosinone', 13.34, 41.64, 5],
          ['Velletri', 'Velletri', 12.78, 41.67, 9],
          ['Rieti', 'Rieti', 12.91, 42.42, 7]
        ]],
        ['Umbria', [12.46, 42.98], [
          ['Perugia', 'Perugia', 12.39, 43.11, 16],
          ['Spoleto', 'Spoleto', 12.72, 42.76, 7],
          ['Foligno', 'Foligno', 12.71, 42.95, 8],
          ['Terni', 'Terni', 12.64, 42.56, 7],
          ['Orvieto', 'Orvieto', 12.11, 42.72, 6]
        ]],
        ['Marches', [13.29, 43.24], [
          ['Ancona', 'Ancona', 13.5, 43.59, 20, 1],
          ['Macerata', 'Macerata', 13.45, 43.3, 9],
          ['Urbino', 'Urbino', 12.64, 43.73, 6],
          ['Pesaro', 'Pesaro', 12.89, 43.9, 9, 1],
          ['Ascoli', 'Ascoli Piceno', 13.61, 42.85, 9],
          ['Loreto', 'Loreto', 13.61, 43.44, 5]
        ]],
        ['Romagna', [11.85, 44.54], [
          ['Bologna', 'Bologna', 11.34, 44.49, 71],
          ['Ferrara', 'Ferrara', 11.61, 44.84, 30],
          ['Ravenna', 'Ravenna', 12.2, 44.41, 14],
          ['Forlì', 'Forlì', 12.05, 44.22, 12],
          ['Rimini', 'Rimini', 12.56, 44.06, 9, 1],
          ['Faenza', 'Faenza', 11.88, 44.29, 14]
        ]]
      ]
    },
    {
      id: 'naples', name: 'Naples and Sicily', short: 'Naples', adjective: 'Neapolitan', colour: '#cf8f3a',
      ruler: 'Ferdinand IV', note: 'Italy\'s largest city, and some of its poorest fields.',
      capital: 'Naples', at: [15.61, 40.82],
      provinces: [
        ['Terra di Lavoro', [14.84, 41.05], [
          ['Naples', 'Napoli', 14.25, 40.86, 430, 1],
          ['Salerno', 'Salerno', 14.8, 40.68, 9, 1],
          ['Caserta', 'Caserta', 14.34, 41.08, 5],
          ['Capua', 'Capua', 14.21, 41.11, 7],
          ['Benevento', 'Benevento', 14.78, 41.13, 13],
          ['Avellino', 'Avellino', 14.8, 40.92, 9]
        ]],
        ['Abruzzo and Molise', [13.77, 42.26], [
          ['L\'Aquila', 'L\'Aquila', 13.4, 42.35, 14],
          ['Chieti', 'Chieti', 14.14, 42.38, 12],
          ['Teramo', 'Teramo', 13.7, 42.66, 6],
          ['Pescara', 'Pescara', 14.2, 42.46, 3, 1],
          ['Campobasso', 'Campobasso', 14.67, 41.56, 6]
        ]],
        ['Apulia and Basilicata', [16.23, 40.7], [
          ['Bari', 'Bari', 16.86, 41.11, 18, 1],
          ['Foggia', 'Foggia', 15.55, 41.46, 17],
          ['Lecce', 'Lecce', 18.17, 40.35, 14],
          ['Taranto', 'Taranto', 17.26, 40.42, 18, 1],
          ['Brindisi', 'Brindisi', 17.94, 40.63, 6, 1],
          ['Potenza', 'Potenza', 15.81, 40.64, 9],
          ['Matera', 'Matera', 16.6, 40.67, 12]
        ]],
        ['Calabria', [16.48, 39.23], [
          ['Catanzaro', 'Catanzaro', 16.6, 38.88, 11],
          ['Reggio', 'Reggio di Calabria', 15.65, 38.11, 16, 1],
          ['Cosenza', 'Cosenza', 16.25, 39.3, 8],
          ['Crotone', 'Crotone', 17.1, 39.08, 5, 1]
        ]],
        ['Sicily', [14.57, 37.5], [
          ['Palermo', 'Palermo', 13.34, 38.13, 135, 1],
          ['Messina', 'Messina', 15.55, 38.19, 36, 1],
          ['Catania', 'Catania', 15.07, 37.49, 45, 1],
          ['Syracuse', 'Siracusa', 15.28, 37.08, 17, 1],
          ['Trapani', 'Trapani', 12.54, 38.01, 25, 1],
          ['Girgenti', 'Agrigento', 13.59, 37.33, 15],
          ['Caltanissetta', 'Caltanissetta', 14.05, 37.49, 16]
        ]]
      ]
    },
    {
      id: 'malta', name: 'Knights of Malta', short: 'Malta', adjective: 'Maltese', colour: '#e05a5a',
      ruler: 'Grand Master de Rohan', note: 'The last crusading order, still hunting corsairs.',
      capital: 'Valletta', at: [14.46, 35.88],
      provinces: [
        ['Malta', [14.46, 35.88], [
          ['Valletta', 'Valletta', 14.51, 35.89, 24, 1],
          ['Mdina', 'Mdina', 14.4, 35.89, 2],
          ['Victoria', 'Victoria', 14.24, 36.04, 3]
        ]]
      ]
    },
    {
      id: 'ottoman', name: 'Ottoman Empire', short: 'Ottoman Empire', adjective: 'Ottoman', colour: '#8f9a3c', great: true,
      ruler: 'Selim III', note: 'Newly girded, at war with Austria and Russia at once.',
      capital: 'Constantinople', at: [39.83, 35.79],
      provinces: [
        ['Thrace', [26.97, 41.36], [
          ['Constantinople', 'Istanbul', 28.95, 41.03, 600, 1],
          ['Adrianople', 'Edirne', 26.56, 41.68, 80],
          ['Rodosto', 'Tekirdağ', 27.5, 41, 15, 1],
          ['Kirk Kilise', 'Kırklareli', 27.23, 41.74, 12],
          ['Kavala', 'Kavala', 24.4, 40.96, 3, 1]
        ]],
        ['Rumelia', [25.24, 42.51], [
          ['Sofia', 'Sofia', 23.32, 42.7, 46],
          ['Philippopolis', 'Plovdiv', 24.75, 42.15, 30],
          ['Rustchuk', 'Ruse', 25.97, 43.86, 30],
          ['Varna', 'Varna', 27.92, 43.22, 16, 1],
          ['Vidin', 'Vidin', 22.87, 43.99, 20],
          ['Shumla', 'Shumen', 26.92, 43.27, 25],
          ['Silistria', 'Silistra', 27.27, 44.12, 20],
          ['Tarnovo', 'Veliko Tarnovo', 25.63, 43.08, 10],
          ['Ismail', 'Izmail', 28.6, 45.2, 15]
        ]],
        ['Macedonia', [21.91, 41.24], [
          ['Salonica', 'Thessaloníki', 22.93, 40.64, 60, 1],
          ['Üsküb', 'Skopje', 21.43, 42, 15],
          ['Bitolia', 'Bitola', 21.33, 41.03, 15],
          ['Serres', 'Sérrai', 23.55, 41.09, 20],
          ['Kastoria', 'Kastoria', 21.26, 40.52, 6],
          ['Ohrid', 'Ohrid', 20.8, 41.12, 5]
        ]],
        ['Albania', [20.14, 40.63], [
          ['Scutari', 'Shkodër', 19.51, 42.07, 20],
          ['Janina', 'Ioánnina', 20.85, 39.66, 30],
          ['Durazzo', 'Durrës', 19.44, 41.34, 3, 1],
          ['Berat', 'Berat', 19.95, 40.71, 8],
          ['Avlona', 'Vlorë', 19.49, 40.47, 4, 1],
          ['Cetinje', 'Cetinje', 18.91, 42.39, 1]
        ]],
        ['Greece and the Morea', [21.98, 39.18], [
          ['Tripolitsa', 'Tripoli', 22.38, 37.51, 12],
          ['Athens', 'Athína', 23.72, 37.98, 10],
          ['Larissa', 'Lárisa', 22.42, 39.64, 20],
          ['Patras', 'Pátra', 21.75, 38.24, 8, 1],
          ['Nauplia', 'Nafplio', 22.82, 37.59, 7, 1],
          ['Missolonghi', 'Mesolongi', 21.45, 38.39, 4, 1],
          ['Negroponte', 'Chalkida', 23.63, 38.46, 8, 1],
          ['Navarino', 'Pylos', 21.72, 36.9, 2, 1],
          ['Volos', 'Vólos', 22.94, 39.38, 2, 1]
        ]],
        ['Archipelago', [24.94, 35.16], [
          ['Candia', 'Heraklion', 25.14, 35.32, 15, 1],
          ['Canea', 'Chania', 24.03, 35.5, 8, 1],
          ['Rhodes', 'Ródos', 28.21, 36.42, 10, 1],
          ['Mytilene', 'Mytilini', 26.54, 39.1, 10, 1],
          ['Chios', 'Chios', 26.13, 38.37, 25, 1],
          ['Syra', 'Ermoupolis', 24.93, 37.46, 4, 1]
        ]],
        ['Serbia', [21.24, 43.57], [
          ['Belgrade', 'Beograd', 20.47, 44.8, 25],
          ['Nish', 'Niš', 21.9, 43.32, 10],
          ['Passarowitz', 'Požarevac', 21.19, 44.62, 3],
          ['Pristina', 'Prishtina', 21.17, 42.67, 8],
          ['Prizren', 'Prizren', 20.74, 42.21, 15],
          ['Novi Pazar', 'Novi Pazar', 20.51, 43.14, 8],
          ['Kragujevac', 'Kragujevac', 20.92, 44.02, 2]
        ]],
        ['Bosnia', [18.08, 44.08], [
          ['Travnik', 'Travnik', 17.67, 44.23, 7],
          ['Sarajevo', 'Sarajevo', 18.36, 43.85, 40],
          ['Banja Luka', 'Banja Luka', 17.19, 44.78, 12],
          ['Mostar', 'Mostar', 17.81, 43.34, 9],
          ['Zvornik', 'Zvornik', 19.09, 44.39, 4],
          ['Bihać', 'Bihać', 15.87, 44.82, 3]
        ]],
        ['Wallachia', [24.76, 44.67], [
          ['Bucharest', 'București', 26.11, 44.43, 55],
          ['Craiova', 'Craiova', 23.8, 44.32, 10],
          ['Ploiești', 'Ploiești', 26.02, 44.95, 5],
          ['Giurgevo', 'Giurgiu', 25.96, 43.9, 8],
          ['Brăila', 'Brăila', 27.98, 45.27, 9, 1],
          ['Târgoviște', 'Târgoviște', 25.46, 44.93, 4],
          ['Pitești', 'Pitești', 24.87, 44.85, 4]
        ]],
        ['Moldavia', [27.73, 46.74], [
          ['Jassy', 'Iași', 27.6, 47.17, 30],
          ['Galatz', 'Galați', 28.05, 45.45, 7, 1],
          ['Kishinev', 'Chișinău', 28.86, 47.01, 7],
          ['Bender', 'Tighina', 29.48, 46.83, 10],
          ['Focșani', 'Focșani', 27.18, 45.7, 6],
          ['Khotin', 'Khotyn', 26.48, 48.5, 8],
          ['Roman', 'Roman', 26.92, 46.92, 4]
        ]],
        ['Yedisan', [30.5, 47.35], [
          ['Ochakov', 'Ochakiv', 31.55, 46.64, 5, 1],
          ['Hacıbey', 'Odesa', 30.73, 46.48, 2, 1],
          ['Akkerman', 'Bilhorod-Dnistrovskyi', 30.35, 46.19, 8, 1],
          ['Kilia', 'Kiliya', 29.26, 45.46, 5, 1]
        ]],
        ['Anatolia', [32.66, 40.43], [
          ['Kütahya', 'Kütahya', 29.98, 39.42, 20],
          ['Brusa', 'Bursa', 29.08, 40.19, 60],
          ['Angora', 'Ankara', 32.85, 39.92, 30],
          ['Nicomedia', 'İzmit', 29.92, 40.78, 10, 1],
          ['Kastamonu', 'Kastamonu', 33.78, 41.38, 15],
          ['Dardanelles', 'Çanakkale', 26.42, 40.14, 8, 1],
          ['Eskişehir', 'Eskişehir', 30.52, 39.78, 8],
          ['Bolu', 'Bolu', 31.61, 40.74, 6]
        ]],
        ['Aidin', [29.76, 37.58], [
          ['Smyrna', 'İzmir', 27.14, 38.41, 100, 1],
          ['Magnesia', 'Manisa', 27.43, 38.61, 30],
          ['Aidin', 'Aydın', 27.84, 37.85, 15],
          ['Adalia', 'Antalya', 30.7, 36.91, 15, 1],
          ['Afyonkarahisar', 'Afyonkarahisar', 30.54, 38.76, 15],
          ['Denizli', 'Denizli', 29.09, 37.77, 8],
          ['Isparta', 'Isparta', 30.55, 37.76, 12]
        ]],
        ['Karaman and Cilicia', [33.44, 37.39], [
          ['Konya', 'Konya', 32.48, 37.87, 25],
          ['Kayseri', 'Kayseri', 35.49, 38.73, 25],
          ['Adana', 'Adana', 35.33, 37, 20],
          ['Tarsus', 'Tarsus', 34.88, 36.92, 8, 1],
          ['Niğde', 'Niğde', 34.68, 37.97, 6],
          ['Karaman', 'Karaman', 33.22, 37.18, 5]
        ]],
        ['Sivas and Trebizond', [35.4, 40.45], [
          ['Sivas', 'Sivas', 37.02, 39.75, 20],
          ['Trebizond', 'Trabzon', 39.73, 41, 25, 1],
          ['Tokat', 'Tokat', 36.55, 40.31, 40],
          ['Amasya', 'Amasya', 35.83, 40.65, 20],
          ['Sinope', 'Sinop', 35.1, 42.01, 7, 1],
          ['Samsun', 'Samsun', 36.32, 41.28, 4, 1],
          ['Çorum', 'Çorum', 34.95, 40.55, 8]
        ]],
        ['Erzurum and Van', [42.61, 39.87], [
          ['Erzurum', 'Erzurum', 41.28, 39.91, 50],
          ['Van', 'Van', 43.38, 38.49, 15],
          ['Kars', 'Kars', 43.09, 40.6, 10],
          ['Bitlis', 'Bitlis', 42.11, 38.4, 12],
          ['Erzincan', 'Erzincan', 39.49, 39.74, 8],
          ['Bayazid', 'Doğubayazıt', 44.08, 39.55, 5]
        ]],
        ['Diyarbekir', [40.58, 37.33], [
          ['Diyarbekir', 'Diyarbakır', 40.22, 37.91, 50],
          ['Mardin', 'Mardin', 40.74, 37.31, 15],
          ['Urfa', 'Şanlıurfa', 38.79, 37.17, 25],
          ['Malatya', 'Malatya', 38.32, 38.35, 12],
          ['Siirt', 'Siirt', 41.94, 37.93, 5],
          ['Harput', 'Elazığ', 39.22, 38.67, 8]
        ]],
        ['Aleppo', [37.19, 36.11], [
          ['Aleppo', 'Halab', 37.16, 36.2, 120],
          ['Antioch', 'Antakya', 36.16, 36.21, 15],
          ['Aintab', 'Gaziantep', 37.38, 37.06, 20],
          ['Latakia', 'Al-Ladhiqiyah', 35.8, 35.53, 6, 1],
          ['Alexandretta', 'İskenderun', 36.18, 36.57, 2, 1],
          ['Marash', 'Kahramanmaraş', 36.93, 37.58, 10],
          ['Hama', 'Hamah', 36.76, 35.13, 20]
        ]],
        ['Damascus', [37.44, 33.02], [
          ['Damascus', 'Dimashq', 36.29, 33.51, 90],
          ['Jerusalem', 'Jerusalem', 35.22, 31.77, 9],
          ['Homs', 'Homs', 36.72, 34.73, 15],
          ['Nablus', 'Nablus', 35.25, 32.22, 8],
          ['Hebron', 'Hebron', 35.09, 31.53, 5],
          ['Palmyra', 'Tadmur', 38.28, 34.56, 1],
          ['Ma\'an', 'Ma\'an', 35.73, 30.2, 1],
          ['Deir ez-Zor', 'Dayr az Zawr', 40.14, 35.34, 2]
        ]],
        ['Sidon', [34.86, 30.89], [
          ['Acre', 'Akko', 35.09, 32.93, 25, 1],
          ['Sidon', 'Saida', 35.38, 33.56, 7, 1],
          ['Beirut', 'Beirut', 35.5, 33.88, 6, 1],
          ['Tripoli in Syria', 'Tarabulus', 35.84, 34.44, 15, 1],
          ['Jaffa', 'Yafo', 34.77, 32.05, 4, 1],
          ['Gaza', 'Gaza', 34.47, 31.5, 8, 1]
        ]],
        ['Mosul', [44.21, 36.02], [
          ['Mosul', 'Al Mawsil', 43.13, 36.34, 50],
          ['Kirkuk', 'Kirkuk', 44.39, 35.47, 12],
          ['Erbil', 'Arbil', 44.01, 36.19, 6],
          ['Sulaymaniyah', 'As Sulaymaniyah', 45.43, 35.56, 6]
        ]],
        ['Baghdad', [43.65, 32.62], [
          ['Baghdad', 'Baghdad', 44.4, 33.34, 80],
          ['Basra', 'Al Basrah', 47.78, 30.51, 30, 1],
          ['Hilla', 'Al Hillah', 44.42, 32.46, 12],
          ['Najaf', 'An Najaf', 44.35, 32.03, 10],
          ['Kerbela', 'Karbala\'', 44.02, 32.62, 10],
          ['Samarra', 'Samarra\'', 43.89, 34.2, 3],
          ['Anah', '\'Anah', 41.94, 34.37, 2]
        ]],
        ['Cyprus', [33.18, 35.02], [
          ['Nicosia', 'Nicosia', 33.36, 35.18, 12],
          ['Larnaca', 'Larnaca', 33.62, 34.92, 5, 1],
          ['Famagusta', 'Famagusta', 33.93, 35.11, 2, 1],
          ['Limassol', 'Limassol', 33.04, 34.68, 3, 1]
        ]]
      ]
    },
    {
      id: 'egypt', name: 'Mamluk Egypt', short: 'Egypt', adjective: 'Mamluk', colour: '#c9b27a',
      ruler: 'Ismail Bey', note: 'Ottoman in name. In truth the Mamluk beys rule, and quarrel.',
      capital: 'Cairo', at: [29.25, 26.29],
      provinces: [
        ['Lower Egypt', [31.21, 30.59], [
          ['Cairo', 'Cairo', 31.25, 30.06, 260],
          ['Alexandria', 'Alexandria', 29.96, 31.22, 10, 1],
          ['Rosetta', 'Rashid', 30.42, 31.4, 13, 1],
          ['Damietta', 'Dumyat', 31.81, 31.42, 20, 1],
          ['Mansura', 'Al Mansurah', 31.38, 31.04, 8],
          ['Tanta', 'Tanta', 31, 30.79, 7],
          ['Suez', 'As Suways', 32.54, 29.98, 2, 1]
        ]],
        ['Middle Egypt', [29.96, 28.6], [
          ['Asyut', 'Asyut', 31.18, 27.18, 12],
          ['Minya', 'Al Minya', 30.75, 28.11, 5],
          ['Beni Suef', 'Bani Suwayf', 31.1, 29.07, 5],
          ['Medinet el-Fayyum', 'Al Fayyum', 30.84, 29.31, 6]
        ]],
        ['Upper Egypt', [34.13, 23.55], [
          ['Girga', 'Jirja', 31.89, 26.34, 7],
          ['Qena', 'Qina', 32.73, 26.16, 5],
          ['Aswan', 'Aswan', 32.9, 24.09, 3],
          ['Kosseir', 'Al Qusayr', 34.27, 26.09, 1, 1],
          ['Esna', 'Isna', 32.55, 25.29, 4]
        ]],
        ['Sinai', [33.79, 29.73], [
          ['El Arish', 'Al \'Arish', 33.8, 31.13, 2, 1],
          ['El Tor', 'At Tur', 33.63, 28.25, 1, 1]
        ]],
        ['Libyan Desert', [28.65, 24.83], [
          ['Siwa', 'Siwah', 25.52, 29.2, 3],
          ['El Kharga', 'Al Kharijah', 30.55, 25.44, 3],
          ['Baratoun', 'Marsa Matruh', 27.24, 31.35, 1, 1]
        ]]
      ]
    },
    {
      id: 'tripoli', name: 'Regency of Tripoli', short: 'Tripoli', adjective: 'Tripolitan', colour: '#5d9c8a',
      ruler: 'Ali Karamanli', note: 'The Karamanli pashas, lords of the desert road.',
      capital: 'Tripoli', at: [20.58, 26.09],
      provinces: [
        ['Tripolitania', [12.15, 30.62], [
          ['Tripoli', 'Tripoli', 13.19, 32.88, 14, 1],
          ['Misrata', 'Misratah', 15.09, 32.38, 4, 1],
          ['Khoms', 'Al Khums', 14.26, 32.65, 1, 1],
          ['Ghadames', 'Ghadamis', 9.5, 30.13, 3],
          ['Sirte', 'Surt', 16.59, 31.2, 1, 1]
        ]],
        ['Cyrenaica', [22.06, 28.67], [
          ['Benghazi', 'Benghazi', 20.07, 32.11, 5, 1],
          ['Derna', 'Darnah', 22.63, 32.74, 4, 1],
          ['Tobruk', 'Tubruq', 23.96, 32.08, 1, 1],
          ['Awjila', 'Awjilah', 21.29, 29.11, 2]
        ]],
        ['Fezzan', [14.73, 26.19], [
          ['Murzuk', 'Murzuq', 13.92, 25.92, 3],
          ['Sabha', 'Sabha', 14.43, 27.04, 2],
          ['Sokna', 'Sawknah', 15.78, 29.07, 2]
        ]]
      ]
    },
    {
      id: 'tunis', name: 'Regency of Tunis', short: 'Tunis', adjective: 'Tunisian', colour: '#b06a8a',
      ruler: 'Hammuda Pasha', note: 'The ablest of the Barbary rulers, at war with Venice.',
      capital: 'Tunis', at: [9.57, 35.34],
      provinces: [
        ['Tunis and the Tell', [9.03, 36.35], [
          ['Tunis', 'Tunis', 10.17, 36.82, 110, 1],
          ['Bizerta', 'Banzart', 9.84, 37.28, 8, 1],
          ['Le Kef', 'El Kef', 8.71, 36.18, 5],
          ['Béja', 'Beja', 9.18, 36.73, 5],
          ['Nabeul', 'Nabeul', 10.74, 36.46, 4, 1]
        ]],
        ['Sahel and Kairouan', [10.17, 35.23], [
          ['Kairouan', 'Kairouan', 10.1, 35.68, 15],
          ['Susa', 'Sousse', 10.63, 35.82, 8, 1],
          ['Sfax', 'Sfax', 10.76, 34.74, 10, 1],
          ['Monastir', 'Monastir', 10.81, 35.76, 6, 1]
        ]],
        ['Djerid', [9.3, 33.19], [
          ['Gabès', 'Gabes', 10.1, 33.88, 6, 1],
          ['Tozeur', 'Tozeur', 8.13, 33.92, 8],
          ['Gafsa', 'Gafsa', 8.78, 34.42, 4],
          ['Djerba', 'Houmt Souk', 10.85, 33.87, 10, 1]
        ]]
      ]
    },
    {
      id: 'algiers', name: 'Regency of Algiers', short: 'Algiers', adjective: 'Algerine', colour: '#5b7fa6',
      ruler: 'Dey Muhammad ben Othman', note: 'Corsairs by trade. Most of Europe pays them to stay home.',
      capital: 'Algiers', at: [4.56, 35.08],
      provinces: [
        ['Algiers and Titteri', [3.57, 35.54], [
          ['Algiers', 'Algiers', 3.04, 36.75, 50, 1],
          ['Blida', 'Blida', 2.83, 36.47, 10],
          ['Médéa', 'Medea', 2.75, 36.26, 8],
          ['Miliana', 'Miliana', 2.23, 36.3, 5],
          ['Dellys', 'Dellys', 3.9, 36.89, 2, 1]
        ]],
        ['Oran and the West', [-0.16, 34.26], [
          ['Mascara', 'Mascara', 0.14, 35.4, 10],
          ['Oran', 'Oran', -0.64, 35.69, 9, 1],
          ['Tlemcen', 'Tlemcen', -1.31, 34.88, 15],
          ['Mostaganem', 'Mostaganem', 0.09, 35.93, 8, 1],
          ['Ténès', 'Tenes', 1.3, 36.51, 2, 1]
        ]],
        ['Constantine', [6.81, 35.43], [
          ['Constantine', 'Constantine', 6.61, 36.37, 25],
          ['Bona', 'Annaba', 7.75, 36.9, 5, 1],
          ['Bougie', 'Bejaia', 5.08, 36.76, 3, 1],
          ['Biskra', 'Biskra', 5.73, 34.85, 4],
          ['Sétif', 'Setif', 5.41, 36.19, 3],
          ['Djidjelli', 'Jijel', 5.77, 36.81, 2, 1]
        ]]
      ]
    },
    {
      id: 'morocco', name: 'Sultanate of Morocco', short: 'Morocco', adjective: 'Moroccan', colour: '#a63d4f',
      ruler: 'Mohammed III', note: 'First to welcome American ships, and builder of Mogador.',
      capital: 'Marrakesh', at: [-6.43, 31.74],
      provinces: [
        ['Fez', [-3.14, 33.74], [
          ['Fez', 'Fès', -5, 34.04, 85],
          ['Tangier', 'Tanger', -5.8, 35.77, 5, 1],
          ['Tetuan', 'Tétouan', -5.37, 35.58, 16],
          ['Rabat', 'Rabat', -6.83, 34.01, 15, 1],
          ['Salé', 'Sale', -6.79, 34.04, 14, 1],
          ['Oujda', 'Oujda', -1.91, 34.68, 6],
          ['Taza', 'Taza', -4.01, 34.21, 4]
        ]],
        ['Meknes and Tafilalt', [-4.49, 31.84], [
          ['Meknes', 'Meknès', -5.55, 33.89, 50],
          ['Sijilmasa', 'Rissani', -4.26, 31.28, 6],
          ['Midelt', 'Midelt', -4.75, 32.69, 1]
        ]],
        ['Marrakesh', [-7.84, 32.34], [
          ['Marrakesh', 'Marrakech', -8.01, 31.63, 30],
          ['Mogador', 'Essaouira', -9.75, 31.5, 8, 1],
          ['Safi', 'Safi', -9.24, 32.3, 8, 1],
          ['Mazagan', 'El Jadida', -8.51, 33.25, 3, 1],
          ['Anfa', 'Casablanca', -7.61, 33.59, 1, 1]
        ]],
        ['Sous and Draa', [-9.87, 28.12], [
          ['Taroudant', 'Taroudant', -8.88, 30.47, 8],
          ['Agadir', 'Agadir', -9.6, 30.42, 1, 1],
          ['Tiznit', 'Tiznit', -9.73, 29.7, 2],
          ['Zagora', 'Zagora', -5.84, 30.33, 1],
          ['Guelmim', 'Guelmim', -10.06, 28.99, 2]
        ]]
      ]
    },
    {
      id: 'persia', name: 'Persia', short: 'Persia', adjective: 'Persian', colour: '#7a6fb5',
      ruler: 'Agha Mohammad Khan and Lotf Ali Khan', note: 'Qajar and Zand fight over the throne.',
      capital: 'Tehran', at: [55.66, 32.13],
      provinces: [
        ['Erivan and Karabagh', [46.62, 40.12], [
          ['Erivan', 'Yerevan', 44.51, 40.18, 12],
          ['Shusha', 'Şuşa', 46.75, 39.76, 8],
          ['Ganja', 'Gəncə', 46.36, 40.68, 10],
          ['Baku', 'Bakı', 49.89, 40.39, 5, 1],
          ['Nakhichevan', 'Naxçıvan', 45.41, 39.21, 6],
          ['Shamakhi', 'Şamaxı', 48.64, 40.63, 5]
        ]],
        ['Azerbaijan', [46.81, 37.89], [
          ['Tabriz', 'Tabriz', 46.29, 38.08, 30],
          ['Urmia', 'Orumiyeh', 45.07, 37.55, 12],
          ['Ardabil', 'Ardabil', 48.29, 38.25, 8],
          ['Khoy', 'Khoy', 44.95, 38.55, 15]
        ]],
        ['Gilan and Mazandaran', [55.27, 37.44], [
          ['Resht', 'Rasht', 49.58, 37.28, 15],
          ['Sari', 'Sari', 53.06, 36.56, 15],
          ['Barfurush', 'Babol', 52.68, 36.55, 12],
          ['Astarabad', 'Gorgan', 54.44, 36.84, 10]
        ]],
        ['Persian Iraq', [51.38, 33.85], [
          ['Tehran', 'Tehran', 51.42, 35.69, 15],
          ['Isfahan', 'Esfahan', 51.68, 32.65, 50],
          ['Kazvin', 'Qazvin', 50, 36.27, 25],
          ['Hamadan', 'Hamadan', 48.51, 34.8, 20],
          ['Kermanshah', 'Kermanshah', 47.06, 34.31, 12],
          ['Kashan', 'Kashan', 51.44, 33.98, 20],
          ['Sanandaj', 'Sanandaj', 47, 35.31, 10]
        ]],
        ['Khuzistan', [48.92, 31.67], [
          ['Shushtar', 'Shushtar', 48.86, 32.05, 15],
          ['Dizful', 'Dezful', 48.41, 32.38, 10],
          ['Ahvaz', 'Ahvaz', 48.68, 31.32, 1]
        ]],
        ['Fars', [52.75, 29.39], [
          ['Shiraz', 'Shiraz', 52.53, 29.61, 45],
          ['Bushire', 'Bushehr', 50.84, 28.97, 6, 1],
          ['Yazd', 'Yazd', 54.37, 31.9, 24],
          ['Kazerun', 'Kazerun', 51.65, 29.62, 4],
          ['Bandar Abbas', 'Bandar Abbas', 56.27, 27.21, 3, 1]
        ]],
        ['Khorasan and Kerman', [58.69, 29.61], [
          ['Meshed', 'Mashhad', 59.57, 36.32, 20],
          ['Kerman', 'Kerman', 57.08, 30.28, 25],
          ['Nishapur', 'Neyshabur', 58.8, 36.21, 8]
        ]]
      ]
    },
    {
      id: 'georgia', name: 'Georgia', short: 'Georgia', adjective: 'Georgian', colour: '#b4574f',
      ruler: 'Erekle II', note: 'Christian kings between three empires, sworn to Russia for safety.',
      capital: 'Tiflis', at: [42.47, 42.35],
      provinces: [
        ['Kartli-Kakheti', [44.46, 41.95], [
          ['Tiflis', 'Tbilisi', 44.83, 41.69, 20],
          ['Gori', 'Gori', 44.12, 41.98, 3],
          ['Telavi', 'Telavi', 45.47, 41.92, 4],
          ['Mtskheta', 'Mts\'khet\'a', 44.72, 41.85, 1]
        ]],
        ['Imereti and Mingrelia', [42.31, 42.49], [
          ['Kutaisi', 'Kutaisi', 42.69, 42.27, 3],
          ['Poti', 'P\'ot\'i', 41.68, 42.15, 1, 1],
          ['Batum', 'Batumi', 41.65, 41.63, 2, 1],
          ['Sukhum', 'Sokhumi', 41.02, 43.01, 2, 1]
        ]]
      ]
    }
  ];

  const { shapes } = window.EMPIRE_CONTENT['age-of-revolution'];

  // Cities worth a name on the whole map, and those worth one a little closer
  const GREAT_CITY = 150;
  const LARGE_CITY = 40;
  const provinces = nations.flatMap((n) => n.provinces);
  const provincialCapitals = Object.fromEntries(provinces.map(([name, , [[city]]]) => [name, city]));

  const cities = nations.flatMap((n) => n.provinces.flatMap(([province, , list]) =>
    list.map(([name, modern, lon, lat, thousands, port = 0]) => ({
      name, modern, lon, lat, port: Boolean(port), population: thousands * 1000,
      tier: thousands >= GREAT_CITY || (n.great && name === n.capital) ? 1
        : thousands >= LARGE_CITY || name === provincialCapitals[province] || name === n.capital ? 2 : 3
    }))));

  const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 100, flat[i * 2 + 1] / 100]);

  const campaign = {
    mapOnly: true, // a map to look at: nobody to play, no turns, armies or saved games
    // From the Atlantic to Persia, and the far north to Upper Egypt: see fall-of-the-empire/world.js
    bounds: [[-11, 38], [55, 31], [19, 62], [33, 26.2]],
    mapScale: 1,
    words: { ruler: 'ruler', heir: 'heir', treasury: 'treasury', vacant: 'With no ruler' },
    powers: nations.map(({ id, name, short, adjective, colour, great, ruler, note, at }) => ({
      id, name, short, adjective, colour, ruler, note, at, great: Boolean(great),
      tone: id, playable: true, legions: 0, treasury: 0, outline: shapes.nations[id].outline.map(pairs)
    })),
    capitals: nations.map((n) => n.capital),
    provincialCapitals,
    regions: provinces.map(([name, at]) => [name, ...at]),
    farms: {}, armies: [], breakaways: {}, rebelLeaders: {}, babyNames: {}, menPerLegion: 1000,
    // Lands that no nation here governs
    peoples: [
      ['Sahara', 3.5, 29.5], ['Tuareg', 8.0, 26.2], ['Arabia', 41.5, 28.6], ['Circassians', 40.6, 44.5],
      ['Chechens and Avars', 46.4, 42.9], ['Kazakhs', 54.5, 48.0], ['Turkmens', 57.5, 39.6]
    ]
  };

  const seas = [
    ['Atlantic Ocean', -11.5, 46.5], ['North Sea', 3.2, 56.4], ['Norwegian Sea', 2.5, 63.6], ['Baltic Sea', 19.2, 56.3],
    ['Gulf of Bothnia', 19.6, 61.6], ['Bay of Biscay', -4.6, 45.3], ['Mediterranean Sea', 18.4, 34.4],
    ['Tyrrhenian Sea', 12.0, 39.9], ['Adriatic Sea', 15.6, 42.9], ['Ionian Sea', 18.6, 37.7], ['Aegean Sea', 25.1, 38.7],
    ['Black Sea', 34.2, 43.2], ['Caspian Sea', 50.6, 42.2], ['Red Sea', 35.6, 26.6], ['Persian Gulf', 50.6, 28.1]
  ];
  const rivers = [
    ['Rhine', 7.9, 49.2], ['Danube', 18.9, 46.7], ['Rhône', 4.8, 44.6], ['Loire', 0.6, 47.4], ['Po', 10.6, 45.05],
    ['Ebro', -0.4, 41.4], ['Tagus', -5.4, 39.8], ['Nile', 31.0, 28.0], ['Euphrates', 40.2, 34.9], ['Tigris', 43.3, 35.6]
  ];
  // Scandinavia's ridge, which the Roman maps do not reach
  const mountains = [
    ...window.EMPIRE_GEOGRAPHY.mountains,
    { size: 1.1, line: [[7.0, 59.6], [7.8, 60.8], [8.6, 61.8], [10.4, 62.6], [12.4, 63.4], [14.0, 65.0]] }
  ];

  Object.assign(window.EMPIRE_CONTENT['age-of-revolution'], {
    data: { campaign, cities, seas, rivers, mountains },
    provinces: {
      outlines: Object.fromEntries(Object.entries(shapes.provinces).map(([name, rings]) => [name, rings.map(pairs)])),
      borders: Object.fromEntries(nations.map(({ id }) => [id, shapes.nations[id].borders.map(pairs)]))
    },
    people: [],
    tribes: []
  });
  // So that the address #campaign/<nation> leads here
  window.EMPIRE_ERAS.ERAS.find((e) => e.id === 'age-of-revolution').powers = Object.fromEntries(nations.map((n) => [n.id, n.name]));
})();

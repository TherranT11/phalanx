/*
 * Europe, North Africa and the near East in 1900: nations, their
 * provinces and cities. Their shapes are in shapes.js.
 * Everything is positioned by [longitude, latitude].
 *
 * Every province has three cities: its capital, then two smaller ones. Populations are
 * rough, in thousands. The smallest states, such as Andorra, are drawn with a neighbour.
 */
(() => {
  /*
   * For each nation: `great` if it is one of the great powers, `under` the nation that
   * controls it in practice if it is not its own master, `at` where its name goes.
   * For each province: where its name goes, then its cities, the capital first, as
   * name, name today, longitude, latitude, thousands of people, and 1 for a port.
   */
  const nations = [
    {
      id: 'britain', name: 'United Kingdom of Great Britain and Ireland', short: 'Great Britain', colour: '#b5343a', great: true,
      capital: 'London', at: [-1.25, 52.45],
      provinces: [
        ['London and the South East', [-0.98, 51.36], [
          ['London', 'London', -0.13, 51.51, 6500, 1],
          ['Portsmouth', 'Portsmouth', -1.07, 50.8, 188, 1],
          ['Brighton', 'Brighton', -0.14, 50.83, 123, 1]
        ]],
        ['East Anglia', [0.35, 52.17], [
          ['Norwich', 'Norwich', 1.3, 52.63, 112],
          ['Ipswich', 'Ipswich', 1.16, 52.06, 67, 1],
          ['Cambridge', 'Cambridge', 0.12, 52.2, 38]
        ]],
        ['West Country', [-2.4, 51.14], [
          ['Bristol', 'Bristol', -2.6, 51.46, 329, 1],
          ['Plymouth', 'Plymouth', -4.14, 50.4, 108, 1],
          ['Exeter', 'Exeter', -3.53, 50.72, 47, 1]
        ]],
        ['Midlands', [-1.66, 52.7], [
          ['Birmingham', 'Birmingham', -1.9, 52.48, 522],
          ['Nottingham', 'Nottingham', -1.15, 52.95, 240],
          ['Leicester', 'Leicester', -1.13, 52.64, 212]
        ]],
        ['Lancashire and the Lakes', [-2.9, 54.6], [
          ['Liverpool', 'Liverpool', -2.97, 53.42, 685, 1],
          ['Manchester', 'Manchester', -2.24, 53.48, 544, 1],
          ['Carlisle', 'Carlisle', -2.94, 54.9, 45]
        ]],
        ['Yorkshire', [-1.4, 53.9], [
          ['Leeds', 'Leeds', -1.55, 53.8, 429],
          ['Sheffield', 'Sheffield', -1.47, 53.38, 381],
          ['Hull', 'Kingston upon Hull', -0.34, 53.75, 240, 1]
        ]],
        ['Durham and Northumberland', [-1.96, 55.07], [
          ['Newcastle', 'Newcastle upon Tyne', -1.61, 54.97, 215, 1],
          ['Sunderland', 'Sunderland', -1.38, 54.9, 146, 1],
          ['Middlesbrough', 'Middlesbrough', -1.23, 54.58, 91, 1]
        ]],
        ['Wales', [-3.64, 52.12], [
          ['Cardiff', 'Cardiff', -3.18, 51.48, 164, 1],
          ['Swansea', 'Swansea', -3.94, 51.63, 95, 1],
          ['Wrexham', 'Wrexham', -2.99, 53.05, 15]
        ]],
        ['Scottish Lowlands', [-3.99, 55.48], [
          ['Glasgow', 'Glasgow', -4.26, 55.87, 762, 1],
          ['Edinburgh', 'Edinburgh', -3.2, 55.95, 317, 1],
          ['Aberdeen', 'Aberdeen', -2.1, 57.14, 154, 1]
        ]],
        ['Highlands', [-4.89, 57.29], [
          ['Inverness', 'Inverness', -4.22, 57.47, 21, 1],
          ['Wick', 'Wick', -3.1, 58.44, 8, 1],
          ['Stornoway', 'Stornoway', -6.38, 58.23, 4, 1]
        ]],
        ['Ulster', [-7.14, 54.45], [
          ['Belfast', 'Belfast', -5.93, 54.58, 349, 1],
          ['Londonderry', 'Derry', -7.31, 55, 40, 1],
          ['Newry', 'Newry', -6.34, 54.18, 12, 1]
        ]],
        ['Leinster', [-6.88, 53.04], [
          ['Dublin', 'Dublin', -6.25, 53.33, 290, 1],
          ['Drogheda', 'Drogheda', -6.35, 53.72, 13, 1],
          ['Kilkenny', 'Kilkenny', -7.25, 52.65, 11]
        ]],
        ['Munster', [-9.06, 52.08], [
          ['Cork', 'Cork', -8.47, 51.9, 76, 1],
          ['Limerick', 'Limerick', -8.63, 52.66, 38, 1],
          ['Waterford', 'Waterford', -7.11, 52.24, 27, 1]
        ]],
        ['Connacht', [-8.57, 53.66], [
          ['Galway', 'Galway', -9.05, 53.3, 13, 1],
          ['Sligo', 'Sligo', -8.47, 54.26, 11, 1],
          ['Castlebar', 'Castlebar', -9.3, 53.85, 4]
        ]],
        ['Malta and Gibraltar', [14.46, 35.88], [
          ['Valletta', 'Valletta', 14.51, 35.89, 40, 1],
          ['Gibraltar', 'Gibraltar', -5.35, 36.17, 27, 1],
          ['Victoria', 'Victoria', 14.24, 36.04, 5]
        ]],
        ['Cyprus', [33.18, 35.02], [
          ['Nicosia', 'Nicosia', 33.36, 35.18, 15],
          ['Limassol', 'Limassol', 33.04, 34.68, 8, 1],
          ['Larnaca', 'Larnaca', 33.62, 34.92, 8, 1]
        ]]
      ]
    },
    {
      id: 'france', name: 'French Republic', short: 'France', colour: '#3f67b0', great: true,
      capital: 'Paris', at: [2.53, 46.68],
      provinces: [
        ['Île-de-France', [2.15, 48.44], [
          ['Paris', 'Paris', 2.35, 48.85, 2714],
          ['Orléans', 'Orléans', 1.9, 47.9, 67],
          ['Versailles', 'Versailles', 2.13, 48.8, 55]
        ]],
        ['Normandy', [1.02, 49.37], [
          ['Rouen', 'Rouen', 1.1, 49.44, 116, 1],
          ['Caen', 'Caen', -0.36, 49.19, 45, 1],
          ['Cherbourg', 'Cherbourg', -1.62, 49.63, 43, 1]
        ]],
        ['Brittany', [-1.85, 47.91], [
          ['Nantes', 'Nantes', -1.55, 47.22, 133, 1],
          ['Brest', 'Brest', -4.48, 48.4, 84, 1],
          ['Rennes', 'Rennes', -1.67, 48.11, 75]
        ]],
        ['Flanders and Picardy', [2.28, 50.31], [
          ['Lille', 'Lille', 3.06, 50.63, 211],
          ['Amiens', 'Amiens', 2.3, 49.9, 91],
          ['Calais', 'Calais', 1.86, 50.95, 60, 1]
        ]],
        ['Champagne', [4.25, 48.63], [
          ['Reims', 'Reims', 4.03, 49.25, 108],
          ['Troyes', 'Troyes', 4.08, 48.3, 53],
          ['Châlons', 'Châlons-en-Champagne', 4.37, 48.95, 27]
        ]],
        ['French Lorraine', [5.49, 48.94], [
          ['Nancy', 'Nancy', 6.18, 48.68, 103],
          ['Belfort', 'Belfort', 6.87, 47.63, 32],
          ['Verdun', 'Verdun', 5.38, 49.17, 21]
        ]],
        ['Burgundy and Franche-Comté', [4.38, 47.13], [
          ['Dijon', 'Dijon', 5.02, 47.32, 71],
          ['Besançon', 'Besançon', 6.02, 47.25, 55],
          ['Nevers', 'Nevers', 3.16, 46.99, 27]
        ]],
        ['Anjou and Touraine', [-0.35, 47.78], [
          ['Angers', 'Angers', -0.55, 47.47, 82],
          ['Tours', 'Tours', 0.68, 47.38, 65],
          ['Le Mans', 'Le Mans', 0.2, 48, 63]
        ]],
        ['Poitou and Saintonge', [-0.17, 46.17], [
          ['Poitiers', 'Poitiers', 0.33, 46.58, 40],
          ['Angoulême', 'Angoulême', 0.15, 45.65, 37],
          ['La Rochelle', 'La Rochelle', -1.14, 46.18, 32, 1]
        ]],
        ['Limousin and Auvergne', [2.21, 46.05], [
          ['Limoges', 'Limoges', 1.26, 45.83, 84],
          ['Clermont-Ferrand', 'Clermont-Ferrand', 3.09, 45.78, 53],
          ['Bourges', 'Bourges', 2.4, 47.08, 47]
        ]],
        ['Lyonnais and Dauphiné', [5.17, 45.04], [
          ['Lyon', 'Lyon', 4.85, 45.75, 459],
          ['Saint-Étienne', 'Saint-Étienne', 4.39, 45.43, 147],
          ['Grenoble', 'Grenoble', 5.72, 45.17, 69]
        ]],
        ['Savoy', [6.35, 45.79], [
          ['Chambéry', 'Chambéry', 5.93, 45.57, 22],
          ['Annecy', 'Annecy', 6.12, 45.9, 13],
          ['Albertville', 'Albertville', 6.39, 45.67, 6]
        ]],
        ['Gascony', [-0.27, 43.89], [
          ['Bordeaux', 'Bordeaux', -0.58, 44.84, 257, 1],
          ['Pau', 'Pau', -0.37, 43.3, 34],
          ['Bayonne', 'Bayonne', -1.48, 43.48, 28, 1]
        ]],
        ['Languedoc', [2.22, 43.62], [
          ['Toulouse', 'Toulouse', 1.44, 43.6, 150],
          ['Nîmes', 'Nîmes', 4.35, 43.83, 81],
          ['Montpellier', 'Montpellier', 3.88, 43.61, 76]
        ]],
        ['Provence', [6.19, 43.71], [
          ['Marseille', 'Marseille', 5.38, 43.3, 491, 1],
          ['Nice', 'Nice', 7.27, 43.71, 105, 1],
          ['Toulon', 'Toulon', 5.96, 43.13, 102, 1]
        ]],
        ['Corsica', [9.12, 42.26], [
          ['Bastia', 'Bastia', 9.44, 42.71, 25, 1],
          ['Ajaccio', 'Ajaccio', 8.73, 41.94, 21, 1],
          ['Corte', 'Corte', 9.15, 42.3, 5]
        ]]
      ]
    },
    {
      id: 'algeria', name: 'French Algeria', short: 'Algeria', colour: '#6c93d6', under: 'france',
      capital: 'Algiers', at: [4.4, 33.68],
      provinces: [
        ['Algiers', [3.6, 35.49], [
          ['Algiers', 'Alger', 3.06, 36.76, 138, 1],
          ['Blida', 'Blida', 2.83, 36.47, 29],
          ['Orléansville', 'Chlef', 1.33, 36.17, 10]
        ]],
        ['Oran', [-0.17, 34.26], [
          ['Oran', 'Oran', -0.64, 35.69, 88, 1],
          ['Tlemcen', 'Tlemcen', -1.31, 34.88, 35],
          ['Mostaganem', 'Mostaganem', 0.09, 35.93, 18, 1]
        ]],
        ['Constantine', [6.81, 35.43], [
          ['Constantine', 'Constantine', 6.61, 36.37, 48],
          ['Bône', 'Annaba', 7.75, 36.9, 37, 1],
          ['Philippeville', 'Skikda', 6.91, 36.87, 21, 1]
        ]],
        ['Saharan Territories', [5.31, 30.67], [
          ['Ghardaïa', 'Ghardaïa', 3.67, 32.49, 10],
          ['Laghouat', 'Laghouat', 2.87, 33.8, 6],
          ['Ouargla', 'Ouargla', 5.33, 31.95, 4]
        ]]
      ]
    },
    {
      id: 'tunisia', name: 'Regency of Tunis', short: 'Tunisia', colour: '#8fb2e6', under: 'france',
      capital: 'Tunis', at: [9.57, 35.34],
      provinces: [
        ['Tunis and the Tell', [9.03, 36.35], [
          ['Tunis', 'Tunis', 10.17, 36.82, 170, 1],
          ['Bizerta', 'Bizerte', 9.84, 37.28, 18, 1],
          ['Le Kef', 'El Kef', 8.7, 36.17, 6]
        ]],
        ['Sahel and Kairouan', [10.17, 35.23], [
          ['Sfax', 'Sfax', 10.76, 34.74, 40, 1],
          ['Kairouan', 'Kairouan', 10.1, 35.68, 22],
          ['Sousse', 'Sousse', 10.63, 35.82, 20, 1]
        ]],
        ['Djerid and the South', [9.3, 33.19], [
          ['Gabès', 'Gabès', 10.1, 33.88, 12, 1],
          ['Tozeur', 'Tozeur', 8.13, 33.92, 10],
          ['Gafsa', 'Gafsa', 8.78, 34.42, 5]
        ]]
      ]
    },
    {
      id: 'spain', name: 'Kingdom of Spain', short: 'Spain', colour: '#d9a520',
      capital: 'Madrid', at: [-3.47, 39.99],
      provinces: [
        ['New Castile', [-3.01, 39.85], [
          ['Madrid', 'Madrid', -3.7, 40.42, 540],
          ['Toledo', 'Toledo', -4.02, 39.86, 23],
          ['Albacete', 'Albacete', -1.86, 38.99, 21]
        ]],
        ['Old Castile and León', [-4.92, 41.8], [
          ['Valladolid', 'Valladolid', -4.72, 41.66, 69],
          ['Santander', 'Santander', -3.84, 43.48, 55, 1],
          ['Burgos', 'Burgos', -3.68, 42.35, 30]
        ]],
        ['Galicia', [-7.78, 42.73], [
          ['La Coruña', 'A Coruña', -8.39, 43.37, 44, 1],
          ['Santiago', 'Santiago de Compostela', -8.55, 42.88, 24],
          ['Vigo', 'Vigo', -8.72, 42.23, 23, 1]
        ]],
        ['Asturias', [-6.58, 43.26], [
          ['Oviedo', 'Oviedo', -5.84, 43.36, 48],
          ['Gijón', 'Gijón', -5.66, 43.54, 47, 1],
          ['Avilés', 'Avilés', -5.92, 43.55, 12, 1]
        ]],
        ['Navarre and the Basques', [-1.9, 42.86], [
          ['Bilbao', 'Bilbao', -2.93, 43.26, 83, 1],
          ['San Sebastián', 'Donostia/San Sebastián', -1.97, 43.31, 38, 1],
          ['Pamplona', 'Pamplona', -1.64, 42.82, 29]
        ]],
        ['Aragon', [-0.57, 41.56], [
          ['Zaragoza', 'Zaragoza', -0.88, 41.66, 99],
          ['Huesca', 'Huesca', -0.41, 42.14, 13],
          ['Teruel', 'Teruel', -1.11, 40.35, 10]
        ]],
        ['Catalonia', [1.29, 41.8], [
          ['Barcelona', 'Barcelona', 2.16, 41.39, 533, 1],
          ['Tarragona', 'Tarragona', 1.25, 41.13, 23, 1],
          ['Lérida', 'Lleida', 0.62, 41.62, 21]
        ]],
        ['Valencia', [-0.76, 39.42], [
          ['Valencia', 'Valencia', -0.38, 39.47, 214, 1],
          ['Alicante', 'Alicante', -0.49, 38.37, 50, 1],
          ['Castellón', 'Castelló de la Plana', -0.03, 39.98, 30]
        ]],
        ['Murcia', [-1.53, 37.92], [
          ['Murcia', 'Murcia', -1.13, 37.99, 112],
          ['Cartagena', 'Cartagena', -0.99, 37.61, 100, 1],
          ['Lorca', 'Lorca', -1.7, 37.67, 70]
        ]],
        ['Extremadura', [-6.05, 39.22], [
          ['Badajoz', 'Badajoz', -6.97, 38.88, 31],
          ['Cáceres', 'Cáceres', -6.37, 39.48, 17],
          ['Mérida', 'Mérida', -6.34, 38.92, 11]
        ]],
        ['Lower Andalusia', [-5.66, 37.41], [
          ['Seville', 'Sevilla', -5.97, 37.38, 148, 1],
          ['Cádiz', 'Cádiz', -6.2, 36.54, 69, 1],
          ['Córdoba', 'Córdoba', -4.77, 37.89, 58]
        ]],
        ['Upper Andalusia', [-3.21, 37.59], [
          ['Málaga', 'Málaga', -4.42, 36.73, 130, 1],
          ['Granada', 'Granada', -3.61, 37.19, 76],
          ['Almería', 'Almería', -2.46, 36.85, 47, 1]
        ]],
        ['Balearics', [2.98, 39.61], [
          ['Palma', 'Palma', 2.65, 39.57, 64, 1],
          ['Mahón', 'Maó', 4.26, 39.89, 18, 1],
          ['Ibiza', 'Eivissa', 1.43, 38.92, 7, 1]
        ]]
      ]
    },
    {
      id: 'portugal', name: 'Kingdom of Portugal', short: 'Portugal', colour: '#2f8a6b',
      capital: 'Lisbon', at: [-7.71, 40.72],
      provinces: [
        ['Minho and Trás-os-Montes', [-6.93, 41.55], [
          ['Porto', 'Porto', -8.61, 41.15, 168, 1],
          ['Braga', 'Braga', -8.42, 41.55, 24],
          ['Bragança', 'Bragança', -6.76, 41.81, 6]
        ]],
        ['Beira', [-7.62, 40.46], [
          ['Coimbra', 'Coimbra', -8.42, 40.21, 18],
          ['Covilhã', 'Covilhã', -7.5, 40.29, 15],
          ['Viseu', 'Viseu', -7.91, 40.66, 8]
        ]],
        ['Lisbon and Estremadura', [-8.41, 39.43], [
          ['Lisbon', 'Lisbon', -9.13, 38.73, 356, 1],
          ['Setúbal', 'Setúbal', -8.89, 38.53, 22, 1],
          ['Santarém', 'Santarém', -8.68, 39.23, 9]
        ]],
        ['Alentejo', [-7.7, 38.97], [
          ['Évora', 'Évora', -7.9, 38.57, 16],
          ['Elvas', 'Elvas', -7.16, 38.88, 14],
          ['Beja', 'Beja', -7.86, 38.02, 9]
        ]],
        ['Algarve', [-7.86, 37.21], [
          ['Faro', 'Faro', -7.93, 37.03, 12, 1],
          ['Tavira', 'Tavira', -7.65, 37.13, 11, 1],
          ['Lagos', 'Lagos', -8.68, 37.11, 8, 1]
        ]]
      ]
    },
    {
      id: 'belgium', name: 'Kingdom of Belgium', short: 'Belgium', colour: '#e6c84e',
      capital: 'Brussels', at: [4.73, 50.79],
      provinces: [
        ['Belgian Brabant', [4.52, 50.77], [
          ['Brussels', 'Brussels', 4.35, 50.85, 600],
          ['Louvain', 'Leuven', 4.7, 50.88, 42],
          ['Nivelles', 'Nivelles', 4.33, 50.6, 12]
        ]],
        ['Flanders', [3.21, 51.03], [
          ['Ghent', 'Gent', 3.72, 51.05, 160, 1],
          ['Bruges', 'Brugge', 3.22, 51.21, 51],
          ['Ostend', 'Oostende', 2.93, 51.22, 39, 1]
        ]],
        ['Antwerp and Limburg', [5.43, 50.99], [
          ['Antwerp', 'Antwerpen', 4.4, 51.22, 273, 1],
          ['Mechelen', 'Mechelen', 4.48, 51.03, 56],
          ['Hasselt', 'Hasselt', 5.34, 50.93, 15]
        ]],
        ['Hainaut', [3.8, 50.54], [
          ['Tournai', 'Tournai', 3.39, 50.61, 35],
          ['Mons', 'Mons', 3.95, 50.45, 27],
          ['Charleroi', 'Charleroi', 4.44, 50.41, 24]
        ]],
        ['Liège and the Ardennes', [5.36, 50.22], [
          ['Liège', 'Liège', 5.57, 50.63, 158],
          ['Namur', 'Namur', 4.87, 50.47, 32],
          ['Arlon', 'Arlon', 5.82, 49.68, 8]
        ]]
      ]
    },
    {
      id: 'netherlands', name: 'Kingdom of the Netherlands', short: 'Netherlands', colour: '#dd7a24',
      capital: 'Amsterdam', at: [6.27, 52.89],
      provinces: [
        ['Holland', [4.78, 52.13], [
          ['Amsterdam', 'Amsterdam', 4.89, 52.37, 511, 1],
          ['Rotterdam', 'Rotterdam', 4.48, 51.92, 319, 1],
          ['The Hague', 'The Hague', 4.3, 52.08, 206]
        ]],
        ['Zeeland', [3.47, 51.33], [
          ['Middelburg', 'Middelburg', 3.61, 51.5, 19],
          ['Flushing', 'Vlissingen', 3.58, 51.47, 18, 1],
          ['Goes', 'Goes', 3.89, 51.5, 7]
        ]],
        ['Gelderland and Overijssel', [6.3, 52.25], [
          ['Arnhem', 'Arnhem', 5.91, 51.98, 57],
          ['Nijmegen', 'Nijmegen', 5.85, 51.84, 43],
          ['Zwolle', 'Zwolle', 6.09, 52.51, 31]
        ]],
        ['Friesland and Groningen', [6.54, 53.05], [
          ['Groningen', 'Groningen', 6.57, 53.22, 67, 1],
          ['Leeuwarden', 'Leeuwarden', 5.81, 53.2, 32],
          ['Assen', 'Assen', 6.56, 53, 11]
        ]],
        ['North Brabant and Limburg', [5.82, 51.46], [
          ['Maastricht', 'Maastricht', 5.69, 50.85, 34],
          ['\'s-Hertogenbosch', '\'s-Hertogenbosch', 5.3, 51.7, 31],
          ['Breda', 'Breda', 4.78, 51.59, 26]
        ]]
      ]
    },
    {
      id: 'luxembourg', name: 'Grand Duchy of Luxembourg', short: 'Luxembourg', colour: '#a6d6e8',
      capital: 'Luxembourg', at: [6.1, 49.71],
      provinces: [
        ['Luxembourg', [6.1, 49.71], [
          ['Luxembourg', 'Luxembourg', 6.13, 49.61, 21],
          ['Esch', 'Esch-sur-Alzette', 5.98, 49.5, 11],
          ['Diekirch', 'Diekirch', 6.16, 49.87, 4]
        ]]
      ]
    },
    {
      id: 'germany', name: 'German Empire', short: 'Germany', colour: '#59626e', great: true,
      capital: 'Berlin', at: [10.3, 50.9],
      provinces: [
        ['East Prussia', [20.53, 54.1], [
          ['Königsberg', 'Kaliningrad', 20.51, 54.71, 189, 1],
          ['Tilsit', 'Sovetsk', 21.88, 55.08, 35],
          ['Memel', 'Klaipėda', 21.13, 55.73, 20, 1]
        ]],
        ['West Prussia', [18.5, 53.79], [
          ['Danzig', 'Gdańsk', 18.65, 54.35, 141, 1],
          ['Graudenz', 'Grudziądz', 18.75, 53.48, 33],
          ['Thorn', 'Toruń', 18.6, 53.01, 30]
        ]],
        ['Posen', [16.87, 52.44], [
          ['Posen', 'Poznań', 16.93, 52.41, 117],
          ['Bromberg', 'Bydgoszcz', 18.01, 53.12, 52],
          ['Gnesen', 'Gniezno', 17.58, 52.53, 22]
        ]],
        ['Pomerania', [15.54, 53.57], [
          ['Stettin', 'Szczecin', 14.55, 53.43, 211, 1],
          ['Stralsund', 'Stralsund', 13.08, 54.31, 31, 1],
          ['Stolp', 'Słupsk', 17.03, 54.46, 27]
        ]],
        ['Lower Silesia', [16.74, 51.02], [
          ['Breslau', 'Wrocław', 17.03, 51.1, 423],
          ['Görlitz', 'Görlitz', 14.98, 51.15, 81],
          ['Liegnitz', 'Legnica', 16.16, 51.21, 55]
        ]],
        ['Upper Silesia', [18.16, 50.56], [
          ['Gleiwitz', 'Gliwice', 18.68, 50.3, 52],
          ['Kattowitz', 'Katowice', 19.03, 50.26, 32],
          ['Oppeln', 'Opole', 17.93, 50.67, 30]
        ]],
        ['Brandenburg', [13.45, 52.54], [
          ['Berlin', 'Berlin', 13.41, 52.52, 1889],
          ['Frankfurt an der Oder', 'Frankfurt (Oder)', 14.54, 52.34, 62],
          ['Potsdam', 'Potsdam', 13.07, 52.4, 60]
        ]],
        ['Prussian Saxony and Anhalt', [11.65, 51.92], [
          ['Magdeburg', 'Magdeburg', 11.63, 52.13, 230],
          ['Halle', 'Halle', 11.97, 51.48, 157],
          ['Dessau', 'Dessau', 12.25, 51.84, 51]
        ]],
        ['Kingdom of Saxony', [13.05, 50.98], [
          ['Dresden', 'Dresden', 13.74, 51.05, 396],
          ['Leipzig', 'Leipzig', 12.37, 51.34, 456],
          ['Chemnitz', 'Chemnitz', 12.93, 50.84, 207]
        ]],
        ['Thuringia', [10.73, 50.94], [
          ['Erfurt', 'Erfurt', 11.03, 50.98, 85],
          ['Gotha', 'Gotha', 10.7, 50.95, 35],
          ['Weimar', 'Weimar', 11.33, 50.98, 28]
        ]],
        ['Mecklenburg', [12.42, 53.75], [
          ['Rostock', 'Rostock', 12.14, 54.09, 55, 1],
          ['Schwerin', 'Schwerin', 11.41, 53.63, 39],
          ['Wismar', 'Wismar', 11.45, 53.89, 20, 1]
        ]],
        ['Hamburg and Schleswig-Holstein', [10.28, 53.88], [
          ['Hamburg', 'Hamburg', 10.02, 53.58, 706, 1],
          ['Kiel', 'Kiel', 10.12, 54.32, 108, 1],
          ['Flensburg', 'Flensburg', 9.44, 54.78, 49, 1]
        ]],
        ['Hanover', [9.95, 52.57], [
          ['Hanover', 'Hanover', 9.73, 52.37, 236],
          ['Bremen', 'Bremen', 8.81, 53.08, 163, 1],
          ['Brunswick', 'Braunschweig', 10.53, 52.27, 128]
        ]],
        ['Westphalia', [8.04, 51.48], [
          ['Dortmund', 'Dortmund', 7.47, 51.51, 143],
          ['Münster', 'Münster', 7.63, 51.96, 64],
          ['Bielefeld', 'Bielefeld', 8.53, 52.03, 63]
        ]],
        ['Rhine Province', [7.03, 50.45], [
          ['Cologne', 'Köln', 6.95, 50.94, 372],
          ['Düsseldorf', 'Düsseldorf', 6.78, 51.22, 214],
          ['Trier', 'Trier', 6.64, 49.76, 43]
        ]],
        ['Hesse-Nassau', [9.26, 50.8], [
          ['Frankfurt', 'Frankfurt am Main', 8.68, 50.13, 289],
          ['Kassel', 'Kassel', 9.5, 51.32, 106],
          ['Fulda', 'Fulda', 9.68, 50.55, 17]
        ]],
        ['Grand Duchy of Hesse', [8.77, 49.86], [
          ['Darmstadt', 'Darmstadt', 8.65, 49.87, 72],
          ['Offenbach', 'Offenbach', 8.77, 50.09, 50],
          ['Worms', 'Worms', 8.36, 49.63, 41]
        ]],
        ['Bavarian Palatinate', [7.78, 49.39], [
          ['Ludwigshafen', 'Ludwigshafen am Rhein', 8.42, 49.48, 62],
          ['Kaiserslautern', 'Kaiserslautern', 7.77, 49.44, 48],
          ['Speyer', 'Speyer', 8.43, 49.32, 21]
        ]],
        ['Alsace-Lorraine', [7.45, 48.71], [
          ['Strassburg', 'Strasbourg', 7.75, 48.58, 151],
          ['Mülhausen', 'Mulhouse', 7.33, 47.75, 89],
          ['Metz', 'Metz', 6.17, 49.12, 58]
        ]],
        ['Baden', [8.05, 47.98], [
          ['Karlsruhe', 'Karlsruhe', 8.4, 49.01, 97],
          ['Freiburg', 'Freiburg im Breisgau', 7.85, 48, 62],
          ['Heidelberg', 'Heidelberg', 8.69, 49.41, 40]
        ]],
        ['Württemberg', [9.39, 48.59], [
          ['Stuttgart', 'Stuttgart', 9.18, 48.78, 177],
          ['Ulm', 'Ulm', 9.98, 48.41, 43],
          ['Heilbronn', 'Heilbronn', 9.22, 49.14, 38]
        ]],
        ['Bavarian Swabia', [10.52, 48.19], [
          ['Augsburg', 'Augsburg', 10.9, 48.37, 89],
          ['Kempten', 'Kempten', 10.31, 47.73, 19],
          ['Memmingen', 'Memmingen', 10.19, 47.98, 11]
        ]],
        ['Franconia', [10.79, 49.6], [
          ['Nuremberg', 'Nürnberg', 11.08, 49.45, 261],
          ['Würzburg', 'Würzburg', 9.93, 49.79, 76],
          ['Bamberg', 'Bamberg', 10.9, 49.9, 42]
        ]],
        ['Upper Palatinate', [12.04, 49.43], [
          ['Regensburg', 'Regensburg', 12.12, 49.03, 45],
          ['Amberg', 'Amberg', 11.86, 49.44, 22],
          ['Weiden', 'Weiden', 12.16, 49.68, 10]
        ]],
        ['Upper and Lower Bavaria', [11.69, 48.28], [
          ['Munich', 'München', 11.58, 48.14, 500],
          ['Landshut', 'Landshut', 12.16, 48.53, 22],
          ['Passau', 'Passau', 13.43, 48.57, 18]
        ]]
      ]
    },
    {
      id: 'austria', name: 'Austria-Hungary', short: 'Austria-Hungary', colour: '#efe4c0', great: true,
      capital: 'Vienna', at: [21.23, 47.54],
      provinces: [
        ['Lower Austria', [15.71, 48.3], [
          ['Vienna', 'Vienna', 16.37, 48.21, 1675],
          ['Wiener Neustadt', 'Wiener Neustadt', 16.25, 47.8, 28],
          ['Sankt Pölten', 'Sankt Pölten', 15.63, 48.2, 15]
        ]],
        ['Upper Austria and Salzburg', [13.99, 48.15], [
          ['Linz', 'Linz', 14.29, 48.31, 59],
          ['Salzburg', 'Salzburg', 13.04, 47.8, 33],
          ['Steyr', 'Steyr', 14.42, 48.04, 17]
        ]],
        ['Styria', [15.49, 47.16], [
          ['Graz', 'Graz', 15.45, 47.07, 138],
          ['Marburg', 'Maribor', 15.65, 46.55, 25],
          ['Leoben', 'Leoben', 15.09, 47.38, 10]
        ]],
        ['Carinthia and Carniola', [14.2, 46.62], [
          ['Laibach', 'Ljubljana', 14.51, 46.05, 37],
          ['Klagenfurt', 'Klagenfurt', 14.31, 46.62, 24],
          ['Villach', 'Villach', 13.86, 46.61, 10]
        ]],
        ['Austrian Littoral', [13.9, 45.34], [
          ['Trieste', 'Trieste', 13.79, 45.64, 178, 1],
          ['Pola', 'Pula', 13.85, 44.87, 36, 1],
          ['Görz', 'Gorizia', 13.62, 45.94, 25]
        ]],
        ['Tyrol', [11.23, 46.72], [
          ['Innsbruck', 'Innsbruck', 11.39, 47.26, 27],
          ['Trent', 'Trento', 11.12, 46.07, 25],
          ['Bozen', 'Bolzano', 11.34, 46.49, 14]
        ]],
        ['Bohemia', [14, 49.79], [
          ['Prague', 'Prague', 14.42, 50.09, 202],
          ['Pilsen', 'Plzeň', 13.38, 49.75, 68],
          ['Budweis', 'České Budějovice', 14.47, 48.97, 39]
        ]],
        ['Moravia and Silesia', [17.44, 49.47], [
          ['Brünn', 'Brno', 16.61, 49.2, 109],
          ['Mährisch-Ostrau', 'Ostrava', 18.28, 49.83, 30],
          ['Olmütz', 'Olomouc', 17.25, 49.6, 22]
        ]],
        ['Western Galicia', [21.87, 49.99], [
          ['Kraków', 'Kraków', 19.94, 50.06, 91],
          ['Tarnów', 'Tarnów', 20.99, 50.01, 32],
          ['Neu-Sandez', 'Nowy Sącz', 20.7, 49.62, 16]
        ]],
        ['Eastern Galicia', [24.34, 49.45], [
          ['Lemberg', 'Lviv', 24.02, 49.84, 160],
          ['Przemyśl', 'Przemyśl', 22.77, 49.78, 46],
          ['Tarnopol', 'Ternopil', 25.61, 49.56, 30]
        ]],
        ['Bukovina', [25.58, 47.86], [
          ['Czernowitz', 'Chernivtsi', 25.94, 48.29, 68],
          ['Radautz', 'Rădăuți', 25.92, 47.85, 14],
          ['Suczawa', 'Suceava', 26.25, 47.63, 11]
        ]],
        ['Dalmatia', [15.87, 44.14], [
          ['Zara', 'Zadar', 15.25, 44.13, 32, 1],
          ['Spalato', 'Split', 16.49, 43.53, 27, 1],
          ['Ragusa', 'Dubrovnik', 18.1, 42.67, 13, 1]
        ]],
        ['Bosnia and Herzegovina', [18.08, 44.07], [
          ['Sarajevo', 'Sarajevo', 18.36, 43.85, 38],
          ['Mostar', 'Mostar', 17.81, 43.34, 15],
          ['Banja Luka', 'Banja Luka', 17.19, 44.78, 14]
        ]],
        ['Croatia-Slavonia', [16.25, 45.75], [
          ['Zagreb', 'Zagreb', 15.98, 45.81, 61],
          ['Fiume', 'Rijeka', 14.41, 45.34, 39, 1],
          ['Osijek', 'Osijek', 18.69, 45.55, 25]
        ]],
        ['Central Hungary', [20.73, 48.12], [
          ['Budapest', 'Budapest', 19.04, 47.5, 733],
          ['Miskolc', 'Miskolc', 20.78, 48.1, 43],
          ['Eger', 'Eger', 20.37, 47.9, 26]
        ]],
        ['Transdanubia', [16.98, 47.36], [
          ['Pécs', 'Pécs', 18.23, 46.08, 43],
          ['Székesfehérvár', 'Székesfehérvár', 18.41, 47.19, 32],
          ['Győr', 'Győr', 17.64, 47.68, 28]
        ]],
        ['Great Hungarian Plain', [21.77, 47.4], [
          ['Szeged', 'Szeged', 20.15, 46.25, 103],
          ['Debrecen', 'Debrecen', 21.63, 47.53, 75],
          ['Nagyvárad', 'Oradea', 21.93, 47.07, 50]
        ]],
        ['Banat', [21.6, 45.61], [
          ['Temesvár', 'Timișoara', 21.23, 45.75, 59],
          ['Arad', 'Arad', 21.32, 46.18, 56],
          ['Versecz', 'Vršac', 21.3, 45.12, 25]
        ]],
        ['Upper Hungary', [18.72, 48.73], [
          ['Pozsony', 'Bratislava', 17.11, 48.15, 66],
          ['Kassa', 'Košice', 21.26, 48.71, 40],
          ['Munkács', 'Mukachevo', 22.72, 48.44, 14]
        ]],
        ['Transylvania', [24.38, 46.48], [
          ['Kolozsvár', 'Cluj-Napoca', 23.6, 46.77, 49],
          ['Brassó', 'Brașov', 25.61, 45.65, 37],
          ['Nagyszeben', 'Sibiu', 24.15, 45.8, 30]
        ]]
      ]
    },
    {
      id: 'switzerland', name: 'Swiss Confederation', short: 'Switzerland', colour: '#d8524a',
      capital: 'Bern', at: [7.52, 46.71],
      provinces: [
        ['Bern', [7.61, 46.72], [
          ['Bern', 'Bern', 7.45, 46.95, 64],
          ['Biel', 'Biel/Bienne', 7.25, 47.14, 22],
          ['Thun', 'Thun', 7.62, 46.75, 6]
        ]],
        ['Romandy and Valais', [6.83, 46.77], [
          ['Geneva', 'Genève', 6.15, 46.18, 105],
          ['Lausanne', 'Lausanne', 6.64, 46.53, 47],
          ['Neuchâtel', 'Neuchâtel', 6.93, 46.99, 21]
        ]],
        ['Basel and Aargau', [8.19, 47.42], [
          ['Basel', 'Basel', 7.57, 47.56, 109],
          ['Aarau', 'Aarau', 8.04, 47.39, 8],
          ['Baden', 'Baden', 8.31, 47.47, 6]
        ]],
        ['Zürich and the East', [9.22, 47.32], [
          ['Zürich', 'Zürich', 8.55, 47.37, 151],
          ['St. Gallen', 'Sankt Gallen', 9.37, 47.42, 33],
          ['Winterthur', 'Winterthur', 8.73, 47.5, 22]
        ]],
        ['Alpine Cantons', [8.86, 46.44], [
          ['Lucerne', 'Luzern', 8.31, 47.05, 29],
          ['Chur', 'Chur', 9.53, 46.85, 12],
          ['Lugano', 'Lugano', 8.96, 46.01, 9]
        ]]
      ]
    },
    {
      id: 'italy', name: 'Kingdom of Italy', short: 'Italy', colour: '#7fb04a', great: true,
      capital: 'Rome', at: [11.12, 44.58],
      provinces: [
        ['Piedmont', [7.81, 45.1], [
          ['Turin', 'Turin', 7.69, 45.07, 330],
          ['Alessandria', 'Alessandria', 8.61, 44.91, 72],
          ['Novara', 'Novara', 8.62, 45.45, 45]
        ]],
        ['Liguria', [7.82, 43.97], [
          ['Genoa', 'Genoa', 8.92, 44.43, 235, 1],
          ['La Spezia', 'La Spezia', 9.83, 44.13, 66, 1],
          ['Savona', 'Savona', 8.47, 44.32, 38, 1]
        ]],
        ['Lombardy', [9.73, 45.7], [
          ['Milan', 'Milan', 9.19, 45.46, 490],
          ['Brescia', 'Brescia', 10.21, 45.54, 70],
          ['Bergamo', 'Bergamo', 9.67, 45.7, 47]
        ]],
        ['Venetia', [12.61, 46.11], [
          ['Venice', 'Venice', 12.28, 45.49, 152, 1],
          ['Padua', 'Padova', 11.89, 45.41, 82],
          ['Verona', 'Verona', 10.98, 45.43, 74]
        ]],
        ['Emilia-Romagna', [11.86, 44.54], [
          ['Bologna', 'Bologna', 11.34, 44.49, 152],
          ['Ferrara', 'Ferrara', 11.61, 44.84, 87],
          ['Parma', 'Parma', 10.33, 44.8, 49]
        ]],
        ['Tuscany', [11.28, 43.35], [
          ['Florence', 'Florence', 11.25, 43.78, 206],
          ['Leghorn', 'Livorno', 10.33, 43.55, 98, 1],
          ['Siena', 'Siena', 11.33, 43.32, 28]
        ]],
        ['Umbria', [12.46, 42.98], [
          ['Perugia', 'Perugia', 12.39, 43.11, 61],
          ['Terni', 'Terni', 12.64, 42.56, 30],
          ['Foligno', 'Foligno', 12.71, 42.95, 26]
        ]],
        ['Marches', [13.32, 43.23], [
          ['Ancona', 'Ancona', 13.5, 43.59, 57, 1],
          ['Ascoli', 'Ascoli Piceno', 13.61, 42.85, 28],
          ['Pesaro', 'Pesaro', 12.89, 43.9, 25, 1]
        ]],
        ['Latium', [12.62, 42], [
          ['Rome', 'Rome', 12.51, 41.89, 463],
          ['Viterbo', 'Viterbo', 12.11, 42.42, 21],
          ['Civitavecchia', 'Civitavecchia', 11.8, 42.1, 17, 1]
        ]],
        ['Abruzzi and Molise', [13.77, 42.25], [
          ['Aquila', 'L\'Aquila', 13.4, 42.35, 21],
          ['Campobasso', 'Campobasso', 14.67, 41.56, 15],
          ['Pescara', 'Pescara', 14.2, 42.46, 7, 1]
        ]],
        ['Campania', [14.84, 41.05], [
          ['Naples', 'Naples', 14.26, 40.86, 564, 1],
          ['Salerno', 'Salerno', 14.8, 40.68, 42, 1],
          ['Caserta', 'Caserta', 14.34, 41.08, 33]
        ]],
        ['Apulia and Basilicata', [16.22, 40.7], [
          ['Bari', 'Bari', 16.86, 41.11, 78, 1],
          ['Taranto', 'Taranto', 17.26, 40.42, 60, 1],
          ['Potenza', 'Potenza', 15.81, 40.64, 16]
        ]],
        ['Calabria', [16.48, 39.23], [
          ['Reggio', 'Reggio Calabria', 15.65, 38.11, 44, 1],
          ['Catanzaro', 'Catanzaro', 16.6, 38.88, 31],
          ['Cosenza', 'Cosenza', 16.25, 39.3, 21]
        ]],
        ['Sicily', [14.57, 37.5], [
          ['Palermo', 'Palermo', 13.34, 38.13, 310, 1],
          ['Messina', 'Messina', 15.55, 38.19, 150, 1],
          ['Catania', 'Catania', 15.07, 37.49, 149, 1]
        ]],
        ['Sardinia', [9.05, 40.41], [
          ['Cagliari', 'Cagliari', 9.13, 39.24, 53, 1],
          ['Sassari', 'Sassari', 8.55, 40.73, 38],
          ['Nuoro', 'Nuoro', 9.31, 40.32, 7]
        ]]
      ]
    },
    {
      id: 'denmark', name: 'Kingdom of Denmark', short: 'Denmark', colour: '#a8554a',
      capital: 'Copenhagen', at: [9.2, 56.2],
      provinces: [
        ['Zealand', [11.49, 55.5], [
          ['Copenhagen', 'Copenhagen', 12.55, 55.69, 401, 1],
          ['Helsingør', 'Helsingør', 12.59, 56.03, 14, 1],
          ['Roskilde', 'Roskilde', 12.08, 55.64, 8]
        ]],
        ['Funen', [10.21, 55.37], [
          ['Odense', 'Odense', 10.39, 55.4, 40],
          ['Svendborg', 'Svendborg', 10.6, 55.08, 11, 1],
          ['Nyborg', 'Nyborg', 10.78, 55.32, 8, 1]
        ]],
        ['Jutland', [9.05, 56], [
          ['Aarhus', 'Århus', 10.2, 56.16, 52, 1],
          ['Aalborg', 'Aalborg', 9.92, 57.04, 31, 1],
          ['Esbjerg', 'Esbjerg', 8.45, 55.48, 13, 1]
        ]]
      ]
    },
    {
      id: 'sweden', name: 'Sweden-Norway', short: 'Sweden-Norway', colour: '#4fa3b5',
      capital: 'Stockholm', at: [14.6, 59.9],
      provinces: [
        ['Svealand', [15.02, 60.1], [
          ['Stockholm', 'Stockholm', 18.06, 59.33, 300, 1],
          ['Uppsala', 'Uppsala', 17.64, 59.86, 23],
          ['Örebro', 'Örebro', 15.21, 59.27, 22]
        ]],
        ['Västergötland', [12.71, 57.71], [
          ['Gothenburg', 'Göteborg', 11.97, 57.71, 130, 1],
          ['Halmstad', 'Halmstad', 12.86, 56.67, 15, 1],
          ['Borås', 'Borås', 12.94, 57.72, 15]
        ]],
        ['Småland and Östergötland', [15.42, 57.56], [
          ['Norrköping', 'Norrköping', 16.18, 58.59, 41, 1],
          ['Jönköping', 'Jönköping', 14.15, 57.78, 23],
          ['Kalmar', 'Kalmar', 16.35, 56.67, 13, 1]
        ]],
        ['Scania and Blekinge', [13.65, 55.93], [
          ['Malmö', 'Malmö', 13.02, 55.6, 61, 1],
          ['Helsingborg', 'Helsingborg', 12.71, 56.06, 25, 1],
          ['Karlskrona', 'Karlskrona', 15.61, 56.19, 24, 1]
        ]],
        ['Norrland', [15.7, 63.26], [
          ['Gävle', 'Gävle', 17.14, 60.67, 30, 1],
          ['Sundsvall', 'Sundsvall', 17.31, 62.39, 15, 1],
          ['Östersund', 'Östersund', 14.64, 63.18, 7]
        ]],
        ['Eastern Norway', [9.56, 60.91], [
          ['Kristiania', 'Oslo', 10.75, 59.91, 228, 1],
          ['Drammen', 'Drammen', 10.2, 59.74, 23, 1],
          ['Fredrikstad', 'Fredrikstad', 10.93, 59.22, 15, 1]
        ]],
        ['Western Norway', [7.23, 58.8], [
          ['Bergen', 'Bergen', 5.32, 60.39, 72, 1],
          ['Stavanger', 'Stavanger', 5.69, 58.97, 30, 1],
          ['Kristiansand', 'Kristiansand', 7.99, 58.16, 15, 1]
        ]],
        ['Trondhjem and the North', [11.43, 63.19], [
          ['Trondhjem', 'Trondheim', 10.4, 63.43, 38, 1],
          ['Ålesund', 'Ålesund', 6.36, 62.46, 12, 1],
          ['Kristiansund', 'Kristiansund', 7.73, 63.08, 12, 1]
        ]]
      ]
    },
    {
      id: 'romania', name: 'Kingdom of Romania', short: 'Romania', colour: '#9a72b4',
      capital: 'Bucharest', at: [27.2, 45.16],
      provinces: [
        ['Muntenia', [25.64, 44.65], [
          ['Bucharest', 'Bucharest', 26.11, 44.43, 276],
          ['Brăila', 'Brăila', 27.98, 45.27, 56, 1],
          ['Ploiești', 'Ploiești', 26.02, 44.95, 45]
        ]],
        ['Oltenia', [23.74, 44.6], [
          ['Craiova', 'Craiova', 23.8, 44.32, 45],
          ['Turnu Severin', 'Drobeta-Turnu Severin', 22.66, 44.65, 18, 1],
          ['Râmnicu Vâlcea', 'Râmnicu Vâlcea', 24.37, 45.1, 8]
        ]],
        ['Moldavia', [27.25, 46.46], [
          ['Iași', 'Iași', 27.6, 47.17, 78],
          ['Galați', 'Galați', 28.05, 45.45, 62, 1],
          ['Botoșani', 'Botoșani', 26.67, 47.75, 32]
        ]],
        ['Dobruja', [28.49, 44.9], [
          ['Tulcea', 'Tulcea', 28.8, 45.17, 18, 1],
          ['Constanța', 'Constanța', 28.63, 44.18, 13, 1],
          ['Sulina', 'Sulina', 29.65, 45.15, 5, 1]
        ]]
      ]
    },
    {
      id: 'serbia', name: 'Kingdom of Serbia', short: 'Serbia', colour: '#c65b84',
      capital: 'Belgrade', at: [21.48, 43.85],
      provinces: [
        ['Belgrade and the Danube', [19.58, 44.47], [
          ['Belgrade', 'Belgrade', 20.47, 44.8, 70, 1],
          ['Šabac', 'Šabac', 19.69, 44.75, 13],
          ['Požarevac', 'Požarevac', 21.19, 44.62, 12]
        ]],
        ['Šumadija', [20.68, 43.77], [
          ['Kragujevac', 'Kragujevac', 20.92, 44.02, 15],
          ['Užice', 'Užice', 19.85, 43.86, 7],
          ['Čačak', 'Čačak', 20.35, 43.89, 5]
        ]],
        ['Niš and the South', [22.05, 43.18], [
          ['Niš', 'Niš', 21.9, 43.32, 25],
          ['Leskovac', 'Leskovac', 21.95, 43, 13],
          ['Vranje', 'Vranje', 21.9, 42.55, 11]
        ]]
      ]
    },
    {
      id: 'montenegro', name: 'Principality of Montenegro', short: 'Montenegro', colour: '#6a4c8c',
      capital: 'Cetinje', at: [19.14, 42.71],
      provinces: [
        ['Old Montenegro', [18.96, 42.86], [
          ['Cetinje', 'Cetinje', 18.91, 42.39, 3],
          ['Nikšić', 'Nikšić', 18.94, 42.77, 3],
          ['Kolašin', 'Kolašin', 19.52, 42.82, 1]
        ]],
        ['Zeta and the Coast', [19.38, 42.54], [
          ['Podgorica', 'Podgorica', 19.26, 42.44, 10],
          ['Dulcigno', 'Ulcinj', 19.23, 41.94, 5, 1],
          ['Antivari', 'Bar', 19.1, 42.09, 2, 1]
        ]]
      ]
    },
    {
      id: 'bulgaria', name: 'Principality of Bulgaria', short: 'Bulgaria', colour: '#4b9c76',
      capital: 'Sofia', at: [26.56, 43.02],
      provinces: [
        ['Sofia and Vidin', [23.33, 42.67], [
          ['Sofia', 'Sofia', 23.32, 42.7, 68],
          ['Vidin', 'Vidin', 22.87, 43.99, 16, 1],
          ['Kyustendil', 'Kyustendil', 22.69, 42.28, 12]
        ]],
        ['Danubian Bulgaria', [24.81, 43.25], [
          ['Ruse', 'Ruse', 25.97, 43.86, 33, 1],
          ['Pleven', 'Pleven', 24.62, 43.42, 19],
          ['Tarnovo', 'Veliko Tarnovo', 25.63, 43.08, 13]
        ]],
        ['Varna and Southern Dobruja', [27.49, 43.49], [
          ['Varna', 'Varna', 27.92, 43.22, 35, 1],
          ['Shumen', 'Shumen', 26.92, 43.27, 23],
          ['Dobrich', 'Dobrich', 27.83, 43.57, 13]
        ]],
        ['Eastern Rumelia', [26.39, 42.44], [
          ['Philippopolis', 'Plovdiv', 24.75, 42.15, 43],
          ['Sliven', 'Sliven', 26.33, 42.69, 25],
          ['Burgas', 'Burgas', 27.47, 42.51, 12, 1]
        ]]
      ]
    },
    {
      id: 'greece', name: 'Kingdom of Greece', short: 'Greece', colour: '#6db3dc',
      capital: 'Athens', at: [21.85, 39.1],
      provinces: [
        ['Attica and Central Greece', [22.28, 38.72], [
          ['Athens', 'Athens', 23.73, 37.98, 111],
          ['Piraeus', 'Piraeus', 23.65, 37.96, 50, 1],
          ['Chalcis', 'Chalkida', 23.63, 38.46, 9, 1]
        ]],
        ['Peloponnese and Acarnania', [22.17, 37.63], [
          ['Patras', 'Patras', 21.75, 38.24, 38, 1],
          ['Kalamata', 'Kalamata', 22.11, 37.04, 14, 1],
          ['Tripolis', 'Tripoli', 22.38, 37.51, 10]
        ]],
        ['Thessaly', [22.53, 39.5], [
          ['Volos', 'Volos', 22.94, 39.38, 19, 1],
          ['Trikala', 'Trikala', 21.77, 39.55, 17],
          ['Larissa', 'Larissa', 22.42, 39.64, 16]
        ]],
        ['Ionian Islands', [20.67, 38.18], [
          ['Corfu', 'Kerkyra', 19.89, 39.61, 18, 1],
          ['Zante', 'Zakynthos', 20.89, 37.77, 15, 1],
          ['Argostoli', 'Argostoli', 20.51, 38.16, 9, 1]
        ]],
        ['Cyclades', [25.47, 37.05], [
          ['Hermoupolis', 'Ermoupoli', 24.92, 37.44, 18, 1],
          ['Naxos', 'Naxos', 25.39, 37.08, 2, 1],
          ['Thera', 'Fira', 25.45, 36.41, 2, 1]
        ]]
      ]
    },
    {
      id: 'crete', name: 'Cretan State', short: 'Crete', colour: '#a9d4ee', under: 'ottoman',
      capital: 'Canea', at: [24.94, 35.16],
      provinces: [
        ['Crete', [24.94, 35.16], [
          ['Canea', 'Chania', 24.02, 35.49, 21, 1],
          ['Candia', 'Heraklion', 25.13, 35.32, 22, 1],
          ['Rethymno', 'Rethymno', 24.48, 35.35, 9, 1]
        ]]
      ]
    },
    {
      id: 'ottoman', name: 'Ottoman Empire', short: 'Ottoman Empire', colour: '#c4661a', great: true,
      capital: 'Constantinople', at: [33, 39.2],
      provinces: [
        ['Constantinople', [30.33, 40.79], [
          ['Constantinople', 'Istanbul', 28.96, 41.03, 1000, 1],
          ['Izmit', 'İzmit', 29.94, 40.77, 25, 1],
          ['Adapazarı', 'Adapazarı', 30.4, 40.77, 18]
        ]],
        ['Adrianople', [26.96, 41.35], [
          ['Adrianople', 'Edirne', 26.56, 41.68, 80],
          ['Rodosto', 'Tekirdağ', 27.5, 41, 20, 1],
          ['Dedeagach', 'Alexandroupoli', 25.88, 40.87, 5, 1]
        ]],
        ['Salonica', [23.5, 41.32], [
          ['Salonica', 'Thessaloniki', 22.94, 40.64, 120, 1],
          ['Serres', 'Serres', 23.55, 41.08, 30],
          ['Kavala', 'Kavala', 24.4, 40.96, 12, 1]
        ]],
        ['Monastir', [20.93, 40.91], [
          ['Monastir', 'Bitola', 21.33, 41.03, 45],
          ['Koritza', 'Korçë', 20.78, 40.62, 12],
          ['Kastoria', 'Kastoria', 21.26, 40.52, 10]
        ]],
        ['Kosovo', [21.12, 42.22], [
          ['Üsküb', 'Skopje', 21.43, 42, 32],
          ['Prizren', 'Prizren', 20.74, 42.21, 30],
          ['Novi Pazar', 'Novi Pazar', 20.51, 43.14, 12]
        ]],
        ['Scutari', [20.06, 41.89], [
          ['Scutari', 'Shkodër', 19.51, 42.07, 30],
          ['Tirana', 'Tirana', 19.82, 41.33, 12],
          ['Durazzo', 'Durrës', 19.44, 41.34, 5, 1]
        ]],
        ['Janina', [20.68, 39.67], [
          ['Janina', 'Ioannina', 20.85, 39.66, 20],
          ['Berat', 'Berat', 19.95, 40.71, 12],
          ['Preveza', 'Preveza', 20.74, 38.98, 7, 1]
        ]],
        ['Archipelago', [26.33, 39.09], [
          ['Mytilene', 'Mytilini', 26.54, 39.1, 15, 1],
          ['Chios', 'Chios', 26.13, 38.37, 14, 1],
          ['Rhodes', 'Rhodes', 28.21, 36.42, 12, 1]
        ]],
        ['Hudavendigar', [30.63, 39.22], [
          ['Bursa', 'Bursa', 29.08, 40.19, 76],
          ['Kütahya', 'Kütahya', 29.98, 39.42, 22],
          ['Balıkesir', 'Balıkesir', 27.89, 39.65, 13]
        ]],
        ['Aidin', [28.28, 38.07], [
          ['Smyrna', 'İzmir', 27.14, 38.41, 200, 1],
          ['Aidin', 'Aydın', 27.84, 37.85, 36],
          ['Manisa', 'Manisa', 27.43, 38.61, 35]
        ]],
        ['Kastamonu', [31.96, 40.94], [
          ['Kastamonu', 'Kastamonu', 33.78, 41.38, 16],
          ['Bolu', 'Bolu', 31.61, 40.74, 10],
          ['Sinope', 'Sinop', 35.1, 42.01, 9, 1]
        ]],
        ['Angora', [33.84, 39.93], [
          ['Angora', 'Ankara', 32.85, 39.92, 32],
          ['Yozgat', 'Yozgat', 34.8, 39.82, 15],
          ['Kırşehir', 'Kırşehir', 34.16, 39.15, 8]
        ]],
        ['Konya', [32.39, 37.82], [
          ['Konya', 'Konya', 32.48, 37.87, 44],
          ['Adalia', 'Antalya', 30.7, 36.91, 25, 1],
          ['Isparta', 'Isparta', 30.55, 37.76, 20]
        ]],
        ['Adana', [35.34, 37.23], [
          ['Adana', 'Adana', 35.33, 37, 45],
          ['Tarsus', 'Tarsus', 34.88, 36.92, 25],
          ['Mersin', 'Mersin', 34.63, 36.81, 14, 1]
        ]],
        ['Sivas', [37.09, 39.73], [
          ['Sivas', 'Sivas', 37.02, 39.75, 43],
          ['Tokat', 'Tokat', 36.55, 40.31, 30],
          ['Amasya', 'Amasya', 35.83, 40.65, 30]
        ]],
        ['Trebizond', [39.29, 40.5], [
          ['Trebizond', 'Trabzon', 39.73, 41, 35, 1],
          ['Samsun', 'Samsun', 36.32, 41.28, 15, 1],
          ['Kerasund', 'Giresun', 38.39, 40.9, 10, 1]
        ]],
        ['Erzurum', [41.26, 40.01], [
          ['Erzurum', 'Erzurum', 41.28, 39.91, 39],
          ['Erzincan', 'Erzincan', 39.49, 39.74, 23],
          ['Bayburt', 'Bayburt', 40.22, 40.26, 10]
        ]],
        ['Van', [43.72, 38.14], [
          ['Van', 'Van', 43.38, 38.49, 30],
          ['Erciş', 'Erciş', 43.36, 39.03, 5],
          ['Başkale', 'Başkale', 44.02, 38.05, 4]
        ]],
        ['Bitlis', [40.83, 39.07], [
          ['Bitlis', 'Bitlis', 42.11, 38.4, 39],
          ['Muş', 'Muş', 41.48, 38.73, 20],
          ['Siirt', 'Siirt', 41.94, 37.93, 15]
        ]],
        ['Diyarbekir and Harput', [39.4, 38.73], [
          ['Diyarbekir', 'Diyarbakır', 40.22, 37.91, 38],
          ['Malatya', 'Malatya', 38.32, 38.35, 30],
          ['Harput', 'Elazığ', 39.25, 38.7, 20]
        ]],
        ['Aleppo', [37.21, 36.45], [
          ['Aleppo', 'Aleppo', 37.16, 36.2, 110],
          ['Urfa', 'Şanlıurfa', 38.79, 37.16, 55],
          ['Aintab', 'Gaziantep', 37.38, 37.06, 45]
        ]],
        ['Zor', [40.22, 35.78], [
          ['Deir ez-Zor', 'Deir ez-Zor', 40.14, 35.33, 8],
          ['Abu Kemal', 'Al-Bukamal', 40.92, 34.45, 2],
          ['Ras al-Ayn', 'Ras al-Ayn', 40.08, 36.84, 2]
        ]],
        ['Beirut and Lebanon', [36.02, 34.16], [
          ['Beirut', 'Beirut', 35.51, 33.88, 120, 1],
          ['Tripoli', 'Tripoli', 35.84, 34.43, 30, 1],
          ['Acre', 'Akko', 35.09, 32.93, 11, 1]
        ]],
        ['Syria', [37.82, 34.22], [
          ['Damascus', 'Damascus', 36.3, 33.51, 150],
          ['Hama', 'Hama', 36.75, 35.13, 45],
          ['Homs', 'Homs', 36.72, 34.73, 40]
        ]],
        ['Hauran and Kerak', [36.38, 30.73], [
          ['Salt', 'As-Salt', 35.73, 32.04, 12],
          ['Kerak', 'Al-Karak', 35.7, 31.18, 8],
          ['Maan', 'Ma\'an', 35.73, 30.2, 3]
        ]],
        ['Jerusalem', [34.84, 31.18], [
          ['Jerusalem', 'Jerusalem', 35.22, 31.78, 55],
          ['Gaza', 'Gaza', 34.46, 31.5, 25],
          ['Jaffa', 'Tel Aviv-Yafo', 34.77, 32.05, 17, 1]
        ]],
        ['Mosul', [44.21, 36.02], [
          ['Mosul', 'Mosul', 43.13, 36.34, 61],
          ['Kirkuk', 'Kirkuk', 44.39, 35.47, 28],
          ['Sulaymaniyah', 'Sulaymaniyah', 45.43, 35.56, 15]
        ]],
        ['Baghdad', [43.19, 32.9], [
          ['Baghdad', 'Baghdad', 44.38, 33.34, 145],
          ['Karbala', 'Karbala', 44.02, 32.61, 50],
          ['Hilla', 'Hilla', 44.42, 32.48, 20]
        ]],
        ['Basra', [45.9, 30.39], [
          ['Basra', 'Basra', 47.8, 30.52, 40, 1],
          ['Amara', 'Amara', 47.15, 31.84, 10],
          ['Nasiriya', 'Nasiriya', 46.26, 31.05, 8]
        ]],
        ['Hasa and Qatar', [48.89, 26.16], [
          ['Hofuf', 'Hofuf', 49.59, 25.38, 25],
          ['Doha', 'Doha', 51.53, 25.28, 12, 1],
          ['Qatif', 'Qatif', 49.99, 26.55, 10, 1]
        ]],
        ['Hejaz', [38.2, 26.61], [
          ['Medina', 'Medina', 39.61, 24.47, 40],
          ['Wejh', 'Al-Wajh', 36.46, 26.24, 4, 1],
          ['Tabuk', 'Tabuk', 36.57, 28.39, 2]
        ]],
        ['Tripolitania', [12.15, 30.61], [
          ['Tripoli of Barbary', 'Tripoli', 13.19, 32.88, 35, 1],
          ['Misrata', 'Misrata', 15.09, 32.37, 9],
          ['Khoms', 'Khoms', 14.26, 32.65, 3, 1]
        ]],
        ['Cyrenaica', [22.07, 28.67], [
          ['Benghazi', 'Benghazi', 20.07, 32.12, 15, 1],
          ['Derna', 'Derna', 22.63, 32.74, 6, 1],
          ['Tobruk', 'Tobruk', 23.96, 32.08, 1, 1]
        ]],
        ['Fezzan', [14.73, 26.19], [
          ['Murzuk', 'Murzuq', 13.92, 25.92, 4],
          ['Ghat', 'Ghat', 10.18, 24.96, 3],
          ['Sabha', 'Sabha', 14.43, 27.04, 2]
        ]]
      ]
    },
    {
      id: 'egypt', name: 'Khedivate of Egypt', short: 'Egypt', colour: '#dc8f86', under: 'britain',
      capital: 'Cairo', at: [28.6, 28.6],
      provinces: [
        ['Cairo and the Delta', [31.36, 30.12], [
          ['Cairo', 'Cairo', 31.25, 30.05, 570],
          ['Tanta', 'Tanta', 31, 30.79, 57],
          ['Mansura', 'Mansura', 31.38, 31.04, 36]
        ]],
        ['Alexandria', [30.18, 30.63], [
          ['Alexandria', 'Alexandria', 29.92, 31.19, 320, 1],
          ['Damanhur', 'Damanhur', 30.47, 31.03, 32],
          ['Rosetta', 'Rashid', 30.42, 31.4, 14, 1]
        ]],
        ['Suez Canal', [32.3, 30.32], [
          ['Port Said', 'Port Said', 32.3, 31.25, 42, 1],
          ['Suez', 'Suez', 32.54, 29.98, 17, 1],
          ['Ismailia', 'Ismailia', 32.27, 30.6, 7]
        ]],
        ['Middle Egypt', [29.95, 28.6], [
          ['Assiut', 'Asyut', 31.18, 27.18, 42],
          ['Fayum', 'Faiyum', 30.84, 29.31, 31],
          ['Minya', 'Minya', 30.75, 28.1, 20]
        ]],
        ['Upper Egypt', [34.13, 23.55], [
          ['Qena', 'Qena', 32.72, 26.16, 24],
          ['Assuan', 'Aswan', 32.9, 24.09, 13],
          ['Luxor', 'Luxor', 32.64, 25.7, 10]
        ]],
        ['Sinai', [33.79, 29.73], [
          ['El Arish', 'El Arish', 33.8, 31.13, 4, 1],
          ['El Tor', 'El Tor', 33.63, 28.25, 1, 1],
          ['Nekhl', 'Nekhl', 33.75, 29.91, 1]
        ]],
        ['Western Desert', [29.29, 24.83], [
          ['Kharga', 'Kharga', 30.55, 25.45, 5],
          ['Siwa', 'Siwa', 25.52, 29.2, 5],
          ['Mersa Matruh', 'Mersa Matruh', 27.24, 31.35, 1, 1]
        ]]
      ]
    },
    {
      id: 'morocco', name: 'Sultanate of Morocco', short: 'Morocco', colour: '#a5683f',
      capital: 'Fez', at: [-6.43, 31.74],
      provinces: [
        ['Fez and the North', [-3.14, 33.74], [
          ['Fez', 'Fès', -5, 34.04, 90],
          ['Tangier', 'Tanger', -5.8, 35.77, 40, 1],
          ['Rabat', 'Rabat', -6.82, 34.01, 25, 1]
        ]],
        ['Meknes and Tafilalt', [-4.49, 31.84], [
          ['Meknes', 'Meknès', -5.55, 33.89, 50],
          ['Rissani', 'Rissani', -4.27, 31.28, 5],
          ['Azrou', 'Azrou', -5.22, 33.44, 2]
        ]],
        ['Marrakesh', [-7.84, 32.34], [
          ['Marrakesh', 'Marrakesh', -7.99, 31.63, 60],
          ['Casablanca', 'Casablanca', -7.6, 33.58, 21, 1],
          ['Mogador', 'Essaouira', -9.75, 31.51, 20, 1]
        ]],
        ['Sous and Draa', [-9.87, 28.12], [
          ['Taroudant', 'Taroudant', -8.88, 30.47, 8],
          ['Tiznit', 'Tiznit', -9.73, 29.7, 4],
          ['Agadir', 'Agadir', -9.58, 30.42, 1, 1]
        ]]
      ]
    },
    {
      id: 'russia', name: 'Russian Empire', short: 'Russia', colour: '#5f8f4e', great: true,
      capital: 'Saint Petersburg', at: [44, 54.3],
      provinces: [
        ['Saint Petersburg', [29.58, 58.13], [
          ['Saint Petersburg', 'Saint Petersburg', 30.31, 59.94, 1265, 1],
          ['Pskov', 'Pskov', 28.35, 57.81, 30],
          ['Novgorod', 'Veliky Novgorod', 31.28, 58.52, 26]
        ]],
        ['Southern Finland', [23.75, 61.23], [
          ['Helsingfors', 'Helsinki', 24.94, 60.17, 91, 1],
          ['Åbo', 'Turku', 22.27, 60.45, 38, 1],
          ['Tammerfors', 'Tampere', 23.79, 61.5, 36]
        ]],
        ['Vyborg and Karelia', [29.6, 62.09], [
          ['Vyborg', 'Vyborg', 28.75, 60.71, 31, 1],
          ['Kuopio', 'Kuopio', 27.68, 62.89, 11],
          ['Kotka', 'Kotka', 26.91, 60.5, 5, 1]
        ]],
        ['Ostrobothnia and Lapland', [23.43, 63.15], [
          ['Uleåborg', 'Oulu', 25.47, 65.01, 16, 1],
          ['Vasa', 'Vaasa', 21.62, 63.1, 15, 1],
          ['Jakobstad', 'Jakobstad', 22.68, 63.65, 5, 1]
        ]],
        ['Estonia', [26.49, 58.62], [
          ['Reval', 'Tallinn', 24.75, 59.43, 64, 1],
          ['Dorpat', 'Tartu', 26.72, 58.38, 42],
          ['Narva', 'Narva', 28.13, 59.39, 17, 1]
        ]],
        ['Livonia and Courland', [25.52, 57.04], [
          ['Riga', 'Riga', 24.11, 56.95, 282, 1],
          ['Libau', 'Liepāja', 21.05, 56.53, 65, 1],
          ['Mitau', 'Jelgava', 23.71, 56.65, 35]
        ]],
        ['Lithuania', [24.11, 55.1], [
          ['Vilna', 'Vilnius', 25.28, 54.69, 155],
          ['Kovno', 'Kaunas', 23.9, 54.9, 71],
          ['Shavli', 'Šiauliai', 23.32, 55.93, 16]
        ]],
        ['Grodno and Białystok', [25.24, 53.01], [
          ['Białystok', 'Białystok', 23.16, 53.13, 66],
          ['Grodno', 'Hrodna', 23.83, 53.68, 47],
          ['Brest-Litovsk', 'Brest', 23.69, 52.1, 46]
        ]],
        ['Minsk', [27.37, 53.83], [
          ['Minsk', 'Minsk', 27.56, 53.9, 91],
          ['Borisov', 'Barysaw', 28.49, 54.23, 15],
          ['Slutsk', 'Slutsk', 27.56, 53.03, 14]
        ]],
        ['Vitebsk and Mogilev', [29.84, 52.66], [
          ['Vitebsk', 'Vitebsk', 30.2, 55.19, 66],
          ['Mogilev', 'Mogilev', 30.34, 53.91, 43],
          ['Gomel', 'Gomel', 30.98, 52.43, 37]
        ]],
        ['Warsaw', [21.13, 52.47], [
          ['Warsaw', 'Warsaw', 21.01, 52.23, 684],
          ['Radom', 'Radom', 21.15, 51.4, 30],
          ['Płock', 'Płock', 19.71, 52.55, 27]
        ]],
        ['Łódź and Kalisz', [19.26, 51.5], [
          ['Łódź', 'Łódź', 19.47, 51.75, 315],
          ['Częstochowa', 'Częstochowa', 19.12, 50.8, 45],
          ['Kalisz', 'Kalisz', 18.11, 51.76, 25]
        ]],
        ['Lublin and Kielce', [22.82, 51.31], [
          ['Lublin', 'Lublin', 22.57, 51.25, 50],
          ['Kielce', 'Kielce', 20.63, 50.87, 23],
          ['Zamość', 'Zamość', 23.25, 50.72, 11]
        ]],
        ['Volhynia', [25.81, 50.97], [
          ['Zhitomir', 'Zhytomyr', 28.66, 50.26, 66],
          ['Rovno', 'Rivne', 26.25, 50.62, 25],
          ['Lutsk', 'Lutsk', 25.34, 50.76, 16]
        ]],
        ['Podolia', [28.45, 49.02], [
          ['Kamenets', 'Kamianets-Podilskyi', 26.58, 48.68, 36],
          ['Vinnitsa', 'Vinnytsia', 28.47, 49.23, 31],
          ['Proskurov', 'Khmelnytskyi', 26.99, 49.42, 23]
        ]],
        ['Kiev', [30.7, 49.74], [
          ['Kiev', 'Kyiv', 30.52, 50.45, 248],
          ['Uman', 'Uman', 30.22, 48.75, 31],
          ['Cherkassy', 'Cherkasy', 32.06, 49.43, 30]
        ]],
        ['Bessarabia', [29, 46.27], [
          ['Kishinev', 'Chișinău', 28.84, 47.01, 108],
          ['Bendery', 'Bender', 29.48, 46.82, 32],
          ['Akkerman', 'Bilhorod-Dnistrovskyi', 30.34, 46.19, 28, 1]
        ]],
        ['Kherson and Odessa', [30.63, 47.55], [
          ['Odessa', 'Odessa', 30.73, 46.48, 404, 1],
          ['Nikolaev', 'Mykolaiv', 32, 46.97, 92, 1],
          ['Kherson', 'Kherson', 32.62, 46.66, 59, 1]
        ]],
        ['Yekaterinoslav', [35.52, 47.73], [
          ['Yekaterinoslav', 'Dnipro', 35.04, 48.46, 113],
          ['Mariupol', 'Mariupol', 37.54, 47.1, 31, 1],
          ['Lugansk', 'Luhansk', 39.31, 48.57, 20]
        ]],
        ['Crimea', [34.19, 45.35], [
          ['Sevastopol', 'Sevastopol', 33.52, 44.59, 54, 1],
          ['Simferopol', 'Simferopol', 34.11, 44.96, 49],
          ['Kerch', 'Kerch', 36.47, 45.36, 33, 1]
        ]],
        ['Kharkov and Little Russia', [33.87, 50.11], [
          ['Kharkov', 'Kharkiv', 36.25, 49.99, 174],
          ['Poltava', 'Poltava', 34.54, 49.59, 54],
          ['Chernigov', 'Chernihiv', 31.29, 51.5, 28]
        ]],
        ['Moscow', [37.63, 55.82], [
          ['Moscow', 'Moscow', 37.62, 55.75, 1039],
          ['Serpukhov', 'Serpukhov', 37.41, 54.92, 24],
          ['Kolomna', 'Kolomna', 38.78, 55.08, 20]
        ]],
        ['Tver and Yaroslavl', [41.04, 56.93], [
          ['Yaroslavl', 'Yaroslavl', 39.87, 57.63, 71],
          ['Ivanovo-Voznesensk', 'Ivanovo', 40.97, 57, 54],
          ['Tver', 'Tver', 35.9, 56.86, 53]
        ]],
        ['Smolensk', [33.98, 54.31], [
          ['Smolensk', 'Smolensk', 32.04, 54.78, 47],
          ['Bryansk', 'Bryansk', 34.37, 53.25, 24],
          ['Vyazma', 'Vyazma', 34.3, 55.21, 16]
        ]],
        ['Tula and Orel', [37.71, 53.29], [
          ['Tula', 'Tula', 37.62, 54.19, 115],
          ['Orel', 'Orel', 36.06, 52.97, 70],
          ['Ryazan', 'Ryazan', 39.74, 54.62, 46]
        ]],
        ['Voronezh and Kursk', [40.01, 50.79], [
          ['Voronezh', 'Voronezh', 39.18, 51.67, 81],
          ['Kursk', 'Kursk', 36.19, 51.74, 76],
          ['Belgorod', 'Belgorod', 36.58, 50.61, 26]
        ]],
        ['Penza and Tambov', [41.9, 52.72], [
          ['Penza', 'Penza', 45, 53.2, 60],
          ['Tambov', 'Tambov', 41.44, 52.73, 48],
          ['Kozlov', 'Michurinsk', 40.49, 52.89, 40]
        ]],
        ['Nizhny Novgorod', [45.02, 55.86], [
          ['Nizhny Novgorod', 'Nizhny Novgorod', 44, 56.33, 90],
          ['Saransk', 'Saransk', 45.17, 54.18, 14],
          ['Arzamas', 'Arzamas', 43.84, 55.39, 10]
        ]],
        ['Kazan and Vyatka', [51.83, 57.84], [
          ['Kazan', 'Kazan', 49.12, 55.79, 130],
          ['Izhevsk', 'Izhevsk', 53.2, 56.85, 40],
          ['Vyatka', 'Kirov', 49.66, 58.6, 25]
        ]],
        ['Samara and Simbirsk', [50.54, 53.21], [
          ['Samara', 'Samara', 50.15, 53.2, 90],
          ['Simbirsk', 'Ulyanovsk', 48.39, 54.32, 42],
          ['Syzran', 'Syzran', 48.47, 53.16, 32]
        ]],
        ['Saratov', [44.59, 50.39], [
          ['Saratov', 'Saratov', 46.01, 51.54, 137],
          ['Tsaritsyn', 'Volgograd', 44.5, 48.71, 55],
          ['Kamyshin', 'Kamyshin', 45.4, 50.1, 16]
        ]],
        ['Astrakhan', [46, 46.69], [
          ['Astrakhan', 'Astrakhan', 48.03, 46.35, 113, 1],
          ['Cherny Yar', 'Cherny Yar', 46.11, 48.06, 5],
          ['Krasny Yar', 'Krasny Yar', 48.35, 46.53, 4]
        ]],
        ['Vologda and Archangel', [44.1, 62.15], [
          ['Vologda', 'Vologda', 39.88, 59.22, 28],
          ['Archangel', 'Arkhangelsk', 40.52, 64.52, 21, 1],
          ['Petrozavodsk', 'Petrozavodsk', 34.35, 61.78, 12]
        ]],
        ['Urals', [60.46, 58.81], [
          ['Perm', 'Perm', 56.25, 58.01, 45],
          ['Yekaterinburg', 'Yekaterinburg', 60.61, 56.84, 43],
          ['Chelyabinsk', 'Chelyabinsk', 61.4, 55.16, 20]
        ]],
        ['Orenburg and Ufa', [55.59, 53.16], [
          ['Orenburg', 'Orenburg', 55.1, 51.77, 72],
          ['Ufa', 'Ufa', 55.97, 54.74, 49],
          ['Orsk', 'Orsk', 58.57, 51.23, 14]
        ]],
        ['Western Siberia', [74.34, 59.54], [
          ['Omsk', 'Omsk', 73.37, 54.99, 37],
          ['Tyumen', 'Tyumen', 65.53, 57.15, 30],
          ['Tobolsk', 'Tobolsk', 68.25, 58.2, 20]
        ]],
        ['Don Host', [40.94, 47.57], [
          ['Rostov', 'Rostov-on-Don', 39.71, 47.24, 119, 1],
          ['Novocherkassk', 'Novocherkassk', 40.09, 47.42, 52],
          ['Taganrog', 'Taganrog', 38.9, 47.24, 51, 1]
        ]],
        ['Kuban', [39.58, 45.26], [
          ['Yekaterinodar', 'Krasnodar', 38.98, 45.04, 66],
          ['Maikop', 'Maykop', 40.1, 44.61, 34],
          ['Novorossiysk', 'Novorossiysk', 37.76, 44.72, 16, 1]
        ]],
        ['Terek and Stavropol', [43.85, 44.37], [
          ['Vladikavkaz', 'Vladikavkaz', 44.67, 43.04, 44],
          ['Stavropol', 'Stavropol', 41.97, 45.04, 42],
          ['Grozny', 'Grozny', 45.69, 43.32, 16]
        ]],
        ['Dagestan', [47.06, 42.45], [
          ['Derbent', 'Derbent', 48.29, 42.07, 15, 1],
          ['Petrovsk', 'Makhachkala', 47.49, 42.97, 10, 1],
          ['Temir-Khan-Shura', 'Buynaksk', 47.12, 42.82, 9]
        ]],
        ['Kutais and Batum', [42.3, 42.49], [
          ['Kutais', 'Kutaisi', 42.69, 42.27, 32],
          ['Batum', 'Batumi', 41.64, 41.62, 28, 1],
          ['Sukhum', 'Sokhumi', 41.02, 43.01, 8, 1]
        ]],
        ['Tiflis', [44.45, 41.94], [
          ['Tiflis', 'Tbilisi', 44.8, 41.7, 160],
          ['Akhaltsikhe', 'Akhaltsikhe', 42.99, 41.64, 15],
          ['Gori', 'Gori', 44.12, 41.98, 10]
        ]],
        ['Erivan and Kars', [44.18, 40.41], [
          ['Erivan', 'Yerevan', 44.51, 40.18, 29],
          ['Kars', 'Kars', 43.09, 40.6, 21],
          ['Nakhichevan', 'Nakhchivan', 45.41, 39.21, 9]
        ]],
        ['Baku and Elisavetpol', [48.46, 40.49], [
          ['Baku', 'Baku', 49.87, 40.38, 112, 1],
          ['Elisavetpol', 'Ganja', 46.36, 40.68, 34],
          ['Shusha', 'Shusha', 46.75, 39.76, 26]
        ]],
        ['Ural Steppe', [57.07, 48.1], [
          ['Uralsk', 'Oral', 51.37, 51.23, 37],
          ['Guryev', 'Atyrau', 51.88, 47.11, 9, 1],
          ['Aktyubinsk', 'Aqtobe', 57.17, 50.28, 3]
        ]],
        ['Turkestan', [72.93, 42.91], [
          ['Tashkent', 'Tashkent', 69.24, 41.31, 156],
          ['Kokand', 'Qo\'qon', 70.94, 40.53, 82],
          ['Samarkand', 'Samarkand', 66.97, 39.65, 55]
        ]],
        ['Akmolinsk Steppe', [72.09, 49.81], [
          ['Petropavlovsk', 'Petropavl', 69.14, 54.87, 20],
          ['Akmolinsk', 'Astana', 71.43, 51.17, 10],
          ['Kokchetav', 'Kokshetau', 69.39, 53.28, 5]
        ]],
        ['Transcaspia', [55.62, 39.65], [
          ['Askhabad', 'Ashgabat', 58.38, 37.95, 19],
          ['Merv', 'Mary', 61.83, 37.6, 9],
          ['Krasnovodsk', 'Türkmenbaşy', 52.97, 40.02, 6, 1]
        ]]
      ]
    },
    {
      id: 'persia', name: 'Sublime State of Persia', short: 'Persia', colour: '#7a6fb5',
      capital: 'Tehran', at: [54, 33],
      provinces: [
        ['Azerbaijan', [46.81, 37.89], [
          ['Tabriz', 'Tabriz', 46.29, 38.08, 200],
          ['Urmia', 'Urmia', 45.07, 37.55, 30],
          ['Ardabil', 'Ardabil', 48.29, 38.25, 15]
        ]],
        ['Gilan and Mazandaran', [55.27, 37.44], [
          ['Resht', 'Rasht', 49.59, 37.28, 40],
          ['Barfurush', 'Babol', 52.68, 36.55, 30],
          ['Astarabad', 'Gorgan', 54.44, 36.84, 10]
        ]],
        ['Tehran and Qazvin', [55.22, 35.56], [
          ['Tehran', 'Tehran', 51.42, 35.69, 210],
          ['Qazvin', 'Qazvin', 50, 36.27, 40],
          ['Qom', 'Qom', 50.88, 34.64, 25]
        ]],
        ['Kermanshah and Kurdistan', [47.21, 35.09], [
          ['Kermanshah', 'Kermanshah', 47.06, 34.31, 45],
          ['Hamadan', 'Hamadan', 48.52, 34.8, 40],
          ['Senneh', 'Sanandaj', 47, 35.31, 30]
        ]],
        ['Isfahan and Yazd', [54.41, 32.66], [
          ['Isfahan', 'Isfahan', 51.67, 32.65, 90],
          ['Yazd', 'Yazd', 54.37, 31.9, 50],
          ['Kashan', 'Kashan', 51.44, 33.98, 30]
        ]],
        ['Arabistan', [48.92, 31.67], [
          ['Shushtar', 'Shushtar', 48.86, 32.05, 20],
          ['Dizful', 'Dezful', 48.41, 32.38, 15],
          ['Mohammerah', 'Khorramshahr', 48.19, 30.44, 5, 1]
        ]],
        ['Fars', [52.57, 29.37], [
          ['Shiraz', 'Shiraz', 52.53, 29.61, 50],
          ['Bushire', 'Bushehr', 50.84, 28.97, 15, 1],
          ['Bandar Abbas', 'Bandar Abbas', 56.27, 27.21, 8, 1]
        ]],
        ['Khorasan', [59.28, 35.37], [
          ['Meshed', 'Mashhad', 59.57, 36.32, 70],
          ['Sabzevar', 'Sabzevar', 57.68, 36.21, 18],
          ['Nishapur', 'Neyshabur', 58.8, 36.21, 12]
        ]],
        ['Kerman and Baluchistan', [59.26, 28.57], [
          ['Kerman', 'Kerman', 57.08, 30.28, 50],
          ['Bam', 'Bam', 58.36, 29.11, 10],
          ['Sirjan', 'Sirjan', 55.68, 29.45, 6]
        ]]
      ]
    },
    {
      id: 'kuwait', name: 'Sheikhdom of Kuwait', short: 'Kuwait', colour: '#e6a59c', under: 'britain',
      capital: 'Kuwait', at: [47.29, 29.38],
      provinces: [
        ['Kuwait', [47.29, 29.38], [
          ['Kuwait', 'Kuwait', 47.99, 29.37, 35, 1],
          ['Jahra', 'Jahra', 47.68, 29.34, 2],
          ['Fahaheel', 'Fahaheel', 48.12, 29.08, 1, 1]
        ]]
      ]
    }
  ];

  // Lands that no nation here governs
  const beyond = [
    ['Sahara', 3.5, 26.5], ['Jabal Shammar', 41.6, 28.0], ['Nejd', 46.2, 25.4], ['Khiva and Bukhara', 62.2, 41.6],
    ['Afghanistan', 63.5, 33.5], ['Trucial Coast', 54.4, 23.8]
  ];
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

  Object.assign(window.CONTENT, { nations, beyond, seas, rivers });
})();

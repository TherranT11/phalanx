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
        ['London and the East', [-0.34, 51.55], [
          ['London', 'London', -0.13, 51.51, 6500, 1],
          ['Portsmouth', 'Portsmouth', -1.07, 50.8, 188, 1],
          ['Norwich', 'Norwich', 1.3, 52.63, 112]
        ]],
        ['West Country and Wales', [-3.64, 52.12], [
          ['Bristol', 'Bristol', -2.6, 51.46, 329, 1],
          ['Cardiff', 'Cardiff', -3.18, 51.48, 164, 1],
          ['Plymouth', 'Plymouth', -4.14, 50.4, 108, 1]
        ]],
        ['Midlands', [-1.66, 52.7], [
          ['Birmingham', 'Birmingham', -1.9, 52.48, 522],
          ['Nottingham', 'Nottingham', -1.15, 52.95, 240],
          ['Leicester', 'Leicester', -1.13, 52.64, 212]
        ]],
        ['Northern England', [-1.99, 54.35], [
          ['Liverpool', 'Liverpool', -2.97, 53.42, 685, 1],
          ['Manchester', 'Manchester', -2.24, 53.48, 544, 1],
          ['Leeds', 'Leeds', -1.55, 53.8, 429]
        ]],
        ['Scotland', [-4.23, 56.74], [
          ['Glasgow', 'Glasgow', -4.26, 55.87, 762, 1],
          ['Edinburgh', 'Edinburgh', -3.2, 55.95, 317, 1],
          ['Aberdeen', 'Aberdeen', -2.1, 57.14, 154, 1]
        ]],
        ['Ulster and Connacht', [-7.23, 54.43], [
          ['Belfast', 'Belfast', -5.93, 54.58, 349, 1],
          ['Londonderry', 'Derry', -7.31, 55, 40, 1],
          ['Galway', 'Galway', -9.05, 53.3, 13, 1]
        ]],
        ['Leinster and Munster', [-7.22, 53.02], [
          ['Dublin', 'Dublin', -6.25, 53.33, 290, 1],
          ['Cork', 'Cork', -8.47, 51.9, 76, 1],
          ['Limerick', 'Limerick', -8.63, 52.66, 38, 1]
        ]],
        ['Mediterranean Possessions', [33.18, 35.02], [
          ['Valletta', 'Valletta', 14.51, 35.89, 40, 1],
          ['Gibraltar', 'Gibraltar', -5.35, 36.17, 27, 1],
          ['Nicosia', 'Nicosia', 33.36, 35.18, 15]
        ]]
      ]
    },
    {
      id: 'france', name: 'French Republic', short: 'France', colour: '#3f67b0', great: true,
      capital: 'Paris', at: [2.53, 46.68],
      provinces: [
        ['Île-de-France and the Loire', [2.15, 48.44], [
          ['Paris', 'Paris', 2.35, 48.85, 2714],
          ['Angers', 'Angers', -0.55, 47.47, 82],
          ['Orléans', 'Orléans', 1.9, 47.9, 67]
        ]],
        ['Normandy and Brittany', [-1.87, 47.92], [
          ['Nantes', 'Nantes', -1.55, 47.22, 133, 1],
          ['Rouen', 'Rouen', 1.1, 49.44, 116, 1],
          ['Brest', 'Brest', -4.48, 48.4, 84, 1]
        ]],
        ['Flanders and Lorraine', [4.81, 48.89], [
          ['Lille', 'Lille', 3.06, 50.63, 211],
          ['Reims', 'Reims', 4.03, 49.25, 108],
          ['Nancy', 'Nancy', 6.18, 48.68, 103]
        ]],
        ['Burgundy and the Rhône', [5, 46.6], [
          ['Lyon', 'Lyon', 4.85, 45.75, 459],
          ['Saint-Étienne', 'Saint-Étienne', 4.39, 45.43, 147],
          ['Dijon', 'Dijon', 5.02, 47.32, 71]
        ]],
        ['Poitou and Auvergne', [2.17, 46.1], [
          ['Limoges', 'Limoges', 1.26, 45.83, 84],
          ['Clermont-Ferrand', 'Clermont-Ferrand', 3.09, 45.78, 53],
          ['Poitiers', 'Poitiers', 0.33, 46.58, 40]
        ]],
        ['Gascony and Languedoc', [0.64, 44.08], [
          ['Bordeaux', 'Bordeaux', -0.58, 44.84, 257, 1],
          ['Toulouse', 'Toulouse', 1.44, 43.6, 150],
          ['Nîmes', 'Nîmes', 4.35, 43.83, 81]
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
        ['Algiers and Oran', [-0.16, 34.27], [
          ['Algiers', 'Alger', 3.06, 36.76, 138, 1],
          ['Oran', 'Oran', -0.64, 35.69, 88, 1],
          ['Tlemcen', 'Tlemcen', -1.31, 34.88, 35]
        ]],
        ['Constantine and the Sahara', [6.52, 31.15], [
          ['Constantine', 'Constantine', 6.61, 36.37, 48],
          ['Bône', 'Annaba', 7.75, 36.9, 37, 1],
          ['Ghardaïa', 'Ghardaïa', 3.67, 32.49, 10]
        ]]
      ]
    },
    {
      id: 'tunisia', name: 'Regency of Tunis', short: 'Tunisia', colour: '#8fb2e6', under: 'france',
      capital: 'Tunis', at: [9.57, 35.34],
      provinces: [
        ['Tunisia', [9.57, 35.33], [
          ['Tunis', 'Tunis', 10.17, 36.82, 170, 1],
          ['Sfax', 'Sfax', 10.76, 34.74, 40, 1],
          ['Kairouan', 'Kairouan', 10.1, 35.68, 22]
        ]]
      ]
    },
    {
      id: 'spain', name: 'Kingdom of Spain', short: 'Spain', colour: '#d9a520',
      capital: 'Madrid', at: [-3.47, 39.99],
      provinces: [
        ['Castile', [-3.9, 41.2], [
          ['Madrid', 'Madrid', -3.7, 40.42, 540],
          ['Valladolid', 'Valladolid', -4.72, 41.66, 69],
          ['Santander', 'Santander', -3.84, 43.48, 55, 1]
        ]],
        ['Galicia and Asturias', [-7.77, 42.73], [
          ['Oviedo', 'Oviedo', -5.84, 43.36, 48],
          ['Gijón', 'Gijón', -5.66, 43.54, 47, 1],
          ['La Coruña', 'A Coruña', -8.39, 43.37, 44, 1]
        ]],
        ['Aragon and the Basques', [-0.73, 41.7], [
          ['Zaragoza', 'Zaragoza', -0.88, 41.66, 99],
          ['Bilbao', 'Bilbao', -2.93, 43.26, 83, 1],
          ['San Sebastián', 'Donostia/San Sebastián', -1.97, 43.31, 38, 1]
        ]],
        ['Catalonia and the Balearics', [1.29, 41.8], [
          ['Barcelona', 'Barcelona', 2.16, 41.39, 533, 1],
          ['Palma', 'Palma', 2.65, 39.57, 64, 1],
          ['Tarragona', 'Tarragona', 1.25, 41.13, 23, 1]
        ]],
        ['Valencia and Murcia', [-1.2, 38.03], [
          ['Valencia', 'Valencia', -0.38, 39.47, 214, 1],
          ['Murcia', 'Murcia', -1.13, 37.99, 112],
          ['Cartagena', 'Cartagena', -0.99, 37.61, 100, 1]
        ]],
        ['Andalusia and Extremadura', [-5.25, 37.56], [
          ['Seville', 'Sevilla', -5.97, 37.38, 148, 1],
          ['Málaga', 'Málaga', -4.42, 36.73, 130, 1],
          ['Granada', 'Granada', -3.61, 37.19, 76]
        ]]
      ]
    },
    {
      id: 'portugal', name: 'Kingdom of Portugal', short: 'Portugal', colour: '#2f8a6b',
      capital: 'Lisbon', at: [-7.71, 40.72],
      provinces: [
        ['Northern Portugal', [-7.72, 40.7], [
          ['Porto', 'Porto', -8.61, 41.15, 168, 1],
          ['Braga', 'Braga', -8.42, 41.55, 24],
          ['Coimbra', 'Coimbra', -8.42, 40.21, 18]
        ]],
        ['Lisbon and the South', [-8.01, 38.85], [
          ['Lisbon', 'Lisbon', -9.13, 38.73, 356, 1],
          ['Setúbal', 'Setúbal', -8.89, 38.53, 22, 1],
          ['Évora', 'Évora', -7.9, 38.57, 16]
        ]]
      ]
    },
    {
      id: 'belgium', name: 'Kingdom of Belgium', short: 'Belgium', colour: '#e6c84e',
      capital: 'Brussels', at: [4.73, 50.79],
      provinces: [
        ['Flanders and Antwerp', [3.19, 51.05], [
          ['Antwerp', 'Antwerpen', 4.4, 51.22, 273, 1],
          ['Ghent', 'Gent', 3.72, 51.05, 160, 1],
          ['Bruges', 'Brugge', 3.22, 51.21, 51]
        ]],
        ['Brabant and Wallonia', [5.36, 50.23], [
          ['Brussels', 'Brussels', 4.35, 50.85, 600],
          ['Liège', 'Liège', 5.57, 50.63, 158],
          ['Namur', 'Namur', 4.87, 50.47, 32]
        ]]
      ]
    },
    {
      id: 'netherlands', name: 'Kingdom of the Netherlands', short: 'Netherlands', colour: '#dd7a24',
      capital: 'Amsterdam', at: [6.28, 52.89],
      provinces: [
        ['Holland and Zeeland', [4.75, 52.13], [
          ['Amsterdam', 'Amsterdam', 4.89, 52.37, 511, 1],
          ['Rotterdam', 'Rotterdam', 4.48, 51.92, 319, 1],
          ['The Hague', 'The Hague', 4.3, 52.08, 206]
        ]],
        ['Friesland and Brabant', [6.26, 52.9], [
          ['Groningen', 'Groningen', 6.57, 53.22, 67, 1],
          ['Arnhem', 'Arnhem', 5.91, 51.98, 57],
          ['Maastricht', 'Maastricht', 5.69, 50.84, 34]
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
        ['East and West Prussia', [20.53, 54.1], [
          ['Königsberg', 'Kaliningrad', 20.51, 54.71, 189, 1],
          ['Danzig', 'Gdańsk', 18.65, 54.35, 141, 1],
          ['Tilsit', 'Sovetsk', 21.88, 55.08, 35]
        ]],
        ['Posen', [16.87, 52.44], [
          ['Posen', 'Poznań', 16.93, 52.41, 117],
          ['Bromberg', 'Bydgoszcz', 18.01, 53.12, 52],
          ['Gnesen', 'Gniezno', 17.58, 52.53, 22]
        ]],
        ['Pomerania and Mecklenburg', [15.5, 53.57], [
          ['Stettin', 'Szczecin', 14.55, 53.43, 211, 1],
          ['Rostock', 'Rostock', 12.14, 54.09, 55, 1],
          ['Schwerin', 'Schwerin', 11.41, 53.63, 39]
        ]],
        ['Silesia', [17.14, 50.96], [
          ['Breslau', 'Wrocław', 17.03, 51.1, 423],
          ['Görlitz', 'Görlitz', 14.98, 51.15, 81],
          ['Gleiwitz', 'Gliwice', 18.68, 50.3, 52]
        ]],
        ['Brandenburg', [13.45, 52.54], [
          ['Berlin', 'Berlin', 13.41, 52.52, 1889],
          ['Frankfurt an der Oder', 'Frankfurt (Oder)', 14.54, 52.34, 62],
          ['Potsdam', 'Potsdam', 13.07, 52.4, 60]
        ]],
        ['Hanover and Magdeburg', [10.15, 52.48], [
          ['Hanover', 'Hanover', 9.73, 52.37, 236],
          ['Magdeburg', 'Magdeburg', 11.63, 52.13, 230],
          ['Bremen', 'Bremen', 8.81, 53.08, 163, 1]
        ]],
        ['Saxony and Thuringia', [12.81, 50.99], [
          ['Dresden', 'Dresden', 13.74, 51.05, 396],
          ['Leipzig', 'Leipzig', 12.37, 51.34, 456],
          ['Chemnitz', 'Chemnitz', 12.93, 50.84, 207]
        ]],
        ['Hamburg and Schleswig-Holstein', [10.28, 53.88], [
          ['Hamburg', 'Hamburg', 10.02, 53.58, 706, 1],
          ['Kiel', 'Kiel', 10.12, 54.32, 108, 1],
          ['Flensburg', 'Flensburg', 9.44, 54.78, 49, 1]
        ]],
        ['Rhineland and Westphalia', [7.13, 51], [
          ['Cologne', 'Köln', 6.95, 50.94, 372],
          ['Düsseldorf', 'Düsseldorf', 6.78, 51.22, 214],
          ['Dortmund', 'Dortmund', 7.47, 51.51, 143]
        ]],
        ['Hesse and the Palatinate', [9.26, 50.79], [
          ['Frankfurt', 'Frankfurt am Main', 8.68, 50.13, 289],
          ['Kassel', 'Kassel', 9.5, 51.32, 106],
          ['Darmstadt', 'Darmstadt', 8.65, 49.87, 72]
        ]],
        ['Alsace-Lorraine', [7.45, 48.71], [
          ['Strassburg', 'Strasbourg', 7.75, 48.58, 151],
          ['Mülhausen', 'Mulhouse', 7.33, 47.75, 89],
          ['Metz', 'Metz', 6.17, 49.12, 58]
        ]],
        ['Baden and Württemberg', [9.14, 48.62], [
          ['Stuttgart', 'Stuttgart', 9.18, 48.78, 177],
          ['Karlsruhe', 'Karlsruhe', 8.4, 49.01, 97],
          ['Freiburg', 'Freiburg im Breisgau', 7.85, 48, 62]
        ]],
        ['Bavaria', [11.66, 48.77], [
          ['Munich', 'München', 11.58, 48.14, 500],
          ['Nuremberg', 'Nürnberg', 11.08, 49.45, 261],
          ['Augsburg', 'Augsburg', 10.9, 48.37, 89]
        ]]
      ]
    },
    {
      id: 'austria', name: 'Austria-Hungary', short: 'Austria-Hungary', colour: '#efe4c0', great: true,
      capital: 'Vienna', at: [21.23, 47.54],
      provinces: [
        ['Austria and Tyrol', [11.23, 46.73], [
          ['Vienna', 'Vienna', 16.37, 48.21, 1675],
          ['Linz', 'Linz', 14.29, 48.31, 59],
          ['Innsbruck', 'Innsbruck', 11.39, 47.26, 27]
        ]],
        ['Styria and the Littoral', [14.8, 46.72], [
          ['Trieste', 'Trieste', 13.79, 45.64, 178, 1],
          ['Graz', 'Graz', 15.45, 47.07, 138],
          ['Laibach', 'Ljubljana', 14.51, 46.05, 37]
        ]],
        ['Bohemia and Moravia', [14.28, 49.78], [
          ['Prague', 'Prague', 14.42, 50.09, 202],
          ['Brünn', 'Brno', 16.61, 49.2, 109],
          ['Pilsen', 'Plzeň', 13.38, 49.75, 68]
        ]],
        ['Galicia and Bukovina', [25.21, 48.94], [
          ['Lemberg', 'Lviv', 24.02, 49.84, 160],
          ['Kraków', 'Kraków', 19.94, 50.06, 91],
          ['Czernowitz', 'Chernivtsi', 25.94, 48.29, 68]
        ]],
        ['Bosnia and Dalmatia', [17.93, 44], [
          ['Sarajevo', 'Sarajevo', 18.36, 43.85, 38],
          ['Zara', 'Zadar', 15.25, 44.13, 32, 1],
          ['Spalato', 'Split', 16.49, 43.53, 27, 1]
        ]],
        ['Croatia-Slavonia', [16.25, 45.75], [
          ['Zagreb', 'Zagreb', 15.98, 45.81, 61],
          ['Fiume', 'Rijeka', 14.41, 45.34, 39, 1],
          ['Osijek', 'Osijek', 18.69, 45.55, 25]
        ]],
        ['Central and Western Hungary', [17.01, 47.38], [
          ['Budapest', 'Budapest', 19.04, 47.5, 733],
          ['Pécs', 'Pécs', 18.23, 46.08, 43],
          ['Székesfehérvár', 'Székesfehérvár', 18.41, 47.19, 32]
        ]],
        ['Great Plain and Banat', [21.11, 46.13], [
          ['Szeged', 'Szeged', 20.15, 46.25, 103],
          ['Debrecen', 'Debrecen', 21.63, 47.53, 75],
          ['Temesvár', 'Timișoara', 21.23, 45.75, 59]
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
        ['Bern and Romandy', [7.41, 46.54], [
          ['Bern', 'Bern', 7.45, 46.95, 64],
          ['Geneva', 'Genève', 6.14, 46.18, 105],
          ['Lausanne', 'Lausanne', 6.64, 46.53, 47]
        ]],
        ['Zürich and the East', [8.92, 47.06], [
          ['Zürich', 'Zürich', 8.55, 47.37, 151],
          ['Basel', 'Basel', 7.57, 47.56, 109],
          ['St. Gallen', 'Sankt Gallen', 9.37, 47.42, 33]
        ]]
      ]
    },
    {
      id: 'italy', name: 'Kingdom of Italy', short: 'Italy', colour: '#7fb04a', great: true,
      capital: 'Rome', at: [11.13, 44.57],
      provinces: [
        ['Piedmont and Liguria', [7.8, 44.94], [
          ['Turin', 'Turin', 7.69, 45.07, 330],
          ['Genoa', 'Genoa', 8.92, 44.43, 235, 1],
          ['Alessandria', 'Alessandria', 8.61, 44.91, 72]
        ]],
        ['Lombardy and Venetia', [9.74, 45.7], [
          ['Milan', 'Milan', 9.19, 45.46, 490],
          ['Venice', 'Venice', 12.28, 45.49, 152, 1],
          ['Padua', 'Padova', 11.89, 45.41, 82]
        ]],
        ['Tuscany and Emilia', [11.23, 43.98], [
          ['Florence', 'Florence', 11.25, 43.78, 206],
          ['Bologna', 'Bologna', 11.34, 44.49, 152],
          ['Leghorn', 'Livorno', 10.33, 43.55, 98, 1]
        ]],
        ['Central Italy', [12.94, 42.57], [
          ['Rome', 'Rome', 12.51, 41.89, 463],
          ['Perugia', 'Perugia', 12.39, 43.11, 61],
          ['Ancona', 'Ancona', 13.5, 43.59, 57, 1]
        ]],
        ['Southern Italy', [15.62, 40.82], [
          ['Naples', 'Naples', 14.26, 40.86, 564, 1],
          ['Bari', 'Bari', 16.86, 41.11, 78, 1],
          ['Taranto', 'Taranto', 17.26, 40.42, 60, 1]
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
        ['Danish Islands', [11.49, 55.5], [
          ['Copenhagen', 'Copenhagen', 12.55, 55.69, 401, 1],
          ['Odense', 'Odense', 10.39, 55.4, 40],
          ['Helsingør', 'Helsingør', 12.59, 56.03, 14, 1]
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
        ['Svealand and Norrland', [14.95, 62.07], [
          ['Stockholm', 'Stockholm', 18.06, 59.33, 300, 1],
          ['Gävle', 'Gävle', 17.14, 60.67, 30, 1],
          ['Uppsala', 'Uppsala', 17.64, 59.86, 23]
        ]],
        ['Götaland', [15.32, 57.32], [
          ['Gothenburg', 'Göteborg', 11.97, 57.71, 130, 1],
          ['Malmö', 'Malmö', 13.02, 55.6, 61, 1],
          ['Norrköping', 'Norrköping', 16.18, 58.59, 41, 1]
        ]],
        ['Southern Norway', [9.16, 60.81], [
          ['Kristiania', 'Oslo', 10.75, 59.91, 228, 1],
          ['Bergen', 'Bergen', 5.32, 60.39, 72, 1],
          ['Stavanger', 'Stavanger', 5.69, 58.97, 30, 1]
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
        ['Wallachia and Dobruja', [24.73, 44.67], [
          ['Bucharest', 'Bucharest', 26.11, 44.43, 276],
          ['Brăila', 'Brăila', 27.98, 45.27, 56, 1],
          ['Craiova', 'Craiova', 23.8, 44.32, 45]
        ]],
        ['Moldavia', [27.25, 46.46], [
          ['Iași', 'Iași', 27.6, 47.17, 78],
          ['Galați', 'Galați', 28.05, 45.45, 62, 1],
          ['Botoșani', 'Botoșani', 26.67, 47.75, 32]
        ]]
      ]
    },
    {
      id: 'serbia', name: 'Kingdom of Serbia', short: 'Serbia', colour: '#c65b84',
      capital: 'Belgrade', at: [21.48, 43.85],
      provinces: [
        ['Belgrade and Šumadija', [20.7, 43.96], [
          ['Belgrade', 'Belgrade', 20.47, 44.8, 70, 1],
          ['Kragujevac', 'Kragujevac', 20.92, 44.02, 15],
          ['Šabac', 'Šabac', 19.69, 44.75, 13]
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
        ['Montenegro', [19.14, 42.71], [
          ['Cetinje', 'Cetinje', 18.91, 42.39, 3],
          ['Podgorica', 'Podgorica', 19.26, 42.44, 10],
          ['Nikšić', 'Nikšić', 18.94, 42.77, 3]
        ]]
      ]
    },
    {
      id: 'bulgaria', name: 'Principality of Bulgaria', short: 'Bulgaria', colour: '#4b9c76',
      capital: 'Sofia', at: [26.56, 43.02],
      provinces: [
        ['Northern Bulgaria', [23.63, 43.18], [
          ['Sofia', 'Sofia', 23.32, 42.7, 68],
          ['Varna', 'Varna', 27.92, 43.22, 35, 1],
          ['Ruse', 'Ruse', 25.97, 43.86, 33, 1]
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
        ['Attica and Thessaly', [22.13, 39.26], [
          ['Athens', 'Athens', 23.73, 37.98, 111],
          ['Piraeus', 'Piraeus', 23.65, 37.96, 50, 1],
          ['Volos', 'Volos', 22.94, 39.38, 19, 1]
        ]],
        ['Peloponnese and the Ionian Islands', [22.17, 37.63], [
          ['Patras', 'Patras', 21.75, 38.24, 38, 1],
          ['Corfu', 'Kerkyra', 19.89, 39.61, 18, 1],
          ['Kalamata', 'Kalamata', 22.11, 37.04, 14, 1]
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
        ['Constantinople and Bursa', [29.85, 39.8], [
          ['Constantinople', 'Istanbul', 28.96, 41.03, 1000, 1],
          ['Bursa', 'Bursa', 29.08, 40.19, 76],
          ['Izmit', 'İzmit', 29.94, 40.77, 25, 1]
        ]],
        ['Adrianople', [26.96, 41.35], [
          ['Adrianople', 'Edirne', 26.56, 41.68, 80],
          ['Rodosto', 'Tekirdağ', 27.5, 41, 20, 1],
          ['Dedeagach', 'Alexandroupoli', 25.88, 40.87, 5, 1]
        ]],
        ['Macedonia', [21.72, 40.7], [
          ['Salonica', 'Thessaloniki', 22.94, 40.64, 120, 1],
          ['Monastir', 'Bitola', 21.33, 41.03, 45],
          ['Serres', 'Serres', 23.55, 41.08, 30]
        ]],
        ['Albania and Kosovo', [20.63, 42.4], [
          ['Üsküb', 'Skopje', 21.43, 42, 32],
          ['Scutari', 'Shkodër', 19.51, 42.07, 30],
          ['Janina', 'Ioannina', 20.85, 39.66, 20]
        ]],
        ['Smyrna and the Islands', [28.28, 38.07], [
          ['Smyrna', 'İzmir', 27.14, 38.41, 200, 1],
          ['Aidin', 'Aydın', 27.84, 37.85, 36],
          ['Mytilene', 'Mytilini', 26.54, 39.1, 15, 1]
        ]],
        ['Angora and Kastamonu', [33.6, 40.56], [
          ['Angora', 'Ankara', 32.85, 39.92, 32],
          ['Kastamonu', 'Kastamonu', 33.78, 41.38, 16],
          ['Yozgat', 'Yozgat', 34.8, 39.82, 15]
        ]],
        ['Adana and Konya', [32.97, 37.4], [
          ['Adana', 'Adana', 35.33, 37, 45],
          ['Konya', 'Konya', 32.48, 37.87, 44],
          ['Adalia', 'Antalya', 30.7, 36.91, 25, 1]
        ]],
        ['Sivas and Trebizond', [37.24, 40.01], [
          ['Sivas', 'Sivas', 37.02, 39.75, 43],
          ['Trebizond', 'Trabzon', 39.73, 41, 35, 1],
          ['Tokat', 'Tokat', 36.55, 40.31, 30]
        ]],
        ['Erzurum and Van', [41.89, 39.36], [
          ['Erzurum', 'Erzurum', 41.28, 39.91, 39],
          ['Bitlis', 'Bitlis', 42.11, 38.4, 39],
          ['Van', 'Van', 43.38, 38.49, 30]
        ]],
        ['Mosul and Diyarbekir', [44.21, 36.01], [
          ['Mosul', 'Mosul', 43.13, 36.34, 61],
          ['Diyarbekir', 'Diyarbakır', 40.22, 37.91, 38],
          ['Malatya', 'Malatya', 38.32, 38.35, 30]
        ]],
        ['Aleppo and Zor', [39.1, 36.49], [
          ['Aleppo', 'Aleppo', 37.16, 36.2, 110],
          ['Urfa', 'Şanlıurfa', 38.79, 37.16, 55],
          ['Aintab', 'Gaziantep', 37.38, 37.06, 45]
        ]],
        ['Syria and Lebanon', [37.64, 34.19], [
          ['Damascus', 'Damascus', 36.3, 33.51, 150],
          ['Beirut', 'Beirut', 35.51, 33.88, 120, 1],
          ['Hama', 'Hama', 36.75, 35.13, 45]
        ]],
        ['Jerusalem and Kerak', [35.8, 30.2], [
          ['Jerusalem', 'Jerusalem', 35.22, 31.78, 55],
          ['Gaza', 'Gaza', 34.46, 31.5, 25],
          ['Salt', 'As-Salt', 35.73, 32.04, 12]
        ]],
        ['Baghdad and Basra', [43.66, 32.63], [
          ['Baghdad', 'Baghdad', 44.38, 33.34, 145],
          ['Karbala', 'Karbala', 44.02, 32.61, 50],
          ['Basra', 'Basra', 47.8, 30.52, 40, 1]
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
        ['Tripolitania and Fezzan', [14.44, 27.37], [
          ['Tripoli of Barbary', 'Tripoli', 13.19, 32.88, 35, 1],
          ['Misrata', 'Misrata', 15.09, 32.37, 9],
          ['Murzuk', 'Murzuq', 13.92, 25.92, 4]
        ]],
        ['Cyrenaica', [22.07, 28.67], [
          ['Benghazi', 'Benghazi', 20.07, 32.12, 15, 1],
          ['Derna', 'Derna', 22.63, 32.74, 6, 1],
          ['Tobruk', 'Tobruk', 23.96, 32.08, 1, 1]
        ]]
      ]
    },
    {
      id: 'egypt', name: 'Khedivate of Egypt', short: 'Egypt', colour: '#dc8f86', under: 'britain',
      capital: 'Cairo', at: [28.6, 28.6],
      provinces: [
        ['Lower Egypt', [30.92, 30.57], [
          ['Cairo', 'Cairo', 31.25, 30.05, 570],
          ['Alexandria', 'Alexandria', 29.92, 31.19, 320, 1],
          ['Tanta', 'Tanta', 31, 30.79, 57]
        ]],
        ['Suez and Sinai', [33.68, 29.9], [
          ['Port Said', 'Port Said', 32.3, 31.25, 42, 1],
          ['Suez', 'Suez', 32.54, 29.98, 17, 1],
          ['El Arish', 'El Arish', 33.8, 31.13, 4, 1]
        ]],
        ['Upper Egypt', [28.85, 25.88], [
          ['Assiut', 'Asyut', 31.18, 27.18, 42],
          ['Fayum', 'Faiyum', 30.84, 29.31, 31],
          ['Qena', 'Qena', 32.72, 26.16, 24]
        ]]
      ]
    },
    {
      id: 'morocco', name: 'Sultanate of Morocco', short: 'Morocco', colour: '#a5683f',
      capital: 'Fez', at: [-6.43, 31.74],
      provinces: [
        ['Fez and Meknes', [-3.98, 33.45], [
          ['Fez', 'Fès', -5, 34.04, 90],
          ['Meknes', 'Meknès', -5.55, 33.89, 50],
          ['Tangier', 'Tanger', -5.8, 35.77, 40, 1]
        ]],
        ['Marrakesh and Sous', [-7.61, 31.33], [
          ['Marrakesh', 'Marrakesh', -7.99, 31.63, 60],
          ['Casablanca', 'Casablanca', -7.6, 33.58, 21, 1],
          ['Mogador', 'Essaouira', -9.75, 31.51, 20, 1]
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
        ['Finland', [27.54, 62.82], [
          ['Helsingfors', 'Helsinki', 24.94, 60.17, 91, 1],
          ['Åbo', 'Turku', 22.27, 60.45, 38, 1],
          ['Tammerfors', 'Tampere', 23.79, 61.5, 36]
        ]],
        ['Baltic Provinces', [26, 58.17], [
          ['Riga', 'Riga', 24.11, 56.95, 282, 1],
          ['Libau', 'Liepāja', 21.05, 56.53, 65, 1],
          ['Reval', 'Tallinn', 24.75, 59.43, 64, 1]
        ]],
        ['Lithuania and Grodno', [24.39, 53.65], [
          ['Vilna', 'Vilnius', 25.28, 54.69, 155],
          ['Kovno', 'Kaunas', 23.9, 54.9, 71],
          ['Białystok', 'Białystok', 23.16, 53.13, 66]
        ]],
        ['White Russia', [29, 53.69], [
          ['Minsk', 'Minsk', 27.56, 53.9, 91],
          ['Vitebsk', 'Vitebsk', 30.2, 55.19, 66],
          ['Mogilev', 'Mogilev', 30.34, 53.91, 43]
        ]],
        ['Poland', [20.06, 51.65], [
          ['Warsaw', 'Warsaw', 21.01, 52.23, 684],
          ['Łódź', 'Łódź', 19.47, 51.75, 315],
          ['Lublin', 'Lublin', 22.57, 51.25, 50]
        ]],
        ['Volhynia and Podolia', [27.96, 49.99], [
          ['Zhitomir', 'Zhytomyr', 28.66, 50.26, 66],
          ['Kamenets', 'Kamianets-Podilskyi', 26.58, 48.68, 36],
          ['Vinnitsa', 'Vinnytsia', 28.47, 49.23, 31]
        ]],
        ['Kiev and Kharkov', [31.92, 50.54], [
          ['Kiev', 'Kyiv', 30.52, 50.45, 248],
          ['Kharkov', 'Kharkiv', 36.25, 49.99, 174],
          ['Poltava', 'Poltava', 34.54, 49.59, 54]
        ]],
        ['Kherson and Bessarabia', [29.36, 46.94], [
          ['Odessa', 'Odessa', 30.73, 46.48, 404, 1],
          ['Kishinev', 'Chișinău', 28.84, 47.01, 108],
          ['Nikolaev', 'Mykolaiv', 32, 46.97, 92, 1]
        ]],
        ['Yekaterinoslav and Crimea', [35.52, 47.73], [
          ['Yekaterinoslav', 'Dnipro', 35.04, 48.46, 113],
          ['Sevastopol', 'Sevastopol', 33.52, 44.59, 54, 1],
          ['Simferopol', 'Simferopol', 34.11, 44.96, 49]
        ]],
        ['Moscow and Yaroslavl', [38.55, 56.73], [
          ['Moscow', 'Moscow', 37.62, 55.75, 1039],
          ['Yaroslavl', 'Yaroslavl', 39.87, 57.63, 71],
          ['Tver', 'Tver', 35.9, 56.86, 53]
        ]],
        ['Tula and Smolensk', [34.3, 53.96], [
          ['Tula', 'Tula', 37.62, 54.19, 115],
          ['Orel', 'Orel', 36.06, 52.97, 70],
          ['Smolensk', 'Smolensk', 32.04, 54.78, 47]
        ]],
        ['Voronezh and Tambov', [40.02, 50.78], [
          ['Voronezh', 'Voronezh', 39.18, 51.67, 81],
          ['Kursk', 'Kursk', 36.19, 51.74, 76],
          ['Penza', 'Penza', 45, 53.2, 60]
        ]],
        ['Kazan and Nizhny Novgorod', [51.33, 57.22], [
          ['Kazan', 'Kazan', 49.12, 55.79, 130],
          ['Nizhny Novgorod', 'Nizhny Novgorod', 44, 56.33, 90],
          ['Izhevsk', 'Izhevsk', 53.2, 56.85, 40]
        ]],
        ['Lower Volga', [44.65, 49.95], [
          ['Saratov', 'Saratov', 46.01, 51.54, 137],
          ['Astrakhan', 'Astrakhan', 48.03, 46.35, 113, 1],
          ['Samara', 'Samara', 50.15, 53.2, 90]
        ]],
        ['Vologda and Archangel', [44.1, 62.15], [
          ['Vologda', 'Vologda', 39.88, 59.22, 28],
          ['Archangel', 'Arkhangelsk', 40.52, 64.52, 21, 1],
          ['Petrozavodsk', 'Petrozavodsk', 34.35, 61.78, 12]
        ]],
        ['Urals and Orenburg', [58.32, 57.55], [
          ['Orenburg', 'Orenburg', 55.1, 51.77, 72],
          ['Ufa', 'Ufa', 55.97, 54.74, 49],
          ['Perm', 'Perm', 56.25, 58.01, 45]
        ]],
        ['Siberia and Akmolinsk', [75.08, 56.14], [
          ['Omsk', 'Omsk', 73.37, 54.99, 37],
          ['Tyumen', 'Tyumen', 65.53, 57.15, 30],
          ['Petropavlovsk', 'Petropavl', 69.14, 54.87, 20]
        ]],
        ['Don and Kuban', [40.95, 47.28], [
          ['Rostov', 'Rostov-on-Don', 39.71, 47.24, 119, 1],
          ['Yekaterinodar', 'Krasnodar', 38.98, 45.04, 66],
          ['Novocherkassk', 'Novocherkassk', 40.09, 47.42, 52]
        ]],
        ['Terek and Dagestan', [44.2, 44.13], [
          ['Vladikavkaz', 'Vladikavkaz', 44.67, 43.04, 44],
          ['Stavropol', 'Stavropol', 41.97, 45.04, 42],
          ['Derbent', 'Derbent', 48.29, 42.07, 15, 1]
        ]],
        ['Georgia', [42.48, 42.36], [
          ['Tiflis', 'Tbilisi', 44.8, 41.7, 160],
          ['Kutais', 'Kutaisi', 42.69, 42.27, 32],
          ['Batum', 'Batumi', 41.64, 41.62, 28, 1]
        ]],
        ['Baku and Erivan', [48.46, 40.49], [
          ['Baku', 'Baku', 49.87, 40.38, 112, 1],
          ['Elisavetpol', 'Ganja', 46.36, 40.68, 34],
          ['Erivan', 'Yerevan', 44.51, 40.18, 29]
        ]],
        ['Ural Steppe and Transcaspia', [57.06, 48.1], [
          ['Uralsk', 'Oral', 51.37, 51.23, 37],
          ['Askhabad', 'Ashgabat', 58.38, 37.95, 19],
          ['Guryev', 'Atyrau', 51.88, 47.11, 9, 1]
        ]],
        ['Turkestan', [72.93, 42.91], [
          ['Tashkent', 'Tashkent', 69.24, 41.31, 156],
          ['Kokand', 'Qo\'qon', 70.94, 40.53, 82],
          ['Samarkand', 'Samarkand', 66.97, 39.65, 55]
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
        ['Tehran and the Caspian', [55.07, 35.82], [
          ['Tehran', 'Tehran', 51.42, 35.69, 210],
          ['Resht', 'Rasht', 49.59, 37.28, 40],
          ['Qazvin', 'Qazvin', 50, 36.27, 40]
        ]],
        ['Kurdistan and Arabistan', [47.41, 34.19], [
          ['Kermanshah', 'Kermanshah', 47.06, 34.31, 45],
          ['Hamadan', 'Hamadan', 48.52, 34.8, 40],
          ['Shushtar', 'Shushtar', 48.86, 32.05, 20]
        ]],
        ['Isfahan and Fars', [52.56, 32.09], [
          ['Isfahan', 'Isfahan', 51.67, 32.65, 90],
          ['Shiraz', 'Shiraz', 52.53, 29.61, 50],
          ['Yazd', 'Yazd', 54.37, 31.9, 50]
        ]],
        ['Khorasan and Kerman', [58.69, 29.61], [
          ['Meshed', 'Mashhad', 59.57, 36.32, 70],
          ['Kerman', 'Kerman', 57.08, 30.28, 50],
          ['Sabzevar', 'Sabzevar', 57.68, 36.21, 18]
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

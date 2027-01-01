/*
 * The standing armies of 1789. Names, posts and sizes are close to history, and rounded.
 *
 * Each line: name | where | thousands of men | who leads it | officers sent there on purpose
 *   where and who can change: 'Brussels; 3 Luxembourg' moves in turn 3, counted from 0 in
 *   the spring of 1789. People are of the same nation unless written as 'nation/Name'.
 * Whoever is not named serves in the nearest army of their nation. See game/armies.js.
 */
(() => {
  const armies = {
    france: `
      Army of Lorraine | Metz | 38 | Victor François, Duke of Broglie
      Army of Alsace | Strasbourg | 34 | Jean-Baptiste, Count of Rochambeau
      Army of Flanders | Lille | 26 | Philippe Montclair
      Army of Paris | Paris | 18 | Gilbert, Marquis of Lafayette
      Army of Normandy | Cherbourg | 10 | Charles François Dumouriez
      Army of Brittany | Rennes | 12 | Antoine Lemoine
      Army of Burgundy | Dijon | 11 | Gottfried von Kessel
      Army of Provence | Toulon | 12 |
      Garrison of Corsica | Bastia | 5 | Domenico Serra`,
    britain: `
      Home Army | London | 17 | Charles, Duke of Richmond
      Army of Ireland | Dublin | 12 | Michael O’Brien
      Army of Scotland | Edinburgh | 4 | Alexander Kinnaird`,
    spain: `
      Army of Castile | Madrid | 18 | Pedro, Count of Aranda
      Army of Catalonia | Barcelona | 14 | Antonio Ricardos
      Army of Navarre | Pamplona | 9 | Ignacio Zamora
      Army of Andalusia | Seville | 12 | Rafael Velasco
      Army of Galicia | La Coruña | 6 |`,
    portugal: `
      Army of Lisbon | Lisbon | 13 | João Carlos, Duke of Lafões
      Army of the North | Porto | 7 | Duarte Saldanha`,
    dutch: `
      Army of the States | Maastricht | 20 | Jan Van Houten
      Garrison of Holland | The Hague | 12 | William V of Orange`,
    austria: `
      Army of the Danube | Temesvár; 2 Belgrade; 9 Temesvár | 70 | Andreas Hadik; 1 Ernst Gideon von Laudon; 5 Prince Josias of Saxe-Coburg | Karl Mack, Joseph Radetzky
      Army of Croatia | Karlstadt | 45 | Ernst Gideon von Laudon; 1 Konrad Baumgarten
      Army of Galicia | Czernowitz | 20 | Prince Josias of Saxe-Coburg
      Army of Transylvania | Hermannstadt | 25 | Anton Vogel
      Army of Bohemia | Prague | 35 | Franz Moritz von Lacy
      Army of the Netherlands | Brussels; 3 Luxembourg; 7 Brussels | 18 | Albert of Saxe-Teschen
      Army of Lombardy | Milan | 10 | Archduke Ferdinand`,
    prussia: `
      Army of Brandenburg | Berlin | 48 | Wichard von Möllendorff
      Army of Magdeburg | Magdeburg | 30 | Prince Henry
      Army of Silesia | Breslau | 48 | Georg Reinhardt
      Army of Pomerania | Stettin | 22 | Heinrich von Rosenau | Gebhard Leberecht von Blücher
      Army of East Prussia | Königsberg | 30 | Karl Hartmann
      Army of Westphalia | Wesel | 12 | hanover/Charles William Ferdinand`,
    saxony: `
      Saxon Army | Dresden | 16 | Maximilian von Kessel
      Garrison of Leipzig | Leipzig | 6 | Christoph Richter`,
    bavaria: `
      Bavarian Army | Munich | 12 | Sir Benjamin Thompson
      Garrison of the Palatinate | Amberg | 5 | Anton Vogel`,
    hanover: `
      Hanoverian Army | Hanover | 13 | Wilhelm von Freytag
      Garrison of Stade | Stade | 4 | Ludwig von Wallberg`,
    germany: `
      Hessian Army | Kassel | 12 | William IX
      Army of the Rhine | Koblenz | 7 | Johann Kramer
      Franconian Contingent | Nuremberg | 5 | Ludwig Vogel
      Swabian Contingent | Stuttgart | 6 | Charles Eugene`,
    poland: `
      Crown Army | Bila Tserkva | 14 | Franciszek Ksawery Branicki
      Crown Artillery | Uman | 6 | Stanisław Szczęsny Potocki
      Crown Guard | Warsaw | 7 | Jakub Sadowski
      Army of Lithuania | Brest-Litovsk | 8 | Wojciech Lipski; 2 Tadeusz Kościuszko`,
    russia: `
      Army of Ekaterinoslav | Elizavetgrad; 2 Bender; 6 Kilia; 11 Kherson | 80 | Grigory Potemkin; 10 Nikolai Repnin
      Army of the Ukraine | Jassy; 11 Kiev | 35 | Pyotr Rumyantsev; 1 Nikolai Repnin
      Suvorov’s Corps | Galatz; 11 Kherson | 12 | Alexander Suvorov | Pyotr Bagration
      Corps of the Bug | Ochakov | 14 | Mikhail Kutuzov | Michael Barclay de Tolly
      Army of the Crimea | Simferopol | 18 | Nikita Kuznetsov
      Army of Finland | Vyborg | 26 | Sergei Volkov
      Army of Moscow | Moscow | 20 | Alexei Rybakov
      Garrison of Orenburg | Orenburg | 9 |`,
    sweden: `
      Army of Finland | Helsingfors | 22 | Axel Wallin
      Savolax Brigade | Kuopio | 6 | Curt von Stedingk
      Army of Götaland | Gothenburg | 9 | Anders Hallberg`,
    denmark: `
      Danish Army | Copenhagen | 18 | Peder Rosenkilde
      Army of the Duchies | Schleswig | 12 | Anton Zimmermann
      Norwegian Army | Christiania | 15 | Anders Solberg`,
    swiss: `
      Bernese Militia | Bern | 15 | Philippe Aubry
      Zürich Militia | Zürich | 10 | Hippolyte Valmont`,
    sardinia: `
      Army of Piedmont | Turin | 20 | Vincenzo Barbieri
      Army of Savoy | Chambéry | 7 | Lorenzo Lombardi
      Garrison of Nice | Nice | 4 | Francesco Ferrante`,
    genoa: 'Genoese Guard | Genoa | 3 | Alessandro Cavalli',
    venice: `
      Army of the Mainland | Verona | 7 | Vincenzo Galli
      Garrison of Corfu | Corfu | 4 | Ioannis Vlastos`,
    ragusa: 'Ragusan Guard | Ragusa | 1 | Petar Marinović',
    duchies: 'Guards of Modena and Parma | Modena | 4 | Paolo Bellini',
    tuscany: `
      Tuscan Guard | Florence | 4 | Carlo Fabbri
      Garrison of Leghorn | Leghorn | 2 | Marco Morosi`,
    papal: `
      Papal Guard | Rome | 4 | Giacomo Salviati
      Garrison of Ferrara | Ferrara | 2 | Marco Caruso`,
    naples: `
      Neapolitan Army | Naples | 24 | Alessandro Benedetti
      Army of Sicily | Palermo | 10 | Francesco Salviati`,
    malta: 'Regiment of Malta | Valletta | 3 | Pawlu Attard',
    ottoman: `
      Army of the Grand Vizier | Rustchuk | 90 | Koca Yusuf Pasha
      Army of Moldavia | Kilia; 6 Varna | 35 | Cezayirli Hasan Pasha
      Garrison of Belgrade | Belgrade; 2 Nish; 9 Belgrade | 15 |
      Army of Bosnia | Travnik | 30 | Ahmed Hacıoğlu
      Army of Wallachia | Bucharest | 15 | Nicholas Mavrogenes
      Janissaries of the Capital | Constantinople | 30 | Selim III
      Army of Scutari | Scutari | 18 | Kara Mahmud Pasha
      Army of Janina | Janina | 15 | Ali Pasha
      Army of Sidon | Acre | 12 | Jezzar Ahmed Pasha
      Army of Baghdad | Baghdad | 20 | Süleyman the Great`,
    egypt: `
      Mamluks of Cairo | Cairo | 10 | Ismail Bey; 9 Ibrahim Bey
      Mamluks of the South | Girga | 7 | Murad Bey | Ibrahim Bey`,
    tripoli: 'Army of Tripoli | Tripoli | 6 | Hasan Karamanli',
    tunis: 'Army of Tunis | Tunis | 12 | Hammuda Pasha',
    algiers: `
      Janissaries of Algiers | Algiers | 12 | Muhammad ben Othman
      Army of Constantine | Constantine | 10 | Salah Bey
      Army of the West | Mascara | 8 | Khalil al-Farisi`,
    morocco: `
      Black Guard | Meknes | 15 | Mohammed III
      Army of Marrakesh | Marrakesh | 10 | Mansur al-Attar`,
    persia: `
      Army of the Qajars | Tehran | 30 | Agha Mohammad Khan
      Army of the Zands | Shiraz | 15 | Lotf Ali Khan
      Army of Karabagh | Shusha | 8 | Ibrahim Khalil Khan`,
    georgia: `
      Army of Kartli and Kakheti | Tiflis | 8 | Erekle II
      Army of Imereti | Kutaisi | 4 | Zurab Machabeli`
  };

  /*
   * How each dresses: coat, cuffs, trousers, hat (see `hats` in map/draw-soldiers.js) and the
   * hat's trimming. Then the flag: a kind, and its colours (see `flags` there).
   */
  const NAVY = '#26375c';
  const SCARLET = '#c8302f';
  const WHITE = '#f6f0e2';
  const looks = {
    france: [NAVY, SCARLET, WHITE, 'shako', SCARLET, 'upright', '#2f55a4', WHITE, '#d8343a'],
    britain: [SCARLET, NAVY, '#6c6f78', 'plume', WHITE, 'union', '#27407f', WHITE, '#cf2f3a'],
    spain: [WHITE, SCARLET, WHITE, 'bicorne', SCARLET, 'level', '#c8302f', '#eebb36', '#c8302f'],
    portugal: ['#2c4377', SCARLET, WHITE, 'helmet', WHITE, 'emblem', WHITE, '#2c5aa0'],
    dutch: ['#2b4a80', '#e07b22', WHITE, 'bicorne', '#e07b22', 'level', '#e07b22', WHITE, '#2f55a4'],
    austria: [WHITE, SCARLET, WHITE, 'helmet', '#edbb36', 'eagle', '#edbb36', '#26221f'],
    prussia: ['#1f2f57', SCARLET, WHITE, 'mitre', '#e2c05a', 'eagle', WHITE, '#26221f'],
    saxony: [WHITE, '#3c8a52', WHITE, 'bicorne', WHITE, 'level', '#26221f', '#eac23e', '#3c8a52'],
    bavaria: ['#6fa5d0', SCARLET, WHITE, 'helmet', '#26221f', 'quarters', WHITE, '#5b9bd0'],
    hanover: [SCARLET, '#eac23e', WHITE, 'bicorne', '#eac23e', 'level', '#eac23e', WHITE, '#eac23e'],
    germany: [NAVY, '#eac23e', WHITE, 'mitre', '#d8dadc', 'level', '#26221f', '#eac23e', '#26221f'],
    poland: [NAVY, '#c43457', NAVY, 'czapka', '#c43457', 'eagle', '#c43457', WHITE],
    russia: ['#2f6a45', SCARLET, WHITE, 'plume', '#26221f', 'eagle', '#2f7a4c', '#e6b93c'],
    sweden: ['#2d5796', '#eac23e', '#eac23e', 'brim', '#eac23e', 'cross', '#2d62a8', '#eac23e'],
    denmark: [SCARLET, '#eac23e', WHITE, 'brim', WHITE, 'cross', SCARLET, WHITE],
    swiss: ['#7d5233', SCARLET, '#d9c39a', 'brim', SCARLET, 'plus', SCARLET, WHITE],
    sardinia: ['#2b4a80', SCARLET, WHITE, 'bicorne', '#2f6fc0', 'plus', SCARLET, WHITE],
    genoa: [WHITE, SCARLET, NAVY, 'bicorne', SCARLET, 'plus', WHITE, SCARLET],
    venice: ['#274a6b', SCARLET, WHITE, 'bicorne', '#e6b93c', 'emblem', '#a8282f', '#e6b93c'],
    ragusa: ['#8a3038', WHITE, NAVY, 'bicorne', WHITE, 'emblem', WHITE, '#a8282f'],
    duchies: ['#2b4a80', WHITE, WHITE, 'bicorne', '#e6b93c', 'level', '#2f6fc0', '#eac23e', '#2f6fc0'],
    tuscany: [WHITE, '#3b6a9c', WHITE, 'bicorne', SCARLET, 'level', SCARLET, WHITE, SCARLET],
    papal: ['#d8a92e', '#7a2430', '#7a2430', 'helmet', SCARLET, 'upright', '#eac23e', '#eac23e', WHITE],
    naples: [NAVY, '#eac23e', WHITE, 'bicorne', SCARLET, 'emblem', WHITE, '#d8a92e'],
    malta: ['#8a2630', WHITE, WHITE, 'bicorne', WHITE, 'plus', SCARLET, WHITE],
    ottoman: ['#33415f', '#8a2630', '#3f5d8c', 'fez', SCARLET, 'crescent', '#d13339', WHITE],
    egypt: ['#8a6a2c', SCARLET, '#a03038', 'turban', SCARLET, 'crescent', '#c8902e', WHITE],
    tripoli: ['#3d7565', WHITE, '#d9c39a', 'fez', SCARLET, 'level', SCARLET, '#3c8a52', WHITE],
    tunis: ['#7e3d58', WHITE, '#d9c39a', 'turban', SCARLET, 'crescent', SCARLET, WHITE],
    algiers: ['#36608a', SCARLET, '#d9c39a', 'turban', SCARLET, 'level', SCARLET, '#eac23e', '#3c8a52'],
    morocco: [WHITE, SCARLET, WHITE, 'turban', SCARLET, 'plain', '#a8282f'],
    persia: ['#5b4f94', '#e6b93c', '#4a4a5c', 'papakha', '#33231a', 'emblem', '#3c8a52', '#e6b93c'],
    georgia: ['#7a2f33', '#e6b93c', '#33231a', 'papakha', WHITE, 'plus', WHITE, SCARLET]
  };

  window.CONTENT.armies = { armies, looks, perFigure: 10 };
})();

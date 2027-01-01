/*
 * The standing armies of 1789. Names, posts and sizes are close to history, and rounded.
 *
 * Each line: name | where | thousands of men | who leads it | officers sent there on purpose | what has joined it
 *   who can change: 'Andreas Hadik; 1 Ernst Gideon von Laudon' is Laudon from turn 1, counted
 *   from 0 in the spring of 1789. Where is only where it begins: armies march. People are of the same nation unless written as 'nation/Name'.
 *   what has joined: smaller forces under its command, with their own thousands, which come on top.
 *   Older saves, where these were armies of their own, join them up when they are loaded.
 * Whoever is not named serves in the nearest army of their nation. See game/armies.js.
 */
(() => {
  const armies = {
    france: `
      Army of Lorraine | Metz | 38 | Victor François, Duke of Broglie
      Army of Alsace | Strasbourg | 34 | Jean-Baptiste, Count of Rochambeau
      Army of Flanders | Lille | 26 | Philippe Montclair
      Army of Paris | Paris | 18 | Gilbert, Marquis of Lafayette
      Army of Normandy | Cherbourg | 10 | Charles François Dumouriez | Antoine Lemoine | Army of Brittany 12
      Army of Provence | Toulon | 12 | Gottfried von Kessel | Domenico Serra, Giacomo Conti, Gaspard Garnier, Napoleone Buonaparte, Nicolas Lefort, Nicolas Aubry | Army of Burgundy 11, Garrison of Corsica 5`,
    britain: `
      Home Army | London | 17 | Charles, Duke of Richmond
      Army of Ireland | Dublin | 12 | Michael O’Brien
      Army of Scotland | Edinburgh | 4 | Alexander Kinnaird`,
    spain: `
      Army of Castile | Madrid | 18 | Pedro, Count of Aranda | Rafael Velasco | Army of Andalusia 12, Army of Galicia 6
      Army of Catalonia | Barcelona | 14 | Antonio Ricardos | Ignacio Zamora | Army of Navarre 9`,
    portugal: 'Army of Lisbon | Lisbon | 13 | João Carlos, Duke of Lafões | Duarte Saldanha | Army of the North 7',
    dutch: 'Army of the States | Maastricht | 20 | Jan Van Houten | | Garrison of Holland 12',
    austria: `
      Army of the Danube | Temesvár | 70 | Andreas Hadik; 1 Ernst Gideon von Laudon; 5 Prince Josias of Saxe-Coburg | Karl Mack, Joseph Radetzky, Konrad Baumgarten, Anton Vogel | Army of Croatia 45, Army of Galicia 20, Army of Transylvania 25
      Army of Bohemia | Prague | 35 | Franz Moritz von Lacy | Archduke Ferdinand | Army of Lombardy 10
      Army of the Netherlands | Brussels | 18 | Albert of Saxe-Teschen`,
    prussia: `
      Army of Brandenburg | Berlin | 48 | Wichard von Möllendorff | Georg Reinhardt, Heinrich von Rosenau, Karl Hartmann, Gebhard Leberecht von Blücher | Army of Silesia 48, Army of Pomerania 22, Army of East Prussia 30
      Army of Westphalia | Wesel | 12 | hanover/Charles William Ferdinand | Prince Henry | Army of Magdeburg 30`,
    saxony: 'Saxon Army | Dresden | 16 | Maximilian von Kessel | Christoph Richter | Garrison of Leipzig 6',
    bavaria: 'Bavarian Army | Munich | 12 | Sir Benjamin Thompson | Anton Vogel | Garrison of the Palatinate 5',
    hanover: 'Hanoverian Army | Hanover | 13 | Wilhelm von Freytag | Ludwig von Wallberg | Garrison of Stade 4',
    germany: 'Hessian Army | Kassel | 12 | William IX | Johann Kramer, Ludwig Vogel, Charles Eugene | Army of the Rhine 7, Franconian Contingent 5, Swabian Contingent 6',
    poland: 'Crown Army | Bila Tserkva | 14 | Franciszek Ksawery Branicki | Tadeusz Kościuszko, Wojciech Lipski, Stanisław Szczęsny Potocki, Jakub Sadowski | Crown Artillery 6, Crown Guard 7, Army of Lithuania 8',
    russia: `
      Army of Ekaterinoslav | Elizavetgrad | 80 | Grigory Potemkin; 10 Nikolai Repnin | Nikita Kuznetsov | Army of the Crimea 18, Garrison of Orenburg 9
      Army of the Ukraine | Jassy | 35 | Pyotr Rumyantsev; 1 Nikolai Repnin
      Suvorov’s Corps | Galatz | 12 | Alexander Suvorov | Pyotr Bagration, Mikhail Kutuzov, Michael Barclay de Tolly | Corps of the Bug 14
      Army of Finland | Vyborg | 26 | Sergei Volkov | Alexei Rybakov | Army of Moscow 20`,
    sweden: 'Army of Finland | Helsingfors | 22 | Axel Wallin | Curt von Stedingk, Anders Hallberg | Savolax Brigade 6, Army of Götaland 9',
    denmark: 'Danish Army | Copenhagen | 18 | Peder Rosenkilde | Anton Zimmermann, Anders Solberg | Army of the Duchies 12, Norwegian Army 15',
    swiss: 'Bernese Militia | Bern | 15 | Philippe Aubry | Hippolyte Valmont | Zürich Militia 10',
    sardinia: 'Army of Piedmont | Turin | 20 | Vincenzo Barbieri | Lorenzo Lombardi, Francesco Ferrante | Army of Savoy 7, Garrison of Nice 4',
    genoa: 'Genoese Guard | Genoa | 3 | Alessandro Cavalli',
    venice: 'Army of the Mainland | Verona | 7 | Vincenzo Galli | Ioannis Vlastos | Garrison of Corfu 4',
    ragusa: 'Ragusan Guard | Ragusa | 1 | Petar Marinović',
    duchies: 'Guards of Modena and Parma | Modena | 4 | Paolo Bellini',
    tuscany: 'Tuscan Guard | Florence | 4 | Carlo Fabbri | Marco Morosi | Garrison of Leghorn 2',
    papal: 'Papal Guard | Rome | 4 | Giacomo Salviati | Marco Caruso | Garrison of Ferrara 2',
    naples: 'Neapolitan Army | Naples | 24 | Alessandro Benedetti | Francesco Salviati | Army of Sicily 10',
    malta: 'Regiment of Malta | Valletta | 3 | Pawlu Attard',
    ottoman: `
      Army of the Grand Vizier | Rustchuk | 90 | Koca Yusuf Pasha | Cezayirli Hasan Pasha, Nicholas Mavrogenes | Army of Moldavia 35, Army of Wallachia 15, Janissaries of the Capital 30
      Army of Bosnia | Travnik | 30 | Ahmed Hacıoğlu | Kara Mahmud Pasha, Ali Pasha, Jezzar Ahmed Pasha, Süleyman the Great, Osman Pazvantoğlu | Garrison of Belgrade 15, Army of Scutari 18, Army of Janina 15, Army of Sidon 12, Army of Baghdad 20`,
    egypt: 'Mamluks of Cairo | Cairo | 10 | Ismail Bey; 9 Ibrahim Bey | Murad Bey | Mamluks of the South 7',
    tripoli: 'Army of Tripoli | Tripoli | 6 | Hasan Karamanli',
    tunis: 'Army of Tunis | Tunis | 12 | Hammuda Pasha',
    algiers: 'Janissaries of Algiers | Algiers | 12 | Muhammad ben Othman | Salah Bey, Khalil al-Farisi | Army of Constantine 10, Army of the West 8',
    morocco: 'Black Guard | Meknes | 15 | Mohammed III | Mansur al-Attar | Army of Marrakesh 10',
    persia: 'Army of the Qajars | Tehran | 30 | Agha Mohammad Khan | Lotf Ali Khan, Ibrahim Khalil Khan | Army of the Zands 15, Army of Karabagh 8',
    georgia: 'Army of Kartli and Kakheti | Tiflis | 8 | Erekle II | Zurab Machabeli | Army of Imereti 4'
  };

  /** The most armies a nation can have at once. */
  const most = { france: 6, britain: 3, russia: 4, austria: 3, spain: 2, prussia: 2, ottoman: 2, others: 1 };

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

  window.CONTENT.armies = { armies, most, looks, perFigure: 10 };
})();

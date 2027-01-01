/*
 * What people begin with: Wealth, Influence and Command, always in that order.
 * Influence and Command run from 0 to about 10. Wealth has no top.
 */
(() => {
  // Everybody in data/people.js, as 'name: wealth influence command'
  const people = {
    france: `Louis XVI: 30 9 1; Marie Antoinette: 20 7 0; Louis Joseph: 0 1 0; Louis, Count of Provence: 20 6 0; Charles, Count of Artois: 18 5 2; Louis Philippe, Duke of Orléans: 28 7 2;
      Jacques Necker: 20 8 0; Armand, Count of Montmorin: 12 5 1; Charles de Barentin: 10 4 0; Pierre, Count of Puységur: 10 4 5; César Henri de La Luzerne: 10 4 4;
      Victor François, Duke of Broglie: 16 6 8; Jean-Baptiste, Count of Rochambeau: 13 5 8; Charles Henri, Count of Estaing: 12 5 6; Louis-Antoine de Bougainville: 10 4 7;
      Gilbert, Marquis of Lafayette: 18 8 6; Charles François Dumouriez: 5 3 7; Honoré, Count of Mirabeau: 4 8 1; Emmanuel Joseph Sieyès: 4 7 0; Charles Maurice de Talleyrand: 9 7 0;
      Jean Sylvain Bailly: 6 6 0; Nicolas de Condorcet: 8 5 0; Maximilien Robespierre: 2 3 0; Georges Danton: 4 3 0; Camille Desmoulins: 1 2 0; Jean-Paul Marat: 2 2 0; Olympe de Gouges: 3 2 0;
      Lazare Carnot: 3 2 5; Napoleone Buonaparte: 2 1 4; Louis-Nicolas Davout: 2 1 3; André Masséna: 1 1 4; Jean-Baptiste Bernadotte: 1 1 3;
      Jean-Frédéric Perregaux: 16 4 0; Antoine Lavoisier: 18 5 0; Jean-Baptiste Réveillon: 10 2 0; Christophe-Philippe Oberkampf: 8 2 0; Ignace de Wendel: 12 2 0; Abraham-Louis Breguet: 7 3 0; Antoine Joseph Santerre: 8 3 1`,
    britain: `George III: 32 9 1; Charlotte of Mecklenburg-Strelitz: 15 5 0; George, Prince of Wales: 10 6 1; Frederick, Duke of York: 12 5 4;
      William Pitt the Younger: 7 10 0; Francis, Duke of Leeds: 16 5 0; Edward, Lord Thurlow: 12 6 0; John, Earl of Chatham: 8 4 3; Henry Dundas: 10 7 0; George, Marquess of Buckingham: 20 5 2;
      Charles, Duke of Richmond: 20 5 5; Richard, Earl Howe: 14 5 9; Samuel, Lord Hood: 10 5 8; Sir John Jervis: 8 4 8; Charles James Fox: 3 8 0; Edmund Burke: 4 7 0; Richard Brinsley Sheridan: 3 6 0;
      William Wilberforce: 9 6 0; Georgiana, Duchess of Devonshire: 15 7 0; Henry Grattan: 7 6 0; Adam Smith: 6 6 0; Mary Wollstonecraft: 2 2 0; Theobald Wolfe Tone: 2 2 1;
      Horatio Nelson: 3 2 7; Cuthbert Collingwood: 4 2 6; Arthur Wesley: 2 2 3; Matthew Boulton: 15 4 0; James Watt: 9 4 0; Sir Richard Arkwright: 22 3 0; Josiah Wedgwood: 15 4 0;
      Francis Baring: 20 5 0; John Wilkinson: 15 3 0; David Dale: 11 3 0; Arthur Guinness: 10 2 0`,
    spain: `Charles IV: 32 8 1; Maria Luisa of Parma: 18 8 0; Ferdinand: 0 1 0; José Moñino, Count of Floridablanca: 14 9 0; Pedro Rodríguez de Campomanes: 11 7 0; Antonio Valdés: 11 5 5;
      Pedro, Count of Aranda: 18 7 6; Luis de Córdova: 11 4 6; Antonio Ricardos: 9 4 7; José de Mazarredo: 9 4 8; Francisco Antonio de Lorenzana: 24 6 0; Gaspar Melchor de Jovellanos: 6 5 0;
      María Josefa, Duchess of Osuna: 22 6 0; Francisco de Goya: 6 4 0; Federico Gravina: 7 3 6; Alejandro Malaspina: 6 3 6; Manuel Godoy: 5 5 2; Francisco Cabarrús: 18 5 0`,
    portugal: `Maria I: 30 8 0; João, Prince of Brazil: 16 6 1; Carlota Joaquina: 8 3 0; Tomás Xavier de Lima: 13 7 0; Luís Pinto de Sousa Coutinho: 10 5 1; Martinho de Melo e Castro: 10 5 2;
      Diogo Inácio de Pina Manique: 11 6 2; João Carlos, Duke of Lafões: 16 5 5`,
    dutch: `William V of Orange: 26 6 2; Wilhelmina of Prussia: 14 7 0; William Frederick: 7 3 2; Laurens Pieter van de Spiegel: 11 7 0; Gijsbert Karel van Hogendorp: 9 4 2; Jan Hendrik van Kinsbergen: 13 4 7; Henry Hope: 28 6 0`,
    austria: `Joseph II: 34 10 4; Archduke Francis: 12 5 2; Elisabeth of Württemberg: 8 3 0; Maria Christina: 18 6 0; Albert of Saxe-Teschen: 18 5 4; Archduke Ferdinand: 15 5 2;
      Wenzel Anton, Prince of Kaunitz: 22 9 0; Philipp von Cobenzl: 11 5 0; Andreas Hadik: 12 5 7; Ernst Gideon von Laudon: 12 6 10; Franz Moritz von Lacy: 14 7 7; Prince Josias of Saxe-Coburg: 11 4 7;
      Christoph Anton Migazzi: 20 6 0; Joseph von Sonnenfels: 6 5 0; Ignaz von Born: 5 4 0; Jan Frans Vonck: 5 5 1; Wolfgang Amadeus Mozart: 2 3 0; Karl Mack: 3 3 4; Joseph Radetzky: 3 2 4; Johann Thomas von Trattner: 15 4 0`,
    prussia: `Frederick William II: 30 9 4; Frederica Louisa: 10 3 0; Crown Prince Frederick William: 6 3 2; Prince Henry: 16 6 9; Ewald Friedrich von Hertzberg: 10 7 0; Johann Christoph von Wöllner: 9 7 0;
      Hans Rudolf von Bischoffwerder: 9 7 4; Friedrich Anton von Heinitz: 9 5 0; Wichard von Möllendorff: 11 5 8; Immanuel Kant: 5 6 0; Friedrich Nicolai: 8 4 0; Carl vom Stein: 7 3 0;
      Gebhard Leberecht von Blücher: 4 2 6; August Neidhardt von Gneisenau: 2 1 4; Daniel Itzig: 22 5 0; David Friedländer: 13 4 0`,
    saxony: `Frederick Augustus III: 26 7 2; Amalie of Zweibrücken: 8 3 0; Prince Anton: 9 3 0; Camillo Marcolini: 12 6 0; Christian Gottlob Frege: 20 4 0; Georg Joachim Göschen: 5 3 0`,
    bavaria: 'Charles Theodore: 26 7 1; Matthäus von Vieregg: 9 5 0; Sir Benjamin Thompson: 8 6 5',
    hanover: `George III: 32 8 1; Charles William Ferdinand: 20 7 8; Wilhelm von Freytag: 10 4 6; Christian Gottlob Heyne: 5 4 0; Gerhard Scharnhorst: 2 2 5; Georg Heinrich Sieveking: 14 4 0; Caspar Voght: 14 3 0`,
    germany: `Friedrich Karl Joseph von Erthal: 22 6 0; Clemens Wenceslaus of Saxony: 20 5 0; Maximilian Francis of Austria: 20 6 1; Charles Eugene: 20 5 2; Charles Frederick: 18 6 1; William IX: 28 5 4; Charles Augustus: 12 6 4;
      Hieronymus von Colloredo: 18 5 0; Frederick Francis I: 14 4 1; Johann Wolfgang von Goethe: 7 7 0; Karl Theodor von Dalberg: 10 6 0; Friedrich Schiller: 2 4 0; Ludwig van Beethoven: 1 1 0; Mayer Amschel Rothschild: 10 3 0`,
    poland: `Stanisław II August: 24 7 0; Michał Poniatowski: 18 6 0; Peter von Biron: 24 4 1; Stanisław Małachowski: 14 7 0; Ignacy Potocki: 15 7 0; Franciszek Ksawery Branicki: 18 6 4; Stanisław Szczęsny Potocki: 30 6 3;
      Hugo Kołłątaj: 7 6 0; Adam Kazimierz Czartoryski: 28 7 2; Izabela Czartoryska: 20 6 0; Karol Stanisław Radziwiłł: 30 5 2; Tadeusz Kościuszko: 3 3 7; Antoni Protazy Potocki: 17 4 0; Jan Kiliński: 4 2 1`,
    russia: `Catherine II: 36 10 2; Grand Duke Paul: 14 4 3; Maria Feodorovna: 9 4 0; Grand Duke Alexander: 0 1 0; Grigory Potemkin: 28 9 7; Alexander Bezborodko: 16 8 0; Ivan Osterman: 11 4 0; Alexander Vyazemsky: 14 6 0;
      Pyotr Rumyantsev: 18 6 9; Alexander Suvorov: 9 5 10; Nikolai Repnin: 12 5 7; Mikhail Kutuzov: 7 4 7; Vasily Chichagov: 7 3 6; Fyodor Ushakov: 5 3 9; Yekaterina Dashkova: 12 5 0; Alexander Radishchev: 5 2 0;
      Ivan Kulibin: 2 2 0; Matvei Platov: 4 2 6; Michael Barclay de Tolly: 2 1 5; Pyotr Bagration: 2 2 5; Charles Gascoigne: 11 3 0`,
    sweden: `Gustav III: 26 8 4; Sophia Magdalena: 9 3 0; Crown Prince Gustav Adolf: 0 1 0; Charles, Duke of Södermanland: 12 5 4; Gustaf Mauritz Armfelt: 9 6 5; Curt von Stedingk: 7 4 7; Carl August Ehrensvärd: 7 3 6;
      Axel von Fersen the Elder: 18 7 4; Olof Wallquist: 7 5 0; Johan Puke: 3 1 5`,
    denmark: `Christian VII: 24 2 0; Crown Prince Frederick: 14 8 2; Juliana Maria: 11 3 0; Prince Charles of Hesse: 13 5 4; Andreas Peter Bernstorff: 13 8 0; Christian Ditlev Reventlow: 14 6 0; Ernst Schimmelmann: 20 6 0;
      Olfert Fischer: 5 2 5; Frédéric de Coninck: 17 4 0; Bernt Anker: 18 5 0`,
    swiss: 'Niklaus Friedrich von Steiger: 13 7 2; Johann Kaspar Lavater: 4 5 0; Johann Heinrich Pestalozzi: 1 3 0; Peter Ochs: 9 4 0',
    sardinia: 'Victor Amadeus III: 24 7 3; Charles Emmanuel: 9 4 1; Clotilde of France: 6 3 0; Victor Emmanuel, Duke of Aosta: 7 3 3; Joseph de Maistre: 5 3 0',
    genoa: 'Raffaele Agostino De Ferrari: 24 6 0',
    venice: 'Ludovico Manin: 24 5 0; Andrea Memmo: 11 6 0; Francesco Pesaro: 13 6 0; Angelo Emo: 10 5 8',
    ragusa: '',
    duchies: 'Ferdinand of Bourbon: 16 5 0; Maria Amalia of Austria: 9 5 0; Ercole III d’Este: 22 5 1; Giambattista Bodoni: 6 4 0',
    tuscany: 'Peter Leopold: 22 9 1; Maria Luisa of Spain: 8 3 0; Archduke Ferdinand: 5 2 1; Francesco Maria Gianni: 9 6 0; Scipione de’ Ricci: 7 5 0; Lorenzo Ginori: 14 4 0',
    papal: `Pius VI: 26 8 0; Ignazio Boncompagni Ludovisi: 15 6 0; Fabrizio Ruffo: 12 5 2; Luigi Braschi Onesti: 16 5 0; Barnaba Chiaramonti: 7 4 0; Luigi Galvani: 4 4 0; Ercole Consalvi: 5 3 0`,
    naples: `Ferdinand IV: 26 5 1; Maria Carolina of Austria: 18 9 0; Francis, Duke of Calabria: 0 1 0; Domenico Caracciolo: 11 6 0; Sir John Acton: 11 8 6; Eleonora Fonseca Pimentel: 2 3 0; Francesco Caracciolo: 6 3 6`,
    malta: 'Emmanuel de Rohan-Polduc: 20 7 3; Jean de Bosredon de Ransijat: 8 5 1',
    ottoman: `Selim III: 32 8 2; Mihrişah: 16 7 0; Koca Yusuf Pasha: 15 7 7; Ebubekir Ratib: 7 5 0; Cezayirli Hasan Pasha: 15 7 8; Nicholas Mavrogenes: 12 4 5; Jezzar Ahmed Pasha: 20 6 8; Ali Pasha: 18 6 8;
      Kara Mahmud Pasha: 14 5 7; Süleyman the Great: 20 6 6; Petar Petrović-Njegoš: 4 6 5; Rigas Feraios: 3 2 0; Osman Pazvantoğlu: 2 2 4`,
    egypt: 'Ismail Bey: 20 6 5; Murad Bey: 18 6 7; Ibrahim Bey: 17 7 5; Abd al-Rahman al-Jabarti: 6 4 0; Umar Makram: 7 6 1',
    tripoli: 'Ali Karamanli: 16 5 1; Hasan Karamanli: 9 5 4; Yusuf Karamanli: 5 3 4',
    tunis: 'Hammuda Pasha: 22 8 5; Yusuf Sahib al-Taba: 12 7 2',
    algiers: 'Muhammad ben Othman: 22 7 5; Salah Bey: 16 6 7; Naphtali Busnach: 14 5 0',
    morocco: 'Mohammed III: 24 8 5; Moulay Yazid: 6 5 5; Moulay Slimane: 6 4 3',
    persia: 'Agha Mohammad Khan: 18 7 9; Lotf Ali Khan: 14 6 8; Baba Khan: 7 3 4; Hajji Ebrahim: 11 7 1; Ibrahim Khalil Khan: 14 5 6',
    georgia: 'Erekle II: 15 8 9; Darejan Dadiani: 9 6 0; Prince Giorgi: 7 4 4; Solomon II: 9 4 3'
  };

  // Everybody else, by how their position starts. Each number may come out 1 higher or lower, unless it is 0.
  const posts = {
    'Commander of the': [12, 5, 7], 'Major-General': [9, 3, 6], 'Rear-Admiral': [9, 3, 6], 'Admiral of': [11, 4, 6],
    'Governor of': [12, 5, 1], 'Great landowner': [14, 4, 0], 'Country landowner': [8, 2, 0], 'Landowner and former officer': [7, 2, 3], 'Widow with many estates': [12, 3, 0],
    'Chief of a tribe': [8, 4, 4], Judge: [7, 3, 0], Clergyman: [4, 3, 0], Professor: [4, 3, 0], Scholar: [4, 3, 0], Lawyer: [5, 2, 0], Physician: [5, 2, 0], Scribe: [3, 2, 0],
    'Hostess of a salon': [9, 5, 0],
    Sergeant: [1, 0, 1], Ensign: [2, 1, 2], 'Second Lieutenant': [2, 1, 2], Lieutenant: [3, 1, 3], Captain: [4, 2, 4], Major: [5, 2, 5], Colonel: [7, 3, 6],
    Midshipman: [1, 0, 1], 'Naval Lieutenant': [2, 1, 3], 'Captain of a frigate': [4, 2, 4], 'Captain of a ship of the line': [6, 3, 5],
    'Standard-bearer': [1, 0, 1], 'Fortress commander': [6, 3, 5], 'Ship’s captain': [5, 2, 4],
    Banker: [12, 3, 0], 'Money changer': [10, 2, 0], Shipowner: [9, 2, 0], 'Overseas trader': [8, 2, 0], 'Grain merchant': [6, 2, 0], 'Textile manufacturer': [8, 2, 0], 'Mine owner': [9, 2, 0],
    Innkeeper: [4, 1, 0], 'Coffeehouse owner': [4, 2, 0], Printer: [4, 2, 0], Gunsmith: [4, 1, 0]
  };
  const standings = { rulers: [18, 6, 1], ministers: [14, 6, 0], commanders: [11, 4, 6], notables: [5, 4, 0], elites: [8, 3, 0], officers: [3, 1, 3], business: [6, 1, 0] };

  /*
   * Relatives who are not in a nation's list, once they are 16: a share of what their best-placed
   * relative has of Wealth and Influence. Nobody under 16 has any.
   */
  const family = { share: 1 / 3, grownAt: 16 };

  const read = (text) => Object.fromEntries(text.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const at = s.lastIndexOf(': ');
    return [s.slice(0, at), s.slice(at + 2).split(' ').map(Number)];
  }));
  window.CONTENT.stats = { people: Object.fromEntries(Object.entries(people).map(([id, text]) => [id, read(text)])), posts, standings, family, most: 10 }; // the most Command anybody can learn
})();

/*
 * The people of 1789 who really lived, as they stood that spring, by nation.
 * The rest of each nation's list is made up from data/names.js.
 *
 * To add someone, give them a line under their standing:
 *   name, position, year of birth, city, and a note if you like.
 * The year can have a month ('1754-08'), or 'c.' before it if nobody is sure.
 * The city has to be one of that nation's in nations.js. Within a standing, the first is the highest.
 */
window.CONTENT.people = {
  france: {
    rulers: [
      ['Louis XVI', 'King of France', '1754-08', 'Versailles', 'Kind, hesitant, and out of money.'],
      ['Marie Antoinette', 'Queen of France', '1755-11', 'Versailles', 'The Emperor’s sister, and blamed for everything.'],
      ['Louis Joseph', 'Dauphin', '1781-10', 'Versailles', 'Heir to the throne, and gravely ill.'],
      ['Louis, Count of Provence', 'Brother of the King', '1755-11', 'Versailles'],
      ['Charles, Count of Artois', 'Brother of the King', '1757-10', 'Versailles', 'Will hear of no reform.'],
      ['Louis Philippe, Duke of Orléans', 'Prince of the Blood', '1747-04', 'Paris', 'The richest man in France, and no friend of his cousin the King.']
    ],
    ministers: [
      ['Jacques Necker', 'Director-General of Finances', '1732-09', 'Versailles', 'A Genevan banker the crowds adore.'],
      ['Armand, Count of Montmorin', 'Foreign Minister', '1745', 'Versailles'],
      ['Charles de Barentin', 'Keeper of the Seals', '1738', 'Versailles'],
      ['Pierre, Count of Puységur', 'Minister of War', '1727', 'Versailles'],
      ['César Henri de La Luzerne', 'Minister of the Navy', '1737', 'Versailles']
    ],
    commanders: [
      ['Victor François, Duke of Broglie', 'Marshal of France', '1718-10', 'Metz'],
      ['Jean-Baptiste, Count of Rochambeau', 'General', '1725-07', 'Paris', 'Won at Yorktown beside Washington.'],
      ['Charles Henri, Count of Estaing', 'Vice-Admiral', '1729-11', 'Paris'],
      ['Louis-Antoine de Bougainville', 'Admiral', '1729-11', 'Brest', 'First Frenchman to sail around the world.'],
      ['Gilbert, Marquis of Lafayette', 'General and deputy', '1757-09', 'Paris', 'The hero of two worlds.'],
      ['Charles François Dumouriez', 'Commandant of Cherbourg', '1739-01', 'Cherbourg']
    ],
    notables: [
      ['Honoré, Count of Mirabeau', 'Deputy of the Third Estate', '1749-03', 'Aix', 'A nobleman the nobles turned away.'],
      ['Emmanuel Joseph Sieyès', 'Priest and pamphleteer', '1748-05', 'Chartres', 'Author of What Is the Third Estate?'],
      ['Charles Maurice de Talleyrand', 'Bishop of Autun', '1754-02', 'Autun'],
      ['Jean Sylvain Bailly', 'Astronomer and deputy', '1736-09', 'Paris'],
      ['Nicolas de Condorcet', 'Mathematician and reformer', '1743-09', 'Paris'],
      ['Maximilien Robespierre', 'Lawyer and deputy', '1758-05', 'Arras', 'Little known outside Arras.'],
      ['Georges Danton', 'Lawyer', '1759-10', 'Paris'],
      ['Camille Desmoulins', 'Lawyer without clients', '1760-03', 'Paris'],
      ['Jean-Paul Marat', 'Physician and writer', '1743-05', 'Paris'],
      ['Olympe de Gouges', 'Playwright', '1748-05', 'Paris']
    ],
    officers: [
      ['Lazare Carnot', 'Captain of Engineers', '1753-05', 'Arras'],
      ['Napoleone Buonaparte', 'Second Lieutenant of Artillery', '1769-08', 'Dijon', 'Born in Corsica, trained as a gunner in France, and never without a book.'],
      ['Louis-Nicolas Davout', 'Second Lieutenant of Cavalry', '1770-05', 'Arras'],
      ['André Masséna', 'Warrant Officer', '1758-05', 'Antibes', 'As high as a commoner may rise.'],
      ['Jean-Baptiste Bernadotte', 'Sergeant', '1763-01', 'Marseille']
    ],
    business: [
      ['Jean-Frédéric Perregaux', 'Banker', '1744', 'Paris'],
      ['Antoine Lavoisier', 'Tax farmer and chemist', '1743-08', 'Paris'],
      ['Jean-Baptiste Réveillon', 'Wallpaper manufacturer', '1725-10', 'Paris'],
      ['Christophe-Philippe Oberkampf', 'Cotton printer', '1738-06', 'Versailles', 'His works are at Jouy.'],
      ['Ignace de Wendel', 'Ironmaster', '1741', 'Metz'],
      ['Abraham-Louis Breguet', 'Watchmaker', '1747-01', 'Paris'],
      ['Antoine Joseph Santerre', 'Brewer', '1752', 'Paris']
    ]
  },

  britain: {
    rulers: [
      ['George III', 'King of Great Britain and Ireland', '1738-06', 'London', 'Just recovered from months of madness.'],
      ['Charlotte of Mecklenburg-Strelitz', 'Queen', '1744-05', 'London'],
      ['George, Prince of Wales', 'Heir to the throne', '1762-08', 'London', 'In debt, and was nearly Regent.'],
      ['Frederick, Duke of York', 'Second son of the King', '1763-08', 'London']
    ],
    ministers: [
      ['William Pitt the Younger', 'Prime Minister', '1759-05', 'London', 'Took office at twenty-four.'],
      ['Francis, Duke of Leeds', 'Foreign Secretary', '1751-01', 'London'],
      ['Edward, Lord Thurlow', 'Lord Chancellor', '1731-12', 'London'],
      ['John, Earl of Chatham', 'First Lord of the Admiralty', '1756-10', 'London'],
      ['Henry Dundas', 'Treasurer of the Navy', '1742-04', 'Edinburgh', 'Runs Scotland for Pitt.'],
      ['George, Marquess of Buckingham', 'Lord Lieutenant of Ireland', '1753-06', 'Dublin']
    ],
    commanders: [
      ['Charles, Duke of Richmond', 'Master-General of the Ordnance', '1735', 'London'],
      ['Richard, Earl Howe', 'Admiral', '1726-03', 'London'],
      ['Samuel, Lord Hood', 'Admiral', '1724-12', 'Portsmouth'],
      ['Sir John Jervis', 'Rear-Admiral', '1735-01', 'London']
    ],
    notables: [
      ['Charles James Fox', 'Leader of the Whigs', '1749-01', 'London'],
      ['Edmund Burke', 'Member of Parliament', '1729-01', 'London'],
      ['Richard Brinsley Sheridan', 'Playwright and Member of Parliament', '1751-10', 'London'],
      ['William Wilberforce', 'Member of Parliament', '1759-08', 'Hull', 'About to speak against the slave trade.'],
      ['Georgiana, Duchess of Devonshire', 'Political hostess', '1757-06', 'London'],
      ['Henry Grattan', 'Irish parliamentarian', '1746-07', 'Dublin'],
      ['Adam Smith', 'Economist', '1723-06', 'Edinburgh'],
      ['Mary Wollstonecraft', 'Writer', '1759-04', 'London'],
      ['Theobald Wolfe Tone', 'Barrister', '1763-06', 'Dublin']
    ],
    officers: [
      ['Horatio Nelson', 'Captain on half pay', '1758-09', 'Norwich', 'Farming in Norfolk, without a ship.'],
      ['Cuthbert Collingwood', 'Naval Captain', '1748-09', 'Newcastle'],
      ['Arthur Wesley', 'Lieutenant and aide-de-camp', '1769-05', 'Dublin', 'One day to be Duke of Wellington.']
    ],
    business: [
      ['Matthew Boulton', 'Manufacturer', '1728-09', 'Birmingham'],
      ['James Watt', 'Engineer and partner of Boulton', '1736-01', 'Birmingham'],
      ['Sir Richard Arkwright', 'Cotton mill owner', '1732-12', 'Derby'],
      ['Josiah Wedgwood', 'Potter', '1730-07', 'Derby', 'His works are at Etruria, to the west.'],
      ['Francis Baring', 'Merchant banker', '1740-04', 'London'],
      ['John Wilkinson', 'Ironmaster', '1728', 'Wrexham'],
      ['David Dale', 'Cotton mill owner', '1739', 'Glasgow'],
      ['Arthur Guinness', 'Brewer', '1725', 'Dublin']
    ]
  },

  spain: {
    rulers: [
      ['Charles IV', 'King of Spain', '1748-11', 'Madrid', 'King since December. Would rather hunt.'],
      ['Maria Luisa of Parma', 'Queen of Spain', '1751-12', 'Madrid'],
      ['Ferdinand', 'Heir to the throne', '1784-10', 'Madrid']
    ],
    ministers: [
      ['José Moñino, Count of Floridablanca', 'First Secretary of State', '1728-10', 'Madrid'],
      ['Pedro Rodríguez de Campomanes', 'Governor of the Council of Castile', '1723-07', 'Madrid'],
      ['Antonio Valdés', 'Minister of the Navy', '1744', 'Madrid']
    ],
    commanders: [
      ['Pedro, Count of Aranda', 'Captain General', '1719-08', 'Madrid', 'Floridablanca’s great rival.'],
      ['Luis de Córdova', 'Captain General of the Navy', '1706', 'Cádiz', 'Past eighty, and still on the list.'],
      ['Antonio Ricardos', 'General', '1727', 'Madrid'],
      ['José de Mazarredo', 'Admiral', '1745', 'Cádiz']
    ],
    notables: [
      ['Francisco Antonio de Lorenzana', 'Cardinal Archbishop of Toledo', '1722', 'Toledo'],
      ['Gaspar Melchor de Jovellanos', 'Jurist and reformer', '1744-01', 'Madrid'],
      ['María Josefa, Duchess of Osuna', 'Patron of the arts', '1752', 'Madrid'],
      ['Francisco de Goya', 'Painter to the King', '1746-03', 'Madrid']
    ],
    officers: [
      ['Federico Gravina', 'Naval Captain', '1756', 'Cádiz'],
      ['Alejandro Malaspina', 'Naval Captain', '1754', 'Cádiz', 'Fitting out two ships to explore the Pacific.'],
      ['Manuel Godoy', 'Officer of the Royal Guards', '1767-05', 'Madrid', 'The Queen has noticed him.']
    ],
    business: [['Francisco Cabarrús', 'Founder of the Bank of San Carlos', '1752', 'Madrid']]
  },

  portugal: {
    rulers: [
      ['Maria I', 'Queen of Portugal', '1734-12', 'Lisbon', 'Lost her husband, then her eldest son.'],
      ['João, Prince of Brazil', 'Heir to the throne', '1767-05', 'Lisbon'],
      ['Carlota Joaquina', 'Princess of Brazil', '1775-04', 'Lisbon', 'The King of Spain’s daughter.']
    ],
    ministers: [
      ['Tomás Xavier de Lima', 'Chief Minister', '1727', 'Lisbon'],
      ['Luís Pinto de Sousa Coutinho', 'Foreign Minister', '1735', 'Lisbon'],
      ['Martinho de Melo e Castro', 'Minister of the Navy', '1716', 'Lisbon'],
      ['Diogo Inácio de Pina Manique', 'Intendant of Police', '1733', 'Lisbon']
    ],
    commanders: [['João Carlos, Duke of Lafões', 'General', '1719', 'Lisbon', 'Founder of the Academy of Sciences.']]
  },

  dutch: {
    rulers: [
      ['William V of Orange', 'Stadtholder', '1748-03', 'The Hague'],
      ['Wilhelmina of Prussia', 'Princess of Orange', '1751-08', 'The Hague', 'Her brother’s army put the house back in power.'],
      ['William Frederick', 'Hereditary Prince', '1772-08', 'The Hague']
    ],
    ministers: [
      ['Laurens Pieter van de Spiegel', 'Grand Pensionary of Holland', '1737', 'The Hague'],
      ['Gijsbert Karel van Hogendorp', 'Pensionary of Rotterdam', '1762', 'Rotterdam']
    ],
    commanders: [['Jan Hendrik van Kinsbergen', 'Admiral', '1735', 'Amsterdam']],
    business: [['Henry Hope', 'Banker', '1735', 'Amsterdam', 'Lends to half the crowns of Europe.']]
  },

  austria: {
    rulers: [
      ['Joseph II', 'Holy Roman Emperor', '1741-03', 'Vienna', 'Home from the war, and dying of it.'],
      ['Archduke Francis', 'Nephew of the Emperor', '1768-02', 'Vienna', 'Being brought up to rule.'],
      ['Elisabeth of Württemberg', 'Archduchess', '1767-04', 'Vienna'],
      ['Maria Christina', 'Governor of the Austrian Netherlands', '1742-05', 'Brussels'],
      ['Albert of Saxe-Teschen', 'Governor of the Austrian Netherlands', '1738-07', 'Brussels'],
      ['Archduke Ferdinand', 'Governor of Lombardy', '1754-06', 'Milan']
    ],
    ministers: [
      ['Wenzel Anton, Prince of Kaunitz', 'State Chancellor', '1711-02', 'Vienna', 'Has run foreign policy for thirty-six years.'],
      ['Philipp von Cobenzl', 'Vice-Chancellor', '1741', 'Vienna'],
      ['Andreas Hadik', 'President of the War Council', '1711', 'Vienna']
    ],
    commanders: [
      ['Ernst Gideon von Laudon', 'Field Marshal', '1717-02', 'Vienna'],
      ['Franz Moritz von Lacy', 'Field Marshal', '1725-10', 'Vienna'],
      ['Prince Josias of Saxe-Coburg', 'General', '1737-12', 'Czernowitz', 'Commands on the Moldavian front.']
    ],
    notables: [
      ['Christoph Anton Migazzi', 'Cardinal Archbishop of Vienna', '1714', 'Vienna'],
      ['Joseph von Sonnenfels', 'Jurist', '1732', 'Vienna'],
      ['Ignaz von Born', 'Scientist', '1742', 'Vienna'],
      ['Jan Frans Vonck', 'Lawyer', '1743', 'Brussels', 'Plotting a rising in Brabant.'],
      ['Wolfgang Amadeus Mozart', 'Court composer', '1756-01', 'Vienna']
    ],
    officers: [
      ['Karl Mack', 'Staff officer', '1752-08', 'Vienna'],
      ['Joseph Radetzky', 'Lieutenant of Cavalry', '1766-11', 'Temesvár']
    ],
    business: [['Johann Thomas von Trattner', 'Printer and publisher', '1717', 'Vienna']]
  },

  prussia: {
    rulers: [
      ['Frederick William II', 'King of Prussia', '1744-09', 'Berlin'],
      ['Frederica Louisa', 'Queen of Prussia', '1751-10', 'Berlin'],
      ['Crown Prince Frederick William', 'Heir to the throne', '1770-08', 'Potsdam'],
      ['Prince Henry', 'Uncle of the King', '1726-01', 'Berlin', 'Never lost a battle, and is never asked.']
    ],
    ministers: [
      ['Ewald Friedrich von Hertzberg', 'Foreign Minister', '1725-09', 'Berlin'],
      ['Johann Christoph von Wöllner', 'Minister of Justice and Religion', '1732-05', 'Berlin'],
      ['Hans Rudolf von Bischoffwerder', 'Adjutant to the King', '1741', 'Potsdam', 'A Rosicrucian who has the King’s ear.'],
      ['Friedrich Anton von Heinitz', 'Minister of Mines', '1725', 'Berlin']
    ],
    commanders: [['Wichard von Möllendorff', 'General and Governor of Berlin', '1724-01', 'Berlin']],
    notables: [
      ['Immanuel Kant', 'Philosopher', '1724-04', 'Königsberg'],
      ['Friedrich Nicolai', 'Publisher and critic', '1733-03', 'Berlin'],
      ['Carl vom Stein', 'Director of Mines in the West', '1757-10', 'Hamm']
    ],
    officers: [
      ['Gebhard Leberecht von Blücher', 'Officer of Hussars', '1742-12', 'Köslin', 'Serves with the hussars at Stolp.'],
      ['August Neidhardt von Gneisenau', 'Lieutenant of Fusiliers', '1760-10', 'Hirschberg']
    ],
    business: [
      ['Daniel Itzig', 'Court banker', '1723', 'Berlin'],
      ['David Friedländer', 'Silk manufacturer', '1750-12', 'Berlin']
    ]
  },

  saxony: {
    rulers: [
      ['Frederick Augustus III', 'Elector of Saxony', '1750-12', 'Dresden'],
      ['Amalie of Zweibrücken', 'Electress', '1752-05', 'Dresden'],
      ['Prince Anton', 'Brother of the Elector', '1755-12', 'Dresden']
    ],
    ministers: [['Camillo Marcolini', 'Favourite, and Director of the Meissen Porcelain Works', '1739', 'Dresden']],
    business: [
      ['Christian Gottlob Frege', 'Banker', '1747', 'Leipzig'],
      ['Georg Joachim Göschen', 'Publisher', '1752', 'Leipzig']
    ]
  },

  bavaria: {
    rulers: [['Charles Theodore', 'Elector of Bavaria', '1724-12', 'Munich', 'Would sooner have ruled somewhere else.']],
    ministers: [['Matthäus von Vieregg', 'Foreign Minister', '1719', 'Munich']],
    commanders: [['Sir Benjamin Thompson', 'General and reformer of the army', '1753-03', 'Munich', 'Born in Massachusetts. Inventor, and later Count Rumford.']]
  },

  hanover: {
    rulers: [
      ['George III', 'Elector of Hanover', '1738-06', 'Hanover', 'Has never once visited.'],
      ['Charles William Ferdinand', 'Duke of Brunswick', '1735-10', 'Brunswick', 'Thought the finest general in Europe.']
    ],
    commanders: [['Wilhelm von Freytag', 'Field Marshal', '1720', 'Hanover']],
    notables: [['Christian Gottlob Heyne', 'Professor of Classics', '1729', 'Göttingen']],
    officers: [['Gerhard Scharnhorst', 'Lieutenant of Artillery', '1755-11', 'Hanover', 'Teaches at the artillery school.']],
    business: [
      ['Georg Heinrich Sieveking', 'Merchant', '1751', 'Hamburg'],
      ['Caspar Voght', 'Merchant', '1752', 'Hamburg']
    ]
  },

  germany: {
    rulers: [
      ['Friedrich Karl Joseph von Erthal', 'Archbishop-Elector of Mainz', '1719', 'Mainz'],
      ['Clemens Wenceslaus of Saxony', 'Archbishop-Elector of Trier', '1739', 'Koblenz'],
      ['Maximilian Francis of Austria', 'Archbishop-Elector of Cologne', '1756-12', 'Bonn', 'The Emperor’s youngest brother.'],
      ['Charles Eugene', 'Duke of Württemberg', '1728-02', 'Stuttgart'],
      ['Charles Frederick', 'Margrave of Baden', '1728-11', 'Karlsruhe', 'Abolished serfdom six years ago.'],
      ['William IX', 'Landgrave of Hesse-Kassel', '1743-06', 'Kassel', 'Hires out his soldiers.'],
      ['Charles Augustus', 'Duke of Saxe-Weimar', '1757-09', 'Weimar'],
      ['Hieronymus von Colloredo', 'Prince-Archbishop of Salzburg', '1732', 'Salzburg'],
      ['Frederick Francis I', 'Duke of Mecklenburg-Schwerin', '1756', 'Schwerin']
    ],
    ministers: [
      ['Johann Wolfgang von Goethe', 'Privy Councillor and poet', '1749-08', 'Weimar'],
      ['Karl Theodor von Dalberg', 'Governor of Erfurt', '1744-02', 'Erfurt']
    ],
    notables: [
      ['Friedrich Schiller', 'Playwright and historian', '1759-11', 'Weimar'],
      ['Ludwig van Beethoven', 'Court musician', '1770-12', 'Bonn']
    ],
    business: [['Mayer Amschel Rothschild', 'Dealer in coins, and banker', '1744-02', 'Frankfurt']]
  },

  poland: {
    rulers: [
      ['Stanisław II August', 'King of Poland', '1732-01', 'Warsaw', 'Once Catherine’s lover, and crowned by her armies.'],
      ['Michał Poniatowski', 'Primate, and brother of the King', '1736', 'Warsaw'],
      ['Peter von Biron', 'Duke of Courland', '1724', 'Mitau']
    ],
    ministers: [
      ['Stanisław Małachowski', 'Marshal of the Great Sejm', '1736', 'Warsaw'],
      ['Ignacy Potocki', 'Leader of the Patriots', '1750', 'Warsaw']
    ],
    commanders: [
      ['Franciszek Ksawery Branicki', 'Grand Hetman of the Crown', 'c. 1730', 'Bila Tserkva'],
      ['Stanisław Szczęsny Potocki', 'General of Artillery', '1751', 'Uman']
    ],
    notables: [
      ['Hugo Kołłątaj', 'Priest and reformer', '1750-04', 'Warsaw'],
      ['Adam Kazimierz Czartoryski', 'Magnate', '1734', 'Warsaw'],
      ['Izabela Czartoryska', 'Princess and patron', '1746', 'Warsaw'],
      ['Karol Stanisław Radziwiłł', 'Magnate', '1734', 'Nesvizh', 'Keeps his own army.']
    ],
    officers: [['Tadeusz Kościuszko', 'Officer without a post', '1746-02', 'Brest-Litovsk', 'Fought for American independence, and is farming.']],
    business: [
      ['Antoni Protazy Potocki', 'Banker and Black Sea trader', '1761', 'Warsaw'],
      ['Jan Kiliński', 'Master shoemaker', '1760', 'Warsaw']
    ]
  },

  russia: {
    rulers: [
      ['Catherine II', 'Empress of Russia', '1729-05', 'Saint Petersburg', 'Born a minor German princess. They call her the Great.'],
      ['Grand Duke Paul', 'Heir to the throne', '1754-10', 'Gatchina', 'Drills his own little army, and hates his mother.'],
      ['Maria Feodorovna', 'Grand Duchess', '1759-10', 'Gatchina'],
      ['Grand Duke Alexander', 'Grandson of the Empress', '1777-12', 'Saint Petersburg']
    ],
    ministers: [
      ['Grigory Potemkin', 'Prince, and master of the south', '1739-10', 'Kherson'],
      ['Alexander Bezborodko', 'Secretary to the Empress', '1747', 'Saint Petersburg'],
      ['Ivan Osterman', 'Vice-Chancellor', '1725', 'Saint Petersburg'],
      ['Alexander Vyazemsky', 'Procurator General', '1727', 'Saint Petersburg']
    ],
    commanders: [
      ['Pyotr Rumyantsev', 'Field Marshal', '1725-01', 'Kiev'],
      ['Alexander Suvorov', 'General', '1730-11', 'Kherson', 'Has never lost.'],
      ['Nikolai Repnin', 'General', '1734', 'Kherson'],
      ['Mikhail Kutuzov', 'General', '1745-09', 'Kherson', 'Shot through the head at Ochakov, and recovered.'],
      ['Vasily Chichagov', 'Admiral', '1726', 'Kronstadt'],
      ['Fyodor Ushakov', 'Rear-Admiral', '1745-02', 'Sevastopol']
    ],
    notables: [
      ['Yekaterina Dashkova', 'Director of the Academy of Sciences', '1743-03', 'Saint Petersburg'],
      ['Alexander Radishchev', 'Customs official and writer', '1749-08', 'Saint Petersburg', 'Writing a book that will see him exiled.'],
      ['Ivan Kulibin', 'Inventor', '1735', 'Saint Petersburg']
    ],
    officers: [
      ['Matvei Platov', 'Cossack officer', '1753', 'Cherkassk'],
      ['Michael Barclay de Tolly', 'Captain', '1761-12', 'Kherson'],
      ['Pyotr Bagration', 'Officer of Musketeers', '1765', 'Kherson', 'A Georgian prince by descent.']
    ],
    business: [['Charles Gascoigne', 'Ironmaster', '1738', 'Petrozavodsk', 'A Scot who casts the Empress’s cannon.']]
  },

  sweden: {
    rulers: [
      ['Gustav III', 'King of Sweden', '1746-01', 'Stockholm', 'Actor, playwright and autocrat.'],
      ['Sophia Magdalena', 'Queen of Sweden', '1746-07', 'Stockholm'],
      ['Crown Prince Gustav Adolf', 'Heir to the throne', '1778-11', 'Stockholm'],
      ['Charles, Duke of Södermanland', 'Brother of the King, and High Admiral', '1748-10', 'Karlskrona']
    ],
    ministers: [['Gustaf Mauritz Armfelt', 'Favourite of the King', '1757-03', 'Stockholm']],
    commanders: [
      ['Curt von Stedingk', 'Colonel, commanding in the east of Finland', '1746', 'Kuopio'],
      ['Carl August Ehrensvärd', 'Admiral of the coastal fleet', '1745', 'Sveaborg']
    ],
    notables: [
      ['Axel von Fersen the Elder', 'Leader of the nobles', '1719', 'Stockholm'],
      ['Olof Wallquist', 'Bishop of Växjö', '1755', 'Växjö']
    ],
    officers: [['Johan Puke', 'Naval officer', '1751', 'Karlskrona']]
  },

  denmark: {
    rulers: [
      ['Christian VII', 'King of Denmark and Norway', '1749-01', 'Copenhagen'],
      ['Crown Prince Frederick', 'Regent', '1768-01', 'Copenhagen', 'Took power in a palace coup at sixteen.'],
      ['Juliana Maria', 'Queen Dowager', '1729-09', 'Copenhagen', 'Ruled, until that coup.'],
      ['Prince Charles of Hesse', 'Governor of Schleswig-Holstein', '1744-12', 'Schleswig']
    ],
    ministers: [
      ['Andreas Peter Bernstorff', 'Foreign Minister', '1735-08', 'Copenhagen'],
      ['Christian Ditlev Reventlow', 'Land reformer', '1748', 'Copenhagen'],
      ['Ernst Schimmelmann', 'Minister of Finance', '1747', 'Copenhagen']
    ],
    officers: [['Olfert Fischer', 'Naval Captain', '1747', 'Copenhagen']],
    business: [
      ['Frédéric de Coninck', 'Shipowner', '1740', 'Copenhagen'],
      ['Bernt Anker', 'Timber merchant', '1746', 'Christiania']
    ]
  },

  swiss: {
    rulers: [['Niklaus Friedrich von Steiger', 'Mayor of Bern', '1729', 'Bern', 'The chief magistrate of the strongest canton.']],
    notables: [
      ['Johann Kaspar Lavater', 'Pastor and writer', '1741-11', 'Zürich'],
      ['Johann Heinrich Pestalozzi', 'Teacher and reformer', '1746-01', 'Zürich'],
      ['Peter Ochs', 'City secretary', '1752', 'Basel']
    ]
  },

  sardinia: {
    rulers: [
      ['Victor Amadeus III', 'King of Sardinia', '1726-06', 'Turin'],
      ['Charles Emmanuel', 'Prince of Piedmont', '1751-05', 'Turin'],
      ['Clotilde of France', 'Princess of Piedmont', '1759-09', 'Turin', 'Sister of Louis XVI.'],
      ['Victor Emmanuel, Duke of Aosta', 'Second son of the King', '1759-07', 'Turin']
    ],
    notables: [['Joseph de Maistre', 'Senator and writer', '1753-04', 'Chambéry']]
  },

  genoa: { rulers: [['Raffaele Agostino De Ferrari', 'Doge of Genoa', '1732-07', 'Genoa', 'Serves two years, like every Doge, and his are nearly up.']] },

  venice: {
    rulers: [['Ludovico Manin', 'Doge of Venice', '1725-05', 'Venice', 'Elected in March. He is said to have wept.']],
    ministers: [
      ['Andrea Memmo', 'Procurator of Saint Mark', '1729', 'Venice'],
      ['Francesco Pesaro', 'Procurator of Saint Mark', '1740', 'Venice']
    ],
    commanders: [['Angelo Emo', 'Admiral of the fleet', '1731', 'Corfu', 'Has been bombarding Tunis on and off for five years.']]
  },

  ragusa: {},

  duchies: {
    rulers: [
      ['Ferdinand of Bourbon', 'Duke of Parma', '1751-01', 'Parma'],
      ['Maria Amalia of Austria', 'Duchess of Parma', '1746-02', 'Parma'],
      ['Ercole III d’Este', 'Duke of Modena', '1727-11', 'Modena', 'Very rich, and very careful with it.']
    ],
    business: [['Giambattista Bodoni', 'Printer to the Duke', '1740-02', 'Parma']]
  },

  tuscany: {
    rulers: [
      ['Peter Leopold', 'Grand Duke of Tuscany', '1747-05', 'Florence', 'Heir to his brother the Emperor.'],
      ['Maria Luisa of Spain', 'Grand Duchess', '1745-11', 'Florence'],
      ['Archduke Ferdinand', 'Second son of the Grand Duke', '1769-06', 'Florence']
    ],
    ministers: [['Francesco Maria Gianni', 'Councillor and reformer', '1728', 'Florence']],
    notables: [['Scipione de’ Ricci', 'Bishop of Pistoia', '1741', 'Pistoia', 'His reforms have alarmed Rome.']],
    business: [['Lorenzo Ginori', 'Porcelain manufacturer', '1734', 'Florence']]
  },

  papal: {
    rulers: [['Pius VI', 'Pope', '1717-12', 'Rome', 'Builder, drainer of marshes, and generous uncle.']],
    ministers: [
      ['Ignazio Boncompagni Ludovisi', 'Cardinal Secretary of State', '1743', 'Rome'],
      ['Fabrizio Ruffo', 'Treasurer General', '1744-09', 'Rome'],
      ['Luigi Braschi Onesti', 'Nephew of the Pope', '1745', 'Rome']
    ],
    notables: [
      ['Barnaba Chiaramonti', 'Cardinal Bishop of Imola', '1742-08', 'Faenza'],
      ['Luigi Galvani', 'Physician', '1737-09', 'Bologna', 'Makes dead frogs kick.'],
      ['Ercole Consalvi', 'Official of the Curia', '1757-06', 'Rome']
    ]
  },

  naples: {
    rulers: [
      ['Ferdinand IV', 'King of Naples and Sicily', '1751-01', 'Naples', 'Sells his own fish in the market.'],
      ['Maria Carolina of Austria', 'Queen of Naples', '1752-08', 'Naples', 'Marie Antoinette’s sister, and the real ruler.'],
      ['Francis, Duke of Calabria', 'Heir to the throne', '1777-08', 'Naples']
    ],
    ministers: [
      ['Domenico Caracciolo', 'Chief Minister', '1715', 'Naples'],
      ['Sir John Acton', 'Minister of War and the Navy', '1736-06', 'Naples']
    ],
    notables: [['Eleonora Fonseca Pimentel', 'Poet', '1752-01', 'Naples']],
    officers: [['Francesco Caracciolo', 'Naval Captain', '1752-01', 'Naples']]
  },

  malta: {
    rulers: [['Emmanuel de Rohan-Polduc', 'Grand Master of the Order of Saint John', '1725-04', 'Valletta']],
    ministers: [['Jean de Bosredon de Ransijat', 'Secretary of the Treasury', '1743', 'Valletta']]
  },

  ottoman: {
    rulers: [
      ['Selim III', 'Sultan', '1761-12', 'Constantinople', 'Means to remake the army, if it lets him.'],
      ['Mihrişah', 'Valide Sultan', 'c. 1745', 'Constantinople', 'Mother of the Sultan.']
    ],
    ministers: [
      ['Koca Yusuf Pasha', 'Grand Vizier', 'c. 1730', 'Constantinople'],
      ['Ebubekir Ratib', 'Scribe and adviser', '1750', 'Constantinople']
    ],
    commanders: [
      ['Cezayirli Hasan Pasha', 'Admiral of the fleet', '1713', 'Constantinople', 'Keeps a tame lion.'],
      ['Nicholas Mavrogenes', 'Prince of Wallachia', '1735', 'Bucharest', 'Raised an army of his own for the Sultan.'],
      ['Jezzar Ahmed Pasha', 'Governor of Sidon', 'c. 1720', 'Acre', 'His name means the Butcher.'],
      ['Ali Pasha', 'Governor of Janina', '1740', 'Janina'],
      ['Kara Mahmud Pasha', 'Governor of Scutari', '1749', 'Scutari', 'Often in revolt.'],
      ['Süleyman the Great', 'Pasha of Baghdad', 'c. 1724', 'Baghdad']
    ],
    notables: [
      ['Petar Petrović-Njegoš', 'Prince-Bishop of Montenegro', '1748', 'Cetinje'],
      ['Rigas Feraios', 'Secretary and writer', '1757', 'Bucharest', 'Dreams of a free Greece.']
    ],
    officers: [['Osman Pazvantoğlu', 'Soldier', '1758', 'Vidin']]
  },

  egypt: {
    rulers: [['Ismail Bey', 'Shaykh al-Balad', 'c. 1730', 'Cairo', 'Head of the beys, for as long as he can hold Cairo.']],
    commanders: [
      ['Murad Bey', 'Mamluk lord', 'c. 1750', 'Girga', 'Driven south, and waiting.'],
      ['Ibrahim Bey', 'Mamluk lord', '1735', 'Girga']
    ],
    notables: [
      ['Abd al-Rahman al-Jabarti', 'Scholar and chronicler', '1753', 'Cairo'],
      ['Umar Makram', 'Religious leader', 'c. 1750', 'Asyut']
    ]
  },

  tripoli: {
    rulers: [
      ['Ali Karamanli', 'Pasha of Tripoli', 'c. 1730', 'Tripoli'],
      ['Hasan Karamanli', 'Bey, and eldest son', 'c. 1760', 'Tripoli'],
      ['Yusuf Karamanli', 'Youngest son', 'c. 1766', 'Tripoli', 'Not content to be the youngest.']
    ]
  },

  tunis: {
    rulers: [['Hammuda Pasha', 'Bey of Tunis', '1759', 'Tunis']],
    ministers: [['Yusuf Sahib al-Taba', 'Keeper of the Seal', 'c. 1765', 'Tunis']]
  },

  algiers: {
    rulers: [['Muhammad ben Othman', 'Dey of Algiers', '1710', 'Algiers']],
    commanders: [['Salah Bey', 'Bey of Constantine', '1725', 'Constantine']],
    business: [['Naphtali Busnach', 'Grain merchant', 'c. 1750', 'Algiers']]
  },

  morocco: {
    rulers: [
      ['Mohammed III', 'Sultan of Morocco', 'c. 1710', 'Marrakesh'],
      ['Moulay Yazid', 'Son of the Sultan', '1750', 'Tetuan', 'In rebellion, and in sanctuary.'],
      ['Moulay Slimane', 'Son of the Sultan', '1766', 'Fez']
    ]
  },

  persia: {
    rulers: [
      ['Agha Mohammad Khan', 'Lord of the Qajars', '1742-03', 'Tehran'],
      ['Lotf Ali Khan', 'Heir of the Zands', 'c. 1769', 'Shiraz', 'Has a murdered father to avenge.'],
      ['Baba Khan', 'Nephew of Agha Mohammad', '1772-09', 'Tehran']
    ],
    ministers: [['Hajji Ebrahim', 'Mayor of Shiraz', '1745', 'Shiraz', 'Every ruler needs him.']],
    commanders: [['Ibrahim Khalil Khan', 'Khan of Karabagh', '1732', 'Shusha']]
  },

  georgia: {
    rulers: [
      ['Erekle II', 'King of Kartli and Kakheti', '1720-11', 'Tiflis', 'Frederick the Great is said to have admired him.'],
      ['Darejan Dadiani', 'Queen of Kartli and Kakheti', '1734', 'Tiflis'],
      ['Prince Giorgi', 'Heir to the throne', '1746-11', 'Tiflis'],
      ['Solomon II', 'King of Imereti', '1772', 'Kutaisi']
    ]
  }
};

/*
 * The Legacy of those who start with more, or less, than their post would bring.
 * Everyone else's comes from `legacy` in data/names.js.
 */
window.CONTENT.legacyOf = {
  'france/Napoleone Buonaparte': 8, 'france/Marie Antoinette': 16, 'france/Gilbert, Marquis of Lafayette': 16, 'france/Louis-Antoine de Bougainville': 15,
  'france/Jean-Baptiste, Count of Rochambeau': 15, 'france/Antoine Lavoisier': 14, 'france/Honoré, Count of Mirabeau': 10, 'france/Jean-Paul Marat': 4,
  'france/Camille Desmoulins': 3, 'france/Maximilien Robespierre': 4, 'france/Georges Danton': 4, 'france/André Masséna': 3,
  'britain/William Pitt the Younger': 18, 'britain/Horatio Nelson': 8, 'britain/Arthur Wesley': 5, 'britain/Adam Smith': 18, 'britain/James Watt': 14,
  'britain/Josiah Wedgwood': 10, 'britain/Sir Richard Arkwright': 10, 'britain/Edmund Burke': 12, 'britain/Charles James Fox': 12, 'britain/Mary Wollstonecraft': 4,
  'spain/Francisco de Goya': 9, 'austria/Wolfgang Amadeus Mozart': 16, 'austria/Ernst Gideon von Laudon': 18, 'austria/Wenzel Anton, Prince of Kaunitz': 18,
  'prussia/Immanuel Kant': 16, 'prussia/Prince Henry': 16, 'germany/Johann Wolfgang von Goethe': 16, 'germany/Friedrich Schiller': 11, 'germany/Ludwig van Beethoven': 4,
  'germany/Mayer Amschel Rothschild': 4, 'poland/Tadeusz Kościuszko': 9, 'russia/Catherine II': 30, 'russia/Grigory Potemkin': 20, 'russia/Alexander Suvorov': 18,
  'sweden/Gustav III': 22, 'tuscany/Peter Leopold': 22, 'georgia/Erekle II': 22, 'hanover/Charles William Ferdinand': 18, 'papal/Pius VI': 22, 'hanover/George III': 25
};

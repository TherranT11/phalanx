/*
 * Who the real people of 1789 are to each other. Brothers and sisters are worked out from
 * the families. Invented people get invented families; see game/families.js.
 *
 * A family is [father, mother, [children]], with null for a parent who is dead or left out.
 * Someone in data/people.js goes by name, with the nation first if it is another one
 * ('austria/Joseph II'). Anyone else is written out in full, the first time, as
 *   'name | m or f | year of birth, and month if known | city | career, if any'
 * and after that by name as well.
 *
 * `ties` are for everything else: [one, other, what the other is to the first, and the reverse].
 */
// Women in data/people.js who are nobody's wife or mother below
window.CONTENT.women = ['britain/Mary Wollstonecraft', 'naples/Eleonora Fonseca Pimentel'];

window.CONTENT.families = {
  france: {
    families: [
      ['Louis XVI', 'Marie Antoinette', ['Marie-Thérèse of France | f | 1778-12 | Versailles | Princess', 'Louis Joseph', 'Louis Charles | m | 1785-03 | Versailles | Duke of Normandy']],
      [null, null, ['Louis XVI', 'Louis, Count of Provence', 'Charles, Count of Artois', 'sardinia/Clotilde of France', 'Élisabeth of France | f | 1764-05 | Versailles | Princess']],
      ['Louis, Count of Provence', 'Marie Joséphine of Savoy | f | 1753-09 | Versailles | Countess of Provence', []],
      ['Charles, Count of Artois', 'Maria Theresa of Savoy | f | 1756-01 | Versailles | Countess of Artois', ['Louis Antoine | m | 1775-08 | Versailles | Duke of Angoulême', 'Charles Ferdinand | m | 1778-01 | Versailles | Duke of Berry']],
      ['Louis Philippe, Duke of Orléans', 'Louise Marie Adélaïde | f | 1753-03 | Paris | Duchess of Orléans', ['Louis Philippe, Duke of Chartres | m | 1773-10 | Paris | Prince', 'Antoine, Duke of Montpensier | m | 1775-07 | Paris | Prince', 'Adélaïde of Orléans | f | 1777-08 | Paris | Princess', 'Louis Charles, Count of Beaujolais | m | 1779-10 | Paris | Prince']],
      ['Jacques Necker', 'Suzanne Curchod | f | 1737-06 | Versailles | Hostess of a salon', ['Germaine de Staël | f | 1766-04 | Paris | Writer']],
      ['Gilbert, Marquis of Lafayette', 'Adrienne de Noailles | f | 1759-11 | Paris | Marquise of Lafayette', ['Anastasie de Lafayette | f | 1777-07 | Paris', 'Georges Washington de Lafayette | m | 1779-12 | Paris', 'Virginie de Lafayette | f | 1782-09 | Paris']],
      ['Jean-Baptiste, Count of Rochambeau', null, ['Donatien de Rochambeau | m | 1755-04 | Paris | Colonel']],
      ['Victor François, Duke of Broglie', null, ['Victor Claude de Broglie | m | 1756-09 | Colmar | Colonel and deputy']],
      ['Louis-Antoine de Bougainville', 'Flore de Montendre | f | 1760 | Brest', ['Hyacinthe de Bougainville | m | 1781-12 | Brest']],
      ['Victor de Mirabeau | m | 1715-10 | Paris | Economist', null, ['Honoré, Count of Mirabeau', 'André, Viscount of Mirabeau | m | 1754-11 | Limoges | Colonel and deputy']],
      ['Honoré, Count of Mirabeau', 'Émilie de Marignane | f | 1752 | Aix', []],
      ['Nicolas de Condorcet', 'Sophie de Grouchy | f | 1764 | Paris | Hostess of a salon', []],
      [null, null, ['Maximilien Robespierre', 'Charlotte de Robespierre | f | 1760-02 | Arras', 'Augustin Robespierre | m | 1763-01 | Arras | Lawyer']],
      ['Georges Danton', 'Gabrielle Charpentier | f | 1760 | Paris', []],
      [null, 'Olympe de Gouges', ['Pierre Aubry | m | 1766-08 | Paris | Soldier']],
      [null, null, ['Lazare Carnot', 'Claude-Marie Carnot | m | 1755-07 | Calais | Captain of Engineers']],
      [null, 'Letizia Buonaparte | f | 1750-08 | Ajaccio | Landowner’s widow', ['Joseph Buonaparte | m | 1768-01 | Bastia | Lawyer', 'Napoleone Buonaparte', 'Lucien Buonaparte | m | 1775-05 | Ajaccio', 'Elisa Buonaparte | f | 1777-01 | Versailles | Pupil at Saint-Cyr', 'Louis Buonaparte | m | 1778-09 | Ajaccio', 'Pauline Buonaparte | f | 1780-10 | Ajaccio', 'Caroline Buonaparte | f | 1782-03 | Ajaccio', 'Jérôme Buonaparte | m | 1784-11 | Ajaccio']],
      [null, null, ['Jean-Baptiste Bernadotte', 'Jean Bernadotte | m | 1754 | Pau']],
      ['Antoine Lavoisier', 'Marie-Anne Paulze | f | 1758-01 | Paris | Chemist', []],
      ['Abraham-Louis Breguet', null, ['Antoine-Louis Breguet | m | 1776-08 | Paris']]
    ],
    ties: [
      ['Marie Antoinette', 'sweden/Axel von Fersen', 'Friend', 'Friend'],
      ['Maximilien Robespierre', 'Camille Desmoulins', 'School friend', 'School friend'],
      ['Georges Danton', 'Camille Desmoulins', 'Friend', 'Friend'],
      ['Honoré, Count of Mirabeau', 'Charles Maurice de Talleyrand', 'Ally', 'Ally'],
      ['Louis XVI', 'Jacques Necker', 'Minister', 'Your King'],
      ['Gilbert, Marquis of Lafayette', 'Louis Philippe, Duke of Orléans', 'Rival', 'Rival']
    ]
  },
  britain: {
    families: [
      ['George III', 'Charlotte of Mecklenburg-Strelitz', ['George, Prince of Wales', 'Frederick, Duke of York', 'William, Duke of Clarence | m | 1765-08 | London | Naval Captain', 'Charlotte, Princess Royal | f | 1766-09 | London | Princess', 'Prince Edward | m | 1767-11 | London | Army officer', 'Princess Augusta | f | 1768-11 | London', 'Princess Elizabeth | f | 1770-05 | London', 'Prince Ernest | m | 1771-06 | London', 'Prince Augustus | m | 1773-01 | London', 'Prince Adolphus | m | 1774-02 | London', 'Princess Mary | f | 1776-04 | London', 'Princess Sophia | f | 1777-11 | London', 'Princess Amelia | f | 1783-08 | London']],
      [null, null, ['George III', 'hanover/Augusta of Great Britain']],
      [null, 'Hester, Countess of Chatham | f | 1720-11 | Salisbury | Widow of the Elder Pitt', ['John, Earl of Chatham', 'William Pitt the Younger']],
      ['John, Earl of Chatham', 'Mary Townshend | f | 1762 | London | Countess of Chatham', []],
      [null, null, ['George, Marquess of Buckingham', 'William Grenville | m | 1759-10 | London | Speaker of the House of Commons']],
      ['George, Marquess of Buckingham', null, ['Richard, Earl Temple | m | 1776-03 | London']],
      ['Henry Dundas', null, ['Robert Dundas | m | 1771-03 | Edinburgh']],
      [null, null, ['Samuel, Lord Hood', 'Sir Alexander Hood | m | 1726-12 | London | Admiral']],
      ['Edmund Burke', 'Jane Nugent | f | 1734 | London', ['Richard Burke | m | 1758-02 | London | Lawyer']],
      ['Richard Brinsley Sheridan', 'Elizabeth Linley | f | 1754-09 | London | Singer', ['Tom Sheridan | m | 1775-11 | London']],
      ['William, Duke of Devonshire | m | 1748-12 | London | Duke', 'Georgiana, Duchess of Devonshire', ['Georgiana Cavendish | f | 1783-07 | London', 'Harriet Cavendish | f | 1785-08 | London']],
      [null, null, ['Georgiana, Duchess of Devonshire', 'Harriet, Viscountess Duncannon | f | 1761-06 | London']],
      [null, null, ['Mary Wollstonecraft', 'Eliza Bishop | f | 1763 | London | Teacher', 'Everina Wollstonecraft | f | 1765 | London | Teacher']],
      ['Theobald Wolfe Tone', 'Matilda Tone | f | 1769-06 | Dublin', ['Maria Tone | f | 1786 | Dublin']],
      ['Edmund Nelson | m | 1722-03 | Norwich | Clergyman', null, ['Horatio Nelson']],
      ['Horatio Nelson', 'Frances Nisbet | f | 1758 | Norwich', []],
      [null, 'Anne, Countess of Mornington | f | 1742-06 | London | Widow', ['Richard, Earl of Mornington | m | 1760-06 | London | Member of Parliament', 'William Wesley | m | 1763-05 | London', 'Anne Wesley | f | 1768-03 | London', 'Arthur Wesley', 'Gerald Wesley | m | 1770-12 | Cambridge', 'Henry Wesley | m | 1773-01 | London']],
      ['Matthew Boulton', null, ['Anne Boulton | f | 1768 | Birmingham', 'Matthew Robinson Boulton | m | 1770-08 | Birmingham']],
      ['James Watt', 'Ann MacGregor | f | c. 1740 | Birmingham', ['Gregory Watt | m | 1777 | Birmingham']],
      ['James Watt', null, ['James Watt the Younger | m | 1769-02 | Manchester | Clerk']],
      ['Sir Richard Arkwright', null, ['Richard Arkwright the Younger | m | 1755-12 | Derby | Cotton mill owner']],
      ['Josiah Wedgwood', 'Sarah Wedgwood | f | 1734 | Derby', ['Susannah Wedgwood | f | 1765 | Derby', 'John Wedgwood | m | 1766 | Derby', 'Josiah Wedgwood the Younger | m | 1769 | Derby', 'Tom Wedgwood | m | 1771-05 | Derby']],
      ['Francis Baring', 'Harriet Herring | f | 1750 | London', ['Thomas Baring | m | 1772-06 | London', 'Alexander Baring | m | 1774-10 | London']],
      ['David Dale', null, ['Caroline Dale | f | 1778 | Glasgow']],
      ['Arthur Guinness', 'Olivia Whitmore | f | 1742 | Dublin', ['Arthur Guinness the Younger | m | 1768 | Dublin | Brewer']]
    ],
    ties: [
      ['William Pitt the Younger', 'Charles James Fox', 'Rival', 'Rival'],
      ['William Pitt the Younger', 'William Wilberforce', 'Friend', 'Friend'],
      ['William Pitt the Younger', 'Henry Dundas', 'Ally', 'Ally'],
      ['William Pitt the Younger', 'George, Marquess of Buckingham', 'Cousin', 'Cousin'],
      ['Charles James Fox', 'Georgiana, Duchess of Devonshire', 'Friend', 'Friend'],
      ['Charles James Fox', 'Edmund Burke', 'Ally', 'Ally'],
      ['Charles James Fox', 'Elizabeth Armistead | f | 1750-07 | London', 'Companion', 'Companion'],
      ['George, Prince of Wales', 'Charles James Fox', 'Ally', 'Patron'],
      ['Horatio Nelson', 'Cuthbert Collingwood', 'Friend', 'Friend'],
      ['Horatio Nelson', 'Josiah Nisbet | m | 1780-05 | Norwich', 'Stepson', 'Stepfather'],
      ['Arthur Wesley', 'George, Marquess of Buckingham', 'Patron', 'Aide-de-camp'],
      ['Matthew Boulton', 'James Watt', 'Partner', 'Partner'],
      ['Matthew Boulton', 'Josiah Wedgwood', 'Friend', 'Friend']
    ]
  },
  spain: {
    families: [
      ['Charles IV', 'Maria Luisa of Parma', ['portugal/Carlota Joaquina', 'Maria Amalia | f | 1779-01 | Madrid | Infanta', 'Maria Luisa | f | 1782-07 | Madrid | Infanta', 'Ferdinand', 'Carlos | m | 1788-03 | Madrid | Infante']],
      [null, null, ['Charles IV', 'naples/Ferdinand IV', 'tuscany/Maria Luisa of Spain']],
      [null, null, ['Maria Luisa of Parma', 'duchies/Ferdinand of Bourbon']],
      ['Pedro, Duke of Osuna | m | 1755-08 | Madrid | General', 'María Josefa, Duchess of Osuna', []],
      ['Francisco de Goya', 'Josefa Bayeu | f | 1747 | Madrid', ['Javier Goya | m | 1784-12 | Madrid']],
      ['Francisco Cabarrús', null, ['Teresa Cabarrús | f | 1773-07 | Madrid | Marquise of Fontenay']]
    ],
    ties: [
      ['José Moñino, Count of Floridablanca', 'Pedro, Count of Aranda', 'Rival', 'Rival'],
      ['Maria Luisa of Parma', 'Manuel Godoy', 'Favourite', 'Patron'],
      ['María Josefa, Duchess of Osuna', 'Francisco de Goya', 'Painter', 'Patron'],
      ['Gaspar Melchor de Jovellanos', 'Francisco Cabarrús', 'Friend', 'Friend'],
      ['Gaspar Melchor de Jovellanos', 'Francisco de Goya', 'Friend', 'Friend']
    ]
  },
  portugal: {
    families: [
      [null, 'Maria I', ['João, Prince of Brazil']],
      ['João, Prince of Brazil', 'Carlota Joaquina', []]
    ]
  },
  dutch: {
    families: [
      ['William V of Orange', 'Wilhelmina of Prussia', ['Louise of Orange | f | 1770-11 | The Hague | Princess', 'William Frederick', 'Frederick of Orange | m | 1774-02 | The Hague | Prince']],
      [null, null, ['prussia/Frederick William II', 'Wilhelmina of Prussia']]
    ],
    ties: [['William V of Orange', 'Laurens Pieter van de Spiegel', 'Adviser', 'Your Stadtholder']]
  },
  austria: {
    families: [
      [null, null, ['Maria Christina', 'Joseph II', 'duchies/Maria Amalia of Austria', 'tuscany/Peter Leopold', 'naples/Maria Carolina of Austria', 'Archduke Ferdinand', 'france/Marie Antoinette', 'germany/Maximilian Francis of Austria']],
      ['Albert of Saxe-Teschen', 'Maria Christina', []],
      [null, null, ['Albert of Saxe-Teschen', 'germany/Clemens Wenceslaus of Saxony']],
      ['tuscany/Peter Leopold', 'tuscany/Maria Luisa of Spain', ['Archduke Francis', 'tuscany/Archduke Ferdinand', 'saxony/Maria Theresa of Austria']],
      ['Archduke Francis', 'Elisabeth of Württemberg', []],
      [null, null, ['Elisabeth of Württemberg', 'russia/Maria Feodorovna']],
      ['Archduke Ferdinand', 'Maria Beatrice d’Este | f | 1750-04 | Milan | Archduchess', []],
      ['Wenzel Anton, Prince of Kaunitz', null, ['Ernst Christoph of Kaunitz | m | 1737-06 | Vienna | Courtier']],
      ['Wolfgang Amadeus Mozart', 'Constanze Mozart | f | 1762-01 | Vienna | Singer', ['Karl Thomas Mozart | m | 1784-09 | Vienna']],
      [null, null, ['Wolfgang Amadeus Mozart', 'Maria Anna Mozart | f | 1751-07 | Salzburg | Musician']]
    ],
    ties: [
      ['Joseph II', 'Archduke Francis', 'Nephew', 'Uncle'],
      ['Joseph II', 'Wenzel Anton, Prince of Kaunitz', 'Chancellor', 'Your Emperor'],
      ['Joseph II', 'Wolfgang Amadeus Mozart', 'Court composer', 'Patron'],
      ['Ernst Gideon von Laudon', 'Franz Moritz von Lacy', 'Rival', 'Rival'],
      ['Ignaz von Born', 'Wolfgang Amadeus Mozart', 'Fellow Freemason', 'Fellow Freemason'],
      ['Prince Josias of Saxe-Coburg', 'russia/Alexander Suvorov', 'Comrade in arms', 'Comrade in arms']
    ]
  },
  prussia: {
    families: [
      ['Frederick William II', 'Frederica Louisa', ['Crown Prince Frederick William', 'Prince Louis | m | 1773-11 | Potsdam | Prince', 'Princess Wilhelmine | f | 1774-11 | Berlin | Princess', 'Princess Auguste | f | 1780-05 | Berlin | Princess', 'Prince Heinrich | m | 1781-12 | Berlin | Prince', 'Prince Wilhelm | m | 1783-07 | Berlin | Prince']],
      ['Daniel Itzig', null, ['Blümchen Itzig | f | 1752 | Berlin']],
      ['David Friedländer', 'Blümchen Itzig', []],
      ['Gebhard Leberecht von Blücher', 'Karoline von Mehling | f | c. 1756 | Köslin', ['Franz von Blücher | m | 1778 | Köslin']]
    ],
    ties: [
      ['Frederick William II', 'Prince Henry', 'Uncle', 'Nephew'],
      ['Frederick William II', 'Hans Rudolf von Bischoffwerder', 'Favourite', 'Your King'],
      ['Johann Christoph von Wöllner', 'Hans Rudolf von Bischoffwerder', 'Ally', 'Ally'],
      ['Johann Christoph von Wöllner', 'Ewald Friedrich von Hertzberg', 'Rival', 'Rival'],
      ['Immanuel Kant', 'Friedrich Nicolai', 'Critic', 'Philosopher you mock']
    ]
  },
  saxony: {
    families: [
      ['Frederick Augustus III', 'Amalie of Zweibrücken', ['Princess Maria Augusta | f | 1782-06 | Dresden | Princess']],
      [null, null, ['Frederick Augustus III', 'Prince Anton', 'Prince Maximilian | m | 1759-04 | Dresden | Prince']],
      ['Prince Anton', 'Maria Theresa of Austria | f | 1767-01 | Dresden | Princess', []]
    ],
    ties: [['Frederick Augustus III', 'Camillo Marcolini', 'Favourite', 'Your Elector']]
  },
  bavaria: {
    families: [['Charles Theodore', 'Elisabeth Auguste of Sulzbach | f | 1721-01 | Mannheim | Electress', []]],
    ties: [['Charles Theodore', 'Sir Benjamin Thompson', 'Adviser', 'Your Elector']]
  },
  hanover: {
    families: [['Charles William Ferdinand', 'Augusta of Great Britain | f | 1737-07 | Brunswick | Duchess of Brunswick', ['Charles George | m | 1766-02 | Brunswick | Hereditary Prince', 'Caroline of Brunswick | f | 1768-05 | Brunswick | Princess', 'Frederick William of Brunswick | m | 1771-10 | Brunswick | Army officer']],
      ['Georg Heinrich Sieveking', 'Johanna Reimarus | f | 1760 | Hamburg', []],
      ['Gerhard Scharnhorst', 'Klara Schmalz | f | 1762 | Hanover', []]],
    ties: [
      ['George III', 'britain/Charlotte of Mecklenburg-Strelitz', 'Wife', null],
      ['George III', 'britain/George, Prince of Wales', 'Son', null],
      ['George III', 'Augusta of Great Britain', 'Sister', null],
      ['Georg Heinrich Sieveking', 'Caspar Voght', 'Partner', 'Partner']
    ]
  },
  germany: {
    families: [
      ['Charles Eugene', 'Franziska von Hohenheim | f | 1748-01 | Stuttgart | Duchess of Württemberg', []],
      ['Charles Frederick', null, ['Charles Louis of Baden | m | 1755-02 | Karlsruhe | Hereditary Prince']],
      ['William IX', 'Wilhelmina Caroline of Denmark | f | 1747-07 | Kassel | Landgravine', ['William of Hesse | m | 1777-07 | Kassel | Prince']],
      [null, null, ['William IX', 'denmark/Prince Charles of Hesse']],
      [null, null, ['Wilhelmina Caroline of Denmark', 'denmark/Christian VII', 'sweden/Sophia Magdalena', 'denmark/Louise of Denmark']],
      ['Charles Augustus', 'Louise of Hesse-Darmstadt | f | 1757-01 | Weimar | Duchess of Saxe-Weimar', ['Charles Frederick of Saxe-Weimar | m | 1783-02 | Weimar', 'Caroline of Saxe-Weimar | f | 1786-07 | Weimar']],
      [null, 'Anna Amalia | f | 1739-10 | Weimar | Duchess Dowager', ['Charles Augustus']],
      ['Johann van Beethoven | m | c. 1740 | Bonn | Court singer', null, ['Ludwig van Beethoven', 'Kaspar van Beethoven | m | 1774-04 | Bonn', 'Johann van Beethoven the Younger | m | 1776-10 | Bonn']],
      ['Mayer Amschel Rothschild', 'Gutle Schnapper | f | 1753-08 | Frankfurt', ['Schönche Rothschild | f | 1771-08 | Frankfurt', 'Amschel Rothschild | m | 1773-06 | Frankfurt', 'Salomon Rothschild | m | 1774-09 | Frankfurt', 'Nathan Rothschild | m | 1777-09 | Frankfurt', 'Carl Rothschild | m | 1788-04 | Frankfurt']]
    ],
    ties: [
      ['Charles Augustus', 'Johann Wolfgang von Goethe', 'Friend', 'Friend and patron'],
      ['Johann Wolfgang von Goethe', 'Christiane Vulpius | f | 1765-06 | Weimar', 'Companion', 'Companion'],
      ['Friedrich Schiller', 'Charlotte von Lengefeld | f | 1766-11 | Weimar', 'Sweetheart', 'Sweetheart'],
      ['Maximilian Francis of Austria', 'Ludwig van Beethoven', 'Court musician', 'Patron'],
      ['William IX', 'Mayer Amschel Rothschild', 'Coin dealer', 'Patron'],
      ['Charles Eugene', 'austria/Elisabeth of Württemberg', 'Niece', 'Uncle'],
      ['Friedrich Karl Joseph von Erthal', 'Karl Theodor von Dalberg', 'Chosen successor', 'Your Elector']
    ]
  },
  poland: {
    families: [
      [null, null, ['Stanisław II August', 'Michał Poniatowski']],
      ['Peter von Biron', 'Dorothea von Medem | f | 1761-02 | Mitau | Duchess of Courland', ['Wilhelmine von Biron | f | 1781-02 | Mitau | Princess', 'Pauline von Biron | f | 1782-02 | Mitau | Princess', 'Johanna von Biron | f | 1783-06 | Mitau | Princess']],
      ['Franciszek Ksawery Branicki', 'Aleksandra Engelhardt | f | 1754 | Bila Tserkva | Countess', []],
      ['Stanisław Szczęsny Potocki', 'Józefina Mniszech | f | 1752 | Uman | Countess', []],
      ['Adam Kazimierz Czartoryski', 'Izabela Czartoryska', ['Maria Czartoryska | f | 1768-03 | Warsaw | Princess', 'Adam Jerzy Czartoryski | m | 1770-01 | Warsaw | Prince', 'Konstanty Czartoryski | m | 1773-10 | Warsaw | Prince', 'Zofia Czartoryska | f | 1778-09 | Warsaw | Princess']],
      [null, null, ['Ignacy Potocki', 'Stanisław Kostka Potocki | m | 1755-11 | Warsaw | Politician']],
      [null, null, ['Tadeusz Kościuszko', 'Anna Estko | f | 1741 | Brest-Litovsk']]
    ],
    ties: [
      ['Stanisław II August', 'russia/Catherine II', 'Once your lover', 'Once your lover'],
      ['Stanisław II August', 'Józef Poniatowski | m | 1763-05 | Warsaw | Officer', 'Nephew', 'Uncle'],
      ['Ignacy Potocki', 'Hugo Kołłątaj', 'Ally', 'Ally'],
      ['Ignacy Potocki', 'Stanisław Szczęsny Potocki', 'Rival', 'Rival'],
      ['Stanisław Małachowski', 'Hugo Kołłątaj', 'Ally', 'Ally'],
      ['Aleksandra Engelhardt', 'russia/Grigory Potemkin', 'Uncle', 'Niece']
    ]
  },
  russia: {
    families: [
      [null, 'Catherine II', ['Grand Duke Paul']],
      ['Grand Duke Paul', 'Maria Feodorovna', ['Grand Duke Alexander', 'Grand Duke Constantine | m | 1779-05 | Saint Petersburg | Grand Duke', 'Grand Duchess Alexandra | f | 1783-08 | Saint Petersburg | Grand Duchess', 'Grand Duchess Elena | f | 1784-12 | Saint Petersburg | Grand Duchess', 'Grand Duchess Maria | f | 1786-02 | Saint Petersburg | Grand Duchess', 'Grand Duchess Catherine | f | 1788-05 | Saint Petersburg | Grand Duchess']],
      ['Pyotr Rumyantsev', null, ['Nikolai Rumyantsev | m | 1754-04 | Saint Petersburg | Diplomat', 'Sergei Rumyantsev | m | 1755-03 | Saint Petersburg | Diplomat']],
      ['Alexander Suvorov', 'Varvara Prozorovskaya | f | 1750 | Moscow', ['Natalia Suvorova | f | 1775-08 | Saint Petersburg | Pupil at the Smolny Institute', 'Arkady Suvorov | m | 1784-08 | Moscow']],
      ['Mikhail Kutuzov', 'Ekaterina Bibikova | f | 1754-11 | Saint Petersburg', ['Praskovya Kutuzova | f | 1777 | Saint Petersburg']],
      ['Vasily Chichagov', null, ['Pavel Chichagov | m | 1767-07 | Kronstadt | Naval Lieutenant']],
      [null, 'Yekaterina Dashkova', ['Anastasia Dashkova | f | 1760 | Saint Petersburg', 'Pavel Dashkov | m | 1763 | Kherson | Officer']]
    ],
    ties: [
      ['Catherine II', 'Grand Duke Alexander', 'Favourite grandson', 'Grandmother'],
      ['Catherine II', 'Grigory Potemkin', 'Partner in everything', 'Partner in everything'],
      ['Catherine II', 'Yekaterina Dashkova', 'Old friend', 'Old friend'],
      ['Grigory Potemkin', 'Alexander Suvorov', 'General', 'Your commander'],
      ['Grigory Potemkin', 'Pyotr Rumyantsev', 'Rival', 'Rival'],
      ['Alexander Suvorov', 'Mikhail Kutuzov', 'Pupil in war', 'Teacher in war'],
      ['Grigory Potemkin', 'Fyodor Ushakov', 'Admiral', 'Patron'],
      ['Pyotr Bagration', 'georgia/Erekle II', 'Distant kinsman', null]
    ]
  },
  sweden: {
    families: [
      ['Gustav III', 'Sophia Magdalena', ['Crown Prince Gustav Adolf']],
      [null, null, ['Gustav III', 'Charles, Duke of Södermanland', 'Frederick Adolf | m | 1750-07 | Stockholm | Duke of Östergötland', 'Sophia Albertina | f | 1753-10 | Stockholm | Princess']],
      ['Charles, Duke of Södermanland', 'Hedvig Elisabeth Charlotte | f | 1759-03 | Stockholm | Duchess, and diarist', []],
      ['Gustaf Mauritz Armfelt', 'Hedvig De la Gardie | f | 1761 | Stockholm | Lady in waiting', []],
      ['Axel von Fersen the Elder', 'Hedvig Catharina von Fersen | f | 1732-05 | Stockholm | Countess', ['Axel von Fersen | m | 1755-09 | Stralsund | Colonel, often in France', 'Sophie Piper | f | 1757-03 | Stockholm | Countess']]
    ],
    ties: [
      ['Gustav III', 'Gustaf Mauritz Armfelt', 'Favourite', 'Your King'],
      ['Gustav III', 'Axel von Fersen the Elder', 'Rival', 'Rival'],
      ['Gustav III', 'russia/Catherine II', 'Cousin, and enemy', 'Cousin, and enemy']
    ]
  },
  denmark: {
    families: [
      ['Christian VII', null, ['Crown Prince Frederick', 'Louise Auguste | f | 1771-07 | Copenhagen | Princess']],
      [null, 'Juliana Maria', ['Hereditary Prince Frederick | m | 1753-10 | Copenhagen | Prince']],
      ['Prince Charles of Hesse', 'Louise of Denmark | f | 1750-01 | Schleswig | Princess', ['Marie of Hesse | f | 1767-10 | Schleswig | Princess', 'Frederick of Hesse | m | 1771-05 | Schleswig | Prince']],
      ['Ernst Schimmelmann', 'Charlotte Schimmelmann | f | 1757 | Copenhagen | Hostess of a salon', []]
    ],
    ties: [
      ['Christian VII', 'Juliana Maria', 'Stepmother', 'Stepson'],
      ['Crown Prince Frederick', 'Juliana Maria', 'Rival', 'Rival'],
      ['Crown Prince Frederick', 'Andreas Peter Bernstorff', 'Adviser', 'Your Regent'],
      ['Crown Prince Frederick', 'Prince Charles of Hesse', 'Uncle', 'Nephew'],
      ['Christian Ditlev Reventlow', 'Ernst Schimmelmann', 'Ally', 'Ally']
    ]
  },
  swiss: {
    families: [
      ['Johann Heinrich Pestalozzi', 'Anna Schulthess | f | 1738-08 | Zürich', ['Hans Jakob Pestalozzi | m | 1770-08 | Zürich']],
      ['Johann Kaspar Lavater', 'Anna Schinz | f | 1742 | Zürich', []]
    ],
    ties: [['Johann Kaspar Lavater', 'Johann Heinrich Pestalozzi', 'Friend', 'Friend']]
  },
  sardinia: {
    families: [
      ['Victor Amadeus III', 'Maria Antonia of Spain | f | 1729-11 | Turin | Queen of Sardinia', ['Charles Emmanuel', 'france/Marie Joséphine of Savoy', 'france/Maria Theresa of Savoy', 'Victor Emmanuel, Duke of Aosta', 'Maurizio, Duke of Montferrat | m | 1762-12 | Turin | Prince', 'Charles Felix | m | 1765-04 | Turin | Prince']],
      ['Charles Emmanuel', 'Clotilde of France', []],
      [null, null, ['Joseph de Maistre', 'Xavier de Maistre | m | 1763-11 | Turin | Army officer']],
      ['Joseph de Maistre', null, ['Adèle de Maistre | f | 1787 | Chambéry']]
    ]
  },
  venice: { ties: [['Ludovico Manin', 'Andrea Memmo', 'Rival', 'Rival'], ['Ludovico Manin', 'Angelo Emo', 'Admiral', 'Your Doge']] },
  duchies: {
    families: [
      ['Ferdinand of Bourbon', 'Maria Amalia of Austria', ['Caroline of Parma | f | 1770-11 | Parma | Princess', 'Louis of Parma | m | 1773-07 | Parma | Prince', 'Maria Antonia of Parma | f | 1774-11 | Parma | Princess', 'Maria Carlotta of Parma | f | 1777-09 | Parma | Princess']],
      ['Ercole III d’Este', null, ['austria/Maria Beatrice d’Este']]
    ]
  },
  tuscany: {
    families: [['Peter Leopold', 'Maria Luisa of Spain', ['Archduke Charles | m | 1771-09 | Florence | Archduke', 'Archduke Alexander Leopold | m | 1772-08 | Florence | Archduke', 'Archduke Joseph | m | 1776-03 | Florence | Archduke', 'Archduke John | m | 1782-01 | Florence | Archduke']]],
    ties: [['Peter Leopold', 'Francesco Maria Gianni', 'Adviser', 'Your Grand Duke'], ['Peter Leopold', 'Scipione de’ Ricci', 'Ally in reform', 'Protector'], ['Scipione de’ Ricci', 'papal/Pius VI', 'Opponent', 'Troublesome bishop']]
  },
  papal: {
    families: [
      ['Luigi Braschi Onesti', 'Costanza Falconieri | f | 1764 | Rome | Duchess', []],
      ['Luigi Galvani', 'Lucia Galeazzi | f | 1743 | Bologna | Assistant in his experiments', []]
    ],
    ties: [['Pius VI', 'Luigi Braschi Onesti', 'Nephew', 'Uncle'], ['Pius VI', 'Barnaba Chiaramonti', 'Protégé', 'Patron']]
  },
  naples: {
    families: [['Ferdinand IV', 'Maria Carolina of Austria', ['Maria Theresa of Naples | f | 1772-06 | Naples | Princess', 'Luisa of Naples | f | 1773-07 | Naples | Princess', 'Francis, Duke of Calabria', 'Maria Cristina of Naples | f | 1779-01 | Naples | Princess', 'Maria Amalia of Naples | f | 1782-04 | Naples | Princess', 'Maria Antonietta of Naples | f | 1784-12 | Naples | Princess']]],
    ties: [['Maria Carolina of Austria', 'Sir John Acton', 'Favourite', 'Patron']]
  },
  ottoman: {
    families: [
      [null, 'Mihrişah', ['Selim III']],
      ['Ali Pasha', 'Emine | f | c. 1752 | Janina', ['Muhtar | m | 1769 | Janina | Commander', 'Veli | m | 1773 | Janina']]
    ],
    ties: [
      ['Selim III', 'Mustafa | m | 1779-09 | Constantinople | Ottoman prince', 'Cousin', 'Cousin'],
      ['Selim III', 'Mahmud | m | 1785-07 | Constantinople | Ottoman prince', 'Cousin', 'Cousin'],
      ['Nicholas Mavrogenes', 'Rigas Feraios', 'Secretary', 'Employer'],
      ['Ali Pasha', 'Kara Mahmud Pasha', 'Rival', 'Rival']
    ]
  },
  egypt: { ties: [['Ismail Bey', 'Murad Bey', 'Rival', 'Rival'], ['Ismail Bey', 'Ibrahim Bey', 'Rival', 'Rival'], ['Murad Bey', 'Ibrahim Bey', 'Ally', 'Ally']] },
  tripoli: { families: [['Ali Karamanli', null, ['Hasan Karamanli', 'Ahmed Karamanli | m | c. 1762 | Tripoli | Prince', 'Yusuf Karamanli']]] },
  tunis: { ties: [['Hammuda Pasha', 'Yusuf Sahib al-Taba', 'Trusted minister', 'Your Bey'], ['Hammuda Pasha', 'venice/Angelo Emo', 'Enemy', 'Enemy']] },
  algiers: { ties: [['Muhammad ben Othman', 'Salah Bey', 'Governor', 'Your Dey']] },
  morocco: { families: [['Mohammed III', null, ['Moulay Yazid', 'Moulay Slimane']]] },
  persia: {
    ties: [
      ['Agha Mohammad Khan', 'Lotf Ali Khan', 'Enemy', 'Enemy'],
      ['Agha Mohammad Khan', 'Baba Khan', 'Nephew and heir', 'Uncle'],
      ['Lotf Ali Khan', 'Hajji Ebrahim', 'Supporter', 'Your Khan']
    ]
  },
  georgia: {
    families: [['Erekle II', 'Darejan Dadiani', []], ['Erekle II', null, ['Prince Giorgi']]],
    ties: [['Erekle II', 'Solomon II', 'Grandson', 'Grandfather'], ['Darejan Dadiani', 'Solomon II', 'Grandson', 'Grandmother'], ['Darejan Dadiani', 'Prince Giorgi', 'Stepson', 'Stepmother']]
  }
};

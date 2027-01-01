/*
 * What happens in the world, season by season, as it did. Winter runs into the next year:
 * the winter of 1789 ends in February 1790.
 *
 * Each event is [nation, what happened, and, if anything follows from it, one or more of:]
 *   who      whoever does it or suffers it. If you are playing them it never happens:
 *            your life is your own.
 *   dies     [people who die in it]
 *   becomes  { person: their new position }
 *   ruler    who rules the nation from now on, as its provinces show
 *   unrest   provinces where unrest rises by 1 because of it
 *   crown    the person whose subjects its people are from now on, or null for nobody
 *   name     what the nation is called from now on
 *   owners   provinces that change hands: [province, from, to]. Nothing happens if somebody else has it by then
 *   ask      what its treaty says. Whoever plays the ruler of a nation that gives or takes is asked first
 *   war      two nations. It happens only if they are at war by then
 *   peace    two nations. It ends their war, if the computer rules both
 *   armies   the two that fight in it. It happens only if both are still there, and near each other
 *   after    an earlier event, by its `id`, without which this one cannot happen
 * People go by 'nation/name', as in families.js.
 */
window.CONTENT.timeline = {
  '1789 Spring': [
    ['venice', 'Ludovico Manin is elected Doge, and weeps at the news.'],
    ['ottoman', 'Sultan Abdul Hamid dies. Selim III takes the throne.'],
    ['britain', 'London lights its windows: the King has recovered his reason.'],
    ['france', 'Riot in Paris. A crowd wrecks the Réveillon wallpaper works, and troops open fire.'],
    ['france', 'The Estates General open at Versailles.'],
    ['britain', 'Wilberforce speaks against the slave trade for over three hours.', { who: 'britain/William Wilberforce' }],
    ['persia', 'Lotf Ali Khan takes Shiraz and avenges his father.', { who: 'persia/Lotf Ali Khan', becomes: { 'persia/Lotf Ali Khan': 'Ruler of southern Persia' } }]
  ],
  '1789 Summer': [
    ['france', 'The Dauphin dies at seven years old. His brother Louis Charles is the new heir.', { who: 'france/Louis Joseph', dies: ['france/Louis Joseph'], becomes: { 'france/Louis Charles': 'Dauphin' } }],
    ['france', 'The Third Estate names itself the National Assembly, and swears not to part until France has a constitution.'],
    ['france', 'The Bastille falls to the people of Paris.', { unrest: ['Île-de-France'] }],
    ['france', 'Fear sweeps the countryside. In a single night the Assembly abolishes feudal rights.', { unrest: ['Burgundy', 'Normandy', 'Lyonnais and Auvergne', 'Alsace', 'Champagne and Lorraine'] }],
    ['france', 'The Assembly proclaims the Rights of Man and of the Citizen.'],
    ['genoa', 'The Doge’s two years are up, and Alerame Pallavicini is elected.', { crown: null, who: 'genoa/Raffaele Agostino De Ferrari', becomes: { 'genoa/Raffaele Agostino De Ferrari': 'Former Doge' } }],
    ['naples', 'Domenico Caracciolo dies. Sir John Acton becomes chief minister.', { who: 'naples/Domenico Caracciolo', dies: ['naples/Domenico Caracciolo'], becomes: { 'naples/Sir John Acton': 'Chief Minister' } }],
    ['russia', 'Suvorov and the Austrians beat the Ottomans at Focșani.', { armies: ['russia/Suvorov’s Corps', 'ottoman/Army of Moldavia'], who: 'russia/Alexander Suvorov' }],
    ['sweden', 'Russia’s galleys defeat the Swedish coastal fleet at Svensksund.'],
    ['austria', 'Liège rises and drives out its Prince-Bishop.', { unrest: ['Austrian Netherlands'] }],
    ['spain', 'Malaspina sails from Cádiz to explore the Pacific.', { who: 'spain/Alejandro Malaspina' }]
  ],
  '1789 Autumn': [
    ['france', 'The women of Paris march on Versailles, and bring the royal family back to the capital.', { unrest: ['Île-de-France'] }],
    ['france', 'The Assembly takes over the lands of the Church to pay the debt.'],
    ['russia', 'Suvorov crushes a far larger Ottoman army on the Rymnik.', { armies: ['russia/Suvorov’s Corps', 'ottoman/Army of the Grand Vizier'], who: 'russia/Alexander Suvorov', becomes: { 'russia/Alexander Suvorov': 'General, and Count of Rymnik' } }],
    ['austria', 'Laudon takes Belgrade.', { owners: [['Serbia', 'ottoman', 'austria']], armies: ['austria/Army of the Danube', 'ottoman/Garrison of Belgrade'], who: 'austria/Ernst Gideon von Laudon' }],
    ['austria', 'Brabant rises. Rebels beat an Austrian force at Turnhout.', { unrest: ['Austrian Netherlands'] }],
    ['poland', 'Delegates of the towns gather in Warsaw to demand their rights.']
  ],
  '1789 Winter': [
    ['austria', 'The Austrians are driven out of Brussels. The United Belgian States declare independence.', { unrest: ['Austrian Netherlands'] }],
    ['france', 'The first assignats are issued, backed by the Church’s lands.'],
    ['france', 'The old provinces are abolished, and France is divided into departments.', { unrest: ['Brittany', 'Languedoc'] }],
    ['prussia', 'Prussia signs an alliance with the Sultan.'],
    ['austria', 'Archduke Francis’s young wife Elisabeth dies in childbirth.', { who: 'austria/Elisabeth of Württemberg', dies: ['austria/Elisabeth of Württemberg'] }],
    ['austria', 'Joseph II dies. His brother Leopold comes from Florence to take his place.', { id: 'joseph', who: 'austria/Joseph II', dies: ['austria/Joseph II'], ruler: 'Leopold II', crown: 'tuscany/Peter Leopold', becomes: { 'tuscany/Peter Leopold': 'Ruler of the Habsburg lands, as Leopold II' } }]
  ],
  '1790 Spring': [
    ['poland', 'Poland and Prussia sign an alliance.'],
    ['ottoman', 'Hasan Pasha, admiral and Grand Vizier, dies.', { who: 'ottoman/Cezayirli Hasan Pasha', dies: ['ottoman/Cezayirli Hasan Pasha'] }],
    ['morocco', 'Mohammed III dies. Yazid leaves his sanctuary to become Sultan.', { id: 'morocco', who: 'morocco/Mohammed III', dies: ['morocco/Mohammed III'], ruler: 'Yazid', crown: 'morocco/Moulay Yazid', becomes: { 'morocco/Moulay Yazid': 'Sultan of Morocco' } }],
    ['britain', 'Spain has seized British ships at Nootka Sound, and the fleet prepares for war.'],
    ['sweden', 'The Swedish fleet attacks Reval and is beaten off.']
  ],
  '1790 Summer': [
    ['france', 'The Assembly abolishes titles of nobility.'],
    ['france', 'The Church in France is put under the state.', { unrest: ['Anjou and Poitou', 'Brittany'] }],
    ['france', 'Paris celebrates the first Bastille Day. Lafayette leads the oath to nation, law and king.'],
    ['sweden', 'Gustav III wins his victory: the Russian fleet is shattered at Svensksund.', { who: 'sweden/Gustav III' }],
    ['russia', 'Russia and Sweden make peace, and nobody gains a mile.', { peace: ['russia', 'sweden'] }],
    ['austria', 'Field Marshal Laudon dies.', { who: 'austria/Ernst Gideon von Laudon', dies: ['austria/Ernst Gideon von Laudon'] }],
    ['britain', 'Adam Smith dies in Edinburgh.', { who: 'britain/Adam Smith', dies: ['britain/Adam Smith'] }],
    ['austria', 'Leopold settles his quarrel with Prussia at Reichenbach.', { who: 'tuscany/Peter Leopold', after: 'joseph' }]
  ],
  '1790 Autumn': [
    ['france', 'Necker resigns. This time nobody riots.', { who: 'france/Jacques Necker', becomes: { 'france/Jacques Necker': 'Former minister' } }],
    ['austria', 'Leopold II is crowned Holy Roman Emperor at Frankfurt.', { who: 'tuscany/Peter Leopold', after: 'joseph', becomes: { 'tuscany/Peter Leopold': 'Holy Roman Emperor, as Leopold II' } }],
    ['britain', 'Spain gives way over Nootka Sound.'],
    ['britain', 'Burke publishes his Reflections on the Revolution in France.', { who: 'britain/Edmund Burke' }],
    ['russia', 'The Russians take Kilia, and march on Ismail.', { armies: ['russia/Army of Ekaterinoslav', 'ottoman/Army of Moldavia'] }]
  ],
  '1790 Winter': [
    ['austria', 'Austrian troops retake Brussels. The Belgian revolution is over.'],
    ['russia', 'Suvorov storms Ismail. The slaughter shocks Europe.', { armies: ['russia/Suvorov’s Corps', 'ottoman/Army of Moldavia'], who: 'russia/Alexander Suvorov' }],
    ['france', 'Priests must swear loyalty to the constitution. About half refuse.', { unrest: ['Anjou and Poitou', 'Alsace', 'Languedoc'] }],
    ['britain', 'Thomas Paine answers Burke with the Rights of Man.']
  ],
  '1791 Spring': [
    ['france', 'Mirabeau dies, and all Paris follows the coffin.', { who: 'france/Honoré, Count of Mirabeau', dies: ['france/Honoré, Count of Mirabeau'] }],
    ['papal', 'The Pope condemns the new order of the Church in France.', { who: 'papal/Pius VI' }],
    ['britain', 'Parliament votes down the abolition of the slave trade.'],
    ['poland', 'Poland adopts a constitution, the first in Europe.'],
    ['egypt', 'Plague strikes Cairo. Ismail Bey is among the dead.', { id: 'ismail', who: 'egypt/Ismail Bey', dies: ['egypt/Ismail Bey'], unrest: ['Lower Egypt'] }]
  ],
  '1791 Summer': [
    ['france', 'The King and Queen flee Paris in disguise, and are caught at Varennes.', { who: 'france/Louis XVI', unrest: ['Île-de-France'] }],
    ['france', 'The National Guard fires on a crowd at the Champ de Mars.', { unrest: ['Île-de-France'] }],
    ['algiers', 'The old Dey dies, and Hassan follows him.', { who: 'algiers/Muhammad ben Othman', dies: ['algiers/Muhammad ben Othman'], ruler: 'Dey Hassan', crown: null }],
    ['russia', 'Repnin beats the Ottomans at Machin, and talks begin.', { armies: ['russia/Army of the Ukraine', 'ottoman/Army of the Grand Vizier'], who: 'russia/Nikolai Repnin' }],
    ['austria', 'Austria makes peace with the Sultan, and hands back Belgrade.', { ask: 'Your ministers bring a treaty: Belgrade and Serbia go back to the Sultan.', owners: [['Serbia', 'austria', 'ottoman']] }],
    ['egypt', 'Murad and Ibrahim ride back into Cairo.', { who: 'egypt/Murad Bey', after: 'ismail', ruler: 'Murad Bey and Ibrahim Bey', crown: 'egypt/Murad Bey', becomes: { 'egypt/Murad Bey': 'Ruler of Egypt, with Ibrahim', 'egypt/Ibrahim Bey': 'Ruler of Egypt, with Murad' } }],
    ['saxony', 'The Emperor and the King of Prussia meet at Pillnitz, and warn France.'],
    ['persia', 'Hajji Ebrahim shuts the gates of Shiraz against Lotf Ali Khan.', { who: 'persia/Hajji Ebrahim' }]
  ],
  '1791 Autumn': [
    ['france', 'The King accepts the constitution, and a new Assembly meets.'],
    ['france', 'France annexes Avignon from the Pope.', { unrest: ['Provence'] }],
    ['austria', 'Mozart’s Magic Flute opens in a Vienna suburb.', { who: 'austria/Wolfgang Amadeus Mozart' }],
    ['russia', 'Potemkin dies by the roadside on the steppe.', { who: 'russia/Grigory Potemkin', dies: ['russia/Grigory Potemkin'] }]
  ],
  '1791 Winter': [
    ['austria', 'Mozart dies at thirty-five.', { who: 'austria/Wolfgang Amadeus Mozart', dies: ['austria/Wolfgang Amadeus Mozart'] }],
    ['russia', 'The Peace of Jassy ends the war. Russia keeps Ochakov and the coast.', { ask: 'Your ministers bring a treaty signed at Jassy: Russia keeps Ochakov and all of Yedisan.', owners: [['Yedisan', 'ottoman', 'russia']] }],
    ['prussia', 'Austria and Prussia sign an alliance, with France in mind.'],
    ['morocco', 'Yazid is killed fighting for his throne. His brother Slimane is proclaimed at Fez.', { who: 'morocco/Moulay Yazid', after: 'morocco', dies: ['morocco/Moulay Yazid'], ruler: 'Slimane', crown: 'morocco/Moulay Slimane', becomes: { 'morocco/Moulay Slimane': 'Sultan of Morocco' } }],
    ['spain', 'Floridablanca falls. His rival Aranda takes his place.', { who: 'spain/José Moñino, Count of Floridablanca', becomes: { 'spain/José Moñino, Count of Floridablanca': 'Former minister', 'spain/Pedro, Count of Aranda': 'First Secretary of State' } }]
  ],
  '1792 Spring': [
    ['austria', 'Leopold II dies suddenly. His son Francis succeeds him at twenty-four.', { id: 'leopold', who: 'tuscany/Peter Leopold', after: 'joseph', dies: ['tuscany/Peter Leopold'], ruler: 'Francis II', crown: 'austria/Archduke Francis', becomes: { 'austria/Archduke Francis': 'Ruler of the Habsburg lands, as Francis II' } }],
    ['venice', 'Admiral Emo dies at Malta. The war with Tunis soon ends.', { who: 'venice/Angelo Emo', dies: ['venice/Angelo Emo'] }],
    ['sweden', 'Gustav III is shot at a masked ball and dies two weeks later. His brother is regent for a boy of thirteen.', { who: 'sweden/Gustav III', dies: ['sweden/Gustav III'], ruler: 'Gustav IV Adolf, under a regent', crown: 'sweden/Crown Prince Gustav Adolf', becomes: { 'sweden/Crown Prince Gustav Adolf': 'King of Sweden, as Gustav IV Adolf', 'sweden/Charles, Duke of Södermanland': 'Regent of Sweden' } }],
    ['denmark', 'Denmark is the first to outlaw its slave trade, from 1803.'],
    ['france', 'France declares war on Austria. At Strasbourg an officer writes a marching song.', { war: ['france', 'austria'], unrest: ['Île-de-France', 'Languedoc'] }],
    ['poland', 'Russian armies cross the border to crush the new constitution.', { unrest: ['Volhynia', 'Podolia'] }]
  ],
  '1792 Summer': [
    ['austria', 'Francis II is crowned Holy Roman Emperor.', { who: 'austria/Archduke Francis', after: 'leopold', becomes: { 'austria/Archduke Francis': 'Holy Roman Emperor, as Francis II' } }],
    ['poland', 'Kościuszko holds off a Russian army at Dubienka.', { armies: ['poland/Army of Lithuania', 'russia/Army of the Ukraine'], who: 'poland/Tadeusz Kościuszko' }],
    ['poland', 'The King of Poland gives up the fight, and the constitution with it.', { who: 'poland/Stanisław II August', unrest: ['Mazovia'] }],
    ['prussia', 'The Duke of Brunswick threatens Paris with ruin, and marches into France.', { who: 'hanover/Charles William Ferdinand' }],
    ['france', 'Paris storms the Tuileries. The King is suspended and locked up in the Temple.', { id: 'tuileries', who: 'france/Louis XVI', ruler: 'The Legislative Assembly', becomes: { 'france/Louis XVI': 'Prisoner in the Temple', 'france/Marie Antoinette': 'Prisoner in the Temple' }, unrest: ['Île-de-France'] }],
    ['france', 'Lafayette flees across the lines, and the Austrians put him in prison.', { who: 'france/Gilbert, Marquis of Lafayette', after: 'tuileries', becomes: { 'france/Gilbert, Marquis of Lafayette': 'Prisoner of the Austrians' } }],
    ['britain', 'Sir Richard Arkwright dies one of the richest men in England.', { who: 'britain/Sir Richard Arkwright', dies: ['britain/Sir Richard Arkwright'] }]
  ],
  '1792 Autumn': [
    ['france', 'Mobs kill more than a thousand prisoners in the jails of Paris.', { unrest: ['Île-de-France'] }],
    ['france', 'The Prussians are stopped at Valmy.', { armies: ['france/Army of Lorraine', 'prussia/Army of Westphalia'] }],
    ['france', 'France is declared a republic.', { id: 'republic', after: 'tuileries', ruler: 'The National Convention', crown: null, name: 'French Republic', unrest: ['Anjou and Poitou', 'Brittany'] }],
    ['sardinia', 'French armies overrun Savoy and Nice.', { armies: ['france/Army of Provence', 'sardinia/Garrison of Nice'], owners: [['Savoy', 'sardinia', 'france'], ['Nice', 'sardinia', 'france']] }],
    ['germany', 'The French take Mainz.'],
    ['austria', 'Dumouriez beats the Austrians at Jemappes, and enters Brussels.', { armies: ['france/Army of Flanders', 'austria/Army of the Netherlands'], who: 'france/Charles François Dumouriez' }],
    ['spain', 'Manuel Godoy becomes chief minister at twenty-five.', { who: 'spain/Manuel Godoy', becomes: { 'spain/Manuel Godoy': 'First Secretary of State', 'spain/Pedro, Count of Aranda': 'Former minister' } }]
  ],
  '1792 Winter': [
    ['france', 'Louis XVI is guillotined in Paris.', { who: 'france/Louis XVI', after: 'republic', dies: ['france/Louis XVI'], unrest: ['Anjou and Poitou', 'Brittany', 'Lyonnais and Auvergne'] }],
    ['poland', 'Russia and Prussia divide up half of what is left of Poland.', { ask: 'Your ministers bring a treaty to divide Poland: Prussia takes Greater Poland, and Russia takes Minsk and Polesia, Volhynia and Podolia.', owners: [['Greater Poland', 'poland', 'prussia'], ['Minsk and Polesia', 'poland', 'russia'], ['Volhynia', 'poland', 'russia'], ['Podolia', 'poland', 'russia']], unrest: ['Greater Poland', 'Mazovia'] }],
    ['britain', 'France declares war on Britain.', { war: ['france', 'britain'] }],
    ['dutch', 'France declares war on the Dutch Republic.', { war: ['france', 'dutch'] }]
  ]
};

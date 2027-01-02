/*
 * The prominent characters of the great powers, as they were in April 1900. For each nation, one
 * for each of the offices, in this order. Whoever holds two offices is written out once, and named
 * by the same name again.
 */
(() => {
  window.CONTENT.offices = [
    'Head of State', 'Head of Government', 'Head of the Army', 'Chief of Staff of the Army',
    'Foreign Minister', 'Armaments Minister', 'Head of the Navy'
  ];

  // The year of birth is null where sources disagree or none was found
  const holds = (name, title, born, about) => ({ name, title, born, about });

  window.CONTENT.characters = {
    britain: [
      holds('Queen Victoria', 'Queen of the United Kingdom, Empress of India', 1819, 'On the throne since 1837, longer than any British monarch before her.'),
      holds('Lord Salisbury', 'Prime Minister', 1830, 'A Conservative in his third term, who runs foreign policy himself.'),
      holds('Lord Wolseley', 'Commander-in-Chief of the Forces', 1833, 'A veteran of Egypt and the Ashanti War, now blamed for the bad start of the Boer War.'),
      holds('Sir Evelyn Wood', 'Adjutant-General to the Forces', 1838, 'Holder of the Victoria Cross. Britain has no general staff yet, so he comes closest.'),
      holds('Lord Salisbury', 'Foreign Secretary'),
      holds('Sir Henry Brackenbury', 'Director-General of the Ordnance', 1837, 'Must find the guns and shells for the war in South Africa.'),
      holds('Lord Walter Kerr', 'First Naval Lord', 1839, 'The senior admiral of the largest navy in the world.')
    ],
    france: [
      holds('Émile Loubet', 'President of the Republic', 1838, 'Elected in 1899, at the height of the Dreyfus Affair.'),
      holds('Pierre Waldeck-Rousseau', 'President of the Council', 1846, 'Leads a government of republican defence, to calm the country after Dreyfus.'),
      holds('Édouard Jamont', 'Vice-President of the Supreme War Council', 1831, 'Would command the armies of France in a war.'),
      holds('Alfred Delanne', 'Chief of Staff of the Army', null, 'In office since September 1899.'),
      holds('Théophile Delcassé', 'Minister of Foreign Affairs', 1852, 'Wants friends against Germany, and holds fast to the alliance with Russia.'),
      holds('General Deloye', 'Director of Artillery at the Ministry of War', null, 'Saw the famous 75 mm field gun through to its adoption in 1898.'),
      holds('Jean-Marie de Lanessan', 'Minister of Marine', 1843, 'A naval doctor and naturalist, once Governor-General of Indochina.')
    ],
    germany: [
      holds('Wilhelm II', 'German Emperor, King of Prussia', 1859, 'Wants a fleet, colonies and a place in the sun.'),
      holds('Prince Hohenlohe', 'Imperial Chancellor', 1819, 'Chlodwig zu Hohenlohe-Schillingsfürst, 81 years old and overshadowed by the Emperor.'),
      holds('Heinrich von Goßler', 'Prussian Minister of War', 1841, 'Runs the army day to day. In war, the Emperor commands.'),
      holds('Alfred von Schlieffen', 'Chief of the Great General Staff', 1833, 'Is working out how to win a war against France and Russia at once.'),
      holds('Bernhard von Bülow', 'State Secretary for Foreign Affairs', 1849, 'A smooth diplomat and a favourite of the Emperor, tipped as the next Chancellor.'),
      holds('Friedrich Alfred Krupp', 'Owner of the Krupp works', 1854, 'Not a minister, but the man who makes the guns of Germany, in Essen.'),
      holds('Alfred von Tirpitz', 'State Secretary of the Imperial Naval Office', 1849, 'Father of the Navy Laws, building a battle fleet to rival the British.')
    ],
    austria: [
      holds('Franz Joseph I', 'Emperor of Austria, King of Hungary', 1830, 'On the throne since 1848. His wife Elisabeth was murdered in 1898.'),
      holds('Ernest von Koerber', 'Minister-President of Austria', 1850, 'In office since January. Hungary has its own Minister-President, Kálmán Széll.'),
      holds('Edmund von Krieghammer', 'Imperial and Royal Minister of War', 1832, 'A cavalry general, in office since 1893.'),
      holds('Friedrich von Beck-Rzikowsky', 'Chief of the General Staff', 1830, 'In office since 1881 and a close confidant of the Emperor.'),
      holds('Agenor Gołuchowski', 'Imperial and Royal Foreign Minister', 1849, 'A Polish count, who keeps the peace with Russia in the Balkans.'),
      holds('Alfred von Kropatschek', 'General and weapons designer', 1838, 'An artillery officer, whose repeating rifles are used in several armies.'),
      holds('Hermann von Spaun', 'Commander of the Navy', 1833, 'The admiral at the head of the fleet at Pola since 1897.')
    ],
    russia: [
      holds('Nicholas II', 'Emperor of All Russia', 1868, 'On the throne since 1894, and determined to remain an autocrat.'),
      holds('Ivan Durnovo', 'Chairman of the Committee of Ministers', 1834, 'A conservative in an office with little power: the ministers answer to the Tsar.'),
      holds('Aleksey Kuropatkin', 'Minister of War', 1848, 'Made his name in Central Asia, and in office since 1898.'),
      holds('Viktor Sakharov', 'Chief of the Main Staff', 1848, 'In office since 1898, under Kuropatkin.'),
      holds('Mikhail Muravyov', 'Minister of Foreign Affairs', 1845, 'Called the first peace conference at The Hague, in 1899.'),
      holds('Grand Duke Michael', 'General-Feldzeugmeister', 1832, 'Michael Nikolaevich, great-uncle of the Tsar, in charge of the artillery since the 1850s.'),
      holds('Grand Duke Alexei', 'General-Admiral', 1850, 'Alexei Alexandrovich, uncle of the Tsar. Loves Paris more than the sea.')
    ],
    italy: [
      holds('Umberto I', 'King of Italy', 1844, 'On the throne since 1878. He has survived two attempts on his life.'),
      holds('Luigi Pelloux', 'President of the Council', 1839, 'A general who tried to rule by decree, and is blocked in parliament.'),
      holds('Coriolano Ponza di San Martino', 'Minister of War', 1842, 'In office since 7 April 1900.'),
      holds('Tancredi Saletta', 'Chief of Staff of the Army', 1840, 'Led the landing at Massawa in 1885, and was put in charge after the defeat at Adwa.'),
      holds('Emilio Visconti Venosta', 'Minister of Foreign Affairs', 1829, 'First held the office in 1863, and now seeks better relations with France.'),
      holds('Achille Afan de Rivera', 'Inspector General of Artillery', null, 'A marquis and general, in charge of making the guns of the army.'),
      holds('Giovanni Bettolo', 'Minister of the Navy', 1846, 'An admiral, in office since 1899.')
    ],
    ottoman: [
      holds('Abdul Hamid II', 'Sultan and Caliph', 1842, 'Rules alone from Yıldız Palace since he sent parliament home in 1878.'),
      holds('Halil Rifat Pasha', 'Grand Vizier', null, 'In office since 1895, while the palace makes the decisions.'),
      holds('Mehmed Rıza Pasha', 'Serasker', 1844, 'The Minister of War, in office since 1891.'),
      holds('Edhem Pasha', 'Marshal', null, 'Beat the Greeks in the war of 1897. We do not know who led the staff in 1900, so he stands in.'),
      holds('Ahmed Tevfik Pasha', 'Minister of Foreign Affairs', 1845, 'A former ambassador in Berlin, in office since the 1890s.'),
      holds('Mustafa Zeki Pasha', 'Marshal of the Imperial Arsenal', null, 'Runs the Tophane arsenal and the military schools, and is close to the Sultan.'),
      holds('Hasan Hüsnü Pasha', 'Minister of the Navy', 1832, 'In office for some twenty years, while the fleet rusts in the Golden Horn.')
    ],
    spain: [
      holds('Maria Christina', 'Queen Regent of Spain', 1858, 'Rules for her son Alfonso XIII, who is 13 years old.'),
      holds('Francisco Silvela', 'President of the Council of Ministers', 1843, 'A Conservative who wants to rebuild Spain after the disaster of 1898.'),
      holds('Marcelo Azcárraga', 'Minister of War', 1832, 'A general born in Manila, and Prime Minister for a short time in 1897.'),
      holds('Valeriano Weyler', 'General', 1838, 'Feared for his harsh rule in Cuba. Spain has no general staff of this kind yet, so he stands in.'),
      holds('Francisco Silvela', 'Minister of State'),
      holds('Salvador Díaz Ordóñez', 'Artillery officer and inventor', 1845, 'Not a minister, but the designer of the Ordóñez guns, made at Trubia.'),
      holds('José Gómez-Imaz', 'Minister of the Navy', 1838, 'Has to rebuild a navy that lost two fleets in 1898.')
    ]
  };
})();

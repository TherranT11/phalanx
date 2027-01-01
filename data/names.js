/*
 * What the rest of each nation is made from: the posts to fill, and names to fill them with.
 * These people are invented. Those who really lived are in people.js. See game/people.js
 * for how the two are put together.
 */
(() => {
  // Every list of people runs in this order, from the top of a nation to the bottom.
  const standings = [
    { id: 'rulers', name: 'The Throne', path: 'politics', republic: 'Heads of State' },
    { id: 'ministers', name: 'Ministers and Court', path: 'politics', republic: 'Ministers' },
    { id: 'commanders', name: 'Generals and Admirals', path: 'military' },
    { id: 'notables', name: 'Voices of the Nation', path: 'politics' },
    { id: 'elites', name: 'Local Elites', path: 'politics' },
    { id: 'officers', name: 'Officers', path: 'military' },
    { id: 'business', name: 'Business Owners', path: 'economics' }
  ];

  /*
   * Posts, highest first: [standing, post, born from, born to, and any of these words]:
   *   great    only in a great power           woman   held by a woman
   *   missing  only if nobody real has one     big     lives in one of the largest cities
   *            of that standing                governor  of a province, from its capital
   *   navy     only if the nation has one      port    only if it has ports, and lives in one
   */
  const posts = {
    europe: [
      ['ministers', 'Chancellor', 1722, 1745, 'missing capital'],
      ['ministers', 'Treasurer', 1725, 1750, 'missing capital'],
      ['commanders', 'Commander of the Army', 1720, 1740, 'missing'],
      ['commanders', 'Major-General', 1728, 1745, ''],
      ['commanders', 'Rear-Admiral', 1728, 1746, 'navy'],
      ['elites', 'Governor of', 1725, 1748, 'governor'],
      ['elites', 'Governor of', 1725, 1748, 'governor great'],
      ['elites', 'Great landowner', 1730, 1758, 'woman'],
      ['elites', 'Country landowner', 1728, 1762, ''],
      ['elites', 'Landowner and former officer', 1724, 1742, 'great'],
      ['elites', 'Judge', 1726, 1748, 'great'],
      ['elites', 'Clergyman', 1730, 1760, ''],
      ['elites', 'Professor', 1732, 1756, 'big'],
      ['elites', 'Lawyer', 1745, 1764, ''],
      ['elites', 'Physician', 1738, 1762, 'great'],
      ['elites', 'Hostess of a salon', 1740, 1762, 'woman big great'],
      ['officers', 'Colonel of Infantry', 1738, 1752, ''],
      ['officers', 'Colonel of Cavalry', 1740, 1755, 'great'],
      ['officers', 'Captain of a ship of the line', 1738, 1753, 'navy'],
      ['officers', 'Major of Engineers', 1742, 1757, 'great'],
      ['officers', 'Captain of Artillery', 1748, 1762, ''],
      ['officers', 'Captain of Grenadiers', 1750, 1763, 'great'],
      ['officers', 'Captain of a frigate', 1748, 1762, 'navy great'],
      ['officers', 'Lieutenant of Infantry', 1762, 1770, ''],
      ['officers', 'Lieutenant of Hussars', 1762, 1770, 'great'],
      ['officers', 'Naval Lieutenant', 1760, 1769, 'navy'],
      ['officers', 'Second Lieutenant', 1767, 1772, ''],
      ['officers', 'Ensign', 1769, 1773, 'great'],
      ['officers', 'Midshipman', 1770, 1774, 'navy great'],
      ['officers', 'Sergeant', 1752, 1766, ''],
      ['business', 'Banker', 1728, 1752, 'big'],
      ['business', 'Shipowner', 1730, 1756, 'port'],
      ['business', 'Grain merchant', 1732, 1758, ''],
      ['business', 'Textile manufacturer', 1734, 1758, 'great'],
      ['business', 'Mine owner', 1730, 1756, 'great'],
      ['business', 'Supplier to the army', 1738, 1760, ''],
      ['business', 'Overseas trader', 1735, 1760, 'port great'],
      ['business', 'Printer', 1738, 1762, 'woman'],
      ['business', 'Gunsmith', 1740, 1764, ''],
      ['business', 'Wine merchant', 1738, 1762, 'woman great'],
      ['business', 'Coffeehouse owner', 1742, 1765, 'great'],
      ['business', 'Innkeeper', 1740, 1766, 'woman']
    ],
    east: [
      ['ministers', 'Chief Minister', 1722, 1748, 'missing capital'],
      ['ministers', 'Treasurer', 1725, 1752, 'missing capital'],
      ['commanders', 'Commander of the Cavalry', 1726, 1748, ''],
      ['commanders', 'Admiral of the squadron', 1726, 1748, 'navy'],
      ['elites', 'Governor of', 1728, 1752, 'governor'],
      ['elites', 'Governor of', 1728, 1752, 'governor great'],
      ['elites', 'Judge', 1726, 1750, ''],
      ['elites', 'Scholar', 1728, 1752, 'big'],
      ['elites', 'Great landowner', 1730, 1758, ''],
      ['elites', 'Widow with many estates', 1732, 1756, 'woman'],
      ['elites', 'Chief of a tribe', 1732, 1758, ''],
      ['elites', 'Scribe', 1748, 1766, 'great'],
      ['officers', 'Fortress commander', 1736, 1754, ''],
      ['officers', 'Ship’s captain', 1738, 1758, 'navy'],
      ['officers', 'Captain of the Guard', 1746, 1762, ''],
      ['officers', 'Captain of Artillery', 1748, 1764, ''],
      ['officers', 'Captain of Scouts', 1750, 1766, 'great'],
      ['officers', 'Naval Lieutenant', 1758, 1769, 'navy'],
      ['officers', 'Lieutenant of Cavalry', 1760, 1770, ''],
      ['officers', 'Standard-bearer', 1764, 1772, ''],
      ['business', 'Money changer', 1730, 1754, 'big'],
      ['business', 'Shipowner', 1732, 1758, 'port'],
      ['business', 'Caravan owner', 1734, 1760, ''],
      ['business', 'Silk merchant', 1734, 1760, 'great'],
      ['business', 'Grain merchant', 1736, 1760, ''],
      ['business', 'Workshop owner', 1738, 1762, 'woman'],
      ['business', 'Armourer', 1740, 1764, ''],
      ['business', 'Coffeehouse owner', 1742, 1766, '']
    ]
  };

  /*
   * Where a nation differs: its posts (europe if not said), no navy, what a republic calls
   * its head when nobody real is known, and who its people are. Names come from `names`
   * below: `of` for the whole nation, and `in` for a province whose people are others.
   */
  const ways = {
    france: { of: 'french', in: { Corsica: 'italian', Alsace: 'german' } },
    britain: { of: 'english', in: { 'Lowland Scotland': 'scottish', Highlands: 'scottish', Wales: 'welsh', Ulster: 'scottish', Leinster: 'irish', 'Munster and Connacht': 'irish' } },
    spain: { of: 'spanish' },
    portugal: { of: 'portuguese' },
    dutch: { of: 'dutch', republic: true },
    austria: {
      of: 'german',
      in: {
        Bohemia: 'czech', Moravia: 'czech', Hungary: 'hungarian', 'Upper Hungary': 'hungarian', Transylvania: 'hungarian',
        Banat: 'serbian', 'Croatia and Slavonia': 'croatian', Galicia: 'polish', 'Austrian Netherlands': 'dutch', 'Austrian Lombardy': 'italian'
      }
    },
    prussia: { of: 'german', noNavy: true },
    saxony: { of: 'german', noNavy: true },
    bavaria: { of: 'german', noNavy: true },
    hanover: { of: 'german', noNavy: true },
    germany: { of: 'german', noNavy: true },
    poland: { of: 'polish', in: { Courland: 'german' }, noNavy: true },
    russia: { of: 'russian', in: { 'Estonia and Livonia': 'german' } },
    sweden: { of: 'swedish', in: { 'Swedish Pomerania': 'german' } },
    denmark: { of: 'danish', in: { 'Schleswig-Holstein': 'german' } },
    swiss: { of: 'german', in: { 'Bern and the West': 'french', 'Alpine Leagues': 'italian' }, noNavy: true, republic: true },
    sardinia: { of: 'italian', in: { Savoy: 'french', Nice: 'french' } },
    genoa: { of: 'italian', republic: true },
    venice: { of: 'italian', in: { 'Istria and Dalmatia': 'croatian', 'Ionian Islands': 'greek' }, republic: true },
    ragusa: { of: 'croatian', noNavy: true, republic: true, head: 'Rector of the Republic' },
    duchies: { of: 'italian', noNavy: true },
    tuscany: { of: 'italian' },
    papal: { of: 'italian' },
    naples: { of: 'italian' },
    malta: { of: 'maltese' },
    ottoman: {
      posts: 'east', of: 'turkish',
      in: {
        'Greece and the Morea': 'greek', Archipelago: 'greek', Cyprus: 'greek', Wallachia: 'romanian', Moldavia: 'romanian', Serbia: 'serbian',
        Aleppo: 'arabic', Damascus: 'arabic', Sidon: 'arabic', Mosul: 'arabic', Baghdad: 'arabic'
      }
    },
    egypt: { posts: 'east', of: 'arabic' },
    tripoli: { posts: 'east', of: 'arabic' },
    tunis: { posts: 'east', of: 'arabic' },
    algiers: { posts: 'east', of: 'arabic' },
    morocco: { posts: 'east', of: 'arabic' },
    persia: { posts: 'east', of: 'persian', noNavy: true },
    georgia: { of: 'georgian', noNavy: true }
  };

  // Men, women, and families. Where a woman's family name differs, it follows the slash.
  const words = (text) => text.split(', ');
  const names = Object.fromEntries(Object.entries({
    french: ['Antoine, Étienne, François, Jacques, Laurent, Mathieu, Nicolas, Philippe, Guillaume, Claude, Henri, Sébastien, Julien, Bernard, Gaspard, Hippolyte',
      'Jeanne, Marguerite, Thérèse, Adélaïde, Sophie, Geneviève, Élisabeth, Victoire',
      'Beaumont, Chauvin, Delacroix, Fontaine, Garnier, Lambert, Marchand, Moreau, Perrault, Rousselet, Tessier, Valmont, Aubry, Bellegarde, Carpentier, Duchesne, Gauthier, Leclerc, Montclair, Renaud, Saint-Aubin, Vasseur, Boucher, Mercier, Charpentier, Lefort, Dubreuil, Girard, Lemoine, Rivière'],
    english: ['Thomas, William, John, Edward, Robert, Henry, James, Charles, Samuel, Joseph, Benjamin, Nathaniel, Ralph, Hugh, Jonathan, Stephen',
      'Elizabeth, Mary, Anne, Sarah, Catherine, Hannah, Jane, Harriet',
      'Ashworth, Barlow, Carlisle, Dawson, Fairfax, Harding, Langley, Marlowe, Pemberton, Radcliffe, Thornton, Whitfield, Bancroft, Cartwright, Ellison, Greenwood, Holloway, Kendrick, Norwood, Prescott, Standish, Underhill, Wainwright, Yardley, Hargreave, Aldridge, Fenwick, Lockwood, Redfern, Stanhurst'],
    scottish: ['Alexander, Andrew, Archibald, Duncan, Hamish, Malcolm, Neil, Angus, Colin, Ewan', 'Flora, Isobel, Margaret, Elspeth, Agnes, Janet',
      'Buchanan, Campbell, Drummond, Fraser, Gordon, Kinnaird, Lindsay, MacKenzie, MacLeod, Ramsay, Sinclair, Urquhart'],
    welsh: ['Evan, Rhys, Owen, Griffith, Morgan, David', 'Gwen, Angharad, Catrin, Myfanwy', 'Llewellyn, Pritchard, Vaughan, Meredith, Powell, Bevan, Probert'],
    irish: ['Patrick, Daniel, Brendan, Cornelius, Michael, Gerald, Denis, Maurice', 'Bridget, Nora, Honora, Eileen, Kathleen', 'O’Brien, Fitzgerald, MacCarthy, Nugent, O’Sullivan, Plunkett, Burke-Daly, Kavanagh, O’Hara, Sheehan'],
    spanish: ['Alonso, Diego, Fernando, Gonzalo, Ignacio, Joaquín, Juan, Luis, Manuel, Miguel, Rafael, Ramón, Rodrigo, Santiago, Tomás, Vicente',
      'Ana, Beatriz, Catalina, Inés, Isabel, Leonor, Mercedes, Teresa',
      'Aguirre, Alarcón, Ayala, Benavides, Bermúdez, Cárdenas, Castañeda, Córdoba, Escobar, Figueroa, Guzmán, Herrera, Ibarra, Lozano, Mendoza, Montalvo, Navarro, Olmedo, Pacheco, Quiroga, Robledo, Salazar, Sandoval, Tejada, Urrutia, Valdivia, Velasco, Villalobos, Zamora, Zúñiga'],
    portuguese: ['Afonso, António, Bernardo, Duarte, Francisco, Gaspar, Henrique, Jorge, José, Manuel, Miguel, Pedro, Rui, Vasco', 'Beatriz, Francisca, Inês, Joana, Leonor, Mariana, Teresa',
      'Albuquerque, Almeida, Azevedo, Brandão, Cardoso, Coutinho, Falcão, Fonseca, Lacerda, Machado, Mascarenhas, Meneses, Noronha, Pacheco, Pereira, Sampaio, Teixeira, Vasconcelos, Saldanha, Tavares'],
    dutch: ['Adriaan, Cornelis, Dirk, Gerrit, Hendrik, Jacob, Jan, Joost, Maarten, Pieter, Reinier, Willem', 'Anna, Cornelia, Geertruida, Johanna, Maria, Saskia',
      'van den Berg, de Graaf, Van Houten, Bakker, van Loon, de Ruyter, Hooft, van der Meer, Van Dijk, de Witte, Verhoeven, Maes, Claessens, Van Damme, Huygens, Brouwer, van Rijn, Peeters, Wouters, van Aalst'],
    german: ['Friedrich, Heinrich, Johann, Karl, Ludwig, Georg, August, Ernst, Wilhelm, Gottfried, Christoph, Leopold, Maximilian, Konrad, Anton, Matthias',
      'Charlotte, Dorothea, Friederike, Henriette, Katharina, Luise, Magdalena, Wilhelmine',
      'Adler, Bergmann, von Arnstein, Brandt, Eckhart, Falkenrath, Gerlach, Hartmann, Hoffmann, von Kessel, Kramer, Lindner, von Lindau, Neumann, Reinhardt, Richter, von Rosenau, Schäfer, Scholz, Steiner, Vogel, von Wallberg, Weber, Winkler, Ziegler, Baumgarten, Engelhardt, Kirchner, von Tannhof, Zimmermann'],
    czech: ['František, Jan, Josef, Karel, Václav, Tomáš', 'Anna, Barbora, Kateřina, Ludmila', 'Dvořák/Dvořáková, Hájek/Hájková, Kolář/Kolářová, Novotný/Novotná, Sedláček/Sedláčková, Vlček/Vlčková, Procházka/Procházková'],
    hungarian: ['András, Ferenc, Gábor, György, István, János, László, Mihály', 'Borbála, Erzsébet, Ilona, Zsuzsanna', 'Balogh, Bánfalvi, Farkas, Halmos, Kerekes, Molnár, Somogyi, Szentmiklósi, Vadász, Zombori'],
    italian: ['Alessandro, Andrea, Antonio, Carlo, Domenico, Filippo, Francesco, Giacomo, Giovanni, Girolamo, Lorenzo, Marco, Matteo, Niccolò, Paolo, Vincenzo',
      'Bianca, Caterina, Chiara, Giulia, Isabella, Lucia, Maddalena, Teresa',
      'Alberti, Barbieri, Bellini, Bonaventura, Cavalli, Conti, Donati, Fabbri, Ferrante, Galli, Lombardi, Malvezzi, Marchetti, Morosi, Orlandi, Pallanza, Ricci, Rinaldi, Rovere, Salviati, Santoro, Serra, Torelli, Valenti, Vitali, Zanetti, Benedetti, Caruso, Grassi, Monti'],
    polish: ['Andrzej, Antoni, Jakub, Jan, Józef, Kazimierz, Marcin, Michał, Mikołaj, Piotr, Stefan, Tomasz, Wojciech', 'Agnieszka, Anna, Barbara, Helena, Katarzyna, Zofia',
      'Borowski/Borowska, Dąbkowski/Dąbkowska, Gorski/Gorska, Jabłoński/Jabłońska, Kamiński/Kamińska, Krasnodębski/Krasnodębska, Lipski/Lipska, Malinowski/Malinowska, Olszewski/Olszewska, Rudnicki/Rudnicka, Sadowski/Sadowska, Tarnawski/Tarnawska, Wierzbicki/Wierzbicka, Zaleski/Zaleska, Nowak'],
    russian: ['Alexei, Andrei, Boris, Dmitry, Fyodor, Grigory, Ivan, Konstantin, Mikhail, Nikita, Pavel, Pyotr, Sergei, Stepan, Vasily, Yegor',
      'Anastasia, Darya, Elena, Natalia, Praskovya, Sofia, Tatiana, Varvara',
      'Afanasyev/Afanasyeva, Belov/Belova, Chernov/Chernova, Durnovo, Filatov/Filatova, Glebov/Glebova, Golubev/Golubeva, Kazakov/Kazakova, Korsakov/Korsakova, Lebedev/Lebedeva, Melnikov/Melnikova, Morozov/Morozova, Nikitin/Nikitina, Orlovsky/Orlovskaya, Panov/Panova, Rybakov/Rybakova, Sokolov/Sokolova, Tarasov/Tarasova, Ushkov/Ushkova, Volkov/Volkova, Yermolin/Yermolina, Zubarev/Zubareva, Kuznetsov/Kuznetsova, Zhdanov/Zhdanova'],
    swedish: ['Anders, Axel, Carl, Erik, Fredrik, Gustaf, Johan, Lars, Magnus, Nils, Olof, Per', 'Anna, Brita, Catharina, Hedvig, Kristina, Ulrika',
      'Adlercrona, Bergström, Cederhielm, Ekström, Hallberg, Lagerfelt, Lindqvist, Nordenskog, Rosenstierna, Sjöberg, Stålhammar, Wallin, Åkerman, Lilliecrona, Gyllenberg'],
    danish: ['Anders, Christian, Frederik, Hans, Jens, Jørgen, Lars, Mads, Niels, Ole, Peder, Søren', 'Anne, Birgitte, Karen, Kirstine, Mette, Sophie',
      'Bille-Krag, Dahl, Falck, Hansen, Holm, Juel, Krogh, Lund, Møller, Nygaard, Rasmussen, Rosenkilde, Solberg, Thorsen, Winther'],
    croatian: ['Ivan, Luka, Marin, Nikola, Petar, Stjepan, Vlaho, Frano', 'Ana, Jelena, Katarina, Mara, Nikoleta', 'Babić, Bunić, Gradić, Kovačić, Lučić, Marinović, Pavlović, Radić, Tomašević, Vuković, Zorić, Dragić'],
    serbian: ['Đorđe, Jovan, Lazar, Milan, Petar, Stevan, Vuk', 'Jelena, Milica, Stana, Persida', 'Jovanović, Marković, Nikolić, Petrović, Radović, Stojanović, Vasić'],
    greek: ['Andreas, Christos, Dimitrios, Georgios, Ioannis, Konstantinos, Nikolaos, Panagiotis, Spyridon', 'Anna, Eleni, Maria, Sofia, Zoi', 'Argyros, Chalkias, Kalergis, Laskaris, Mavros, Nomikos, Palaiologos, Rallis, Samaras, Vlastos'],
    romanian: ['Alexandru, Constantin, Grigore, Ioan, Mihai, Radu, Ștefan', 'Ecaterina, Elena, Ilinca, Safta', 'Băleanu, Cantemir, Filipescu, Moruzescu, Negrescu, Rosetescu, Văcaru'],
    maltese: ['Ġużeppi, Karlu, Mikiel, Pawlu, Salvu, Vincenz, Antonio, Giovanni', 'Katerina, Marija, Roża, Vittoria', 'Abela, Borg, Camilleri, Farrugia, Galea, Mifsud, Spiteri, Vella, Zammit, Attard, Bonnici, Cassar'],
    georgian: ['Davit, Giorgi, Ioane, Levan, Otar, Revaz, Vakhtang, Zurab', 'Ana, Ketevan, Mariam, Tamar', 'Abashidze, Amilakhvari, Andronikashvili, Baratashvili, Chavchavadze, Eristavi, Jambakuriani, Machabeli, Orbeliani, Tarkhnishvili, Tsereteli, Japaridze'],
    turkish: ['Ahmed, Ali, Hasan, Hüseyin, İbrahim, İsmail, Mahmud, Mehmed, Mustafa, Osman, Ömer, Süleyman', 'Ayşe, Emine, Fatma, Hatice, Zeynep',
      'Arabzade, Bayraktar, Çelebizade, Damadzade, Hacıoğlu, İmamzade, Kadızade, Karaoğlu, Kethüdazade, Paşazade, Tatarcık, Topçuoğlu, Yazıcızade'],
    arabic: ['Abdallah, Ahmad, Ali, Hamza, Hasan, Ibrahim, Khalil, Mahmud, Mansur, Muhammad, Musa, Mustafa, Salim, Sulayman, Umar, Yusuf', 'Aisha, Fatima, Khadija, Maryam, Zaynab',
      'al-Attar, al-Hajj, al-Haddad, al-Katib, al-Khayyat, al-Najjar, al-Sharif, al-Warraq, ibn Hamid/bint Hamid, ibn Nasir/bint Nasir, ibn Said/bint Said, ibn Tahir/bint Tahir, al-Bahri, al-Farisi, al-Mansuri, al-Tajir'],
    persian: ['Abbas, Ali Reza, Asadollah, Hasan, Hossein, Jafar, Karim, Mohammad Taqi, Mehdi, Nasrollah, Reza, Sadeq', 'Fatemeh, Golnar, Maryam, Shirin, Zahra',
      'Astarabadi, Ardabili, Isfahani, Kashani, Kermani, Khorasani, Qazvini, Shirazi, Tabrizi, Yazdi, Hamadani, Mazandarani']
  }).map(([id, [men, women, families]]) => [id, { men: words(men), women: words(women), families: words(families) }]));

  /*
   * Legacy to start with: how much of a name someone has made. [of a standing's first, of its others].
   * A lesser nation's rulers, ministers and commanders have `lesser` of it. `posts` come before these.
   */
  const legacy = {
    rulers: [25, 10], ministers: [14, 10], commanders: [13, 11], notables: [7, 6], elites: [4, 3], officers: [4, 3], business: [2, 2],
    family: 1, // of somebody here
    lesser: 0.7,
    posts: {
      'Governor of': 6, Lawyer: 2, Scribe: 2, 'Colonel of': 5, 'Captain of a ship of the line': 5, 'Ship’s captain': 4, 'Fortress commander': 5, Lieutenant: 2, 'Naval Lieutenant': 2,
      'Second Lieutenant': 1, Ensign: 1, Midshipman: 1, Sergeant: 1, 'Standard-bearer': 1, Banker: 3, Innkeeper: 1
    }
  };

  Object.assign(window.CONTENT, { standings, posts, ways, names, legacy });
})();

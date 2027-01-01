/*
 * What stands in the world: capitol buildings, palaces, manufactories, farms, ports and
 * shipyards. Every asset stands in or beside a city. See game/assets.js for how it is used.
 */
(() => {
  // `icon` is drawn on a square of 24 by 24
  const kinds = [
    { id: 'capitol', name: 'Capitol Building', plural: 'Capitol Buildings', note: 'Where a nation or a province is governed from.',
      icon: 'M12 3L3 8v2h18V8zM5 11h2.5v7H5zM10.75 11h2.5v7h-2.5zM16.5 11H19v7h-2.5zM3 19h18v2.5H3z' },
    { id: 'palace', name: 'Palace', plural: 'Palaces', note: 'Where rulers and great families live and hold court.',
      icon: 'M3 7l4.5 4L12 4l4.5 7L21 7l-2 10H5zM5 18.5h14V21H5z' },
    { id: 'manufactory', name: 'Manufactory', plural: 'Manufactories', note: 'Where goods are made for sale, or arms for the army.',
      icon: 'M3 21V10l5 3.5V10l5 3.5V10l3 2V3h3.5L21 21z' },
    { id: 'farm', name: 'Farm', plural: 'Farms', note: 'The fields and pastures that feed and clothe a nation.',
      icon: 'M11 22h2V9h-2zM11 13c-3.5 0-5.5-2-5.5-5C9 8 11 10 11 13zM13 13c3.5 0 5.5-2 5.5-5-3.5 0-5.5 2-5.5 5zM11 19c-3.5 0-5.5-2-5.5-5 3.5 0 5.5 2 5.5 5zM13 19c3.5 0 5.5-2 5.5-5-3.5 0-5.5 2-5.5 5zM12 1.500c2 2 2 5 0 7-2-2-2-5 0-7z' },
    { id: 'port', name: 'Port', plural: 'Ports', note: 'Docks for loading, unloading and sheltering ships.',
      icon: 'M12 2a3 3 0 0 0-1.250 5.700V9H7.500v2.300h3.250v7.600C7.8 18.4 5.7 16.6 5.2 14.300L6.8 15 5 11l-3 4 1.3-.3C4.2 18.7 7.7 21.5 12 22c4.3-.5 7.8-3.3 8.7-7.300L22 15l-3-4-1.8 4 1.6-.7c-.5 2.3-2.6 4.1-5.550 4.600v-7.600h3.250V9h-3.250V7.700A3 3 0 0 0 12 2zm0 2a1 1 0 1 1 0 2 1 1 0 0 1 0-2z' },
    { id: 'shipyard', name: 'Shipyard', plural: 'Shipyards', note: 'Where ships are built and repaired.',
      icon: 'M11 2v13H4C5 10 8 6 11 2zM13 4c4 2 6 6 6.5 11H13zM2 16.500h20L19 21.500H5z' }
  ];

  // What a farm or manufactory is called, by what comes out of it
  const farms = {
    grain: 'Grain Fields', wine: 'Vineyards', olives: 'Olive Groves', wool: 'Sheep Pastures', cattle: 'Cattle Pastures',
    horses: 'Horse Pastures', camels: 'Camel Pastures', rice: 'Rice Fields', cotton: 'Cotton Fields', dates: 'Date Groves',
    flax: 'Flax Fields', hemp: 'Hemp Fields', fruit: 'Orchards', tobacco: 'Tobacco Fields', 'raw silk': 'Mulberry Groves',
    sugar: 'Sugar Fields', currants: 'Currant Vineyards'
  };
  const works = {
    woollens: 'Woollen Works', cottons: 'Cotton Works', linen: 'Linen Works', silks: 'Silk Works', carpets: 'Carpet Works',
    lace: 'Lace Workshops', ironware: 'Ironworks', cannon: 'Cannon Foundry', arms: 'Arms Manufactory', gunpowder: 'Powder Mills',
    copper: 'Copper Works', silver: 'Silver Works', glass: 'Glassworks', pottery: 'Potteries', paper: 'Paper Mills',
    leather: 'Tanneries', soap: 'Soap Works', salt: 'Saltworks', 'refined sugar': 'Sugar Refinery', spirits: 'Distilleries',
    rope: 'Ropeworks', watches: 'Watchmakers’ Workshops', perfume: 'Perfumeries', marble: 'Marble Works', caps: 'Cap Works',
    tobacco: 'Tobacco Works'
  };

  /*
   * What the provinces produce: farms, then '|', then manufactories beyond those in `sites`.
   * '@' names the city, or else farms go to a province's smaller towns and works to its largest.
   */
  const land = {
    'Île-de-France': 'grain @Chartres, cattle @Beauvais',
    'Normandy': 'cattle @Caen, fruit, horses @Alençon | cottons @Rouen, lace @Alençon',
    'Brittany': 'grain @Vannes, cattle @Rennes, flax @Saint-Malo | linen @Rennes',
    'Picardy and Flanders': 'grain @Arras, flax @Valenciennes | linen @Lille, lace @Valenciennes',
    'Champagne and Lorraine': 'wine @Reims, grain @Châlons, wool @Troyes | woollens @Reims, cottons @Troyes',
    'Alsace': 'wine @Colmar, tobacco @Strasbourg | cottons @Mulhouse, tobacco @Strasbourg',
    'Burgundy': 'wine @Dijon, wine @Mâcon, cattle @Nevers | ironware @Besançon, pottery @Nevers',
    'Anjou and Poitou': 'wine @Angers, grain @Poitiers, hemp @Le Mans | silks @Tours, spirits @Angoulême',
    'Lyonnais and Auvergne': 'grain @Bourges, cattle @Clermont, raw silk @Valence | silks @Lyon',
    'Guyenne and Gascony': 'wine @Bordeaux, grain @Auch, tobacco @Cahors | refined sugar @Bordeaux, woollens @Montauban',
    'Languedoc': 'wine @Béziers, grain @Toulouse, raw silk @Nîmes | woollens @Carcassonne, silks @Nîmes',
    'Provence': 'olives @Aix, wool @Arles, fruit @Antibes | soap @Marseille, perfume @Grasse',
    'Corsica': 'olives @Calvi, wool @Corte',

    'London and the South East': 'grain @Norwich, wool @Colchester, fruit @Dover | silks @London, woollens @Norwich',
    'West Country': 'cattle @Exeter, wool @Salisbury, fruit @Bath | refined sugar @Bristol',
    'Midlands': 'grain @Lincoln, wool @Leicester, cattle @Nottingham | arms @Birmingham, silks @Coventry',
    'Northern England': 'wool @York, cattle @Carlisle, grain @Hull | cottons @Manchester, woollens @Leeds, ironware @Sheffield, glass @Newcastle',
    'Wales': 'wool @Aberystwyth, cattle @Cardiff | copper @Swansea',
    'Lowland Scotland': 'grain @Perth, cattle @Dumfries, flax @Dundee | linen @Dundee',
    'Highlands': 'cattle @Inverness, wool @Kirkwall | spirits @Inverness',
    'Ulster': 'flax @Armagh, cattle @Londonderry | linen @Belfast',
    'Leinster': 'grain @Kilkenny, cattle @Athlone | woollens @Kilkenny',
    'Munster and Connacht': 'cattle @Limerick, cattle @Galway, grain @Tralee',

    'New Castile': 'grain @Cuenca, wool @Albacete, wine @Ciudad Real',
    'Old Castile and León': 'grain @Valladolid, wool @Burgos, wine @Logroño | woollens @Segovia',
    'Galicia and Asturias': 'cattle @Oviedo, flax @Santiago | linen @La Coruña',
    'Navarre and Biscay': 'grain @Pamplona, cattle @Vitoria | ironware @Bilbao, arms @San Sebastián',
    'Aragon': 'grain @Huesca, wool @Teruel, olives @Calatayud | woollens @Zaragoza',
    'Catalonia': 'wine @Tarragona, grain @Lérida, olives @Tortosa | cottons @Barcelona, spirits @Reus',
    'Valencia and Murcia': 'fruit @Castellón, rice @Valencia, dates @Elche, raw silk @Murcia | silks @Valencia, pottery @Alicante',
    'Extremadura': 'wool @Cáceres, cattle @Mérida, grain @Badajoz',
    'Andalusia': 'olives @Jaén, wine @Málaga, wine @Cádiz, horses @Córdoba, grain @Seville | silks @Granada, leather @Córdoba',
    'Balearics': 'olives @Palma, fruit @Mahón | salt @Ibiza',

    'Minho and Trás-os-Montes': 'wine @Porto, grain @Braga, flax @Guimarães | linen @Guimarães, silks @Bragança',
    'Beira': 'olives @Castelo Branco, wool @Guarda, wine @Viseu | pottery @Coimbra',
    'Lisbon and Estremadura': 'grain @Santarém, wine @Lisbon, horses @Santarém | salt @Setúbal',
    'Alentejo': 'grain @Beja, olives @Elvas, wool @Évora | woollens @Portalegre',
    'Algarve': 'fruit @Faro, fruit @Lagos',

    'Holland': 'cattle @Utrecht, cattle @Leiden, grain @Middelburg | woollens @Leiden, linen @Haarlem, refined sugar @Amsterdam',
    'Gelderland and Overijssel': 'cattle @Zwolle, grain @Nijmegen, tobacco @Arnhem | linen @Zutphen, paper @Arnhem',
    'Friesland and Groningen': 'cattle @Leeuwarden, horses @Groningen, grain @Assen | pottery @Harlingen',
    'States Brabant': 'grain @Breda, cattle @Venlo | linen @\'s-Hertogenbosch, arms @Maastricht',

    'Austria': 'wine @Krems, grain @Sankt Pölten, cattle @Linz | arms @Steyr',
    'Inner Austria': 'cattle @Klagenfurt, wine @Marburg, grain @Laibach | ironware @Graz, arms @Klagenfurt',
    'Tyrol': 'wine @Bozen, cattle @Brixen, raw silk @Trent | silks @Trent, cottons @Bregenz',
    'Bohemia': 'grain @Königgrätz, flax @Leitmeritz, cattle @Budweis | linen @Königgrätz, woollens @Reichenberg, glass @Pilsen',
    'Moravia': 'grain @Olmütz, wine @Znaim, wool @Iglau | woollens @Brünn, woollens @Iglau, linen @Troppau',
    'Hungary': 'grain @Szeged, cattle @Debrecen, horses @Pest, wine @Fünfkirchen | leather @Debrecen',
    'Upper Hungary': 'grain @Tyrnau, wine @Eperies, wool @Munkács | silver @Neusohl, copper @Neusohl',
    'Transylvania': 'wool @Brassó, grain @Klausenburg, cattle @Neumarkt | woollens @Hermannstadt, silver @Karlsburg',
    'Banat': 'grain @Temesvár, raw silk @Werschetz, cattle @Pancsova | ironware @Lugos',
    'Croatia and Slavonia': 'grain @Esseg, cattle @Warasdin, wine @Agram | refined sugar @Fiume',
    'Galicia': 'grain @Tarnów, cattle @Czernowitz, horses @Stanislau | linen @Przemyśl, salt @Stanislau',
    'Austrian Netherlands': 'grain @Mons, flax @Ghent, cattle @Bruges, horses @Namur | linen @Ghent, lace @Brussels, arms @Liège, ironware @Namur',
    'Austrian Lombardy': 'rice @Pavia, grain @Cremona, cattle @Lodi, raw silk @Como | silks @Milan, silks @Como',

    'Brandenburg': 'grain @Landsberg, wool @Brandenburg, cattle @Küstrin | woollens @Frankfurt an der Oder',
    'Pomerania': 'grain @Stargard, wool @Köslin',
    'Magdeburg': 'grain @Halberstadt, wool @Stendal | salt @Halle, woollens @Magdeburg',
    'Silesia': 'grain @Breslau, flax @Schweidnitz, wool @Glogau | linen @Hirschberg, woollens @Breslau',
    'West Prussia': 'grain @Kulm, cattle @Marienburg',
    'East Prussia': 'grain @Insterburg, horses @Tilsit, flax @Allenstein',
    'Cleves and Mark': 'grain @Hamm, cattle @Cleves | ironware @Hamm, woollens @Duisburg',
    'East Frisia': 'cattle @Leer, horses @Aurich',

    'Meissen': 'grain @Leipzig, wool @Zwickau, wine @Meissen | silver @Freiberg, cottons @Chemnitz',
    'Lusatia': 'flax @Zittau, grain @Bautzen | linen @Zittau, woollens @Görlitz',
    'Upper Bavaria': 'grain @Straubing, cattle @Rosenheim | pottery @Landshut',
    'Upper Palatinate': 'grain @Cham, cattle @Weiden | ironware @Amberg',
    'Calenberg and Brunswick': 'grain @Hildesheim, horses @Celle, flax @Osnabrück | linen @Osnabrück, woollens @Göttingen',
    'Bremen and Verden': 'cattle @Stade, wool @Lüneburg, horses @Verden | refined sugar @Hamburg, tobacco @Bremen, salt @Lüneburg',
    'Swabia': 'wine @Heilbronn, grain @Ulm, tobacco @Mannheim, cattle @Freiburg | cottons @Augsburg, silver @Augsburg, linen @Ulm',
    'Franconia': 'wine @Würzburg, grain @Ansbach, cattle @Bayreuth | ironware @Nuremberg',
    'Hesse': 'grain @Marburg an der Lahn, fruit @Frankfurt, wool @Fulda | silver @Hanau, linen @Kassel',
    'Rhineland': 'wine @Trier, wine @Worms, grain @Speyer | ironware @Saarbrücken, pottery @Koblenz',
    'Westphalia': 'grain @Paderborn, cattle @Münster, flax @Münster | woollens @Aachen, ironware @Düsseldorf, perfume @Cologne',
    'Thuringia': 'grain @Erfurt, wool @Weimar | woollens @Eisenach, pottery @Gotha',
    'Mecklenburg': 'grain @Neubrandenburg, cattle @Wismar, horses @Schwerin',
    'Salzburg': 'cattle @Radstadt | salt @Hallein',

    'Greater Poland': 'grain @Gnesen, wool @Kalisz, grain @Thorn | woollens @Posen, spirits @Danzig',
    'Lesser Poland': 'grain @Sandomierz, cattle @Lublin | ironware @Kielce',
    'Mazovia': 'grain @Płock, cattle @Łomża',
    'Lithuania': 'flax @Šiauliai, grain @Kovno, cattle @Lida | linen @Grodno',
    'Minsk and Polesia': 'flax @Minsk, cattle @Pinsk, hemp @Bobruisk | glass @Nesvizh',
    'Volhynia': 'grain @Lutsk, cattle @Kovel, horses @Dubno | leather @Zhitomir',
    'Podolia': 'grain @Vinnitsa, cattle @Uman, grain @Bila Tserkva | woollens @Berdichev',
    'Courland': 'grain @Mitau, flax @Bauske | ironware @Goldingen',

    'Ingria and Novgorod': 'flax @Pskov, cattle @Novgorod',
    'Estonia and Livonia': 'grain @Dorpat, flax @Pernau, cattle @Arensburg',
    'White Russia': 'hemp @Gomel, flax @Vitebsk, grain @Mogilev',
    'Smolensk': 'hemp @Bryansk, flax @Vyazma | rope @Kaluga',
    'Moscow': 'grain @Ryazan, flax @Vladimir, cattle @Tver | woollens @Moscow, silks @Moscow',
    'Archangel and Vologda': 'cattle @Vologda, flax @Kostroma | rope @Archangel, linen @Kostroma',
    'Little Russia': 'grain @Poltava, cattle @Kharkov, tobacco @Nezhin | spirits @Chernigov, glass @Kiev',
    'New Russia': 'grain @Ekaterinoslav, wool @Kherson, horses @Cherkassk',
    'Crimea': 'wool @Simferopol, fruit @Bakhchisarai, wine @Kaffa | salt @Kerch',
    'Voronezh': 'grain @Tambov, grain @Kursk, horses @Voronezh, hemp @Orel | woollens @Voronezh',
    'Kazan': 'grain @Simbirsk, cattle @Saransk, flax @Vyatka | leather @Kazan, rope @Nizhny Novgorod, copper @Perm',
    'Lower Volga': 'wool @Stavropol, grain @Saratov, fruit @Astrakhan, camels @Tsaritsyn | silks @Astrakhan, salt @Tsaritsyn',
    'Orenburg and Siberia': 'wool @Orenburg, grain @Ufa, horses @Chelyabinsk | ironware @Ekaterinburg, copper @Ufa, ironware @Chelyabinsk',

    'Svealand': 'grain @Uppsala, cattle @Västerås | copper @Falun, ironware @Karlstad, arms @Örebro',
    'Götaland': 'grain @Linköping, cattle @Växjö, wool @Visby | woollens @Norrköping, refined sugar @Gothenburg, glass @Kalmar',
    'Scania and Blekinge': 'grain @Lund, cattle @Kristianstad, horses @Landskrona',
    'Norrland': 'flax @Hudiksvall, cattle @Östersund | ironware @Gävle, linen @Härnösand',
    'Finland': 'grain @Tavastehus, cattle @Kuopio, cattle @Vasa | ironware @Åbo',
    'Swedish Pomerania': 'grain @Greifswald, horses @Wolgast',

    'Zealand': 'grain @Roskilde, cattle @Rønne | refined sugar @Copenhagen',
    'Jutland and Funen': 'cattle @Ribe, grain @Odense, horses @Viborg',
    'Schleswig-Holstein': 'cattle @Schleswig, grain @Kiel, horses @Glückstadt | spirits @Flensburg, tobacco @Altona',
    'Akershus': 'grain @Hamar, cattle @Fredrikstad | ironware @Christiansand',
    'Bergenhus': 'wool @Stavanger, fruit @Bergen',
    'Trondhjem': 'grain @Trondhjem, cattle @Molde',
    'Iceland and the Faroes': 'wool @Reykjavík, wool @Tórshavn | woollens @Reykjavík',

    'Bern and the West': 'cattle @Fribourg, wine @Lausanne, grain @Bern | watches @Geneva, silks @Basel, cottons @Neuchâtel',
    'Zürich and the East': 'cattle @Lucerne, wine @Schaffhausen, grain @Winterthur | silks @Zürich, cottons @St. Gallen',
    'Alpine Leagues': 'cattle @Chur, wine @Sion, cattle @Bellinzona',

    'Piedmont': 'wine @Asti, rice @Novara, grain @Alessandria, raw silk @Cuneo | silks @Turin',
    'Savoy': 'cattle @Annecy, wine @Chambéry | ironware @Annecy',
    'Nice': 'olives @Sospel, fruit @Nice',
    'Sardinia': 'grain @Oristano, wool @Nuoro, olives @Sassari | salt @Cagliari',
    'Western Riviera': 'olives @Porto Maurizio, fruit @Sanremo | pottery @Savona',
    'Genoa and the Levant': 'olives @Chiavari, wine @La Spezia | silks @Genoa, paper @Genoa, lace @Chiavari',
    'Dogado and Veneto': 'grain @Rovigo, wine @Treviso, raw silk @Vicenza | silks @Vicenza, woollens @Padua',
    'Venetian Lombardy': 'wine @Verona, raw silk @Bergamo, flax @Crema | arms @Brescia, woollens @Bergamo',
    'Friuli': 'wine @Cividale, grain @Pordenone | linen @Udine',
    'Istria and Dalmatia': 'olives @Rovigno, wine @Spalato, wool @Sebenico | spirits @Zara',
    'Ionian Islands': 'olives @Corfu, currants @Zante, currants @Argostoli | salt @Santa Maura',
    'Ragusa': 'olives @Cavtat, wine @Stagno | salt @Stagno',
    'Parma': 'cattle @Parma, grain @Piacenza | silks @Parma',
    'Modena': 'grain @Mirandola, wine @Modena, cattle @Reggio Emilia | marble @Carrara, silks @Reggio Emilia',
    'Lucca': 'olives @Lucca | silks @Lucca',
    'Florence': 'wine @Florence, grain @Arezzo, olives @Pistoia | silks @Florence, woollens @Prato',
    'Pisa': 'grain @Pisa, olives @Leghorn | salt @Volterra, ironware @Piombino, soap @Leghorn',
    'Siena': 'grain @Siena, wine @Montepulciano, cattle @Grosseto',
    'Latium': 'wool @Frosinone, wine @Velletri, cattle @Civitavecchia | woollens @Rome',
    'Umbria': 'olives @Spoleto, wine @Orvieto, grain @Perugia | paper @Foligno, ironware @Terni',
    'Marches': 'grain @Macerata, olives @Ascoli, raw silk @Pesaro | paper @Macerata, pottery @Urbino',
    'Romagna': 'hemp @Bologna, grain @Ferrara, wine @Forlì | silks @Bologna, pottery @Faenza',
    'Terra di Lavoro': 'grain @Capua, wine @Avellino, hemp @Caserta | paper @Salerno',
    'Abruzzo and Molise': 'wool @L\'Aquila, grain @Teramo, olives @Chieti | pottery @Teramo, ironware @Campobasso',
    'Apulia and Basilicata': 'olives @Lecce, grain @Foggia, wine @Brindisi, wool @Potenza | cottons @Lecce, soap @Bari',
    'Calabria': 'olives @Reggio, grain @Crotone, raw silk @Cosenza | silks @Catanzaro',
    'Sicily': 'grain @Girgenti, wine @Trapani, fruit @Syracuse, raw silk @Messina | silks @Catania, salt @Trapani',
    'Malta': 'cotton @Mdina, fruit @Victoria | cottons @Valletta',

    'Thrace': 'grain @Adrianople, tobacco @Kavala, wine @Rodosto | silks @Constantinople, leather @Adrianople',
    'Rumelia': 'grain @Silistria, wool @Sofia, rice @Philippopolis, horses @Shumla | woollens @Philippopolis, woollens @Tarnovo',
    'Macedonia': 'cotton @Serres, tobacco @Üsküb, wool @Bitolia | woollens @Salonica, leather @Kastoria',
    'Albania': 'olives @Avlona, wool @Janina, grain @Berat | silver @Janina, arms @Scutari',
    'Greece and the Morea': 'currants @Patras, olives @Athens, cotton @Larissa, grain @Volos | cottons @Larissa, soap @Athens',
    'Archipelago': 'olives @Candia, olives @Mytilene, fruit @Chios, wine @Rhodes | soap @Canea, silks @Chios',
    'Serbia': 'cattle @Kragujevac, grain @Pristina, wine @Passarowitz | arms @Prizren',
    'Bosnia': 'cattle @Travnik, fruit @Banja Luka, tobacco @Mostar | ironware @Sarajevo',
    'Wallachia': 'grain @Craiova, cattle @Pitești, wine @Ploiești | salt @Ploiești, pottery @Târgoviște',
    'Moldavia': 'cattle @Roman, grain @Kishinev, wine @Focșani, horses @Bender | leather @Jassy',
    'Yedisan': 'wool @Ochakov, grain @Akkerman | salt @Hacıbey',
    'Anatolia': 'grain @Eskişehir, wool @Angora, raw silk @Brusa, rice @Kastamonu | silks @Brusa, woollens @Angora, pottery @Kütahya, copper @Kastamonu',
    'Aidin': 'fruit @Aidin, cotton @Magnesia, grain @Afyonkarahisar, tobacco @Smyrna | carpets @Smyrna, carpets @Afyonkarahisar, cottons @Denizli',
    'Karaman and Cilicia': 'grain @Konya, cotton @Adana, wool @Karaman | carpets @Konya, leather @Kayseri',
    'Sivas and Trebizond': 'grain @Sivas, fruit @Amasya, tobacco @Samsun | copper @Tokat, linen @Trebizond',
    'Erzurum and Van': 'wool @Van, horses @Kars, grain @Erzincan | copper @Erzurum',
    'Diyarbekir': 'grain @Urfa, wool @Mardin, fruit @Malatya | cottons @Diyarbekir, copper @Harput',
    'Aleppo': 'olives @Antioch, tobacco @Latakia, grain @Hama, cotton @Aintab | silks @Aleppo, soap @Aleppo',
    'Damascus': 'grain @Homs, fruit @Damascus, olives @Jerusalem, camels @Ma\'an | silks @Damascus, arms @Damascus, soap @Nablus, glass @Hebron',
    'Sidon': 'cotton @Acre, raw silk @Beirut, fruit @Jaffa, grain @Gaza | soap @Tripoli in Syria',
    'Mosul': 'grain @Erbil, wool @Sulaymaniyah | cottons @Mosul',
    'Baghdad': 'dates @Basra, rice @Hilla, wool @Anah, camels @Samarra | copper @Baghdad, leather @Baghdad',
    'Cyprus': 'cotton @Nicosia, wine @Limassol, grain @Famagusta | salt @Larnaca',

    'Lower Egypt': 'rice @Damietta, grain @Mansura, flax @Tanta, sugar @Rosetta | cottons @Cairo, leather @Cairo, linen @Damietta',
    'Middle Egypt': 'grain @Minya, grain @Beni Suef, fruit @Medinet el-Fayyum | linen @Asyut',
    'Upper Egypt': 'grain @Girga, dates @Aswan, sugar @Esna | pottery @Qena',
    'Sinai': 'dates @El Arish, camels @El Tor',
    'Libyan Desert': 'dates @Siwa, dates @El Kharga',
    'Tripolitania': 'dates @Misrata, olives @Khoms, camels @Sirte | carpets @Misrata',
    'Cyrenaica': 'wool @Benghazi, grain @Derna, dates @Awjila',
    'Fezzan': 'dates @Murzuk, camels @Sabha',
    'Tunis and the Tell': 'grain @Béja, olives @Bizerta, cattle @Le Kef | caps @Tunis, silks @Tunis, pottery @Nabeul',
    'Sahel and Kairouan': 'olives @Sfax, olives @Susa, wool @Kairouan | carpets @Kairouan, soap @Susa',
    'Djerid': 'dates @Tozeur, dates @Gabès, wool @Gafsa | woollens @Djerba',
    'Algiers and Titteri': 'fruit @Blida, grain @Médéa, wine @Miliana | silks @Algiers',
    'Oran and the West': 'grain @Mascara, wool @Tlemcen, horses @Mostaganem | woollens @Tlemcen',
    'Constantine': 'grain @Sétif, dates @Biskra, wool @Bona | leather @Constantine',
    'Fez': 'grain @Fez, olives @Taza, wool @Oujda | leather @Fez, caps @Fez, carpets @Rabat, arms @Tetuan',
    'Meknes and Tafilalt': 'olives @Meknes, dates @Sijilmasa, wool @Midelt | leather @Sijilmasa',
    'Marrakesh': 'grain @Anfa, olives @Marrakesh, cattle @Mazagan | leather @Marrakesh, pottery @Safi',
    'Sous and Draa': 'dates @Zagora, olives @Taroudant, camels @Guelmim | copper @Taroudant, silver @Tiznit',

    'Erivan and Karabagh': 'cotton @Erivan, horses @Shusha, raw silk @Shamakhi | silks @Shamakhi, silks @Ganja, carpets @Shusha',
    'Azerbaijan': 'grain @Khoy, fruit @Urmia, wool @Ardabil | carpets @Tabriz, leather @Tabriz',
    'Gilan and Mazandaran': 'raw silk @Resht, rice @Sari, cotton @Barfurush, horses @Astarabad | silks @Resht',
    'Persian Iraq': 'grain @Hamadan, fruit @Isfahan, horses @Kermanshah, wine @Kazvin | silks @Kashan, cottons @Isfahan, leather @Hamadan, carpets @Sanandaj',
    'Khuzistan': 'dates @Ahvaz, grain @Dizful, camels @Shushtar | cottons @Shushtar',
    'Fars': 'wine @Shiraz, dates @Bushire, wool @Kazerun | glass @Shiraz, silks @Yazd',
    'Khorasan and Kerman': 'wool @Kerman, grain @Nishapur, horses @Meshed | woollens @Kerman, arms @Meshed',
    'Kartli-Kakheti': 'wine @Telavi, grain @Gori, wool @Mtskheta | silks @Tiflis',
    'Imereti and Mingrelia': 'wine @Kutaisi, fruit @Sukhum'
  };

  /*
   * Places that really stood there: 'name | city | owner', with what is made before the owner
   * of a manufactory. The owner is someone in the game, or anyone starting with 'The'.
   * A palace with no owner belongs to the nation's ruler. Capitol buildings here take the
   * place of the plain one that every province's capital has, and shipyards marked with
   * 'The Navy' build warships.
   */
  const sites = {
    france: {
      capitol: ['Hôtel de Ville | Paris | The City of Paris', 'Hall of the Estates General | Versailles'],
      palace: ['Palace of Versailles | Versailles', 'Tuileries Palace | Paris', 'Palais-Royal | Paris | Louis Philippe, Duke of Orléans',
        'Palace of Compiègne | Soissons', 'Palais Rohan | Strasbourg | The Bishop of Strasbourg', 'Palace of the Popes | Avignon | papal/Pius VI'],
      manufactory: ['Gobelins Tapestry Works | Paris | tapestries | The Crown', 'Réveillon Wallpaper Works | Paris | wallpaper | Jean-Baptiste Réveillon',
        'Santerre’s Brewery | Paris | beer | Antoine Joseph Santerre', 'Breguet’s Workshop | Paris | watches | Abraham-Louis Breguet',
        'Sèvres Porcelain Works | Versailles | porcelain | The Crown', 'Jouy Cotton Works | Versailles | printed cottons | Christophe-Philippe Oberkampf',
        'Beauvais Tapestry Works | Beauvais | tapestries | The Crown', 'Saint-Gobain Glassworks | Soissons | mirrors and glass | The Saint-Gobain Company',
        'Hayange Ironworks | Metz | iron and shot | Ignace de Wendel', 'Charleville Arms Manufactory | Verdun | muskets | The Crown',
        'Baccarat Glassworks | Nancy | glass', 'Van Robais Cloth Works | Amiens | fine woollens | The Van Robais family', 'Le Creusot Foundry | Autun | cannon',
        'Indret Cannon Foundry | Nantes | naval guns | The Navy', 'Saint-Étienne Arms Manufactory | Saint-Étienne | muskets | The Crown',
        'Limoges Porcelain Works | Limoges | porcelain | The Crown', 'Annonay Paper Mills | Valence | paper | The Montgolfier family'],
      shipyard: ['Brest Arsenal | Brest | The Navy', 'Toulon Arsenal | Toulon | The Navy', 'Rochefort Arsenal | Rochefort | The Navy',
        'Lorient Shipyard | Lorient | The Navy', 'Nantes Shipyards | Nantes', 'Bordeaux Shipyards | Bordeaux', 'Le Havre Shipyards | Le Havre',
        'Saint-Malo Shipyards | Saint-Malo', 'Bayonne Shipyards | Bayonne', 'Marseille Shipyards | Marseille', 'Dunkirk Shipyards | Dunkirk']
    },
    britain: {
      capitol: ['Palace of Westminster | London | The Nation', 'Dublin Castle | Dublin', 'Parliament House | Edinburgh'],
      palace: ['St James’s Palace | London', 'Windsor Castle | London', 'Queen’s House | London | Charlotte of Mecklenburg-Strelitz',
        'Carlton House | London | George, Prince of Wales', 'Marine Pavilion | Brighton | George, Prince of Wales',
        'Blenheim Palace | Oxford | The Duke of Marlborough', 'Chatsworth House | Derby | The Duke of Devonshire',
        'Castle Howard | York | The Earl of Carlisle', 'Holyrood Palace | Edinburgh', 'Leinster House | Dublin | The Duke of Leinster'],
      manufactory: ['Soho Manufactory | Birmingham | metal goods and steam engines | Matthew Boulton', 'Coalbrookdale Ironworks | Worcester | iron | The Darby family',
        'Cromford Mill | Derby | cotton yarn | Sir Richard Arkwright', 'Etruria Works | Derby | fine pottery | Josiah Wedgwood',
        'Bersham Ironworks | Wrexham | cannon and cylinders | John Wilkinson', 'New Lanark Mills | Glasgow | cotton yarn | David Dale',
        'Carron Ironworks | Stirling | cannon | The Carron Company', 'St James’s Gate Brewery | Dublin | beer | Arthur Guinness',
        'Woolwich Arsenal | London | cannon and shot | The Board of Ordnance', 'Worcester Porcelain Works | Worcester | porcelain',
        'Cyfarthfa Ironworks | Cardiff | iron', 'Axminster Carpet Works | Exeter | carpets', 'Waterford Glassworks | Waterford | glass | The Penrose family'],
      shipyard: ['Portsmouth Dockyard | Portsmouth | The Navy', 'Plymouth Dockyard | Plymouth | The Navy', 'Deptford Dockyard | London | The Navy',
        'Thames Shipyards | London', 'Liverpool Shipyards | Liverpool', 'Bristol Shipyards | Bristol', 'Newcastle Shipyards | Newcastle', 'Hull Shipyards | Hull',
        'Clyde Shipyards | Glasgow', 'Aberdeen Shipyards | Aberdeen', 'Belfast Shipyards | Belfast', 'Cork Shipyards | Cork']
    },
    spain: {
      capitol: ['Palace of the Councils | Madrid'],
      palace: ['Royal Palace of Madrid | Madrid', 'Buen Retiro Palace | Madrid', 'Royal Palace of Aranjuez | Aranjuez', 'La Granja Palace | Segovia',
        'Alcázar of Seville | Seville', 'The Alhambra | Granada', 'Almudaina Palace | Palma'],
      manufactory: ['Royal Tapestry Works | Madrid | tapestries | The Crown', 'Buen Retiro Porcelain Works | Madrid | porcelain | The Crown',
        'Royal Cloth Works | Guadalajara | woollens | The Crown', 'Royal Sword Works | Toledo | swords | The Crown', 'La Granja Glassworks | Segovia | glass | The Crown',
        'La Cavada Cannon Foundry | Santander | naval guns | The Crown', 'Royal Tobacco Works | Seville | cigars and snuff | The Crown', 'Seville Cannon Foundry | Seville | cannon | The Crown'],
      shipyard: ['Ferrol Arsenal | Ferrol | The Navy', 'Cartagena Arsenal | Cartagena | The Navy', 'La Carraca Arsenal | Cádiz | The Navy', 'Mahón Dockyard | Mahón | The Navy',
        'Barcelona Shipyards | Barcelona', 'Bilbao Shipyards | Bilbao', 'Pasajes Shipyards | San Sebastián']
    },
    portugal: {
      capitol: ['Ministries on the Praça do Comércio | Lisbon'],
      palace: ['Queluz Palace | Lisbon', 'Sintra Palace | Sintra', 'Palace of Mafra | Sintra', 'Ducal Palace of Vila Viçosa | Elvas'],
      manufactory: ['Royal Silk Works | Lisbon | silks | The Crown', 'Lisbon Arsenal Foundry | Lisbon | cannon | The Crown', 'Marinha Grande Glassworks | Leiria | glass | The Stephens family',
        'Covilhã Cloth Works | Guarda | woollens | The Crown'],
      shipyard: ['Lisbon Naval Arsenal | Lisbon | The Navy', 'Porto Shipyards | Porto', 'Viana Shipyards | Viana']
    },
    dutch: {
      capitol: ['The Binnenhof | The Hague | The States General', 'Amsterdam Town Hall | Amsterdam | The City of Amsterdam'],
      palace: ['Huis ten Bosch | The Hague', 'Het Loo Palace | Deventer', 'Breda Castle | Breda', 'Stadtholder’s Court | Leeuwarden'],
      manufactory: ['Delft Potteries | Rotterdam | Delftware', 'Schiedam Distilleries | Rotterdam | gin', 'The Hague Cannon Foundry | The Hague | cannon | The State'],
      shipyard: ['Amsterdam Admiralty Yard | Amsterdam | The Navy', 'Dutch East India Company Yard | Amsterdam | The Dutch East India Company', 'Rotterdam Admiralty Yard | Rotterdam | The Navy',
        'Zeeland Admiralty Yard | Middelburg | The Navy', 'Harlingen Admiralty Yard | Harlingen | The Navy']
    },
    austria: {
      capitol: ['Bohemian and Austrian Chancellery | Vienna'],
      palace: ['The Hofburg | Vienna', 'Schönbrunn Palace | Vienna', 'The Belvedere | Vienna', 'Hofburg of Innsbruck | Innsbruck', 'Prague Castle | Prague', 'Buda Castle | Buda',
        'Eszterháza Palace | Raab | The Prince Esterházy', 'Palace of Laeken | Brussels | Maria Christina', 'Royal Palace of Milan | Milan', 'Ducal Palace of Mantua | Mantua'],
      manufactory: ['Imperial Porcelain Works | Vienna | porcelain | The Crown', 'Linz Woollen Works | Linz | woollens | The Crown', 'Wiener Neustadt Silk Works | Wiener Neustadt | silks',
        'Vienna Arsenal | Vienna | cannon | The Crown', 'Reichenberg Glassworks | Reichenberg | Bohemian glass'],
      shipyard: ['Trieste Shipyards | Trieste', 'Fiume Shipyards | Fiume', 'Ostend Shipyards | Ostend']
    },
    prussia: {
      capitol: ['General Directory | Berlin'],
      palace: ['Berlin Palace | Berlin', 'Charlottenburg Palace | Berlin', 'Sanssouci | Potsdam', 'The New Palace | Potsdam', 'Rheinsberg Palace | Berlin | Prince Henry',
        'Royal Palace of Breslau | Breslau', 'Königsberg Castle | Königsberg'],
      manufactory: ['Royal Porcelain Works | Berlin | porcelain | The Crown', 'Friedländer Silk Works | Berlin | silks | David Friedländer', 'Berlin Cannon Foundry | Berlin | cannon | The Crown',
        'Potsdam Arms Manufactory | Potsdam | muskets', 'Malapane Ironworks | Oppeln | iron and shot | The Crown'],
      shipyard: ['Stettin Shipyards | Stettin', 'Königsberg Shipyards | Königsberg', 'Memel Shipyards | Memel', 'Emden Shipyards | Emden']
    },
    saxony: {
      palace: ['Dresden Castle | Dresden', 'Pillnitz Palace | Dresden', 'The Zwinger | Dresden', 'Moritzburg Castle | Meissen'],
      manufactory: ['Meissen Porcelain Works | Meissen | porcelain | The Crown', 'Göschen’s Press | Leipzig | books | Georg Joachim Göschen', 'Dresden Cannon Foundry | Dresden | cannon | The Crown']
    },
    bavaria: {
      capitol: ['Hall of the Imperial Diet | Regensburg | The Imperial Diet'],
      palace: ['Munich Residence | Munich', 'Nymphenburg Palace | Munich', 'Schleissheim Palace | Munich', 'Palace of Thurn and Taxis | Regensburg | The Prince of Thurn and Taxis'],
      manufactory: ['Nymphenburg Porcelain Works | Munich | porcelain | The Crown', 'Amberg Arms Manufactory | Amberg | muskets | The Crown']
    },
    hanover: {
      palace: ['Leine Palace | Hanover', 'Herrenhausen Palace | Hanover', 'Brunswick Palace | Brunswick | Charles William Ferdinand'],
      manufactory: ['Fürstenberg Porcelain Works | Göttingen | porcelain | Charles William Ferdinand'],
      shipyard: ['Hamburg Shipyards | Hamburg', 'Bremen Shipyards | Bremen']
    },
    germany: {
      capitol: ['The Römer | Frankfurt | The City of Frankfurt'],
      palace: ['New Palace of Stuttgart | Stuttgart | Charles Eugene', 'Ludwigsburg Palace | Stuttgart | Charles Eugene', 'Karlsruhe Palace | Karlsruhe | Charles Frederick',
        'Mannheim Palace | Mannheim | bavaria/Charles Theodore', 'Würzburg Residence | Würzburg | The Prince-Bishop of Würzburg', 'New Residence | Bamberg | The Prince-Bishop of Bamberg',
        'New Palace of Bayreuth | Bayreuth | The Margrave of Ansbach', 'Weissenstein Palace | Kassel | William IX', 'Electoral Palace of Mainz | Mainz | The Archbishop of Mainz',
        'Electoral Palace of Koblenz | Koblenz | The Archbishop of Trier', 'Electoral Palace of Bonn | Bonn | Maximilian Francis of Austria', 'Belvedere Palace | Weimar | Charles Augustus',
        'Friedenstein Palace | Gotha | The Duke of Saxe-Gotha', 'Ludwigslust Palace | Schwerin | Frederick Francis I', 'Salzburg Residence | Salzburg | Hieronymus von Colloredo'],
      manufactory: ['Ludwigsburg Porcelain Works | Stuttgart | porcelain | Charles Eugene', 'Höchst Porcelain Works | Frankfurt | porcelain', 'Frankenthal Porcelain Works | Mannheim | porcelain | bavaria/Charles Theodore'],
      shipyard: ['Rostock Shipyards | Rostock']
    },
    poland: {
      capitol: ['Royal Castle, Hall of the Sejm | Warsaw'],
      palace: ['Łazienki Palace | Warsaw', 'Wawel Castle | Cracow', 'Nesvizh Castle | Nesvizh | Karol Stanisław Radziwiłł', 'Branicki Palace | Białystok | The Branicki family',
        'Potocki Palace of Tulchyn | Bratslav | The Potocki family', 'Mitau Palace | Mitau | The Duke of Courland'],
      manufactory: ['Kozienice Arms Manufactory | Radom | muskets | The Crown', 'Korets Porcelain Works | Rovno | porcelain | The Czartoryski family', 'Slutsk Sash Works | Slutsk | silk sashes | Karol Stanisław Radziwiłł',
        'Warsaw Cannon Foundry | Warsaw | cannon | The Crown'],
      shipyard: ['Danzig Shipyards | Danzig', 'Windau Shipyards | Windau']
    },
    russia: {
      capitol: ['The Governing Senate | Saint Petersburg', 'Kremlin Senate | Moscow'],
      palace: ['The Winter Palace | Saint Petersburg', 'Peterhof | Saint Petersburg', 'Catherine Palace | Saint Petersburg', 'Tauride Palace | Saint Petersburg | Grigory Potemkin',
        'Gatchina Palace | Gatchina | Grand Duke Paul', 'Kremlin Palace | Moscow', 'Kuskovo | Moscow | The Sheremetev family', 'Mariinskyi Palace | Kiev', 'Khan’s Palace | Bakhchisarai'],
      manufactory: ['Imperial Porcelain Works | Saint Petersburg | porcelain | The Crown', 'Sestroretsk Arms Manufactory | Vyborg | muskets | The Crown', 'Tula Arms Manufactory | Tula | muskets and sabres | The Crown',
        'Great Yaroslavl Works | Yaroslavl | linen', 'Alexandrovsky Cannon Foundry | Petrozavodsk | cannon | The Crown', 'Bryansk Arsenal | Bryansk | cannon | The Crown'],
      shipyard: ['Saint Petersburg Admiralty | Saint Petersburg | The Navy', 'Kronstadt Dockyard | Kronstadt | The Navy', 'Archangel Admiralty | Archangel | The Navy', 'Kherson Admiralty | Kherson | The Navy',
        'Sevastopol Dockyard | Sevastopol | The Navy', 'Taganrog Admiralty | Taganrog | The Navy', 'Kazan Admiralty | Kazan | The Navy', 'Astrakhan Admiralty | Astrakhan | The Navy',
        'Riga Shipyards | Riga']
    },
    sweden: {
      capitol: ['The House of Nobility | Stockholm | The Nobility'],
      palace: ['Stockholm Palace | Stockholm', 'Drottningholm Palace | Stockholm', 'Gripsholm Castle | Nyköping', 'Uppsala Castle | Uppsala'],
      manufactory: ['Rörstrand Potteries | Stockholm | pottery', 'Åker Cannon Foundry | Nyköping | cannon', 'Finspång Cannon Foundry | Linköping | cannon', 'Huskvarna Arms Manufactory | Jönköping | muskets'],
      shipyard: ['Karlskrona Dockyard | Karlskrona | The Navy', 'Stockholm Galley Yard | Stockholm | The Navy', 'Sveaborg Dockyard | Sveaborg | The Navy', 'Gothenburg Shipyards | Gothenburg', 'Åbo Shipyards | Åbo',
        'Stralsund Shipyards | Stralsund']
    },
    denmark: {
      capitol: ['The Red Building | Copenhagen'],
      palace: ['Christiansborg Palace | Copenhagen', 'Bernstorff Palace | Copenhagen | Andreas Peter Bernstorff', 'Frederiksborg Castle | Elsinore', 'Fredensborg Palace | Elsinore', 'Gottorp Castle | Schleswig'],
      manufactory: ['Royal Copenhagen Porcelain Works | Copenhagen | porcelain | The Crown', 'Hellebæk Arms Manufactory | Elsinore | muskets', 'Frederiksværk Cannon Foundry | Roskilde | cannon and gunpowder | The Crown',
        'Kongsberg Silver Works | Kongsberg | silver | The Crown', 'Røros Copper Works | Røros | copper | The Røros Company'],
      shipyard: ['Holmen Naval Yard | Copenhagen | The Navy', 'Copenhagen Merchant Yards | Copenhagen | Frédéric de Coninck', 'Bergen Shipyards | Bergen', 'Trondhjem Shipyards | Trondhjem', 'Altona Shipyards | Altona', 'Lübeck Shipyards | Lübeck']
    },
    swiss: { capitol: ['Bern Town Hall | Bern', 'Zürich Town Hall | Zürich'] },
    sardinia: {
      capitol: ['Palace of the Secretariats | Turin'],
      palace: ['Royal Palace of Turin | Turin', 'Stupinigi | Turin', 'Palace of Venaria | Turin', 'Castle of the Dukes of Savoy | Chambéry', 'Royal Palace of Cagliari | Cagliari'],
      manufactory: ['Turin Arsenal | Turin | cannon | The Crown'],
      shipyard: ['Villefranche Dockyard | Villefranche | The Navy']
    },
    genoa: {
      capitol: ['Doge’s Palace | Genoa'],
      palace: ['Palazzo del Principe | Genoa | The Doria family'],
      shipyard: ['Genoa Arsenal | Genoa | The Navy', 'Savona Shipyards | Savona']
    },
    venice: {
      capitol: ['Doge’s Palace | Venice'],
      palace: ['Villa Pisani | Padua | The Pisani family'],
      manufactory: ['Murano Glassworks | Venice | glass and mirrors'],
      shipyard: ['Venice Arsenal | Venice | The Navy', 'Gouvia Arsenal | Corfu | The Navy', 'Chioggia Shipyards | Chioggia']
    },
    ragusa: { capitol: ['Rector’s Palace | Ragusa'], shipyard: ['Gravosa Shipyards | Ragusa'] },
    duchies: {
      capitol: ['Palace of the Elders | Lucca'],
      palace: ['Palazzo del Giardino | Parma', 'Palace of Colorno | Parma', 'Ducal Palace of Modena | Modena | Ercole III d’Este'],
      manufactory: ['Ducal Press | Parma | books']
    },
    tuscany: {
      capitol: ['Palazzo Vecchio | Florence'],
      palace: ['Pitti Palace | Florence', 'Villa of Poggio a Caiano | Prato'],
      manufactory: ['Doccia Porcelain Works | Florence | porcelain | Lorenzo Ginori'],
      shipyard: ['Leghorn Shipyards | Leghorn']
    },
    papal: {
      capitol: ['Palazzo della Cancelleria | Rome'],
      palace: ['Quirinal Palace | Rome', 'Vatican Palace | Rome', 'Castel Gandolfo | Velletri'],
      shipyard: ['Civitavecchia Dockyard | Civitavecchia | The Navy', 'Ancona Shipyards | Ancona']
    },
    naples: {
      palace: ['Royal Palace of Naples | Naples', 'Palace of Capodimonte | Naples', 'Palace of Portici | Naples', 'Palace of Caserta | Caserta', 'Palace of the Normans | Palermo'],
      manufactory: ['Royal Porcelain Works | Naples | porcelain | The Crown', 'Torre Annunziata Arms Manufactory | Naples | muskets | The Crown', 'San Leucio Silk Works | Caserta | silks | The Crown'],
      shipyard: ['Castellammare Shipyard | Naples | The Navy', 'Palermo Arsenal | Palermo | The Navy', 'Messina Shipyards | Messina']
    },
    malta: {
      capitol: ['Chancery of the Order | Valletta'],
      palace: ['Grand Master’s Palace | Valletta', 'Verdala Palace | Mdina'],
      shipyard: ['Dockyard of the Galleys | Valletta | The Navy']
    },
    ottoman: {
      capitol: ['The Sublime Porte | Constantinople'],
      palace: ['Topkapı Palace | Constantinople', 'Aynalıkavak Palace | Constantinople', 'Ishak Pasha Palace | Bayazid | The Pasha of Bayazid', 'Azm Palace of Damascus | Damascus | The Azm family', 'Azm Palace of Hama | Hama | The Azm family'],
      manufactory: ['Tophane Cannon Foundry | Constantinople | cannon | The Crown', 'Imperial Powder Works | Constantinople | gunpowder | The Crown'],
      shipyard: ['Imperial Arsenal | Constantinople | The Navy', 'Sinope Dockyard | Sinope | The Navy', 'Rhodes Dockyard | Rhodes | The Navy', 'Basra Shipyards | Basra']
    },
    egypt: {
      capitol: ['Citadel of Cairo | Cairo'],
      palace: ['Murad Bey’s Palace | Cairo | Murad Bey'],
      shipyard: ['Suez Shipyard | Suez', 'Alexandria Shipyards | Alexandria']
    },
    tripoli: { palace: ['The Red Castle | Tripoli'], shipyard: ['Tripoli Arsenal | Tripoli | The Navy'] },
    tunis: { capitol: ['Kasbah of Tunis | Tunis'], palace: ['Bardo Palace | Tunis'], shipyard: ['Porto Farina Arsenal | Bizerta | The Navy'] },
    algiers: { capitol: ['Kasbah of Algiers | Algiers'], palace: ['Jenina Palace | Algiers'], shipyard: ['Algiers Arsenal | Algiers | The Navy'] },
    morocco: {
      palace: ['Royal Palace of Marrakesh | Marrakesh', 'Royal Palace of Fez | Fez', 'Royal Palace of Meknes | Meknes'],
      shipyard: ['Salé Shipyards | Salé | The Navy']
    },
    persia: { palace: ['Golestan Palace | Tehran', 'Chehel Sotoun | Isfahan', 'Citadel of Karim Khan | Shiraz | Lotf Ali Khan', 'Sardar’s Palace | Erivan | The Khan of Erivan'] },
    georgia: { palace: ['Royal Palace of Tiflis | Tiflis', 'Royal Castle of Telavi | Telavi'], manufactory: ['Tiflis Cannon Foundry | Tiflis | cannon | The Crown'] }
  };

  // What a province's plain capitol building is called
  const seats = {
    france: 'Intendancy', russia: 'Governor’s House', austria: 'Gubernium', prussia: 'War and Domains Chamber', dutch: 'Provincial House', swiss: 'Town Hall', venice: 'Governor’s Palace', genoa: 'Governor’s Palace',
    ottoman: 'Pasha’s Residence', egypt: 'Bey’s Residence', tripoli: 'Bey’s Residence', tunis: 'Kasbah', algiers: 'Bey’s Residence', morocco: 'Kasbah', persia: 'Citadel', georgia: 'Governor’s House'
  };

  // Which kinds of asset people in these posts own one of, near where they live
  const owners = {
    farm: ['Great landowner', 'Country landowner', 'Landowner and former officer', 'Widow with many estates'],
    manufactory: ['Textile manufacturer', 'Workshop owner'],
    shipyard: ['Shipowner']
  };

  window.CONTENT.assets = { kinds, farms, works, land, sites, seats, owners };
})();

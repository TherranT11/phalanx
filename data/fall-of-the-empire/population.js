/*
 * People in each city, in thousands. A province's population is the sum of its
 * cities, and decides how much grain it eats (see peoplePerGrain in
 * rules/supply.js). Ancient figures are uncertain; these are rounded for play.
 */
(() => {
  window.EMPIRE_CONTENT['fall-of-the-empire'].population = {
    // Italia and the islands
    Roma: 500, Mediolanum: 100, Aquileia: 60, Ravenna: 40, Genua: 15, Pisae: 15, Neapolis: 40,
    Brundisium: 20, Tarentum: 20, Rhegium: 10, Messana: 20, Syracusae: 45, Aleria: 5, Caralis: 10,

    // Britannia
    Londinium: 40, Eburacum: 20, Deva: 8, Camulodunum: 12,

    // Gallia and Germania
    Lutetia: 25, Lugdunum: 50, 'Augusta Treverorum': 80, 'Colonia Agrippina': 40, Mogontiacum: 30,
    Argentoratum: 20, Noviomagus: 10, Gesoscribate: 8, Rotomagus: 15, Avaricum: 20, Vesontio: 20,
    Burdigala: 35, Narbo: 40, Arelate: 60, Massilia: 40,

    // Hispania
    Tarraco: 30, Caesaraugusta: 20, Legio: 10, Bracara: 20, Brigantium: 8, Toletum: 15,
    'Emerita Augusta': 50, Olisipo: 25, Corduba: 40, Hispalis: 35, Gades: 40, 'Carthago Nova': 25,
    Valentia: 15, Palma: 8,

    // Africa
    Tingis: 15, Sala: 5, Caesarea: 25, 'Hippo Regius': 30, Carthago: 200, Hadrumetum: 35,
    Theveste: 25, Tacape: 10, 'Lepcis Magna': 40, Berenice: 15, Cyrene: 25,

    // The Danube and the Balkans
    'Augusta Vindelicum': 10, 'Castra Regina': 8, Lauriacum: 8, Vindobona: 10, Carnuntum: 20,
    Aquincum: 20, Sirmium: 50, Singidunum: 12, Viminacium: 20, Sarmizegetusa: 5, Porolissum: 3,
    Naissus: 25, Serdica: 25, Novae: 10, Dorostorum: 10, Tomis: 25, Hadrianopolis: 30, Salona: 50,
    Dyrrachium: 25, Thessalonica: 120, Athenae: 25, Corinthus: 35, Gortyna: 20, Chersonesus: 8,
    Panticapaeum: 15,

    // Asia Minor
    Constantinopolis: 300, Nicaea: 35, Pergamon: 40, Smyrna: 70, Ephesus: 120, Rhodos: 25,
    Ancyra: 40, Iconium: 25, 'Caesarea Mazaca': 60, Sinope: 15, Trapezus: 15, Paphos: 15, Salamis: 30,

    // The East
    Antiochia: 200, Edessa: 40, Amida: 25, Nisibis: 40, Palmyra: 15, Damascus: 45, Tyrus: 30,
    'Caesarea Maritima': 40, Hierosolyma: 30, Bostra: 20, Petra: 10, Aila: 5, Artaxata: 40,
    Ctesiphon: 400, Charax: 30,

    // Parthia
    Singara: 10, Arbela: 35, Ganzaca: 30, Ecbatana: 60, Rhagae: 50, Aspadana: 40, Susa: 50,
    Istakhr: 60, Siraf: 15, Zadracarta: 25, Hecatompylos: 30, Susia: 20, Carmana: 30, Harmozia: 15,

    // Aegyptus
    Alexandria: 300, Pelusium: 20, Memphis: 40, Paraetonium: 5, Ptolemais: 35, Thebae: 30,
    Syene: 10, 'Myos Hormos': 5
  };
})();

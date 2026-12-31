/*
 * The living characters of each empire when the campaign opens, in 395 AD.
 *
 * The names were all in use in the late fourth century. Many belong to real people
 * of the time, such as Stilicho, Rufinus, Symmachus and Hypatia; others are invented.
 * Ages are often estimates, and wealth (1 to 4), command (0 to 10) and influence
 * (0 to 20) are game values. Titles are handed out at the start of each game:
 * see OFFICES in rules/characters.js.
 */
(() => {
  // id, name, sex, age, command, influence, wealth, home, [[relative's id, relation]]
  const west = [
    ['stilicho', 'Stilicho', 'm', 36, 9, 15, 4, 'Mediolanum', [['serena', 'Spouse'], ['maria', 'Child'], ['eucherius', 'Child']]],
    ['symmachus', 'Symmachus', 'm', 50, 1, 14, 4, 'Roma', [['galla', 'Child']]],
    ['theodorus', 'Theodorus', 'm', 45, 2, 11, 3, 'Mediolanum', []],
    ['flavianus', 'Flavianus', 'm', 37, 4, 9, 3, 'Roma', []],
    ['gildo', 'Gildo', 'm', 60, 5, 9, 4, 'Carthago', [['salvina', 'Child']]],
    ['constantius', 'Constantius', 'm', 25, 7, 4, 1, 'Arelate', []],
    ['olybrius', 'Olybrius', 'm', 19, 2, 8, 4, 'Roma', [['proba', 'Parent'], ['probinus', 'Sibling']]],
    ['probinus', 'Probinus', 'm', 18, 1, 7, 4, 'Roma', [['proba', 'Parent'], ['olybrius', 'Sibling']]],
    ['florentinus', 'Florentinus', 'm', 41, 2, 10, 3, 'Augusta Treverorum', [['florentina', 'Child']]],
    ['gaudentius', 'Gaudentius', 'm', 33, 6, 5, 2, 'Aquileia', [['aetius', 'Child']]],
    ['jovius', 'Jovius', 'm', 35, 3, 8, 2, 'Ravenna', []],
    ['macrobius', 'Macrobius', 'm', 28, 0, 7, 2, 'Carthago', []],
    ['limenius', 'Limenius', 'm', 48, 2, 9, 3, 'Lugdunum', []],
    ['ursicinus', 'Ursicinus', 'm', 44, 6, 4, 2, 'Sirmium', []],
    ['marcellus', 'Marcellus', 'm', 39, 5, 5, 2, 'Londinium', []],
    ['severus', 'Severus', 'm', 52, 4, 6, 2, 'Tarraco', []],
    ['castinus', 'Castinus', 'm', 31, 6, 3, 1, 'Mogontiacum', []],
    ['vitalianus', 'Vitalianus', 'm', 47, 4, 5, 2, 'Corduba', []],
    ['sebastianus', 'Sebastianus', 'm', 66, 5, 8, 3, 'Neapolis', []],
    ['eucherius', 'Eucherius', 'm', 6, 0, 3, 2, 'Mediolanum', [['stilicho', 'Parent'], ['serena', 'Parent'], ['maria', 'Sibling']]],
    ['aetius', 'Aetius', 'm', 4, 1, 1, 1, 'Aquileia', [['gaudentius', 'Parent']]],
    ['serena', 'Serena', 'f', 29, 1, 13, 4, 'Mediolanum', [['stilicho', 'Spouse'], ['maria', 'Child'], ['eucherius', 'Child']]],
    ['proba', 'Proba', 'f', 44, 0, 11, 4, 'Roma', [['olybrius', 'Child'], ['probinus', 'Child']]],
    ['laeta', 'Laeta', 'f', 34, 0, 9, 4, 'Roma', []],
    ['placidia', 'Galla Placidia', 'f', 5, 1, 6, 3, 'Mediolanum', [['honorius', 'Sibling'], ['arcadius', 'Sibling']]],
    ['maria', 'Maria', 'f', 10, 0, 4, 2, 'Mediolanum', [['stilicho', 'Parent'], ['serena', 'Parent'], ['eucherius', 'Sibling']]],
    ['galla', 'Galla', 'f', 20, 0, 7, 3, 'Roma', [['symmachus', 'Parent']]],
    ['florentina', 'Florentina', 'f', 19, 0, 5, 2, 'Emerita Augusta', [['florentinus', 'Parent']]]
  ];
  const east = [
    ['rufinus', 'Rufinus', 'm', 60, 3, 17, 4, 'Constantinopolis', []],
    ['eutropius', 'Eutropius', 'm', 61, 2, 14, 4, 'Constantinopolis', []],
    ['timasius', 'Timasius', 'm', 54, 8, 9, 3, 'Constantinopolis', [['pentadia', 'Spouse'], ['syagrius', 'Child']]],
    ['gainas', 'Gainas', 'm', 43, 7, 5, 2, 'Hadrianopolis', []],
    ['fravitta', 'Fravitta', 'm', 47, 7, 6, 2, 'Thessalonica', []],
    ['abundantius', 'Abundantius', 'm', 57, 6, 8, 3, 'Nicaea', []],
    ['addaeus', 'Addaeus', 'm', 46, 5, 5, 2, 'Antiochia', []],
    ['aurelianus', 'Aurelianus', 'm', 44, 1, 12, 3, 'Constantinopolis', []],
    ['caesarius', 'Caesarius', 'm', 46, 2, 11, 3, 'Constantinopolis', []],
    ['anthemius', 'Anthemius', 'm', 38, 3, 11, 3, 'Constantinopolis', [['isidorus', 'Child']]],
    ['eutychianus', 'Eutychianus', 'm', 42, 1, 9, 3, 'Alexandria', []],
    ['synesius', 'Synesius', 'm', 25, 3, 5, 2, 'Cyrene', []],
    ['tribigild', 'Tribigild', 'm', 36, 6, 3, 1, 'Ephesus', []],
    ['leo', 'Leo', 'm', 34, 3, 4, 1, 'Serdica', []],
    ['probus', 'Probus', 'm', 40, 5, 5, 2, 'Naissus', []],
    ['arsacius', 'Arsacius', 'm', 45, 4, 5, 2, 'Trapezus', []],
    ['serapion', 'Serapion', 'm', 58, 2, 6, 3, 'Alexandria', []],
    ['hypatius', 'Hypatius', 'm', 72, 1, 10, 3, 'Athenae', []],
    ['isidorus', 'Isidorus', 'm', 8, 0, 2, 2, 'Constantinopolis', [['anthemius', 'Parent']]],
    ['syagrius', 'Syagrius', 'm', 15, 3, 2, 2, 'Constantinopolis', [['timasius', 'Parent'], ['pentadia', 'Parent']]],
    ['eudoxia', 'Aelia Eudoxia', 'f', 17, 0, 12, 4, 'Constantinopolis', [['arcadius', 'Spouse']]],
    ['olympias', 'Olympias', 'f', 30, 0, 10, 4, 'Constantinopolis', []],
    ['pentadia', 'Pentadia', 'f', 41, 0, 7, 3, 'Constantinopolis', [['timasius', 'Spouse'], ['syagrius', 'Child']]],
    ['marsa', 'Marsa', 'f', 48, 0, 8, 3, 'Constantinopolis', []],
    ['salvina', 'Salvina', 'f', 16, 0, 5, 2, 'Constantinopolis', [['gildo', 'Parent']]],
    ['hypatia', 'Hypatia', 'f', 38, 0, 9, 2, 'Alexandria', []]
  ];

  // Names used by Parthians and Persians, not all of them from this century
  const parthia = [
    ['surena', 'Surena', 'm', 48, 8, 13, 4, 'Ctesiphon', []],
    ['vologases', 'Vologases', 'm', 44, 6, 8, 3, 'Nisibis', []],
    ['gondophares', 'Gondophares', 'm', 51, 6, 7, 3, 'Hecatompylos', []],
    ['tiridates', 'Tiridates', 'm', 39, 5, 6, 2, 'Artaxata', []],
    ['pacorus', 'Pacorus', 'm', 33, 5, 5, 2, 'Ecbatana', []],
    ['ardashir', 'Ardashir', 'm', 29, 5, 4, 2, 'Istakhr', []],
    ['hormizd', 'Hormizd', 'm', 55, 3, 14, 4, 'Ctesiphon', [['boran', 'Spouse']]],
    ['phraates', 'Phraates', 'm', 62, 3, 11, 4, 'Ecbatana', []],
    ['narseh', 'Narseh', 'm', 41, 2, 11, 3, 'Istakhr', []],
    ['orodes', 'Orodes', 'm', 57, 2, 10, 3, 'Susa', []],
    ['osroes', 'Osroes', 'm', 46, 3, 9, 3, 'Arbela', []],
    ['sanatruces', 'Sanatruces', 'm', 36, 2, 9, 2, 'Nisibis', []],
    ['vonones', 'Vonones', 'm', 68, 1, 9, 3, 'Ganzaca', []],
    ['zamasp', 'Zamasp', 'm', 31, 2, 8, 2, 'Carmana', []],
    ['varaz', 'Varaz', 'm', 27, 4, 7, 2, 'Artaxata', []],
    ['yazdin', 'Yazdin', 'm', 43, 1, 8, 2, 'Hecatompylos', []],
    ['shapur', 'Shapur', 'm', 24, 3, 6, 3, 'Ctesiphon', []],
    ['boran', 'Boran', 'f', 47, 1, 10, 4, 'Ctesiphon', [['hormizd', 'Spouse']]],
    ['denag', 'Denag', 'f', 26, 0, 7, 2, 'Ecbatana', []]
  ];

  const emperors = [
    {
      id: 'arcadius', name: 'Arcadius', sex: 'm', office: 'emperor', power: 'east',
      home: 'Constantinopolis',
      personality: 'Paranoid', // emperors only
      years: 18, wealth: 4, command: 2, influence: 9,
      relationships: [
        ['eudoxia', 'Spouse'], ['honorius', 'Sibling'], ['placidia', 'Sibling'], ['Theodosius I (deceased)', 'Parent']
      ]
    },
    {
      id: 'honorius', name: 'Honorius', sex: 'm', office: 'emperor', power: 'west',
      home: 'Mediolanum',
      personality: 'Timid',
      years: 10, wealth: 4, command: 1, influence: 7,
      relationships: [['arcadius', 'Sibling'], ['placidia', 'Sibling'], ['Theodosius I (deceased)', 'Parent']]
    }
  ];

  /*
   * Everyone in the two empires is Roman but these; everyone outside them is Barbarian.
   * Stilicho's father was a Vandal, Eudoxia's a Frank, and Gildo was a prince of the Moors.
   */
  const HALF = ['stilicho', 'eucherius', 'maria', 'eudoxia', 'salvina'];
  const BARBARIAN = ['gildo', 'gainas', 'fravitta', 'tribigild'];
  const lineageOf = (id, power) => (HALF.includes(id) ? 'Half Roman'
    : power === 'parthia' || BARBARIAN.includes(id) ? 'Barbarian' : 'Roman');

  const from = (power, list) => list.map(
    ([id, name, sex, years, command, influence, wealth, home, relationships]) => (
      { id, name, sex, lineage: lineageOf(id, power), office: null, power, home, years, wealth, command, influence, relationships }
    )
  );

  window.EMPIRE_CONTENT['fall-of-the-empire'].people = [...emperors, ...from('west', west), ...from('east', east), ...from('parthia', parthia)];
})();

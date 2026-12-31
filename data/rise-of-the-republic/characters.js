/*
 * The leading people of Rome and Carthage in 300 BC.
 *
 * Rome's men are nearly all real: most held the consulship between 322 and 278 BC, and
 * Verginia founded the shrine of Plebeian Modesty. Most of the unmarried daughters
 * are invented. Carthage's own records are lost, so
 * its people are invented, with names the Carthaginians used. Ages are often guesses.
 */
(() => {
  // id, name, sex, age, command, influence, wealth, home, [[relative's id, relation]]
  const rome = [
    ['rullianus', 'Quintus Fabius Rullianus', 'm', 60, 9, 15, 4, 'Roma', [['gurges', 'Child'], ['fabia', 'Child']]],
    ['decius', 'Publius Decius Mus', 'm', 48, 8, 12, 3, 'Roma', [['decia', 'Child'], ['mus', 'Child']]],
    ['pansa', 'Quintus Appuleius Pansa', 'm', 45, 5, 8, 2, 'Roma', []],
    ['caecus', 'Appius Claudius Caecus', 'm', 44, 4, 16, 4, 'Roma', [['claudia', 'Child']]],
    ['cursor', 'Lucius Papirius Cursor', 'm', 36, 7, 9, 3, 'Roma', [['papiria', 'Sibling']]],
    ['dentatus', 'Manius Curius Dentatus', 'm', 32, 8, 7, 1, 'Roma', []],
    ['barbatus', 'Lucius Cornelius Scipio Barbatus', 'm', 38, 7, 10, 3, 'Roma', [['cornelia', 'Spouse']]],
    ['volumnius', 'Lucius Volumnius Flamma', 'm', 46, 7, 9, 2, 'Capua', [['verginia', 'Spouse']]],
    ['centumalus', 'Gnaeus Fulvius Centumalus', 'm', 42, 6, 8, 2, 'Fregellae', []],
    ['megellus', 'Lucius Postumius Megellus', 'm', 45, 7, 7, 4, 'Roma', [['postumia', 'Child']]],
    ['regulus', 'Marcus Atilius Regulus', 'm', 38, 5, 7, 2, 'Capua', [['atilia', 'Sibling']]],
    ['calvinus', 'Gnaeus Domitius Calvinus', 'm', 40, 3, 8, 3, 'Roma', [['domitia', 'Child']]],
    ['coruncanius', 'Tiberius Coruncanius', 'm', 33, 4, 11, 1, 'Praeneste', []],
    ['fabricius', 'Gaius Fabricius Luscinus', 'm', 30, 6, 8, 1, 'Roma', []],
    ['sophus', 'Publius Sempronius Sophus', 'm', 47, 5, 11, 2, 'Roma', [['sempronia', 'Child']]],
    ['bubulcus', 'Gaius Junius Bubulcus', 'm', 52, 6, 9, 3, 'Roma', [['junia', 'Child']]],
    ['ogulnius', 'Quintus Ogulnius Gallus', 'm', 34, 3, 9, 2, 'Roma', []],
    ['gurges', 'Quintus Fabius Gurges', 'm', 27, 3, 6, 3, 'Roma', [['rullianus', 'Parent'], ['fabia', 'Sibling']]],
    ['carvilius', 'Spurius Carvilius Maximus', 'm', 35, 6, 6, 2, 'Luceria', []],
    ['minucius', 'Tiberius Minucius Augurinus', 'm', 41, 5, 5, 2, 'Alba Fucens', []],
    ['flavius', 'Gnaeus Flavius', 'm', 43, 1, 8, 2, 'Roma', []],
    ['maximus', 'Marcus Valerius Maximus', 'm', 40, 5, 9, 3, 'Roma', [['corvus', 'Parent'], ['valeria', 'Sibling']]],
    ['verginia', 'Verginia', 'f', 38, 0, 12, 3, 'Roma', [['volumnius', 'Spouse']]],
    ['cornelia', 'Cornelia', 'f', 31, 0, 9, 3, 'Roma', [['barbatus', 'Spouse']]],
    ['papiria', 'Papiria', 'f', 29, 1, 8, 3, 'Roma', [['cursor', 'Sibling']]],
    ['claudia', 'Claudia', 'f', 14, 0, 6, 3, 'Roma', [['caecus', 'Parent']]],
    ['valeria', 'Valeria', 'f', 24, 0, 8, 3, 'Roma', [['corvus', 'Parent'], ['maximus', 'Sibling']]],
    ['fabia', 'Fabia', 'f', 21, 0, 7, 3, 'Roma', [['rullianus', 'Parent'], ['gurges', 'Sibling']]],
    ['decia', 'Decia', 'f', 19, 0, 5, 2, 'Roma', [['decius', 'Parent'], ['mus', 'Sibling']]],
    ['sempronia', 'Sempronia', 'f', 22, 0, 5, 2, 'Roma', [['sophus', 'Parent']]],
    ['junia', 'Junia', 'f', 26, 0, 4, 2, 'Roma', [['bubulcus', 'Parent']]],
    // Men of the Senate
    ['denter', 'Marcus Livius Denter', 'm', 47, 5, 8, 3, 'Roma', [['livia', 'Child']]],
    ['paullus', 'Marcus Aemilius Paullus', 'm', 44, 6, 9, 3, 'Roma', [['aemilia', 'Child']]],
    ['aventinensis', 'Lucius Genucius Aventinensis', 'm', 46, 4, 7, 2, 'Roma', [['clepsina', 'Child'], ['genucia', 'Child']]],
    ['lentulus', 'Servius Cornelius Lentulus', 'm', 45, 4, 9, 4, 'Roma', []],
    ['tremulus', 'Quintus Marcius Tremulus', 'm', 56, 6, 8, 3, 'Roma', []],
    ['arvina', 'Publius Cornelius Arvina', 'm', 57, 5, 8, 4, 'Roma', []],
    ['rutilus', 'Gaius Marcius Rutilus', 'm', 52, 5, 10, 3, 'Roma', [['marcia', 'Child']]],
    ['torquatus', 'Titus Manlius Torquatus', 'm', 41, 6, 7, 3, 'Roma', [['manlia', 'Child']]],
    ['paetinus', 'Marcus Fulvius Paetinus', 'm', 42, 6, 6, 2, 'Roma', [['fulvia', 'Child']]],
    ['longus', 'Gaius Sulpicius Longus', 'm', 68, 6, 9, 4, 'Roma', [['sulpicia', 'Child']]],
    // Young men, most of them consuls between 285 and 276 BC
    ['mus', 'Publius Decius Mus the Younger', 'm', 18, 4, 3, 1, 'Roma', [['decius', 'Parent'], ['decia', 'Sibling']]],
    ['papus', 'Quintus Aemilius Papus', 'm', 18, 4, 3, 2, 'Roma', []],
    ['dolabella', 'Publius Cornelius Dolabella', 'm', 23, 5, 4, 2, 'Roma', []],
    ['laevinus', 'Publius Valerius Laevinus', 'm', 22, 4, 4, 2, 'Roma', []],
    ['barbula', 'Lucius Aemilius Barbula', 'm', 23, 5, 4, 2, 'Roma', []],
    ['philippus', 'Quintus Marcius Philippus', 'm', 24, 4, 4, 2, 'Roma', []],
    ['canina', 'Gaius Claudius Canina', 'm', 25, 5, 3, 1, 'Capua', []],
    ['saverrio', 'Publius Sulpicius Saverrio', 'm', 16, 3, 2, 2, 'Roma', []],
    ['metellus', 'Lucius Caecilius Metellus Denter', 'm', 25, 5, 4, 2, 'Roma', []],
    ['clepsina', 'Gaius Genucius Clepsina', 'm', 17, 3, 2, 1, 'Roma', [['aventinensis', 'Parent'], ['genucia', 'Sibling']]],
    // Women
    ['aemilia', 'Aemilia', 'f', 20, 0, 6, 3, 'Roma', [['paullus', 'Parent']]],
    ['livia', 'Livia', 'f', 18, 0, 5, 2, 'Roma', [['denter', 'Parent']]],
    ['genucia', 'Genucia', 'f', 23, 0, 4, 2, 'Roma', [['aventinensis', 'Parent'], ['clepsina', 'Sibling']]],
    ['marcia', 'Marcia', 'f', 25, 0, 6, 2, 'Roma', [['rutilus', 'Parent']]],
    ['manlia', 'Manlia', 'f', 17, 0, 5, 3, 'Roma', [['torquatus', 'Parent']]],
    ['fulvia', 'Fulvia', 'f', 19, 0, 4, 2, 'Roma', [['paetinus', 'Parent']]],
    ['postumia', 'Postumia', 'f', 16, 0, 4, 3, 'Roma', [['megellus', 'Parent']]],
    ['atilia', 'Atilia', 'f', 30, 0, 5, 2, 'Capua', [['regulus', 'Sibling']]],
    ['domitia', 'Domitia', 'f', 16, 0, 4, 2, 'Roma', [['calvinus', 'Parent']]],
    ['sulpicia', 'Sulpicia', 'f', 34, 0, 7, 3, 'Roma', [['longus', 'Parent']]]
  ];
  const carthage = [
    ['hamilcar', 'Hamilcar', 'm', 45, 8, 12, 4, 'Carthago', [['gisgo', 'Child']]],
    ['himilco', 'Himilco', 'm', 41, 7, 9, 3, 'Panormus', [['himilce', 'Child']]],
    ['mago', 'Mago', 'm', 50, 7, 11, 4, 'Carthago', [['arishat', 'Spouse'], ['hasdrubal', 'Child']]],
    ['adherbal', 'Adherbal', 'm', 38, 7, 7, 2, 'Lilybaeum', [['shibbolet', 'Sibling']]],
    ['bostar', 'Bostar', 'm', 35, 6, 6, 2, 'Caralis', []],
    ['carthalo', 'Carthalo', 'm', 33, 6, 5, 2, 'Carthago', []],
    ['hasdrubal', 'Hasdrubal', 'm', 27, 6, 6, 3, 'Carthago', [['mago', 'Parent'], ['arishat', 'Parent']]],
    ['maharbal', 'Maharbal', 'm', 30, 7, 4, 1, 'Hadrumetum', []],
    ['hannibal', 'Hannibal', 'm', 36, 5, 6, 2, 'Lilybaeum', []],
    ['gisgo', 'Gisgo', 'm', 24, 4, 5, 3, 'Carthago', [['hamilcar', 'Parent']]],
    ['abdmelqart', 'Abdmelqart', 'm', 55, 2, 14, 4, 'Carthago', [['arishut', 'Child']]],
    ['bodmelqart', 'Bodmelqart', 'm', 48, 1, 12, 3, 'Gadir', []],
    ['baalhanno', 'Baalhanno', 'm', 44, 2, 11, 3, 'Utica', []],
    ['gersakkon', 'Gersakkon', 'm', 52, 2, 10, 3, 'Carthago', []],
    ['eshmunazar', 'Eshmunazar', 'm', 46, 3, 10, 3, 'Hadrumetum', []],
    ['azrubaal', 'Azrubaal', 'm', 39, 3, 9, 2, 'Lepcis', []],
    ['abdeshmun', 'Abdeshmun', 'm', 58, 1, 10, 4, 'Carthago', []],
    ['milkyaton', 'Milkyaton', 'm', 42, 2, 9, 2, 'Panormus', []],
    ['shafat', 'Shafat', 'm', 37, 3, 8, 2, 'Caralis', []],
    ['zaracas', 'Zaracas', 'm', 31, 4, 6, 1, 'Malaka', []],
    ['hiram', 'Hiram', 'm', 61, 1, 9, 4, 'Utica', []],
    ['arishat', 'Arishat', 'f', 44, 0, 12, 4, 'Carthago', [['mago', 'Spouse'], ['hasdrubal', 'Child']]],
    ['elissa', 'Elissa', 'f', 33, 1, 10, 4, 'Carthago', [['hanno', 'Spouse'], ['sophonisba', 'Child']]],
    ['batbaal', 'Batbaal', 'f', 28, 0, 9, 3, 'Carthago', []],
    ['muttunbaal', 'Muttunbaal', 'f', 51, 0, 8, 3, 'Utica', []],
    ['sophonisba', 'Sophonisba', 'f', 15, 0, 6, 3, 'Carthago', [['hanno', 'Parent'], ['elissa', 'Parent']]],
    ['himilce', 'Himilce', 'f', 20, 0, 5, 2, 'Panormus', [['himilco', 'Parent']]],
    ['arishut', 'Arishut', 'f', 23, 0, 6, 3, 'Carthago', [['abdmelqart', 'Parent']]],
    ['shibbolet', 'Shibbolet', 'f', 27, 0, 4, 2, 'Lilybaeum', [['adherbal', 'Sibling']]]
  ];

  // By family. Every other Roman is a Plebeian.
  const PATRICIANS = ['rullianus', 'gurges', 'fabia', 'caecus', 'claudia', 'cursor', 'papiria', 'barbatus', 'cornelia',
    'megellus', 'maximus', 'valeria', 'verginia', 'paullus', 'aemilia', 'papus', 'barbula', 'lentulus', 'arvina', 'dolabella',
    'torquatus', 'manlia', 'longus', 'sulpicia', 'saverrio', 'laevinus', 'postumia'];

  // The second head of each state. The first are below.
  const COLLEAGUES = ['pansa', 'abdmelqart'];
  // Those who had been consul, or suffete, before 300 BC, and so may become Censor
  const CONSULARS = ['rullianus', 'decius', 'caecus', 'volumnius', 'sophus', 'bubulcus', 'megellus', 'minucius',
    'denter', 'paullus', 'aventinensis', 'lentulus', 'tremulus', 'arvina', 'rutilus', 'longus',
    'hiram', 'abdeshmun', 'gersakkon', 'mago'];

  const heads = [
    {
      id: 'corvus', name: 'Marcus Valerius Corvus', sex: 'm', lineage: 'Patrician', office: 'emperor', power: 'rome',
      home: 'Roma', personality: 'Generous',
      years: 70, wealth: 4, command: 8, influence: 17, relationships: [['maximus', 'Child'], ['valeria', 'Child']]
    },
    {
      id: 'hanno', name: 'Hanno', sex: 'm', lineage: 'Punic', office: 'emperor', power: 'carthage',
      home: 'Carthago', personality: 'Cautious',
      years: 49, wealth: 4, command: 5, influence: 15, relationships: [['elissa', 'Spouse'], ['sophonisba', 'Child']]
    }
  ];

  const from = (power, lineage, list) => list.map(
    ([id, name, sex, years, command, influence, wealth, home, relationships]) => (
      { id, name, sex, lineage: lineage(id), office: COLLEAGUES.includes(id) ? 'emperor' : null, consular: CONSULARS.includes(id), power, home, years, wealth, command, influence, relationships }
    )
  );

  window.EMPIRE_CONTENT['rise-of-the-republic'].people = [
    ...heads, ...from('rome', (id) => (PATRICIANS.includes(id) ? 'Patrician' : 'Plebeian'), rome), ...from('carthage', () => 'Punic', carthage)
  ];
})();

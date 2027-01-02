/*
 * Who leads the armies of a nation, by the name of the army. Their favour and command are drawn
 * anew for each campaign. The armies are made for the game, so these are people of the time who held a
 * command there or nearby around 1900, written from memory. Those marked `made up` are invented.
 */
(() => {
  const led = (rank, name) => ({ rank, name });

  window.CONTENT.commanders = {
    austria: {
      'Army of Vienna': led('General of the Cavalry', 'Alexander von Uexküll-Gyllenband'),
      'Army of Galicia': led('Feldzeugmeister', 'Eugen von Albori'),
      'Royal Hungarian Honvéd': led('General of the Cavalry', 'Archduke Joseph Karl')
    },
    ottoman: {
      'First Army': led('Marshal', 'Mehmed Rauf Pasha'),
      'Fifth Army': led('Marshal', 'Selim Cevdet Pasha') // made up
    },
    germany: {
      'Army of Berlin': led('General of the Infantry', 'Max von Bock und Polach'),
      'Army of East Prussia': led('General of the Infantry', 'Karl Finck von Finckenstein'),
      'Army of the Rhine': led('Colonel General', 'Grand Duke Frederick of Baden'),
      'Royal Bavarian Army': led('General of the Infantry', 'Prince Arnulf of Bavaria')
    },
    france: {
      'Army of Paris': led('General', 'Henri Brugère'),
      'Army of the East': led('General', 'Jacques Duchesne'),
      'Army of the Alps': led('General', 'Charles Zédé')
    },
    britain: {
      'Home Army': led('Lieutenant General', 'Sir William Butler'),
      'Army in Ireland': led('General', 'the Duke of Connaught')
    },
    russia: {
      'Army of Warsaw': led('General', 'Prince Alexander Imeretinsky'),
      'Army of Vilna': led('General', 'Vitaly Trotsky'),
      'Army of Kiev': led('General', 'Mikhail Dragomirov'),
      'Army of Saint Petersburg': led('General', 'Grand Duke Vladimir'),
      'Army of the Caucasus': led('General', 'Prince Grigory Golitsyn')
    },
    italy: {
      'Army of the North': led('Lieutenant General', 'Fiorenzo Bava Beccaris'),
      'Army of Rome': led('Lieutenant General', 'Baldassarre Orero')
    },
    spain: {
      'Army of Castile': led('Lieutenant General', 'Camilo García de Polavieja'),
      'Army of Catalonia': led('Lieutenant General', 'Manuel Delgado Zulueta')
    },
    portugal: { 'Portuguese Army': led('General', 'Duarte de Almeida Vasques') }, // made up
    belgium: { 'Belgian Army': led('Lieutenant General', 'Prince Philippe, Count of Flanders') },
    netherlands: { 'Dutch Army': led('Lieutenant General', 'Willem van Rosmalen') }, // made up
    luxembourg: { 'Volunteer Company': led('Major', 'Mathias Kieffer') }, // made up
    switzerland: { 'Swiss Army': led('Corps Commander', 'Hermann Bleuler') },
    denmark: { 'Danish Army': led('General', 'Crown Prince Frederick') },
    sweden: { 'Swedish Army': led('General', 'Crown Prince Gustaf') },
    romania: { 'Romanian Army': led('General', 'Crown Prince Ferdinand') },
    serbia: { 'Serbian Army': led('General', 'Milan Obrenović, the former King') },
    montenegro: { 'Montenegrin Army': led('Voivode', 'Ilija Plamenac') },
    bulgaria: { 'Bulgarian Army': led('General', 'Nikola Ivanov') },
    greece: { 'Hellenic Army': led('General', 'Crown Prince Constantine') },
    crete: { 'Cretan Gendarmerie': led('Captain', 'Federico Craveri') },
    algeria: { 'XIX Army Corps': led('General', 'Paul Grisot') },
    tunisia: { 'Occupation Division': led('General', 'Étienne Lacaze-Morel') }, // made up
    egypt: { 'Egyptian Army': led('Sirdar', 'Sir Reginald Wingate') },
    morocco: { 'Army of the Sultan': led('Kaid', 'Mehdi el-Menebhi') },
    persia: { 'Cossack Brigade': led('Colonel', 'Vladimir Kosogovsky') },
    kuwait: { 'Guard of the Sheikh': led('Sheikh', 'Jaber bin Mubarak') }
  };

  /* Who leads the fleets, by the name of the fleet. As with the armies. Those of the Ottoman Empire are made up. */
  window.CONTENT.admirals = {
    austria: {
      'Battle Fleet': 'Rear Admiral Rudolf Montecuccoli',
      'Cruiser Squadron': 'Rear Admiral Julius von Ripper',
      'Destroyer Squadron': 'Rear Admiral Constantin von Pott'
    },
    ottoman: {
      'Fleet of the Golden Horn': 'Vice Admiral Halil Nuri Pasha',
      'Aegean Squadron': 'Rear Admiral Hakkı Sabri Pasha'
    },
    germany: {
      'Home Fleet': 'Vice Admiral Paul Hoffmann',
      'Baltic Squadron': 'Admiral Hans von Koester'
    },
    britain: {
      'Channel Fleet': 'Vice Admiral Sir Harry Rawson',
      'Mediterranean Fleet': 'Admiral Sir John Fisher',
      'Atlantic Squadron': 'Rear Admiral Sir Gerard Noel'
    },
    france: {
      'Mediterranean Squadron': 'Vice Admiral Ernest Fournier',
      'Northern Squadron': 'Vice Admiral Louis Ménard'
    },
    italy: {
      'Adriatic Squadron': 'Vice Admiral Costantino Morin',
      'Tyrrhenian Squadron': 'Vice Admiral Felice Napoleone Canevaro'
    },
    russia: {
      'Baltic Fleet': 'Vice Admiral Stepan Makarov',
      'Black Sea Fleet': 'Vice Admiral Sergei Tyrtov'
    },
    spain: { 'Squadron of Ferrol': 'Rear Admiral Pascual Cervera' }
  };
})();

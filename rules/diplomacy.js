/*
 * Relations between the peoples beyond the frontiers and each Roman empire: what
 * the seven levels mean, and what comes of a people settling inside an empire.
 * Where each people starts is in data/empire-tribes.js.
 */
(() => {
  // Worst to best. Their place in this list is the number the game keeps.
  const LEVELS = [
    { name: 'War', colour: '#8b2424', effect: 'Their host marches into Roman lands to destroy Roman armies.' },
    { name: 'Open Raids', colour: '#b44a2d', effect: 'Each turn they roll 1D6 against one Roman province: a 5 or 6 adds 1 Unrest, or 2 in Britanniae.' },
    { name: 'Aggressive', colour: '#b87333', effect: 'They attack Roman armies that enter their land.' },
    { name: 'Neutral', colour: '#7a7368', effect: 'They leave Roman armies alone, even in their land.' },
    { name: 'Warm', colour: '#7b8e42', effect: 'As Neutral, but well disposed.' },
    { name: 'Conciliatory', colour: '#3d7a52', effect: 'Every 1D20 turns they ask to settle in a Roman province.' },
    { name: 'Allied', colour: '#2f5d73', effect: 'Settled in a Roman province and paid each year. Their host is yours to command.' }
  ];
  const [WAR, RAIDS, AGGRESSIVE, NEUTRAL, WARM, CONCILIATORY, ALLIED] = LEVELS.keys();

  const RULES = {
    raidDice: 6,
    raidOn: 5,       // this or higher adds Unrest
    raidUnrest: 1,
    raidUnrestIn: { Britanniae: 2 }, // provinces that feel it more
    askDice: 20,     // turns before a conciliatory people asks to settle
    settlers: 6,     // 1D6 notable children of both peoples appear
    settlerAge: 20,
    cards: [5, 5, 5, 5, 5, 6, 6, 6, 7, 7], // added to that empire's battle cards
    bribeDice: 20,   // Wealth they ask for to be bribed
    bribeLasts: 30,  // and 1D30 turns before relations fall back
    legionsPerPay: 1, // allies cost 1 Wealth a year for each legion in their host
    payEvery: 4,     // turns
    gift: 15,        // Wealth, to improve relations by 1
    truce: 25,       // Wealth, to end War or Open Raids
    foederatiMorale: 1, // Morale lost by inviting a people to settle
    warMorale: 1,    // and by declaring war
    ambushMorale: 5, // or by attacking anyone but rebels without declaring it
    logged: 60,      // entries kept in the diplomatic log
    welcome: 0.75    // how often the computer's governors agree
  };

  const roll = (sides) => 1 + Math.floor(Math.random() * sides);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  const raidSucceeds = () => roll(RULES.raidDice) >= RULES.raidOn;
  const raidUnrest = (province) => RULES.raidUnrestIn[province.name] ?? RULES.raidUnrest;
  const turnsToAsk = () => roll(RULES.askDice);

  const bribeAsked = () => roll(RULES.bribeDice);
  const bribeTurns = () => roll(RULES.bribeLasts);
  const pay = (host) => Math.ceil(host.legions / RULES.legionsPerPay);

  const FAMILIES = [['Flavius', 'Flavia'], ['Aurelius', 'Aurelia'], ['Julius', 'Julia'],
    ['Valerius', 'Valeria'], ['Claudius', 'Claudia'], ['Aelius', 'Aelia']];
  // Men's names, then women's
  const NAMES = {
    germanic: [['Ricimer', 'Arbogast', 'Fravitta', 'Hariulf', 'Sigeric', 'Theudebald', 'Gundobad', 'Merobaudes'],
      ['Amalasuntha', 'Fritigil', 'Bissula', 'Theudelinda', 'Radegund', 'Galswintha', 'Ermengard', 'Hildico']],
    celtic: [['Drustan', 'Talorc', 'Conall', 'Fergus', 'Brude', 'Lugaid'], ['Eithne', 'Derile', 'Mugain', 'Ness', 'Brigid', 'Tuathflaith']],
    steppe: [['Goar', 'Sangiban', 'Mundzuk', 'Ardabur', 'Aspar', 'Saphrax'], ['Kreka', 'Erekan', 'Sati', 'Zarina', 'Satenik', 'Irbis']],
    eastern: [['Mirian', 'Bacur', 'Aspebetus', 'Amorkesos', 'Harith', 'Zenobius'], ['Salome', 'Nana', 'Zaynab', 'Mawiyya', 'Hind', 'Salma']],
    african: [['Masuna', 'Firmus', 'Mascezel', 'Igmazen', 'Iaudas', 'Kharamadoye'], ['Dihya', 'Lilla', 'Tin Hinan', 'Monnica', 'Amessan', 'Tanit']]
  };

  /** 1D6 young people, half of them women, or as near as the number allows. */
  function settlers({ people, taken }) {
    const first = roll(2);
    return Array.from({ length: roll(RULES.settlers) }, (_, i) => {
      const woman = (first + i) % 2;
      let name;
      for (let tries = 0; tries < 60 && (!name || taken.includes(name)); tries++) {
        name = pick(FAMILIES)[woman] + ' ' + pick(NAMES[people][woman]);
      }
      taken.push(name);
      return {
        name,
        sex: woman ? 'f' : 'm',
        command: woman ? roll(3) - 1 : roll(6) + 1,
        influence: roll(4) + 1,
        wealth: roll(2)
      };
    });
  }

  window.EMPIRE_DIPLOMACY = {
    LEVELS, RULES, WAR, RAIDS, AGGRESSIVE, NEUTRAL, WARM, CONCILIATORY, ALLIED, raidSucceeds, raidUnrest, turnsToAsk, bribeAsked, bribeTurns, pay, settlers, pick
  };
})();

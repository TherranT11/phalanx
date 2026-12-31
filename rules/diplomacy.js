/*
 * Relations between the peoples beyond the frontiers and each of the great powers: what
 * the seven levels mean, and what comes of a people settling inside an empire.
 * Where each people starts is in each era's folder in data/, as peoples.js.
 */
(() => {
  const FEEL_RAIDS_MORE = { Britanniae: 2 }; // Unrest from each raid there
  const harder = Object.keys(FEEL_RAIDS_MORE).filter((name) => name in window.EMPIRE_DATA.campaign.provincialCapitals);

  // Worst to best. Their place in this list is the number the game keeps.
  const LEVELS = [
    { name: 'War', mapColour: '#c21f1f', colour: '#8b2424', effect: 'Their host marches into your lands to destroy your armies' + (window.EMPIRE_DATA.campaign.warsToTheEnd ? ', and on your capital if you leave it open. It ends only when one side is beaten.' : '.') },
    { name: 'Open Raids', mapColour: '#e0632b', colour: '#b44a2d', effect: 'Each turn they roll 1D6 against one of your provinces: a 5 or 6 adds 1 Unrest' + (harder.length ? ', or 2 in ' + harder.join(' and ') : '') + '.' },
    { name: 'Aggressive', mapColour: '#e3a02f', colour: '#b87333', effect: 'They attack your armies that enter their land.' },
    { name: 'Neutral', mapColour: '#8b8577', colour: '#7a7368', effect: 'They leave your armies alone, even in their land.' },
    { name: 'Warm', mapColour: '#9cb34a', colour: '#7b8e42', effect: 'As Neutral, but well disposed.' },
    { name: 'Conciliatory', mapColour: '#3f9a5c', colour: '#3d7a52', effect: window.EMPIRE_DATA.campaign.settling ? 'Every 1D20 turns they ask to settle in one of your provinces.' : 'Firm friends, who will not trouble you.' },
    { name: 'Allied', mapColour: '#2f7fb0', colour: '#2f5d73', effect: 'Settled in one of your provinces and paid each year. Their host is yours to command.' }
  ];
  const [WAR, RAIDS, AGGRESSIVE, NEUTRAL, WARM, CONCILIATORY, ALLIED] = LEVELS.keys();

  const RULES = {
    raidDice: 6,
    raidOn: 5,       // this or higher adds Unrest
    raidUnrest: 1,
    raidUnrestIn: FEEL_RAIDS_MORE,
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
    holdsOut: 2,     // turns a capital can be in enemy hands before all is lost, where wars go to the end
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
    ['Valerius', 'Valeria'], ['Claudius', 'Claudia'], ['Aelius', 'Aelia']]; // unless the power has its own
  // Men's names, then women's
  const NAMES = {
    germanic: [['Ricimer', 'Arbogast', 'Fravitta', 'Hariulf', 'Sigeric', 'Theudebald', 'Gundobad', 'Merobaudes'],
      ['Amalasuntha', 'Fritigil', 'Bissula', 'Theudelinda', 'Radegund', 'Galswintha', 'Ermengard', 'Hildico']],
    italic: [['Gellius', 'Statius', 'Papius', 'Minatus', 'Herennius', 'Ovius', 'Trebius', 'Pacius'],
      ['Statia', 'Papia', 'Herennia', 'Vibia', 'Pacia', 'Ovia', 'Trebia', 'Minatia']],
    etruscan: [['Arnth', 'Larth', 'Vel', 'Aule', 'Sethre', 'Tite', 'Marce'], ['Ramtha', 'Thana', 'Larthia', 'Velia', 'Tanaquil', 'Hasti']],
    gallic: [['Brennos', 'Ambigatos', 'Viridomaros', 'Britomaris', 'Aneroestes', 'Concolitanos', 'Boduognatos'],
      ['Onomaris', 'Chiomara', 'Camma', 'Litugena', 'Banona', 'Belisama']],
    greek: [['Kleon', 'Philon', 'Archias', 'Lykon', 'Timoleon', 'Nikias', 'Hieron'], ['Lanassa', 'Philista', 'Melissa', 'Theoxene', 'Kallisto', 'Xenia']],
    iberian: [['Indibil', 'Orisson', 'Istolat', 'Edeco', 'Culchas', 'Alucio'], ['Himilce', 'Aunia', 'Sicaea', 'Nabia', 'Tautinda', 'Arbiscar']],
    celtic: [['Drustan', 'Talorc', 'Conall', 'Fergus', 'Brude', 'Lugaid'], ['Eithne', 'Derile', 'Mugain', 'Ness', 'Brigid', 'Tuathflaith']],
    steppe: [['Goar', 'Sangiban', 'Mundzuk', 'Ardabur', 'Aspar', 'Saphrax'], ['Kreka', 'Erekan', 'Sati', 'Zarina', 'Satenik', 'Irbis']],
    eastern: [['Mirian', 'Bacur', 'Aspebetus', 'Amorkesos', 'Harith', 'Zenobius'], ['Salome', 'Nana', 'Zaynab', 'Mawiyya', 'Hind', 'Salma']],
    african: [['Masuna', 'Firmus', 'Mascezel', 'Igmazen', 'Iaudas', 'Kharamadoye'], ['Dihya', 'Lilla', 'Tin Hinan', 'Monnica', 'Amessan', 'Tanit']]
  };

  /** 1D6 young people, half of them women, or as near as the number allows. */
  function settlers({ people, taken, families = FAMILIES }) {
    const first = roll(2);
    return Array.from({ length: roll(RULES.settlers) }, (_, i) => {
      const woman = (first + i) % 2;
      let name;
      for (let tries = 0; tries < 60 && (!name || taken.includes(name)); tries++) {
        name = pick(families)[woman] + ' ' + pick(NAMES[people][woman]);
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

  /** A name for whoever next rules a people, that nobody has. */
  function rulerName({ people, sex, taken }) {
    const names = NAMES[people][sex === 'f' ? 1 : 0];
    return pick(names.filter((n) => !taken.includes(n))) || pick(names);
  }

  window.EMPIRE_DIPLOMACY = {
    rulerName, LEVELS, RULES, WAR, RAIDS, AGGRESSIVE, NEUTRAL, WARM, CONCILIATORY, ALLIED, raidSucceeds, raidUnrest, turnsToAsk, bribeAsked, bribeTurns, pay, settlers, pick
  };
})();

/*
 * What the Head of State can do: decrees for prestige, other people for each office, and the matters
 * that land on their desk.
 *
 * ministers   by office: the loyalty (1 to 6) of who holds it in 1900, and who else there is. `yearly` is
 *             what having them brings each spring, written like the effects in data/parliament.js
 * words       what the desk, the tour and the decrees are called there
 * matters     one each season. `from` and `until` are years, `once` is for what happens in its year only.
 *             Besides what bills can do, a choice can change prestige, moods, loyalty (by office), the
 *             favor of some general, and count as a state `visit` to a nation
 *             `constitution` is for after the Ottoman one is restored. `revolutionFrom` is how far that revolution
 *             must have come, and `reform` restores the constitution
 */
window.CONTENT.crown = {
  prestige: { start: 5, most: 10, yearly: 1, ambition: 1, ignored: 1 }, // `ignored`: lost if a matter is left on the desk
  council: { morale: 1, seasons: 4 },
  tour: { cost: 2, effects: { morale: 1, stability: 1 } },
  replace: { cost: 2 },
  visit: { cost: 1 },
  honors: { cost: 1, favor: 2 },
  repeat: 10, // seasons before a matter can come back

  nations: {
    austria: {
      words: { desk: 'On the Emperor’s Desk', decrees: 'Imperial Decrees', tour: 'Imperial Tour', travel: 'Travel the Empire, and be seen.', go: 'Set Out' },
      ministers: {
        'Head of Government': {
          loyalty: 4,
          others: [
            { id: 'wbeck', name: 'Max Wladimir von Beck', title: 'Minister-President of Austria', born: 1854, about: 'A patient jurist, whom every party will talk to.', loyalty: 4, yearly: { stability: 1, military: -1 } },
            { id: 'sturgkh', name: 'Karl von Stürgkh', title: 'Minister-President of Austria', born: 1859, about: 'He would rather rule without Parliament.', loyalty: 6, yearly: { military: 2, morale: -1 } }
          ]
        },
        'Foreign Minister': {
          loyalty: 5,
          others: [
            { id: 'aehrenthal', name: 'Alois Lexa von Aehrenthal', title: 'Imperial and Royal Foreign Minister', born: 1854, about: 'Bold, and sure that Austria must act.', loyalty: 3, yearly: { political: 3, stability: -1 } },
            { id: 'berchtold', name: 'Leopold Berchtold', title: 'Imperial and Royal Foreign Minister', born: 1863, about: 'Charming and very rich, and slow to decide.', loyalty: 5, yearly: { morale: 1, political: -1 } }
          ]
        },
        'Head of the Army': {
          loyalty: 4,
          others: [
            { id: 'pitreich', name: 'Heinrich von Pitreich', title: 'Imperial and Royal Minister of War', born: 1841, about: 'A careful reformer.', loyalty: 4, yearly: { manpower: 1, military: -1 } },
            { id: 'auffenberg', name: 'Moritz von Auffenberg', title: 'Imperial and Royal Minister of War', born: 1852, about: 'He gets his guns, and asks Parliament later.', loyalty: 3, yearly: { units: ['Standard', 2], stability: -1 } }
          ]
        },
        'Chief of Staff of the Army': {
          loyalty: 6,
          others: [
            { id: 'conrad', name: 'Franz Conrad von Hötzendorf', title: 'Chief of the General Staff', born: 1852, about: 'A restless planner, who would rather strike first.', loyalty: 2, yearly: { military: 3, stability: -1 } },
            { id: 'potiorek', name: 'Oskar Potiorek', title: 'Chief of the General Staff', born: 1853, about: 'Proud, strict, and well liked at court.', loyalty: 5, yearly: { units: ['Conscript', 3], morale: -1 } }
          ]
        },
        'Armaments Minister': {
          loyalty: 3,
          others: [
            { id: 'skoda', name: 'Karl von Škoda', title: 'Director of the Škoda Works', born: 1878, about: 'Young, and heir to the works of Pilsen.', loyalty: 3, yearly: { heavy: 3, morale: -1 } },
            { id: 'salvator', name: 'Archduke Leopold Salvator', title: 'Inspector General of the Artillery', born: 1863, about: 'A cousin of the Emperor, who loves machines.', loyalty: 6, yearly: { morale: 1, heavy: -2 } }
          ]
        }
      },

      matters: [
        { id: 'words', name: 'Budapest demands Hungarian as its army’s language', choices: [['Refuse', { stability: -1 }], ['Allow it', { morale: -1, moods: { hungarians: 1 } }]] },
        { id: 'heir', name: 'Franz Ferdinand, your heir, wants a say in the army', until: 1913, choices: [['Agree', { military: 2, prestige: -1 }], ['Refuse', { prestige: 1, morale: -1 }]] },
        { id: 'strikes', name: 'The workers of Vienna are on strike', choices: [['Send troops', { stability: 1, morale: -2 }], ['Meet their demands', { morale: 1, heavy: -1 }]] },
        { id: 'tsar', name: 'The Tsar proposes a meeting', choices: [['Accept', { visit: 'russia' }], ['Decline', { prestige: 1 }]] },
        { id: 'hunt', name: 'The Kaiser invites you to a hunt', choices: [['Accept', { visit: 'germany' }], ['Decline', { prestige: 1 }]] },
        { id: 'gambling', name: 'A general is caught gambling', choices: [['Pardon him', { favor: 2, prestige: -1 }], ['Disgrace him', { favor: -2, prestige: 1 }]] },
        { id: 'flood', name: 'Floods have ruined Galicia', choices: [['Send aid', { moods: { poles: 1 }, resources: -1 }], ['Leave it to the governor', { moods: { poles: -1 }, heavy: 1 }]] },
        { id: 'paper', name: 'A newspaper mocks the court', choices: [['Ban it', { stability: 1, morale: -1 }], ['Let it print', { morale: 1, prestige: -1 }]] },
        { id: 'prague', name: 'Prague opens a great exhibition', choices: [['Attend', { moods: { czechs: 1, germans: -1 } }], ['Stay in Vienna', { moods: { germans: 1, czechs: -1 } }]] },
        { id: 'agram', name: 'Students riot in Agram against Hungarian rule', choices: [['Pardon them', { moods: { southSlavs: 1, hungarians: -1 } }], ['Punish them', { moods: { hungarians: 1, southSlavs: -1 } }]] },
        { id: 'backing', name: 'The Minister-President asks for your public support', choices: [['Give it', { loyalty: { 'Head of Government': 1 }, prestige: -1 }], ['Stay above it', { loyalty: { 'Head of Government': -1 }, prestige: 1 }]] },
        { id: 'manoeuvres', name: 'The General Staff wants great manoeuvres', choices: [['Hold them', { military: 2, resources: -1 }], ['Cancel them', { morale: 1, loyalty: { 'Chief of Staff of the Army': -1 } }]] },
        { id: 'guns', name: 'Škoda offers a new gun', choices: [['Order it', { heavy: 3, morale: -1 }], ['Decline', { morale: 1, loyalty: { 'Armaments Minister': -1 } }]] },
        { id: 'harvest', name: 'The harvest has failed', choices: [['Open the granaries', { morale: 1, resources: -1 }], ['Let prices rise', { morale: -1, heavy: 2 }]] },
        { id: 'belgrade', name: 'The King of Serbia has been murdered by his officers', from: 1903, until: 1903, once: true, event: 'mayCoup', choices: [['Recognize the new king', { moods: { southSlavs: 1 }, prestige: -1 }], ['Condemn it', { moods: { southSlavs: -1 }, prestige: 1 }]] },
        { id: 'coalition', name: 'Your opponents have won the election in Hungary', from: 1905, until: 1905, once: true, choices: [['Let them govern', { moods: { hungarians: 2 }, prestige: -2 }], ['Close their parliament', { moods: { hungarians: -1 }, prestige: 1 }]] },
        { id: 'jubilee', name: 'You have reigned for sixty years', from: 1908, until: 1908, once: true, choices: [['A grand parade', { morale: 2, resources: -1 }], ['A quiet Mass', { prestige: 2 }]] },
        { id: 'sarajevo', name: 'Sarajevo hopes for a visit from you', from: 1910, until: 1910, once: true, choices: [['Go', { moods: { southSlavs: 1 }, prestige: -1 }], ['Stay at home', { prestige: 1 }]] },
        { id: 'balkans', name: 'War in the Balkans, at our very border', from: 1912, until: 1912, once: true, choices: [['Call up reserves', { military: 3, morale: -1 }], ['Stay calm', { morale: 1, prestige: -1 }]] },
        { id: 'redl', name: 'Colonel Redl of the General Staff was a Russian spy', from: 1913, until: 1913, once: true, choices: [['Hush it up', { stability: -1, prestige: 1 }], ['Tell the truth', { stability: 1, prestige: -2 }]] },
        { id: 'murder', name: 'Franz Ferdinand has been shot in Sarajevo', from: 1914, until: 1914, once: true, choices: [['Demand satisfaction', { morale: 2, stability: -1 }], ['Mourn in silence', { stability: 1, morale: -1 }]] }
      ]
    },

    ottoman: {
      words: { desk: 'On the Sultan’s Desk', decrees: 'Decrees of the Sultan', tour: 'The Friday Procession', travel: 'Ride to the mosque, where all can see their Caliph.', go: 'Ride Out' },
      ministers: {
        'Head of Government': {
          loyalty: 5,
          others: [
            { id: 'said', name: 'Mehmed Said Pasha', title: 'Grand Vizier', born: 1838, about: 'Small, sharp, and back in office again and again.', loyalty: 3, yearly: { gold: 2, stability: -1 } },
            { id: 'ferid', name: 'Mehmed Ferid Pasha', title: 'Grand Vizier', born: 1851, about: 'An Albanian from Vlorë, and a patient administrator.', loyalty: 5, yearly: { moods: { albanians: 1 }, gold: -1 } },
            { id: 'kamil', name: 'Kâmil Pasha', title: 'Grand Vizier', born: 1833, about: 'The friend of the British, born in Cyprus.', loyalty: 2, yearly: { stability: 1, prestige: -1 } }
          ]
        },
        'Foreign Minister': {
          loyalty: 5,
          others: [
            { id: 'rifat', name: 'Mehmed Rifat Pasha', title: 'Minister of Foreign Affairs', born: 1862, about: 'An ambassador who knows London well.', loyalty: 4, yearly: { political: 2, morale: -1 } },
            { id: 'noradunkyan', name: 'Gabriel Noradunkyan', title: 'Minister of Foreign Affairs', born: 1852, about: 'An Armenian jurist, who knows every treaty by heart.', loyalty: 3, yearly: { moods: { armenians: 1 }, political: -1 } }
          ]
        },
        'Head of the Army': {
          loyalty: 6,
          others: [
            { id: 'nazim', name: 'Nâzım Pasha', title: 'Minister of War', born: 1848, about: 'Trained in France, and sure of himself.', loyalty: 2, yearly: { military: 2, stability: -1 } },
            { id: 'sevket', name: 'Mahmud Şevket Pasha', title: 'Minister of War', born: 1856, about: 'An expert on rifles, whom the young officers follow.', loyalty: 1, yearly: { units: ['Standard', 2], prestige: -1 } }
          ]
        },
        'Chief of Staff of the Army': {
          loyalty: 4,
          others: [
            { id: 'izzet', name: 'Ahmed İzzet Pasha', title: 'Chief of the General Staff', born: 1864, about: 'A pupil of the Germans, calm and careful.', loyalty: 4, yearly: { military: 2, gold: -1 } },
            { id: 'goltz', name: 'Colmar von der Goltz', title: 'Chief of the General Staff', born: 1843, about: 'The Prussian who taught a generation of Ottoman officers.', loyalty: 3, yearly: { units: ['Veteran', 1], gold: -2 } }
          ]
        },
        'Armaments Minister': {
          loyalty: 6,
          others: [
            { id: 'muhtar', name: 'Mahmud Muhtar Pasha', title: 'Marshal of the Imperial Arsenal', born: 1867, about: 'Young, and trained in the Prussian Guard.', loyalty: 3, yearly: { heavy: 3, gold: -1 } },
            { id: 'salih', name: 'Salih Hulusi Pasha', title: 'Marshal of the Imperial Arsenal', born: 1864, about: 'A quiet engineer, who wastes nothing.', loyalty: 5, yearly: { gold: 1, heavy: -2 } }
          ]
        }
      },

      matters: [
        { id: 'spies', name: 'A spy reports that the cadets are reading Namık Kemal', choices: [['Exile them', { stability: 1, moods: { turks: -1 }, revolution: -1 }], ['Let them read', { moods: { turks: 1 }, prestige: -1, revolution: 1 }]] },
        { id: 'creditors', name: 'The Public Debt Administration asks for the salt tax', choices: [['Give it', { debt: -1, morale: -1 }], ['Refuse', { prestige: 1, debt: 1 }]] },
        { id: 'pilgrims', name: 'The pilgrims to Mecca have been robbed', choices: [['Send an escort', { moods: { arabs: 1 }, gold: -1 }], ['Blame the Sharif', { moods: { arabs: -1 }, prestige: 1 }]] },
        { id: 'ambassador', name: 'The British ambassador lectures you on reform', choices: [['Listen politely', { visit: 'britain', prestige: -1 }], ['Keep the ambassador waiting', { prestige: 1, morale: 1, stability: -1 }]] },
        { id: 'kaiser', name: 'The Kaiser sends a gift, and a list of contracts', choices: [['Sign them', { visit: 'germany', gold: -1 }], ['Send a carpet back', { prestige: 1 }]] },
        { id: 'paris', name: 'Exiles in Paris print a newspaper against you', choices: [['Buy the editor', { gold: -1, stability: 1, revolution: -1 }], ['Ignore it', { moods: { turks: 1 }, prestige: -1, revolution: 1 }]] },
        { id: 'zeytun', name: 'Armenian villages ask for protection', choices: [['Send honest governors', { moods: { armenians: 1 }, gold: -1 }], ['File the petition', { moods: { armenians: -1 }, prestige: 1 }]] },
        { id: 'clans', name: 'A blood feud divides the Albanian mountains', choices: [['Send a judge', { moods: { albanians: 1 }, gold: -1 }], ['Arm one side', { moods: { albanians: -1 }, units: ['Conscript', 2] }]] },
        { id: 'bands', name: 'Armed bands cross from Bulgaria into Macedonia', choices: [['Hunt them', { military: 2, moods: { macedonians: -1 } }], ['Offer a pardon', { moods: { macedonians: 1 }, morale: -1 }]] },
        { id: 'pay', name: 'The garrison has not been paid since winter', choices: [['Pay it', { gold: -2, morale: 2, revolution: -1 }], ['Promise to', { morale: -1, revolution: 1 }]] },
        { id: 'carpentry', name: 'You would rather be in your carpentry workshop', choices: [['Take the day', { prestige: -1, morale: 1 }], ['Work through the night', { political: 1, prestige: 1, morale: -1 }]] },
        { id: 'fire', name: 'A fire has burned through a quarter of the capital', choices: [['Rebuild it', { gold: -2, moods: { turks: 1 }, prestige: 1 }], ['Leave it to charity', { moods: { turks: -1 } }]] },
        { id: 'oil', name: 'Foreigners ask about the oil of Mosul', choices: [['Sell a concession', { gold: 3, prestige: -1 }], ['Claim it for the crown', { resources: 1, gold: -1 }]] },
        { id: 'marshal', name: 'A marshal is accused of plotting', choices: [['Trust him', { favor: 2, prestige: -1 }], ['Have him watched', { favor: -2, prestige: 1 }]] },
        { id: 'silver', name: 'You have ruled for twenty-five years', from: 1901, until: 1901, once: true, choices: [['Clock towers in every town', { prestige: 2, gold: -2 }], ['Fountains for the poor', { morale: 2, gold: -1 }]] },
        { id: 'ilinden', name: 'Macedonia has risen on St Elijah’s Day', from: 1903, until: 1903, once: true, choices: [['Crush the rising', { stability: 1, moods: { macedonians: -2 } }], ['Accept reforms', { moods: { macedonians: 1 }, prestige: -2 }]] },
        { id: 'bomb', name: 'A bomb meant for you went off after Friday prayers', from: 1905, until: 1905, once: true, choices: [['Ride on calmly', { prestige: 2, morale: 1, stability: -1 }], ['Arrest hundreds', { stability: 1, moods: { armenians: -1 } }]] },
        { id: 'march', name: 'The army in Macedonia threatens to march on the capital', revolutionFrom: 7, choices: [['Restore the constitution', { reform: true }], ['Send loyal regiments', { revolution: -3, morale: -2, stability: -1 }]] },
        { id: 'mutiny', name: 'Soldiers in the capital mutiny against the new order', constitution: true, from: 1909, until: 1909, once: true, choices: [['Stand by the constitution', { stability: 1, prestige: -1 }], ['Encourage them in secret', { prestige: 2, stability: -2 }]] },
        { id: 'revolt', name: 'Albania is in revolt over taxes', from: 1910, until: 1910, once: true, choices: [['Send the army', { stability: 1, moods: { albanians: -2 } }], ['Cut the taxes', { gold: -2, moods: { albanians: 2 } }]] },
        { id: 'league', name: 'The Balkan states have allied against you', from: 1912, until: 1912, once: true, choices: [['Call up the reserves', { military: 3, morale: -1 }], ['Ask Europe to mediate', { political: 2, prestige: -1 }]] },
        { id: 'july', name: 'Europe is going to war, and both sides are asking', from: 1914, until: 1914, once: true, choices: [['Lean to Berlin', { visit: 'germany', gold: 5 }], ['Stay out of it', { stability: 1, morale: 1 }]] }
      ]
    }
  }
};

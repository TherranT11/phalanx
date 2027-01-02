/*
 * The peoples of a nation, and the bills that its Head of Government can put to the vote.
 *
 * mood      1 to 6, named in `moods`. At 1 a people riots, and from `content` up it votes for bills that please it
 * bills     from, until   the years in which a bill can come up
 *           when          it comes up only while a people is in a mood: { people, atMost } or { people, atLeast }
 *           after         it needs an ambition of data/diplomacy.js to be fulfilled
 *           again         years until it can come up once more. Without it, a bill passes once.
 *                   A bill for an angry people always comes up when that people riots
 *           due           years by whose end it must have passed, or `late` happens. It comes up five years before
 *           pleases, angers   whose mood goes up or down by 1 when it passes
 *           effects       statistics, heavy (points), directives, political, military, units: [quality, count]
 */
window.CONTENT.parliament = {
  moods: ['Rioting', 'Angry', 'Restless', 'Content', 'Happy', 'Loyal'],
  content: 4, // the mood from which a people supports what pleases it
  success: 4, // what the die must reach
  decree: 1, // stability that an emergency decree costs
  riot: 1, // stability that each rioting people costs each season
  // What the die does to the mood of some people each season
  drift: { 1: -1, 2: -1, 6: 1 },
  // What foreign ambitions do to moods
  reactions: { bosnia: { southSlavs: -1 }, serbia: { southSlavs: 1 }, triple: { germans: 1 }, murzsteg: { czechs: 1 },
    egypt: { arabs: 1 }, crete: { turks: 1 }, bulgaria: { macedonians: 1 }, kuwait: { arabs: 1 }, caliph: { arabs: 1 }, capitulations: { turks: 1 } },

  nations: {
    austria: {
      peoples: [
        { id: 'germans', name: 'Germans', mood: 4 },
        { id: 'hungarians', name: 'Hungarians', mood: 3 },
        { id: 'czechs', name: 'Czechs', mood: 2 },
        { id: 'poles', name: 'Poles', mood: 4 },
        { id: 'southSlavs', name: 'South Slavs', mood: 3 }
      ],
      bills: [
        { id: 'railways', name: 'Railways and Canals', about: 'Work and trade for every province.', again: 5, pleases: ['czechs', 'poles'], effects: { heavy: 2 } },
        { id: 'language', name: 'Language Law', about: 'Czech beside German in the offices of Bohemia.', pleases: ['czechs'], angers: ['germans'], effects: { stability: 1 } },
        { id: 'army', name: 'Army Bill', about: 'More recruits each year.', again: 4, pleases: ['germans'], angers: ['hungarians'], effects: { manpower: 2 } },
        { id: 'suffrage', name: 'Universal Suffrage', about: 'A vote for every man.', from: 1905, pleases: ['czechs', 'poles', 'southSlavs'], angers: ['hungarians'], effects: { stability: 2 } },
        {
          id: 'compromise', name: 'Renew the Compromise', about: 'The bargain between Vienna and Budapest, for ten years more.', due: [1907, 1917],
          pleases: ['hungarians'], effects: {}, late: { stability: -2, moods: { hungarians: -2 } }
        },

        // Tied to their years
        { id: 'trieste', name: 'Second Railway to Trieste', about: 'Through the Alps to the sea.', from: 1901, pleases: ['germans', 'southSlavs'], effects: { resources: 1 } },
        { id: 'pensions', name: 'Pensions for Employees', about: 'Among the first in Europe.', from: 1906, pleases: ['germans', 'czechs'], effects: { morale: 2 } },
        { id: 'diet', name: 'A Diet for Bosnia', about: 'A constitution for the new province.', from: 1910, after: 'bosnia', pleases: ['southSlavs'], angers: ['hungarians'], effects: { stability: 1 } },
        { id: 'service', name: 'War Service Act', about: 'In a war, factories and men serve the army.', from: 1912, pleases: ['germans'], angers: ['czechs'], effects: { manpower: 1, military: 2 } },
        {
          id: 'manifesto', name: 'The Peoples’ Manifesto', about: 'A federation, before it is too late.', from: 1918,
          pleases: ['germans', 'czechs', 'poles', 'southSlavs'], angers: ['hungarians'], effects: { stability: 2 }
        },

        // Tied to the mood of a people
        { id: 'stateLanguage', name: 'German as Language of State', about: 'The Germans fear for their place.', when: { people: 'germans', atMost: 2 }, again: 6, pleases: ['germans'], angers: ['czechs'], effects: { morale: 1 } },
        { id: 'loan', name: 'Patriotic Loan', about: 'The banks of Vienna open their vaults.', when: { people: 'germans', atLeast: 5 }, again: 6, pleases: ['germans'], effects: { heavy: 3 } },
        { id: 'command', name: 'Hungarian Words of Command', about: 'Budapest wants its regiments to speak its language.', when: { people: 'hungarians', atMost: 2 }, again: 6, pleases: ['hungarians'], effects: { stability: 1, morale: -1 } },
        { id: 'honved', name: 'Enlarge the Honvéd', about: 'Budapest offers regiments of its own.', when: { people: 'hungarians', atLeast: 5 }, again: 6, pleases: ['hungarians'], effects: { units: ['Standard', 2] } },
        { id: 'university', name: 'A Czech University in Brünn', about: 'The Czechs have asked for years.', when: { people: 'czechs', atMost: 2 }, again: 6, pleases: ['czechs'], angers: ['germans'], effects: { stability: 1 } },
        { id: 'skoda', name: 'Contracts for Škoda', about: 'Pilsen builds the guns.', when: { people: 'czechs', atLeast: 5 }, again: 6, pleases: ['czechs'], effects: { directives: 2 } },
        { id: 'schools', name: 'Schools for Galicia', about: 'The poorest province is out of patience.', when: { people: 'poles', atMost: 2 }, again: 6, pleases: ['poles'], effects: { stability: 1, resources: -1 } },
        { id: 'legions', name: 'Polish Legions', about: 'Volunteers who would march against Russia.', when: { people: 'poles', atLeast: 5 }, again: 6, pleases: ['poles'], effects: { units: ['Conscript', 4] } },
        { id: 'pardon', name: 'Pardon the Agram Prisoners', about: 'Free the Serbs and Croats who were tried for treason.', when: { people: 'southSlavs', atMost: 2 }, again: 6, pleases: ['southSlavs'], angers: ['hungarians'], effects: { stability: 1 } },
        { id: 'trialism', name: 'A South Slav Crown', about: 'A third kingdom beside Austria and Hungary.', when: { people: 'southSlavs', atLeast: 5 }, pleases: ['southSlavs'], angers: ['hungarians'], effects: { stability: 2, morale: 1 } }
      ]
    }
  }
};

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
 *           effects       statistics, heavy (points), directives, political, military, ships (ship points), units: [quality, count]
 * words     what a nation calls its parliament, its peoples and its decrees, if not as in `words` below.
 *           `worst` is the mood at 1, and `riots` of a people what it does then
 */
window.CONTENT.parliament = {
  moods: ['Rioting', 'Angry', 'Restless', 'Content', 'Happy', 'Loyal'],
  words: { name: 'Parliament', group: 'people', groups: 'Peoples', worst: 'Rioting', decree: 'Decree', passes: 'by emergency decree', news: 'has passed a bill by emergency decree' },
  content: 4, // the mood from which a people supports what pleases it
  success: 4, // what the die must reach
  decree: 1, // stability that an emergency decree costs
  riot: 1, // stability that each rioting people costs each season
  // What the die does to the mood of some people each season
  drift: { 1: -1, 2: -1, 6: 1 },
  // What foreign ambitions do to moods
  reactions: { bosnia: { southSlavs: -1 }, serbia: { southSlavs: 1 }, triple: { germans: 1 }, murzsteg: { czechs: 1 },
    egypt: { arabs: 1 }, crete: { turks: 1 }, bulgaria: { macedonians: 1 }, kuwait: { arabs: 1 }, caliph: { arabs: 1 }, capitulations: { turks: 1 }, railway: { liberals: 1 } },

  nations: {
    germany: {
      words: {
        name: 'The Reichstag', group: 'party', groups: 'Parties', worst: 'Hostile',
        decree: 'Dissolve', passes: 'after new elections', news: 'has dissolved the Reichstag, and passed a bill'
      },
      peoples: [
        { id: 'conservatives', name: 'Conservatives', mood: 4, riots: 'refuse every vote' },
        { id: 'liberals', name: 'National Liberals', mood: 4, riots: 'have broken with the government' },
        { id: 'catholics', name: 'Catholics', mood: 4, riots: 'block the budget' },
        { id: 'workers', name: 'Social Democrats', mood: 2, riots: 'have called a general strike' },
        { id: 'prussianPoles', name: 'Poles', mood: 2, riots: 'are on strike, from the schools to the mines' }
      ],
      bills: [
        { id: 'navy', name: 'Second Navy Law', about: 'Twice as many battleships, to rival the British.', pleases: ['liberals', 'catholics'], angers: ['workers'], effects: { ships: 4, morale: 1 } },
        { id: 'army', name: 'Army Bill', about: 'More recruits, for five years more.', again: 5, pleases: ['conservatives', 'liberals'], angers: ['workers'], effects: { manpower: 2 } },
        { id: 'insurance', name: 'Workers’ Insurance', about: 'Bismarck began it. Go further.', again: 6, pleases: ['workers', 'catholics'], effects: { stability: 1 } },
        {
          id: 'finance', name: 'Imperial Finance Reform', about: 'The fleet has to be paid for, and nobody wants to pay.', due: [1909],
          pleases: ['conservatives', 'catholics'], angers: ['liberals'], effects: { heavy: 2 }, late: { stability: -1, morale: -2 }
        },

        // Tied to their years
        { id: 'canal', name: 'Mittelland Canal', about: 'From the Rhine to the Elbe. Farmers fear cheap grain.', from: 1901, pleases: ['liberals'], angers: ['conservatives'], effects: { heavy: 4 } },
        { id: 'tariff', name: 'The Bülow Tariff', about: 'A wall against foreign grain. Bread will cost more.', from: 1902, pleases: ['conservatives', 'catholics'], angers: ['workers'], effects: { resources: 2 } },
        { id: 'children', name: 'Children out of the Workshops', about: 'School in the morning, and no night work.', from: 1903, pleases: ['workers', 'catholics'], effects: { morale: 1 } },
        { id: 'jesuits', name: 'Soften the Jesuit Law', about: 'Let the fathers come home.', from: 1904, pleases: ['catholics', 'prussianPoles'], angers: ['liberals'], effects: { stability: 1 } },
        { id: 'allowances', name: 'Pay for Deputies', about: 'So that a poor man can sit here too.', from: 1906, pleases: ['workers', 'catholics'], angers: ['conservatives'], effects: { political: 2 } },
        { id: 'expropriation', name: 'Expropriation in Posen', about: 'Take Polish estates for German settlers.', from: 1908, pleases: ['conservatives', 'liberals'], angers: ['prussianPoles'], effects: { resources: 1 } },
        { id: 'alsace', name: 'A Constitution for Alsace-Lorraine', about: 'A parliament of its own in Strasbourg.', from: 1911, pleases: ['catholics', 'workers'], angers: ['conservatives'], effects: { stability: 1 } },
        { id: 'greatArmy', name: 'The Great Army Bill', about: 'The largest in the history of the Empire.', from: 1913, pleases: ['conservatives', 'liberals'], effects: { units: ['Standard', 4] } },
        { id: 'auxiliary', name: 'Auxiliary Service Law', about: 'In a war, every man works for it.', from: 1916, pleases: ['conservatives', 'catholics'], effects: { manpower: 1, directives: 2 } },
        { id: 'suffrage', name: 'Equal Votes in Prussia', about: 'One man, one vote, before it is too late.', from: 1917, pleases: ['workers', 'catholics', 'prussianPoles'], angers: ['conservatives'], effects: { stability: 2 } },

        // Tied to the mood of a party
        { id: 'estates', name: 'Relief for the Estates', about: 'The great farms of the East are in debt.', when: { people: 'conservatives', atMost: 2 }, again: 6, pleases: ['conservatives'], angers: ['liberals'], effects: { stability: 1, resources: -1 } },
        { id: 'volunteers', name: 'Sons of the Junkers', about: 'They bring their own regiments.', when: { people: 'conservatives', atLeast: 5 }, again: 6, pleases: ['conservatives'], effects: { units: ['Standard', 2] } },
        { id: 'cartels', name: 'Protect the Cartels', about: 'Coal and steel ask for a free hand.', when: { people: 'liberals', atMost: 2 }, again: 6, pleases: ['liberals'], angers: ['conservatives'], effects: { stability: 1 } },
        { id: 'loan', name: 'A Loan from the Ruhr', about: 'The steelworks lend to the Empire.', when: { people: 'liberals', atLeast: 5 }, again: 6, pleases: ['liberals'], effects: { heavy: 3 } },
        { id: 'churchSchools', name: 'Schools for the Church', about: 'Bishops want a say in lessons again.', when: { people: 'catholics', atMost: 2 }, again: 6, pleases: ['catholics'], angers: ['liberals'], effects: { stability: 1 } },
        { id: 'charity', name: 'Catholic Workers’ Clubs', about: 'Bread, song and no revolution.', when: { people: 'catholics', atLeast: 5 }, again: 6, pleases: ['catholics'], effects: { morale: 2 } },
        { id: 'miners', name: 'Shorter Shifts in the Mines', about: 'The pits of the Ruhr are close to a strike.', when: { people: 'workers', atMost: 2 }, again: 6, pleases: ['workers'], angers: ['liberals'], effects: { stability: 1 } },
        { id: 'truce', name: 'Truce with the Unions', about: 'No strikes, while the orders last.', when: { people: 'workers', atLeast: 5 }, again: 6, pleases: ['workers'], effects: { directives: 2 } },
        { id: 'lessons', name: 'Polish in Religious Lessons', about: 'Children were beaten for praying in Polish.', when: { people: 'prussianPoles', atMost: 2 }, again: 6, pleases: ['prussianPoles'], angers: ['conservatives'], effects: { stability: 1 } },
        { id: 'silesians', name: 'Miners’ Battalions', about: 'Volunteers from Upper Silesia.', when: { people: 'prussianPoles', atLeast: 5 }, again: 6, pleases: ['prussianPoles'], effects: { units: ['Conscript', 4] } }
      ]
    },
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

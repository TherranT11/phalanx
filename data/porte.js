/*
 * The Sublime Porte: how the Grand Vizier of the Ottoman Empire governs. There is no parliament.
 * An edict costs gold, and needs the signature of the Sultan: the die must roll higher than his
 * suspicion. What makes him less suspicious he always signs. Gold comes from taxes, and from loans of the great powers, who want interest on the debt.
 *
 * Edicts are written like the bills in data/parliament.js, and have besides:
 *   cost        in gold
 *   hated       added to suspicion when this one is signed
 *   sultan      only while the Sultan rules alone. `constitution` is for after that
 *   effects     can change gold, debt, suspicion and revolution as well
 *   willing     the Sultan always signs it
 *   remedy      the game uses it only against the Young Turks, once their revolution has come this far
 */
window.CONTENT.porte = {
  gold: { start: 3, most: 20, each: 1 }, // `each`: what the taxes bring each season
  debt: { start: 6, most: 12, interest: 3, after: 6 }, // each spring 1 gold for every `interest` of debt. At `most` the state is bankrupt, and `after` is left of it
  suspicion: { start: 2, most: 5 },
  bankrupt: { stability: -2, morale: -2 },
  unrest: 1, // stability lost each spring while a people is angry or worse
  nationalism: ['arabs', 'armenians', 'macedonians', 'albanians'], // each spring the mood of one of these goes down by 1
  repay: { gold: 2, debt: 1 },
  // The movement of the Young Turks. At `most` they make a revolution. Once there is a constitution it is over
  revolution: {
    start: 0, most: 10, from: 1904, warning: 7,
    // What moves it each season. `atMost` and `atLeast` are for a statistic, the mood of a people, or the suspicion of the Sultan
    signs: [
      { text: 'Stability is 3 or less', statistic: 'stability', atMost: 3, by: 1 },
      { text: 'the Turks are at 2 Mood or less', people: 'turks', atMost: 2, by: 1 },
      { text: 'the Macedonians are at 2 Mood or less', people: 'macedonians', atMost: 2, by: 1 },
      { text: 'the Sultan’s Suspicion is 4 or more', suspicion: true, atLeast: 4, by: 1 },
      { text: 'Stability is 6 or more', statistic: 'stability', atLeast: 6, by: -1 },
      { text: 'the Turks are at 5 Mood or more', people: 'turks', atLeast: 5, by: -1 }
    ],
    bankrupt: 2, defeat: 2, victory: -2, ambition: -2, // what happens once
    effects: { stability: -3, morale: -1, prestige: -4, moods: { turks: 1 } },
    ministers: { 'Head of Government': 'kamil', 'Head of the Army': 'sevket' }, // who takes these offices, unless the player holds them
    news: 'has had a revolution! The army in Macedonia has made the Sultan restore the constitution.'
  },
  constitution: 'constitution', // the edict that ends the rule of the Sultan alone
  // A loan wins over its power for the next foreign ambition too
  loans: [
    { id: 'france', name: 'Paris', effects: { gold: 4, debt: 2 } },
    { id: 'germany', name: 'Berlin', effects: { gold: 3, debt: 2, military: 2 } },
    { id: 'britain', name: 'London', effects: { gold: 5, debt: 2, suspicion: 1 } }
  ]
};

window.CONTENT.parliament.nations.ottoman = {
  isPorte: true,
  peoples: [
    { id: 'turks', name: 'Turks', mood: 4 },
    { id: 'arabs', name: 'Arabs', mood: 4 },
    { id: 'armenians', name: 'Armenians', mood: 2 },
    { id: 'macedonians', name: 'Macedonians', mood: 2 },
    { id: 'albanians', name: 'Albanians', mood: 4 }
  ],
  bills: [
    // What keeps the Sultan calm
    { id: 'gifts', name: 'Gifts for the Palace', about: 'Clocks, horses and compliments.', cost: 1, sultan: true, again: 1, pleases: [], effects: { suspicion: -2, prestige: 1 } },
    { id: 'censor', name: 'Censor the Press', about: 'Some words are better not printed.', cost: 0, sultan: true, again: 2, pleases: [], angers: ['turks'], effects: { suspicion: -2, morale: 1 } },
    { id: 'hamidiye', name: 'Hamidiye Cavalry', about: 'Kurdish riders in the service of the Sultan.', cost: 1, sultan: true, again: 4, pleases: [], angers: ['armenians'], effects: { units: ['Conscript', 4], suspicion: -1, morale: -1 } },

    // What moves the Empire forward
    { id: 'hejaz', name: 'The Hejaz Railway', about: 'A line for the pilgrims, paid for by the faithful.', cost: 4, pleases: ['arabs', 'turks'], effects: { heavy: 3, morale: 1, suspicion: -1 } },
    { id: 'schools', name: 'New Schools', about: 'Officers and clerks, who will read more than they should.', cost: 2, again: 4, pleases: ['turks', 'arabs'], effects: { heavy: 2, suspicion: 1 } },
    { id: 'gendarmes', name: 'Gendarmes for Macedonia', about: 'With foreign officers, as Europe demands.', cost: 2, again: 5, pleases: ['macedonians'], effects: { stability: 1, suspicion: 1, revolution: -1, morale: -1 } },
    { id: 'amnesty', name: 'Tax Relief for the Villages', about: 'A harvest that stays in the barn.', cost: 2, again: 4, pleases: ['turks', 'armenians'], effects: { morale: 1 } },
    {
      id: 'constitution', name: 'Restore the Constitution', about: 'The Young Turks demand it. So does the army in Macedonia.', cost: 3, from: 1904, hated: 2, remedy: 8,
      pleases: ['turks', 'arabs', 'armenians', 'macedonians', 'albanians'], effects: { stability: 1, prestige: -2 }
    },

    // Against the Young Turks
    { id: 'arrest', name: 'Arrest the Officers', about: 'Forty names on a list, and a ship to Libya.', cost: 1, from: 1904, sultan: true, willing: true, remedy: 5, again: 1, pleases: [], angers: ['turks'], effects: { revolution: -3, suspicion: 1, morale: -2 } },
    { id: 'informers', name: 'Informers in Every Barracks', about: 'They report each other, mostly.', cost: 2, from: 1904, sultan: true, willing: true, remedy: 5, again: 2, pleases: [], effects: { revolution: -2, suspicion: 1, morale: -2 } },
    { id: 'promotions', name: 'Promote the Young Officers', about: 'A captain with a future does not plot.', cost: 3, from: 1904, sultan: true, remedy: 5, again: 2, pleases: ['turks'], effects: { revolution: -2, military: 1 } },

    // Once there is a constitution
    { id: 'elections', name: 'Elections for All Peoples', about: 'Seats for every faith.', cost: 1, constitution: true, again: 4, pleases: ['arabs', 'armenians', 'macedonians', 'albanians'], effects: { political: 2 } },
    { id: 'conscription', name: 'Every Man Serves', about: 'Christians and Jews are called up too.', cost: 1, constitution: true, again: 5, pleases: ['turks'], angers: ['armenians', 'macedonians'], effects: { manpower: 3, morale: -3 } },
    { id: 'turkish', name: 'Turkish in Every Office', about: 'One language for the state.', cost: 1, constitution: true, pleases: ['turks'], angers: ['arabs', 'albanians'], effects: { political: 3, morale: -2 } },
    { id: 'mission', name: 'German Officers for the Army', about: 'Berlin sends a general, and a long list of demands.', from: 1913, cost: 3, pleases: ['turks'], effects: { units: ['Veteran', 2], military: 2, morale: -1 } },

    // Tied to the mood of a people
    { id: 'arrears', name: 'Pay the Army its Arrears', about: 'Some have not been paid for months.', cost: 3, when: { people: 'turks', atMost: 2 }, again: 4, pleases: ['turks'], effects: { stability: 1, morale: 1, revolution: -2 } },
    { id: 'volunteers', name: 'Volunteers of Anatolia', about: 'The villages send their sons.', cost: 1, when: { people: 'turks', atLeast: 5 }, again: 6, pleases: ['turks'], effects: { units: ['Standard', 2] } },
    { id: 'sheikhs', name: 'Stipends for the Sheikhs', about: 'Honor and silver, and the roads are quiet.', cost: 2, when: { people: 'arabs', atMost: 2 }, again: 4, pleases: ['arabs'], effects: { stability: 1 } },
    { id: 'caravans', name: 'Customs of Beirut and Basra', about: 'Trade is good, and for once it is taxed.', cost: 0, when: { people: 'arabs', atLeast: 5 }, again: 5, pleases: [], effects: { gold: 3, morale: -1 } },
    { id: 'reforms', name: 'Reforms in the Eastern Provinces', about: 'Safety for the Armenians, promised in 1878.', cost: 2, when: { people: 'armenians', atMost: 2 }, again: 4, pleases: ['armenians'], effects: { stability: 1, suspicion: 1, morale: -1 } },
    { id: 'bankers', name: 'The Bankers of Galata', about: 'Old friends buy back some of our bonds.', cost: 0, when: { people: 'armenians', atLeast: 5 }, again: 5, pleases: [], effects: { debt: -2 } },
    { id: 'rebels', name: 'Pardon the Rebels of Macedonia', about: 'They may come down from the mountains.', cost: 1, when: { people: 'macedonians', atMost: 2 }, again: 4, pleases: ['macedonians'], angers: ['turks'], effects: { stability: 1 } },
    { id: 'tobacco', name: 'The Tobacco of Kavala', about: 'The best in the world, and the harvest is in.', cost: 1, when: { people: 'macedonians', atLeast: 5 }, again: 6, pleases: ['macedonians'], effects: { resources: 1, gold: 2 } },
    { id: 'albanian', name: 'Schools in Albanian', about: 'They want to read in their own language.', cost: 1, when: { people: 'albanians', atMost: 2 }, again: 4, pleases: ['albanians'], angers: ['turks'], effects: { stability: 1 } },
    { id: 'guards', name: 'Albanian Guards', about: 'The Sultan sleeps better behind them.', cost: 1, when: { people: 'albanians', atLeast: 5 }, again: 6, pleases: ['albanians'], effects: { units: ['Veteran', 1], suspicion: -1 } }
  ]
};

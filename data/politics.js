/*
 * What politicians and ministers can do. The rules are in game/politics.js.
 */
window.CONTENT.politics = {
  most: 10, // the most Influence anybody can gain
  pay: 1, // Wealth a season for politicians, from those who believe in them

  // Each `per` provinces at this Unrest or more, or in revolt, add 1 to a politician's rolls against the ruler
  crisis: { unrest: 4, per: 3, most: 3 },
  speech: 6, // what a speaker has to match, besides the Unrest of the province
  pamphlet: { cost: 1, from: 5 }, // on a die, for 1 Influence
  guillotine: 2, // on a die, or less: what a second arrest comes to in a republic

  law: { every: 4, influence: 1, legacy: 3 }, // seasons between two laws of a nation, and what passing one is worth
  laws: [
    { id: 'nobles', name: 'Tax the Nobles', about: '+5 to the National Treasury every season. Unrest +1 in the two calmest provinces, where nobles are strongest.', forGood: true, income: 5 },
    { id: 'bread', name: 'Bread for the Poor', about: '30 from the National Treasury, for −1 Unrest in every province.', cost: 30 },
    { id: 'militia', name: 'Raise the Militia', about: '+10,000 men for every army inside the nation, the largest first, while Manpower lasts. Unrest +1 in three provinces.', men: 10000, restless: 3 },
    { id: 'trade', name: 'Free Trade', about: 'Business owners earn 1 more from everything they run. The National Treasury takes in 3 less a season.', forGood: true, income: -3, earns: 1 }
  ],

  // The three great offices. `is` finds who holds one by their position, the surest sign first
  offices: {
    foreign: { name: 'Foreign Minister', is: [/Foreign/, /Prime Minister|Chief Minister|First Secretary|State Chancellor|Vice-Chancellor|^Chancellor$|Vizier|Grand Pensionary/], about: '+2 when you advise the ruler' },
    finance: { name: 'Minister of Finance', is: [/Financ/, /Treasur/], about: 'taxes raise 15, not 10' },
    war: { name: 'Minister of War', is: [/Minister of War|War Council/, /Navy|Admiral|of the army/], about: 'every 2 Wealth raises 15,000 men, not 10,000' }
  },
  advice: 2, // what a foreign minister adds to the roll
  tax: { raises: 10, finance: 15 },
  works: 10, // Wealth from the treasury, for 1 Unrest
  fund: { cost: 2, men: 10000, war: 15000, most: 50000 }, // Wealth from the treasury for so many men, and the most a nation can raise this way in a season
  pockets: { takes: 5, gives: 3, caught: 1, influence: -2 }, // caught on this or less on a die

  // The computer's: how many politicians of each nation act each season, and how often in 100 they do what
  rivals: 2,
  habits: { calm: 30, stir: 8, pamphlet: 15, denounce: 20, law: 15, office: 4 },
  republic: 45 // how often in 100 politicians of a republic turn on each other instead
};

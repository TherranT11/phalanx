/*
 * The factions politicians can join, lead or found. The rules are in game/factions.js and
 * game/marches.js.
 *
 * A faction of history: { id, name, from, until, leads, members, cause, support, about }
 *   from, until   the turns it exists in, 0 being Spring 1789. One that somebody plays in does not end
 *   leads         who leads it: 'A; 4 B' is A until turn 4, and B from then on
 *   members       who else belongs to it, and would lead it if they could not
 *   support       from 0 to 10, where it stands when nobody works for it or against it
 */
window.CONTENT.factions = {
  most: 10, // the most Support there is
  // What a faction wants. Its laws are easier to ask for, and `lean` is how it votes in the Revolution
  causes: {
    people: { name: 'Power to the people', lean: 1, laws: ['nobles', 'bread'] },
    reform: { name: 'Reform, in good order', lean: 0, laws: ['trade'] },
    order: { name: 'The old order', lean: -1, laws: ['militia'] }
  },
  found: { influence: 8, wealth: 3, support: 2, legacy: 2 }, // what founding one takes, where it begins, and what it is worth
  lead: { every: 4, nobody: 2 }, // seasons between two attempts to take one over, and what there is to beat if nobody known leads it
  rally: 4, // what your roll has to match, besides the Support there is already
  perHelp: 3, // so much Support adds 1 when you petition the ruler
  cause: 1, // and so much if it is a law your faction wants
  votes: { leader: 2, member: 1 }, // in the Revolution, for each Support
  // How often in 100, each season, Support moves back by 1 to where it stands by itself, moves by 1 of its own
  // accord, and rises for every province that is angry: in revolt, or at this Unrest, counting `most` at the most
  drift: { back: 15, chance: 20, angry: 8, unrest: 3, most: 4 },

  // A march: 1D6 and Support against 1D6 and the guard of the capital
  march: { support: 3, guard: 5, per: 6000, most: 4, won: -3, legacy: 2, stays: 1 }, // `per` men in the province add 1, up to `most`; soldiers stay won over for so many more seasons
  garrison: 1, // Wealth, for wine and promises
  others: { support: 5, often: 10 }, // the computer's leaders march from this Support, while a province is angry, so often in 100

  factions: {
    france: [
      { id: 'jacobins', name: 'Jacobins', from: 0, leads: 'Emmanuel Joseph Sieyès; 4 Maximilien Robespierre', members: ['Camille Desmoulins'], cause: 'people', support: 4, about: 'They began as the Breton Club, a few deputies in a café at Versailles.' },
      { id: 'court', name: 'Court Party', from: 0, until: 13, leads: 'Charles, Count of Artois', members: [], cause: 'order', support: 5, about: 'No reform, no Assembly, and no apologies.' },
      { id: 'cordeliers', name: 'Cordeliers', from: 4, leads: 'Georges Danton', members: ['Jean-Paul Marat', 'Camille Desmoulins'], cause: 'people', support: 3, about: 'They meet in an old friary on the Left Bank, and anybody can come in.' },
      { id: 'society', name: 'Society of 1789', from: 4, until: 9, leads: 'Gilbert, Marquis of Lafayette', members: ['Charles Maurice de Talleyrand', 'Nicolas de Condorcet'], cause: 'reform', support: 4, about: 'Good dinners at the Palais-Royal, for those who think the Revolution has gone far enough.' },
      { id: 'feuillants', name: 'Feuillants', from: 9, until: 14, leads: 'Gilbert, Marquis of Lafayette', members: [], cause: 'reform', support: 5, about: 'They walked out of the Jacobins, to save the King and the constitution.' },
      { id: 'girondins', name: 'Girondins', from: 10, until: 17, leads: 'Nicolas de Condorcet', members: [], cause: 'people', support: 5, about: 'Fine speakers from Bordeaux, who want to carry liberty abroad.' }
    ],
    britain: [
      { id: 'whigs', name: 'Whigs', from: 0, leads: 'Charles James Fox', members: ['Richard Brinsley Sheridan', 'Georgiana, Duchess of Devonshire'], cause: 'reform', support: 5, about: 'The friends of Mr Fox, liberty and the Prince of Wales.' },
      { id: 'pittites', name: 'Friends of Mr Pitt', from: 0, leads: 'William Pitt the Younger', members: ['Henry Dundas', 'William Wilberforce'], cause: 'order', support: 6, about: 'They would rather not be called Tories.' },
      { id: 'irishmen', name: 'United Irishmen', from: 10, leads: 'Theobald Wolfe Tone', members: [], cause: 'people', support: 3, about: 'Catholics and Protestants together, for an Irish parliament that means it.' }
    ],
    spain: [
      { id: 'aragonese', name: 'Aragonese Party', from: 0, leads: 'Pedro, Count of Aranda', members: [], cause: 'order', support: 4, about: 'Great nobles and generals who are tired of lawyers.' },
      { id: 'golillas', name: 'Golillas', from: 0, leads: 'José Moñino, Count of Floridablanca', members: ['Pedro Rodríguez de Campomanes', 'Gaspar Melchor de Jovellanos'], cause: 'reform', support: 5, about: 'Lawyers in stiff white collars, who run the kingdom.' }
    ],
    dutch: [
      { id: 'orangists', name: 'Orangists', from: 0, leads: 'Laurens Pieter van de Spiegel', members: [], cause: 'order', support: 6, about: 'For the Prince of Orange, who came back two years ago behind Prussian bayonets.' },
      { id: 'patriots', name: 'Patriots', from: 0, leads: '', members: [], cause: 'people', support: 4, about: 'Beaten in 1787. Their leaders are in exile, and the rest are waiting.' }
    ],
    austria: [
      { id: 'vonckists', name: 'Vonckists', from: 0, leads: 'Jan Frans Vonck', members: [], cause: 'people', support: 4, about: 'Lawyers and brewers of Brabant, who want the Emperor out and the people in.' },
      { id: 'josephinists', name: 'Josephinists', from: 0, leads: 'Joseph von Sonnenfels', members: ['Ignaz von Born'], cause: 'reform', support: 4, about: 'Joseph II is dying, and his reforms need friends.' }
    ],
    prussia: [
      { id: 'rosicrucians', name: 'Rosicrucians', from: 0, leads: 'Johann Christoph von Wöllner', members: ['Hans Rudolf von Bischoffwerder'], cause: 'order', support: 5, about: 'They show the King the spirits of the dead, and tell him what the spirits want.' },
      { id: 'wednesday', name: 'Wednesday Society', from: 0, leads: 'Friedrich Nicolai', members: [], cause: 'reform', support: 3, about: 'Officials and writers of Berlin, who meet in secret to be reasonable.' }
    ],
    poland: [
      { id: 'patriotic', name: 'Patriotic Party', from: 0, leads: 'Ignacy Potocki', members: ['Hugo Kołłątaj', 'Adam Kazimierz Czartoryski', 'Izabela Czartoryska'], cause: 'reform', support: 6, about: 'A constitution, an army, and no more orders from Saint Petersburg.' },
      { id: 'hetmans', name: 'Hetmans’ Party', from: 0, leads: 'Franciszek Ksawery Branicki', members: ['Stanisław Szczęsny Potocki', 'Karol Stanisław Radziwiłł'], cause: 'order', support: 5, about: 'Every nobleman his own king, with Russia to see to it.' }
    ],
    sweden: [
      { id: 'nobles', name: 'Party of the Nobles', from: 0, leads: 'Axel von Fersen the Elder', members: [], cause: 'order', support: 5, about: 'The King took their power. They would like it back.' }
    ],
    swiss: [
      { id: 'helvetic', name: 'Helvetic Society', from: 0, leads: 'Johann Kaspar Lavater', members: ['Johann Heinrich Pestalozzi', 'Peter Ochs'], cause: 'reform', support: 3, about: 'One Switzerland instead of thirteen, if everybody is polite about it.' }
    ],
    naples: [
      { id: 'neapolitan', name: 'Patriotic Society', from: 16, leads: 'Eleonora Fonseca Pimentel', members: [], cause: 'people', support: 3, about: 'They learned the Marseillaise from a French admiral.' }
    ]
  }
};

/*
 * The two great coalitions, how nations feel about each other, and what rulers can do about
 * it. The rules are in game/diplomacy.js and game/rulers.js. The wars of history are under
 * `fronts` in data/officers.js: they begin and end on their dates, unless a player rules one
 * of the nations in them, who is then asked.
 *
 * members: nation: [the turn it joins, the turn it leaves], counted from 0 in the spring of
 *   1789, or null for the end if nobody has left yet. The head never leaves.
 *   Players who rule can change all this.
 */
window.CONTENT.diplomacy = {
  decided: ['austria', 'spain', 'naples', 'duchies', 'sardinia'], // these change sides when France decides something, in revolution.js, not on their dates
  coalitions: [
    {
      id: 'french', name: 'French Coalition', head: 'france',
      members: {
        austria: [0, 12], // allies since 1756, until France declares war
        spain: [0, 15], naples: [0, 15], duchies: [0, 15] // Bourbon cousins, until Louis XVI dies
      }
    },
    {
      id: 'british', name: 'British Coalition', head: 'britain',
      members: {
        hanover: [0, null], prussia: [0, null], dutch: [0, null], portugal: [0, null],
        austria: [12, null], sardinia: [14, null]
      }
    }
  ],

  // Goodwill from −3 to 3, where it is not 0 in the spring of 1789. It is added to every roll
  most: 3,
  goodwill: {
    'france/spain': 2, 'france/austria': 1, 'france/naples': 1, 'france/duchies': 1, 'france/britain': -2, 'france/prussia': -1, 'france/sweden': 1, 'france/ottoman': 1,
    'spain/naples': 2, 'spain/duchies': 2, 'spain/britain': -1, 'spain/algiers': -2, 'spain/portugal': 1,
    'britain/hanover': 3, 'britain/prussia': 2, 'britain/dutch': 2, 'britain/portugal': 2, 'britain/russia': -1, 'prussia/dutch': 2, 'prussia/hanover': 1,
    'prussia/austria': -2, 'prussia/poland': 1, 'prussia/russia': -1, 'austria/tuscany': 3, 'austria/russia': 2, 'austria/ottoman': -2, 'austria/bavaria': -1,
    'russia/ottoman': -3, 'russia/sweden': -2, 'russia/poland': -1, 'russia/georgia': 2, 'russia/denmark': 2, 'russia/persia': -1, 'sweden/denmark': -2, 'sweden/ottoman': 1,
    'ottoman/persia': -1, 'ottoman/venice': -1, 'persia/georgia': -3, 'venice/tunis': -2, 'malta/algiers': -2, 'malta/tunis': -2, 'malta/tripoli': -2, 'malta/ottoman': -2
  },

  // Where nobody is crowned, whoever has the most Influence of this standing leads
  assemblies: { france: 'notables' },
  nobody: 5, // the Influence of a ruler who is not in the game

  subsidy: 20, // Wealth from one treasury to the other, for 1 Goodwill
  war: {
    declared: -2, friends: -2, // Goodwill lost with whoever you attack, and with their friends
    yearly: 4 // seasons after which Unrest rises by 1 at the seat of everybody at war, again and again
  },
  peace: {
    truce: 4, // seasons
    goodwill: 1,
    wealth: 20, demand: 1, // how much can be demanded of a treasury, and what that takes off the roll
    most: 5, // the most that battles and provinces can add to a roll, or take away
    tired: 1 // added to it for every year the war has lasted
  },
  leave: -2, expel: -1, refuse: -2, // Goodwill, with every member, with the one expelled, and with the one not helped
  lapse: 3, // seasons after which an offer lapses
  offers: 25, // how often in 100, each season, a computer's ruler who has had enough offers peace
  enough: { years: 1, score: -2 } // after so long, or so far behind
};

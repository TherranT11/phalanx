/*
 * How armies march, fight and grow. The rules are in game/marching.js and game/generals.js.
 * Distances are in kilometres. Who is at war with whom is under `fronts` in data/officers.js.
 */
window.CONTENT.battles = {
  march: 300, // how far an army goes in a season
  winter: 0.5, // of that, in winter
  forced: 1.5, // times as far in a forced march, which costs `forcedMorale`
  forcedMorale: 1,
  zone: 75, // how near an enemy may come before they are stopped, and there is a battle
  ferry: 25, // the widest water an army can cross
  openTo: ['germany'], // too small and divided to keep anybody's army out
  retreat: 120, // how far a beaten army falls back

  perMan: 10000, // men for each point in a battle
  lost: { won: 0.1, lost: 0.25 }, // the share of men who fall. The winner never loses more than the loser
  gone: 1000, // an army with fewer left than this breaks up

  morale: { first: 6, most: 10, won: 2, lost: -2 }, // and −1 for each card played
  rebels: { morale: 4, cards: 3 },
  legacy: { won: 2, lost: -1 },

  // [name, value, how many there are in every 40]
  cards: [
    ['Skirmishers', 1, 6], ['Volley Fire', 1, 6], ['Bayonet Charge', 2, 6], ['Hold the Ridge', 2, 6],
    ['Grand Battery', 3, 4], ['Cavalry Charge', 3, 3], ['Flanking March', 3, 3], ['Commit the Guard', 4, 6]
  ],

  drill: { morale: 2, cards: 2 }, // one or the other
  raise: { men: 10000, costs: [1, 2, 3] }, // Wealth for the first time in a season, the second and the third
  patrol: 300, // how far cavalry patrols see
  request: { men: 10000, nobody: 5 }, // `nobody`: the Influence of a ruler who is not in the game
  pay: 3, // Wealth a season for generals and admirals

  // Generals played by the computer
  staff: { answers: 500, drillTo: 6, drillAtWar: 8 }, // how far off they go to fight, and the Morale they drill to
  historic: 420 // a battle that history tells of is not fought if its two armies are further apart than this
};

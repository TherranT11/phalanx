/*
 * How armies march, fight and grow. The rules are in game/marching.js, game/battles.js and game/generals.js.
 * Distances are in kilometres. Who is at war with whom is under `fronts` in data/officers.js.
 */
window.CONTENT.battles = {
  march: 300, // how far an army goes in a season
  winter: 0.5, // of that, in winter
  forced: 1.5, // times as far in a forced march, which costs `forcedMorale` of National Morale
  forcedMorale: 1,
  zone: 75, // how near an enemy may come before they are stopped, and there is a battle
  ferry: 25, // the widest water an army can cross
  openTo: ['germany'], // too small and divided to keep anybody's army out
  retreat: 1.5, // times as far as a season's march: how far a beaten army falls back towards a provincial capital

  perMan: 10000, // men for each point in a battle
  lost: { won: 0.1, lost: 0.25 }, // the share of men who fall. The winner never loses more than the loser
  gone: 1000, // an army with fewer left than this breaks up

  morale: { first: 9, most: 15, won: 1, lost: -1, card: -1 }, // National Morale: one number for all of a nation's armies
  rebels: { morale: 4, cards: 3 },
  legacy: { won: 2, lost: -1 },
  // After a victory everybody who commanded rolls a die, and gains 1 Command from this upwards
  learn: { sides: 10, commander: 9, officer: 10 },
  near: 150, // how near you have to be to fight beside the army you serve in, if you do not lead it

  // [name, value, how many there are in every 40]
  cards: [
    ['Skirmishers', 1, 6], ['Volley Fire', 1, 6], ['Bayonet Charge', 2, 6], ['Hold the Ridge', 2, 6],
    ['Grand Battery', 3, 4], ['Cavalry Charge', 3, 3], ['Flanking March', 3, 3], ['Commit the Guard', 4, 6]
  ],

  drill: { morale: 1, cards: 1 }, // one or the other. National Morale only once a season for each general
  raise: { men: 10000, costs: [1, 2, 3] }, // Wealth for the first time in a season, the second and the third
  patrol: 300, // how far cavalry patrols see
  request: { men: 10000 }, // from the reserves
  command: { refused: -1 }, // Legacy for a general who asks for the army they serve in, and is refused
  // A new army: what it costs the treasury, the men its general begins with, and what an officer promoted to lead it gains
  found: { cost: 3, cadre: 1000, wealth: 1, influence: 1 },
  pay: 3, // Wealth a season for generals and admirals

  // Seasons of siege a province takes: 2, or 3 or 4 if it has this many townspeople. Generals can add up to `forts`
  siege: { sizes: [60000, 150000], seasons: [2, 3, 4], legacy: 3, forts: 2 },

  orders: {
    perSeason: 3, // and they cost no actions
    courier: 550, longest: 3, // how far a courier rides in a season, and the most seasons it can take
    caughtOn: 1, // of a die, each season that the way leads through a revolt or an enemy's land
    obeyed: 1, // Legacy for a ruler whose order is carried out

    // What the computer's rulers have armies do that are far from any enemy: how often in 100 each season, from what Unrest,
    // down to what, and within how many kilometres. Where all is calm, they watch a border
    quiet: { often: 40, unrest: 3, calm: 1, reach: 700 },

    // What your ruler asks of you, if you are a general
    often: 50, reach: 500, // how often in 100, each season, and for what within how many kilometres
    patience: 4, // seasons you have, and for a province those of its siege as well
    reward: 2, disgrace: -2, // Legacy
    fame: 3, fameLasts: 4, // added to your roll if you have won a battle in so many seasons
    barred: 4 // seasons without an army, if you are dismissed
  },

  // Generals played by the computer
  // `spends` of a nation's Morale is the most they play in one battle, but always up to `least` cards. Below `tired` they only defend
  staff: { spends: 0.34, least: 2, tired: 4, answers: 500, drillTo: 9, drillAtWar: 12, unrest: 4 }, // how far off they go to fight, the National Morale they drill to, and the Unrest from which they keep order
  historic: 420 // a battle that history tells of is not fought if its two armies are further apart than this
};

/*
 * The navies of the great powers: ships, fleets and seas. A ship here stands for about four of 1900,
 * or for a few dreadnoughts of 1914. The numbers are judgements, made for the game.
 */
(() => {
  /*
   * cost       in ship points
   * strength   in its sea. `outdated` is what it is worth against dreadnoughts, for a side that has none there
   * escorts    strength that it adds to a large ship in the same sea, one that is worth 2 or more. Each has one escort at most
   * seasons    how long it takes to build, if its points are paid in time
   * needs      the project that unlocks it. Until some power has it, the game does not speak of this ship
   */
  const ships = [
    { id: 'cruiser', name: 'Cruiser', cost: 2, seasons: 2, strength: 1, about: 'Cheap, and quickly at sea.' },
    { id: 'battleship', name: 'Battleship', cost: 4, seasons: 4, strength: 2, outdated: 1, about: 'The backbone of a fleet.', later: 'Worth half where others have dreadnoughts and you have none.' },
    { id: 'dreadnought', name: 'Dreadnought', cost: 8, seasons: 5, strength: 6, needs: 'design', prestige: 1, about: 'Makes every older battleship outdated. +1 Prestige when it is launched.' },
    { id: 'destroyer', name: 'Destroyer', cost: 1, seasons: 1, strength: 0, escorts: 1, about: 'Worth nothing alone. +1 Strength for a battleship or larger in the same sea: one for each.' },
    { id: 'submarine', name: 'Submarine', strength: 0, needs: 'submarine', isPrototype: true } // it comes with the project, and cannot be built yet
  ];

  /*
   * at      where its fleets are shown on the map, as [longitude, latitude]
   * next    the seas that a fleet can sail to
   * shores  points along it. A port belongs to the sea that has the nearest of them
   */
  const seas = [
    { id: 'north', name: 'North Sea', at: [3.2, 56.4], next: ['baltic', 'atlantic'], shores: [[3, 56], [4, 52.5], [8, 54], [0, 51], [5, 60], [-1, 50.5], [-1.5, 57]] },
    { id: 'baltic', name: 'Baltic Sea', at: [19.3, 58.3], next: ['north'], shores: [[19, 56], [12.5, 55], [14, 54.5], [19, 60], [25, 60], [10.6, 56]] },
    { id: 'atlantic', name: 'Atlantic', at: [-11.5, 46.5], next: ['north', 'west'], shores: [[-5, 46], [-10, 40], [-6, 50.5], [-4, 54], [-9, 53], [-8, 34], [-8, 36.5], [-2, 45], [-6, 44]] },
    { id: 'west', name: 'Western Mediterranean', at: [5, 40.6], next: ['atlantic', 'adriatic', 'east'], shores: [[4, 41], [8, 40], [12, 39.5], [0, 37.5], [-3, 36], [6, 42.8], [9, 43.8], [10, 37.5]] },
    { id: 'adriatic', name: 'Adriatic', at: [15.3, 43.7], next: ['west', 'east'], shores: [[15.5, 43], [13.3, 45.2], [18, 41.6]] },
    { id: 'east', name: 'Eastern Mediterranean', at: [18.4, 34.4], next: ['west', 'adriatic', 'black'], shores: [[18, 36], [25, 37.5], [24, 40], [30, 35], [31, 32], [22, 33.5], [34.500, 35], [14, 34.5], [17.3, 39.8], [20.5, 38.5]] },
    { id: 'black', name: 'Black Sea', at: [34.2, 43.2], next: ['east'], shores: [[31, 43.5], [31, 46], [38, 43.5], [29.5, 41.5], [40, 42], [38, 46.5]] }
  ];

  /*
   * Orders: what a fleet does in a season, if it does not sail. `seasons` is how many of them it takes to bring something.
   * Projects: bought once with ship points. `from` is the year from which the game speaks of it. One with `roll`
   * is not built but tried for: the die, and the ship points that are added to its cost, must reach that number.
   * `first` is the news when a power is the first in the world to have it: only that one gets the prototype, if there is one.
   * Advances: bought once, by every power for itself, once there are submarines in the world. They add to one of `undersea`.
   * Those for attack are only for a power that has completed its own Submarine Program.
   */
  const orders = [
    { id: 'patrol', name: 'Patrol', about: 'Counts in full towards ruling its sea.' },
    { id: 'train', name: 'Train', seasons: 2, most: 2, about: 'Counts for half this season. Every 2 seasons of training: +1 Strength for good, up to +2.' },
    { id: 'trade', name: 'Protect Trade', seasons: 4, heavy: 1, about: 'In a sea that you rule. Every 4 seasons: +1 point of Heavy Industry. One fleet at a time.' },
    { id: 'flag', name: 'Show the Flag', about: 'Visits a power with a port on this sea: +1 to the next foreign ambition that involves it.' },
    // Only in a war
    { id: 'engage', name: 'Seek Battle', war: true, about: 'Fights the enemy ships in this sea when the season ends. All your ships here join in, unless they stay in harbor.' },
    { id: 'blockade', name: 'Blockade', war: true, about: 'Off an enemy coast, where you are 3 stronger than the enemy: −2 Consumer Goods for them each season, and −1 Morale for each that they do not have.' },
    { id: 'harbor', name: 'Stay in Harbor', war: true, about: 'Nobody can force it to fight, but it counts for nothing at sea. Submarines can still find it.' }
  ];
  /*
   * War at sea. At the end of a season the navies at war fight in each sea where one of them seeks battle. Each plays one
   * of `tactics`, in secret: `adds` to strength, `cancels` that of the enemy, `breaks` sinks more if this side wins. It needs
   * one of `ships`. `results`: by how much stronger the winner is, the largest gap first, and how many ships each side loses.
   */
  const war = {
    tactics: [
      { id: 'line', name: 'Line of Battle', adds: 3, ships: ['battleship', 'dreadnought'], about: 'The big guns decide. Needs a battleship or a dreadnought.' },
      { id: 'screen', name: 'Cruiser Screen', adds: 2, cancels: 'torpedo', ships: ['cruiser'], about: 'Cancels an enemy Torpedo Attack. Needs a cruiser.' },
      { id: 'torpedo', name: 'Torpedo Attack', adds: 1, cancels: 'line', breaks: 1, ships: ['destroyer'], about: 'Cancels an enemy Line of Battle, and sinks 1 more if you win. Needs a destroyer.' }
    ],
    results: [
      { from: 6, name: 'A crushing victory', loser: 3, winner: 0, morale: 2, prestige: 1 },
      { from: 2, name: 'A clear victory', loser: 2, winner: 1, morale: 1 },
      { from: 0.5, name: 'A narrow victory', loser: 1, winner: 1, morale: 0 },
      { from: 0, name: 'A draw', loser: 1, winner: 1, morale: 0 }
    ],
    /*
     * Every fleet has an admiral, who holds battle cards: each adds its number to strength. In a battle the one with the most
     * Command leads, and can play as many as that. `spare`: how many more than their Command
     * they can hold. They start with as many, and draw one each season.
     */
    admirals: { command: [1, 3], spare: 2 },
    firstLost: ['destroyer', 'cruiser', 'battleship', 'dreadnought', 'submarine'], // in battle
    firstHunted: ['battleship', 'cruiser', 'dreadnought', 'destroyer'], // by submarines
    blockade: 2, // Consumer Goods that a blockade takes each season. Each that the enemy does not have is 1 morale less
    hunger: 1, // morale that it costs nations that are no great powers, which make no Consumer Goods
    raid: 1, // morale that it costs when submarines sink merchant ships
    range: 2, // how many seas away the admirals of the game look for the enemy
    caution: 3 // the admirals of the game stay in harbor where they are weaker than this
  };
  const projects = [
    { id: 'slipway', name: 'Another Slipway', cost: 6, seasons: 2, slips: 1, about: 'Build 1 more ship at a time.' },
    { id: 'gunnery', name: 'Modern Gunnery', cost: 6, seasons: 2, pair: 2, about: '+1 Strength for every 2 battleships in a fleet.' },
    { id: 'fortress', name: 'Coastal Fortresses', cost: 5, seasons: 2, about: 'The guns of enemy ships no longer help in battles on your coasts, and no enemy can land there.' },
    { id: 'design', name: 'Dreadnought Design', cost: 6, roll: 6, from: 1905, about: 'A battleship with nothing but big guns. Unlocks dreadnoughts.', news: 'has designed a new kind of battleship: the dreadnought!' },
    { id: 'submarine', name: 'Submarine Program', cost: 5, roll: 6, from: 1906, about: '+1 Submarine Warfare, and unlocks its improvements. The first power in the world to succeed also gets a Prototype Submarine.', first: 'has built the first working submarine!', news: 'has completed its Submarine Program!' }
  ];
  const undersea = { attack: 'Submarine Warfare', defence: 'Anti-Submarine Warfare' };
  const advances = [
    { id: 'rams', kind: 'defence', name: 'Ramming Bows', cost: 3, from: 1906, adds: 1 },
    { id: 'nets', kind: 'defence', name: 'Harbor Nets and Mines', cost: 5, from: 1908, adds: 1 },
    { id: 'hydrophones', kind: 'defence', name: 'Hydrophones', cost: 7, from: 1910, adds: 2 },
    { id: 'periscopes', kind: 'attack', name: 'Better Periscopes', cost: 1, from: 1907, adds: 1 },
    { id: 'diesel', kind: 'attack', name: 'Diesel Engines', cost: 2, from: 1910, adds: 2 },
    { id: 'torpedoes', kind: 'attack', name: 'Long-Range Torpedoes', cost: 3, from: 1912, adds: 1 }
  ];

  const fleet = (name, sea, cruisers, battleships, destroyers = 0) => ({ name, sea, ships: [cruisers, battleships, 0, destroyers, 0] });
  window.CONTENT.navy = {
    ships,
    seas,
    orders,
    war,
    projects,
    undersea,
    advances,
    yards: { austria: 1, britain: 1, germany: 1, italy: 1, france: 2, russia: 2, ottoman: 4, spain: 4 }, // seasons in which the yards make a ship point for free. Industry adds to them
    slips: { austria: 2, britain: 4, france: 3, germany: 3, italy: 2, ottoman: 2, russia: 3, spain: 2 }, // ships that can be built at a time
    pace: 4, // ship points that go into one ship in a season, at most
    superiority: 3, // how much stronger than any other fleet there one must be to rule a sea
    guns: 1, // strength that ruling a sea adds to battles on its coasts
    straits: { seas: ['east', 'black'], open: ['ottoman'], ambition: ['russia', 'straits'] }, // who can pass them, or once what ambition is fulfilled
    help: 2, // ship points that the admirals of the game save up besides its cost, before they try for a project
    hunters: ['germany', 'france'], // whose admirals, once they have the dreadnought, save up for the submarine and all that improves it before they build more ships
    patience: 3, // seasons of income that an admiral of the game will save up for an advance
    gunnery: 1902, // the year from which the admirals of the game want better guns
    fleets: {
      austria: [fleet('Battle Fleet', 'adriatic', 1, 2), fleet('Cruiser Squadron', 'adriatic', 1, 0), fleet('Destroyer Squadron', 'adriatic', 0, 0, 1)],
      britain: [fleet('Channel Fleet', 'north', 5, 5, 3), fleet('Mediterranean Fleet', 'east', 4, 4, 2), fleet('Atlantic Squadron', 'atlantic', 3, 1, 1)],
      france: [fleet('Mediterranean Squadron', 'west', 3, 4, 2), fleet('Northern Squadron', 'atlantic', 2, 2, 1)],
      germany: [fleet('Home Fleet', 'north', 3, 4, 3), fleet('Baltic Squadron', 'baltic', 1, 0)],
      italy: [fleet('Adriatic Squadron', 'adriatic', 1, 2, 1), fleet('Tyrrhenian Squadron', 'west', 2, 1)],
      ottoman: [fleet('Fleet of the Golden Horn', 'black', 0, 1), fleet('Aegean Squadron', 'east', 1, 0, 1)],
      russia: [fleet('Baltic Fleet', 'baltic', 2, 3, 2), fleet('Black Sea Fleet', 'black', 1, 2, 1)],
      spain: [fleet('Squadron of Ferrol', 'atlantic', 1, 1)]
    },
    // What new ships are called, in this order, for as long as there are names
    names: {
      austria: {
        cruiser: ['Sankt Georg', 'Admiral Spaun', 'Saida', 'Helgoland', 'Novara'],
        battleship: ['Habsburg', 'Árpád', 'Babenberg', 'Erzherzog Karl', 'Erzherzog Friedrich', 'Erzherzog Ferdinand Max'],
        dreadnought: ['Viribus Unitis', 'Tegetthoff', 'Prinz Eugen', 'Szent István'],
        submarine: ['U-1'],
        destroyer: ['Huszár', 'Ulan', 'Streiter', 'Wildfang', 'Scharfschütze']
      },
      ottoman: {
        cruiser: ['Hamidiye', 'Mecidiye', 'Peyk-i Şevket', 'Berk-i Satvet'],
        battleship: ['Barbaros Hayreddin', 'Turgut Reis'],
        dreadnought: ['Reşadiye', 'Sultan Osman', 'Fatih Sultan Mehmed'],
        submarine: ['Abdül Hamid'],
        destroyer: ['Samsun', 'Yarhisar', 'Basra', 'Taşoz', 'Muavenet-i Milliye', 'Yadigâr-ı Millet']
      }
    }
  };
})();

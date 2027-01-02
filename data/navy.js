/*
 * The navies of the great powers: ships, fleets and seas. A ship here stands for about four of 1900,
 * or for a few dreadnoughts of 1914. The numbers are judgements, made for the game.
 */
(() => {
  /*
   * cost       in ship points
   * strength   in its sea. `outdated` is what it is worth against dreadnoughts, for a side that has none there
   * escorts    strength that it adds to a large ship in the same sea, one that is worth 2 or more. Each has one escort at most
   * from       the year that unlocks it. Until then the game does not speak of it
   */
  const ships = [
    { id: 'cruiser', name: 'Cruiser', cost: 2, strength: 1, about: 'Cheap, and quickly at sea.' },
    { id: 'battleship', name: 'Battleship', cost: 4, strength: 2, outdated: 1, about: 'The backbone of a fleet.', later: 'Worth half where others have dreadnoughts and you have none.' },
    { id: 'dreadnought', name: 'Dreadnought', cost: 8, strength: 6, from: 1906, prestige: 1, about: 'Makes every older battleship outdated. +1 Prestige when it is launched.' },
    { id: 'destroyer', name: 'Destroyer', cost: 1, strength: 0, escorts: 1, about: 'Worth nothing alone. +1 Strength for a battleship or larger in the same sea: one for each.' }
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

  const fleet = (name, sea, cruisers, battleships, destroyers = 0) => ({ name, sea, ships: [cruisers, battleships, 0, destroyers] });
  window.CONTENT.navy = {
    ships,
    seas,
    yards: { austria: 1, britain: 1, germany: 1, italy: 1, france: 2, russia: 2, ottoman: 4, spain: 4 }, // seasons in which the yards make a ship point for free. Industry adds to them
    slips: 2, // ships that can be built at a time
    pace: 4, // ship points that go into one ship in a season, at most
    superiority: 3, // how much stronger than any other fleet there one must be to rule a sea
    guns: 1, // strength that ruling a sea adds to battles on its coasts
    straits: { seas: ['east', 'black'], open: ['ottoman'], ambition: ['russia', 'straits'] }, // who can pass them, or once what ambition is fulfilled
    saving: 1905, // the year in which the admirals of the game begin to save for dreadnoughts
    fleets: {
      austria: [fleet('Battle Fleet', 'adriatic', 1, 2), fleet('Cruiser Squadron', 'adriatic', 1, 0), fleet('Destroyer Squadron', 'adriatic', 0, 0, 1)],
      britain: [fleet('Channel Fleet', 'north', 5, 5, 3), fleet('Mediterranean Fleet', 'east', 4, 4, 2), fleet('Atlantic Squadron', 'atlantic', 3, 1, 1)],
      france: [fleet('Mediterranean Squadron', 'west', 3, 4, 2), fleet('Northern Squadron', 'atlantic', 2, 2, 1)],
      germany: [fleet('Home Fleet', 'north', 3, 4, 3), fleet('Baltic Squadron', 'baltic', 1, 0)],
      italy: [fleet('Adriatic Squadron', 'adriatic', 1, 2, 1), fleet('Tyrrhenian Squadron', 'west', 2, 1)],
      ottoman: [fleet('Fleet of the Golden Horn', 'black', 1, 1)],
      russia: [fleet('Baltic Fleet', 'baltic', 2, 3, 2), fleet('Black Sea Fleet', 'black', 1, 2, 1)],
      spain: [fleet('Squadron of Ferrol', 'atlantic', 1, 1)]
    },
    // What new ships are called, in this order, for as long as there are names
    names: {
      austria: {
        cruiser: ['Sankt Georg', 'Admiral Spaun', 'Saida', 'Helgoland', 'Novara'],
        battleship: ['Habsburg', 'Árpád', 'Babenberg', 'Erzherzog Karl', 'Erzherzog Friedrich', 'Erzherzog Ferdinand Max'],
        dreadnought: ['Viribus Unitis', 'Tegetthoff', 'Prinz Eugen', 'Szent István'],
        destroyer: ['Huszár', 'Ulan', 'Streiter', 'Wildfang', 'Scharfschütze']
      }
    }
  };
})();

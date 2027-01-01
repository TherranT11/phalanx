/*
 * Growing old, and marriage. The rules are in game/aging.js and game/marriage.js.
 */
window.CONTENT.aging = {
  after: 65, // every birthday after this one, a throw of 1D6
  fatal: 6,
  // Nations that choose whoever rules them. Elsewhere it goes to the family, sons before daughters, then brothers
  elective: ['papal', 'malta', 'poland', 'venice', 'genoa', 'ragusa', 'swiss', 'germany', 'algiers']
};

window.CONTENT.marriage = {
  from: 16, // the youngest anybody marries
  until: 45, // the oldest, for women
  legacy: 2,
  influence: 1, // gained by marrying somebody with at least as much as you
  goodwill: 2, // between two nations, if you rule one and marry into the other

  // Added to your throw
  sameCity: 2, foreign: -1,
  apart: 20, tooFarApart: -1, // years between you

  /*
   * Unmarried women of every province, besides the daughters of people in the game: two of
   * these for each province, and one more in its capital. born: [from, to], and the second
   * are still girls when the game begins. posts: [who she is, Wealth, which is her dowry, Influence]
   */
  born: [[1744, 1772], [1773, 1784]],
  posts: {
    europe: [
      ['Count’s daughter', 8, 4], ['Baron’s daughter', 6, 3], ['Heiress to an estate', 9, 2], ['Banker’s daughter', 8, 2], ['Shipowner’s daughter', 6, 2], ['Merchant’s daughter', 4, 1],
      ['General’s daughter', 4, 3], ['Judge’s daughter', 4, 2], ['Physician’s daughter', 3, 1], ['Printer’s daughter', 2, 1], ['Innkeeper’s daughter', 2, 0], ['Farmer’s daughter', 1, 0],
      ['Governess', 1, 1], ['Singer', 2, 2], ['Painter', 2, 2], ['Lady-in-waiting', 5, 4]
    ],
    east: [
      ['Pasha’s daughter', 8, 4], ['Governor’s daughter', 7, 3], ['Heiress to an estate', 9, 2], ['Silk merchant’s daughter', 6, 2], ['Caravan owner’s daughter', 5, 1], ['Merchant’s daughter', 4, 1],
      ['Judge’s daughter', 4, 3], ['Scholar’s daughter', 3, 2], ['Chief’s daughter', 4, 3], ['Armourer’s daughter', 2, 1], ['Weaver', 1, 0], ['Poet', 2, 2]
    ]
  }
};

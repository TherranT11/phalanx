/*
 * National treasuries and reserves. The rules are in game/treasury.js.
 */
window.CONTENT.treasury = {
  income: 1, // Wealth a season from every province that is not in revolt
  // What is in them in the spring of 1789. Any other nation has `others`, and `each` for every province
  first: { france: 20, britain: 200, prussia: 140, dutch: 120, spain: 100, russia: 90, austria: 80, ottoman: 80, portugal: 60, venice: 50, poland: 40, sweden: 30, naples: 40 },
  others: 15, each: 3,

  // Troops of a nation that belong to no army. Every province adds to them each season, unless it is in revolt
  reserves: {
    first: 3000, // for each province, in the spring of 1789, rounded up to `step`
    grows: 1000, most: 10000, // for each province: a season, and in all
    step: 10000, // sent out in so many at a time
    sends: 20000 // the most a computer's ruler sends in a season
  }
};

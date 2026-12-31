/*
 * What fills the treasury, and what an emperor's actions cost and give.
 * Starting treasuries are with each empire in the era's world.js, in data/.
 * What each title is worth in Influence is in OFFICES, in rules/characters.js.
 */
(() => {
  const RULES = {
    wealthPerMorale: 3,     // donative: Wealth paid for each point of Morale
    wealthPerCard: 2,       // train army: Wealth paid for each battle card
    cohortsCost: 1,         // train cohorts: Wealth for 1 battle card or 1 Morale
    legionCost: 6,
    musterTurns: 2,         // turns until a legion raised is ready
    influenceLost: 2,       // by anyone whose title is taken away
    courierSpeed: 2,        // times the pace of a marching army
    ordersByCourier: true,  // armies without the Magister Militum wait for one
    onlyYourself: true,     // you give orders for yourself, your spouse and your children alone;
                            // false lets you give them for everyone in your faction
    taxPerFarm: 1,          // Wealth from taxing a province, less its Unrest
    taxPerEstate: 1,        // Unrest does not touch this
    taxUnrest: 1,           // Unrest added by taxing; nor does it fall that season
    mostSkimmed: 3,
    mostRemitted: 3,        // provinces asked at once
    marriage: {
      brideAge: 16,         // a man must be grown: ADULT, in rules/characters.js
      dice: 6,
      accept: 5,            // the roll her family needs
      dowry: 2,             // Wealth of his own, for +1 to the roll
      oldestSuitor: 40,     // the computer's single men look for a wife from 18 until after this
      seeks: 0.25           // how likely each of them is to ask someone, each turn
    },
    service: {            // in an army: see game/service.js
      cost: 1,              // of his own Wealth
      turns: 48,            // twelve years
      promotedOn: 9,        // or more on 1D10 after a victory: 1 more Command
      fallsOn: 2,           // or less on 2D12 after a victory: he dies
      killedOn: 9,          // or more on 1D10 after a defeat
      shame: 1              // Influence each parent of a deserter loses
    },
    elections: {          // in the Republic
      first: 4,             // the turn of the first
      every: 20,            // turns, which is five years
      consuls: 4,           // and for Consul, which also fills any other office that is empty
      consulAge: 35,
      rest: 20,             // turns after his year before a consul may stand again; a Roman is Proconsul for them
      votes: 100,
      perWealth: 2          // each Wealth put up counts as this much Influence
    },
    assets: {             // see game/assets.js
      perProvince: 30,
      kinds: {              // `wealth` and `price` are the least and the most
        quarry: { every: 10, wealth: [1, 5], price: [4, 6] },
        farm: { every: 3, wealth: [1, 1], grain: 2, price: [3, 5] },
        estate: { every: 4, wealth: [5, 5], price: [6, 8] }
      },
      raidDice: 6,
      lostOn: 5             // or more, for each when raiders come
    },
    oldAge: {
      after: 65,            // past this age, everyone rolls on each birthday
      dice: 6,
      diesOn: 6             // or more
    },
    births: {
      oldestMother: 40,     // at the birth
      dice: 6,
      conceive: 4,          // the roll a couple needs; 1 more if he is scarred
      term: 3,              // turns
      most: 5,              // children to a couple
      restDice: 36,         // turns between rolls, once they have a child
      longestName: 20
    },
    works: {                // paid for from the province's own treasury
      farm: { name: 'a farm', cost: 40, most: 2, effect: 'grain, and +1 Wealth when taxed' },
      estate: { name: 'an estate', cost: 10, effect: '+1 Wealth when taxed' },
      monument: { name: 'a monument', cost: 6, effect: '+1 Influence for its builder' }
    }
  };

  /** Wealth from taxing a province: { farms, unrest, estates }. */
  const tax = ({ farms, unrest, estates }) =>
    Math.max(0, farms * RULES.taxPerFarm - unrest) + estates * RULES.taxPerEstate;

  function roman(n) {
    let out = '';
    for (const [value, letters] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) {
      while (n >= value) {
        out += letters;
        n -= value;
      }
    }
    return out;
  }

  window.EMPIRE_COURT = { RULES, tax, roman };
})();

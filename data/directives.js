/*
 * The qualities of units, from best to worst, and the production directives of each office. Each can
 * be given once in a campaign.
 *
 * cost       in production directives
 * small      a different cost for nations of no more than so many provinces
 * morale     what it costs in morale as well
 * seasons    how long it takes
 * about      a sentence for its card
 * adds       units of a quality for the force pool: a `count`, or one for every so many provinces, and at least one
 * effects    what it changes, written like the effects in data/parliament.js
 * redraw     every general draws a battle card, and then discards the lowest in hand
 * upgrades   the player chooses one: `count` units of a quality become the next better one
 */
window.CONTENT.qualities = ['Elite', 'Veteran', 'Standard', 'Conscript'];
window.CONTENT.weights = [2, 1.5, 1, 0.5]; // what a unit of each quality counts for in the strength of an army

window.CONTENT.directives = {
  'Armaments Minister': [
    { id: 'expansion', name: 'Army Expansion', cost: 2, small: { provinces: 2, cost: 1 }, morale: 2, seasons: 1, adds: { quality: 'Standard', perProvinces: 2 } },
    {
      id: 'arsenals',
      name: 'State Arsenal Expansion',
      about: 'Upgrade national manufacturing plants to increase base firearm and equipment output.',
      cost: 3,
      morale: 2,
      seasons: 1,
      effects: { industry: 1 },
      adds: { quality: 'Standard', count: 2 }
    },
    {
      id: 'modernization',
      name: 'Army Modernization',
      cost: 3,
      seasons: 3,
      upgrades: [
        { count: 3, from: 'Conscript', to: 'Standard' },
        { count: 3, from: 'Standard', to: 'Veteran' },
        { count: 2, from: 'Veteran', to: 'Elite' }
      ]
    },
    {
      id: 'frontier',
      name: 'Frontier Fortification Grid',
      about: 'Excavate reinforced earthworks, bunkers, and masonry defensive lines along critical borders.',
      cost: 4,
      morale: 1,
      seasons: 3,
      effects: { stability: 1 },
      redraw: true
    }
  ]
};

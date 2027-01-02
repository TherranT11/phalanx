/*
 * The qualities of units, from best to worst, and the production directives of each office.
 *
 * cost       in production directives
 * seasons    how long it takes
 * perProvince   adds units of a quality to the force pool, for each province of the nation
 * upgrades   the player chooses one: `count` units of a quality become the next better one
 */
window.CONTENT.qualities = ['Elite', 'Veteran', 'Standard', 'Conscript'];

window.CONTENT.directives = {
  'Armaments Minister': [
    { id: 'expansion', name: 'Army Expansion', cost: 2, seasons: 1, perProvince: { count: 1, quality: 'Standard' } },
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
    }
  ]
};

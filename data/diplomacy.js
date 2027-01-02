/*
 * The alliances and wars of 1900, and the foreign ambitions of each nation.
 *
 * An ambition costs political directives each time it is tried. A die is rolled, and what applies
 * of `bonuses` is added. It succeeds from `success` up, and is then fulfilled. A bonus applies if
 * the stability of a nation is below a number, or from a year on.
 */
window.CONTENT.alliances = [
  { name: 'Triple Alliance', year: 1882, members: ['germany', 'italy', 'austria'] }
];

window.CONTENT.wars = []; // { name, year, members }

window.CONTENT.ambitions = {
  austria: [
    {
      id: 'bosnia',
      name: 'Annex Bosnia and Herzegovina',
      about: 'Austria-Hungary has occupied it since 1878, but it still belongs to the Ottoman Empire on paper.',
      cost: 3,
      success: 4,
      bonuses: [
        { text: 'Russia’s Stability is less than 5', nation: 'russia', stabilityBelow: 5 },
        { text: 'it is 1907 or later', from: 1907 }
      ],
      fulfilled: 'has annexed Bosnia and Herzegovina!',
      failed: 'has tried to annex Bosnia and Herzegovina, and failed.'
    }
  ]
};

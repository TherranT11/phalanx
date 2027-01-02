/*
 * The armies on the map in 1900: whose they are, where they stand as [longitude, latitude],
 * and how many units they have. `look` names their pictures, below.
 */
window.CONTENT.armies = [
  { id: 'kuk-infantry', nation: 'austria', name: 'Austro-Hungarian Army', plate: 'K.u.K. INF.', units: 12, at: [16.7, 48.6], look: 'austrian' }
];

/*
 * Soldiers: eight views side by side, turning clockwise from north-west, each `w` by `h`.
 * Officers: one view. `foot` is the point in a picture that stands on the ground, and `tall`
 * how high the man is in it.
 */
window.CONTENT.looks = {
  austrian: {
    soldier: { src: 'images/austrian-infantry.png', w: 132, h: 128, foot: [66, 123], tall: 120 },
    officer: { src: 'images/austrian-officer.png', w: 93, h: 94, foot: [65, 92], tall: 65 }
  }
};

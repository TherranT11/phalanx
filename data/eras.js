/*
 * The eras a campaign can be set in. The rules are the same in all of them; what each
 * one has of its own is in a folder of this name: its map, provinces, characters and
 * peoples. An era that is not `ready` is shown, but cannot be chosen.
 */
(() => {
  const ERAS = [
    {
      id: 'rise-of-the-republic', name: 'Rise of the Republic', years: '300 BC to 146 BC', ready: true,
      note: 'Rome holds the middle of Italy, among rivals. Carthage rules the western sea.',
      year: -300, powers: { rome: 'Roman Republic', carthage: 'Carthage' }
    },
    { id: 'fall-of-the-republic', name: 'Fall of the Republic', years: '146 BC to 16 AD' },
    { id: 'rise-of-the-empire', name: 'Rise of the Empire', years: '16 AD to 300 AD' },
    {
      id: 'fall-of-the-empire', name: 'Fall of the Empire', years: '300 AD to 476 AD', ready: true,
      note: 'It is 395 AD. The Empire is split in two, and peoples press on every frontier.',
      year: 395, powers: { west: 'Western Roman Empire', east: 'Eastern Roman Empire' }
    },
    {
      id: 'age-of-revolution', name: 'Age of Revolution', years: '1789, a test of the map', ready: true,
      note: 'France is bankrupt, and the old order is about to break. A map to explore, with nothing to play yet.',
      year: 1789, powers: {} // its nations: see age-of-revolution/world.js
    }
  ];

  /** The era an address needs: #choose/<era>, or #campaign/<power>. Null if any will do. */
  function eraInAddress() {
    const [screen, id] = window.location.hash.slice(1).split('/');
    return ERAS.find((e) => e.ready && (['choose', 'factions'].includes(screen) ? e.id === id : screen === 'campaign' && id in e.powers)) || null;
  }

  // Each era's own files fill in its part: { data, population, provinces, people, tribes }
  window.EMPIRE_CONTENT = Object.fromEntries(ERAS.map((e) => [e.id, {}]));
  window.EMPIRE_ERAS = { ERAS, eraInAddress };
})();

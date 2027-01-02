/*
 * Who can be played in a campaign: the great powers, in the order they are shown, and the offices
 * open to players in each. A power without an entry in `playable` is shown, but cannot be chosen.
 */
window.CONTENT.campaign = {
  powers: ['austria', 'britain', 'france', 'germany', 'italy', 'ottoman', 'russia', 'spain'],
  playable: {
    austria: ['Head of State', 'Head of Government', 'Head of the Army', 'Chief of Staff of the Army', 'Foreign Minister', 'Armaments Minister', 'Head of the Navy'],
    germany: ['Head of Government', 'Foreign Minister', 'Armaments Minister'],
    ottoman: ['Head of State', 'Head of Government', 'Head of the Army', 'Chief of Staff of the Army', 'Foreign Minister', 'Armaments Minister', 'Head of the Navy']
  }
};

/*
 * What the Cabinet window shows of a playable character, by name: where they work and their
 * portrait, with the emblem above it.
 */
window.CONTENT.dossiers = {
  'Prince Hohenlohe': {
    workplace: 'Imperial Chancellery, Wilhelmstraße (Reichskanzlei)',
    portrait: 'images/hohenlohe.webp',
    emblem: 'images/german-cross.webp'
  },
  'Bernhard von Bülow': {
    workplace: 'Foreign Office, Wilhelmstraße 76 (Auswärtiges Amt)',
    portrait: 'images/bulow.webp',
    emblem: 'images/german-cross.webp'
  },
  'Friedrich Alfred Krupp': {
    workplace: 'Krupp Works, Essen (Gußstahlfabrik)',
    portrait: 'images/krupp.webp',
    emblem: 'images/german-cross.webp'
  },
  'Mehmed Rıza Pasha': {
    workplace: 'Ministry of War (Bâb-ı Seraskerî)',
    portrait: 'images/riza.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Edhem Pasha': {
    workplace: 'General Staff (Erkân-ı Harbiye)',
    portrait: 'images/edhem.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Mustafa Zeki Pasha': {
    workplace: 'Imperial Arsenal (Tophâne-i Âmire)',
    portrait: 'images/zeki.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Hasan Hüsnü Pasha': {
    workplace: 'Ministry of the Navy (Bahriye Nezareti)',
    portrait: 'images/husnu.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Abdul Hamid II': {
    workplace: 'Yıldız Palace, Constantinople',
    portrait: 'images/abdul-hamid.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Halil Rifat Pasha': {
    workplace: 'The Sublime Porte (Bâb-ı Âli)',
    portrait: 'images/halil-rifat.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Ahmed Tevfik Pasha': {
    workplace: 'Foreign Ministry (Hariciye Nezareti)',
    portrait: 'images/tevfik.webp',
    emblem: 'images/ottoman-crescent.webp'
  },
  'Alfred von Kropatschek': {
    workplace: 'Ministry of War (K.u.K. Kriegsministerium)',
    portrait: 'images/kropatschek.webp',
    emblem: 'images/austrian-eagle.webp'
  },
  'Friedrich von Beck-Rzikowsky': {
    workplace: 'General Staff (K.u.K. Generalstab)',
    portrait: 'images/beck.webp',
    emblem: 'images/austrian-eagle.webp'
  },
  'Franz Joseph I': {
    workplace: 'The Hofburg, Vienna',
    portrait: 'images/franz-joseph.webp',
    emblem: 'images/austrian-eagle.webp'
  },
  'Ernest von Koerber': {
    workplace: 'Council of Ministers (K.K. Ministerrat)',
    portrait: 'images/koerber.webp',
    emblem: 'images/austrian-eagle.webp'
  },
  'Hermann von Spaun': {
    workplace: 'Naval Section, Ministry of War (K.u.K. Marinesektion)',
    portrait: 'images/spaun.webp',
    emblem: 'images/austrian-eagle.webp'
  },
  'Edmund von Krieghammer': {
    workplace: 'Ministry of War (K.u.K. Kriegsministerium)',
    portrait: 'images/krieghammer.webp',
    emblem: 'images/austrian-eagle.webp'
  },
  'Agenor Gołuchowski': {
    workplace: 'Foreign Ministry (K.u.K. Ministerium des Äußern)',
    portrait: 'images/goluchowski.webp',
    emblem: 'images/austrian-eagle.webp'
  }
};

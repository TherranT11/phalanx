/*
 * Who leads the armies of a nation, by the name of the army. Their favour and command are drawn
 * anew for each campaign.
 */
window.CONTENT.commanders = {
  austria: {
    'Army of Vienna': { rank: 'General of the Cavalry', name: 'Alexander von Uexküll-Gyllenband' },
    'Army of Galicia': { rank: 'Feldzeugmeister', name: 'Eugen von Albori' },
    'Royal Hungarian Honvéd': { rank: 'General of the Cavalry', name: 'Archduke Joseph Karl' }
  },
  ottoman: {
    'First Army': { rank: 'Marshal', name: 'Mehmed Rauf Pasha' },
    'Fifth Army': { rank: 'Marshal', name: 'Selim Cevdet Pasha' } // made up: we found no source for who it was in 1900
  }
};

/* Who leads the fleets, by the name of the fleet. Those of the Ottoman Empire are made up. */
window.CONTENT.admirals = {
  austria: {
    'Battle Fleet': 'Rear Admiral Rudolf Montecuccoli',
    'Cruiser Squadron': 'Rear Admiral Julius von Ripper',
    'Destroyer Squadron': 'Rear Admiral Constantin von Pott'
  },
  ottoman: {
    'Fleet of the Golden Horn': 'Vice Admiral Halil Nuri Pasha',
    'Aegean Squadron': 'Rear Admiral Hakkı Sabri Pasha'
  }
};

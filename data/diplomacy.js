/*
 * The alliances and wars of 1900, and the foreign ambitions of the great powers.
 *
 * An ambition costs political directives each time it is tried, and after a failure it has to wait. A die is rolled, and 1 is added for
 * each of `bonuses` that applies. It succeeds from 4 up, or from `success` if that is given, and is
 * then fulfilled. Each of `penalties` that applies takes 1 away.
 * The game tries a `bold` one only when every bonus applies. A bonus or a penalty can ask for:
 *   nation with stabilityBelow or industryFrom   a statistic of that nation
 *   from, before                                 a year
 *   allies                                       two nations in one alliance
 *   fulfilled                                    another ambition: [nation, id]
 *   nation with stabilityFrom, industryBelow or moraleBelow
 *   ruled                                        a sea and who rules it: [sea, nation]
 *   debtFrom, angry                              the debt of the Ottoman state, or one of its peoples at 2 or less
 *   answered                                     how a nation answered a world event: [event, nation, choice]. It is shown only if it applies
 *   law                                          a bill or an edict that has passed: [nation, id]
 *
 * `morale` is what each try costs in morale as well, for those that risk a war. `against` is whom a failed try gives a casus belli against.
 *
 * What success changes, for good, is in `effects`:
 *   add        a nation, with what is added to its morale, stability, resources or manpower
 *   ally       the name of a new alliance, with its members
 *   renew      the name of an alliance
 *   protect    a nation that comes under another: `by`
 *   provinces  that go to another nation: `to`
 */
(() => {
  window.CONTENT.alliances = [
    { name: 'Triple Alliance', year: 1882, members: ['germany', 'italy', 'austria'] }
  ];

  window.CONTENT.wars = []; // { name, year, members }

  const unstable = (nation, name, stabilityBelow) => ({ text: name + ' Stability is less than ' + stabilityBelow, nation, stabilityBelow });
  const from = (year) => ({ text: 'it is ' + year + ' or later', from: year });

  const ruled = { text: 'Great Britain rules the Eastern Mediterranean', ruled: ['east', 'britain'] };
  const indebted = { text: 'our Debt is 8 or more', debtFrom: 8 };
  const angry = (people, name) => ({ text: 'the ' + name + ' are at 2 Mood or less', angry: people });

  window.CONTENT.ambitions = {
    austria: [
      {
        id: 'bosnia',
        name: 'Annex Bosnia and Herzegovina',
        about: 'Ours since 1878, in all but name.',
        cost: 3,
        morale: 2,
        against: ['ottoman'],
        bonuses: [unstable('russia', 'Russia’s', 5), from(1907)],
        effects: [{ add: 'austria', morale: 1, resources: 1, manpower: 1 }, { add: 'ottoman', stability: -1 }],
        fulfilled: 'has annexed Bosnia and Herzegovina!',
        failed: 'has tried to annex Bosnia and Herzegovina, and failed.'
      },
      {
        id: 'murzsteg',
        name: 'Mürzsteg Agreement',
        about: 'Reforms in Macedonia, with Russia.',
        cost: 1,
        bonuses: [unstable('russia', 'Russia’s', 5), from(1903)],
        effects: [{ add: 'austria', stability: 1 }, { add: 'ottoman', stability: 1 }],
        fulfilled: 'has signed the Mürzsteg Agreement with Russia!',
        failed: 'has sought an agreement with Russia on the Balkans, and failed.'
      },
      {
        id: 'serbia',
        name: 'Bring Serbia into our Orbit',
        about: 'Tie Belgrade to Vienna.',
        cost: 2,
        morale: 1,
        against: ['serbia'],
        bonuses: [unstable('serbia', 'Serbia’s', 4), unstable('russia', 'Russia’s', 5), { text: 'we have recognized King Peter', answered: ['mayCoup', 'austria', 'recognize'] }],
        penalties: [{ text: 'we said nothing about the May Coup', answered: ['mayCoup', 'austria', 'silence'] }],
        effects: [{ ally: 'Austro-Serbian Alliance', members: ['austria', 'serbia'] }, { add: 'serbia', stability: 1 }, { add: 'russia', morale: -1 }],
        fulfilled: 'has brought Serbia into its orbit!',
        failed: 'has courted Serbia, and failed.'
      },
      {
        id: 'triple',
        name: 'Renew the Triple Alliance',
        about: 'Keep Italy on our side for years to come.',
        cost: 1,
        bonuses: [unstable('italy', 'Italy’s', 5), { text: 'it is before 1903', before: 1903 }],
        effects: [{ renew: 'Triple Alliance' }, { add: 'austria', morale: 1 }, { add: 'germany', morale: 1 }, { add: 'italy', morale: 1 }],
        fulfilled: 'has renewed the Triple Alliance!',
        failed: 'has tried to renew the Triple Alliance, and failed.'
      }
    ],
    germany: [
      {
        id: 'railway',
        name: 'Berlin–Baghdad Railway',
        about: 'A line to the Persian Gulf, through Ottoman lands.',
        cost: 3,
        morale: 1,
        bonuses: [unstable('ottoman', 'Ottoman', 4), from(1903)],
        effects: [{ ally: 'German-Ottoman Alliance', members: ['germany', 'ottoman'] }, { add: 'germany', resources: 2 }, { add: 'ottoman', resources: 1 }],
        fulfilled: 'has won the Berlin–Baghdad Railway!',
        failed: 'has asked for a railway to Baghdad, and failed.'
      }
    ],
    france: [
      {
        id: 'morocco',
        name: 'Protectorate over Morocco',
        about: 'Complete French North Africa.',
        cost: 4,
        morale: 2,
        against: ['morocco'],
        bonuses: [unstable('morocco', 'Morocco’s', 4), from(1911)],
        effects: [{ protect: 'morocco', by: 'france' }, { add: 'france', resources: 1, manpower: 1 }],
        fulfilled: 'has made Morocco its protectorate!',
        failed: 'has reached for Morocco, and failed.'
      }
    ],
    britain: [
      {
        id: 'entente',
        name: 'Entente Cordiale with France',
        about: 'End the old quarrels over colonies.',
        cost: 3,
        bonuses: [{ text: 'Germany’s Industrial Production is 6 or more', nation: 'germany', industryFrom: 6 }, from(1904)],
        effects: [{ ally: 'Entente Cordiale', members: ['britain', 'france'] }, { add: 'britain', morale: 1 }, { add: 'france', morale: 1, stability: 1 }],
        fulfilled: 'has signed the Entente Cordiale with France!',
        failed: 'has sought an understanding with France, and failed.'
      }
    ],
    russia: [
      {
        id: 'straits',
        name: 'Open the Turkish Straits',
        about: 'Let the Black Sea Fleet out to the Mediterranean.',
        cost: 5,
        morale: 3,
        against: ['ottoman'],
        bonuses: [unstable('ottoman', 'Ottoman', 4), { text: 'Bosnia has been annexed', fulfilled: ['austria', 'bosnia'] }],
        effects: [{ add: 'russia', morale: 2, resources: 2 }, { add: 'ottoman', morale: -1, stability: -1 }],
        fulfilled: 'has opened the Turkish Straits to its warships!',
        failed: 'has demanded passage through the Turkish Straits, and failed.'
      }
    ],
    italy: [
      {
        id: 'libya',
        name: 'Seize Libya from the Ottomans',
        about: 'A fourth shore for Italy.',
        cost: 4,
        morale: 3,
        against: ['ottoman'],
        bonuses: [unstable('ottoman', 'Ottoman', 4), from(1911)],
        effects: [{ provinces: ['Tripolitania and Fezzan', 'Cyrenaica'], to: 'italy' }, { add: 'italy', morale: 1 }, { add: 'ottoman', morale: -1, stability: -1 }],
        fulfilled: 'has seized Libya from the Ottomans!',
        failed: 'has reached for Libya, and failed.'
      }
    ],
    ottoman: [
      {
        id: 'egypt',
        name: 'Restore Rule over Egypt',
        about: 'The Khedive is the Sultan’s vassal, in name.',
        cost: 7,
        morale: 3,
        against: ['egypt', 'britain'],
        success: 5,
        bold: true,
        bonuses: [unstable('britain', 'Britain’s', 6), { text: 'allied with Germany', allies: ['ottoman', 'germany'] }],
        penalties: [ruled, indebted],
        effects: [{ protect: 'egypt', by: 'ottoman' }, { add: 'ottoman', morale: 2, resources: 2 }, { add: 'britain', morale: -1, resources: -1 }],
        fulfilled: 'has restored its rule over Egypt!',
        failed: 'has demanded Egypt back from Britain, and failed.'
      },
      {
        id: 'crete',
        name: 'Bring Crete Back',
        about: 'The island governs itself, and flies a Greek flag when it can.',
        cost: 5,
        morale: 2,
        against: ['crete', 'greece'],
        success: 6,
        bonuses: [unstable('greece', 'Greek', 5), { text: 'it is before 1909', before: 1909 }],
        penalties: [ruled, unstable('ottoman', 'our', 5)],
        effects: [{ provinces: ['Crete'], to: 'ottoman' }, { add: 'ottoman', morale: 1 }, { add: 'greece', morale: -1, stability: -1 }],
        fulfilled: 'has taken Crete back!',
        failed: 'has demanded Crete, and Europe said no.'
      },
      {
        id: 'bulgaria',
        name: 'Settle with Bulgaria',
        about: 'If Sofia stops the bands, Macedonia can breathe.',
        cost: 4,
        success: 5,
        bonuses: [unstable('bulgaria', 'Bulgarian', 5), { text: 'the edict Gendarmes for Macedonia is issued', law: ['ottoman', 'gendarmes'] }],
        penalties: [angry('macedonians', 'Macedonians'), { text: 'Russia’s Stability is 4 or more', nation: 'russia', stabilityFrom: 4 }],
        effects: [{ ally: 'Ottoman-Bulgarian Accord', members: ['ottoman', 'bulgaria'] }, { add: 'ottoman', stability: 1 }],
        fulfilled: 'has settled its quarrel with Bulgaria!',
        failed: 'has sought an accord with Bulgaria, and failed.'
      },
      {
        id: 'kuwait',
        name: 'Win Back Kuwait',
        about: 'The Sheikh has signed with the British. A railway to the Gulf needs his harbor.',
        cost: 5,
        morale: 2,
        against: ['kuwait', 'britain'],
        success: 6,
        bonuses: [unstable('britain', 'British', 7), { text: 'allied with Germany', allies: ['ottoman', 'germany'] }],
        penalties: [{ text: 'our Industrial Production is less than 4', nation: 'ottoman', industryBelow: 4 }, angry('arabs', 'Arabs'), indebted],
        effects: [{ protect: 'kuwait', by: 'ottoman' }, { add: 'ottoman', resources: 1 }, { add: 'britain', morale: -1 }],
        fulfilled: 'has won back Kuwait!',
        failed: 'has sent troops towards Kuwait, and a British ship was there first.'
      },
      {
        id: 'caliph',
        name: 'The Call of the Caliph',
        about: 'Millions of Muslims live under the British and the French.',
        cost: 4,
        success: 6,
        bonuses: [{ text: 'the edict The Hejaz Railway is issued', law: ['ottoman', 'hejaz'] }, from(1906)],
        penalties: [{ text: 'our Morale is less than 10', nation: 'ottoman', moraleBelow: 10 }, { text: 'the constitution is restored, and the Sultan is only a figurehead', law: ['ottoman', 'constitution'] }],
        effects: [{ add: 'ottoman', morale: 2 }, { add: 'britain', morale: -1 }, { add: 'france', morale: -1 }],
        fulfilled: 'is heard by Muslims from Morocco to India!',
        failed: 'has called on the Muslims of the world, and few have answered.'
      },
      {
        id: 'capitulations',
        name: 'End the Capitulations',
        about: 'Foreigners pay no tax here, and have courts of their own.',
        cost: 7,
        morale: 1,
        against: ['britain', 'france'],
        success: 5,
        bonuses: [{ text: 'the edict Restore the Constitution is issued', law: ['ottoman', 'constitution'] }, from(1911)],
        penalties: [unstable('ottoman', 'our', 5), indebted, { text: 'France and Great Britain are allied', allies: ['france', 'britain'] }],
        effects: [{ add: 'ottoman', morale: 1, stability: 1, resources: 2 }, { add: 'france', resources: -1 }, { add: 'britain', resources: -1 }],
        fulfilled: 'has ended the privileges of foreigners!',
        failed: 'has tried to end the privileges of foreigners, and failed.'
      }
    ],
    spain: [
      {
        id: 'morocco',
        name: 'Claim Northern Morocco',
        about: 'A new start, after the loss of Cuba.',
        cost: 2,
        morale: 1,
        against: ['morocco'],
        bonuses: [unstable('morocco', 'Morocco’s', 4), { text: 'France has its protectorate', fulfilled: ['france', 'morocco'] }],
        effects: [{ add: 'spain', morale: 2, resources: 1 }],
        fulfilled: 'has claimed the north of Morocco!',
        failed: 'has claimed the north of Morocco, and was refused.'
      }
    ]
  };
})();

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
 *   war                                          nations that fight in one war. With a single nation: any war of it
 *   calm                                         a nation that is at war with nobody
 *   free                                         a nation that no other controls
 *   mood                                         a people at that mood or less: [nation, people, mood]
 *
 * An ambition can have its time, as bills do:
 *   opens, closes   the first and the last year in which it can be tried
 *   needs           what must be so, in the same form as `bonuses`. Each nation in `peace` must have land, and no war with us
 *
 * `morale` is what each try costs in morale as well, for those that risk a war. `against` is whom a failed try gives a casus belli against.
 *
 * An ambition with a `partner` needs them as well: { nation, cost }. If the die succeeds, their Foreign Minister gets a request, and has to
 * approve it and pay `cost` political directives of their own within `patience` seasons. Otherwise all that was spent is lost. Where
 * the partner has an ambition with the same id, that is fulfilled with it.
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

  window.CONTENT.patience = 2; // seasons after the one in which a request is made, until it is lost

  window.CONTENT.wars = []; // { name, year, members }

  const unstable = (nation, name, stabilityBelow) => ({ text: name + ' Stability is less than ' + stabilityBelow, nation, stabilityBelow });
  const from = (year) => ({ text: 'it is ' + year + ' or later', from: year });

  const ruled = { text: 'Great Britain rules the Eastern Mediterranean', ruled: ['east', 'britain'] };
  const indebted = { text: 'our Debt is 8 or more', debtFrom: 8 };
  const angry = (people, name) => ({ text: 'the ' + name + ' are at 2 Mood or less', angry: people });

  const navyLaw = { text: 'the Second Navy Law is passed', law: ['germany', 'navy'] };
  const entente = { text: 'France and Great Britain are allied', allies: ['france', 'britain'] };
  const viennaAllied = { text: 'we are allied with Austria-Hungary', allies: ['germany', 'austria'] };
  const russianWar = { text: 'we are at war with Russia', war: ['germany', 'russia'] };
  const free = (nation, name) => ({ text: name + ' is under nobody', free: nation });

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
        id: 'yangtze',
        name: 'The Yangtze Agreement',
        about: 'Keep the trade of China open to all, hand in hand with Britain.',
        cost: 2,
        closes: 1902,
        peace: ['britain'],
        bonuses: [{ text: 'it is before 1901', before: 1901 }, { text: 'Britain’s Morale is less than 14', nation: 'britain', moraleBelow: 14 }],
        penalties: [navyLaw],
        effects: [{ add: 'germany', morale: 1 }],
        fulfilled: 'has agreed with Great Britain to keep the trade of China open.',
        failed: 'has sought an agreement with Great Britain on China, and failed.'
      },
      {
        id: 'london',
        name: 'An Alliance with Great Britain',
        about: 'The great prize. London wants help, and Berlin wants a price.',
        cost: 5,
        success: 6,
        bold: true,
        closes: 1904,
        bonuses: [{ text: 'the Yangtze Agreement is signed', fulfilled: ['germany', 'yangtze'] }, unstable('britain', 'Britain’s', 7)],
        penalties: [navyLaw, entente],
        effects: [{ ally: 'Anglo-German Alliance', members: ['germany', 'britain'] }, { add: 'germany', stability: 1 }, { add: 'britain', stability: 1 }],
        fulfilled: 'has made an alliance with Great Britain!',
        failed: 'has asked Great Britain for an alliance, and failed.'
      },
      {
        id: 'railway',
        name: 'Berlin–Baghdad Railway',
        about: 'A line to the Persian Gulf, through Ottoman lands.',
        cost: 3,
        partner: { nation: 'ottoman', cost: 2 },
        morale: 1,
        bonuses: [unstable('ottoman', 'Ottoman', 4), from(1903)],
        effects: [{ ally: 'German-Ottoman Alliance', members: ['germany', 'ottoman'] }, { add: 'germany', resources: 2 }, { add: 'ottoman', resources: 1 }],
        fulfilled: 'has won the Berlin–Baghdad Railway!',
        failed: 'has asked for a railway to Baghdad, and failed.'
      },
      {
        id: 'renewal',
        name: 'Renew the Triple Alliance',
        about: 'Italy is being courted in Paris. Keep Rome and Vienna at our side.',
        cost: 1,
        opens: 1901,
        closes: 1906,
        bonuses: [from(1902), { text: 'Italy’s Stability is 4 or more', nation: 'italy', stabilityFrom: 4 }],
        effects: [{ renew: 'Triple Alliance' }, { add: 'germany', stability: 1 }, { add: 'italy', morale: 1 }],
        fulfilled: 'has renewed the Triple Alliance!',
        failed: 'has tried to renew the Triple Alliance, and failed.'
      },
      {
        id: 'venezuela',
        name: 'Blockade Venezuela',
        about: 'Caracas does not pay its debts. Send cruisers, together with the British.',
        cost: 2,
        morale: 1,
        opens: 1902,
        closes: 1904,
        peace: ['britain'],
        bonuses: [{ text: 'the Yangtze Agreement is signed', fulfilled: ['germany', 'yangtze'] }, { text: 'we are allied with Great Britain', allies: ['germany', 'britain'] }],
        effects: [{ add: 'germany', morale: 2, resources: 1 }],
        fulfilled: 'has made Venezuela pay its debts.',
        failed: 'has blockaded Venezuela, and Washington has told it to go home.'
      },
      {
        id: 'grainTreaty',
        name: 'Trade Treaty with Russia',
        about: 'Russia is busy in the Far East, and needs its western border quiet.',
        cost: 2,
        opens: 1904,
        closes: 1906,
        peace: ['russia'],
        bonuses: [unstable('russia', 'Russia’s', 5), { text: 'the Bülow Tariff is passed', law: ['germany', 'tariff'] }],
        effects: [{ add: 'germany', manpower: 2, resources: 1 }, { add: 'russia', morale: -1 }],
        fulfilled: 'has signed a trade treaty with Russia, on its own terms.',
        failed: 'has sought better terms of trade with Russia, and failed.'
      },
      {
        id: 'tangier',
        name: 'The Kaiser Lands in Tangier',
        about: 'Greet the Sultan as a free ruler, and see whether London stands by Paris.',
        cost: 3,
        morale: 2,
        against: ['france'],
        opens: 1905,
        closes: 1907,
        peace: ['france'],
        needs: [free('morocco', 'Morocco')],
        bonuses: [unstable('russia', 'Russia’s', 5), unstable('france', 'France’s', 5)],
        penalties: [entente],
        effects: [{ add: 'germany', morale: 3, resources: 1 }, { add: 'france', morale: -2, stability: -1 }],
        fulfilled: 'has humbled France over Morocco!',
        failed: 'has challenged France over Morocco, and stood alone.'
      },
      {
        id: 'bjorko',
        name: 'The Treaty of Björkö',
        about: 'Two Emperors on a yacht, and a paper that their ministers have not seen.',
        cost: 4,
        success: 5,
        bold: true,
        opens: 1905,
        closes: 1907,
        bonuses: [unstable('russia', 'Russia’s', 4), { text: 'we have a trade treaty with Russia', fulfilled: ['germany', 'grainTreaty'] }],
        penalties: [{ text: 'Bosnia has been annexed', fulfilled: ['austria', 'bosnia'] }],
        effects: [{ ally: 'Treaty of Björkö', members: ['germany', 'russia'] }, { add: 'germany', stability: 1 }, { add: 'france', morale: -1 }],
        fulfilled: 'has made an alliance with Russia, at Björkö!',
        failed: 'has won over the Tsar at Björkö, and then his ministers tore it up.'
      },
      {
        id: 'northSea',
        name: 'North Sea and Baltic Agreements',
        about: 'Everybody around the two seas promises to leave the coasts as they are.',
        cost: 2,
        opens: 1907,
        closes: 1909,
        peace: ['britain', 'denmark', 'sweden'],
        bonuses: [from(1908), { text: 'our Stability is 6 or more', nation: 'germany', stabilityFrom: 6 }],
        effects: [{ add: 'germany', stability: 1 }, { add: 'denmark', stability: 1 }, { add: 'sweden', stability: 1 }],
        fulfilled: 'has settled the coasts of the North Sea and the Baltic.',
        failed: 'has sought an agreement on the North Sea, and failed.'
      },
      {
        id: 'nibelungen',
        name: 'Stand by Vienna over Bosnia',
        about: 'Tell St. Petersburg to accept it, yes or no. In shining armor.',
        cost: 3,
        morale: 1,
        against: ['russia', 'serbia'],
        closes: 1914,
        peace: ['russia'],
        needs: [{ text: 'Austria-Hungary has annexed Bosnia', fulfilled: ['austria', 'bosnia'] }, viennaAllied],
        bonuses: [unstable('russia', 'Russia’s', 5), { text: 'the Triple Alliance has been renewed', fulfilled: ['germany', 'renewal'] }],
        effects: [{ add: 'germany', morale: 2 }, { add: 'austria', stability: 1 }, { add: 'russia', morale: -2 }],
        fulfilled: 'has made Russia accept the annexation of Bosnia!',
        failed: 'has threatened Russia over Bosnia, and was not heard.'
      },
      {
        id: 'navalPact',
        name: 'A Naval Agreement with Great Britain',
        about: 'Fewer battleships, for a promise to stay out of a war on the continent.',
        cost: 4,
        success: 6,
        opens: 1909,
        closes: 1913,
        peace: ['britain'],
        bonuses: [from(1912), { text: 'the Imperial Finance Reform is passed', law: ['germany', 'finance'] }, { text: 'we are allied with Great Britain', allies: ['germany', 'britain'] }],
        penalties: [navyLaw, entente],
        effects: [{ add: 'germany', stability: 1, industry: 1 }, { add: 'britain', stability: 1 }],
        fulfilled: 'has ended the naval race with Great Britain!',
        failed: 'has talked with Great Britain about battleships, and failed.'
      },
      {
        id: 'potsdam',
        name: 'The Potsdam Agreement',
        about: 'Russia lets the railway be, and we leave it the north of Persia.',
        cost: 3,
        opens: 1910,
        closes: 1912,
        peace: ['russia'],
        bonuses: [{ text: 'we have won the Berlin–Baghdad Railway', fulfilled: ['germany', 'railway'] }, unstable('russia', 'Russia’s', 5)],
        penalties: [{ text: 'we made Russia give way over Bosnia', fulfilled: ['germany', 'nibelungen'] }],
        effects: [{ add: 'germany', manpower: 1, resources: 1 }, { add: 'russia', resources: 1 }, { add: 'persia', stability: -1 }],
        fulfilled: 'has come to terms with Russia at Potsdam.',
        failed: 'has met the Tsar at Potsdam, and failed to agree.'
      },
      {
        id: 'agadir',
        name: 'Send the Panther to Agadir',
        about: 'One gunboat off Morocco, and a bill for the French Congo.',
        cost: 4,
        morale: 3,
        against: ['france'],
        success: 5,
        opens: 1911,
        closes: 1912,
        peace: ['france'],
        bonuses: [unstable('france', 'France’s', 6), { text: 'France has its protectorate', fulfilled: ['france', 'morocco'] }],
        penalties: [entente],
        effects: [{ add: 'germany', morale: 4, resources: 2 }, { add: 'france', morale: -2 }],
        fulfilled: 'has won a piece of the Congo from France!',
        failed: 'has sent a gunboat to Agadir, and London has spoken of war.'
      },
      {
        id: 'renewalAgain',
        name: 'Renew the Triple Alliance Once More',
        about: 'Rome listens to everybody by now.',
        cost: 2,
        opens: 1912,
        closes: 1914,
        bonuses: [{ text: 'we renewed it the last time', fulfilled: ['germany', 'renewal'] }, { text: 'Italy’s Stability is 4 or more', nation: 'italy', stabilityFrom: 4 }],
        penalties: [{ text: 'Italy has Libya already', fulfilled: ['italy', 'libya'] }],
        effects: [{ renew: 'Triple Alliance' }, { add: 'germany', morale: 1, stability: 1 }, { add: 'austria', morale: 1 }, { add: 'italy', morale: 1 }],
        fulfilled: 'has renewed the Triple Alliance again!',
        failed: 'has tried to renew the Triple Alliance again, and failed.'
      },
      {
        id: 'mission',
        name: 'A Military Mission to Constantinople',
        about: 'General Liman von Sanders is to train the Ottoman army. Russia will be furious.',
        cost: 3,
        morale: 1,
        against: ['russia'],
        opens: 1913,
        closes: 1915,
        peace: ['ottoman'],
        bonuses: [{ text: 'we are allied with the Ottoman Empire', allies: ['germany', 'ottoman'] }, unstable('ottoman', 'Ottoman', 4)],
        effects: [{ add: 'ottoman', manpower: 3, stability: 1 }, { add: 'germany', morale: 2 }, { add: 'russia', morale: -1 }],
        fulfilled: 'has sent its generals to train the Ottoman army!',
        failed: 'has offered its generals to the Sultan, and Russia has put a stop to it.'
      },
      {
        id: 'colonies',
        name: 'Share Out the Portuguese Colonies',
        about: 'Lisbon is deep in debt. London might share Angola and Mozambique with us.',
        cost: 3,
        against: ['portugal'],
        opens: 1912,
        closes: 1914,
        peace: ['britain', 'portugal'],
        bonuses: [unstable('portugal', 'Portugal’s', 5), { text: 'we have a naval agreement with Great Britain', fulfilled: ['germany', 'navalPact'] }],
        effects: [{ add: 'germany', industry: 1, resources: 1 }, { add: 'portugal', stability: -1, morale: -1 }],
        fulfilled: 'has shared out the colonies of Portugal with Great Britain.',
        failed: 'has asked for a share of the Portuguese colonies, and failed.'
      },
      {
        id: 'blankCheck',
        name: 'The Blank Check',
        about: 'Tell Vienna that whatever it does to Serbia, we will stand behind it.',
        cost: 2,
        morale: 2,
        against: ['russia', 'serbia'],
        opens: 1914,
        closes: 1915,
        peace: ['austria', 'serbia'],
        needs: [viennaAllied],
        bonuses: [{ text: 'we stood by Vienna over Bosnia', fulfilled: ['germany', 'nibelungen'] }, unstable('austria', 'Austro-Hungarian', 5)],
        effects: [{ add: 'germany', manpower: 2 }, { add: 'austria', morale: 2, stability: 1, manpower: 1 }, { add: 'serbia', stability: -1 }],
        fulfilled: 'has promised to stand behind Austria-Hungary, whatever it does.',
        failed: 'has made promises in Vienna, and nobody there can decide.'
      },
      {
        id: 'sofia',
        name: 'Win Over Bulgaria',
        about: 'Sofia has lost Macedonia to Serbia, and wants it back.',
        cost: 3,
        opens: 1914,
        closes: 1917,
        bonuses: [from(1915), { text: 'we are allied with the Ottoman Empire', allies: ['germany', 'ottoman'] }],
        effects: [{ ally: 'German-Bulgarian Alliance', members: ['germany', 'bulgaria'] }, { add: 'germany', morale: 1 }, { add: 'bulgaria', manpower: 2 }],
        fulfilled: 'has won over Bulgaria!',
        failed: 'has courted Bulgaria, and was outbid.'
      },
      {
        id: 'mitteleuropa',
        name: 'Mitteleuropa',
        about: 'One market from the North Sea to the Carpathians, under our lead.',
        cost: 5,
        success: 5,
        opens: 1915,
        peace: ['austria'],
        needs: [viennaAllied],
        bonuses: [from(1916), unstable('austria', 'Austro-Hungarian', 4)],
        penalties: [{ text: 'our Morale is less than 10', nation: 'germany', moraleBelow: 10 }],
        effects: [{ add: 'germany', industry: 1, manpower: 1 }, { add: 'austria', industry: 1, morale: -1 }],
        fulfilled: 'has made one market of Central Europe!',
        failed: 'has proposed a customs union to Vienna, and Budapest said no.'
      },
      {
        id: 'peaceOffer',
        name: 'The Peace Offer',
        about: 'Offer to talk, before all the world. If they refuse, our people will know why they fight.',
        cost: 3,
        opens: 1914,
        needs: [{ text: 'we are at war', war: ['germany'] }],
        bonuses: [from(1916), { text: 'our Morale is less than 10', nation: 'germany', moraleBelow: 10 }],
        effects: [{ add: 'germany', morale: 3, stability: 1 }],
        fulfilled: 'has offered peace before all the world, and its people take heart.',
        failed: 'has offered peace, and it was taken for weakness.'
      },
      {
        id: 'poland',
        name: 'A Kingdom for the Poles',
        about: 'Promise them a state of their own, and ask for their sons.',
        cost: 4,
        opens: 1914,
        closes: 1918,
        needs: [russianWar],
        bonuses: [from(1916), unstable('russia', 'Russia’s', 4)],
        penalties: [{ text: 'the Poles in Prussia are at 2 Mood or less', mood: ['germany', 'prussianPoles', 2] }],
        effects: [{ add: 'germany', manpower: 3 }, { add: 'russia', stability: -1, manpower: -2 }],
        fulfilled: 'has proclaimed a Kingdom of Poland!',
        failed: 'has promised the Poles a kingdom, and few have believed it.'
      },
      {
        id: 'sealedTrain',
        name: 'A Sealed Train for Lenin',
        about: 'Send a revolutionary home from Zürich, and hope that he does his work.',
        cost: 4,
        morale: 2,
        opens: 1917,
        closes: 1919,
        needs: [russianWar],
        bonuses: [unstable('russia', 'Russia’s', 4), { text: 'Russia’s Morale is less than 8', nation: 'russia', moraleBelow: 8 }],
        effects: [{ add: 'russia', stability: -2, morale: -4 }],
        fulfilled: 'has sent Lenin home, and Petrograd is in uproar!',
        failed: 'has sent Lenin home, and he was arrested at the station.'
      },
      {
        id: 'grainTreatyAgain',
        name: 'Renew the Trade Treaty with Russia',
        about: 'It runs out after twelve years, and St. Petersburg wants better terms this time.',
        cost: 3,
        opens: 1916,
        closes: 1918,
        peace: ['russia'],
        needs: [{ text: 'we have a trade treaty with Russia', fulfilled: ['germany', 'grainTreaty'] }],
        bonuses: [unstable('russia', 'Russia’s', 5), { text: 'we came to terms at Potsdam', fulfilled: ['germany', 'potsdam'] }],
        penalties: [{ text: 'Russia’s Industrial Production is 6 or more', nation: 'russia', industryFrom: 6 }],
        effects: [{ add: 'germany', manpower: 2, morale: 1 }, { add: 'russia', resources: 1 }],
        fulfilled: 'has renewed its trade treaty with Russia.',
        failed: 'has tried to renew its trade treaty with Russia, and failed.'
      },
      {
        id: 'ukraine',
        name: 'Grain from the Ukraine',
        about: 'Kiev wants to be free of Russia. It has bread, and we have hungry cities.',
        cost: 3,
        morale: 1,
        against: ['russia'],
        opens: 1917,
        needs: [unstable('russia', 'Russia’s', 4)],
        bonuses: [from(1918), { text: 'we are at war with Russia', war: ['germany', 'russia'] }],
        effects: [{ add: 'germany', morale: 3, manpower: 1 }, { add: 'russia', resources: -2, stability: -1 }],
        fulfilled: 'has made a peace for bread with the Ukraine!',
        failed: 'has sent for grain from the Ukraine, and the barns were empty.'
      },
      {
        id: 'dutchCredit',
        name: 'A Credit from the Dutch',
        about: 'Amsterdam has gold to lend, and wants our coal.',
        cost: 2,
        opens: 1918,
        peace: ['netherlands'],
        bonuses: [{ text: 'our Stability is 6 or more', nation: 'germany', stabilityFrom: 6 }, from(1920)],
        effects: [{ add: 'germany', industry: 1 }, { add: 'netherlands', resources: 1 }],
        fulfilled: 'has borrowed from the Dutch, and pays in coal.',
        failed: 'has asked the Dutch for a credit, and failed.'
      },
      {
        // Made up: what Bismarck did in 1878, once more
        id: 'congress',
        name: 'A Congress in Berlin',
        about: 'Bismarck was the honest broker of Europe once. Invite them all again.',
        cost: 3,
        opens: 1918,
        peace: ['britain', 'france', 'russia', 'austria'],
        bonuses: [{ text: 'we stand at no war', calm: 'germany' }, { text: 'we have renewed the Triple Alliance twice', fulfilled: ['germany', 'renewalAgain'] }],
        penalties: [{ text: 'we have sent a gunboat to Agadir', fulfilled: ['germany', 'agadir'] }],
        effects: [{ add: 'germany', stability: 1, morale: 1 }, { add: 'austria', stability: 1 }, { add: 'russia', stability: 1 }],
        fulfilled: 'has brought the powers of Europe to one table in Berlin!',
        failed: 'has invited the powers to Berlin, and half of them stayed away.'
      },
      {
        id: 'league',
        name: 'A Seat in the League of Nations',
        about: 'The powers want to talk before they shoot. Do not let them do it without us.',
        cost: 4,
        success: 5,
        opens: 1919,
        needs: [{ text: 'we are at peace', calm: 'germany' }],
        bonuses: [from(1920), { text: 'we have a naval agreement with Great Britain', fulfilled: ['germany', 'navalPact'] }, { text: 'our Stability is 6 or more', nation: 'germany', stabilityFrom: 6 }],
        penalties: [entente],
        effects: [{ add: 'germany', stability: 2, morale: 1 }],
        fulfilled: 'has taken its seat in the League of Nations!',
        failed: 'has asked for a seat in the League of Nations, and was told to wait.'
      },
      {
        id: 'newRussia',
        name: 'An Understanding with the New Russia',
        about: 'Nobody else talks to them. They need machines, and we need everything else.',
        cost: 3,
        opens: 1919,
        peace: ['russia'],
        needs: [unstable('russia', 'Russia’s', 4)],
        bonuses: [{ text: 'we sent Lenin home', fulfilled: ['germany', 'sealedTrain'] }, from(1920)],
        effects: [{ add: 'germany', industry: 1, manpower: 2 }, { add: 'russia', stability: 1, industry: 1 }],
        fulfilled: 'has come to an understanding with the new Russia.',
        failed: 'has sent envoys to the new Russia, and they came home with pamphlets.'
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
        penalties: [{ text: 'Germany and Great Britain are allied', allies: ['germany', 'britain'] }],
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
        id: 'railway',
        name: 'Berlin–Baghdad Railway',
        about: 'German rails and German loans, to tie Baghdad to Constantinople.',
        cost: 3,
        partner: { nation: 'germany', cost: 2 },
        morale: 1,
        bonuses: [{ text: 'Germany’s Industrial Production is 6 or more', nation: 'germany', industryFrom: 6 }, from(1903)],
        penalties: [indebted],
        effects: [{ ally: 'German-Ottoman Alliance', members: ['germany', 'ottoman'] }, { add: 'germany', resources: 2 }, { add: 'ottoman', resources: 1 }],
        fulfilled: 'has won the Berlin–Baghdad Railway!',
        failed: 'has offered a railway to Baghdad to the Germans, and failed.'
      },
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

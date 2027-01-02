/*
 * What each nation was like in 1900. Population is from rough figures of the time, without
 * colonies overseas. The other numbers are judgements, made for the game.
 *
 * morale      0 to 20: how willing its people are to fight and bear hardship
 * stability   1 to 8, named in `stabilities` below
 * industry    2 to 20: industrial production. Nobody starts above 7
 * resources   0 to 20: coal, iron, oil, timber, cotton
 * manpower    0 to 20: how many could be called to arms
 */
(() => {
  const row = (government, population, morale, stability, industry, resources, manpower) =>
    ({ government, population, morale, stability, industry, resources, manpower });

  // From 1 to 8
  window.CONTENT.stabilities = ['Collapsing', 'In Revolt', 'Unruly', 'Shaky', 'Uneasy', 'Steady', 'Strong', 'Rock Solid'];

  window.CONTENT.statistics = {
    //            government                                 millions  morale  stability  industry  resources  manpower
    britain:     row('Parliamentary Monarchy',             41.2,     14,         7,        7,        14,        8),
    france:      row('Parliamentary Republic',             38.9,     11,         5,        5,         9,       11),
    germany:     row('Federal Monarchy',                   56.4,     16,         6,        6,        13,       14),
    austria:     row('Dual Monarchy',                        47,     10,         4,        4,        10,       12),
    russia:      row('Absolute Monarchy',                   133,     11,         4,        4,        18,       20),
    italy:       row('Parliamentary Monarchy',             32.5,      8,         4,        3,         3,        9),
    ottoman:     row('Absolute Monarchy',                    25,      9,         3,        2,         8,        9),
    spain:       row('Parliamentary Monarchy',             18.6,      5,         4,        3,         9,        6),
    portugal:    row('Parliamentary Monarchy',              5.4,      8,         4,        2,         3,        2),
    belgium:     row('Parliamentary Monarchy',              6.7,     12,         6,        4,         5,        3),
    netherlands: row('Parliamentary Monarchy',              5.1,     13,         7,        3,         2,        2),
    luxembourg:  row('Parliamentary Monarchy',              0.2,     12,         7,        2,         4,        0),
    switzerland: row('Federal Republic',                    3.3,     15,         8,        3,         1,        3),
    denmark:     row('Constitutional Monarchy',             2.4,     11,         7,        2,         1,        2),
    sweden:      row('Two Kingdoms under One King',         7.4,     12,         6,        3,         9,        3),
    romania:     row('Constitutional Monarchy',               6,     12,         5,        2,         6,        4),
    serbia:      row('Authoritarian Monarchy',              2.5,      8,         3,        2,         3,        3),
    montenegro:  row('Absolute Monarchy',                   0.2,     16,         6,        2,         1,        1),
    bulgaria:    row('Constitutional Monarchy',             3.7,     12,         4,        2,         3,        3),
    greece:      row('Parliamentary Monarchy',              2.4,      5,         4,        2,         3,        2),
    crete:       row('Self-Governing State',                0.3,     13,         4,        2,         1,        0),
    algeria:     row('French Colony',                       4.7,      6,         5,        2,         5,        2),
    tunisia:     row('French Protectorate',                 1.8,      7,         6,        2,         3,        1),
    egypt:       row('Khedivate under British Occupation',    10,      7,         5,        2,         4,        2),
    morocco:     row('Absolute Monarchy',                     5,      9,         3,        2,         4,        3),
    persia:      row('Absolute Monarchy',                    10,      6,         3,        2,         4,        3),
    kuwait:      row('Sheikhdom under British Protection',  0.05,     11,         5,        2,         0,        0)
  };
})();

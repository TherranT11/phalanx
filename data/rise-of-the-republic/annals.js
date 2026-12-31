/*
 * One event a year, from 300 BC. They happen to Rome, whichever side is played.
 *   trigger      the season and year it is due
 *   check        what must be so for it to happen at all: CHECKS in game/year-events.js
 *   effect       what the player is told it does. What it does is EVENTS in that file, under the
 *                same id, and the numbers are in rules/annals.js
 * A law goes before the Senate. `rates` and `cost` are as for the bills in senate.js,
 * `backers` is the office whose holders speak for it, and `passed` and `failed` are what follows:
 *   seats: [from, to, how many], morale, mood: [party, change], unrest: [province, change], colony: a city
 */
(() => {
  const events = [
    {
      id: 'lex_ogulnia', trigger: { season: 'Spring', year: -300 }, title: 'Lex Valeria & Lex Ogulnia', type: 'LAW PROPOSAL', check: 'always',
      description: 'Tribunes move to open the augurships and pontificates to Plebeians while reinforcing appeal rights, testing whether the Patrician bloc holds the Curia.',
      effect: 'The Senate must vote on it this season, and it needs 51 Aye. If it passes, 2 seats go from the Patricians to the Plebeians, Morale rises by 1, and 1 fewer Traditionalist favors any bill. If it fails, Latium gains 1 Unrest, and 1 seat goes from the Plebeians to the Patricians.'
    },
    {
      id: 'senones_raid', trigger: { season: 'Winter', year: -299 }, title: 'Senones Raid Latium', type: 'CONFLICT', check: 'senones_exist',
      description: 'Warbands under Britomaris slip out of the hills toward the heartland, looking to burn granaries before the legions can muster.',
      effect: 'Their army makes for the closest Roman city. If it is still there when a turn ends, that province gains 1 Unrest, cannot be taxed for a year, loses its next harvest, and its Assets may be destroyed. Then it goes home, and relations fall by 1.'
    },
    {
      id: 'samnite_war', trigger: { season: 'Spring', year: -298 }, title: 'Third Samnite War', type: 'ADVERSARY', check: 'samnites_exist',
      description: 'Gellius Egnatius rallies the Samnite confederacy across Campania and Daunia, turning border friction into an existential struggle for central Italy.',
      effect: 'You are at War with the Samnites until an army of yours stands in Bovianum, with none of theirs left in Samnium. That brings 4D6 Wealth. Until then they may raise more legions each turn.'
    },
    {
      id: 'etruscan_coalition', trigger: { season: 'Summer', year: -297 }, title: 'Etruscan Coalition Moves', type: 'CONFLICT', check: 'etruscans_exist_and_hostile',
      description: 'Sensing Roman armies tied down in the south, Vel Saties mobilizes Etruscan levies along the northern border.',
      effect: 'A raiding force comes one province closer to Rome each turn, until it is beaten or bought off. If it reaches Rome, you lose 2 Morale, and Latium gains 1 Unrest.'
    },
    {
      id: 'prodigies', trigger: { season: 'Autumn', year: -296 }, title: 'Prodigies at the Tiber', type: 'OMEN', check: 'always',
      description: 'Boatmen report blood-tinted mist on the river and restless cattle near the Forum; the Senate debates whether to consult the Sibylline Books.',
      effect: 'You lose 1 Morale. Rites of expiation win it back, and 1 more. Without them, your next attack is made with 1 less Strength.'
    },
    {
      id: 'sentinum', trigger: { season: 'Spring', year: -295 }, title: 'Sentinum Coalition Clash', type: 'CONFLICT', check: 'samnites_exist',
      description: 'Rival peoples converge in a single desperate gamble to break Roman hegemony in one campaign season.',
      effect: 'A coalition army gathers at Sentinum and marches on your nearest army. Samnites, Etruscans, Umbrians and Senones each add 5 Strength to it. Beating it brings 2 Morale, and halves Unrest in your provinces near them.'
    },
    {
      id: 'umbrian_truce', trigger: { season: 'Winter', year: -294 }, title: 'Umbrian Truce Pressure', type: 'CONFLICT', check: 'umbrians_exist',
      description: 'Volsus Propertius offers a costly pause in hostilities: either genuine breathing room for the legions, or a stall while others rearm.',
      effect: 'Pay 12 Wealth to keep the Umbrians Neutral for a year, or refuse: relations fall by 1, and there is a skirmish in Marsica.'
    },
    {
      id: 'aquilonia', trigger: { season: 'Summer', year: -293 }, title: 'Aquilonia Breakthrough', type: 'CONFLICT', check: 'samnite_war_active',
      description: 'Roman heavy infantry punches through the Samnite Linen Legion at Aquilonia, shattering their primary field reserve.',
      effect: 'For a year your armies have 3 more Strength against the Samnites. Unrest falls by 1 in Campania and Daunia.'
    },
    {
      id: 'plague', trigger: { season: 'Autumn', year: -292 }, title: 'Plague in Rome', type: 'OMEN', check: 'always',
      description: 'Fever sweeps the tenements and military camps, straining grain distribution and thinning available recruits.',
      effect: 'You lose 5 Morale, and Latium gains 2 Unrest. For a year, raising a legion or training cohorts costs 5 more Wealth. Each province loses 1D6 grain, less 1D3 if it has a working farm.'
    },
    {
      id: 'venusia', trigger: { season: 'Spring', year: -291 }, title: 'Venusia Colony Charter', type: 'LAW PROPOSAL', check: 'daunia_held',
      description: 'Magistrates propose planting a massive Latin military colony at Venusia to lock down southern supply routes permanently.',
      effect: 'The Senate must vote on it this season. It needs 51 Aye, and 20 Wealth in the treasury. If it passes, a colony at Venusia lowers Unrest in Daunia and Campania by 1 each year, and stops one raid on them a year. If it fails, 1 seat goes from the Patricians to the Traditionalists.'
    }
  ];

  const laws = [
    {
      id: 'lex_ogulnia', law: true, title: 'Lex Valeria & Lex Ogulnia', cost: 0, unrest: 0, backers: 'tribune', salt: 7,
      about: 'Opens the augurships and pontificates to Plebeians, and strengthens the right of appeal.',
      rates: { patricians: [0.36, 0.2], trad: [0.65, 0.15], plebeians: [1, 0] },
      passed: { seats: ['patricians', 'plebeians', 2], morale: 1, mood: ['trad', -1] },
      failed: { unrest: ['Latium', 1], seats: ['plebeians', 'patricians', 1] }
    },
    {
      id: 'venusia', law: true, title: 'Venusia Colony Charter', cost: 20, unrest: 0, backers: 'emperor', salt: 8,
      about: 'Settles a Latin colony at Venusia, to hold the roads of the south.',
      rates: { patricians: [0.44, 0.2], trad: [0.35, 0.25], plebeians: [0.8, 0.2] },
      passed: { colony: 'Venusia' },
      failed: { seats: ['patricians', 'trad', 1] }
    }
  ];

  window.EMPIRE_CONTENT['rise-of-the-republic'].annals = { power: 'rome', events, laws };
})();

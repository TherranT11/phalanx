/*
 * One event a year, from 300 BC. They happen to Rome, whichever side is played.
 *   trigger      the season and year it is due
 *   check        what must be so for it to happen at all: CHECKS in game/year-events.js
 *   effect       what the player is told it does. What it does is EVENTS in that file, under the
 *                same id, and the numbers are in rules/annals.js
 * A law goes before the Senate. `rates` and `cost` are as for the bills in senate.js,
 * `backers` is the office whose holders speak for it, and `passed` and `failed` are what follows:
 *   seats: [from, to, how many], morale, wealth, mood: [party, change], unrest: [province, change],
 *   colony: a city, watch: the province patrolled, debt: the one that suffers if the treasury is empty as
 *   the year ends, fines: estates pay more when next taxed, secession: the law returns until it passes
 * A people's id in braces in a description becomes the name of its ruler.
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
      effect: 'You are at War with the Samnites until an army of yours stands in Bovianum, with none of theirs left in Samnium. That conquers them, and brings 4D6 Wealth. Until then they may raise more legions each turn, and there is no truce: if they hold Rome for two seasons, the Republic falls.'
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
      id: 'venusia', trigger: { season: 'Spring', year: -291 }, title: 'Venusia Colony Charter', type: 'LAW PROPOSAL', check: 'south_held',
      description: 'Magistrates propose planting a massive Latin military colony at Venusia to pin down southern routes against the Samnites and Tarentines.',
      effect: 'The Senate must vote on it this season. It needs 51 Aye, and 20 Wealth in the treasury. If it passes, a colony at Venusia lowers Unrest in Daunia and Campania by 1 each year, and stops one raid on them a year. If it fails, 1 seat goes from the Patricians to the Traditionalists.'
    },
    {
      id: 'sabine_push', trigger: { season: 'Summer', year: -290 }, title: 'Picentes & Sabine Push', type: 'CONFLICT', check: 'picentes_exist',
      description: 'With Samnium reeling, Rome presses into the Apennine valleys to break Sabine autonomy and demand tribute from the Picentes.',
      effect: 'For a year your armies have 1 more Strength when they attack the Picentes, or anyone in their land or the provinces beside it. Attacking the Picentes without declaring war costs no Morale. Stand an army in Asculum with none of theirs left in Picenum, and you gain 1 Morale and 1D6 Wealth. If the year ends without that, relations with them fall by 1.'
    },
    {
      id: 'tresviri', trigger: { season: 'Spring', year: -289 }, title: 'Tresviri Capitales', type: 'LAW PROPOSAL', check: 'always',
      description: 'The growth of Rome’s tenements and wartime prisons prompts a bill establishing three minor magistrates to oversee nightly patrols and executions.',
      effect: 'The Senate must vote on it this season, and it needs 51 Aye. If it passes, the first rise of Unrest in Latium each year is 1 smaller, and 1 seat goes from the Plebeians to the Patricians. If it fails, Latium gains 1 Unrest should the treasury be empty as the year ends.'
    },
    {
      id: 'dark_skies', trigger: { season: 'Autumn', year: -288 }, title: 'Dark Skies Over Marsica', type: 'OMEN', check: 'always',
      description: 'Ash clouds and unnatural twilight drift over central Italy for three days, rattling farmers and stalling the autumn sowing.',
      effect: 'Each farm in Marsica and Latium will bring in 1 less grain at the next harvest. Public sacrifices for 10 Wealth prevent it. Without them you also lose 1 Morale.'
    },
    {
      id: 'lex_hortensia', trigger: { season: 'Spring', year: -287 }, title: 'Lex Hortensia', type: 'LAW PROPOSAL', check: 'always',
      description: 'Debt-ridden citizens secede to the Janiculum Hill, forcing the Senate to grant Plebeian Assembly decrees the full force of law over every citizen.',
      effect: 'The Senate must vote on it this season, and it needs 51 Aye. If it passes, 3 seats go from the Patricians to the Plebeians, Latium loses 1 Unrest, and 1 fewer Patrician favors any bill. If it fails, Latium gains 2 Unrest and you lose 1 Morale. The law then returns each Spring, with more senators for it each time, and that Morale comes back when it passes.'
    },
    {
      id: 'lex_aquilia', trigger: { season: 'Summer', year: -286 }, title: 'Lex Aquilia', type: 'LAW PROPOSAL', check: 'always',
      description: 'A tribune proposes codifying compensation for wrongful damage to estates, livestock, and property—a quiet bid to rein in wealthy Patrician landlords.',
      effect: 'The Senate must vote on it this season, and it needs 51 Aye. If it passes, fines bring 10 Wealth, and each estate pays 1 more Wealth the next time its province is taxed. If it fails, 1 seat goes from the Patricians to the Traditionalists.'
    },
    {
      id: 'boii_raid', trigger: { season: 'Winter', year: -285 }, title: 'Boii Probe Marsica', type: 'CONFLICT', check: 'boii_exist',
      description: 'Warbands under {boii} push south past the Apennines, testing whether Rome’s northern garrisons are paying attention.',
      effect: 'Their army makes for the closest Roman city. If it is still there when a turn ends, that province gains 1 Unrest and cannot be taxed for a year. Then it goes home, and relations fall by 1.'
    },
    {
      id: 'arretium', trigger: { season: 'Summer', year: -284 }, title: 'Arretium Ambush', type: 'CONFLICT', check: 'senones_exist',
      description: '{senones} lures a Roman relief column into a wooded ambush outside Arretium, cutting down the praetor and scattering the legion.',
      effect: 'Your northernmost army loses 1 legion, and you lose 2 Morale. The Senones are at War with you, and so are the Boii if they were hostile already.'
    },
    {
      id: 'vadimo', trigger: { season: 'Spring', year: -283 }, title: 'Lake Vadimo Reckoning', type: 'CONFLICT', check: 'gauls_hostile',
      description: 'Determined to avenge Arretium, Rome marches two consular armies north to trap the combined Gallic and Etruscan host by the waters of Lake Vadimo.',
      effect: 'A host gathers at Lake Vadimo and marches on your nearest army. Beating it brings 2D6 Wealth and 2 Morale, and moves the Etruscans 1 step toward Neutral if they are hostile. If it beats you, Latium gains 1 Unrest.'
    },
    {
      id: 'tarentine_incident', trigger: { season: 'Autumn', year: -282 }, title: 'Tarentine Naval Incident', type: 'CONFLICT', check: 'tarentines_exist',
      description: 'A Roman flotilla sails past the treaty line into the Gulf of Tarentum; {tarentini}’s galleys ram and sink half the squadron in full view of the city walls.',
      effect: 'Relations with the Tarentines fall by 2, though not below Aggressive. Demand satisfaction, and they go to War next season unless you bribe them; or stand down, and lose 2 Morale, with 1 seat going from the Traditionalists to the Patricians.'
    },
    {
      id: 'epirote_war', trigger: { season: 'Spring', year: -281 }, title: 'Epirote Intervention', type: 'ADVERSARY', check: 'epirotes_called',
      description: 'Tarentum calls across the Adriatic for aid, and {epirotae} lands in southern Italy with a disciplined phalanx and twenty war elephants.',
      effect: 'You are at War with the Epirots and the Tarentines. Destroy the Epirot army, or stand an army in Taras with none of theirs left around it, and the war ends with 5D6 Wealth. Until then the Epirot phalanx has 1 more Strength in every battle. It holds Taras until Summer, 280 BC, and then marches on you.'
    },
    {
      id: 'heraclea', trigger: { season: 'Summer', year: -280 }, title: 'Heraclea Shock', type: 'CONFLICT', check: 'epirote_war_active',
      description: 'Roman legions clash for the first time with war elephants on the banks of the Siris; horses bolt, lines buckle, and the Republic faces a new kind of war.',
      effect: 'The Epirot commander holds 2 War Elephants cards, each worth 7. If you lose a battle this turn, you lose 1 Morale, and relations with the Bruttians fall by 1.'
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
    },
    {
      id: 'tresviri', law: true, title: 'Tresviri Capitales', cost: 0, unrest: 0, backers: 'tribune', salt: 9,
      about: 'Three magistrates to keep the prisons, and to patrol the city at night.',
      rates: { patricians: [0.45, 0.2], trad: [0.5, 0.2], plebeians: [0.2, 0.2] },
      passed: { watch: 'Latium', seats: ['plebeians', 'patricians', 1] },
      failed: { debt: 'Latium' }
    },
    {
      id: 'lex_hortensia', law: true, title: 'Lex Hortensia', cost: 0, unrest: 0, backers: 'tribune', salt: 10,
      about: 'What the Plebeian Assembly decrees is to bind every citizen.',
      rates: { patricians: [0.4, 0.15], trad: [0.45, 0.15], plebeians: [1, 0] },
      passed: { seats: ['patricians', 'plebeians', 3], unrest: ['Latium', -1], mood: ['patricians', -1] },
      failed: { unrest: ['Latium', 2], morale: -1, secession: true }
    },
    {
      id: 'lex_aquilia', law: true, title: 'Lex Aquilia', cost: 0, unrest: 0, backers: 'tribune', salt: 11,
      about: 'Whoever damages another’s property is to pay for it.',
      rates: { patricians: [0.4, 0.2], trad: [0.5, 0.2], plebeians: [1, 0] },
      passed: { wealth: 10, fines: true },
      failed: { seats: ['patricians', 'trad', 1] }
    }
  ];

  window.EMPIRE_CONTENT['rise-of-the-republic'].annals = { power: 'rome', events, laws, cardNames: { 7: 'War Elephants' } };
})();

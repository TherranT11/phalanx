/*
 * The event of the year: what each costs and does. What they say is with the era, in
 * annals.js; an era without any has no `content`.
 */
(() => {
  const RULES = {
    year: 4,                 // turns that anything lasting "a year" goes on for
    backerSpeaks: 0.7,       // how likely each backer of a law is to speak for it
    // Wars no envoy can end: the Wealth for winning, whether the enemy raises more men, and where its army has landed if it came by sea
    wars: {
      samnites: { title: 'Third Samnite War', spoils: [4, 6], levies: true },
      epirotae: { title: 'Epirote War', spoils: [5, 6], base: 'Taras', hosts: 'tarentini', legions: 20, phalanx: 1, waits: 5 } // at least as many legions, which keep to their base for so many turns
    },
    levy: { dice: 6, on: 5, legions: 3 }, // the enemy in it raises 1D3 legions on this roll or more, each turn
    newHost: 8,              // legions they start it with, if their host had been destroyed
    raiders: 8,              // legions the Etruscans send
    ransom: 15,              // Wealth to send them home
    parley: { dice: 6, on: 4 }, // or the roll an envoy needs
    sack: { morale: 2, unrest: 1 }, // if they reach Rome
    omen: { morale: 1, wealth: 10, gain: 1, strength: -1 },
    ally: 5,                 // legions, and so Strength, each people adds to the coalition
    coalition: { morale: 2 }, // for beating it
    truce: 12,
    skirmish: { dice: 6, on: 4, army: 1 }, // the roll that drives them off, and what an army there adds
    breakthrough: 3,         // Strength
    plague: { morale: 5, unrest: 2, cost: 5, grain: 6, farms: 3 },
    push: { strength: 1, morale: 1, wealth: [1, 6] },
    watch: 1,                // Unrest the night patrols prevent, once a year
    dark: { wealth: 10, grain: 1, morale: 1, near: ['Marsica', 'Latium'] }, // less grain from each farm
    secession: 3,            // votes the Senate gives way by, for each year the people are gone
    fines: 1,                // Wealth more from each estate, once
    ambush: { legions: 1, morale: 2 },
    vadimo: { morale: 2, wealth: [2, 6], unrest: 1 },
    incident: { levels: 2, morale: 2 },
    elephants: { cards: [7, 7], others: 3 }, // and as many dealt from the deck
    shock: { morale: 1 },
    colony: { unrest: 1, near: ['Daunia', 'Campania'] }
  };

  const d = (sides) => 1 + Math.floor(Math.random() * sides);
  const dice = ([n, sides]) => Array.from({ length: n }, () => d(sides)).reduce((sum, r) => sum + r, 0);

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  /** The turn an event is due, in a campaign that opened in the spring of `first`. */
  const turnOf = ({ season, year }, first) => (year - first) * 4 + SEASONS.indexOf(season);

  Object.assign(window.EMPIRE_BATTLE.CARD_NAMES, window.EMPIRE_ANNALS.content?.cardNames);

  Object.assign(window.EMPIRE_ANNALS, { RULES, d, dice, turnOf, events: window.EMPIRE_ANNALS.content?.events || [], laws: window.EMPIRE_ANNALS.content?.laws || [] });
})();

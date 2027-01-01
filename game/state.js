/*
 * What every other file shares: the page's canvas, the colours, and the state
 * of the game. Loads first.
 *
 * Each file adds its functions to window.PHALANX and may use only files loaded
 * before it (see the list at the bottom of index.html). When the player gives
 * an order, the game calls changed(), and whoever needs to know listens.
 */
(() => {
  const DATA = window.EMPIRE_DATA;
  const ARMIES = window.EMPIRE_ARMIES;
  const SUPPLY = window.EMPIRE_SUPPLY;
  const UNREST = window.EMPIRE_UNREST;
  const BATTLE = window.EMPIRE_BATTLE;
  const COURT = window.EMPIRE_COURT;
  const DIPLOMACY = window.EMPIRE_DIPLOMACY;
  const PEOPLE = window.EMPIRE_CHARACTERS;
  const CAMPAIGN = DATA.campaign;
  const TRIBES = window.EMPIRE_TRIBES;
  const EVERYONE = [...CAMPAIGN.powers, ...TRIBES];

  const { ERAS, era: ERA, eraInAddress } = window.EMPIRE_ERAS;

  const $ = (id) => document.getElementById(id);
  const canvas = $('map');
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INK = '#2a2118';
  const SEA = '#3a6472';
  const TONES = {
    west: { fill: 'rgba(172, 34, 32, 0.58)', line: '#6e120d', swatch: '#a24538', banner: '#8f2a20' },
    east: { fill: 'rgba(106, 48, 140, 0.5)', line: '#431b5a', swatch: '#7d5682', banner: '#65397a' },
    parthia: { fill: 'rgba(246, 128, 172, 0.62)', line: '#8a2148', swatch: '#e08cab', banner: '#b23a66' },
    rebels: { banner: '#2f3a2c' }
  };
  // An era with many nations gives each a colour of its own
  for (const { id, colour } of CAMPAIGN.powers.filter((p) => p.colour)) TONES[id] = { fill: colour + 'b8', line: '#33261a', swatch: colour, banner: colour };
  for (const { id, colour } of TRIBES) TONES[id] = { fill: colour + '8c', line: '#3a2c1c', swatch: colour, banner: colour };

  // Height of the campaign's top bar, which covers part of the map.
  const TOP_BAR = 56;

  const game = {
    screen: 'home', // 'home', 'eras', 'chooser' or 'campaign'
    tab: 'map',
    player: null, // the power being played, once chosen
    you: undefined, // the id of the character being played; see game/household.js
    turn: 0, // seasons since the campaign began
    armies: [],
    characters: [],
    treasury: {}, // Wealth, by power
    couriers: [], // riding from an emperor with news of a title
    musters: [], // legions being raised
    skims: [], // taxes governors have kept for themselves; the player is never told
    requests: [], // for the player's governors to answer
    relations: {}, // see game/relations.js; petitions are in game/settling.js
    petitions: [],
    diplomacyLog: [],
    assets: [], // see game/assets.js
    events: [], // see game/events.js
    candidates: [], // see game/elections.js
    desertion: null, // someone about to desert: { who, then }; see game/service.js
    births: [], // children for the player to name; see game/births.js
    familyNames: {}, // of everyone born since the campaign began, living or not, by id
    senates: {}, // see game/senate.js
    sides: null, // each faction's morale, and the cards settlers have brought it
    conquered: {}, // peoples who have lost a war for good, who is besieging the capital,
    siege: null, // and who took it, which ends the game; see game/wars.js
    fallen: null,
    battle: null, // the battle being fought, which pauses the turn
    view: 'factions', // what the map's colours mean, or 'relations'; see map/tones.js
    marching: null, // marches being played: { t, lasts, then }, `t` from 0 to 1; see ui/turn.js
    carting: null, // animation of the harvest going to store
    needsDraw: true
  };

  // What is selected, and what is under the pointer: at most one thing each.
  // To make a new kind of thing clickable, start by adding it here.
  const NOTHING = { city: null, province: null, army: null, farm: null, character: null };
  const picked = { ...NOTHING };
  const hovered = { ...NOTHING };

  const person = (id) => game.characters.find((c) => c.id === id) || null;
  const armyById = (id) => game.armies.find((a) => a.id === id) || null;

  /** Every order given or under way: queued, with a courier, or being mustered. */
  const pending = () => [
    ...game.characters.flatMap((c) => c.orders), ...game.couriers.filter((k) => !k.arrived).map((k) => k.order),
    ...game.musters
  ];

  const redraw = () => { game.needsDraw = true; };

  const listeners = [];
  const onChange = (listener) => listeners.push(listener);

  /**
   * Call after anything in the campaign changes. `problem` says why an order was
   * refused; `notice` is a list of lines to show over the map.
   */
  function changed({ problem, notice } = {}) {
    for (const listener of listeners) listener({ problem, notice });
    redraw();
  }

  function holderName(power) {
    if (!power) return 'Unclaimed land';
    const { by } = game.conquered[power.id] || {};
    if (by) return holderName(CAMPAIGN.powers.find((p) => p.id === by)) + ', by conquest';
    return power.name + (power === game.player ? ' (yours)' : '');
  }

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  /** 395 is '395 AD', -300 is '300 BC', and 1789 is just that. There was no year 0. */
  function yearName(first, since) {
    const year = first + since;
    if (year >= 1000) return String(year);
    return year < 0 ? -year + ' BC' : (first < 0 ? year + 1 : year) + ' AD';
  }
  const dateOf = (t, first = CAMPAIGN.year) => SEASONS[t % 4] + ', ' + yearName(first, Math.floor(t / 4));
  const isSummer = () => game.turn % 4 === 1;

  function make(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  window.PHALANX = {
    DATA, ERAS, ERA, eraInAddress, ARMIES, SUPPLY, UNREST, BATTLE, COURT, DIPLOMACY, PEOPLE, CAMPAIGN, TRIBES, EVERYONE, $, canvas, ctx, reducedMotion, INK, SEA,
    TONES, TOP_BAR, game, NOTHING, picked, hovered, redraw, onChange, changed, holderName, make,
    dateOf, isSummer, person, armyById, pending
  };
})();

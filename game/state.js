/*
 * What every other file shares: the name of the game, the page's canvas, the colours,
 * and the state of the campaign. Loads first after the content in data/.
 *
 * Each file adds its functions to window.GAME, and may use only files loaded before it
 * (see the list at the bottom of index.html).
 */
(() => {
  const CONTENT = window.CONTENT;
  const TITLE = 'Crowns and Cannon'; // also in index.html, where it is shown

  const $ = (id) => document.getElementById(id);
  const canvas = $('map');
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INK = '#2a2118';
  const SEA = '#3a6472';
  const TOP_BAR = 56; // height of the bar over the map, as in styles.css

  const game = {
    screen: 'home', // 'home', 'nations', 'people' or 'map'
    nation: null, // the nation chosen, once one is
    you: null, // the person being played, once on the map
    turn: 0, // seasons since the spring of 1789
    begun: false, // whether the player has read how things stand, and pressed OK
    unsaved: false, // whether anything has happened since the last save
    life: null, // what you own, owe and have done: see game/actions.js
    reading: null, // the person whose character tab is open
    acting: false, // whether the actions tab is open
    dealing: false, // whether the diplomacy tab is open
    needsDraw: true
  };

  // What is selected, and what is under the pointer: at most one thing each.
  const NOTHING = { army: null, asset: null, city: null, province: null, nation: null };
  const picked = { ...NOTHING };
  const hovered = { ...NOTHING };

  // What the map shows: the buttons above it turn each on and off
  const layers = { assets: true, armies: true, unrest: false };

  const redraw = () => { game.needsDraw = true; };

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
  const dateOf = (turn) => SEASONS[turn % 4] + ', ' + (1789 + Math.floor(turn / 4));

  const many = (n) => n.toLocaleString('en-US');
  /** 'A, B and C'. */
  const list = (items) => (items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0] || '');

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  window.GAME = {
    CONTENT, TITLE, $, canvas, ctx, reducedMotion, INK, SEA, TOP_BAR, game, NOTHING, picked, hovered, layers, redraw, dateOf, many, list, make
  };
})();

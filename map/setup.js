/*
 * What every other file shares: the page's canvas and its colours.
 * Loads first after the content in data/.
 *
 * Each file adds its functions to window.GAME, and may use only files loaded before it
 * (see the list at the bottom of index.html).
 */
(() => {
  const canvas = document.getElementById('map');

  const screen = { needsDraw: true };

  window.GAME = {
    CONTENT: window.CONTENT,
    canvas,
    ctx: canvas.getContext('2d'),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    INK: '#2a2118',
    SEA: '#3a6472',
    screen,
    redraw: () => { screen.needsDraw = true; }
  };
})();

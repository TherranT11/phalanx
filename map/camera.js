/*
 * The camera: which part of the world is on screen, and how it moves.
 * `cam` is the middle of the view in world units; `viewport` is the window's size.
 */
(() => {
  const { reducedMotion, redraw, WORLD, REACH, OPENING } = window.GAME;

  const cam = { x: 0, y: 0, scale: 1 };
  const viewport = { w: 0, h: 0, dpr: 1 };
  let flight = null; // the camera on its way somewhere
  const stopFlight = () => { flight = null; };

  // How much wider than WORLD the map data safely reaches.
  const MARGIN = 1.15;

  const fitScale = () =>
    Math.min(viewport.w / (WORLD.x1 - WORLD.x0), viewport.h / (WORLD.y1 - WORLD.y0));
  // On extremely wide windows, crop rather than run past the edge of the map data.
  const minScale = () => Math.max(fitScale(), viewport.w / ((WORLD.x1 - WORLD.x0) * MARGIN));
  const maxScale = () => minScale() * 11;

  function wholeMap() {
    const scale = minScale();
    return { x: (WORLD.x0 + WORLD.x1) / 2, y: (WORLD.y0 + WORLD.y1) / 2, scale };
  }

  function openingView() {
    const scale = Math.max(viewport.w / (OPENING.x1 - OPENING.x0), viewport.h / (OPENING.y1 - OPENING.y0));
    return { x: (OPENING.x0 + OPENING.x1) / 2, y: (OPENING.y0 + OPENING.y1) / 2, scale };
  }

  function clampCamera() {
    cam.scale = Math.max(minScale(), Math.min(maxScale(), cam.scale));
    const edge = cam.scale > minScale() * 1.1 ? REACH : WORLD;
    const clampAxis = (v, lo, hi, half) =>
      (hi - lo <= half * 2 ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v)));
    cam.x = clampAxis(cam.x, WORLD.x0, edge.x1, viewport.w / 2 / cam.scale);
    cam.y = clampAxis(cam.y, edge.y0, WORLD.y1, viewport.h / 2 / cam.scale);
    redraw();
  }

  const toScreen = (p) => ({
    x: (p.x - cam.x) * cam.scale + viewport.w / 2,
    y: (p.y - cam.y) * cam.scale + viewport.h / 2
  });

  const toWorld = (sx, sy) => ({
    x: (sx - viewport.w / 2) / cam.scale + cam.x,
    y: (sy - viewport.h / 2) / cam.scale + cam.y
  });

  function zoomAt(sx, sy, factor) {
    stopFlight();
    const wx = (sx - viewport.w / 2) / cam.scale + cam.x;
    const wy = (sy - viewport.h / 2) / cam.scale + cam.y;
    cam.scale = Math.max(minScale(), Math.min(maxScale(), cam.scale * factor));
    cam.x = wx - (sx - viewport.w / 2) / cam.scale;
    cam.y = wy - (sy - viewport.h / 2) / cam.scale;
    clampCamera();
  }

  function flyTo(target, seconds) {
    if (reducedMotion) {
      Object.assign(cam, target);
      clampCamera();
      return;
    }
    flight = { from: { ...cam }, to: target, t: 0, seconds };
  }

  // --- Movement --------------------------------------------------------------

  const keys = new Set();

  const PAN_KEYS = {
    w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1],
    a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0]
  };

  /** Follow a flight, or the arrow keys. */
  function moveCamera(dt) {
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.seconds);
      const e = flight.t * flight.t * (3 - 2 * flight.t);
      const { from, to } = flight;
      cam.scale = from.scale * Math.pow(to.scale / from.scale, e);
      cam.x = from.x + (to.x - from.x) * e;
      cam.y = from.y + (to.y - from.y) * e;
      if (flight.t >= 1) stopFlight();
      clampCamera();
    }
    let dx = 0;
    let dy = 0;
    for (const k of keys) {
      dx += PAN_KEYS[k][0];
      dy += PAN_KEYS[k][1];
    }
    if (dx || dy) {
      stopFlight();
      cam.x += (dx * 700 * dt) / cam.scale;
      cam.y += (dy * 700 * dt) / cam.scale;
      clampCamera();
    }
  }

  Object.assign(window.GAME, {
    cam, viewport, stopFlight, MARGIN, minScale, wholeMap, openingView, clampCamera, toScreen,
    toWorld, zoomAt, flyTo, keys, PAN_KEYS, moveCamera
  });
})();

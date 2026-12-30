/*
 * The camera: which part of the world is on screen, and how it moves.
 * `cam` is the middle of the view in world units; `viewport` is the window's size.
 */
(() => {
  const { DATA, reducedMotion, TOP_BAR, redraw, project, powerAt, WORLD } = window.PHALANX;

  const cam = { x: 0, y: 0, scale: 1 };
  const viewport = { w: 0, h: 0, dpr: 1 };
  let flight = null; // the camera on its way somewhere
  const stopFlight = () => { flight = null; };

  // How much wider than WORLD the map data safely reaches.
  const MARGIN = 1.18;

  const fitScale = () =>
    Math.min(viewport.w / (WORLD.x1 - WORLD.x0), (viewport.h - TOP_BAR) / (WORLD.y1 - WORLD.y0));
  // On extremely wide windows, crop rather than run past the edge of the map data.
  const minScale = () => Math.max(fitScale(), viewport.w / ((WORLD.x1 - WORLD.x0) * MARGIN));
  const maxScale = () => minScale() * 9;

  function wholeEmpire() {
    const scale = minScale();
    return { x: (WORLD.x0 + WORLD.x1) / 2, y: (WORLD.y0 + WORLD.y1) / 2 - TOP_BAR / 2 / scale, scale };
  }

  /** The closest view that holds every city of a power. */
  function viewOf(power) {
    const own = DATA.cities.filter((c) => powerAt(c.lon, c.lat) === power);
    const xs = own.map((c) => c.x);
    const ys = own.map((c) => c.y);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const scale = Math.min((viewport.w - 160) / (x1 - x0), (viewport.h - TOP_BAR - 160) / (y1 - y0));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - TOP_BAR / 2 / scale, scale };
  }

  function clampCamera() {
    cam.scale = Math.max(minScale(), Math.min(maxScale(), cam.scale));
    const clampAxis = (v, lo, hi, half) =>
      (hi - lo <= half * 2 ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v)));
    cam.x = clampAxis(cam.x, WORLD.x0, WORLD.x1, viewport.w / 2 / cam.scale);
    cam.y = clampAxis(cam.y, WORLD.y0 - TOP_BAR / cam.scale, WORLD.y1, viewport.h / 2 / cam.scale);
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

  let homeTime = 0;

  // The home screen looks down on the Mediterranean and drifts slowly.
  function homeView() {
    const a = homeTime * 0.05;
    const p = project(15 + Math.sin(a) * 9, 41 + Math.sin(a * 0.7) * 2.5);
    return { x: p.x, y: p.y, scale: minScale() * 1.9 };
  }

  function driftHome(dt) {
    if (reducedMotion) return;
    homeTime += dt;
    Object.assign(cam, homeView());
    clampCamera();
  }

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

  Object.assign(window.PHALANX, {
    cam, viewport, stopFlight, MARGIN, minScale, wholeEmpire, viewOf, clampCamera, toScreen,
    toWorld, zoomAt, flyTo, keys, PAN_KEYS, homeView, driftHome, moveCamera
  });
})();

/*
 * Mouse and keyboard on the map: hovering, selecting, dragging and zooming.
 */
(() => {
  const {
    canvas, game, NOTHING, picked, hovered, redraw, cities, provinceAt, cam, viewport, stopFlight,
    clampCamera, toScreen, toWorld, zoomAt, keys, PAN_KEYS, cityShown, assetAt, revoltAt, armyAt, select, aiming, aimAt, stopAiming, fillActions
  } = window.GAME;

  function setHovered(target = {}) {
    const next = { ...NOTHING, ...target };
    if (Object.keys(NOTHING).every((kind) => next[kind] === hovered[kind])) return;
    Object.assign(hovered, next);
    canvas.classList.toggle('over-target', Object.values(next).some(Boolean));
    redraw();
  }

  function cityAt(sx, sy) {
    let best = null;
    let bestD = 14;
    for (const city of cities) {
      if (!cityShown(city)) continue;
      const p = toScreen(city);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < bestD) {
        bestD = d;
        best = city;
      }
    }
    return best;
  }

  /** What is under the pointer: an asset first, then an army, rebels, then a city, then a province. */
  function targetAt(sx, sy) {
    const asset = assetAt(sx, sy);
    if (asset) return { asset };
    const army = armyAt(sx, sy);
    if (army) return { army };
    const risen = revoltAt(sx, sy);
    if (risen) return { province: risen };
    const city = cityAt(sx, sy);
    return city ? { city } : { province: provinceAt(toWorld(sx, sy)) };
  }

  let drag = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (game.screen !== 'map' || e.button > 1) return;
    e.preventDefault();
    stopFlight();
    drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (game.screen !== 'map') return;
    if (!drag) {
      setHovered(targetAt(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
    cam.x -= dx / cam.scale;
    cam.y -= dy / cam.scale;
    clampCamera();
  });

  const endDrag = (e) => {
    if (!drag) return;
    const wasClick = e.type === 'pointerup' && drag.moved < 5 && drag.button === 0;
    drag = null;
    canvas.classList.remove('dragging');
    if (!wasClick || game.screen !== 'map') return;
    if (aiming()) aimAt(toWorld(e.clientX, e.clientY));
    else select(targetAt(e.clientX, e.clientY));
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHovered(); });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (game.screen !== 'map') return;
    const pixels = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-150, Math.min(150, pixels)) * 0.0016));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (game.screen !== 'map' || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (PAN_KEYS[key]) keys.add(key);
    else if (key === '+' || key === '=') zoomAt(viewport.w / 2, viewport.h / 2, 1.25);
    else if (key === '-') zoomAt(viewport.w / 2, viewport.h / 2, 1 / 1.25);
    else if (key === 'escape' && aiming()) {
      stopAiming();
      fillActions();
    } else if (key === 'escape' && Object.values(picked).some(Boolean)) select();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  Object.assign(window.GAME, { setHovered });
})();

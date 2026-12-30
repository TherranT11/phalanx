/*
 * Mouse and keyboard on the map: hovering, selecting, dragging, zooming, orders.
 */
(() => {
  const {
    DATA, canvas, game, NOTHING, picked, hovered, redraw, provinceAt, orderMarch, orderTravel,
    cam, viewport, stopFlight, clampCamera, toScreen, toWorld, zoomAt, keys, PAN_KEYS, armiesAt, rebelsBeside,
    charactersAt, farmAt, cityShown, select
  } = window.PHALANX;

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
    for (const city of DATA.cities) {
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

  /** Everyone standing under the pointer, front first. */
  const peopleAt = (sx, sy) => [
    ...charactersAt(sx, sy).map((c) => ({ character: c })),
    ...armiesAt(sx, sy).map((a) => ({ army: a }))
  ];

  /** What is under the pointer: a character or army first, then a city, a farm, or a province. */
  function targetAt(sx, sy) {
    const stack = peopleAt(sx, sy);
    if (stack.length) return stack[0];
    const city = cityAt(sx, sy);
    if (city) return { city };
    const f = farmAt(sx, sy);
    if (f) return { farm: f };
    return { province: provinceAt(toWorld(sx, sy)) };
  }

  let drag = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (game.screen !== 'campaign' || e.button > 1 || e.ctrlKey) return; // Ctrl+click is a right-click on a Mac
    e.preventDefault();
    stopFlight();
    drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (game.screen !== 'campaign') return;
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
    if (!wasClick) return;
    // Clicking again where several overlap picks the next one behind.
    const stack = peopleAt(e.clientX, e.clientY);
    const current = stack.findIndex((s) =>
      (s.army ? s.army === picked.army : s.character === picked.character));
    if (stack.length) select(stack[(current + 1) % stack.length]);
    else select(targetAt(e.clientX, e.clientY));
  };
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (game.screen !== 'campaign' || drag) return;
    const p = toWorld(e.clientX, e.clientY);
    if (picked.character) {
      const army = armiesAt(e.clientX, e.clientY).find((a) => a.power === game.player);
      orderTravel(p, army ? { army } : { city: cityAt(e.clientX, e.clientY) });
    } else {
      const enemy = armiesAt(e.clientX, e.clientY).find((a) => a.power !== game.player) ||
        rebelsBeside(e.clientX, e.clientY);
      const friend = armiesAt(e.clientX, e.clientY).find((a) => a.power === game.player && a !== picked.army);
      orderMarch(enemy || friend || p, enemy);
    }
  });
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHovered(); });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (game.screen !== 'campaign') return;
    const pixels = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-150, Math.min(150, pixels)) * 0.0016));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (game.screen !== 'campaign' || game.battle || game.tab !== 'map' || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (PAN_KEYS[key]) keys.add(key);
    else if (key === '+' || key === '=') zoomAt(viewport.w / 2, viewport.h / 2, 1.25);
    else if (key === '-') zoomAt(viewport.w / 2, viewport.h / 2, 1 / 1.25);
    else if (key === 'escape') select();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  Object.assign(window.PHALANX, { setHovered, cityAt });
})();

/*
 * Mouse, keyboard and buttons: dragging and zooming the map, and choosing a province.
 */
(() => {
  const { canvas, cam, viewport, stopFlight, clampCamera, wholeMap, toWorld, zoomAt, flyTo, keys, PAN_KEYS, provinceAt, chooseProvince } = window.GAME;

  const CLICK = 5; // a press that moves less than this many pixels is a click
  let drag = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 1) return;
    e.preventDefault();
    stopFlight();
    drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.moved ||= Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >= CLICK;
    if (!drag.moved) return;
    cam.x -= (e.clientX - drag.x) / cam.scale;
    cam.y -= (e.clientY - drag.y) / cam.scale;
    Object.assign(drag, { x: e.clientX, y: e.clientY });
    clampCamera();
  });
  const endDrag = () => {
    drag = null;
    canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', (e) => {
    if (drag && !drag.moved && e.button === 0) chooseProvince(provinceAt(toWorld(e.offsetX, e.offsetY)));
    endDrag();
  });
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const pixels = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomAt(e.offsetX, e.offsetY, Math.exp(-Math.max(-150, Math.min(150, pixels)) * 0.0016));
  }, { passive: false });

  const zoomBy = (factor) => zoomAt(viewport.w / 2, viewport.h / 2, factor);
  document.getElementById('btnOut').addEventListener('click', () => zoomBy(1 / 1.25));
  document.getElementById('btnIn').addEventListener('click', () => zoomBy(1.25));
  document.getElementById('btnWhole').addEventListener('click', () => flyTo(wholeMap(), 0.8));

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (PAN_KEYS[key]) keys.add(key);
    else if (key === '+' || key === '=') zoomBy(1.25);
    else if (key === '-') zoomBy(1 / 1.25);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
})();

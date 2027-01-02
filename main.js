/*
 * Starts the map and draws each frame. Everything else lives in data (content), map and ui.
 */
(() => {
  const {
    canvas, ctx, SEA, screen, redraw, cam, viewport, stopFlight, minScale, openingView, clampCamera,
    moveCamera, sharp, overview, sharpen, refreshOverview, blit, isSharp, drawChosen, drawLabels, moveArmies, drawArmies, updateCard
  } = window.GAME;

  let lastTime = 0;
  let lastMove = 0;
  const last = { x: 0, y: 0, scale: 0 }; // the view last drawn

  function draw() {
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    ctx.fillStyle = SEA;
    ctx.fillRect(0, 0, viewport.w, viewport.h);
    if (!isSharp()) blit(overview);
    if (sharp.view) blit(sharp);
    drawChosen();
    drawLabels();
    drawArmies();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    moveCamera(dt);
    moveArmies(dt);
    if (screen.needsDraw) {
      screen.needsDraw = false;
      if (cam.x !== last.x || cam.y !== last.y || cam.scale !== last.scale) lastMove = now;
      Object.assign(last, cam);
      draw();
      updateCard();
    }
    if (!isSharp() && now - lastMove > 120 && sharpen()) draw();
    requestAnimationFrame(frame);
  }

  function resize() {
    const zoom = viewport.w ? cam.scale / minScale() : 1;
    viewport.w = canvas.clientWidth;
    viewport.h = canvas.clientHeight;
    viewport.dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewport.w * viewport.dpr);
    canvas.height = Math.round(viewport.h * viewport.dpr);
    cam.scale = minScale() * zoom;
    stopFlight();
    clampCamera();
    refreshOverview();
  }
  window.addEventListener('resize', resize);

  resize();
  Object.assign(cam, openingView());
  clampCamera();
  document.fonts.ready.then(redraw);
  requestAnimationFrame(frame);
})();

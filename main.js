/*
 * Starts the game and draws each frame. Everything else lives in the folders:
 * data (content), game (the world and its people), map (camera and drawing), ui.
 */
(() => {
  const {
    canvas, ctx, SEA, game, picked, hovered, redraw, cam, viewport, stopFlight, minScale, clampCamera,
    driftHome, moveCamera, sharp, overview, sharpen, refreshOverview, blit, isSharp, drawProvince,
    drawLabels, syncScreen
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
    if (game.screen !== 'map') return;
    if (hovered.province && hovered.province !== picked.province) {
      drawProvince(hovered.province, 'rgba(255, 236, 178, 0.16)');
    }
    if (picked.province) drawProvince(picked.province, 'rgba(255, 236, 178, 0.26)', '#ffe89a');
    drawLabels();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    if (game.screen === 'map') moveCamera(dt);
    else driftHome(dt);
    if (game.needsDraw) {
      game.needsDraw = false;
      if (cam.x !== last.x || cam.y !== last.y || cam.scale !== last.scale) lastMove = now;
      Object.assign(last, cam);
      draw();
    } else if (!isSharp() && now - lastMove > 120) {
      if (sharpen()) draw();
    }
    requestAnimationFrame(frame);
  }

  function resize() {
    const zoom = viewport.w ? cam.scale / minScale() : 1;
    viewport.w = window.innerWidth;
    viewport.h = window.innerHeight;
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
  syncScreen(true);
  document.fonts.ready.then(redraw);
  requestAnimationFrame(frame);
})();

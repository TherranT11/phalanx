/*
 * Starts the game and draws each frame. Everything else lives in the folders:
 * data (content), rules, game (state and turns), map (camera and drawing), ui.
 */
(() => {
  const {
    canvas, ctx, SEA, game, picked, hovered, redraw, cam, viewport, stopFlight, minScale,
    clampCamera, driftHome, moveCamera, sharp, overview, renderLayer, refreshOverview, blit,
    isSharp, drawProvince, drawArmies, drawCharacters, drawFarms, drawStoreTags, drawWagons,
    drawLabels, buildEraCards, buildFactionCards, syncScreen
  } = window.PHALANX;

  let lastTime = 0;
  let lastMove = 0;

  /** Marches play first, then the harvest wagons. */
  function playTurn(dt) {
    if (game.marching) {
      game.marching.t += dt / 1.1;
      if (game.marching.t >= 1) game.marching = null;
      redraw();
    } else if (game.carting) {
      game.carting.t += dt / 2.6;
      if (game.carting.t >= 1) game.carting = null;
      redraw();
    }
  }

  function draw() {
    ctx.setTransform(viewport.dpr, 0, 0, viewport.dpr, 0, 0);
    ctx.fillStyle = SEA;
    ctx.fillRect(0, 0, viewport.w, viewport.h);
    if (!isSharp()) blit(overview);
    if (sharp.view) blit(sharp);
    if (game.screen !== 'campaign') return;
    if (hovered.province && hovered.province !== picked.province) {
      drawProvince(hovered.province, 'rgba(255, 236, 178, 0.16)');
    }
    if (picked.province) drawProvince(picked.province, 'rgba(255, 236, 178, 0.26)', '#ffe89a');
    drawFarms();
    drawLabels();
    drawStoreTags();
    drawArmies();
    drawCharacters();
    drawWagons();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    if (game.screen === 'campaign') {
      playTurn(dt);
      moveCamera(dt);
    } else {
      driftHome(dt);
    }
    if (game.needsDraw) {
      game.needsDraw = false;
      if (!isSharp()) lastMove = now;
      draw();
    } else if (!isSharp() && now - lastMove > 120) {
      renderLayer(sharp, cam, viewport.w, viewport.h, viewport.dpr);
      draw();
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
  buildEraCards();
  buildFactionCards();
  syncScreen(true);
  document.fonts.ready.then(redraw);
  requestAnimationFrame(frame);

  Object.assign(window.PHALANX, { draw });
})();

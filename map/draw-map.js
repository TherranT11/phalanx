/*
 * Draws the ground: land, sea, borders, mountains and the selected province.
 */
(() => {
  const {
    nations, provinces, isOccupied, ctx, INK, SEA, game, redraw, project, landPath, lakePath, riverPath, governedPath,
    peaks, WORLD, cam, viewport, MARGIN, minScale, wholeMap
  } = window.GAME;

  const landFill = (() => {
    let gradient = null;
    return () => {
      if (gradient) return gradient;
      gradient = ctx.createLinearGradient(0, project(19, 56).y, 0, project(19, 26).y);
      gradient.addColorStop(0, '#7b8b58');
      gradient.addColorStop(0.42, '#909a60');
      gradient.addColorStop(0.62, '#a9a468');
      gradient.addColorStop(0.76, '#c9b27c');
      gradient.addColorStop(1, '#d6bd88');
      return gradient;
    };
  })();

  // Land that no nation governs
  const beyond = new Path2D();
  beyond.rect(-4000, -4000, 8000, 8000);
  beyond.addPath(governedPath);

  function drawTerrain(c, view, w, h, ratio) {
    const px = 1 / view.scale; // one screen pixel, in world units
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = SEA;
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, h / 2);
    c.scale(view.scale, view.scale);
    c.translate(-view.x, -view.y);
    c.lineJoin = 'round';
    c.lineCap = 'round';

    // Shallows
    for (const [width, alpha] of [[17, 0.1], [9, 0.13], [4, 0.2]]) {
      c.strokeStyle = 'rgba(168, 208, 204, ' + alpha + ')';
      c.lineWidth = width * px;
      c.stroke(landPath);
    }

    c.fillStyle = landFill();
    c.fill(landPath);

    c.save();
    c.clip(landPath);

    // Ungoverned land is dimmed.
    c.save();
    c.clip(beyond, 'evenodd');
    c.fillStyle = 'rgba(52, 50, 40, 0.4)';
    c.fillRect(-4000, -4000, 8000, 8000);
    c.restore();

    for (const nation of nations) {
      c.fillStyle = nation.fill;
      c.fill(nation.path);
    }

    // Conquered provinces take their conqueror's colour, and only faintly until there is peace
    const taken = provinces.filter((v) => v.nation !== v.home);
    for (const v of taken) {
      c.save();
      c.clip(v.home.path);
      c.fillStyle = landFill();
      c.fill(v.path);
      c.fillStyle = isOccupied(v) ? v.nation.colour + '58' : v.nation.fill;
      c.fill(v.path);
      c.restore();
    }

    c.strokeStyle = '#4f7f8e';
    c.lineWidth = Math.min(2.6, 0.7 + view.scale * 0.45) * px;
    c.stroke(riverPath);

    c.strokeStyle = 'rgba(38, 14, 12, 0.92)';
    c.lineWidth = 2.2 * px;
    for (const nation of nations) {
      c.save();
      c.clip(nation.path);
      c.stroke(nation.borders);
      c.restore();
    }

    // Your own border is edged in gold, and drawn last to stay on top.
    for (const nation of [...nations].sort((a, b) => (a === game.nation) - (b === game.nation))) {
      c.strokeStyle = nation === game.nation ? '#ffd45e' : 'rgba(250, 226, 170, 0.6)';
      c.lineWidth = (nation === game.nation ? 7 : 5) * px;
      c.stroke(nation.path);
      c.strokeStyle = '#33261a';
      c.lineWidth = 2.6 * px;
      c.stroke(nation.path);
    }
    for (const v of taken) {
      c.save();
      c.clip(v.home.path);
      c.strokeStyle = v.nation === game.nation ? '#ffd45e' : 'rgba(250, 226, 170, 0.6)';
      c.lineWidth = (v.nation === game.nation ? 7 : 5) * px;
      c.stroke(v.path);
      c.strokeStyle = '#33261a';
      c.lineWidth = 2.6 * px;
      c.stroke(v.path);
      c.restore();
    }
    c.restore();

    c.fillStyle = SEA;
    c.fill(lakePath);
    c.strokeStyle = INK;
    c.lineWidth = 1 * px;
    c.stroke(lakePath);
    c.lineWidth = 1.2 * px;
    c.stroke(landPath);

    // Peaks grow more slowly than the map, so they don't swamp it close up.
    const shrink = Math.sqrt(Math.min(1, minScale() / view.scale));
    for (const p of peaks) {
      const s = p.r * shrink;
      c.beginPath();
      c.moveTo(p.x - s, p.y + s * 0.6);
      c.lineTo(p.x - s * 0.1, p.y - s);
      c.lineTo(p.x + s, p.y + s * 0.6);
      c.closePath();
      c.fillStyle = '#a59a83';
      c.fill();
      c.beginPath();
      c.moveTo(p.x - s * 0.1, p.y - s);
      c.lineTo(p.x + s, p.y + s * 0.6);
      c.lineTo(p.x + s * 0.12, p.y + s * 0.6);
      c.closePath();
      c.fillStyle = '#7a705c';
      c.fill();
      c.beginPath();
      c.moveTo(p.x - s, p.y + s * 0.6);
      c.lineTo(p.x - s * 0.1, p.y - s);
      c.lineTo(p.x + s, p.y + s * 0.6);
      c.strokeStyle = 'rgba(42, 33, 24, 0.75)';
      c.lineWidth = Math.min(1.2 * px, s * 0.16);
      c.stroke();
    }
  }

  /*
   * Terrain is costly to draw, so it is kept as two pictures: a sharp one of
   * the current view, redrawn whenever the camera rests, and a picture of the
   * whole map that fills the edges while the camera moves.
   */
  function makeLayer() {
    const c = document.createElement('canvas');
    return { canvas: c, ctx: c.getContext('2d'), view: null, w: 0, h: 0 };
  }
  const sharp = makeLayer();
  const overview = makeLayer();

  function renderLayer(layer, view, w, h, ratio) {
    layer.canvas.width = Math.round(w * ratio);
    layer.canvas.height = Math.round(h * ratio);
    layer.view = { ...view };
    layer.w = w;
    layer.h = h;
    drawTerrain(layer.ctx, view, w, h, ratio);
  }

  function refreshOverview() {
    // Rendered larger than the camera limits, since wide windows see past them.
    const whole = wholeMap();
    const w = Math.max(viewport.w, (WORLD.x1 - WORLD.x0) * MARGIN * whole.scale);
    const h = Math.max(viewport.h, (WORLD.y1 - WORLD.y0) * whole.scale);
    renderLayer(overview, whole, w, h, viewport.dpr);
    sharp.view = null;
    redraw();
  }

  function blit(layer) {
    const k = cam.scale / layer.view.scale;
    ctx.drawImage(
      layer.canvas,
      (layer.view.x - cam.x) * cam.scale + viewport.w / 2 - (layer.w * k) / 2,
      (layer.view.y - cam.y) * cam.scale + viewport.h / 2 - (layer.h * k) / 2,
      layer.w * k,
      layer.h * k
    );
  }

  const isSharp = () => sharp.view && sharp.view.x === cam.x && sharp.view.y === cam.y &&
    sharp.view.scale === cam.scale;

  function drawProvince(v, fill, edge) {
    ctx.save();
    ctx.translate(viewport.w / 2, viewport.h / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    ctx.clip(landPath);
    ctx.clip(v.home.path);
    ctx.fillStyle = fill;
    ctx.fill(v.path);
    if (edge) {
      ctx.clip(v.path);
      ctx.strokeStyle = edge;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7 / cam.scale; // half falls outside the clip
      for (const path of [v.path, v.home.path, landPath]) ctx.stroke(path);
    }
    ctx.restore();
  }

  Object.assign(window.GAME, {
    sharp, overview, renderLayer, refreshOverview, blit, isSharp, drawProvince
  });
})();

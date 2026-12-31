/*
 * Draws the ground: land, sea, borders, mountains and the selected province.
 */
(() => {
  const {
    CAMPAIGN, TRIBES, ctx, INK, SEA, TONES, game, redraw, project, landPath, lakePath, riverPath,
    empirePath, peaks, WORLD, cam, viewport, MARGIN, minScale, wholeEmpire, provinces,
    onChange, surveySettlements, drawSettlements
  } = window.PHALANX;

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

  // Everything outside the empires
  const beyond = new Path2D();
  beyond.rect(-4000, -4000, 8000, 8000);
  beyond.addPath(empirePath);

  /** Provinces that have broken away, or been taken since, in the colours of whoever holds them. */
  function drawChangedHands(c, px) {
    for (const v of provinces.filter((o) => o.power !== o.homeland)) {
      c.save();
      c.clip(v.homeland.path);
      c.clip(v.path);
      c.fillStyle = landFill();
      c.fill(v.path);
      c.fillStyle = TONES[v.power.tone].fill;
      c.fill(v.path);
      c.strokeStyle = '#4f7f8e';
      c.lineWidth = Math.min(2.6, 0.7 + (1 / px) * 0.45) * px;
      c.stroke(riverPath);
      const yours = v.power === game.player;
      for (const [colour, width] of [[yours ? '#ffd45e' : 'rgba(250, 226, 170, 0.6)', yours ? 9 : 7], [TONES[v.power.tone].line, 4]]) {
        c.strokeStyle = colour;
        c.lineWidth = width * px; // half falls outside the clip
        c.stroke(v.path);
        c.stroke(v.homeland.path);
      }
      c.restore();
    }
  }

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

    // Lands beyond the frontier are dimmed.
    c.save();
    c.clip(beyond, 'evenodd');
    c.fillStyle = 'rgba(52, 50, 40, 0.4)';
    c.fillRect(-4000, -4000, 8000, 8000);
    // Their peoples' outlines overrun the frontier, so they are drawn in here too.
    const foreign = TRIBES.filter((t) => !t.breakaway); // for those, see drawChangedHands
    for (const tribe of foreign) {
      c.fillStyle = TONES[tribe.tone].fill;
      c.fill(tribe.path);
    }
    for (const tribe of foreign) {
      c.strokeStyle = 'rgba(38, 28, 16, 0.75)';
      c.lineWidth = 1.8 * px;
      c.setLineDash([6 * px, 5 * px]);
      c.stroke(tribe.path);
    }
    c.setLineDash([]);
    c.restore();

    for (const power of CAMPAIGN.powers) {
      c.fillStyle = TONES[power.tone].fill;
      c.fill(power.path);
    }
    drawSettlements(c, px, landFill());

    c.strokeStyle = '#4f7f8e';
    c.lineWidth = Math.min(2.6, 0.7 + view.scale * 0.45) * px;
    c.stroke(riverPath);

    c.strokeStyle = 'rgba(38, 14, 12, 0.92)';
    c.lineWidth = 2.2 * px;
    for (const power of CAMPAIGN.powers) {
      c.save();
      c.clip(power.path);
      c.stroke(power.borders);
      c.restore();
    }

    // The player's frontier is edged in gold, and drawn last to stay on top.
    for (const power of [...CAMPAIGN.powers].sort((a, b) => (a === game.player) - (b === game.player))) {
      c.strokeStyle = power === game.player ? '#ffd45e' : 'rgba(250, 226, 170, 0.6)';
      c.lineWidth = (power === game.player ? 7 : 5) * px;
      c.stroke(power.path);
      c.strokeStyle = TONES[power.tone].line;
      c.lineWidth = 2.6 * px;
      c.stroke(power.path);
    }
    drawChangedHands(c, px);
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
    const whole = wholeEmpire();
    const w = Math.max(viewport.w, (WORLD.x1 - WORLD.x0) * MARGIN * whole.scale);
    const h = Math.max(viewport.h, (WORLD.y1 - WORLD.y0) * whole.scale);
    renderLayer(overview, whole, w, h, viewport.dpr);
    sharp.view = null;
    redraw();
  }

  /** Redraw the ground if a people has settled or left, or a province has changed hands. */
  function refreshSettlements() {
    if (surveySettlements(provinces)) refreshOverview();
  }
  onChange(() => { if (game.screen === 'campaign') refreshSettlements(); });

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
    ctx.clip((v.homeland || v.power).path);
    if (!v.homeland) ctx.clip(beyond, 'evenodd');
    ctx.fillStyle = fill;
    ctx.fill(v.path);
    if (edge) {
      ctx.clip(v.path);
      ctx.strokeStyle = edge;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7 / cam.scale; // half falls outside the clip
      for (const path of [v.path, (v.homeland || v.power).path, landPath]) ctx.stroke(path);
    }
    ctx.restore();
  }

  Object.assign(window.PHALANX, {
    sharp, overview, renderLayer, refreshOverview, refreshSettlements, blit, isSharp, drawProvince
  });
})();

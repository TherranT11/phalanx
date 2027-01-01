/*
 * Draws farms, the grain held in each capital, and the harvest wagons.
 */
(() => {
  const {
    CAMPAIGN, SUPPLY, ctx, INK, game, picked, hovered, redraw, provinces, farms, cam, viewport, minScale,
    toScreen, armyPoint
  } = window.PHALANX;

  const supplyArt = SUPPLY.paintSupply(redraw);
  const farmScale = () => Math.min(0.95, 0.34 * Math.pow(cam.scale / minScale(), 0.55));

  function farmBox(f) {
    const p = toScreen(f);
    const k = farmScale();
    const w = SUPPLY.FARM_W * k;
    const h = SUPPLY.FARM_H * k;
    return { p, x: p.x - w / 2, y: p.y - h / 2, w, h };
  }

  function farmAt(sx, sy) {
    return farms.find((f) => {
      const b = farmBox(f);
      return sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h;
    }) || null;
  }

  function drawFarms() {
    const season = ['spring', 'summer', 'autumn', 'winter'][game.turn % 4];
    const fed = picked.army && picked.army.power.playable;
    const inReach = fed ? SUPPLY.farmsNear(picked.army, farms) : [];
    if (fed) {
      const p = toScreen(armyPoint(picked.army));
      ctx.beginPath();
      ctx.arc(p.x, p.y, SUPPLY.RULES.reach * cam.scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 236, 178, 0.1)';
      ctx.fill();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255, 232, 154, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.imageSmoothingQuality = 'high';
    for (const f of farms) {
      const b = farmBox(f);
      if (b.x > viewport.w || b.x + b.w < 0 || b.y > viewport.h || b.y + b.h < 0) continue;
      if (f === picked.farm || f === hovered.farm || inReach.includes(f)) {
        ctx.beginPath();
        ctx.ellipse(b.p.x, b.p.y + b.h * 0.12, b.w * 0.64, b.h * 0.62, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 224, 120, 0.4)';
        ctx.fill();
        ctx.strokeStyle = '#ffe89a';
        ctx.lineWidth = f === picked.farm ? 2.4 : 1.4;
        ctx.stroke();
      }
      ctx.drawImage(supplyArt.fields[f.stripped ? 'stripped' : season], b.x, b.y, b.w, b.h);
    }
  }

  /** The provinces whose stores the map shows. */
  const storesShown = () => (CAMPAIGN.mapOnly ? [] : provinces.filter((v) => v.power.playable));

  /** The grain held in a provincial capital, on a tag below the city. */
  function storeTag(v) {
    const p = toScreen(v.capital);
    const text = String(v.store);
    const w = 21 + text.length * 7.5;
    return { text, x: p.x - w / 2, y: p.y + 12, w, h: 16 };
  }

  function drawStoreTags() {
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = "700 12px 'Inter', system-ui, sans-serif";
    for (const v of storesShown()) {
      const t = storeTag(v);
      ctx.beginPath();
      ctx.roundRect(t.x, t.y, t.w, t.h, 5);
      ctx.fillStyle = v.store < SUPPLY.provinceNeed(v) ? '#e59a86' : '#f3e3b8'; // red: people will go hungry
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // An ear of wheat
      ctx.strokeStyle = '#8a5f10';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const x = t.x + 9;
      const y = t.y + 8;
      ctx.moveTo(x, y + 5.5);
      ctx.lineTo(x, y - 5.5);
      for (const dy of [-2, 1, 4]) {
        ctx.moveTo(x - 3.4, y + dy - 3);
        ctx.lineTo(x, y + dy);
        ctx.lineTo(x + 3.4, y + dy - 3);
      }
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText(t.text, t.x + 16, t.y + 8.5);
    }
  }

  function pointAlong(line, share) {
    const lengths = line.slice(1).map((p, i) => Math.hypot(p.x - line[i].x, p.y - line[i].y));
    let left = share * lengths.reduce((sum, d) => sum + d, 0);
    for (let i = 0; i < lengths.length; i++) {
      if (left <= lengths[i]) {
        const k = lengths[i] ? left / lengths[i] : 0;
        const [a, b] = [line[i], line[i + 1]];
        return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, east: b.x > a.x };
      }
      left -= lengths[i];
    }
    return { ...line[line.length - 1], east: false };
  }

  function drawWagons() {
    if (!game.carting || game.marching) return;
    const k = Math.min(0.85, farmScale() * 1.15);
    const w = SUPPLY.WAGON_W * k;
    const h = SUPPLY.WAGON_H * k;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "700 12px 'Inter', system-ui, sans-serif";
    for (const load of game.carting.loads) {
      const at = pointAlong(load.road, game.carting.t);
      const p = toScreen(at);
      ctx.save();
      ctx.translate(p.x, p.y);
      if (at.east) ctx.scale(-1, 1);
      ctx.drawImage(supplyArt.wagon, -w / 2, -h / 2, w, h);
      ctx.restore();
      // No numbers where they would crowd, or for Parthia, whose grain is hidden
      if (cam.scale / minScale() < 1.5 || load.hidden) continue;
      ctx.strokeStyle = 'rgba(30, 20, 12, 0.9)';
      ctx.lineWidth = 3.4;
      ctx.lineJoin = 'round';
      ctx.strokeText('+' + load.grain, p.x, p.y - h / 2 - 7);
      ctx.fillStyle = '#ffe07a';
      ctx.fillText('+' + load.grain, p.x, p.y - h / 2 - 7);
    }
  }

  Object.assign(window.PHALANX, {
    farmBox, farmAt, drawFarms, storeTag, storesShown, drawStoreTags, drawWagons
  });
})();

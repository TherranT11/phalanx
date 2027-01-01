/*
 * Draws cities and every name on the map, without letting names overlap.
 */
(() => {
  const { CONTENT, ctx, INK, project, nations, provinces, cities, cam, viewport, minScale, toScreen, toWorld, provinceAt } = window.GAME;

  // What is taken already, by squares of the screen, so that a label is compared only with what is near it
  const SQUARE = 80; // pixels
  const taken = new Map();
  /** Call `job` with each square that a box touches, until it returns true. Returns whether it did. */
  function squares({ x, y, w, h }, job) {
    for (let i = Math.floor(x / SQUARE); i * SQUARE < x + w; i++) for (let j = Math.floor(y / SQUARE); j * SQUARE < y + h; j++) if (job(i * 10000 + j)) return true;
    return false;
  }
  function take(box) {
    squares(box, (key) => {
      if (taken.has(key)) taken.get(key).push(box);
      else taken.set(key, [box]);
    });
  }
  /** Reserve a box for a label. Returns false if something is already there. */
  function claim(x, y, w, h) {
    const box = { x, y, w, h };
    if (squares(box, (key) => taken.get(key)?.some((b) => x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y))) return false;
    take(box);
    return true;
  }

  const widths = new Map(); // of texts already measured, by font
  document.fonts.addEventListener('loadingdone', () => widths.clear());
  /** How wide a text is in a font, which is set as well. */
  function widthOf(font, text) {
    ctx.font = font;
    const key = font + text;
    if (!widths.has(key)) widths.set(key, ctx.measureText(text).width);
    return widths.get(key);
  }

  /** Write a name centred on `p`, or nowhere if something is there already. True if written. */
  function placeLabel(text, p, style) {
    if (p.x < -120 || p.x > viewport.w + 120 || p.y < -40 || p.y > viewport.h + 40) return false;
    ctx.font = style.font;
    ctx.letterSpacing = (style.spacing || 0) + 'px';
    const w = ctx.measureText(text).width;
    const free = claim(p.x - w / 2 - 3, p.y - style.size * 0.7, w + 6, style.size * 1.3);
    if (free) {
      ctx.textAlign = 'center';
      if (style.halo) {
        ctx.strokeStyle = style.halo;
        ctx.lineWidth = 3;
        ctx.strokeText(text, p.x, p.y);
      }
      ctx.fillStyle = style.color;
      ctx.fillText(text, p.x, p.y);
    }
    ctx.letterSpacing = '0px';
    return free;
  }

  function visibleTier() {
    const zoom = cam.scale / minScale();
    return zoom >= 2.4 ? 3 : zoom >= 1.35 ? 2 : 1;
  }

  // The whole map shows nations and their greatest cities, and no more.
  const nationsShown = () => visibleTier() === 1;
  const cityShown = (city) => (nationsShown()
    ? city.tier === 1 || city.isCapital
    : city.tier <= visibleTier() || city.isProvincial);

  function drawCityDot(city, p) {
    const isSquare = city.isCapital || city.isProvincial; // gold squares are capitals of nations
    const r = city.tier === 1 ? 4.6 : city.tier === 2 ? 3.7 : 3;
    ctx.beginPath();
    if (isSquare) ctx.rect(p.x - r - 1, p.y - r - 1, r * 2 + 2, r * 2 + 2);
    else ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = city.isCapital ? '#f4cf5e' : '#f6ead0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawCityLabel(city, p) {
    const size = city.tier === 1 ? 14 : 12.5;
    const text = city.name;
    const w = widthOf((city.tier === 1 ? '700 ' : '600 ') + size + "px 'Inter', system-ui, sans-serif", text);
    // Try right, left, above, then below the dot.
    const spots = [
      [p.x + 9, p.y], [p.x - 9 - w, p.y], [p.x - w / 2, p.y - 15], [p.x - w / 2, p.y + 15]
    ];
    const spot = spots.find(([x, y]) => claim(x - 2, y - size * 0.65, w + 4, size * 1.3)) ||
      (city.isCapital ? spots[0] : null); // capitals keep their label in a crowd
    if (!spot) return;
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(30, 20, 12, 0.88)';
    ctx.lineWidth = 3.4;
    ctx.strokeText(text, spot[0], spot[1]);
    ctx.fillStyle = '#fdf4de';
    ctx.fillText(text, spot[0], spot[1]);
  }

  function drawLabels() {
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    taken.clear();

    const zoom = cam.scale / minScale();
    const tier = visibleTier();
    const shown = cities
      .filter(cityShown)
      .map((city) => ({ city, p: toScreen(city) }))
      .filter(({ p }) => p.x > -150 && p.x < viewport.w + 150 && p.y > -30 && p.y < viewport.h + 30);
    const priority = (c) => (c.isCapital ? 1 : c.isProvincial ? 2 : c.tier + 1);
    shown.sort((a, b) => priority(a.city) - priority(b.city));

    const dots = shown.map(({ p }) => ({ x: p.x - 6, y: p.y - 6, w: 12, h: 12 }));
    const provincesFirst = !nationsShown(); // above their capitals, and over any dot
    if (!provincesFirst) dots.forEach(take);
    const cityLabels = shown.filter(({ city }) =>
      city.tier <= tier || priority(city) <= 2);
    // Great cities outrank region names; everything else gives way to them.
    const first = provincesFirst ? 1 : 2;
    for (const { city, p } of cityLabels) if (priority(city) <= first) drawCityLabel(city, p);

    const regionSize = provincesFirst ? Math.min(17, 8.5 + zoom * 1.5) : Math.min(22, 12.5 + zoom * 1.8);
    const at = ([, lon, lat]) => toScreen(project(lon, lat));
    for (const land of nationsShown() ? nations : provinces) {
      const p = toScreen(land.middle);
      const style = {
        font: "700 " + regionSize + "px 'Cinzel', Georgia, serif",
        size: regionSize,
        spacing: 1,
        color: '#35120d',
        halo: 'rgba(240, 214, 176, 0.5)'
      };
      // A nation's name moves up or down a little to find room, but stays on its own land
      const moves = [0, 20, -20, 38, -38].filter((dy) => !dy || (land.short && provinceAt(toWorld(p.x, p.y + dy))?.nation === land));
      moves.some((dy) => placeLabel(land.short || land.name, { x: p.x, y: p.y + dy }, style));
    }
    if (provincesFirst) dots.forEach(take);
    for (const s of CONTENT.seas) {
      placeLabel(s[0], at(s), {
        font: "italic 600 " + (regionSize + 1) + "px Georgia, serif",
        size: regionSize,
        color: '#c4e0e0'
      });
    }
    for (const people of CONTENT.beyond) {
      placeLabel(people[0], at(people), {
        font: "italic 600 " + (regionSize - 0.5) + "px Georgia, serif",
        size: regionSize,
        color: '#f1e6cb',
        halo: 'rgba(40, 34, 24, 0.6)'
      });
    }
    for (const { city, p } of cityLabels) if (priority(city) > first) drawCityLabel(city, p);
    if (tier >= 2) {
      for (const r of CONTENT.rivers) {
        placeLabel(r[0], at(r), {
          font: 'italic 600 12.5px Georgia, serif',
          size: 12.5,
          color: '#1f4a5a',
          halo: 'rgba(226, 232, 214, 0.65)'
        });
      }
    }
    for (const { city, p } of [...shown].reverse()) drawCityDot(city, p);
  }

  Object.assign(window.GAME, { drawLabels });
})();

/*
 * Draws cities and every name on the map, without letting names overlap.
 */
(() => {
  const { CONTENT, ctx, INK, project, nations, provinces, cities, cam, viewport, minScale, toScreen, toWorld, provinceAt, armyBoxes, armies } = window.GAME;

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

  /** A long name of two parts goes on two lines. */
  const linesOf = (text) => (text.length > 15 && text.includes(' and ') ? text.replace(' and ', ' and\n').split('\n') : [text]);

  /** Write a name centred on the first of `spots` with room for it, or nowhere if none has. True if written. */
  function placeLabel(text, spots, style) {
    ctx.font = style.font;
    ctx.letterSpacing = (style.spacing || 0) + 'px';
    const lines = linesOf(text);
    const w = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const gap = style.size * 1.1;
    const h = style.size * 0.2 + gap * lines.length;
    const inView = ({ x, y }) => x > -120 && x < viewport.w + 120 && y > -40 && y < viewport.h + 40;
    const p = spots.find((s) => inView(s) && claim(s.x - w / 2 - 3, s.y - h / 2, w + 6, h));
    if (p) {
      ctx.textAlign = 'center';
      lines.forEach((l, i) => {
        const y = p.y + (i - (lines.length - 1) / 2) * gap;
        if (style.halo) {
          ctx.strokeStyle = style.halo;
          ctx.lineWidth = 3;
          ctx.strokeText(l, p.x, y);
        }
        ctx.fillStyle = style.color;
        ctx.fillText(l, p.x, y);
      });
    }
    ctx.letterSpacing = '0px';
    return Boolean(p);
  }

  function visibleTier() {
    const zoom = cam.scale / minScale();
    return zoom >= 3 ? 3 : zoom >= 1.7 ? 2 : 1;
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

  const CHIP = { w: 46, h: 17 };
  /** Where the strength of each navy is shown: in a column for each sea, under its name. */
  const fleetChips = () => (window.GAME.campaign?.getSeas() || []).flatMap(({ at, fleets, ruler }) => {
    const p = toScreen(project(...at));
    return fleets.map(({ nation, strength }, i) => ({ nation, strength, isRuler: nation.id === ruler, x: p.x - CHIP.w / 2, y: p.y + 13 + i * (CHIP.h + 2), ...CHIP }));
  });
  function drawChip({ nation, strength, isRuler, x, y, w, h }) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fillStyle = 'rgba(24, 48, 60, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isRuler ? '#ffd76a' : '#6f97a0';
    ctx.lineWidth = isRuler ? 2 : 1;
    ctx.stroke();
    const { flag } = armies.find((a) => a.nation === nation).look;
    if (flag.complete && flag.naturalWidth) ctx.drawImage(flag, x + 4, y + 4, 14, 9);
    // A small ship
    ctx.beginPath();
    for (const [dx, dy] of [[20, 10], [30, 10], [28, 13], [22, 13]]) ctx.lineTo(x + dx, y + dy);
    ctx.rect(x + 23, y + 7, 4, 3);
    ctx.rect(x + 24.5, y + 4, 1, 3);
    ctx.fillStyle = '#c4e0e0';
    ctx.fill();
    ctx.font = "700 11px 'Inter', system-ui, sans-serif";
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fdf4de';
    ctx.fillText(strength, x + 32, y + h / 2 + 0.5);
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
    dots.forEach(take);
    armyBoxes().forEach(take);
    const chips = fleetChips();
    chips.forEach(take);
    const cityLabels = shown.filter(({ city }) => city.tier <= tier || priority(city) <= 2);
    // Capitals come first: of nations on the whole map, and of provinces as well up close. Then the
    // names of nations or provinces, then everything else where there is room.
    const first = nationsShown() ? 1 : 2;
    for (const { city, p } of cityLabels) if (priority(city) <= first) drawCityLabel(city, p);

    const regionSize = nationsShown() ? Math.min(22, 13 + zoom * 1.8) : Math.min(16, 8 + zoom * 1.2);
    const at = ([, lon, lat]) => [toScreen(project(lon, lat))];
    for (const land of nationsShown() ? nations.filter((n) => n.provinces.length) : provinces) {
      const p = toScreen(land.middle);
      const owns = (s) => {
        const v = provinceAt(toWorld(s.x, s.y));
        return v && (v === land || v.nation === land);
      };
      const moves = [0, 16, -16, 30, -30, 46, -46, 62, -62].flatMap((dy) => [0, 28, -28, 56, -56].map((dx) => ({ dx, dy })));
      moves.sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy));
      const near = p.x > -200 && p.x < viewport.w + 200 && p.y > -120 && p.y < viewport.h + 120;
      // A name moves a little to find room, but stays on its own land
      const spots = near ? moves.map(({ dx, dy }) => ({ x: p.x + dx, y: p.y + dy })).filter((s, i) => i === 0 || owns(s)) : [];
      // If there is no room, try smaller
      [1, 0.75].some((k) => placeLabel(land.short || land.name, spots, {
        font: "700 " + regionSize * k + "px 'Cinzel', Georgia, serif",
        size: regionSize * k,
        spacing: k,
        color: '#35120d',
        halo: 'rgba(240, 214, 176, 0.5)'
      }));
    }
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
    chips.forEach(drawChip);
    for (const { city, p } of [...shown].reverse()) drawCityDot(city, p);
  }

  Object.assign(window.GAME, { drawLabels });
})();

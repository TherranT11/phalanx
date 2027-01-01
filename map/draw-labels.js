/*
 * Draws cities and every name on the map, without letting names overlap.
 */
(() => {
  const {
    CONTENT, ctx, INK, game, picked, hovered, project, nations, provinces, cities, cam, viewport, minScale, toScreen, toWorld,
    provinceAt, whereIs, withinReach, drawAssetsBeside, drawAssetsEverywhere,
    layers, unrestIn, inRevolt, revoltIn, groupSize, drawRebels, drawSoldiers,
    reducedMotion, redraw, standing, yourArmy, nearestCity, armyById, armyOf, atWar, foesOf, ZONE, couriers, nationNamed
  } = window.GAME;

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
  const isYours = (city) => Boolean(game.you) && city === whereIs(game.you);

  const cityShown = (city) => city === (picked.city || picked.asset?.city || (picked.army && nearestCity(picked.army))) || isYours(city) || (nationsShown()
    ? city.tier === 1 || city.isCapital
    : city.tier <= visibleTier() || city.isProvincial);

  function drawCityDot(city, p) {
    const active = city === picked.city || city === hovered.city;
    const isSquare = city.isCapital || city.isProvincial; // gold squares are capitals of nations
    const r = (city.tier === 1 ? 4.6 : city.tier === 2 ? 3.7 : 3) + (active ? 1.6 : 0);
    if (city === picked.city) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.beginPath();
    if (isSquare) ctx.rect(p.x - r - 1, p.y - r - 1, r * 2 + 2, r * 2 + 2);
    else ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = city.isCapital ? '#f4cf5e' : active ? '#ffe89a' : '#f6ead0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawCityLabel(city, p) {
    const size = city.tier === 1 ? 14 : 12.5;
    const text = city.name;
    const w = widthOf((city.tier === 1 ? '700 ' : '600 ') + size + "px 'Inter', system-ui, sans-serif", text);
    const active = city === picked.city || city === hovered.city;
    const forced = active || city.isCapital || isYours(city); // these keep their label in a crowd
    // Try right, left, above, then below the dot.
    const spots = [
      [p.x + 9, p.y], [p.x - 9 - w, p.y], [p.x - w / 2, p.y - 15], [p.x - w / 2, p.y + 15]
    ];
    const spot = spots.find(([x, y]) => claim(x - 2, y - size * 0.65, w + 4, size * 1.3)) ||
      (forced ? spots[0] : null);
    if (!spot) return;
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(30, 20, 12, 0.88)';
    ctx.lineWidth = 3.4;
    ctx.strokeText(text, spot[0], spot[1]);
    ctx.fillStyle = active ? '#ffe89a' : '#fdf4de';
    ctx.fillText(text, spot[0], spot[1]);
  }

  // A flag in your nation's colour flies over the city you are in.
  function flagBox() {
    const p = toScreen(whereIs(game.you));
    return { x: p.x - 3, y: p.y - 41, w: 34, h: 35 };
  }

  function drawFlag() {
    const { x, y } = toScreen(whereIs(game.you));
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#f4cf5e';
    ctx.beginPath();
    ctx.rect(x - 1.5, y - 38, 3, 33);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y - 37);
    ctx.quadraticCurveTo(x + 9, y - 41, x + 15, y - 37);
    ctx.quadraticCurveTo(x + 22, y - 33, x + 29, y - 37);
    ctx.lineTo(x + 29, y - 20);
    ctx.quadraticCurveTo(x + 22, y - 16, x + 15, y - 20);
    ctx.quadraticCurveTo(x + 9, y - 24, x + 1.5, y - 20);
    ctx.closePath();
    ctx.fillStyle = game.you.nation.colour;
    ctx.fill();
    ctx.stroke();
  }

  /** Rings around the cities you could travel to, while you choose what to do. */
  function drawReach() {
    for (const city of withinReach()) {
      const p = toScreen(city);
      ctx.beginPath();
      ctx.arc(p.x, p.y, nationsShown() ? 5 : 8, 0, Math.PI * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  /** People are drawn larger up close, but never so large that they hide the map. */
  const soldierScale = () => (nationsShown() ? 0.145 : Math.min(0.36, 0.145 + 0.048 * cam.scale / minScale()));

  /** Where the rebels of a province stand on the screen, with their number below them. */
  function revoltBox(v) {
    const p = toScreen(v.middle);
    const scale = soldierScale();
    const { w, h } = groupSize(revoltIn(v), scale);
    const sign = nationsShown() ? 12 : 14;
    const wide = Math.max(w, sign * 3.5);
    return { x: p.x - wide / 2, y: p.y - (h + sign) / 2, w: wide, h: h + sign, scale, sign };
  }

  /** A plate with words on it, centred on x. */
  function drawSign(text, x, y, h, colour) {
    const w = widthOf('700 ' + (h - 3) + "px 'Inter', system-ui, sans-serif", text) + 9;
    ctx.fillStyle = colour;
    ctx.strokeStyle = '#ffe2a0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(x - w / 2, y, w, h);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d8';
    ctx.fillText(text, x, y + h / 2 + 0.5);
  }

  function drawRevolts() {
    const armies = inRevolt().map((v) => ({ v, box: revoltBox(v) })).sort((a, b) => a.box.y + a.box.h - b.box.y - b.box.h);
    for (const { v, box: { x, y, w, h, scale, sign } } of armies) {
      if (x > viewport.w || x + w < 0 || y > viewport.h || y + h < 0) continue;
      drawRebels(v, revoltIn(v), x + w / 2, y + (h - sign) / 2, scale);
    }
    // All the numbers after all the armies, so that none is hidden
    for (const { v, box: { x, y, w, h, sign } } of armies) {
      drawSign(revoltIn(v).toLocaleString('en-US'), x + w / 2, y + h - sign, sign, '#9c1c16');
    }
  }

  /** The province whose rebels are at a point of the screen, if any. */
  const revoltAt = (x, y) => (game.you && inRevolt().find((v) => {
    const b = revoltBox(v);
    return x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h;
  })) || null;

  let camps = []; // where armies were last drawn: { army, x, y, w, h }

  // --- Armies on the move ----------------------------------------------------

  const MARCH_TIME = 1300; // milliseconds
  let marches = null; // { began, from: Map of army to where it was }
  const snapshot = () => new Map(standing().map((a) => [a, { x: a.x, y: a.y }]));
  /** Show armies going from where they were, as in `snapshot`, to where they are now. */
  function startMarches(from) {
    marches = reducedMotion ? null : { began: performance.now(), from };
    redraw();
  }
  /** Where an army is shown, which is on its way just after a season ends. */
  function shownAt(army) {
    const was = marches?.from.get(army);
    if (!was) return army;
    const t = Math.min(1, (performance.now() - marches.began) / MARCH_TIME);
    const e = t * t * (3 - 2 * t);
    return { x: was.x + (army.x - was.x) * e, y: was.y + (army.y - was.y) * e };
  }

  /**
   * The ground an army holds: an enemy who enters it has to stop. Shown for the army that is
   * selected, or that you are about to march with, and for enemies a season's march from it.
   */
  function drawZones() {
    const army = picked.army || (window.GAME.aiming() && yourArmy());
    if (!army || nationsShown()) return;
    const ring = (p, colour, strong) => {
      const { x, y } = toScreen(p);
      const r = ZONE * cam.scale;
      if (x < -r || x > viewport.w + r || y < -r || y > viewport.h + r) return;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.globalAlpha = strong ? 0.24 : 0.1;
      ctx.fillStyle = colour;
      ctx.fill();
      ctx.globalAlpha = strong ? 0.95 : 0.5;
      ctx.strokeStyle = colour;
      ctx.lineWidth = strong ? 2 : 1.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    };
    const near = (p) => Math.hypot(p.x - army.x, p.y - army.y) < ZONE * 6;
    for (const foe of foesOf(army).filter(near)) ring(foe.nation ? shownAt(foe) : foe, '#b3201a', false);
    ring(shownAt(army), atWar(army.nation, game.nation) ? '#b3201a' : '#ffd45e', true);
  }

  /** Where your army may march, while you choose, and the way it is going once you have. */
  function drawOrders() {
    const army = game.life && yourArmy();
    if (!army) return;
    const aim = window.GAME.aiming();
    if (aim) {
      ctx.beginPath();
      aim.ring.map(toScreen).forEach(({ x, y }, i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 226, 130, 0.3)';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const { march } = game.life;
    if (!march) return;
    const [a, b] = [toScreen(army), toScreen(march)];
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    for (const [colour, width] of [[INK, 6], ['#ffd45e', 3]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      for (const side of [2.6, -2.6]) {
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + Math.cos(angle + side) * 13, b.y + Math.sin(angle + side) * 13);
      }
      ctx.stroke();
    }
  }

  /** On the whole map only your own armies and large ones are shown. Whichever is selected always is. */
  const armyShown = (army) => army === picked.army || (layers.armies && (!nationsShown() || army.men >= 15000 || army.nation === game.nation));

  /** Find every army room beside its city, clear of `taken`, the largest first. */
  function placeArmies() {
    const scale = soldierScale();
    const sign = nationsShown() ? 0 : 13;
    camps = [];
    for (const army of standing().filter(armyShown).sort((a, b) => b.men - a.men)) {
      const p = toScreen(shownAt(army));
      if (p.x < -100 || p.x > viewport.w + 100 || p.y < -100 || p.y > viewport.h + 100) continue;
      const size = groupSize(army.men, scale);
      const w = Math.max(size.w, sign * 3.4);
      const h = size.h + sign;
      const below = nationsShown() ? 5 : 9;
      const spots = [[p.x - w / 2, p.y + below], [p.x - w - 9, p.y - h / 2], [p.x + 9, p.y - h / 2], [p.x - w / 2, p.y - h - below],
        [p.x - w - 9, p.y + 2], [p.x + 9, p.y + 2], [p.x - w - 9, p.y - h], [p.x + 9, p.y - h]];
      // On land if there is room, and at sea only if not
      const ashore = (s) => provinceAt(toWorld(s[0] + w / 2, s[1] + h * 0.7));
      const [x, y] = spots.find((s) => ashore(s) && claim(s[0], s[1], w, h)) || spots.find((s) => claim(s[0], s[1], w, h)) || spots[0];
      camps.push({ army, x, y, w, h, scale, sign });
    }
    // Reinforcements on the road lead to the army they are for
    for (const c of game.life?.columns || []) {
      const army = armyById(c.army);
      if (!armyShown(army)) continue;
      const p = toScreen(c);
      const size = groupSize(c.men, scale);
      const w = Math.max(size.w, sign * 3.4);
      const h = size.h + sign;
      camps.push({ army, more: c.men, x: p.x - w / 2, y: p.y - h / 2, w, h, scale, sign });
    }
  }

  function drawArmies() {
    for (const { army, more, men = more || army.men, x, y, w, h, scale, sign } of camps) {
      drawSoldiers(army.nation, men, x + w / 2, y + (h - sign) / 2, scale);
      if (sign) drawSign((more ? '+' : '') + men.toLocaleString('en-US'), x + w / 2, y + h - sign, sign, army === armyOf(game.you) ? '#8a6414' : '#1f4f5c');
    }
    // The name of the one in question, over everything
    for (const army of new Set([picked.army, hovered.army])) {
      const camp = camps.find((c) => c.army === army);
      if (camp) drawSign(army.name, camp.x + camp.w / 2, camp.y + camp.h - 2, 18, '#1f4f5c');
    }
  }

  /** Couriers of your nation on the road, each a rider and a line to the army they seek. */
  function drawCouriers() {
    const size = nationsShown() ? 0.8 : 1.25;
    for (const o of couriers().filter((c) => c.yours || c.nation === game.nation.id)) {
      const [p, q] = [toScreen(o), toScreen(armyById(o.army))];
      ctx.save();
      ctx.setLineDash([3, 6]);
      ctx.strokeStyle = '#fff3d8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(q.x < p.x ? -size : size, size);
      const line = (colour, width, ...points) => {
        for (const [c, w] of [[INK, width + 2], [colour, width]]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.beginPath();
          points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
        }
      };
      ctx.lineCap = 'round';
      line('#3b2415', 2, [-8, -2], [-12, 3]); // tail
      for (const leg of [[-7, 1, -11, 8], [-5, 1, -3, 9], [6, 1, 4, 9], [7, 1, 12, 7]]) line('#6b4226', 2, [leg[0], leg[1]], [leg[2], leg[3]]);
      line('#7d4e2d', 6, [-6, 0], [6, 0]);
      line('#7d4e2d', 3.5, [7, -2], [11, -8], [14, -7]);
      line('#f6ead0', 2, [0, -2], [2, 4]); // the rider
      line(nationNamed(o.nation).colour, 4.5, [0, -5], [1, -10]);
      line('#e0b08a', 3.5, [1.5, -14], [1.6, -14]);
      line('#26262b', 2, [-2.5, -16.5], [5.5, -16.5]);
      ctx.restore();
    }
  }

  const armyAt = (x, y) => camps.find((b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h)?.army || null;

  function unrestBox(v) {
    const p = toScreen(v.middle);
    const r = nationsShown() ? 8 : 11;
    return { x: p.x - r, y: p.y + (nationsShown() ? 0 : 18) - r, w: 2 * r, h: 2 * r };
  }

  /** Each province's unrest as a number, when the list above the map says so. */
  function drawUnrest() {
    for (const v of provinces.filter((o) => !revoltIn(o))) {
      const box = unrestBox(v);
      const r = box.w / 2;
      const [x, y] = [box.x + r, box.y + r];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#fff6dc';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = '700 ' + (r + 3) + "px 'Inter', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.fillStyle = '#741c16';
      ctx.fillText(String(unrestIn(v)), x, y + 0.5);
    }
  }

  function drawLabels() {
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    taken.clear();
    if (game.you) [flagBox(), ...inRevolt().map(revoltBox), ...(layers.unrest ? provinces.map(unrestBox) : [])].forEach(take); // labels keep clear of these
    camps = [];
    if (game.you) {
      placeArmies();
      drawZones();
    }

    const zoom = cam.scale / minScale();
    const tier = visibleTier();
    const shown = cities
      .filter(cityShown)
      .map((city) => ({ city, p: toScreen(city) }))
      .filter(({ p }) => p.x > -150 && p.x < viewport.w + 150 && p.y > -30 && p.y < viewport.h + 30);
    const priority = (c) => {
      if (c === picked.city || c === hovered.city) return 0;
      if (c.isCapital || isYours(c)) return 1;
      return c.isProvincial ? 2 : c.tier + 1;
    };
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
    drawAssetsBeside(tier === 3 ? shown : [], claim);
    if (game.you && game.acting && !(game.life && yourArmy())) drawReach(); // generals march instead
    for (const { city, p } of [...shown].reverse()) drawCityDot(city, p);
    drawAssetsEverywhere(tier > 1);
    if (!game.you) return;
    if (layers.unrest) drawUnrest();
    drawArmies();
    drawRevolts();
    if (game.life) drawCouriers();
    drawFlag();
    drawOrders();
    if (marches) {
      if (performance.now() - marches.began > MARCH_TIME) marches = null;
      redraw();
    }
  }

  Object.assign(window.GAME, { cityShown, drawLabels, revoltAt, armyAt, snapshot, startMarches });
})();

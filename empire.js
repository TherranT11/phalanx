/*
 * Home screen, faction choice and Empire view.
 *
 * Longitude/latitude run through a conic projection once, at load, giving
 * "world" units. The camera (x, y, scale) then turns world into screen.
 */
(() => {
  const GEO = window.EMPIRE_GEO;
  const DATA = window.EMPIRE_DATA;
  const PROVINCES = window.EMPIRE_PROVINCES;
  const ARMIES = window.EMPIRE_ARMIES;
  const SUPPLY = window.EMPIRE_SUPPLY;
  const PEOPLE = window.EMPIRE_CHARACTERS;
  const CAMPAIGN = DATA.campaign;

  const $ = (id) => document.getElementById(id);
  const canvas = $('map');
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const INK = '#2a2118';
  const SEA = '#3a6472';
  const TONES = {
    west: { fill: 'rgba(172, 34, 32, 0.58)', line: '#6e120d', swatch: '#a24538', banner: '#8f2a20' },
    east: { fill: 'rgba(106, 48, 140, 0.5)', line: '#431b5a', swatch: '#7d5682', banner: '#65397a' },
    parthia: { fill: 'rgba(246, 128, 172, 0.62)', line: '#8a2148', swatch: '#e08cab', banner: '#b23a66' }
  };

  // --- Geography ------------------------------------------------------------

  // Lambert conformal conic; one degree of latitude is about 40 world units.
  const RAD = Math.PI / 180;
  const project = (() => {
    const p1 = 32 * RAD;
    const p2 = 50 * RAD;
    const lon0 = 19;
    const lat0 = 41;
    const t = (lat) => Math.tan(Math.PI / 4 + lat / 2);
    const n = Math.log(Math.cos(p1) / Math.cos(p2)) / Math.log(t(p2) / t(p1));
    const radius = (lat) => (40 / RAD) * (Math.cos(p1) / n) * Math.pow(t(p1) / t(lat * RAD), n);
    const r0 = radius(lat0);
    return (lon, lat) => {
      const r = radius(lat);
      const a = n * (lon - lon0) * RAD;
      return { x: r * Math.sin(a), y: r * Math.cos(a) - r0 };
    };
  })();

  function shapePath(shapes, close) {
    const path = new Path2D();
    for (const s of shapes) {
      for (let i = 0; i < s.length; i += 2) {
        const p = project(s[i] / 100, s[i + 1] / 100);
        if (i === 0) path.moveTo(p.x, p.y);
        else path.lineTo(p.x, p.y);
      }
      if (close) path.closePath();
    }
    return path;
  }

  const landPath = shapePath(GEO.land, true);
  const lakePath = shapePath(GEO.lakes, true);
  const riverPath = shapePath(GEO.rivers, false);

  /** Part of a river between the vertices nearest to `from` and `to`. */
  function riverSection({ along, from, to }) {
    const flat = GEO.courses[along];
    const pts = [];
    for (let i = 0; i < flat.length; i += 2) pts.push([flat[i] / 100, flat[i + 1] / 100]);
    const nearest = (q) => {
      let best = 0;
      pts.forEach((p, i) => {
        const d = (k) => Math.hypot(pts[k][0] - q[0], pts[k][1] - q[1]);
        if (d(i) < d(best)) best = i;
      });
      return best;
    };
    const a = nearest(from);
    const b = nearest(to);
    return a <= b ? pts.slice(a, b + 1) : pts.slice(b, a + 1).reverse();
  }

  const empirePath = new Path2D();
  for (const power of CAMPAIGN.powers) {
    power.ring = power.outline.flatMap((p) => (p.along ? riverSection(p) : [p]));
    power.path = shapePath([power.ring.flat().map((v) => v * 100)], true);
    power.borders = shapePath(PROVINCES.borders[power.id].map((line) => line.flat().map((v) => v * 100)), false);
    empirePath.addPath(power.path);
  }

  function inside(ring, lon, lat) {
    let hit = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[j];
      if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) hit = !hit;
    }
    return hit;
  }

  for (const city of DATA.cities) Object.assign(city, project(city.lon, city.lat));

  const powerAt = (lon, lat) => CAMPAIGN.powers.find((p) => inside(p.ring, lon, lat)) || null;

  const flatten = (line) => line.flat().map((v) => v * 100);
  const provinces = CAMPAIGN.regions.map(([name, lon, lat]) => ({
    name,
    power: powerAt(lon, lat),
    capital: DATA.cities.find((c) => c.name === CAMPAIGN.provincialCapitals[name]),
    store: 0, // grain held in the provincial capital
    path: shapePath([flatten(PROVINCES.outlines[name])], true)
  }));
  const governs = new Map(provinces.map((v) => [v.capital, v])); // capital city -> province
  const farms = provinces.flatMap((v) => (CAMPAIGN.farms[v.name] || []).map(([lon, lat], i) => (
    { id: v.name + '-' + i, province: v, stripped: false, ...project(lon, lat) }
  )));
  const farmsOf = (v) => farms.filter((f) => f.province === v);

  // Hit tests run on their own untransformed canvas, in world units.
  const hitTest = document.createElement('canvas').getContext('2d');
  function provinceAt(p) {
    const hit = (path) => hitTest.isPointInPath(path, p.x, p.y);
    if (!hit(empirePath) || !hit(landPath)) return null;
    return provinces.find((v) => hit(v.path) && hit(v.power.path)) || null;
  }

  // Peaks are scattered along each ridge once, so they never move.
  const peaks = [];
  {
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const { size, line } of DATA.mountains) {
      const pts = line.map((p) => project(p[0], p[1]));
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const steps = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 11));
        for (let s = 0; s < steps; s++) {
          const k = (s + 0.5) / steps;
          peaks.push({
            x: a.x + (b.x - a.x) * k + (rand() - 0.5) * 11,
            y: a.y + (b.y - a.y) * k + (rand() - 0.5) * 11,
            r: size * (5.2 + rand() * 3.4)
          });
        }
      }
    }
    peaks.sort((a, b) => a.y - b.y);
  }

  // The area the camera may show: Atlantic to eastern Persia, Caledonia to Nubia.
  const WORLD = {
    x0: project(-11.5, 38).x,
    x1: project(60, 29).x,
    y0: project(19, 57.5).y,
    y1: project(33, 22.4).y
  };

  const ground = ARMIES.createGround({ landPath, lakePath, peaks, bounds: WORLD });

  // Height of the campaign's top bar, which covers part of the map.
  const TOP_BAR = 56;

  // How much wider than WORLD the map data safely reaches.
  const MARGIN = 1.18;

  // --- State ----------------------------------------------------------------

  const cam = { x: 0, y: 0, scale: 1 };
  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let selected = null; // city
  let hovered = null;
  let province = null; // selected province
  let hoveredProvince = null;
  let army = null; // selected army
  let hoveredArmy = null;
  let armies = [];
  let marching = null; // animation of the last turn's marches, 0 to 1
  let carting = null; // animation of the harvest going to store
  let farm = null; // selected farm
  let hoveredFarm = null;
  let characters = [];
  let character = null; // selected on the map
  let hoveredCharacter = null;
  let screen = 'home'; // 'home', 'factions' or 'campaign'
  let player = null; // the power being played, once chosen
  let turn = 0; // seasons since the campaign began
  let tab = 'map';
  let flight = null; // camera animation
  let needsDraw = true;

  function holderName(power) {
    if (!power) return 'Outside the Empire';
    return power.name + (power === player ? ' (you)' : '');
  }

  // --- Camera ---------------------------------------------------------------

  const fitScale = () =>
    Math.min(viewW / (WORLD.x1 - WORLD.x0), (viewH - TOP_BAR) / (WORLD.y1 - WORLD.y0));
  // On extremely wide windows, crop rather than run past the edge of the map data.
  const minScale = () => Math.max(fitScale(), viewW / ((WORLD.x1 - WORLD.x0) * MARGIN));
  const maxScale = () => minScale() * 9;

  function wholeEmpire() {
    const scale = minScale();
    return { x: (WORLD.x0 + WORLD.x1) / 2, y: (WORLD.y0 + WORLD.y1) / 2 - TOP_BAR / 2 / scale, scale };
  }

  /** The closest view that holds every city of a power. */
  function viewOf(power) {
    const own = DATA.cities.filter((c) => powerAt(c.lon, c.lat) === power);
    const xs = own.map((c) => c.x);
    const ys = own.map((c) => c.y);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.min(...ys);
    const y1 = Math.max(...ys);
    const scale = Math.min((viewW - 160) / (x1 - x0), (viewH - TOP_BAR - 160) / (y1 - y0));
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - TOP_BAR / 2 / scale, scale };
  }

  function clampCamera() {
    cam.scale = Math.max(minScale(), Math.min(maxScale(), cam.scale));
    const clampAxis = (v, lo, hi, half) =>
      (hi - lo <= half * 2 ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v)));
    cam.x = clampAxis(cam.x, WORLD.x0, WORLD.x1, viewW / 2 / cam.scale);
    cam.y = clampAxis(cam.y, WORLD.y0 - TOP_BAR / cam.scale, WORLD.y1, viewH / 2 / cam.scale);
    needsDraw = true;
  }

  const toScreen = (p) => ({
    x: (p.x - cam.x) * cam.scale + viewW / 2,
    y: (p.y - cam.y) * cam.scale + viewH / 2
  });

  function zoomAt(sx, sy, factor) {
    flight = null;
    const wx = (sx - viewW / 2) / cam.scale + cam.x;
    const wy = (sy - viewH / 2) / cam.scale + cam.y;
    cam.scale = Math.max(minScale(), Math.min(maxScale(), cam.scale * factor));
    cam.x = wx - (sx - viewW / 2) / cam.scale;
    cam.y = wy - (sy - viewH / 2) / cam.scale;
    clampCamera();
  }

  function flyTo(target, seconds) {
    if (reducedMotion) {
      Object.assign(cam, target);
      clampCamera();
      return;
    }
    flight = { from: { ...cam }, to: target, t: 0, seconds };
  }

  // --- Terrain --------------------------------------------------------------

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
    const beyond = new Path2D();
    beyond.rect(-4000, -4000, 8000, 8000);
    beyond.addPath(empirePath);
    c.clip(beyond, 'evenodd');
    c.fillStyle = 'rgba(52, 50, 40, 0.4)';
    c.fillRect(-4000, -4000, 8000, 8000);
    c.restore();

    for (const power of CAMPAIGN.powers) {
      c.fillStyle = TONES[power.tone].fill;
      c.fill(power.path);
    }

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
    for (const power of [...CAMPAIGN.powers].sort((a, b) => (a === player) - (b === player))) {
      c.strokeStyle = power === player ? '#ffd45e' : 'rgba(250, 226, 170, 0.6)';
      c.lineWidth = (power === player ? 7 : 5) * px;
      c.stroke(power.path);
      c.strokeStyle = TONES[power.tone].line;
      c.lineWidth = 2.6 * px;
      c.stroke(power.path);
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
    const whole = wholeEmpire();
    const w = Math.max(viewW, (WORLD.x1 - WORLD.x0) * MARGIN * whole.scale);
    const h = Math.max(viewH, (WORLD.y1 - WORLD.y0) * whole.scale);
    renderLayer(overview, whole, w, h, dpr);
    sharp.view = null;
    needsDraw = true;
  }

  function blit(layer) {
    const k = cam.scale / layer.view.scale;
    ctx.drawImage(
      layer.canvas,
      (layer.view.x - cam.x) * cam.scale + viewW / 2 - (layer.w * k) / 2,
      (layer.view.y - cam.y) * cam.scale + viewH / 2 - (layer.h * k) / 2,
      layer.w * k,
      layer.h * k
    );
  }

  const isSharp = () => sharp.view && sharp.view.x === cam.x && sharp.view.y === cam.y &&
    sharp.view.scale === cam.scale;

  // --- Province highlight ---------------------------------------------------

  function drawProvince(v, fill, edge) {
    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    ctx.clip(landPath);
    ctx.clip(v.power.path);
    ctx.fillStyle = fill;
    ctx.fill(v.path);
    if (edge) {
      ctx.clip(v.path);
      ctx.strokeStyle = edge;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7 / cam.scale; // half falls outside the clip
      for (const path of [v.path, v.power.path, landPath]) ctx.stroke(path);
    }
    ctx.restore();
  }

  // --- Armies ---------------------------------------------------------------

  const armyArt = {};
  for (const power of CAMPAIGN.powers) {
    armyArt[power.id] = ARMIES.paintArmy(power.id, () => { needsDraw = true; });
  }

  // Armies grow a little as you zoom in, but far less than the map does.
  const armyScale = () => Math.min(0.45, 0.28 * Math.pow(cam.scale / minScale(), 0.45));

  /** Where an army is drawn: its place, or somewhere along this turn's march. */
  function armyPoint(a) {
    if (!marching || !a.trail) return a;
    const e = marching.t * marching.t * (3 - 2 * marching.t);
    return a.trail[Math.round(e * (a.trail.length - 1))];
  }

  /** Screen box of an army, banner included. Its feet are at the army's place. */
  function armyBox(a) {
    const p = toScreen(armyPoint(a));
    const k = armyScale();
    const w = ARMIES.ART_W * k;
    const h = ARMIES.ART_H * k;
    const top = p.y - h * ARMIES.ART_FEET;
    const flag = Math.max(18, 40 * k); // any smaller and the number is unreadable
    return { p, k, x: p.x - w / 2, y: top, w, h, flag };
  }

  function armiesAt(sx, sy) {
    const hits = armies.filter((a) => {
      const b = armyBox(a);
      const onSoldiers = sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h;
      const onFlag = Math.abs(sx - b.p.x) < b.flag / 2 && sy <= b.y && sy > b.y - b.flag;
      return onSoldiers || onFlag;
    });
    return hits.sort((a, b) => armyPoint(b).y - armyPoint(a).y); // front first
  }

  function drawArmy(a) {
    const b = armyBox(a);
    if (b.x > viewW || b.x + b.w < 0 || b.y - b.flag > viewH || b.y + b.h < 0) return;
    const active = a === army || a === hoveredArmy;
    if (active) {
      ctx.beginPath();
      ctx.ellipse(b.p.x, b.p.y - 4 * b.k, b.w * 0.54, b.h * 0.26, 0, 0, Math.PI * 2);
      ctx.fillStyle = a === army ? 'rgba(255, 224, 120, 0.42)' : 'rgba(255, 236, 178, 0.24)';
      ctx.fill();
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = a === army ? 2.4 : 1.4;
      ctx.stroke();
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(armyArt[a.power.id], b.x, b.y, b.w, b.h);

    // Banner in the faction's colour: swallow-tailed and numbered for Rome,
    // square with a star and crescent for Parthia
    const s = b.flag;
    const w = s * 1.16;
    const x = b.p.x - w / 2;
    const y = b.y - s + 3 * b.k;
    const roman = a.power.playable;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + s);
    if (roman) ctx.lineTo(x + w / 2, y + s * 0.8);
    ctx.lineTo(x, y + s);
    ctx.closePath();
    ctx.fillStyle = TONES[a.power.tone].banner;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = '#f4cf5e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (!roman) {
      drawStarAndCrescent(b.p.x, y + s / 2, s * 0.34);
      return;
    }
    ctx.font = '700 ' + s * 0.6 + "px 'Cinzel', Georgia, serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d8';
    ctx.fillText(a.number, b.p.x, y + s * 0.44);
  }

  function drawStarAndCrescent(x, y, r) {
    ctx.fillStyle = '#ffe07a';
    ctx.beginPath();
    ctx.arc(x, y + r * 0.1, r, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.quadraticCurveTo(x, y + r * 0.95, x + r * Math.cos(0.12 * Math.PI), y + r * (0.1 + Math.sin(0.12 * Math.PI)));
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const d = i % 2 ? r * 0.27 : r * 0.62;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(x + Math.cos(angle) * d, y - r * 0.28 + Math.sin(angle) * d);
    }
    ctx.fill();
  }

  /** The ordered march: a dashed line, with a numbered stop for each season. */
  function drawMarch(a) {
    if (!a.stops.length || marching) return;
    const strong = a === army || a === character;
    ctx.save();
    ctx.globalAlpha = strong ? 1 : 0.6;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const [colour, width, dash] of [[INK, 5, []], ['#ffd45e', 2.6, [9, 7]]]) {
      ctx.beginPath();
      for (const [i, p] of [a, ...a.route].entries()) {
        const q = toScreen(p);
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      }
      ctx.setLineDash(dash);
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "700 12px 'Inter', system-ui, sans-serif";
    a.stops.forEach((stop, i) => {
      const q = toScreen(stop.at);
      const last = i === a.stops.length - 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, last ? 11 : 9, 0, Math.PI * 2);
      ctx.fillStyle = last ? '#ffd45e' : '#f6ead0';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText(String(i + 1), q.x, q.y + 0.5);
    });
    ctx.restore();
  }

  function drawArmies() {
    for (const a of armies) if (a !== army) drawMarch(a);
    if (army) drawMarch(army);
    for (const a of [...armies].sort((m, n) => armyPoint(m).y - armyPoint(n).y)) {
      drawArmy(a);
      if (a.power.playable) drawFood(a);
    }
  }

  // --- Emperors on the road ------------------------------------------------

  const emperorArt = PEOPLE.paintEmperor(() => { needsDraw = true; });

  /** Characters inside a city are not drawn; they appear once they leave. */
  const onRoad = (c) => !c.city || Boolean(marching && c.trail);

  function characterBox(c) {
    const p = toScreen(armyPoint(c));
    const k = Math.min(0.95, 0.52 * Math.pow(cam.scale / minScale(), 0.45));
    const w = PEOPLE.ART_W * k;
    const h = PEOPLE.ART_H * k;
    return { p, k, x: p.x - w / 2, y: p.y - h * 0.9, w, h };
  }

  const charactersAt = (sx, sy) => characters.filter((c) => {
    const b = characterBox(c);
    return onRoad(c) && sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h;
  });

  function drawCharacters() {
    for (const c of characters) {
      if (c.power === player) drawMarch(c);
      const b = characterBox(c);
      const picked = c === character;
      if (picked || c === hoveredCharacter) {
        ctx.beginPath();
        if (onRoad(c)) ctx.ellipse(b.p.x, b.p.y - 2 * b.k, b.w * 0.6, b.h * 0.2, 0, 0, Math.PI * 2);
        else ctx.arc(b.p.x, b.p.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 224, 120, 0.42)';
        ctx.fill();
        ctx.strokeStyle = '#ffe89a';
        ctx.lineWidth = picked ? 2.4 : 1.4;
        ctx.stroke();
      }
      if (!onRoad(c)) continue;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(emperorArt, b.x, b.y, b.w, b.h);
    }
  }

  // --- Farms and grain ------------------------------------------------------

  const supplyArt = SUPPLY.paintSupply(() => { needsDraw = true; });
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
    const season = ['spring', 'summer', 'autumn', 'winter'][turn % 4];
    const fed = army && army.power.playable;
    const inReach = fed ? SUPPLY.farmsNear(army, farms) : [];
    if (fed) {
      const p = toScreen(armyPoint(army));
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
      if (b.x > viewW || b.x + b.w < 0 || b.y > viewH || b.y + b.h < 0) continue;
      if (f === farm || f === hoveredFarm || inReach.includes(f)) {
        ctx.beginPath();
        ctx.ellipse(b.p.x, b.p.y + b.h * 0.12, b.w * 0.64, b.h * 0.62, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 224, 120, 0.4)';
        ctx.fill();
        ctx.strokeStyle = '#ffe89a';
        ctx.lineWidth = f === farm ? 2.4 : 1.4;
        ctx.stroke();
      }
      ctx.drawImage(supplyArt.fields[f.stripped ? 'stripped' : season], b.x, b.y, b.w, b.h);
    }
  }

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
    for (const v of provinces.filter((v) => v.power.playable)) {
      const t = storeTag(v);
      ctx.beginPath();
      ctx.roundRect(t.x, t.y, t.w, t.h, 5);
      ctx.fillStyle = v.store ? '#f3e3b8' : '#d9b3a0';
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

  /** Three pips under an army, one for each season of food it carries. */
  function drawFood(a) {
    const b = armyBox(a);
    const pip = Math.max(8, 22 * b.k);
    const x0 = b.p.x - (pip * 3 + 4) / 2;
    const seasons = a.food / SUPPLY.need(a);
    for (let i = 0; i < SUPPLY.RULES.carrySeasons; i++) {
      const x = x0 + i * (pip + 2);
      const y = b.y + b.h + 1;
      ctx.fillStyle = INK;
      ctx.fillRect(x - 1, y - 1, pip + 2, 6);
      ctx.fillStyle = seasons < 1 ? '#8c2a1d' : '#57452c';
      ctx.fillRect(x, y, pip, 4);
      ctx.fillStyle = '#f4cf5e';
      ctx.fillRect(x, y, pip * Math.max(0, Math.min(1, seasons - i)), 4);
    }
  }

  /** The road from a farm to its provincial capital, worked out once. */
  function roadToStore(f) {
    if (!f.road) f.road = [f, ...(ground.findRoute(f, f.province.capital) || [f.province.capital])];
    return f.road;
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
    if (!carting || marching) return;
    const k = Math.min(0.85, farmScale() * 1.15);
    const w = SUPPLY.WAGON_W * k;
    const h = SUPPLY.WAGON_H * k;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = "700 12px 'Inter', system-ui, sans-serif";
    for (const load of carting.loads) {
      const at = pointAlong(load.road, carting.t);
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

  // --- Labels and cities ----------------------------------------------------

  let taken = [];

  /** Reserve a box for a label. Returns false if something is already there. */
  function claim(x, y, w, h) {
    for (const b of taken) {
      if (x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y) return false;
    }
    taken.push({ x, y, w, h });
    return true;
  }

  function placeLabel(text, p, style) {
    if (p.x < -120 || p.x > viewW + 120 || p.y < -40 || p.y > viewH + 40) return;
    ctx.font = style.font;
    ctx.letterSpacing = (style.spacing || 0) + 'px';
    const w = ctx.measureText(text).width;
    if (claim(p.x - w / 2 - 3, p.y - style.size * 0.7, w + 6, style.size * 1.3)) {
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
  }

  function visibleTier() {
    const zoom = cam.scale / minScale();
    return zoom >= 2.4 ? 3 : zoom >= 1.35 ? 2 : 1;
  }

  // Second-rank cities always show a dot, so the full map is not empty.
  const cityShown = (city) => city.tier <= Math.max(2, visibleTier()) || city === selected || governs.has(city);

  function drawCityDot(city, p) {
    const active = city === selected || city === hovered;
    const isImperial = CAMPAIGN.capitals.includes(city.name);
    const isSquare = isImperial || governs.has(city); // squares are capitals; gold is imperial
    const r = (city.tier === 1 ? 4.6 : city.tier === 2 ? 3.7 : 3) + (active ? 1.6 : 0);
    if (city === selected) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.beginPath();
    if (isSquare) ctx.rect(p.x - r - 1, p.y - r - 1, r * 2 + 2, r * 2 + 2);
    else ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isImperial ? '#f4cf5e' : active ? '#ffe89a' : '#f6ead0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawCityLabel(city, p) {
    const size = city.tier === 1 ? 14 : 12.5;
    const text = city.name;
    ctx.font = (city.tier === 1 ? '700 ' : '600 ') + size + "px 'Inter', system-ui, sans-serif";
    const w = ctx.measureText(text).width;
    const active = city === selected || city === hovered;
    // Capitals keep their label in a crowd, unless an army would cover more than its edge.
    const covered = () => armies.map(armyBox).some((b) =>
      p.x + 21 < b.x + b.w && p.x + w - 3 > b.x && p.y + size / 2 > b.y - b.flag && p.y - size / 2 < b.y + b.h);
    const forced = active || (CAMPAIGN.capitals.includes(city.name) && !covered());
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

  function drawLabels() {
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // Labels keep clear of armies and travellers.
    taken = armies.map(armyBox).map((b) => ({ x: b.x, y: b.y - b.flag, w: b.w, h: b.h + b.flag + 7 }));
    taken.push(...characters.filter(onRoad).map(characterBox));
    taken.push(...provinces.filter((v) => v.power.playable).map(storeTag));

    const zoom = cam.scale / minScale();
    const tier = visibleTier();
    const shown = DATA.cities
      .filter(cityShown)
      .map((city) => ({ city, p: toScreen(city) }))
      .filter(({ p }) => p.x > -150 && p.x < viewW + 150 && p.y > -30 && p.y < viewH + 30);
    const priority = (c) => (c === selected || c === hovered ? 0 : CAMPAIGN.capitals.includes(c.name) ? 1 : governs.has(c) ? 2 : c.tier + 1);
    shown.sort((a, b) => priority(a.city) - priority(b.city));

    for (const { p } of shown) taken.push({ x: p.x - 6, y: p.y - 6, w: 12, h: 12 });
    const cityLabels = shown.filter(({ city }) =>
      city.tier <= tier || priority(city) <= 2);
    // Great cities outrank region names; everything else gives way to them.
    for (const { city, p } of cityLabels) if (priority(city) <= 2) drawCityLabel(city, p);

    const regionSize = Math.min(22, 12.5 + zoom * 1.8);
    const at = ([, lon, lat]) => toScreen(project(lon, lat));
    for (const r of CAMPAIGN.regions) {
      placeLabel(r[0], at(r), {
        font: "700 " + regionSize + "px 'Cinzel', Georgia, serif",
        size: regionSize,
        spacing: 1,
        color: '#35120d',
        halo: 'rgba(240, 214, 176, 0.5)'
      });
    }
    for (const s of DATA.seas) {
      placeLabel(s[0], at(s), {
        font: "italic 600 " + (regionSize + 1) + "px Georgia, serif",
        size: regionSize,
        color: '#c4e0e0'
      });
    }
    for (const n of CAMPAIGN.peoples) {
      placeLabel(n[0], at(n), {
        font: "italic 600 " + (regionSize - 0.5) + "px Georgia, serif",
        size: regionSize,
        color: '#f1e6cb',
        halo: 'rgba(40, 34, 24, 0.6)'
      });
    }
    for (const { city, p } of cityLabels) if (priority(city) > 2) drawCityLabel(city, p);
    if (tier >= 2) {
      for (const r of DATA.rivers) {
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

  // --- Frame loop -----------------------------------------------------------

  let lastTime = 0;
  let lastMove = 0;
  const keys = new Set();
  let homeTime = 0;

  const PAN_KEYS = {
    w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1],
    a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0]
  };

  // The home screen looks down on the Mediterranean and drifts slowly.
  function homeView() {
    const a = homeTime * 0.05;
    const p = project(15 + Math.sin(a) * 9, 41 + Math.sin(a * 0.7) * 2.5);
    return { x: p.x, y: p.y, scale: minScale() * 1.9 };
  }

  function step(dt) {
    if (screen !== 'campaign') {
      if (reducedMotion) return;
      homeTime += dt;
      Object.assign(cam, homeView());
      clampCamera();
      return;
    }
    if (marching) {
      marching.t += dt / 1.1;
      if (marching.t >= 1) marching = null;
      needsDraw = true;
    } else if (carting) {
      carting.t += dt / 2.6;
      if (carting.t >= 1) carting = null;
      needsDraw = true;
    }
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / flight.seconds);
      const e = flight.t * flight.t * (3 - 2 * flight.t);
      const { from, to } = flight;
      cam.scale = from.scale * Math.pow(to.scale / from.scale, e);
      cam.x = from.x + (to.x - from.x) * e;
      cam.y = from.y + (to.y - from.y) * e;
      if (flight.t >= 1) flight = null;
      clampCamera();
    }
    let dx = 0;
    let dy = 0;
    for (const k of keys) {
      dx += PAN_KEYS[k][0];
      dy += PAN_KEYS[k][1];
    }
    if (dx || dy) {
      flight = null;
      cam.x += (dx * 700 * dt) / cam.scale;
      cam.y += (dy * 700 * dt) / cam.scale;
      clampCamera();
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = SEA;
    ctx.fillRect(0, 0, viewW, viewH);
    if (!isSharp()) blit(overview);
    if (sharp.view) blit(sharp);
    if (screen !== 'campaign') return;
    if (hoveredProvince && hoveredProvince !== province) {
      drawProvince(hoveredProvince, 'rgba(255, 236, 178, 0.16)');
    }
    if (province) drawProvince(province, 'rgba(255, 236, 178, 0.26)', '#ffe89a');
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
    step(dt);
    if (needsDraw) {
      needsDraw = false;
      if (!isSharp()) lastMove = now;
      draw();
    } else if (!isSharp() && now - lastMove > 120) {
      renderLayer(sharp, cam, viewW, viewH, dpr);
      draw();
    }
    requestAnimationFrame(frame);
  }

  // --- Screens and panels ---------------------------------------------------

  function make(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function symbolOf(power) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('class', 'symbol');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#symbol-' + power.id);
    svg.append(use);
    return svg;
  }

  function buildFactionCards() {
    $('factionList').replaceChildren(...CAMPAIGN.powers.filter((p) => p.playable).map((power) => {
      const names = provinces.filter((v) => v.power === power).map((v) => v.name);
      const card = make('button', 'faction parchment');
      card.type = 'button';
      card.style.setProperty('--tone', TONES[power.tone].banner);
      const facts = make('span', 'facts');
      for (const [label, value, note] of [
        ['Ruler', power.ruler, power.rulerNote],
        ['Provinces', names.length, names.join(', ')],
        ['Legions available', power.legions],
        ['Difficulty', power.difficulty, power.difficultyNote]
      ]) {
        const fact = make('span', 'fact');
        fact.append(make('span', 'label', label), make('span', 'value', value));
        if (note) fact.append(make('span', 'note', note));
        facts.append(fact);
      }
      const banner = make('span', 'name display');
      banner.append(symbolOf(power), power.name);
      card.append(banner, facts);
      card.addEventListener('click', () => {
        clearSave(power); // choosing a faction always starts afresh
        window.location.hash = 'campaign/' + power.id;
      });
      return card;
    }));
  }

  function setPlayer(power) {
    if (power === player) return;
    player = power;
    if (power) {
      $('factionName').textContent = power.name;
      $('factionSymbol').replaceChildren(symbolOf(power));
      $('topBar').style.setProperty('--tone', TONES[power.tone].banner);
      $('legend').replaceChildren(...CAMPAIGN.powers.map((p) => {
        const item = make('span', '', p.name + (p === power ? ' (you)' : ''));
        item.style.setProperty('--swatch', TONES[p.tone].swatch);
        return item;
      }));
    }
    refreshOverview();
  }

  /** Select a city, a province, an army, a farm or a character. Only one is ever selected; none clears it. */
  function select({ city = null, province: v = null, army: a = null, farm: f = null, character: c = null } = {}) {
    selected = city;
    province = v;
    army = a;
    farm = f;
    character = c;
    $('cityCard').hidden = !city;
    $('provinceCard').hidden = !v;
    $('armyCard').hidden = !a;
    $('farmCard').hidden = !f;
    $('characterCard').hidden = !c;
    refreshCards();
    needsDraw = true;
  }

  /** Bring whichever card is open up to date. */
  function refreshCards(problem) {
    if (selected) fillCityCard();
    if (province) fillProvinceCard();
    if (army) fillArmyCard(problem);
    if (farm) fillFarmCard();
    if (character) fillCharacterCard(problem);
    if (tab === 'characters') fillCharactersPage();
  }

  function fillCityCard() {
    const v = governs.get(selected);
    $('cityName').textContent = selected.name;
    $('cityModern').textContent = selected.modern;
    $('cityHolder').textContent = holderName(powerAt(selected.lon, selected.lat));
    $('cityAccess').textContent = selected.port ? 'Sea and road' : 'Road';
    $('cityCard').classList.toggle('governs', Boolean(v));
    const here = characters.filter((c) => c.city === selected);
    $('cityCard').classList.toggle('hosts', here.length > 0);
    $('cityPeople').replaceChildren(...here.map((c) => {
      const b = make('button', 'link', c.title + ' ' + c.name);
      b.type = 'button';
      b.addEventListener('click', () => select({ character: c }));
      return b;
    }));
    if (v) {
      $('cityHolder').textContent = holderName(v.power);
      $('cityCapital').textContent = v.name;
      $('cityStore').textContent = storeText(v);
    }
  }

  const storeText = (v) => (v.power.playable ? v.store + ' grain' : 'Unknown');

  function fillProvinceCard() {
    const all = farmsOf(province);
    const stripped = all.filter((f) => f.stripped).length;
    $('provinceName').textContent = province.name;
    $('provinceHolder').textContent = holderName(province.power);
    $('provinceCapital').textContent = province.capital.name;
    $('provinceStore').textContent = storeText(province);
    $('provinceFarms').textContent = all.length + (stripped ? ' (' + stripped + ' stripped)' : '');
  }

  const isSummer = () => turn % 4 === 1;
  const canRequisition = (a, f) =>
    isSummer() && a.power === player && !f.stripped && SUPPLY.room(a) > 0;

  function fillArmyCard(problem) {
    const own = army.power === player;
    const { need, capacity, seasonsLeft, isSlow, farmsNear, storesNear } = SUPPLY;
    $('armyName').textContent = army.name;
    $('armyHolder').textContent = holderName(army.power);
    $('armyCard').classList.toggle('unknown', !army.power.playable);
    $('armyCard').classList.toggle('other', !own);
    if (!army.power.playable) return; // the rest is hidden from the player
    $('armyCommander').textContent = army.commander || 'Not recorded';
    $('armyLegions').textContent = army.legions;
    $('armyMen').textContent = 'About ' + army.men.toLocaleString('en-US') + ' men';
    const left = seasonsLeft(army);
    $('armyFood').textContent = army.food + ' of ' + capacity(army) + ' grain';
    $('armyFoodNote').textContent = 'Eats ' + need(army) + ' a season. ' +
      (left ? 'Lasts ' + left + (left === 1 ? ' season.' : ' seasons.') : 'Not enough for this season.');
    $('armyFoodNote').classList.toggle('problem', !left);
    const near = farmsNear(army, farms);
    const stores = storesNear(army, provinces);
    $('armySources').textContent = [
      near.length + (near.length === 1 ? ' farm' : ' farms'),
      ...stores.map((v) => v.capital.name + ' (' + v.store + ' grain)')
    ].join(', ');
    $('armyHunger').hidden = !army.hungry;
    $('armyHunger').textContent = (army.hungry > 1
      ? 'Starving: losing a tenth of its men each season.'
      : 'Went hungry last season. Next time, men will die.') +
      (isSlow(army) ? ' Marching at half speed.' : '');
    const turns = army.stops.length;
    $('armyOrders').textContent = turns
      ? 'Arrives ' + dateOf(turn + turns) + ' (' + turns + (turns === 1 ? ' turn)' : ' turns)')
      : 'Holding position';
    $('btnHalt').hidden = !own || !turns;
    $('btnRequisition').hidden = !near.some((f) => canRequisition(army, f));
    $('armyHint').hidden = !own;
    $('armyHint').textContent = problem || 'Right-click the map to march there.';
    $('armyHint').classList.toggle('problem', Boolean(problem));
  }

  function fillFarmCard() {
    const season = turn % 4;
    $('farmName').textContent = 'Farm in ' + farm.province.name;
    $('farmHolder').textContent = holderName(farm.province.power);
    $('farmCrop').textContent = farm.stripped
      ? 'Stripped by an army'
      : ['Growing', 'Tall and ripe', 'Harvested', 'Fallow until spring'][season];
    $('farmHarvest').textContent = farm.stripped
      ? 'None this year'
      : season === 2 ? 'Gathered' : SUPPLY.HARVEST_RANGE + ' grain in autumn';
    const takers = armies.filter((a) => canRequisition(a, farm) && SUPPLY.farmsNear(a, farms).includes(farm));
    $('farmTakers').replaceChildren(...takers.map((a) => {
      const b = make('button', 'btn', 'Requisition for ' + a.name);
      b.type = 'button';
      b.addEventListener('click', () => requisition(a, farm));
      return b;
    }));
    const enemy = !farm.province.power.playable;
    $('farmHint').hidden = farm.stripped || !(enemy || farm.province.power === player);
    $('farmHint').textContent = takers.length
      ? 'Takes 1 to 6 grain now. This farm then has no harvest this year.'
      : 'In summer, an army of yours within reach can requisition the crop.';
  }

  // --- Characters -----------------------------------------------------------

  const isOwn = (c) => c.power === player;

  function whereIs(c) {
    if (c.city) return c.city.name;
    const v = provinceAt(c);
    return v ? 'On the road in ' + v.name : 'On the road, beyond the frontier';
  }

  /** What fills each action slot. Travel is the only action so far. */
  function actionsOf(c) {
    const turns = c.stops.length;
    const travel = turns
      ? ['Travel to ' + (c.bound ? c.bound.name : 'the marked place') + ', arriving ' + dateOf(turn + turns)]
      : [];
    return Array.from({ length: PEOPLE.ACTION_SLOTS }, (_, i) => travel[i] || null);
  }

  function fillCharacterCard(problem) {
    const c = character;
    const going = c.stops.length > 0;
    $('characterCard').classList.toggle('other', !isOwn(c));
    $('characterName').textContent = c.name;
    $('characterTitle').textContent = c.title;
    $('characterPlace').textContent = whereIs(c);
    $('characterAction').textContent = actionsOf(c)[0] || 'None';
    $('btnStay').hidden = !isOwn(c) || !going;
    $('btnDetails').hidden = !isOwn(c);
    $('characterHint').hidden = !isOwn(c);
    $('characterHint').textContent = problem || 'Right-click a city, or anywhere on land, to travel there.';
    $('characterHint').classList.toggle('problem', Boolean(problem));
  }

  /** A row of boxes, `value` of them filled. */
  function pips(value, max, colour) {
    const row = make('span', 'pips');
    row.style.setProperty('--pip', colour);
    row.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < max; i++) row.append(make('i', i < value ? 'on' : ''));
    return row;
  }

  function statRow(label, boxes, value) {
    const row = make('div', 'stat');
    row.append(make('span', '', label), boxes, make('b', '', value));
    return row;
  }

  function characterSheet(c) {
    const sheet = make('article', 'sheet');

    const head = make('header', '');
    const go = make('button', 'btn', 'Go to on Map');
    go.type = 'button';
    go.addEventListener('click', () => goToOnMap(c));
    head.append(make('h2', 'display', c.name), make('span', 'title', c.title), go);

    const facts = make('dl', 'facts');
    facts.append(make('dt', '', 'Location'), make('dd', '', whereIs(c)));
    if (c.personality) facts.append(make('dt', '', 'Personality'), make('dd', '', c.personality));

    const age = PEOPLE.ageOf(c, turn);
    const stats = make('section', 'panel');
    stats.append(make('h3', 'display', 'Stats'));
    stats.append(statRow('Age', pips(age.stage, PEOPLE.AGES.length - 1, '#2a2118'), age.name));
    stats.append(make('p', 'note', age.years + ' years old.' + (age.next
      ? ' ' + age.next + ' in ' + age.turnsToNext + (age.turnsToNext === 1 ? ' turn.' : ' turns.')
      : '')));
    for (const [key, label, colour, max] of PEOPLE.STATS) {
      stats.append(statRow(label, pips(c[key], max, colour), c[key] + ' / ' + max));
    }

    const kin = make('section', 'panel');
    kin.append(make('h3', 'display', 'Relationships'));
    const list = make('dl', 'facts');
    for (const [name, relation] of c.relationships) {
      list.append(make('dt', '', relation), make('dd', '', name));
    }
    kin.append(c.relationships.length ? list : make('p', 'note', 'None'));

    const queue = make('section', 'panel');
    queue.append(make('h3', 'display', 'Action Queue'));
    const slots = make('ol', 'slots');
    for (const [i, action] of actionsOf(c).entries()) {
      const slot = make('li', action ? 'filled' : '');
      slot.append(make('span', '', 'Action ' + (i + 1)), make('b', '', action || 'None'));
      slots.append(slot);
    }
    queue.append(slots);

    sheet.append(head, facts, stats, kin, queue);
    return sheet;
  }

  function fillCharactersPage() {
    $('sheets').replaceChildren(...characters.filter(isOwn).map(characterSheet));
  }

  function goToOnMap(c) {
    showTab('map');
    select({ character: c });
    flyTo({ x: c.x, y: c.y, scale: Math.max(cam.scale, minScale() * 2.4) }, 0.8);
  }

  function setJourney(c, route, bound) {
    c.route = route;
    c.bound = bound; // the city it ends in, if any
    c.stops = ground.plan(c, route, PEOPLE.TRAVEL_SPEED, Boolean(bound));
  }

  function orderTravel(p, city) {
    if (!isOwn(character) || (city && city === character.city)) return;
    marching = null;
    let problem = city ? null : ground.problemAt(p);
    if (problem) problem = problem.replace('Armies', 'Travellers');
    else {
      const route = ground.findRoute(character, city || p);
      if (route) setJourney(character, route, city);
      else problem = 'No way there by land. That would take ships.';
    }
    refreshCards(problem);
    save();
    needsDraw = true;
  }

  /** One season's travel for everyone on the road. */
  function moveCharacters() {
    for (const c of characters) {
      c.trail = null;
      if (!c.stops.length) continue;
      const { at, rest, covered } = c.stops[0];
      c.trail = covered;
      c.x = at.x;
      c.y = at.y;
      c.city = rest.length ? null : c.bound;
      setJourney(c, rest, rest.length ? c.bound : null);
    }
  }

  // What happened this turn, shown over the map until closed or replaced
  function notify(lines) {
    $('notice').hidden = !lines.length;
    $('noticeLines').replaceChildren(...lines.map((text) => make('p', '', text)));
  }

  // --- Orders and turns -----------------------------------------------------

  function setRoute(a, route) {
    a.route = route;
    a.stops = ground.plan(a, route, SUPPLY.isSlow(a) ? SUPPLY.RULES.hungrySpeed : 1);
  }

  function requisition(a, f) {
    const { rolled, taken } = SUPPLY.requisition(a, f);
    setRoute(a, a.route); // a fed army marches faster
    notify([a.name + ' requisitioned ' + taken + ' grain in ' + f.province.name + '.' +
      (taken < rolled ? ' It could not carry the other ' + (rolled - taken) + '.' : '')]);
    refreshCards();
    save();
    needsDraw = true;
  }

  function orderMarch(p) {
    if (!army || army.power !== player) return;
    marching = null;
    let problem = ground.problemAt(p);
    if (!problem) {
      const route = ground.findRoute(army, p);
      if (route) setRoute(army, route);
      else problem = 'No way there by land. That would take ships.';
    }
    fillArmyCard(problem);
    save();
    needsDraw = true;
  }

  // The campaign is kept for as long as the browser tab is open, so Refresh
  // resumes it. Storage can be switched off in the browser; play goes on without.
  const saveKey = (power) => 'phalanx-campaign-2-' + power.id;

  function save() {
    const state = {
      turn,
      characters: characters.map(({ id, x, y, route, city, bound }) => (
        { id, x, y, route, city: city && city.name, bound: bound && bound.name }
      )),
      armies: armies.map(({ id, x, y, route, men, food, hungry }) => ({ id, x, y, route, men, food, hungry })),
      stores: provinces.map((v) => v.store),
      stripped: farms.filter((f) => f.stripped).map((f) => f.id)
    };
    try {
      window.sessionStorage.setItem(saveKey(player), JSON.stringify(state));
    } catch { /* not saved */ }
  }

  function clearSave(power) {
    try {
      window.sessionStorage.removeItem(saveKey(power));
    } catch { /* nothing was saved */ }
  }

  function loadCharacters(saved) {
    const cityNamed = (name) => DATA.cities.find((c) => c.name === name) || null;
    characters = PEOPLE.PEOPLE.map((person) => {
      const home = cityNamed(person.home);
      const c = {
        ...person,
        power: CAMPAIGN.powers.find((p) => p.id === person.power),
        x: home.x, y: home.y, city: home, bound: null, route: [], stops: []
      };
      const was = saved && saved.find((o) => o.id === c.id);
      if (was) {
        Object.assign(c, { x: was.x, y: was.y, city: cityNamed(was.city) });
        setJourney(c, was.route, cityNamed(was.bound));
      }
      return c;
    });
  }

  function loadCampaign() {
    let state = null;
    try {
      state = JSON.parse(window.sessionStorage.getItem(saveKey(player)));
    } catch { /* start afresh */ }
    turn = state ? state.turn : 0;
    loadCharacters(state?.characters);
    marching = null;
    carting = null;
    notify([]);
    provinces.forEach((v, i) => {
      v.store = state?.stores[i] ?? farmsOf(v).length * SUPPLY.RULES.startStorePerFarm;
    });
    for (const f of farms) f.stripped = Boolean(state && state.stripped.includes(f.id));
    armies = CAMPAIGN.armies.map(([owner, number, name, commander, lon, lat, legions]) => {
      const id = owner + '-' + number;
      const a = {
        id, number, name, commander, legions,
        power: CAMPAIGN.powers.find((p) => p.id === owner),
        ...project(lon, lat),
        men: legions * CAMPAIGN.menPerLegion,
        food: 0,
        hungry: 0, // seasons in a row without enough food
        route: [],
        stops: []
      };
      if (a.power.playable) a.food = SUPPLY.need(a) * SUPPLY.RULES.startSeasons;
      const saved = state && state.armies.find((o) => o.id === id);
      if (saved) {
        const { x, y, men, food, hungry } = saved;
        Object.assign(a, { x, y, men, food, hungry });
        setRoute(a, saved.route);
      }
      return a;
    });
    showDate();
  }

  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

  const dateOf = (t) => SEASONS[t % 4] + ', ' + (CAMPAIGN.year + Math.floor(t / 4)) + ' AD';

  function showDate() {
    $('date').textContent = dateOf(turn);
  }

  function advanceTurn() {
    for (const a of armies) {
      a.trail = null;
      if (!a.stops.length) continue;
      const { at, rest, covered } = a.stops[0];
      a.trail = covered;
      a.x = at.x;
      a.y = at.y;
      a.route = rest;
    }
    moveCharacters();
    const fed = armies.filter((a) => a.power.playable); // Parthia looks after its own
    const { loads, losses } = SUPPLY.endSeason({ season: turn % 4, armies: fed, provinces, farms, player });
    for (const a of armies) setRoute(a, a.route); // hunger changes how fast they march
    carting = loads.length && !reducedMotion ? { t: 0, loads: loads.map(withRoad) } : null;
    if (!reducedMotion && [...armies, ...characters].some((a) => a.trail)) marching = { t: 0 };
    turn += 1;
    showDate();
    notify(reportTurn(loads, losses));
    refreshCards();
    save();
    needsDraw = true;
  }

  const withRoad = ({ farm: f, army: a, grain }) => ({
    grain,
    hidden: !f.province.power.playable,
    road: a ? [f, ...(ground.findRoute(f, a) || [a])] : roadToStore(f)
  });

  function reportTurn(loads, losses) {
    const lines = [];
    const own = loads.filter((l) => l.farm.province.power === player);
    if (loads.length) {
      const total = (list) => list.reduce((sum, l) => sum + l.grain, 0);
      lines.push('The harvest brought in ' + total(own) + ' grain: ' + total(own.filter((l) => l.army)) +
        ' to your armies and ' + total(own.filter((l) => l.province)) + ' to your provincial capitals.');
    }
    const yours = armies.filter((a) => a.power === player);
    for (const a of yours) {
      const loss = losses.find((l) => l.army === a);
      if (loss) lines.push(a.name + ' is starving. ' + loss.lost.toLocaleString('en-US') + ' men lost.');
      else if (a.hungry) lines.push(a.name + ' ran out of food last season.');
    }
    const short = yours.filter((a) => !a.hungry && a.food < SUPPLY.need(a));
    if (short.length) lines.push('Not enough food for this season: ' + short.map((a) => a.name).join(', ') + '.');
    if (isSummer()) lines.push('The wheat is tall. Armies near a farm can requisition it.');
    return lines;
  }

  function showTab(name) {
    tab = name;
    keys.clear();
    for (const b of document.querySelectorAll('[data-tab]')) {
      if (b.dataset.tab === name) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    }
    $('mapUI').hidden = name !== 'map';
    $('page').hidden = name === 'map';
    $('sheets').hidden = name !== 'characters';
    $('pageEmpty').hidden = name === 'characters';
    if (name === 'characters') fillCharactersPage();
    if (name !== 'map') {
      $('pageTitle').textContent = document.querySelector('[data-tab="' + name + '"]').textContent;
    }
  }

  // The address decides the screen, so Back and Refresh both work:
  // nothing = home, #factions = faction choice, #campaign/west = playing the West.
  function syncScreen(first) {
    const [name, id] = window.location.hash.slice(1).split('/');
    const power = name === 'campaign' ? CAMPAIGN.powers.find((p) => p.playable && p.id === id) : null;
    screen = power ? 'campaign' : name ? 'factions' : 'home';
    document.body.dataset.screen = screen;
    flight = null;
    keys.clear();
    setHovered();
    select();
    setPlayer(power);
    showTab('map');
    if (power) {
      loadCampaign();
      if (first) Object.assign(cam, viewOf(power));
      else flyTo(viewOf(power), 1.4);
    } else {
      Object.assign(cam, homeView());
    }
    clampCamera();
    // The button just pressed is now hidden, so hand keyboard focus on.
    if (!first && screen === 'factions') $('factionList').firstChild.focus();
  }

  function setHovered({ city = null, province: v = null, army: a = null, farm: f = null, character: c = null } = {}) {
    if (city === hovered && v === hoveredProvince && a === hoveredArmy &&
        f === hoveredFarm && c === hoveredCharacter) return;
    hovered = city;
    hoveredProvince = v;
    hoveredArmy = a;
    hoveredFarm = f;
    hoveredCharacter = c;
    canvas.classList.toggle('over-target', Boolean(city || v || a || f || c));
    needsDraw = true;
  }

  $('btnStart').addEventListener('click', () => { window.location.hash = 'factions'; });
  $('btnHome').addEventListener('click', () => { window.location.hash = ''; });
  $('btnWhole').addEventListener('click', () => flyTo(wholeEmpire(), 0.7));
  $('btnZoomIn').addEventListener('click', () => zoomAt(viewW / 2, viewH / 2, 1.4));
  $('btnZoomOut').addEventListener('click', () => zoomAt(viewW / 2, viewH / 2, 1 / 1.4));
  $('btnCloseCity').addEventListener('click', () => select());
  $('btnCloseProvince').addEventListener('click', () => select());
  $('btnCloseArmy').addEventListener('click', () => select());
  $('btnCloseFarm').addEventListener('click', () => select());
  $('btnCloseCharacter').addEventListener('click', () => select());
  $('btnDetails').addEventListener('click', () => showTab('characters'));
  $('btnStay').addEventListener('click', () => {
    setJourney(character, [], null);
    refreshCards();
    save();
    needsDraw = true;
  });
  $('btnCloseNotice').addEventListener('click', () => notify([]));
  $('btnRequisition').addEventListener('click', () => {
    requisition(army, SUPPLY.farmsNear(army, farms).find((f) => canRequisition(army, f)));
  });
  $('btnHalt').addEventListener('click', () => {
    setRoute(army, []);
    fillArmyCard();
    save();
    needsDraw = true;
  });
  $('btnTurn').addEventListener('click', advanceTurn);
  for (const b of document.querySelectorAll('[data-tab]')) {
    b.addEventListener('click', () => showTab(b.dataset.tab));
  }

  // --- Mouse and keyboard ---------------------------------------------------

  function cityAt(sx, sy) {
    let best = null;
    let bestD = 14;
    for (const city of DATA.cities) {
      if (!cityShown(city)) continue;
      const p = toScreen(city);
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < bestD) {
        bestD = d;
        best = city;
      }
    }
    return best;
  }

  const toWorld = (sx, sy) => ({
    x: (sx - viewW / 2) / cam.scale + cam.x,
    y: (sy - viewH / 2) / cam.scale + cam.y
  });

  /** Everyone standing under the pointer, front first. */
  const peopleAt = (sx, sy) => [
    ...charactersAt(sx, sy).map((c) => ({ character: c })),
    ...armiesAt(sx, sy).map((a) => ({ army: a }))
  ];

  /** What is under the pointer: a character or army first, then a city, a farm, or a province. */
  function targetAt(sx, sy) {
    const stack = peopleAt(sx, sy);
    if (stack.length) return stack[0];
    const city = cityAt(sx, sy);
    if (city) return { city };
    const f = farmAt(sx, sy);
    if (f) return { farm: f };
    return { province: provinceAt(toWorld(sx, sy)) };
  }

  let drag = null;

  canvas.addEventListener('pointerdown', (e) => {
    if (screen !== 'campaign' || e.button > 1 || e.ctrlKey) return; // Ctrl+click is a right-click on a Mac
    e.preventDefault();
    flight = null;
    drag = { x: e.clientX, y: e.clientY, moved: 0, button: e.button };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    if (screen !== 'campaign') return;
    if (!drag) {
      setHovered(targetAt(e.clientX, e.clientY));
      return;
    }
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX;
    drag.y = e.clientY;
    cam.x -= dx / cam.scale;
    cam.y -= dy / cam.scale;
    clampCamera();
  });

  const endDrag = (e) => {
    if (!drag) return;
    const wasClick = e.type === 'pointerup' && drag.moved < 5 && drag.button === 0;
    drag = null;
    canvas.classList.remove('dragging');
    if (!wasClick) return;
    // Clicking again where several overlap picks the next one behind.
    const stack = peopleAt(e.clientX, e.clientY);
    const current = stack.findIndex((s) => (s.army ? s.army === army : s.character === character));
    if (stack.length) select(stack[(current + 1) % stack.length]);
    else select(targetAt(e.clientX, e.clientY));
  };
  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (screen !== 'campaign' || drag) return;
    const p = toWorld(e.clientX, e.clientY);
    if (character) orderTravel(p, cityAt(e.clientX, e.clientY));
    else orderMarch(p);
  });
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', () => { if (!drag) setHovered(); });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (screen !== 'campaign') return;
    const pixels = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-150, Math.min(150, pixels)) * 0.0016));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (screen !== 'campaign' || tab !== 'map' || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (PAN_KEYS[key]) keys.add(key);
    else if (key === '+' || key === '=') zoomAt(viewW / 2, viewH / 2, 1.25);
    else if (key === '-') zoomAt(viewW / 2, viewH / 2, 1 / 1.25);
    else if (key === 'escape') select();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('hashchange', () => syncScreen(false));

  function resize() {
    const zoom = viewW ? cam.scale / minScale() : 1;
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    cam.scale = minScale() * zoom;
    flight = null;
    clampCamera();
    refreshOverview();
  }
  window.addEventListener('resize', resize);

  resize();
  buildFactionCards();
  syncScreen(true);
  document.fonts.ready.then(() => { needsDraw = true; });
  requestAnimationFrame(frame);
})();

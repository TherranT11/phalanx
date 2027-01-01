/*
 * The world: coastlines, provinces, farms and mountains, placed on the map.
 *
 * Longitude/latitude run through a conic projection once, at load, giving
 * "world" units. The camera then turns world into screen.
 */
(() => {
  const { DATA, ARMIES, CAMPAIGN, TRIBES, EVERYONE } = window.PHALANX;

  const GEO = window.EMPIRE_GEO;
  const PROVINCES = window.EMPIRE_PROVINCES;

  // Lambert conformal conic; one degree of latitude is about 40 world units, times mapScale.
  const RAD = Math.PI / 180;
  const project = (() => {
    const p1 = 32 * RAD;
    const p2 = 50 * RAD;
    const lon0 = 19;
    const lat0 = 41;
    const t = (lat) => Math.tan(Math.PI / 4 + lat / 2);
    const n = Math.log(Math.cos(p1) / Math.cos(p2)) / Math.log(t(p2) / t(p1));
    const radius = (lat) => (40 / RAD) * (Math.cos(p1) / n) * Math.pow(t(p1) / t(lat * RAD), n) * CAMPAIGN.mapScale;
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

  // Each people beyond the frontier has a seat, shown once you zoom in.
  for (const { seat: [name, modern, lon, lat, population, tier = 3] } of TRIBES) {
    DATA.cities.push({ name, modern, lon, lat, tier, port: false, population });
  }
  const flatten = (line) => line.flat().map((v) => v * 100);
  /** An outline is one ring of points, or a list of rings for land in several parts. */
  const ringsOf = (outline) => (Array.isArray(outline[0][0]) ? outline : [outline]);
  const pathOf = (rings) => shapePath(rings.map(flatten), true);

  for (const tribe of TRIBES) {
    tribe.rings = ringsOf(tribe.outline);
    tribe.path = pathOf(tribe.rings);
  }

  const empirePath = new Path2D();
  for (const power of CAMPAIGN.powers) {
    power.rings = ringsOf(power.outline).map((ring) => ring.flatMap((p) => (p.along ? riverSection(p) : [p])));
    power.path = pathOf(power.rings);
    power.borders = shapePath(PROVINCES.borders[power.id].map(flatten), false);
    empirePath.addPath(power.path);
  }

  function inside(rings, lon, lat) {
    let hit = false;
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[j];
        if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) hit = !hit;
      }
    }
    return hit;
  }

  for (const city of DATA.cities) Object.assign(city, project(city.lon, city.lat));

  const powerAt = (lon, lat) => EVERYONE.find((p) => inside(p.rings, lon, lat)) || null;

  // `power` holds a province now, and `homeland` is the one whose outline it is part of.
  const provinces = CAMPAIGN.regions.map(([name, lon, lat]) => ({
    name,
    power: powerAt(lon, lat),
    homeland: powerAt(lon, lat),
    capital: DATA.cities.find((c) => c.name === CAMPAIGN.provincialCapitals[name]),
    store: 0, // grain held in the provincial capital
    unrest: 0,
    path: pathOf(ringsOf(PROVINCES.outlines[name]))
  }));
  // Every city belongs to the province it stands in, and brings its people with it.
  const holders = new Map(DATA.cities.map((c) => [c, powerAt(c.lon, c.lat)]));
  for (const v of provinces) {
    const rings = ringsOf(PROVINCES.outlines[v.name]);
    v.cities = DATA.cities.filter((c) => holders.get(c) === v.power && inside(rings, c.lon, c.lat));
    v.population = v.cities.reduce((sum, c) => sum + c.population, 0);
  }
  // What lies beyond the frontiers, one to a people. They have no farms or stores.
  const territories = TRIBES.map((tribe) => ({
    name: tribe.region[0],
    power: tribe,
    capital: DATA.cities.find((c) => c.name === tribe.seat[0]),
    path: tribe.path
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
    if (!hit(landPath)) return null;
    if (!hit(empirePath)) return territories.find((v) => hit(v.path)) || null;
    return provinces.find((v) => hit(v.path) && hit(v.homeland.path)) || null;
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

  const [left, right, top, bottom] = CAMPAIGN.bounds.map((p) => project(...p));
  const WORLD = { x0: left.x, x1: right.x, y0: top.y, y1: bottom.y };

  const provincesOf = (power) => provinces.filter((v) => v.power === power);

  const ground = ARMIES.createGround({ landPath, lakePath, peaks, bounds: WORLD });

  Object.assign(window.PHALANX, {
    project, landPath, lakePath, riverPath, empirePath, powerAt, provinces, territories, provincesOf, governs, farms,
    farmsOf, provinceAt, peaks, WORLD, ground
  });
})();

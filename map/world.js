/*
 * The world: nations, provinces, cities and mountains, placed on the map.
 *
 * Longitude/latitude run through a conic projection once, at load, giving
 * "world" units. The camera then turns world into screen.
 */
(() => {
  const { CONTENT } = window.GAME;
  const { coast, shapes, mountains } = CONTENT;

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

  /** Lines or outlines, each a flat list of longitude, latitude... in 1/100 degree. */
  function shapePath(lines, close) {
    const path = new Path2D();
    for (const s of lines) {
      for (let i = 0; i < s.length; i += 2) {
        const p = project(s[i] / 100, s[i + 1] / 100);
        if (i === 0) path.moveTo(p.x, p.y);
        else path.lineTo(p.x, p.y);
      }
      if (close) path.closePath();
    }
    return path;
  }

  /** The box around some outlines: most points can be told apart by it, which is quick. */
  function boxOf(lines) {
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const s of lines) {
      for (let i = 0; i < s.length; i += 2) {
        const p = project(s[i] / 100, s[i + 1] / 100);
        box.x0 = Math.min(box.x0, p.x);
        box.x1 = Math.max(box.x1, p.x);
        box.y0 = Math.min(box.y0, p.y);
        box.y1 = Math.max(box.y1, p.y);
      }
    }
    return box;
  }

  const landPath = shapePath(coast.land, true);
  const lakePath = shapePath(coast.lakes, true);
  const riverPath = shapePath(coast.rivers, false);

  // Cities worth a name on the whole map, and those worth one a little closer
  const GREAT_CITY = 450;
  const LARGE_CITY = 60;

  const governedPath = new Path2D(); // all the land that belongs to somebody
  const nations = CONTENT.nations.map((n) => {
    const nation = {
      ...n,
      great: Boolean(n.great),
      fill: n.colour + 'b8',
      middle: project(...n.at),
      path: shapePath(shapes.nations[n.id].outline, true),
      borders: shapePath(shapes.nations[n.id].borders, false)
    };
    governedPath.addPath(nation.path);
    nation.provinces = n.provinces.map(([name, at, list]) => {
      const province = { name, nation, home: nation, occupier: null, middle: project(...at), path: shapePath(shapes.provinces[name], true), box: boxOf(shapes.provinces[name]) };
      province.cities = list.map(([city, modern, lon, lat, thousands, port], i) => ({
        id: n.id + '/' + city,
        name: city,
        modern,
        province,
        port: Boolean(port),
        population: thousands * 1000,
        isCapital: city === n.capital,
        isProvincial: i === 0,
        tier: thousands >= GREAT_CITY || (n.great && city === n.capital) ? 1
          : thousands >= LARGE_CITY || i === 0 || city === n.capital ? 2 : 3,
        ...project(lon, lat)
      }));
      return province;
    });
    nation.land = [...nation.provinces]; // what its outline holds, whoever rules it later
    nation.cities = nation.provinces.flatMap((v) => v.cities);
    return nation;
  });
  const provinces = nations.flatMap((n) => n.provinces);
  const cities = nations.flatMap((n) => n.cities);

  // Hit tests run on their own untransformed canvas, in world units.
  const hitTest = document.createElement('canvas').getContext('2d');

  // The coast is long, so its lines are sorted into rows: a point is on land if it has an
  // odd number of them to its right.
  const ROW = 4;
  const coastRows = new Map();
  for (const s of coast.land) {
    const points = Array.from({ length: s.length / 2 }, (_, i) => project(s[i * 2] / 100, s[i * 2 + 1] / 100));
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      for (let r = Math.floor(Math.min(a.y, b.y) / ROW); r <= Math.floor(Math.max(a.y, b.y) / ROW); r++) {
        if (!coastRows.has(r)) coastRows.set(r, []);
        coastRows.get(r).push([a, b]);
      }
    });
  }
  function isLand(p) {
    let inside = false;
    for (const [a, b] of coastRows.get(Math.floor(p.y / ROW)) || []) {
      if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) inside = !inside;
    }
    return inside;
  }
  /** Whether men can stand here: on land, and not in a lake. */
  const isDry = (p) => isLand(p) && !hitTest.isPointInPath(lakePath, p.x, p.y);
  function provinceAt(p) {
    const hit = (path) => hitTest.isPointInPath(path, p.x, p.y);
    const within = ({ x0, y0, x1, y1 }) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
    const found = provinces.find((v) => within(v.box) && hit(v.path) && hit(v.home.path)) || null;
    return found && isLand(p) ? found : null;
  }

  // --- Land that changes hands. The map has to be drawn again after these ----

  /** Puts a nation under the protection of another, in a lighter shade of its colour. */
  function protect(nation, by) {
    nation.under = by.id;
    const light = [1, 3, 5].map((i) => Math.round(parseInt(by.colour.slice(i, i + 2), 16) * 0.65 + 255 * 0.35).toString(16).padStart(2, '0'));
    nation.fill = '#' + light.join('') + 'b8';
  }
  function cede(province, nation) {
    province.nation.provinces = province.nation.provinces.filter((v) => v !== province);
    province.nation = nation;
    province.occupier = null;
    nation.provinces.push(province);
  }

  // Peaks are scattered along each ridge once, so they never move.
  const peaks = [];
  {
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const { size, line } of mountains) {
      const pts = line.map((p) => project(...p));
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

  const boxAround = (west, east, north, south) => ({ x0: project(...west).x, x1: project(...east).x, y0: project(...north).y, y1: project(...south).y });
  // What it opens on: most of Europe and the Mediterranean
  const OPENING = boxAround([-11, 38], [55, 31], [19, 62], [33, 26.2]);
  // The whole map, when zoomed out as far as it goes
  const WORLD = boxAround([-10, 29.9], [59, 28.6], [19, 65.4], [33, 23.6]);
  // How far it can be moved when closer. The borders stop at 67.9° north, so this stops a little short.
  const REACH = boxAround([-10, 29.9], [73, 40.5], [19, 67.1], [33, 23.6]);

  Object.assign(window.GAME, {
    project, landPath, lakePath, riverPath, governedPath, nations, provinces, cities, isDry, provinceAt, protect, cede, peaks, WORLD, REACH, OPENING
  });
})();

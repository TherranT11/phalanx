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

  const landPath = shapePath(coast.land, true);
  const lakePath = shapePath(coast.lakes, true);
  const riverPath = shapePath(coast.rivers, false);

  // Cities worth a name on the whole map, and those worth one a little closer
  const GREAT_CITY = 150;
  const LARGE_CITY = 40;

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
      const province = { name, nation, middle: project(...at), path: shapePath(shapes.provinces[name], true) };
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
      province.capital = province.cities[0];
      province.population = province.cities.reduce((sum, c) => sum + c.population, 0);
      return province;
    });
    nation.cities = nation.provinces.flatMap((v) => v.cities);
    nation.capital = nation.cities.find((c) => c.isCapital);
    return nation;
  });
  const provinces = nations.flatMap((n) => n.provinces);
  const cities = nations.flatMap((n) => n.cities);
  const citiesById = new Map(cities.map((c) => [c.id, c]));
  const cityNamed = (id) => citiesById.get(id) || null;
  const nationNamed = (id) => nations.find((n) => n.id === id) || null;

  // Hit tests run on their own untransformed canvas, in world units.
  const hitTest = document.createElement('canvas').getContext('2d');
  const isLand = (p) => hitTest.isPointInPath(landPath, p.x, p.y);
  function provinceAt(p) {
    const hit = (path) => hitTest.isPointInPath(path, p.x, p.y);
    if (!hit(landPath)) return null;
    return provinces.find((v) => hit(v.path) && hit(v.nation.path)) || null;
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

  // How far the map can be seen: west, east, north and south. The coastline data stops near
  // 65° north, so cities go no further than that, and the view stops a little short.
  const [left, right, top, bottom] = [[-11, 38], [55, 31], [19, 62], [33, 26.2]].map((p) => project(...p));
  const WORLD = { x0: left.x, x1: right.x, y0: top.y, y1: bottom.y };

  Object.assign(window.GAME, {
    project, landPath, lakePath, riverPath, governedPath, nations, nationNamed, provinces, cities, cityNamed, isLand, provinceAt, peaks, WORLD
  });
})();

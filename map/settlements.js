/*
 * Where peoples have settled inside the empires: the part of a province nearest their
 * old land takes their colour and name. How much is SHARE.
 */
(() => {
  const { TRIBES, toneOf, EMPIRES, relation, provinceAt, project } = window.PHALANX;

  const PROVINCES = window.EMPIRE_PROVINCES;

  const SHARE = 0.35; // of the province
  const GRID = 45;    // points tried across a province, each way

  /** Peoples settled in a province, in the order of the list. */
  const settlersIn = (v) => TRIBES.filter((t) => EMPIRES.some((p) => relation(t, p)?.home === v.name));

  const pointsOf = new Map(); // province -> points spread evenly over it

  function pointsIn(v) {
    if (pointsOf.has(v)) return pointsOf.get(v);
    const ring = PROVINCES.outlines[v.name].flat(Array.isArray(PROVINCES.outlines[v.name][0][0]) ? 1 : 0);
    const lons = ring.map((p) => p[0]);
    const lats = ring.map((p) => p[1]);
    const a = project(Math.min(...lons), Math.max(...lats));
    const b = project(Math.max(...lons), Math.min(...lats));
    const points = [];
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const p = { x: a.x + (b.x - a.x) * (i + 0.5) / GRID, y: a.y + (b.y - a.y) * (j + 0.5) / GRID };
        if (provinceAt(p) === v) points.push(p);
      }
    }
    pointsOf.set(v, points);
    return points;
  }

  /** An uneven circle about a people's old land, big enough to take in their share. */
  function outline(from, reach, towards) {
    const path = new Path2D();
    const steps = Math.ceil(reach * Math.PI * 2 / 4);
    const start = Math.atan2(towards.y - from.y, towards.x - from.x) + Math.PI; // the join is on the far side
    for (let i = 0; i < steps; i++) {
      const along = i * 4;
      const r = reach + 5 * Math.sin(along / 19) + 3 * Math.sin(along / 7.3);
      const angle = start + (i / steps) * Math.PI * 2;
      path.lineTo(from.x + r * Math.cos(angle), from.y + r * Math.sin(angle));
    }
    path.closePath();
    return path;
  }

  /** Every settlement: { tribe, province, path, at }, with `at` the middle of it. */
  function survey(settled) {
    return settled.flatMap(({ v, tribes }) => {
      let free = pointsIn(v);
      const size = Math.floor(free.length * Math.min(SHARE, 0.8 / tribes.length));
      return tribes.map((tribe) => {
        const from = tribe.capitalAt ??= project(...tribe.seat.slice(2, 4));
        const far = (p) => Math.hypot(p.x - from.x, p.y - from.y);
        const nearest = free.slice().sort((p, q) => far(p) - far(q));
        const taken = nearest.slice(0, size);
        free = nearest.slice(size);
        const middle = (key) => taken.reduce((sum, p) => sum + p[key], 0) / taken.length;
        const at = { x: middle('x'), y: middle('y') };
        return { tribe, province: v, at, path: outline(from, far(taken[taken.length - 1]), at) };
      }).reverse(); // drawn with the first on top
    });
  }

  let known = '';
  let settlements = [];

  /** Look again at who has settled where, and who holds each province. True if anything has changed. */
  function surveySettlements(provinces) {
    const settled = provinces.map((v) => ({ v, tribes: settlersIn(v) })).filter(({ tribes }) => tribes.length);
    const now = [...settled.map(({ v, tribes }) => v.name + ':' + tribes.map((t) => t.id)),
      ...provinces.filter((v) => v.power !== v.homeland).map((v) => v.name + '=' + v.power.id)].join(';');
    if (now === known) return false;
    known = now;
    settlements = survey(settled);
    return true;
  }

  const settlementsNow = () => settlements;

  /** `land` is what bare ground looks like, which goes under their colour. */
  function drawSettlements(c, px, land) {
    for (const { tribe, province, path } of settlements) {
      c.save();
      c.clip(province.homeland.path);
      c.clip(province.path);
      c.fillStyle = land;
      c.fill(path);
      c.fillStyle = toneOf(tribe).fill;
      c.fill(path);
      c.strokeStyle = 'rgba(38, 28, 16, 0.75)';
      c.lineWidth = 1.8 * px;
      c.setLineDash([6 * px, 5 * px]);
      c.stroke(path);
      c.restore();
    }
  }

  Object.assign(window.PHALANX, { settlersIn, surveySettlements, settlementsNow, drawSettlements });
})();

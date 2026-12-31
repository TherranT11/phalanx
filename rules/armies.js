/*
 * Armies: how they look, and how they find their way across the map.
 *
 * Armies stand at a point on the map, in the same world units as game/world.js.
 * They may stand anywhere on land except on a mountain. Mountains and narrow
 * straits can be crossed slowly, but not stopped on; open sea cannot be crossed.
 */
(() => {
  const RULES = {
    marchPerTurn: 220,  // world units per season; 40 units is about 111 km
    slowGround: 3,      // mountains and straits cost this many times more
    straitReach: 6.5,   // how far from shore an army can be ferried (18 km, so 36 km between shores)
    cell: 4             // size of a path-finding square
  };

  // --- Artwork --------------------------------------------------------------

  const ART_W = 180;
  const ART_H = 82;
  // Feet of the front rank, as a fraction of the picture's height.
  const ART_FEET = 0.88;

  const TUNICS = {
    west: ['#8f2d24', '#a5372b', '#7a241d', '#9e2a22'],
    east: ['#6b3a86', '#7f4a9c', '#56306f', '#743f92'],
    carthage: ['#e4d8bb', '#d3c39c', '#6b3a86', '#efe6d0'] // linen, and Tyrian purple
  };

  const SOLDIER = `
    <g id="soldier">
      <ellipse cx="0" cy="24" rx="11" ry="4.5" fill="rgba(20, 14, 10, 0.35)"/>
      <line x1="11" y1="22" x2="11" y2="-26" stroke="#4a311d" stroke-width="2.4" stroke-linecap="round"/>
      <polygon points="11,-33 7.5,-23 14.5,-23" fill="#cfd5dc" stroke="#261911" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="-6" y="12" width="4" height="10" rx="1.5" fill="#2b211b" stroke="#261911" stroke-width="1.4"/>
      <rect x="2" y="12" width="4" height="10" rx="1.5" fill="#2b211b" stroke="#261911" stroke-width="1.4"/>
      <rect x="-8" y="0" width="16" height="14" rx="3" fill="var(--tunic)" stroke="#261911" stroke-width="1.8"/>
      <circle cx="0" cy="-7" r="6.2" fill="#e6be9a" stroke="#261911" stroke-width="1.8"/>
      <path d="M-7.5 -8 A7.5 7.5 0 0 1 7.5 -8 Z" fill="#c99b3b" stroke="#261911" stroke-width="1.8"/>
      <circle cx="-7" cy="8" r="9.5" fill="var(--shield)" stroke="#261911" stroke-width="2"/>
      <circle cx="-7" cy="8" r="6.5" fill="var(--inner)" stroke="#261911" stroke-width="1.4"/>
      <circle cx="-7" cy="8" r="2.6" fill="#e5be57" stroke="#261911" stroke-width="1.2"/>
    </g>`;

  // x, y, shield, shield centre: back rank first
  const RANKS = [
    [48, 38, '#355c8a', '#e6dec8'], [74, 37, '#3d6b47', '#e6dec8'],
    [100, 37, '#8f2d24', '#e5be57'], [126, 38, '#c99b3b', '#7c241d'],
    [34, 52, '#e6dec8', '#8f2d24'], [62, 53, '#8f2d24', '#e5be57'],
    [90, 53, '#3d6b47', '#e5be57'], [118, 53, '#355c8a', '#e5be57'],
    [144, 52, '#c99b3b', '#355c8a']
  ];

  /** Nine legionaries and an officer, in a side's tunics. */
  function romans(tunics) {
    const soldier = (x, y, tunic, shield, inner) =>
      `<use href="#soldier" x="${x}" y="${y}" style="--tunic:${tunic};--shield:${shield};--inner:${inner}"/>`;
    return `<defs>${SOLDIER}</defs>
      ${RANKS.map(([x, y, s, i], n) => soldier(x, y, tunics[n % tunics.length], s, i)).join('')}
      <g transform="translate(18, 47)">
        ${soldier(0, 0, tunics[3], '#e6dec8', tunics[0])}
        <ellipse cx="0" cy="-16.5" rx="9.5" ry="3.4" fill="#c92a2a" stroke="#261911" stroke-width="1.6"/>
      </g>`;
  }

  // Eastern foot: pointed helmet with mail at the neck, beard, long belted robe
  // over trousers, and either a spear with a tall wicker shield or a bow.
  const EASTERN_BODY = `
      <ellipse cx="0" cy="24" rx="11" ry="4.5" fill="rgba(20, 14, 10, 0.35)" stroke="none"/>
      <path d="M-6 14H-1V22H-7ZM1 14H6L7 22H1Z" fill="var(--trousers)"/>
      <path d="M-7 -1H7L10 16H-10Z" fill="var(--robe)"/>
      <path d="M-8.500 7H8.500" stroke="#f0c95a" stroke-width="2.200"/>
      <path d="M-8 -8L-9 0Q0 4 9 0L8 -8Z" fill="#8f979e"/>
      <circle cx="0" cy="-7" r="5.600" fill="#c08a5e"/>
      <path d="M-5.500 -5Q-5 3 0 5Q5 3 5.500 -5Q0 -2 -5.500 -5Z" fill="#2b1d14" stroke-width="1"/>
      <path d="M-7 -11Q-6 -18 0 -26Q6 -18 7 -11Z" fill="#c4cad0"/>
      <path d="M-7 -11.500H7" stroke="#c99b3b" stroke-width="2.600"/>`;
  const EASTERN_LINE = 'stroke="#261911" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round"';
  const EASTERNERS = `
    <g id="spearman" ${EASTERN_LINE}>
      <path d="M12 22V-26" stroke="#4a311d" stroke-width="2.400"/>
      <path d="M12 -34L8.500 -24H15.500Z" fill="#cfd5dc"/>
      ${EASTERN_BODY}
      <path d="M-14 -3Q-7 -7 0 -3V17Q-7 21 -14 17Z" fill="var(--shield)" stroke-width="1.900"/>
      <path d="M-14 2.500H0M-14 7H0M-14 11.500H0" stroke="var(--weave)" stroke-width="1.700"/>
      <path d="M-7 -5V19" stroke="var(--weave)" stroke-width="1.500"/>
    </g>
    <g id="archer" ${EASTERN_LINE}>
      <path d="M6 -4L13 -11L16 -8L10 2Z" fill="#8a5a2e"/>
      <path d="M12 -10L15 -16M14 -9L18 -14" stroke="#e9dcc0" stroke-width="1.800"/>
      ${EASTERN_BODY}
      <path d="M-9 -14Q-21 -9 -13 3Q-21 13 -9 18" fill="none" stroke="#261911" stroke-width="4.200"/>
      <path d="M-9 -14Q-21 -9 -13 3Q-21 13 -9 18" fill="none" stroke="#b4762f" stroke-width="2.200"/>
      <path d="M-9 -14V18" stroke="#efe6d0" stroke-width="1"/>
      <path d="M-8 3H-14" stroke="#c08a5e" stroke-width="3"/>
    </g>`;

  // kind, x, y, robe, trousers, shield, weave: back rank first
  const EASTERN_RANKS = [
    ['archer', 48, 38, '#b23a66', '#3f6d74'], ['archer', 74, 37, '#c95a86', '#e2cf9f'],
    ['archer', 100, 37, '#9c2f58', '#3f6d74'], ['archer', 126, 38, '#c95a86', '#7a4a86'],
    ['spearman', 34, 52, '#c2406f', '#e2cf9f', '#d9b36a', '#8a5f28'],
    ['spearman', 62, 53, '#9c2f58', '#3f6d74', '#2f7f86', '#f0d27a'],
    ['spearman', 90, 53, '#d2628b', '#7a4a86', '#d9b36a', '#8a5f28'],
    ['spearman', 118, 53, '#b23a66', '#e2cf9f', '#2f7f86', '#f0d27a'],
    ['spearman', 146, 52, '#c2406f', '#3f6d74', '#d9b36a', '#8a5f28']
  ];

  function parthians() {
    const soldier = ([kind, x, y, robe, trousers, shield = '', weave = '']) =>
      `<use href="#${kind}" x="${x}" y="${y}"
        style="--robe:${robe};--trousers:${trousers};--shield:${shield};--weave:${weave}"/>`;
    return `<defs>${EASTERNERS}</defs>${EASTERN_RANKS.map(soldier).join('')}`;
  }

  // A mob, not an army: bare heads and straw hats, ragged tunics, and whatever
  // came to hand - pitchforks, clubs and torches.
  const REBEL_BODY = `
      <ellipse cx="0" cy="24" rx="11" ry="4.500" fill="rgba(20, 14, 10, 0.35)" stroke="none"/>
      <path d="M-5 13H-1V22H-5ZM1 13H5V22H1Z" fill="#c69a72"/>
      <path d="M-7 -1H7L8 15L5 12L2 16L-1 12L-4 16L-8 13Z" fill="var(--tunic)"/>
      <path d="M-7.500 7H7.500" stroke="#3b2a1a" stroke-width="2"/>
      <circle cx="0" cy="-7" r="6" fill="#dcae86"/>`;
  const REBEL_HAIR = '<path d="M-6.500 -6Q-8 -15 0 -15Q8 -15 6.500 -6Q3 -10 -6.500 -6Z" fill="#4a3120"/>';
  const REBEL_HAT = '<path d="M-11 -9Q0 -13 11 -9L5 -11Q4 -18 0 -18Q-4 -18 -5 -11Z" fill="#e0bd62"/>';
  const REBEL_KIT = `
    <g id="fork" ${EASTERN_LINE}>
      <path d="M11 22V-20" stroke="#6b4a2a" stroke-width="2.600"/>
      <path d="M6 -31V-23Q6 -19 11 -19Q16 -19 16 -23V-31M11 -19V-32" fill="none" stroke="#261911" stroke-width="3.400"/>
      <path d="M6 -31V-23Q6 -19 11 -19Q16 -19 16 -23V-31M11 -19V-32" fill="none" stroke="#aeb4ba" stroke-width="1.500"/>
      ${REBEL_BODY}${REBEL_HAT}
    </g>
    <g id="club" ${EASTERN_LINE}>
      <path d="M8 6L14 -14Q19 -17 19 -10L11 8Z" fill="#8a5f35"/>
      ${REBEL_BODY}${REBEL_HAIR}
    </g>
    <g id="torch" ${EASTERN_LINE}>
      <path d="M10 8V-13" stroke="#6b4a2a" stroke-width="3"/>
      <path d="M10 -12Q3 -17 8 -23Q9 -28 12 -31Q12 -25 16 -21Q18 -15 10 -12Z" fill="#f08a24"/>
      <path d="M10 -13Q7 -17 10.500 -22Q14 -17 10 -13Z" fill="#ffe07a" stroke="none"/>
      ${REBEL_BODY}${REBEL_HAIR}
    </g>`;

  // kind, x, y, tunic: back rank first
  const REBEL_RANKS = [
    ['torch', 44, 38, '#7a6a45'], ['fork', 72, 36, '#5f6b4a'], ['club', 101, 38, '#8a6242'],
    ['fork', 128, 37, '#6d5a3c'], ['club', 28, 53, '#5f6b4a'], ['fork', 57, 52, '#8a6242'],
    ['torch', 88, 54, '#7a6a45'], ['club', 117, 52, '#6d5a3c'], ['fork', 146, 54, '#5f6b4a']
  ];

  const rebels = () => `<defs>${REBEL_KIT}</defs>` + REBEL_RANKS.map(([kind, x, y, tunic]) =>
    `<use href="#${kind}" x="${x}" y="${y}" style="--tunic:${tunic}"/>`).join('');

  // Warriors from beyond the frontier: bare-headed, in wool and fur, with painted
  // oval shields and either a spear or an axe.
  const WARRIOR_BODY = `
      <ellipse cx="0" cy="24" rx="11" ry="4.500" fill="rgba(20, 14, 10, 0.35)" stroke="none"/>
      <path d="M-6 13H-1V22H-6ZM1 13H6V22H1Z" fill="#6b5a45"/>
      <path d="M-7 -1H7L8.500 15H-8.500Z" fill="var(--tunic)"/>
      <path d="M-9 -1Q0 6 9 -1L8 4Q0 9 -8 4Z" fill="#8f7450"/>
      <circle cx="0" cy="-7" r="6" fill="#dcae86"/>
      <path d="M-7 -2Q-9 -15 0 -15Q9 -15 7 -2Q5 -9 0 -10Q-5 -9 -7 -2Z" fill="var(--hair)"/>
      <path d="M-14 -2Q-7 -8 0 -2V15Q-7 21 -14 15Z" fill="var(--shield)" stroke-width="1.900"/>
      <circle cx="-7" cy="6.500" r="3" fill="#cfd5dc"/>`;
  const WARRIORS = `
    <g id="spear" ${EASTERN_LINE}>
      <path d="M12 22V-24" stroke="#4a311d" stroke-width="2.400"/>
      <path d="M12 -33L8.500 -23H15.500Z" fill="#cfd5dc"/>${WARRIOR_BODY}
    </g>
    <g id="axe" ${EASTERN_LINE}>
      <path d="M12 12V-17" stroke="#4a311d" stroke-width="2.800"/>
      <path d="M11 -19Q19 -22 20 -11Q15 -13 11 -10Z" fill="#cfd5dc"/>${WARRIOR_BODY}
    </g>`;
  // kind, x, y, tunic, hair, shield: back rank first
  const WARRIOR_RANKS = [
    ['spear', 48, 38, '#6f7a52', '#5b3a20', '#a5442f'], ['axe', 76, 36, '#8b6a45', '#b5823c', '#d9c48a'],
    ['spear', 104, 38, '#5d6f78', '#3b2616', '#476b8a'], ['axe', 131, 37, '#7a5a48', '#8a4b24', '#c79b3e'],
    ['axe', 32, 53, '#5d6f78', '#8a4b24', '#476b8a'], ['spear', 61, 52, '#8b6a45', '#5b3a20', '#c79b3e'],
    ['axe', 91, 54, '#6f7a52', '#b5823c', '#a5442f'], ['spear', 120, 52, '#7a5a48', '#3b2616', '#d9c48a'],
    ['spear', 148, 53, '#6f7a52', '#5b3a20', '#476b8a']
  ];
  const warriors = () => `<defs>${WARRIORS}</defs>` + WARRIOR_RANKS.map(([kind, x, y, tunic, hair, shield]) =>
    `<use href="#${kind}" x="${x}" y="${y}" style="--tunic:${tunic};--hair:${hair};--shield:${shield}"/>`).join('');

  const TROOPS = {
    west: () => romans(TUNICS.west),
    east: () => romans(TUNICS.east),
    rome: () => romans(TUNICS.west),
    carthage: () => romans(TUNICS.carthage),
    parthia: parthians,
    rebels,
    tribes: warriors
  };

  /** Draws a power's troops once and returns the picture as a canvas. */
  function paintArmy(powerId, onReady) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ART_W} ${ART_H}"
      width="${ART_W * 3}" height="${ART_H * 3}">${TROOPS[powerId]()}</svg>`;
    const picture = document.createElement('canvas');
    picture.width = ART_W * 3;
    picture.height = ART_H * 3;
    const image = new Image();
    image.onload = () => {
      picture.getContext('2d').drawImage(image, 0, 0);
      onReady();
    };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return picture;
  }

  // --- Ground ---------------------------------------------------------------

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function createGround({ landPath, lakePath, peaks, bounds }) {
    const { cell } = RULES;
    const cols = Math.ceil((bounds.x1 - bounds.x0) / cell);
    const rows = Math.ceil((bounds.y1 - bounds.y0) / cell);
    const probe = document.createElement('canvas').getContext('2d');

    const onPeak = (p) => peaks.some((m) =>
      Math.hypot(p.x - m.x, p.y - (m.y - m.r * 0.2)) < m.r * 0.8);

    /** Why an army cannot stand at `p`, or null when it can. */
    function problemAt(p) {
      if (p.x < bounds.x0 || p.x > bounds.x1 || p.y < bounds.y0 || p.y > bounds.y1) {
        return 'That is beyond the edge of the known world.';
      }
      if (!probe.isPointInPath(landPath, p.x, p.y) || probe.isPointInPath(lakePath, p.x, p.y)) {
        return 'Armies cannot stand on water.';
      }
      if (onPeak(p)) return 'Armies cannot stand on mountains.';
      return null;
    }

    // One number per square: 1 open ground, slowGround for hard going, 0 impassable.
    const cost = (() => {
      const c = document.createElement('canvas');
      c.width = cols;
      c.height = rows;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.scale(1 / cell, 1 / cell);
      g.translate(-bounds.x0, -bounds.y0);
      g.lineJoin = 'round';
      // Red marks land, blue marks land plus the ferry distance around it.
      g.fillStyle = '#00f';
      g.strokeStyle = '#00f';
      g.lineWidth = RULES.straitReach * 2;
      g.fill(landPath);
      g.stroke(landPath);
      g.fillStyle = '#f0f';
      g.fill(landPath);
      g.fillStyle = '#000';
      g.fill(lakePath);
      const px = g.getImageData(0, 0, cols, rows).data;
      const out = new Uint8Array(cols * rows);
      for (let i = 0; i < out.length; i++) {
        if (px[i * 4] > 127) {
          const p = {
            x: bounds.x0 + ((i % cols) + 0.5) * cell,
            y: bounds.y0 + (Math.floor(i / cols) + 0.5) * cell
          };
          out[i] = onPeak(p) ? RULES.slowGround : 1;
        } else if (px[i * 4 + 2] > 127) out[i] = RULES.slowGround;
      }
      return out;
    })();

    const colOf = (x) => Math.max(0, Math.min(cols - 1, Math.floor((x - bounds.x0) / cell)));
    const rowOf = (y) => Math.max(0, Math.min(rows - 1, Math.floor((y - bounds.y0) / cell)));
    const cellOf = (p) => rowOf(p.y) * cols + colOf(p.x);
    const centre = (i) => ({
      x: bounds.x0 + ((i % cols) + 0.5) * cell,
      y: bounds.y0 + (Math.floor(i / cols) + 0.5) * cell
    });

    /** True when the straight line between two points is open ground all the way. */
    function openLine(a, b) {
      const steps = Math.ceil(dist(a, b) / (cell / 2));
      for (let s = 0; s <= steps; s++) {
        const k = steps ? s / steps : 0;
        if (cost[cellOf({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })] !== 1) return false;
      }
      return true;
    }

    /** Quickest route from one point to another (A*), or null if there is none. */
    function findRoute(from, to) {
      const start = cellOf(from);
      const goal = cellOf(to);
      const goalX = goal % cols;
      const goalY = Math.floor(goal / cols);
      const best = new Float32Array(cols * rows).fill(Infinity);
      const cameFrom = new Int32Array(cols * rows).fill(-1);
      const heap = [];
      const push = (i, f) => {
        let n = heap.push({ i, f }) - 1;
        while (n > 0) {
          const up = (n - 1) >> 1;
          if (heap[up].f <= heap[n].f) break;
          [heap[up], heap[n]] = [heap[n], heap[up]];
          n = up;
        }
      };
      const pop = () => {
        const top = heap[0];
        const last = heap.pop();
        if (heap.length) {
          heap[0] = last;
          for (let n = 0; ;) {
            let low = n;
            for (const kid of [n * 2 + 1, n * 2 + 2]) {
              if (kid < heap.length && heap[kid].f < heap[low].f) low = kid;
            }
            if (low === n) break;
            [heap[low], heap[n]] = [heap[n], heap[low]];
            n = low;
          }
        }
        return top;
      };
      const guess = (x, y) => {
        const dx = Math.abs(x - goalX);
        const dy = Math.abs(y - goalY);
        return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
      };

      best[start] = 0;
      push(start, 0);
      while (heap.length) {
        const { i, f } = pop();
        if (i === goal) break;
        const x = i % cols;
        const y = Math.floor(i / cols);
        if (f > best[i] + guess(x, y) + 1e-3) continue; // an outdated entry
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
            const n = ny * cols + nx;
            // The goal itself may be a sliver of coast the squares miss.
            const ground = cost[n] || (n === goal ? RULES.slowGround : 0);
            if (!ground) continue;
            const c = best[i] + ground * (dx && dy ? Math.SQRT2 : 1);
            if (c < best[n] - 1e-3) {
              best[n] = c;
              cameFrom[n] = i;
              push(n, c + guess(nx, ny));
            }
          }
        }
      }
      if (goal !== start && cameFrom[goal] < 0) return null;

      const squares = [{ x: to.x, y: to.y }];
      for (let i = cameFrom[goal]; i >= 0 && i !== start; i = cameFrom[i]) squares.unshift(centre(i));

      // Straighten the staircase of squares wherever the ground is open.
      const route = [];
      let at = { x: from.x, y: from.y };
      for (let i = 0; i < squares.length;) {
        let next = i;
        for (let j = Math.min(squares.length - 1, i + 120); j > i; j--) {
          if (openLine(at, squares[j])) {
            next = j;
            break;
          }
        }
        at = squares[next];
        route.push(at);
        i = next + 1;
      }
      return route;
    }

    /**
     * One season's march along a route. The army always ends somewhere it may
     * stand, so it halts short of a mountain or strait it cannot get across.
     * `speed` is a multiple of the normal pace. `toCity` means the route ends in
     * a city, where a traveller may stop even if it stands on the water's edge.
     * Returns where it ends, the rest of the route, and the ground it covered.
     */
    function march(from, route, speed = 1, toCity = false) {
      const STRIDE = 1;
      let left = RULES.marchPerTurn * speed;
      let at = { x: from.x, y: from.y };
      const rest = route.slice();
      const covered = [at];
      let halt = null;
      while (rest.length) {
        const d = dist(at, rest[0]);
        const stride = Math.min(STRIDE, d);
        left -= stride * (cost[cellOf(at)] || RULES.slowGround);
        // Out of time: stop, unless there has been nowhere to stand yet.
        if (left < 0 && halt) break;
        if (stride === d) at = rest.shift();
        else at = { x: at.x + ((rest[0].x - at.x) / d) * stride, y: at.y + ((rest[0].y - at.y) / d) * stride };
        covered.push(at);
        if (!problemAt(at) || (toCity && !rest.length)) halt = { at, rest: rest.slice(), covered: covered.length };
      }
      if (!halt) return { at: covered[0], rest: [], covered: [covered[0]] };
      return { at: halt.at, rest: halt.rest, covered: covered.slice(0, halt.covered) };
    }

    /** Where each season of a route would end. */
    function plan(from, route, speed, toCity) {
      const stops = [];
      for (let at = from, rest = route; rest.length && stops.length < 60;) {
        const season = march(at, rest, speed, toCity);
        ({ at, rest } = season);
        stops.push(season);
      }
      return stops;
    }

    return { problemAt, findRoute, march, plan };
  }

  window.EMPIRE_ARMIES = { ART_W, ART_H, ART_FEET, paintArmy, createGround };
})();

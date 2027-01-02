/*
 * The armies: drawing them in formation, and marching them over land.
 */
(() => {
  const { CONTENT, ctx, INK, redraw, reducedMotion, project, nations, isDry, REACH, cam, viewport, minScale, toScreen } = window.GAME;

  function picture(src) {
    const image = new Image();
    image.onload = redraw;
    image.src = src;
    return image;
  }
  const looks = Object.fromEntries(Object.entries(CONTENT.looks).map(([id, look]) => [id, {
    soldier: { ...look.soldier, image: picture(look.soldier.src) },
    officer: { ...look.officer, image: picture(look.officer.src) }
  }]));
  const flagOf = (id) => picture('data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 60 40">' + CONTENT.flags[id] + '</svg>'));

  const SOUTH = 5; // of the eight views, from north-west
  const armies = CONTENT.armies.map((a) => ({
    ...a,
    nation: nations.find((n) => n.id === a.nation),
    look: looks[a.look],
    flag: flagOf(a.nation),
    ...project(...a.at),
    facing: SOUTH,
    route: [], // the points it has yet to reach
    walked: 0
  }));
  let chosenArmy = null;
  const chooseArmy = (army) => {
    chosenArmy = army;
    redraw();
  };

  // --- Marching --------------------------------------------------------------

  const SPEED = 24; // world units a second: about 65 km
  const CELL = 7; // the size of the squares a route is sought on, in world units
  const across = Math.ceil((REACH.x1 - REACH.x0) / CELL);
  const down = Math.ceil((REACH.y1 - REACH.y0) / CELL);
  const middle = (i) => ({ x: REACH.x0 + (i % across + 0.5) * CELL, y: REACH.y0 + (Math.floor(i / across) + 0.5) * CELL });
  const dry = new Map(); // squares already looked at
  const isOpen = (i) => {
    if (!dry.has(i)) dry.set(i, isDry(middle(i)));
    return dry.get(i);
  };
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  /** Whether a straight line stays on dry land. */
  function isClear(a, b) {
    const steps = Math.ceil(distance(a, b) / 2);
    for (let i = 1; i < steps; i++) if (!isDry({ x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps })) return false;
    return true;
  }
  /** The square nearest to a point that can be walked to from it, or -1. */
  function squareBy(p) {
    const cx = Math.floor((p.x - REACH.x0) / CELL);
    const cy = Math.floor((p.y - REACH.y0) / CELL);
    let best = -1;
    for (let y = Math.max(0, cy - 2); y <= Math.min(down - 1, cy + 2); y++) {
      for (let x = Math.max(0, cx - 2); x <= Math.min(across - 1, cx + 2); x++) {
        const i = y * across + x;
        if ((best < 0 || distance(middle(i), p) < distance(middle(best), p)) && isOpen(i) && isClear(p, middle(i))) best = i;
      }
    }
    return best;
  }

  /** The way over land from one point to another, without its start, or null if there is none. */
  function findRoute(from, to) {
    if (!isDry(to)) return null;
    if (isClear(from, to)) return [to];
    const start = squareBy(from);
    const end = squareBy(to);
    if (start < 0 || end < 0) return null;

    // A* with a heap: the most promising square is always on top
    const goal = middle(end);
    const cost = new Map([[start, 0]]);
    const cameFrom = new Map();
    const done = new Set();
    const heap = [[distance(middle(start), goal), start]];
    const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]]; };
    const push = (item) => {
      let i = heap.push(item) - 1;
      for (let up = (i - 1) >> 1; i > 0 && heap[i][0] < heap[up][0]; i = up, up = (i - 1) >> 1) swap(i, up);
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let least = i;
          for (const child of [i * 2 + 1, i * 2 + 2]) if (child < heap.length && heap[child][0] < heap[least][0]) least = child;
          if (least === i) break;
          swap(i, least);
          i = least;
        }
      }
      return top[1];
    };
    while (heap.length) {
      const i = pop();
      if (i === end) break;
      if (done.has(i)) continue;
      done.add(i);
      const [x, y] = [i % across, Math.floor(i / across)];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const next = (y + dy) * across + x + dx;
          if ((!dx && !dy) || x + dx < 0 || x + dx >= across || y + dy < 0 || y + dy >= down || done.has(next) || !isOpen(next)) continue;
          const sum = cost.get(i) + Math.hypot(dx, dy) * CELL;
          if (sum >= (cost.get(next) ?? Infinity) || !isClear(middle(i), middle(next))) continue;
          cost.set(next, sum);
          cameFrom.set(next, i);
          push([sum + distance(middle(next), goal), next]);
        }
      }
    }
    if (start !== end && !cameFrom.has(end)) return null;
    const points = [to];
    for (let i = end; i !== undefined; i = cameFrom.get(i)) points.unshift(middle(i));

    // Cut the corners: from each point, go straight to the furthest that can be reached
    const route = [];
    let here = from;
    for (let i = 0; i < points.length;) {
      let far = i;
      while (far + 1 < points.length && isClear(here, points[far + 1])) far++;
      here = points[far];
      route.push(here);
      i = far + 1;
    }
    return route;
  }

  /** Send an army somewhere. Returns whether it can get there. */
  function march(army, to) {
    const route = findRoute(army, to);
    if (!route) return false;
    army.route = route;
    redraw();
    return true;
  }

  function moveArmies(dt) {
    for (const army of armies) {
      let left = SPEED * dt;
      while (army.route.length) {
        const [next] = army.route;
        const d = distance(army, next);
        const step = Math.min(d, left);
        if (d > 0.01) {
          army.facing = (Math.round((Math.atan2(next.y - army.y, next.x - army.x) * 180 / Math.PI + 135) / 45) + 8) % 8;
          army.x += (next.x - army.x) * step / d;
          army.y += (next.y - army.y) * step / d;
        }
        army.walked += step;
        redraw();
        if (d > left) break; // tired for this frame
        left -= step;
        army.route.shift();
      }
    }
  }

  // --- Drawing ---------------------------------------------------------------

  /** How an army looks now: how tall its men are, and where each stands, seen from the front man. */
  function formation(army) {
    const zoom = cam.scale / minScale();
    const tall = Math.round(Math.min(46, 24 + zoom * 4)); // in pixels
    // More men are seen from closer by
    const most = zoom < 1.7 ? 4 : zoom < 3 ? 9 : 16;
    const count = Math.min(army.units, most);
    const side = Math.ceil(Math.sqrt(count));
    // A diamond: ranks of 1, 2, 3... men and back to 1, each centred, from the front
    const spots = [];
    for (let rank = 0; spots.length < count; rank++) {
      const men = Math.min(rank + 1, side * 2 - 1 - rank, count - spots.length);
      for (let i = 0; i < men; i++) spots.push({ x: (i - (men - 1) / 2) * tall, y: -rank * tall * 0.3 });
    }
    const back = Math.min(...spots.map((s) => s.y));
    return { tall, spots, officer: { x: 0, y: back - tall * 0.42 } };
  }

  const PLATE = { font: "700 11px 'Cinzel', Georgia, serif", h: 19, flag: 18 };
  /** Where an army is on the screen, and the box around it. */
  function placed(army) {
    const shape = formation(army);
    const p = toScreen(army);
    const half = Math.max(...shape.spots.map((s) => Math.abs(s.x))) + shape.tall * 0.5;
    const text = army.plate + ' (' + army.units + ')';
    ctx.font = PLATE.font;
    const w = PLATE.flag + ctx.measureText(text).width + 17;
    const top = shape.officer.y - shape.tall * 1.5;
    const plate = { x: p.x - w / 2, y: p.y + top - PLATE.h, w, h: PLATE.h };
    const wide = Math.max(half, w / 2);
    return { army, p, text, plate, ...shape, box: { x: p.x - wide, y: plate.y, w: wide * 2, h: p.y - plate.y + 4 } };
  }
  const armyBoxes = () => armies.map((a) => placed(a).box);
  const armyAt = (x, y) => armies.find((a) => {
    const { box } = placed(a);
    return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  }) || null;

  /** All views of a man at a size, shrunk well once and then kept. */
  function shrunk(man, size) {
    const k = Math.round(size * viewport.dpr) / man.tall;
    if (man.small?.k !== k) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(man.image.naturalWidth * k);
      canvas.height = Math.ceil(man.h * k);
      const c = canvas.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(man.image, 0, 0, man.image.naturalWidth * k, man.h * k);
      man.small = { k, canvas };
    }
    return man.small;
  }

  function drawMan(man, view, x, y, size, hop) {
    if (!man.image.complete || !man.image.naturalWidth) return;
    ctx.fillStyle = 'rgba(30, 26, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y - 1, size * 0.27, size * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    const { canvas, k } = shrunk(man, size);
    const s = k / viewport.dpr;
    ctx.drawImage(canvas, view * man.w * k, 0, man.w * k, canvas.height, x - man.foot[0] * s, y - man.foot[1] * s - hop, man.w * s, canvas.height / viewport.dpr);
  }

  function drawRoute(army) {
    ctx.beginPath();
    ctx.moveTo(...Object.values(toScreen(army)));
    for (const point of army.route) ctx.lineTo(...Object.values(toScreen(point)));
    ctx.setLineDash([7, 6]);
    ctx.lineCap = 'round';
    for (const [colour, width] of [['rgba(30, 20, 12, 0.75)', 4.5], ['#ffe9a8', 2.2]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const end = toScreen(army.route[army.route.length - 1]);
    ctx.beginPath();
    ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9a8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();
  }

  function drawPlate({ army, plate, text }) {
    const chosen = army === chosenArmy;
    ctx.beginPath();
    ctx.roundRect(plate.x, plate.y, plate.w, plate.h, 5);
    ctx.fillStyle = 'rgba(52, 43, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = chosen ? '#ffe9a8' : '#b08a4a';
    ctx.lineWidth = chosen ? 2.2 : 1.2;
    ctx.stroke();
    if (army.flag.complete && army.flag.naturalWidth) ctx.drawImage(army.flag, plate.x + 5, plate.y + 4, PLATE.flag - 1.5, 11);
    ctx.font = PLATE.font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#faf0d7';
    ctx.fillText(text, plate.x + PLATE.flag + 9, plate.y + plate.h / 2 + 0.5);
  }

  function drawArmies() {
    const seen = armies.map(placed).sort((a, b) => a.p.y - b.p.y);
    for (const { army } of seen) if (army.route.length) drawRoute(army);
    for (const one of seen) {
      const { army, p, box, tall, spots, officer } = one;
      if (box.x > viewport.w || box.x + box.w < 0 || box.y > viewport.h || box.y + box.h < 0) continue;
      const marching = army.route.length > 0 && !reducedMotion;
      const step = (i) => (marching ? Math.abs(Math.sin(army.walked * 0.55 + i * 1.3)) * tall * 0.07 : 0);
      if (army === chosenArmy) {
        const middleY = (spots[0].y + officer.y) / 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + middleY, box.w / 2 + 3, -middleY + tall * 0.35, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 233, 168, 0.25)';
        ctx.fill();
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      drawMan(army.look.officer, 0, p.x + officer.x, p.y + officer.y, tall, step(0));
      [...spots].reverse().forEach((s, i) => drawMan(army.look.soldier, army.facing, p.x + s.x, p.y + s.y, tall, step(i + 1)));
      drawPlate(one);
    }
  }

  Object.assign(window.GAME, { armies, armyAt, armyBoxes, chooseArmy, march, moveArmies, drawArmies, getChosenArmy: () => chosenArmy });
})();

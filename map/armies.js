/*
 * The armies: drawing them in formation, and marching them over land.
 */
(() => {
  const { CONTENT, ctx, INK, redraw, reducedMotion, project, nations, isDry, provinceAt, REACH, cam, viewport, minScale, toScreen } = window.GAME;

  function picture(src) {
    const image = new Image();
    image.onload = redraw;
    image.src = src;
    return image;
  }
  const flagOf = (id) => picture('data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 60 40">' + CONTENT.flags[id] + '</svg>'));
  const isReady = (image) => image.complete && image.naturalWidth > 0;

  // Each nation's soldiers and officer. `sheet` is the finished picture, once it can be made.
  const pictures = Object.fromEntries(Object.values(CONTENT.looks).flatMap(({ soldier, officer }) => [soldier, officer]).map(({ src }) => [src, picture(src)]));
  const looks = Object.fromEntries(nations.map(({ id }) => {
    const look = CONTENT.looks[id] || CONTENT.looks.others;
    const flag = flagOf(id);
    const man = (one) => ({ ...one, image: pictures[one.src], uniform: CONTENT.uniforms[id], banner: one.flag && flag, sheet: null, small: new Map() });
    return [id, { flag, soldier: man(look.soldier), officer: man(look.officer) }];
  }));

  function newCanvas(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return { canvas, c: canvas.getContext('2d') };
  }

  /** The views of a man in his uniform, or null if his pictures have not loaded yet. */
  function sheetOf(man) {
    if (man.sheet || !isReady(man.image) || (man.banner && !isReady(man.banner))) return man.sheet;
    const { uniform, flag, h } = man;
    if (!uniform) return (man.sheet = man.image);
    const w = man.image.naturalWidth;
    const { canvas, c } = newCanvas(w, h);
    c.drawImage(man.image, 0, 0, w, h, 0, 0, w, h);
    // Dye each garment: its colour, in its shape, multiplied with the white cloth
    c.globalCompositeOperation = 'multiply';
    [uniform.cap, uniform.coat, uniform.trousers].forEach((colour, i) => {
      const dye = newCanvas(w, h);
      dye.c.drawImage(man.image, 0, h * (i + 1), w, h, 0, 0, w, h);
      dye.c.globalCompositeOperation = 'source-in';
      dye.c.fillStyle = colour;
      dye.c.fillRect(0, 0, w, h);
      c.drawImage(dye.canvas, 0, 0);
    });
    c.globalCompositeOperation = 'source-over';
    if (uniform.spike) c.drawImage(man.image, 0, h * 4, w, h, 0, 0, w, h);
    if (flag) {
      // The flag goes behind its outline, a strip for each column, so that it waves
      c.globalCompositeOperation = 'destination-over';
      const strip = man.banner.naturalWidth / flag.top.length;
      flag.top.forEach((top, i) => c.drawImage(man.banner, i * strip, 0, strip, man.banner.naturalHeight, flag.x + i, top, 1, flag.bottom[i] - top));
    }
    return (man.sheet = canvas);
  }

  const SOUTH = 5; // of the eight views, from north-west
  const armies = CONTENT.armies.map((a) => ({
    ...a,
    units: [...a.units], // by quality, from elite to conscript
    /** How many units it has in all. */
    get strength() { return this.units.reduce((x, y) => x + y, 0); },
    nation: nations.find((n) => n.id === a.nation),
    look: looks[a.nation],
    ...project(...a.at),
    facing: SOUTH,
    route: [], // the points it has yet to reach
    walked: 0,
    gone: 0, // how far it has come this season, in world units
    moved: false, // whether it has moved this season, known when the season ends
    byTrain: false // whether it travels by train this season
  }));
  let chosenArmy = null;
  const chooseArmy = (army) => {
    chosenArmy = army;
    redraw();
  };

  // --- Marching --------------------------------------------------------------

  const SPEED = 24; // world units a second: about 65 km
  const KM = 0.357; // world units in a km
  const { points, kinds, march: RANGE, train: TRAIN } = CONTENT.production;
  const SUPPLY = kinds.indexOf('Logistics & Supply');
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
  /** Whether a straight line stays on dry land, and in provinces where `isAllowed`. */
  function isClear(a, b, isAllowed) {
    const steps = Math.ceil(distance(a, b) / 2);
    for (let i = 1; i < steps; i++) {
      const p = { x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps };
      if (!isDry(p) || !isAllowed(provinceAt(p))) return false;
    }
    return true;
  }
  const edges = new Map(); // by two squares side by side: the provinces between them, or null if there is water
  /** Whether an army can go from one square to the next. */
  function isOpenEdge(i, next, isAllowed) {
    const key = Math.min(i, next) * across * down + Math.max(i, next);
    if (!edges.has(key)) {
      const crossed = new Set();
      edges.set(key, isClear(middle(i), middle(next), (v) => crossed.add(v)) ? [...crossed.add(provinceAt(middle(i))).add(provinceAt(middle(next)))] : null);
    }
    return Boolean(edges.get(key)?.every(isAllowed));
  }
  /** The square nearest to a point that can be walked to from it, or -1. */
  function squareBy(p, isAllowed) {
    const cx = Math.floor((p.x - REACH.x0) / CELL);
    const cy = Math.floor((p.y - REACH.y0) / CELL);
    let best = -1;
    for (let y = Math.max(0, cy - 2); y <= Math.min(down - 1, cy + 2); y++) {
      for (let x = Math.max(0, cx - 2); x <= Math.min(across - 1, cx + 2); x++) {
        const i = y * across + x;
        if ((best < 0 || distance(middle(i), p) < distance(middle(best), p)) && isOpen(i) && isAllowed(provinceAt(middle(i))) && isClear(p, middle(i), isAllowed)) best = i;
      }
    }
    return best;
  }

  /** The way over land from one point to another, without its start, or null if there is none. It goes only through provinces that `mayEnter`, and land that nobody governs. */
  function findRoute(from, to, mayEnter) {
    const here = provinceAt(from); // it can always leave where it is
    const isAllowed = (v) => !v || v === here || mayEnter(v);
    const goalIn = provinceAt(to);
    if (!isDry(to) || (goalIn && !mayEnter(goalIn))) return null;
    if (isClear(from, to, isAllowed)) return [to];
    const start = squareBy(from, isAllowed);
    const end = squareBy(to, isAllowed);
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
          if (sum >= (cost.get(next) ?? Infinity) || !isOpenEdge(i, next, isAllowed)) continue;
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
    let at = from;
    for (let i = 0; i < points.length;) {
      let far = i;
      while (far + 1 < points.length && isClear(at, points[far + 1], isAllowed)) far++;
      at = points[far];
      route.push(at);
      i = far + 1;
    }
    return route;
  }

  /** How many armies of a nation can travel by train in a season, and how many more still can in this one. */
  const trainsOf = (nation) => points[nation.id]?.[SUPPLY] || 0;
  const freeTrains = (nation) => Math.max(0, trainsOf(nation) - armies.filter((a) => a.nation === nation && a.byTrain).length);
  const canRide = (army) => army.byTrain || freeTrains(army.nation) > 0;
  let isHome = () => false; // whether trains of a nation run in a province. The rules of war set it, as with borders
  /** What a stretch of the way costs of a season's march: a third by train, which runs in the army's own land only. */
  const effort = (army, p) => (army.byTrain && isHome(army.nation, provinceAt(p)) ? 1 / TRAIN : 1);
  /** How far an army can still get this season on foot, and by train, in km. */
  const rangeOf = (army) => [1, TRAIN].map((times) => Math.max(0, Math.round((RANGE - army.gone / KM) * times)));

  const STRIDE = 3; // world units
  /** The part of a route that an army can go with what is left of its season. */
  function shorten(route, army) {
    const part = [];
    let most = RANGE * KM - army.gone;
    let here = army;
    for (const next of route) {
      const d = distance(here, next);
      const steps = Math.max(1, Math.ceil(d / STRIDE));
      const at = (i) => ({ x: here.x + (next.x - here.x) * i / steps, y: here.y + (next.y - here.y) * i / steps });
      for (let i = 0; i < steps; i++) {
        const cost = d / steps * effort(army, at(i + 0.5));
        if (cost > most) {
          const last = at(i + most / cost);
          if (distance(here, last) > 0.5) part.push(last);
          return part;
        }
        most -= cost;
      }
      part.push(next);
      here = next;
    }
    return part;
  }

  /** The season is over: every army is where it was going, and rested. */
  function restArmies() {
    for (const army of armies) {
      const end = army.route[army.route.length - 1];
      army.moved = army.gone > 0.5 || Boolean(end);
      if (end) Object.assign(army, { x: end.x, y: end.y });
      Object.assign(army, { route: [], gone: 0, byTrain: false });
    }
    redraw();
  }

  let bordersOf = () => () => true; // by nation: which provinces its armies may enter. The rules of war set it
  const setBorders = (rule, home) => {
    bordersOf = rule;
    isHome = home;
  };

  /**
   * Sends an army somewhere, as far as it can get this season. It goes by train if it has been given one, or if
   * `takesTrain`, when that is further than it can march and there is one for it. Returns whether there is a way.
   */
  function march(army, to, takesTrain = false) {
    const route = findRoute(army, to, bordersOf(army.nation));
    if (!route) return false;
    const length = route.reduce((all, p, i) => all + distance(i ? route[i - 1] : army, p), 0);
    if (takesTrain && length > rangeOf(army)[0] * KM && canRide(army) && isHome(army.nation, provinceAt(army))) army.byTrain = true;
    army.route = shorten(route, army);
    redraw();
    return true;
  }

  /** Gives an army a train for this season, or takes it back if it has not set off. Returns whether it has one. */
  function setTrain(army, isWanted) {
    if (isWanted ? canRide(army) : army.gone < 0.5) army.byTrain = isWanted;
    return army.byTrain;
  }

  function moveArmies(dt) {
    for (const army of armies) {
      let left = SPEED * (army.byTrain ? TRAIN : 1) * dt;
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
        army.gone += step * effort(army, army);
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
    const tall = Math.round(Math.min(46, 8 + zoom * 8)); // in pixels
    // More men are seen from closer by
    const most = zoom < 1.7 ? 4 : zoom < 3 ? 9 : 16;
    const count = Math.min(army.strength, most);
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

  // The name plate, in pixels at its full size. It shrinks along with the men.
  const PLATE = { font: 11, h: 19, flag: 18, pad: 17 };
  const plateFont = (k) => '700 ' + PLATE.font * k + "px 'Cinzel', Georgia, serif";
  /** Where an army is on the screen, and the box around it. */
  function placed(army) {
    const shape = formation(army);
    const p = toScreen(army);
    const half = Math.max(...shape.spots.map((s) => Math.abs(s.x))) + shape.tall * 0.5;
    // From afar there is room for the flag and the number of units only
    const isFar = cam.scale / minScale() < 1.7 && army !== chosenArmy;
    const text = isFar ? String(army.strength) : army.plate + ' (' + army.strength + ')';
    const k = Math.min(1, 0.55 + shape.tall / 90);
    ctx.font = plateFont(k);
    const w = (PLATE.flag + PLATE.pad) * k + ctx.measureText(text).width;
    const top = shape.officer.y - shape.tall * 1.5;
    const plate = { x: p.x - w / 2, y: p.y + top - PLATE.h * k, w, h: PLATE.h * k, k };
    const wide = Math.max(half, w / 2);
    const men = { x: p.x - half, y: p.y + shape.officer.y - shape.tall * 1.1, w: half * 2, h: shape.tall * 1.1 - shape.officer.y + 4 };
    return { army, p, text, plate, men, ...shape, box: { x: p.x - wide, y: plate.y, w: wide * 2, h: p.y - plate.y + 4 } };
  }
  const alive = () => armies.filter((a) => a.strength > 0); // an army without units is not on the map until it gets some
  const armyBoxes = () => alive().map(placed).flatMap(({ plate, men }) => [plate, men]);
  const isIn = (x, y) => (box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  /** The army at a point of the screen: of those that overlap, the one in front. */
  const armyAt = (x, y) => alive().sort((a, b) => b.y - a.y).find((a) => {
    const { plate, men } = placed(a);
    return [plate, men].some(isIn(x, y));
  }) || null;

  /** One view of a man at a size, shrunk well once and then kept until the size changes. */
  function shrunk(man, view, k) {
    if (man.k !== k) man.small.clear();
    man.k = k;
    if (!man.small.has(view)) {
      const { canvas, c } = newCanvas(Math.ceil(man.w * k), Math.ceil(man.h * k));
      c.imageSmoothingQuality = 'high';
      c.drawImage(man.sheet, view * man.w, 0, man.w, man.h, 0, 0, man.w * k, man.h * k);
      man.small.set(view, canvas);
    }
    return man.small.get(view);
  }

  function drawMan(man, view, x, y, size, hop) {
    if (!sheetOf(man)) return;
    ctx.fillStyle = 'rgba(30, 26, 16, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y - 1, size * 0.27, size * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    const k = Math.round(size * viewport.dpr) / man.tall;
    const canvas = shrunk(man, view, k);
    const s = k / viewport.dpr;
    ctx.drawImage(canvas, x - man.foot[0] * s, y - man.foot[1] * s - hop, canvas.width / viewport.dpr, canvas.height / viewport.dpr);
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

  /** How far the chosen army can still get, on foot and by train, as the crow flies. */
  function drawRange(army) {
    const { x, y } = toScreen(army);
    const [onFoot, byTrain] = rangeOf(army);
    for (const [km, dash] of [[onFoot, [3, 5]], [army.byTrain ? byTrain : 0, [14, 5, 3, 5]]]) {
      if (!km) continue;
      ctx.beginPath();
      ctx.arc(x, y, km * KM * cam.scale, 0, Math.PI * 2);
      ctx.setLineDash(dash);
      for (const [colour, width] of [['rgba(30, 20, 12, 0.55)', 3.5], ['#ffe9a8', 1.6]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }

  /** Around the capitals that the chosen army could take: how close it has to come. */
  function drawPrizes(army) {
    for (const { city, km } of window.GAME.campaign.getPrizes(army)) {
      const { x, y } = toScreen(city);
      ctx.beginPath();
      ctx.arc(x, y, km * KM * cam.scale, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(168, 40, 28, 0.13)';
      ctx.fill();
      for (const [colour, width] of [['rgba(30, 20, 12, 0.5)', 3.2], ['#e2573f', 1.6]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
  }

  function drawPlate({ army, plate, text }) {
    const chosen = army === chosenArmy;
    const { k } = plate;
    ctx.beginPath();
    ctx.roundRect(plate.x, plate.y, plate.w, plate.h, 5 * k);
    ctx.fillStyle = 'rgba(52, 43, 32, 0.94)';
    ctx.fill();
    ctx.strokeStyle = chosen ? '#ffe9a8' : '#b08a4a';
    ctx.lineWidth = chosen ? 2.2 : 1.2;
    ctx.stroke();
    if (isReady(army.look.flag)) ctx.drawImage(army.look.flag, plate.x + 5 * k, plate.y + 4 * k, (PLATE.flag - 1.5) * k, 11 * k);
    ctx.font = plateFont(k);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#faf0d7';
    ctx.fillText(text, plate.x + (PLATE.flag + 9) * k, plate.y + plate.h / 2 + 0.5);
  }

  function drawArmies() {
    const seen = alive().map(placed).sort((a, b) => a.p.y - b.p.y);
    if (chosenArmy && window.GAME.campaign.canLead(chosenArmy)) drawPrizes(chosenArmy);
    if (chosenArmy && !chosenArmy.route.length && window.GAME.campaign.canLead(chosenArmy)) drawRange(chosenArmy);
    for (const { army } of seen) if (army.route.length) drawRoute(army);
    for (const one of seen) {
      const { army, p, box, tall, spots, officer } = one;
      if (box.x > viewport.w || box.x + box.w < 0 || box.y > viewport.h || box.y + box.h < 0) continue;
      const marching = army.route.length > 0 && !reducedMotion;
      const step = (i) => (marching ? Math.abs(Math.sin(army.walked * 0.55 + i * 1.3)) * tall * 0.07 : 0);
      drawMan(army.look.officer, 0, p.x + officer.x, p.y + officer.y, tall, step(0));
      [...spots].reverse().forEach((s, i) => drawMan(army.look.soldier, army.facing, p.x + s.x, p.y + s.y, tall, step(i + 1)));
      drawPlate(one);
    }
  }

  Object.assign(window.GAME, { KM, armies, sheetOf, armyAt, armyBoxes, chooseArmy, findRoute, setBorders, march, trainsOf, freeTrains, canRide, rangeOf, setTrain, restArmies, moveArmies, drawArmies, getChosenArmy: () => chosenArmy });
})();

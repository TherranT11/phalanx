/*
 * Draws small groups of soldiers: the standing armies, in the uniform and under the flag of
 * their nation, and rebels wherever there is a revolt. One figure stands for every 10,000.
 * Figures are about 50 units tall, and stand with their feet at 0, 0. What they wear is in
 * data/armies.js, and the rebels' flags in data/unrest.js.
 */
(() => {
  const { CONTENT, viewport, ctx: map } = window.GAME;
  let ctx = map; // or a picture being drawn to keep
  const { flags: torn, turbans } = CONTENT.unrest;
  const { looks, perFigure } = CONTENT.armies;
  const LINE = '#2b1a12';
  const SKIN = '#f0b98d';
  const RED = '#d8343a';
  const WHITE = '#f6f0e2';
  const WOOD = '#8a4f2d';
  const STEEL = '#a9adb0';
  const GOLD = '#e6b93c';

  /** A filled shape with an ink outline, through points: [x, y] is a line, [cx, cy, x, y] a curve. */
  function shape(fill, points, { open = false, width = 1.7 } = {}) {
    ctx.beginPath();
    points.forEach((p, i) => {
      if (!i) ctx.moveTo(...p);
      else if (p.length === 4) ctx.quadraticCurveTo(...p);
      else ctx.lineTo(...p);
    });
    if (!open) ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = LINE;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function disc(fill, x, y, rx, ry = rx, width = 1.7) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (!width) return;
    ctx.strokeStyle = LINE;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  /** A thick line with an ink edge, for arms, straps and poles. */
  function bar(colour, width, ...points) {
    for (const [style, w] of [[LINE, width + 2.7], [colour, width]]) {
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }
  function cockade(x, y, [inner, middle, outer] = ['#2f55a4', WHITE, RED]) {
    disc(outer, x, y, 3.6, 3.6, 1);
    disc(middle, x, y, 2.4, 2.4, 0);
    disc(inner, x, y, 1.2, 1.2, 0);
  }

  const peak = () => shape('#1f232a', [[-9.5, -44], [0, -47.5, 9.5, -44], [0, -40.5, -9.5, -44]], { width: 1.6 });

  /** Each takes the colours of a cockade, or the trimming of a uniform. */
  const hats = {
    cap() {
      shape(RED, [[-9.5, -44], [-10, -55, 0, -56], [9, -57, 12, -49], [13, -44, 9.5, -43], [0, -46, -9.5, -44]]);
      bar('#e8565a', 1.6, [-8.6, -43.6], [0, -45.4], [8.6, -43.6]);
    },
    ragged(stripes) {
      shape('#33231a', [[-10, -46], [-12, -36, -9, -32], [-8, -38], [-6, -44], [6, -44], [8, -38], [10, -32], [12, -38, 10, -46]]);
      hats.cap();
      cockade(-3, -50, stripes);
    },
    shako(stripes, trim) {
      shape('#343a44', [[-9, -44], [-10.5, -59], [0, -62, 10.5, -59], [9, -44], [0, -47, -9, -44]]);
      peak();
      shape(null, [[-6, -54], [0, -48, 6, -54]], { open: true, width: 1 });
      cockade(0, -57, stripes);
      if (trim) disc(trim, 0, -63, 2.8);
    },
    brim(_, trim) { // old brown felt, or black with a feather in uniform
      if (trim) disc(trim, 7, -57, 2.2, 5.5, 1.2);
      disc(trim ? '#26262b' : '#6f5a46', 0, -45.5, 15, 4);
      shape(trim ? '#303138' : '#7d6650', [[-8, -46], [-8, -56, 0, -56], [8, -56, 8, -46], [0, -44, -8, -46]]);
    },
    plume(_, trim) { // a tall shako, with a brass plate and a plume
      disc(trim, 0, -66, 2.8, 7);
      shape('#2b2f36', [[-9, -44], [-9.5, -61], [0, -63.5, 9.5, -61], [9, -44], [0, -47, -9, -44]]);
      peak();
      disc(GOLD, 0, -54, 3.2, 3.8, 1.2);
    },
    helmet(_, trim) { // with a crest from front to back
      shape(trim, [[-4, -50], [-6, -64, 2, -64], [10, -63, 9, -51]]);
      shape('#26221f', [[-9.5, -44], [-10, -57, 0, -57], [10, -57, 9.5, -44], [0, -46, -9.5, -44]]);
      bar(GOLD, 1.8, [-8.5, -45.5], [8.5, -45.5]);
      disc(GOLD, 0, -50.5, 2.4, 2.6, 1);
    },
    mitre(_, trim) {
      shape(trim, [[-9, -44], [-7, -58, 0, -65], [7, -58, 9, -44], [0, -47, -9, -44]]);
      disc('#26221f', 0, -53, 2.6, 3.2, 0);
      disc(RED, 0, -66, 2.2, 2.2, 1.2);
    },
    bicorne(_, trim) {
      shape('#26262b', [[-15, -44], [-13, -50, -7, -52], [-5, -60, 0, -60], [5, -60, 7, -52], [13, -50, 15, -44], [8, -47, 0, -47], [-8, -47, -15, -44]]);
      shape(null, [[-12, -46.5], [-5, -50, 0, -50], [5, -50, 12, -46.5]], { open: true, width: 1 });
      disc(trim, 3, -55, 2.3, 3, 1.1);
    },
    czapka(_, trim) { // square on top
      shape(trim, [[-7, -48], [-11, -60], [0, -63.5], [11, -60], [7, -48]]);
      shape('#26221f', [[-9, -43.5], [-8, -49], [8, -49], [9, -43.5], [0, -46, -9, -43.5]]);
      disc(WHITE, 0, -54.5, 2, 2, 1);
    },
    fez(_, trim) {
      shape(trim, [[-8.5, -44], [-7, -56.5], [0, -58.5, 7, -56.5], [8.5, -44], [0, -46.5, -8.5, -44]]);
      shape(null, [[0, -57], [7, -56, 8.5, -49]], { open: true, width: 1.5 });
      hats.moustache();
    },
    papakha(_, trim) { // a tall hat of sheepskin
      shape(trim, [[-10, -43], [-13, -52, -8, -59], [0, -64, 8, -59], [13, -52, 10, -43], [0, -46, -10, -43]]);
      shape(null, [[-5, -55], [0, -51, 5, -55]], { open: true, width: 1 });
      hats.moustache();
    },
    moustache() {
      shape(null, [[-4.5, -36.5], [-2, -38.5, 0, -37.5], [2, -38.5, 4.5, -36.5]], { open: true, width: 1.9 });
    },
    general() { // a bicorne edged in gold
      hats.bicorne(null, WHITE);
      shape(null, [[-14, -45.5], [-12.5, -50.5, -6.5, -52.5], [-5, -60, 0, -60], [5, -60, 6.5, -52.5], [12.5, -50.5, 14, -45.5]], { open: true, width: 2.6 });
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    },
    pasha() {
      hats.turban();
      bar(WHITE, 1.4, [2, -55], [4, -65]);
      disc('#7c3f8c', 1, -52, 2, 2, 1);
      hats.moustache();
    },
    turban() {
      shape(RED, [[-6, -50], [-5, -58, 0, -58], [5, -58, 6, -50]]);
      shape(WHITE, [[-10.5, -46], [-12, -53, -4, -53], [5, -54, 11, -51], [13, -44, 8, -43.5], [0, -45, -8, -43], [-10, -43, -10.5, -46]]);
      shape(null, [[-9, -45], [0, -52, 9, -50]], { open: true, width: 1.1 });
    }
  };

  function musket() {
    shape('#c9cdd0', [[-41, -33], [-32, -32.3], [-25, -29], [-26, -27], [-32, -28.6]], { width: 1.3 });
    bar(WOOD, 2.4, [-25, -28], [8, -17]);
    bar(STEEL, 0.8, [-24, -29], [-8, -23.6]);
    shape(WOOD, [[6, -19.5], [17, -14], [14, -6.5], [5, -15]]);
  }
  /** Holding a musket across the body. */
  const armed = {
    front(coat, cuffs) {
      bar(coat, 4.4, [-9, -29], [-12, -22]);
      bar(coat, 4.4, [9, -29], [11, -20], [7, -17]);
      musket();
      hand(-12, -23, cuffs);
      hand(6, -17, cuffs);
    }
  };
  /*
   * Flags, painted over 37 by 24 units to the left of the pole, which is at 0. Each takes
   * the colours listed in data/armies.js.
   */
  const fill = (colour, x = -40, y = -6, w = 44, h = 40) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  };
  const cross = (colour, x, width) => {
    fill(colour, x - width / 2, -6, width, 40);
    fill(colour, -40, 13 - width / 2, 44, width);
  };
  const flags = {
    plain: (a) => fill(a),
    upright: (a, b, c) => [c, b, a].forEach((colour, i) => fill(colour, -40 + 15 * i, -6, 15)), // from the pole outwards
    level: (a, b, c) => [a, b, c].forEach((colour, i) => fill(colour, -40, [-6, 9, 17][i], 44, 20)), // from the top
    quarters: (a, b) => {
      fill(a);
      fill(b, -40, -6, 21.5, 19);
      fill(b, -18.5, 13, 24, 19);
    },
    cross: (a, b) => { fill(a); cross(b, -13, 5); },
    plus: (a, b) => { fill(a); cross(b, -18.5, 6); },
    union: (a, b, c) => {
      fill(a);
      for (const [colour, width] of [[b, 5], [c, 2]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(-38, 1);
        ctx.lineTo(1, 25);
        ctx.moveTo(-38, 25);
        ctx.lineTo(1, 1);
        ctx.stroke();
      }
      cross(b, -18.5, 8);
      cross(c, -18.5, 4.6);
    },
    emblem: (a, b) => {
      fill(a);
      shape(b, [[-24, 7], [-13, 7], [-13, 14], [-14, 18, -18.5, 20], [-23, 18, -24, 14]], { width: 1 });
    },
    crescent: (a, b) => {
      fill(a);
      disc(b, -20, 13, 6.5, 6.5, 0);
      disc(a, -17.8, 13, 5.2, 5.2, 0);
      disc(b, -11.5, 13, 2, 2, 0);
    },
    eagle: (a, b) => {
      fill(a);
      ctx.fillStyle = b;
      ctx.beginPath();
      [[-18.5, 8], [-16, 4], [-15, 8], [-8, 5], [-9, 14], [-15, 15], [-14, 21], [-18.5, 18], [-23, 21], [-22, 15], [-28, 14], [-29, 5], [-22, 8], [-21, 4]]
        .forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      ctx.fill();
    }
  };

  function hand(x, y, cuffs) {
    if (cuffs) disc(cuffs, x, y - 1.6, 3.2, 2.8, 1.4);
    disc(SKIN, x, y, 2.7, 2.7, 1.5);
  }

  const poses = {
    armed,
    flag: {
      behind(coat, paint, isTorn) {
        ctx.save();
        ctx.translate(-13, -74);
        const outline = isTorn
          ? [[0, 0], [-10, -1, -18, 4], [-28, 9, -36, 6], [-32, 11], [-37, 14], [-30, 18], [-35, 25], [-26, 27, -18, 23], [-15, 17], [-12, 21], [-6, 18, 0, 19]]
          : [[0, 0], [-10, -2, -18, 2], [-27, 6, -37, 3], [-37, 25], [-27, 28, -18, 24], [-10, 20, 0, 22]];
        const edge = new Path2D();
        outline.forEach((p, i) => (i ? edge[p.length === 4 ? 'quadraticCurveTo' : 'lineTo'](...p) : edge.moveTo(...p)));
        edge.closePath();
        ctx.save();
        ctx.clip(edge);
        paint();
        ctx.restore();
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1.7;
        ctx.stroke(edge);
        ctx.restore();
      },
      front(coat, cuffs) {
        bar(WOOD, 2.2, [-13, -77], [-11, -1]);
        bar(coat, 4.4, [-8, -29], [-11, -24]);
        bar(coat, 4.4, [9, -29], [11, -18]);
        hand(-12, -23, cuffs);
        hand(11, -15.5, cuffs);
      }
    },
    sabre: {
      front(coat, cuffs) {
        shape('#d5d9dc', [[19, -40], [29, -50, 29, -66], [33, -50, 21, -38]], { width: 1.3 });
        bar(GOLD, 1, [16.5, -41], [22, -36.5]);
        bar(coat, 4.4, [-9, -29], [-13, -21], [-8, -16]);
        bar(coat, 4.4, [8, -29], [18, -36]);
        hand(-8, -16, cuffs);
        hand(19, -38, cuffs);
        for (const x of [-8.5, 8.5]) disc(GOLD, x, -31.5, 3.8, 2.2, 1.2);
      }
    },
    waving: {
      behind() {
        ctx.save();
        ctx.translate(19, -38);
        ctx.rotate(1.27);
        ctx.translate(5, 22);
        musket();
        ctx.restore();
      },
      front(coat, cuffs) {
        bar(coat, 4.4, [-9, -29], [-12, -17]);
        bar(coat, 4.4, [8, -29], [19, -35]);
        hand(-12, -14.5, cuffs);
        hand(20, -37, cuffs);
      }
    },
    drum: {
      front(coat, cuffs) {
        bar('#b98a5a', 1.2, [-7, -31], [8, -16]);
        bar(coat, 4.4, [-9, -29], [-12, -20], [-7, -17]);
        bar(coat, 4.4, [9, -29], [13, -23]);
        shape('#2f6a9c', [[1, -17], [14, -20], [17, -7], [4, -4]]);
        shape(null, [[2, -13], [6, -6], [9, -17], [12, -7], [15, -16]], { open: true, width: 1 });
        disc('#f0dfbb', 7.6, -18.4, 6.8, 2.8, 1.8);
        bar('#8a5a34', 0.4, [-7, -18], [4, -20]);
        bar('#8a5a34', 0.4, [13, -25], [9, -21]);
        hand(-7, -17.5, cuffs);
        hand(13, -25, cuffs);
      }
    }
  };

  // Where six stand, in the order they join
  const places = [[-15, -42], [19, -14], [-16, 12], [-50, -14], [20, 40], [54, 12]];

  const rebels = [
    { pose: 'flag', hat: 'cap', coat: '#33669a', legs: WHITE, belts: true },
    { pose: 'waving', hat: 'ragged', coat: '#4b4256', legs: '#8a6a4c', strap: true },
    { pose: 'armed', hat: 'shako', coat: '#26375c', legs: WHITE, belts: true },
    { pose: 'armed', hat: 'cap', coat: '#7d5233', legs: '#d9c39a', belts: true },
    { pose: 'armed', hat: 'brim', coat: '#82583f', legs: '#6d5745' },
    { pose: 'drum', hat: 'cap', coat: '#33669a', legs: WHITE }
  ];

  const east = ['fez', 'turban'];
  /** A nation's soldiers, dressed alike but for the general. */
  const soldiersOf = Object.fromEntries(Object.entries(looks).map(([id, [coat, cuffs, legs, hat, trim]]) => {
    const dress = { coat, cuffs, legs, hat, trim, belts: !east.includes(hat), sash: east.includes(hat) && trim };
    const general = { ...dress, pose: 'sabre', hat: east.includes(hat) ? 'pasha' : hat === 'papakha' ? hat : 'general', belts: false, sash: cuffs };
    return [id, ['flag', 'general', 'armed', 'armed', 'armed', 'drum'].map((pose) => (pose === 'general' ? general : { ...dress, pose }))];
  }));

  function drawFigure(r, paint, stripes) {
    const pose = poses[r.pose];
    disc('rgba(30, 32, 16, 0.38)', 5, -1, 18, 6, 0);
    pose.behind?.(r.coat, paint, Boolean(stripes));
    for (const x of [-7.5, 1]) {
      shape(r.legs, [[x, -14], [x + 6.5, -14], [x + 6.5, 0], [x, 0]]);
      shape('#3a2a22', [[x, -5.5], [x + 6.5, -5.5], [x + 6.5, 0], [x + 3, 1.5, x, 0]], { width: 1.6 });
    }
    shape(r.coat, [[-8, -33], [0, -35, 8, -33], [10, -24, 10.5, -11], [4, -12], [0, -15], [-4, -12], [-10.5, -11], [-10, -24, -8, -33]]);
    shape(WHITE, [[-3.5, -33], [3.5, -33], [2.6, -14], [0, -16], [-2.6, -14]], { width: 1.1 });
    if (r.belts) for (const side of [-1, 1]) bar(r.coat === WHITE ? '#d9cfb8' : WHITE, 2, [7 * side, -32], [-7.5 * side, -17]);
    if (r.strap) bar('#a77b4a', 2, [-7, -32], [8, -18]);
    if (r.sash) bar(r.sash, 2.6, [-8, -18], [8, -18]);
    disc(SKIN, 0, -41, 9);
    hats[r.hat](stripes, r.trim);
    pose.front(r.coat, r.cuffs);
  }

  const figuresFor = (n) => Math.max(1, Math.min(places.length, Math.ceil(n / (perFigure * 1000))));

  /** How much room so many people take up, flag and bayonets included, and where its middle is. */
  function groupSize(n, scale) {
    const figures = figuresFor(n);
    const [xs, ys] = [0, 1].map((i) => places.slice(0, figures).map((p) => p[i]));
    const [left, right, top, bottom] = [Math.min(places[0][0] - 52, Math.min(...xs) - 43), Math.max(...xs) + 24, Math.min(...ys) - 80, Math.max(...ys) + 6];
    return { figures, middle: [(left + right) / 2, (top + bottom) / 2], w: (right - left) * scale, h: (bottom - top) * scale };
  }

  const pictures = new Map(); // groups already drawn, by who they are and how large
  const MOST_PICTURES = 400;

  /** Draw a group centred on a point of the map. `id` names everything about it but its size. */
  function drawGroup(id, list, n, x, y, scale, paint, stripes) {
    const { figures, w, h } = groupSize(n, scale);
    const key = [id, figures, scale.toFixed(3), viewport.dpr].join();
    if (!pictures.has(key)) {
      if (pictures.size >= MOST_PICTURES) pictures.clear();
      pictures.set(key, picture(list, n, scale, paint, stripes));
    }
    const image = pictures.get(key);
    map.drawImage(image, x - w / 2, y - h / 2, image.width / viewport.dpr, image.height / viewport.dpr);
  }

  function picture(list, n, scale, paint, stripes) {
    const { figures, middle, w, h } = groupSize(n, scale);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * viewport.dpr);
    canvas.height = Math.ceil(h * viewport.dpr);
    ctx = canvas.getContext('2d');
    ctx.scale(viewport.dpr, viewport.dpr);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-middle[0], -middle[1]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const group = list.slice(0, figures).map((r, i) => ({ r, at: places[i] })).sort((a, b) => a.at[1] - b.at[1]);
    for (const { r, at } of group) {
      ctx.save();
      ctx.translate(...at);
      drawFigure(r, paint, stripes);
      ctx.restore();
    }
    ctx = map;
    return canvas;
  }

  /** So many in revolt in a province, centred on a point of the screen. */
  function drawRebels(v, n, x, y, scale) {
    const stripes = torn[v.name] || torn[v.nation.id] || [v.nation.colour, WHITE, RED];
    const list = turbans.includes(v.nation.id) ? rebels.map((r) => ({ ...r, hat: 'turban' })) : rebels;
    drawGroup('rebels ' + v.name, list, n, x, y, scale, () => flags.upright(...stripes), stripes);
  }

  /** So many of a nation's soldiers. */
  function drawSoldiers(nation, n, x, y, scale) {
    const [, , , , , flag, ...colours] = looks[nation.id];
    drawGroup(nation.id, soldiersOf[nation.id], n, x, y, scale, () => flags[flag](...colours));
  }

  Object.assign(window.GAME, { groupSize, drawRebels, drawSoldiers });
})();

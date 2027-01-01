/*
 * Draws a small army of rebels wherever there is a revolt: one figure for every 10,000,
 * under a torn flag. Figures are about 50 units tall, and stand with their feet at 0, 0.
 * How they dress, and their flags, are in data/unrest.js.
 */
(() => {
  const { CONTENT, ctx } = window.GAME;
  const { flags, turbans, perLevel, most } = CONTENT.unrest;
  const LINE = '#2b1a12';
  const SKIN = '#f0b98d';
  const RED = '#d8343a';
  const WHITE = '#f6f0e2';
  const WOOD = '#8a4f2d';
  const STEEL = '#a9adb0';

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
  function cockade(x, y, [inner, middle, outer]) {
    disc(outer, x, y, 3.6, 3.6, 1);
    disc(middle, x, y, 2.4, 2.4, 0);
    disc(inner, x, y, 1.2, 1.2, 0);
  }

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
    shako(stripes) {
      shape('#343a44', [[-9, -44], [-10.5, -59], [0, -62, 10.5, -59], [9, -44], [0, -47, -9, -44]]);
      shape('#1f232a', [[-9.5, -44], [0, -47.5, 9.5, -44], [0, -40.5, -9.5, -44]], { width: 1.6 });
      shape(null, [[-6, -54], [0, -48, 6, -54]], { open: true, width: 1 });
      cockade(0, -57, stripes);
    },
    brim() {
      disc('#6f5a46', 0, -45.5, 15, 4);
      shape('#7d6650', [[-8, -46], [-8, -56, 0, -56], [8, -56, 8, -46], [0, -44, -8, -46]]);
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
    front(coat) {
      bar(coat, 4.4, [-9, -29], [-12, -22]);
      bar(coat, 4.4, [9, -29], [11, -20], [7, -17]);
      musket();
      disc(SKIN, -12, -23, 2.8);
      disc(SKIN, 6, -17, 2.8);
    }
  };
  const poses = {
    armed,
    flag: {
      behind(coat, stripes) {
        // Torn at the far end, with the first colour next to the pole
        const edges = [[-15, -15], [-25, -23.5], [-35, -32]];
        ctx.save();
        ctx.translate(-13, -74);
        ctx.beginPath();
        const outline = [[0, 0], [-10, -1, -18, 4], [-28, 9, -36, 6], [-32, 11], [-37, 14], [-30, 18], [-35, 25], [-26, 27, -18, 23], [-15, 17], [-12, 21], [-6, 18, 0, 19]];
        outline.forEach((p, i) => (i ? ctx[p.length === 4 ? 'quadraticCurveTo' : 'lineTo'](...p) : ctx.moveTo(...p)));
        ctx.closePath();
        ctx.save();
        ctx.clip();
        stripes.forEach((colour, i) => {
          ctx.fillStyle = colour;
          ctx.fillRect(edges[i][0] + 3, -4, 15 - (i ? 3 : 0), 36);
        });
        ctx.restore();
        ctx.strokeStyle = LINE;
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.restore();
      },
      front(coat) {
        bar(WOOD, 2.2, [-13, -77], [-11, -1]);
        bar(coat, 4.4, [-8, -29], [-11, -24]);
        bar(coat, 4.4, [9, -29], [11, -18]);
        disc(SKIN, -12, -23, 2.8);
        disc(SKIN, 11, -15.5, 2.8);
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
      front(coat) {
        bar(coat, 4.4, [-9, -29], [-12, -17]);
        bar(coat, 4.4, [8, -29], [19, -35]);
        disc(SKIN, -12, -14.5, 2.8);
        disc(SKIN, 20, -37, 2.8);
      }
    },
    drum: {
      front(coat) {
        bar('#b98a5a', 1.2, [-7, -31], [8, -16]);
        bar(coat, 4.4, [-9, -29], [-12, -20], [-7, -17]);
        bar(coat, 4.4, [9, -29], [13, -23]);
        shape('#2f6a9c', [[1, -17], [14, -20], [17, -7], [4, -4]]);
        shape(null, [[2, -13], [6, -6], [9, -17], [12, -7], [15, -16]], { open: true, width: 1 });
        disc('#f0dfbb', 7.6, -18.4, 6.8, 2.8, 1.8);
        bar('#8a5a34', 0.4, [-7, -18], [4, -20]);
        bar('#8a5a34', 0.4, [13, -25], [9, -21]);
        disc(SKIN, -7, -17.5, 2.6);
        disc(SKIN, 13, -25, 2.6);
      }
    }
  };

  // In the order they join. `at` is where each stands in a full army.
  const rebels = [
    { at: [-15, -42], pose: 'flag', hat: 'cap', coat: '#33669a', legs: WHITE, belts: true },
    { at: [-16, 12], pose: 'armed', hat: 'shako', coat: '#26375c', legs: WHITE, belts: true },
    { at: [19, -14], pose: 'waving', hat: 'ragged', coat: '#4b4256', legs: '#8a6a4c', strap: true },
    { at: [-50, -14], pose: 'armed', hat: 'cap', coat: '#7d5233', legs: '#d9c39a', belts: true },
    { at: [20, 40], pose: 'armed', hat: 'brim', coat: '#82583f', legs: '#6d5745' },
    { at: [54, 12], pose: 'drum', hat: 'cap', coat: '#33669a', legs: WHITE }
  ];

  function drawRebel(r, stripes, hat) {
    const pose = poses[r.pose];
    disc('rgba(30, 32, 16, 0.38)', 5, -1, 18, 6, 0);
    pose.behind?.(r.coat, stripes);
    for (const x of [-7.5, 1]) {
      shape(r.legs, [[x, -14], [x + 6.5, -14], [x + 6.5, 0], [x, 0]]);
      shape('#3a2a22', [[x, -5.5], [x + 6.5, -5.5], [x + 6.5, 0], [x + 3, 1.5, x, 0]], { width: 1.6 });
    }
    shape(r.coat, [[-8, -33], [0, -35, 8, -33], [10, -24, 10.5, -11], [4, -12], [0, -15], [-4, -12], [-10.5, -11], [-10, -24, -8, -33]]);
    shape(WHITE, [[-3.5, -33], [3.5, -33], [2.6, -14], [0, -16], [-2.6, -14]], { width: 1.1 });
    if (r.belts) for (const side of [-1, 1]) bar(WHITE, 2, [7 * side, -32], [-7.5 * side, -17]);
    if (r.strap) bar('#a77b4a', 2, [-7, -32], [8, -18]);
    disc(SKIN, 0, -41, 9);
    hats[hat](stripes);
    pose.front(r.coat);
  }

  /** How much room an army of so many takes up, around 0, 0. */
  function rebelSize(n, scale) {
    const army = rebels.slice(0, Math.max(1, Math.min(most, Math.ceil(n / perLevel))));
    const [xs, ys] = [0, 1].map((i) => army.map((r) => r.at[i]));
    const [left, right, top, bottom] = [Math.min(...xs) - 34, Math.max(...xs) + 24, Math.min(...ys) - 78, Math.max(...ys) + 4];
    return { army, middle: [(left + right) / 2, (top + bottom) / 2], w: (right - left) * scale, h: (bottom - top) * scale };
  }

  /** An army of so many in revolt in a province, centred on a point of the screen. */
  function drawRebels(v, n, x, y, scale) {
    const { army, middle } = rebelSize(n, scale);
    const stripes = flags[v.name] || flags[v.nation.id] || [v.nation.colour, WHITE, RED];
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-middle[0], -middle[1]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const r of army.slice().sort((a, b) => a.at[1] - b.at[1])) {
      ctx.save();
      ctx.translate(...r.at);
      drawRebel(r, stripes, turbans.includes(v.nation.id) ? 'turban' : r.hat);
      ctx.restore();
    }
    ctx.restore();
  }

  Object.assign(window.GAME, { rebelSize, drawRebels });
})();

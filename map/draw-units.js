/*
 * Draws armies and emperors, their banners and their planned routes.
 */
(() => {
  const {
    ARMIES, SUPPLY, PEOPLE, CAMPAIGN, TRIBES, ctx, INK, toneOf, game, REBELS, characterWith, picked, hovered, redraw, cam, ground,
    viewport, minScale, toScreen, soughtBy
  } = window.PHALANX;

  const armyArt = {};
  for (const power of [...(CAMPAIGN.mapOnly ? [] : CAMPAIGN.powers), REBELS]) {
    armyArt[power.id] = ARMIES.paintArmy(power.id, redraw);
  }
  const warriors = ARMIES.paintArmy('tribes', redraw);
  for (const tribe of TRIBES) armyArt[tribe.id] = warriors;

  // Armies grow a little as you zoom in, but far less than the map does.
  const armyScale = () => Math.min(0.45, 0.28 * Math.pow(cam.scale / minScale(), 0.45));

  /** Where an army is drawn: its place, or somewhere along this turn's march. */
  function armyPoint(a) {
    if (!game.marching || !a.trail) return a;
    const { t } = game.marching;
    const along = t * t * (3 - 2 * t) * (a.trail.length - 1);
    const [p, q] = [a.trail[Math.floor(along)], a.trail[Math.ceil(along)]];
    const part = along % 1;
    return { x: p.x + (q.x - p.x) * part, y: p.y + (q.y - p.y) * part };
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
    const hits = game.armies.filter((a) => {
      const b = armyBox(a);
      const onSoldiers = sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h;
      const onFlag = Math.abs(sx - b.p.x) < b.flag / 2 && sy <= b.y && sy > b.y - b.flag;
      return onSoldiers || onFlag;
    });
    return hits.sort((a, b) => armyPoint(b).y - armyPoint(a).y); // front first
  }

  const NEAR = 24; // pixels

  /** Rebels at, or just beside, the pointer: they are small, and a near miss is still an attack. */
  function rebelsBeside(sx, sy) {
    const miss = (a) => {
      const b = armyBox(a);
      return Math.hypot(Math.max(b.x - sx, 0, sx - b.x - b.w), Math.max(b.y - b.flag - sy, 0, sy - b.y - b.h));
    };
    return game.armies.filter((a) => a.rising && miss(a) <= NEAR).sort((a, b) => miss(a) - miss(b))[0] || null;
  }

  function drawArmy(a) {
    const b = armyBox(a);
    if (b.x > viewport.w || b.x + b.w < 0 || b.y - b.flag > viewport.h || b.y + b.h < 0) return;
    const chosen = a === picked.army || Boolean(picked.character && picked.character.army === a);
    const active = chosen || a === hovered.army;
    if (active) {
      ctx.beginPath();
      ctx.ellipse(b.p.x, b.p.y - 4 * b.k, b.w * 0.54, b.h * 0.26, 0, 0, Math.PI * 2);
      ctx.fillStyle = chosen ? 'rgba(255, 224, 120, 0.42)' : 'rgba(255, 236, 178, 0.24)';
      ctx.fill();
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = chosen ? 2.4 : 1.4;
      ctx.stroke();
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(armyArt[a.power.id] || warriors, b.x, b.y, b.w, b.h);

    // Banner in the faction's colour: swallow-tailed and numbered for Rome,
    // square with a star and crescent for Parthia or an initial for other peoples,
    // and torn, showing how many
    // legions have risen, for rebels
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
    if (a.rising) for (const [i, j] of [[0.8, 0.78], [0.62, 1], [0.4, 0.8], [0.22, 0.96]]) ctx.lineTo(x + w * i, y + s * j);
    ctx.lineTo(x, y + s);
    ctx.closePath();
    ctx.fillStyle = toneOf(a.power).banner;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = '#f4cf5e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (characterWith(a) && PEOPLE.wearsCrown(characterWith(a))) drawCrown(b.p.x, y - 1, s * 0.62);
    if (a.power.id === 'parthia') {
      drawStarAndCrescent(b.p.x, y + s / 2, s * 0.34);
      return;
    }
    ctx.font = '700 ' + s * 0.6 + "px 'Cinzel', Georgia, serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d8';
    ctx.fillText(a.rising ? a.legions : a.number, b.p.x, y + s * 0.44);
  }

  /** Marks the army an emperor is with. `y` is the bottom of the crown. */
  function drawCrown(x, y, w) {
    ctx.beginPath();
    for (const [i, j] of [[-0.5, 0], [-0.58, -0.62], [-0.24, -0.32], [0, -0.78], [0.24, -0.32], [0.58, -0.62], [0.5, 0]]) {
      ctx.lineTo(x + i * w, y + j * w);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffd45e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fill();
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
    if (!a.stops.length || game.marching) return;
    const strong = a === picked.army || a === picked.character;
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

  function drawArmies() {
    for (const a of game.armies) if (a !== picked.army) drawMarch(a);
    if (picked.army) drawMarch(picked.army);
    for (const a of [...game.armies].sort((m, n) => armyPoint(m).y - armyPoint(n).y)) {
      drawArmy(a);
      if (a.power.playable) drawFood(a);
    }
  }

  // --- Characters on the road ----------------------------------------------

  const { riderOf, courier, boat } = PEOPLE.paintRiders(redraw);

  /** Characters in a city or with an army are not drawn; they appear once they leave. */
  const onRoad = (c) => !c.army && (!c.city || Boolean(game.marching && c.trail));

  function characterBox(c) {
    const p = toScreen(armyPoint(c));
    const k = Math.min(0.95, 0.52 * Math.pow(cam.scale / minScale(), 0.45));
    const w = PEOPLE.ART_W * k;
    const h = PEOPLE.ART_H * k;
    return { p, k, x: p.x - w / 2, y: p.y - h * 0.9, w, h };
  }

  const charactersAt = (sx, sy) => game.characters.filter((c) => {
    const b = characterBox(c);
    return onRoad(c) && sx > b.x && sx < b.x + b.w && sy > b.y && sy < b.y + b.h;
  });

  function drawCharacters() {
    for (const c of game.characters) {
      if (c.power === game.player) drawMarch(c);
      const b = characterBox(c);
      const chosen = c === picked.character;
      if (!c.army && (chosen || c === hovered.character)) {
        ctx.beginPath();
        if (onRoad(c)) ctx.ellipse(b.p.x, b.p.y - 2 * b.k, b.w * 0.6, b.h * 0.2, 0, 0, Math.PI * 2);
        else ctx.arc(b.p.x, b.p.y, 12, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 224, 120, 0.42)';
        ctx.fill();
        ctx.strokeStyle = '#ffe89a';
        ctx.lineWidth = chosen ? 2.4 : 1.4;
        ctx.stroke();
      }
      if (onRoad(c)) drawRider(riderOf(c), c, b);
    }
    drawCouriers();
  }

  /** A rider, in a boat while crossing water. */
  function drawRider(picture, c, b) {
    ctx.imageSmoothingQuality = 'high';
    const afloat = game.marching && c.trail && (ground.problemAt(armyPoint(c)) || '').includes('water');
    ctx.drawImage(picture, b.x, b.y - (afloat ? b.h * 0.12 : 0), b.w, b.h);
    if (afloat) ctx.drawImage(boat, b.x, b.y, b.w, b.h);
  }

  /** Where a courier's orders will send an army: a faint line, and a ring at its end. */
  function drawGoal(from, to) {
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.setLineDash([7, 8]);
    ctx.strokeStyle = '#ffd45e';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(to.x, to.y, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** Couriers, with a dotted line from the player's own to whoever they seek. */
  function drawCouriers() {
    for (const k of game.couriers) {
      if (k.arrived && !(game.marching && k.trail)) continue;
      const b = characterBox(k);
      const to = soughtBy(k);
      if (to && !k.arrived && k.power === game.player.id) {
        const q = toScreen(armyPoint(to));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(b.p.x, b.p.y);
        ctx.lineTo(q.x, q.y);
        ctx.lineCap = 'round';
        ctx.setLineDash([1, 8]);
        ctx.strokeStyle = '#fffaf0';
        ctx.lineWidth = 3;
        ctx.stroke();
        if (k.order.goal && !game.marching) drawGoal(q, toScreen(k.order.goal));
        ctx.restore();
      }
      drawRider(courier, k, b);
    }
  }

  Object.assign(window.PHALANX, {
    armyPoint, armyBox, armiesAt, rebelsBeside, drawArmies, onRoad, characterBox, charactersAt, drawCharacters
  });
})();

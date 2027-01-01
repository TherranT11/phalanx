/*
 * Draws cities and every name on the map, without letting names overlap.
 */
(() => {
  const {
    DATA, CAMPAIGN, TRIBES, settlementsNow, ctx, INK, game, picked, hovered, project, provinceNamed, landName, governs, cam, viewport,
    minScale, toScreen, armyBox, onRoad, characterBox, storeTag, storesShown
  } = window.PHALANX;

  let taken = [];

  /** Reserve a box for a label. Returns false if something is already there. */
  function claim(x, y, w, h) {
    for (const b of taken) {
      if (x < b.x + b.w && x + w > b.x && y < b.y + b.h && y + h > b.y) return false;
    }
    taken.push({ x, y, w, h });
    return true;
  }

  function placeLabel(text, p, style) {
    if (p.x < -120 || p.x > viewport.w + 120 || p.y < -40 || p.y > viewport.h + 40) return;
    ctx.font = style.font;
    ctx.letterSpacing = (style.spacing || 0) + 'px';
    const w = ctx.measureText(text).width;
    if (claim(p.x - w / 2 - 3, p.y - style.size * 0.7, w + 6, style.size * 1.3)) {
      ctx.textAlign = 'center';
      if (style.halo) {
        ctx.strokeStyle = style.halo;
        ctx.lineWidth = 3;
        ctx.strokeText(text, p.x, p.y);
      }
      ctx.fillStyle = style.color;
      ctx.fillText(text, p.x, p.y);
    }
    ctx.letterSpacing = '0px';
  }

  function visibleTier() {
    const zoom = cam.scale / minScale();
    return zoom >= 2.4 ? 3 : zoom >= 1.35 ? 2 : 1;
  }

  // With many nations, the whole map shows those and their greatest cities, and no more.
  const nationsShown = () => Boolean(CAMPAIGN.mapOnly) && visibleTier() === 1;

  // Second-rank cities always show a dot, so the full map is not empty.
  const cityShown = (city) => city === picked.city || (nationsShown()
    ? city.tier === 1 || CAMPAIGN.capitals.includes(city.name)
    : city.tier <= Math.max(2, visibleTier()) || governs.has(city) || isColony(city));

  /** Whether Rome has settled a colony there; see game/annals.js. */
  const isColony = (city) => game.annals.colony?.city === city.name;

  function drawCityDot(city, p) {
    const active = city === picked.city || city === hovered.city;
    const isImperial = CAMPAIGN.capitals.includes(city.name);
    const isSquare = isImperial || governs.has(city); // squares are capitals; gold is imperial
    const r = (city.tier === 1 ? 4.6 : city.tier === 2 ? 3.7 : 3) + (active ? 1.6 : 0);
    if (city === picked.city) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe89a';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.beginPath();
    if (isSquare) ctx.rect(p.x - r - 1, p.y - r - 1, r * 2 + 2, r * 2 + 2);
    else ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fillStyle = isImperial ? '#f4cf5e' : isColony(city) ? '#d8442f' : active ? '#ffe89a' : '#f6ead0';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  function drawCityLabel(city, p) {
    const size = city.tier === 1 ? 14 : 12.5;
    const text = city.name + (isColony(city) ? ' (colony)' : '');
    ctx.font = (city.tier === 1 ? '700 ' : '600 ') + size + "px 'Inter', system-ui, sans-serif";
    const w = ctx.measureText(text).width;
    const active = city === picked.city || city === hovered.city;
    // Capitals keep their label in a crowd, unless an army would cover more than its edge.
    const covered = () => game.armies.map(armyBox).some((b) =>
      p.x + 21 < b.x + b.w && p.x + w - 3 > b.x && p.y + size / 2 > b.y - b.flag && p.y - size / 2 < b.y + b.h);
    const forced = active || (CAMPAIGN.capitals.includes(city.name) && !covered());
    // Try right, left, above, then below the dot.
    const spots = [
      [p.x + 9, p.y], [p.x - 9 - w, p.y], [p.x - w / 2, p.y - 15], [p.x - w / 2, p.y + 15]
    ];
    const spot = spots.find(([x, y]) => claim(x - 2, y - size * 0.65, w + 4, size * 1.3)) ||
      (forced ? spots[0] : null);
    if (!spot) return;
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(30, 20, 12, 0.88)';
    ctx.lineWidth = 3.4;
    ctx.strokeText(text, spot[0], spot[1]);
    ctx.fillStyle = active ? '#ffe89a' : '#fdf4de';
    ctx.fillText(text, spot[0], spot[1]);
  }

  function drawLabels() {
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // Labels keep clear of armies and travellers.
    taken = game.armies.map(armyBox).map((b) => ({ x: b.x, y: b.y - b.flag, w: b.w, h: b.h + b.flag + 7 }));
    taken.push(...game.characters.filter(onRoad).map(characterBox));
    taken.push(...storesShown().map(storeTag));

    const zoom = cam.scale / minScale();
    const tier = visibleTier();
    const shown = DATA.cities
      .filter(cityShown)
      .map((city) => ({ city, p: toScreen(city) }))
      .filter(({ p }) => p.x > -150 && p.x < viewport.w + 150 && p.y > -30 && p.y < viewport.h + 30);
    const priority = (c) => {
      if (c === picked.city || c === hovered.city) return 0;
      if (CAMPAIGN.capitals.includes(c.name)) return 1;
      return governs.has(c) || isColony(c) ? 2 : c.tier + 1;
    };
    shown.sort((a, b) => priority(a.city) - priority(b.city));

    const dots = shown.map(({ p }) => ({ x: p.x - 6, y: p.y - 6, w: 12, h: 12 }));
    const provincesFirst = CAMPAIGN.mapOnly && !nationsShown(); // above their capitals, and over any dot
    if (!provincesFirst) taken.push(...dots);
    const cityLabels = shown.filter(({ city }) =>
      city.tier <= tier || priority(city) <= 2);
    // Great cities outrank region names; everything else gives way to them.
    const first = provincesFirst ? 1 : 2;
    for (const { city, p } of cityLabels) if (priority(city) <= first) drawCityLabel(city, p);

    const regionSize = provincesFirst ? Math.min(17, 8.5 + zoom * 1.5) : Math.min(22, 12.5 + zoom * 1.8);
    const at = ([, lon, lat]) => toScreen(project(lon, lat));
    const lands = nationsShown() ? CAMPAIGN.powers.map((p) => [p.short, ...p.at])
      : CAMPAIGN.regions.map(([name, ...where]) => [landName(provinceNamed(name)), ...where]);
    for (const r of lands) {
      placeLabel(r[0], at(r), {
        font: "700 " + regionSize + "px 'Cinzel', Georgia, serif",
        size: regionSize,
        spacing: 1,
        color: '#35120d',
        halo: 'rgba(240, 214, 176, 0.5)'
      });
    }
    if (provincesFirst) taken.push(...dots);
    for (const s of DATA.seas) {
      placeLabel(s[0], at(s), {
        font: "italic 600 " + (regionSize + 1) + "px Georgia, serif",
        size: regionSize,
        color: '#c4e0e0'
      });
    }
    const peoples = [...TRIBES.filter((t) => !t.breakaway).map((t) => t.region), ...CAMPAIGN.peoples].map((n) => [n[0], at(n)]);
    for (const { tribe, at: middle } of settlementsNow()) peoples.push([tribe.region[0], toScreen(middle)]);
    for (const [name, p] of peoples) {
      placeLabel(name, p, {
        font: "italic 600 " + (regionSize - 0.5) + "px Georgia, serif",
        size: regionSize,
        color: '#f1e6cb',
        halo: 'rgba(40, 34, 24, 0.6)'
      });
    }
    for (const { city, p } of cityLabels) if (priority(city) > first) drawCityLabel(city, p);
    if (tier >= 2) {
      for (const r of DATA.rivers) {
        placeLabel(r[0], at(r), {
          font: 'italic 600 12.5px Georgia, serif',
          size: 12.5,
          color: '#1f4a5a',
          halo: 'rgba(226, 232, 214, 0.65)'
        });
      }
    }
    for (const { city, p } of [...shown].reverse()) drawCityDot(city, p);
  }

  Object.assign(window.PHALANX, { cityShown, drawLabels });
})();

/*
 * Draws assets on the map as round badges: beside their cities up close, or one kind of
 * asset everywhere, whichever the list above the map says.
 */
(() => {
  const { ctx, INK, picked, hovered, cities, assetsIn, assetKinds, toScreen, viewport } = window.GAME;

  let showing = 'close'; // 'close', 'none', 'unrest', or a kind's id
  let badges = []; // what was last drawn: { x, y, r, kind, city }

  const showAssets = (what) => { showing = what; };
  const isShowing = (what) => showing === what;

  function drawBadge({ x, y, r, kind, city }) {
    const list = assetsIn(city).filter((a) => a.kind === kind);
    const active = list.includes(picked.asset) || list.includes(hovered.asset);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#ffe89a' : '#f3e6c6';
    ctx.fill();
    ctx.strokeStyle = active ? '#741c16' : INK;
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.stroke();
    const size = r * 1.36;
    ctx.save();
    ctx.translate(x - size / 2, y - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = '#4a2a16';
    ctx.fill(kind.path, 'evenodd');
    ctx.restore();
  }

  /** Badges beside the cities given, wherever `claim` finds them room. */
  function drawAssetsBeside(shown, claim) {
    badges = [];
    if (showing !== 'close') return;
    const r = 8.5;
    const step = 18;
    for (const { city, p } of shown) {
      const kinds = assetKinds.filter((k) => assetsIn(city).some((a) => a.kind === k));
      const w = kinds.length * step;
      const spots = [[p.x - w / 2, p.y + 18], [p.x - w / 2, p.y - 18], [p.x - w / 2, p.y + 32], [p.x + 9, p.y + 18], [p.x - w - 9, p.y + 18],
        [p.x + 9, p.y - 18], [p.x - w - 9, p.y - 18], [p.x + 10, p.y], [p.x - w - 10, p.y], [p.x - w / 2, p.y - 32]];
      const spot = spots.find(([x, y]) => claim(x, y - r, w, r * 2));
      if (spot) kinds.forEach((kind, i) => badges.push({ x: spot[0] + step * (i + 0.5), y: spot[1], r, kind, city }));
    }
    badges.forEach(drawBadge);
  }

  /** One kind of asset everywhere, the largest cities on top. */
  function drawAssetsEverywhere(closeUp) {
    const kind = assetKinds.find((k) => k.id === showing);
    if (!kind) return;
    badges = [...cities].sort((a, b) => a.population - b.population)
      .filter((city) => assetsIn(city).some((a) => a.kind === kind))
      .map((city) => ({ ...toScreen(city), r: closeUp ? 10 : 7, kind, city }))
      .filter(({ x, y }) => x > -20 && y > -20 && x < viewport.w + 20 && y < viewport.h + 20);
    badges.forEach(drawBadge);
  }

  /** The asset whose badge is at a point. Where there are several alike, the next after the one selected. */
  function assetAt(x, y) {
    const badge = badges.findLast((b) => Math.hypot(b.x - x, b.y - y) <= b.r + 1);
    if (!badge) return null;
    const list = assetsIn(badge.city).filter((a) => a.kind === badge.kind);
    return list[(list.indexOf(picked.asset) + 1) % list.length];
  }

  Object.assign(window.GAME, { showAssets, isShowing, drawAssetsBeside, drawAssetsEverywhere, assetAt });
})();

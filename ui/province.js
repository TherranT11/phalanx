/*
 * The province that is chosen: its card on the page, and its glow on the map.
 */
(() => {
  const { CONTENT, ctx, redraw, landPath, cam, viewport } = window.GAME;

  const card = document.getElementById('province');
  const find = (name) => card.querySelector('.' + name);
  let chosen = null;

  function chooseProvince(province) {
    chosen = province;
    card.hidden = !province;
    if (province) {
      const [capital, ...minor] = province.cities.map((c) => c.name);
      const flag = find('flag');
      flag.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[province.nation.id] + '</svg>';
      flag.title = province.nation.name;
      flag.setAttribute('aria-label', 'Flag of ' + province.nation.name);
      find('name').textContent = province.name;
      find('capital').textContent = capital;
      find('minor').textContent = minor.join(', ');
    }
    redraw();
  }

  /** Lights up the chosen province, on top of the map. */
  function drawChosen() {
    if (!chosen) return;
    const px = 1 / cam.scale;
    ctx.save();
    ctx.translate(viewport.w / 2, viewport.h / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    ctx.clip(landPath);
    ctx.clip(chosen.path);
    ctx.fillStyle = 'rgba(255, 244, 205, 0.28)';
    ctx.fill(chosen.path);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 7 * px; // half of it is clipped away
    ctx.stroke(chosen.path);
    ctx.restore();
  }

  find('close').addEventListener('click', () => chooseProvince(null));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') chooseProvince(null); });

  Object.assign(window.GAME, { chooseProvince, drawChosen });
})();

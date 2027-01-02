/*
 * The card over the map, for the province or the nation that is chosen, and its glow on the map.
 */
(() => {
  const { CONTENT, ctx, redraw, landPath, cam, viewport } = window.GAME;

  const card = document.getElementById('card');
  const find = (name) => card.querySelector('.' + name);
  const back = find('back');
  let province = null; // the one clicked
  let chosen = null; // that province, or its nation: the one shown

  /** A line of the card. With `onClick`, its value is a button. */
  function line(label, value, onClick) {
    const p = document.createElement('p');
    const text = document.createElement(onClick ? 'button' : 'b');
    text.textContent = value;
    if (onClick) {
      text.type = 'button';
      text.className = 'link';
      text.addEventListener('click', onClick);
    }
    p.append(label + ': ', text);
    return p;
  }

  function show(what, nation, lines) {
    chosen = what;
    card.hidden = false;
    back.hidden = what === province;
    back.textContent = '‹ ' + province.name;
    const flag = find('flag');
    flag.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[nation.id] + '</svg>';
    flag.title = nation.name;
    flag.setAttribute('aria-label', 'Flag of ' + nation.name);
    find('name').textContent = what.name;
    find('lines').replaceChildren(...lines);
    redraw();
  }

  function showNation(nation) {
    const s = CONTENT.statistics[nation.id];
    show(nation, nation, [
      line('Government Type', s.government),
      line('Population', s.population + ' million'),
      line('Stability', s.stability + ' of 8, ' + CONTENT.stabilities[s.stability - 1]),
      line('Industrial Production', s.industry + ' of 20'),
      line('Natural Resources', s.resources + ' of 20'),
      line('Manpower', s.manpower + ' of 20')
    ]);
    back.focus();
  }

  function chooseProvince(next) {
    province = next;
    if (!province) {
      chosen = null;
      card.hidden = true;
      redraw();
      return;
    }
    const { nation } = province;
    const [capital, ...minor] = province.cities.map((c) => c.name);
    show(province, nation, [
      line('Nation', nation.short || nation.name, () => showNation(nation)),
      line('Provincial Capital', capital),
      line('Minor Cities', minor.join(', '))
    ]);
  }

  /** Lights up the chosen province or nation, on top of the map. */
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

  back.addEventListener('click', () => chooseProvince(province));
  find('close').addEventListener('click', () => chooseProvince(null));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') chooseProvince(null); });

  Object.assign(window.GAME, { chooseProvince, drawChosen });
})();

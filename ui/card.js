/*
 * The card over the map, for the province, nation or army that is chosen, and its glow on the map.
 */
(() => {
  const { CONTENT, ctx, redraw, landPath, cam, viewport, provinceAt, chooseArmy, getChosenArmy, march } = window.GAME;

  const card = document.getElementById('card');
  const find = (name) => card.querySelector('.' + name);
  const back = find('back');
  let origin = null; // the province or army clicked
  let chosen = null; // that, or its nation: the one shown
  let place = null; // where the army shown is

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
    back.hidden = what === origin;
    back.textContent = '‹ ' + origin.name;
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
      line('Industrial Production', s.industry),
      line('Natural Resources', s.resources),
      line('Manpower', s.manpower)
    ]);
    back.focus();
  }

  function chooseProvince(province) {
    origin = province;
    chooseArmy(null);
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

  const placeOf = (army) => provinceAt(army)?.name || 'Beyond the borders';
  function showArmy(army, note = 'Right-click on land to march there.') {
    origin = army;
    chooseArmy(army);
    place = placeOf(army);
    const hint = document.createElement('p');
    hint.className = 'note';
    hint.textContent = note;
    show(army, army.nation, [
      line('Nation', army.nation.short || army.nation.name, () => showNation(army.nation)),
      line('Strength', army.units + (army.units === 1 ? ' unit' : ' units')),
      line(army.route.length ? 'Marching through' : 'Stationed in', place),
      hint
    ]);
  }

  /** Sends the chosen army to a point of the world. */
  function orderTo(point) {
    const army = getChosenArmy();
    if (army) showArmy(army, march(army, point) ? undefined : 'There is no way there over land.');
  }

  /** Keeps an army's card up to date as it marches. */
  let marching = false;
  function updateCard() {
    const army = getChosenArmy();
    const now = Boolean(army?.route.length);
    if (army && chosen === army && (now !== marching || placeOf(army) !== place)) showArmy(army);
    marching = now;
  }

  /** Lights up the chosen province or nation, on top of the map. */
  function drawChosen() {
    if (!chosen?.path) return; // an army draws its own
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

  back.addEventListener('click', () => (getChosenArmy() ? showArmy(origin) : chooseProvince(origin)));
  find('close').addEventListener('click', () => chooseProvince(null));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') chooseProvince(null); });

  Object.assign(window.GAME, { chooseProvince, showArmy, orderTo, updateCard, drawChosen });
})();

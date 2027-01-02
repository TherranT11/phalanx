/*
 * The card over the map, for the province, nation, character or army that is chosen, and its glow on the map.
 */
(() => {
  const { CONTENT, ctx, redraw, nations, landPath, cam, viewport, provinceAt, chooseArmy, getChosenArmy, march, trainsOf, freeTrains, rangeOf, campaign, orderBox } = window.GAME;

  const card = document.getElementById('card');
  const find = (name) => card.querySelector('.' + name);
  const back = find('back');
  let trail = []; // the cards opened one from another, from what was clicked to what is shown
  let chosen = null; // the one shown
  let place = null; // where the army shown is
  let player = null; // { nation, person, office }, once the campaign has begun

  // Each character once, with all their offices
  const characters = Object.fromEntries(nations.map((nation) => {
    const people = [];
    (CONTENT.characters[nation.id] || []).forEach(({ name, title, born, about }, i) => {
      let person = people.find((p) => p.name === name);
      if (!person) people.push(person = { name, born, about, nation, path: nation.path, offices: [] });
      person.offices.push({ office: CONTENT.offices[i], title });
    });
    return [nation.id, people];
  }));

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

  /** Shows a card. `open` shows it again, when coming back to it. */
  function show(what, nation, lines, open) {
    const at = trail.findIndex((t) => t.what === what);
    trail = at < 0 ? [...trail, { what, open }] : trail.slice(0, at + 1);
    chosen = what;
    card.hidden = false;
    const before = trail[trail.length - 2]?.what;
    back.hidden = !before;
    back.textContent = before ? '‹ ' + before.name : '';
    const flag = find('flag');
    flag.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + CONTENT.flags[nation.id] + '</svg>';
    flag.title = nation.name;
    flag.setAttribute('aria-label', 'Flag of ' + nation.name);
    find('name').textContent = what.name;
    find('lines').replaceChildren(...lines);
    card.scrollTop = 0;
    redraw();
  }

  function textOf(tag, text, className = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    element.className = className;
    return element;
  }

  function showCharacter(person) {
    const { nation, born, about, offices } = person;
    show(person, nation, [
      line('Nation', nation.short || nation.name, () => showNation(nation)),
      ...offices.map(({ office, title }) => line(office, title)),
      ...(born ? [line('Born', born)] : []),
      textOf('p', about, 'note')
    ], () => showCharacter(person));
    back.focus();
  }

  /** Puts whoever holds an office now in the place of who did in 1900. Only the player's nation can change them. */
  function seatMinisters() {
    const { nation } = campaign.mine();
    for (const { office, ...who } of campaign.getMinisters()) {
      const person = characters[nation.id].find((p) => p.offices.some((o) => o.office === office));
      Object.assign(person, { name: who.name, born: who.born, about: who.about });
      person.offices.find((o) => o.office === office).title = who.title;
    }
  }

  /** A line for each office of a nation, with the name of who holds it. */
  const officeLines = (nation) => CONTENT.offices.map((office) => {
    const person = characters[nation.id].find((p) => p.offices.some((o) => o.office === office));
    const p = line(office, person.name, () => showCharacter(person));
    if (person === player?.person) p.append(' (you)');
    return p;
  });

  function showNation(nation) {
    const s = CONTENT.statistics[nation.id];
    const people = characters[nation.id];
    const { kinds, order, points } = CONTENT.production;
    const made = points[nation.id];
    show(nation, nation, [
      line('Government Type', s.government),
      ...(nation.under ? [line('Under', nations.find((n) => n.id === nation.under).short)] : []),
      line('Population', s.population + ' million'),
      line('Morale', s.morale),
      line('Stability', s.stability + ' of 8, ' + CONTENT.stabilities[s.stability - 1]),
      line('Industrial Production', s.industry),
      line('Natural Resources', s.resources),
      line('Manpower', s.manpower),
      ...(campaign.isUndersea() ? campaign.getUndersea(nation.id).map(([name, value]) => line(name, value)) : []),
      ...(made ? [textOf('h3', 'Production - ' + campaign.yearOf(campaign.state.turn)), ...order.map((i) => line(kinds[i], made[i]))] : []),
      ...(people.length ? [textOf('h3', 'Prominent Characters'), ...officeLines(nation)] : [])
    ], () => showNation(nation));
    back.focus();
  }

  function chooseProvince(province) {
    trail = [];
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
      ...(province.occupier ? [line('Occupied by', province.occupier.short)] : []),
      line('Provincial Capital', capital),
      line('Minor Cities', minor.join(', '))
    ], () => chooseProvince(province));
  }

  const placeOf = (army) => provinceAt(army)?.name || 'Beyond the borders';
  const goalOf = (army) => army.route[army.route.length - 1] || army;
  function showArmy(army, note = campaign.canLead(army) ? campaign.prospectOf(army, goalOf(army)) || 'Right-click on land to march there.' : 'Only the Head of the Army of its own nation can move it.') {
    const led = CONTENT.commanders[army.nation.id]?.[army.name];
    trail = [];
    chooseArmy(army);
    place = placeOf(army);
    show(army, army.nation, [
      line('Nation', army.nation.short || army.nation.name, () => showNation(army.nation)),
      ...(led ? [line('Led by', led.rank + ' ' + led.name)] : []),
      ...(campaign.canLead(army) ? [line('Command', campaign.generalOf(army).command), line('Battle Cards', campaign.generalOf(army).hand.length)] : []),
      line('Strength', campaign.strengthOf(army.units) + ', ' + army.strength + (army.strength === 1 ? ' unit' : ' units')),
      ...CONTENT.qualities.map((quality, i) => line(quality, army.units[i])),
      ...(army.route.length || !campaign.canLead(army) ? [] : [line('Can still march', rangeOf(army)[0] + ' km'),
        ...(army.byTrain ? [line('By train, in our land', rangeOf(army)[1] + ' km')] : [])]),
      ...(trainsOf(army.nation) ? [line('Trains free', freeTrains(army.nation) + ' of ' + trainsOf(army.nation))] : []),
      line(army.route.length ? (army.byTrain ? 'On a train through' : 'Marching through') : 'Stationed in', place),
      textOf('p', note, 'note'),
      ...(campaign.canLead(army) ? [orderBox(army, (said) => showArmy(army, said || undefined))] : [])
    ], () => showArmy(army));
  }

  let marching = false;
  /** Sends the chosen army to a point of the world. */
  function orderTo(point) {
    const army = getChosenArmy();
    if (!army || !campaign.canLead(army)) return;
    const isWay = march(army, point);
    if (isWay) army.order = null; // it was told something else
    const isThere = army.route[army.route.length - 1] === point;
    const there = provinceAt(point);
    const isShut = there && !campaign.mayEnter(army, there);
    showArmy(army, isShut ? 'We are not at war with ' + there.nation.short + ', so our armies cannot enter.' : !isWay ? 'There is no way there over land, without crossing a country that we are not at war with.' : isThere ? undefined : 'It can get no further than this in one season.');
    marching = army.route.length > 0; // what the card says now is not replaced as it sets off
  }

  /** Keeps an army's card up to date as it marches. */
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

  back.addEventListener('click', () => trail[trail.length - 2].open());
  find('close').addEventListener('click', () => chooseProvince(null));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') chooseProvince(null); });

  Object.assign(window.GAME, { characters, seatMinisters, setPlayer: (who) => { player = who; }, chooseProvince, showArmy, orderTo, updateCard, drawChosen });
})();

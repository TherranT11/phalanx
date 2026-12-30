/*
 * The info boxes on the map, one for each kind of thing that can be selected,
 * and the notice shown after a turn.
 */
(() => {
  const {
    SUPPLY, $, game, NOTHING, picked, redraw, onChange, holderName, make, powerAt, provinces,
    governs, farms, farmsOf, canRequisition, dateOf, requisition, cancelMarch, isOwn, whereIs,
    actionsOf, cancelTravel, fillCharactersPage
  } = window.PHALANX;

  /** Select one thing on the map, such as { city } or { army }; nothing clears it. */
  function select(target = {}) {
    Object.assign(picked, NOTHING, target);
    for (const kind of Object.keys(NOTHING)) $(kind + 'Card').hidden = !picked[kind];
    refreshCards();
    redraw();
  }

  /** Bring whichever card is open up to date. */
  function refreshCards(problem) {
    if (picked.city) fillCityCard();
    if (picked.province) fillProvinceCard();
    if (picked.army) fillArmyCard(problem);
    if (picked.farm) fillFarmCard();
    if (picked.character) fillCharacterCard(problem);
    if (game.tab === 'characters') fillCharactersPage();
  }

  function fillCityCard() {
    const { city } = picked;
    const v = governs.get(city);
    $('cityName').textContent = city.name;
    $('cityModern').textContent = city.modern;
    $('cityHolder').textContent = holderName(powerAt(city.lon, city.lat));
    $('cityAccess').textContent = city.port ? 'Sea and road' : 'Road';
    $('cityCard').classList.toggle('governs', Boolean(v));
    const here = game.characters.filter((c) => c.city === city);
    $('cityCard').classList.toggle('hosts', here.length > 0);
    $('cityPeople').replaceChildren(...here.map((c) => {
      const b = make('button', 'link', c.title + ' ' + c.name);
      b.type = 'button';
      b.addEventListener('click', () => select({ character: c }));
      return b;
    }));
    if (v) {
      $('cityHolder').textContent = holderName(v.power);
      $('cityCapital').textContent = v.name;
      $('cityStore').textContent = storeText(v);
    }
  }

  const storeText = (v) => (v.power.playable ? v.store + ' grain' : 'Unknown');

  function fillProvinceCard() {
    const { province } = picked;
    const all = farmsOf(province);
    const stripped = all.filter((f) => f.stripped).length;
    $('provinceName').textContent = province.name;
    $('provinceHolder').textContent = holderName(province.power);
    $('provinceCapital').textContent = province.capital.name;
    $('provinceStore').textContent = storeText(province);
    $('provinceFarms').textContent = all.length + (stripped ? ' (' + stripped + ' stripped)' : '');
  }

  function fillArmyCard(problem) {
    const { army } = picked;
    const own = army.power === game.player;
    const { need, capacity, seasonsLeft, isSlow, farmsNear, storesNear } = SUPPLY;
    $('armyName').textContent = army.name;
    $('armyHolder').textContent = holderName(army.power);
    $('armyCard').classList.toggle('unknown', !army.power.playable);
    $('armyCard').classList.toggle('other', !own);
    if (!army.power.playable) return; // the rest is hidden from the player
    $('armyCommander').textContent = army.commander || 'Not recorded';
    $('armyLegions').textContent = army.legions;
    $('armyMen').textContent = 'About ' + army.men.toLocaleString('en-US') + ' men';
    const left = seasonsLeft(army);
    $('armyFood').textContent = army.food + ' of ' + capacity(army) + ' grain';
    $('armyFoodNote').textContent = 'Eats ' + need(army) + ' a season. ' +
      (left ? 'Lasts ' + left + (left === 1 ? ' season.' : ' seasons.') : 'Not enough for this season.');
    $('armyFoodNote').classList.toggle('problem', !left);
    const near = farmsNear(army, farms);
    const stores = storesNear(army, provinces);
    $('armySources').textContent = [
      near.length + (near.length === 1 ? ' farm' : ' farms'),
      ...stores.map((v) => v.capital.name + ' (' + v.store + ' grain)')
    ].join(', ');
    $('armyHunger').hidden = !army.hungry;
    $('armyHunger').textContent = (army.hungry > 1
      ? 'Starving: losing a tenth of its men each season.'
      : 'Went hungry last season. Next time, men will die.') +
      (isSlow(army) ? ' Marching at half speed.' : '');
    const turns = army.stops.length;
    $('armyOrders').textContent = turns
      ? 'Arrives ' + dateOf(game.turn + turns) + ' (' + turns + (turns === 1 ? ' turn)' : ' turns)')
      : 'Holding position';
    $('btnHalt').hidden = !own || !turns;
    $('btnRequisition').hidden = !near.some((f) => canRequisition(army, f));
    $('armyHint').hidden = !own;
    $('armyHint').textContent = problem || 'Right-click the map to march there.';
    $('armyHint').classList.toggle('problem', Boolean(problem));
  }

  function fillFarmCard() {
    const { farm } = picked;
    const season = game.turn % 4;
    $('farmName').textContent = 'Farm in ' + farm.province.name;
    $('farmHolder').textContent = holderName(farm.province.power);
    $('farmCrop').textContent = farm.stripped
      ? 'Stripped by an army'
      : ['Growing', 'Tall and ripe', 'Harvested', 'Fallow until spring'][season];
    $('farmHarvest').textContent = farm.stripped
      ? 'None this year'
      : season === 2 ? 'Gathered' : SUPPLY.HARVEST_RANGE + ' grain in autumn';
    const takers = game.armies.filter((a) =>
      canRequisition(a, farm) && SUPPLY.farmsNear(a, farms).includes(farm));
    $('farmTakers').replaceChildren(...takers.map((a) => {
      const b = make('button', 'btn', 'Requisition for ' + a.name);
      b.type = 'button';
      b.addEventListener('click', () => requisition(a, farm));
      return b;
    }));
    const enemy = !farm.province.power.playable;
    $('farmHint').hidden = farm.stripped || !(enemy || farm.province.power === game.player);
    $('farmHint').textContent = takers.length
      ? 'Takes 1 to 6 grain now. This farm then has no harvest this year.'
      : 'In summer, an army of yours within reach can requisition the crop.';
  }

  function fillCharacterCard(problem) {
    const c = picked.character;
    const going = c.stops.length > 0;
    $('characterCard').classList.toggle('other', !isOwn(c));
    $('characterName').textContent = c.name;
    $('characterTitle').textContent = c.title;
    $('characterPlace').textContent = whereIs(c);
    $('characterAction').textContent = actionsOf(c)[0] || 'None';
    $('btnStay').hidden = !isOwn(c) || !going;
    $('btnDetails').hidden = !isOwn(c);
    $('characterHint').hidden = !isOwn(c);
    $('characterHint').textContent = problem || 'Right-click a city, or anywhere on land, to travel there.';
    $('characterHint').classList.toggle('problem', Boolean(problem));
  }

  // What happened this turn, shown over the map until closed or replaced
  function notify(lines) {
    $('notice').hidden = !lines.length;
    $('noticeLines').replaceChildren(...lines.map((text) => make('p', '', text)));
  }

  function showDate() {
    $('date').textContent = dateOf(game.turn);
  }

  onChange(({ problem, notice }) => {
    if (notice) notify(notice);
    showDate();
    refreshCards(problem);
  });

  for (const b of document.querySelectorAll('.card .close')) b.addEventListener('click', () => select());
  $('btnCloseNotice').addEventListener('click', () => notify([]));
  $('btnHalt').addEventListener('click', cancelMarch);
  $('btnStay').addEventListener('click', cancelTravel);
  $('btnRequisition').addEventListener('click', () => {
    const { army } = picked;
    requisition(army, SUPPLY.farmsNear(army, farms).find((f) => canRequisition(army, f)));
  });

  Object.assign(window.PHALANX, { select, notify, showDate });
})();

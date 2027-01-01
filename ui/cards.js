/*
 * The info boxes on the map, one for each kind of thing that can be selected,
 * and the notice shown after a turn.
 */
(() => {
  const {
    landName, historyOf, isMarching, SUPPLY, UNREST, PEOPLE, $, game, NOTHING, picked, redraw, onChange, holderName, make, powerAt, provinces,
    governs, farms, farmsOf, canRequisition, dateOf, requisition, cancelMarch, isOwn, whereIs,
    journeyOf, canAct, tooYoung, hasCommand, noCommand, rulerOf, roleOf, describeOrder, fillTreasuryPage, cancelTravel, armiesToJoin, joinArmy, leaveArmy, characterWith, rebelsIn, isGuarded, inCrisis,
    governorOf, fillCharactersPage, taxOf, armiesToMerge, mergeArmies, showHand,
    courierTo, courierTurns, awaitsCourier, senderFor, turnsToReach,
    fillDiplomacyPage, HAS_SENATE, fillSenatePage, relationBadge, levelOf,
    lineageOf, assetsIn, isYours, obeysYou, yourself, kinNote, masterOf, breaksPeace, missionTo, armyById, DIPLOMACY, settlersIn, isPressing
  } = window.PHALANX;

  /** Select one thing on the map, such as { city } or { army }; nothing clears it. */
  function select(target = {}) {
    Object.assign(picked, NOTHING, target);
    refreshCards();
    redraw();
  }

  /** Bring whichever card is open up to date. */
  function refreshCards(problem) {
    showHand();
    for (const kind of Object.keys(NOTHING)) $(kind + 'Card').hidden = !picked[kind];
    if (picked.city) fillCityCard();
    if (picked.province) fillProvinceCard();
    if (picked.army) fillArmyCard(problem);
    if (picked.farm) fillFarmCard();
    if (picked.character) fillCharacterCard(problem);
    if (game.tab === 'characters') fillCharactersPage();
    if (game.tab === 'treasury') fillTreasuryPage();
    if (game.tab === 'diplomacy') fillDiplomacyPage();
    if (game.tab === 'court' && HAS_SENATE) fillSenatePage();
  }

  /** A character's name, which selects them when clicked. */
  function linkTo(c, text = PEOPLE.styled(c)) {
    const b = make('button', 'link', text);
    b.type = 'button';
    b.addEventListener('click', () => select({ character: c }));
    return b;
  }

  function fillCityCard() {
    const { city } = picked;
    const v = governs.get(city);
    $('cityName').textContent = city.name;
    $('cityModern').textContent = city.modern;
    $('cityHolder').textContent = game.annals.colony?.city === city.name ? 'Roman colony' : holderName(powerAt(city.lon, city.lat));
    $('cityPopulation').textContent = city.population.toLocaleString('en-US');
    $('cityAccess').textContent = city.port ? 'Sea and road' : 'Road';
    $('cityCard').classList.toggle('governs', Boolean(v));
    const here = game.characters.filter((c) => c.city === city)
      .sort((a, b) => PEOPLE.rankOf(a) - PEOPLE.rankOf(b));
    $('cityCard').classList.toggle('hosts', here.length > 0);
    $('cityPeople').replaceChildren(...here.map((c) => linkTo(c)));
    if (v) {
      $('cityHolder').textContent = holderName(v.power);
      $('cityCapital').textContent = landName(v);
      $('cityStore').textContent = storeText(v);
    }
  }

  const storeText = (v) => (v.power.playable ? v.store + ' grain' : 'Unknown');

  function fillProvinceCard() {
    const { province } = picked;
    const all = farmsOf(province);
    const stripped = all.filter((f) => f.stripped).length;
    $('provinceName').textContent = landName(province);
    $('provinceHolder').textContent = holderName(province.power);
    $('provinceCapital').textContent = province.capital.name;
    $('provinceCard').classList.toggle('tribal', Boolean(province.power.tribal));
    $('provinceCard').classList.toggle('breakaway', Boolean(province.power.breakaway));
    $('provinceCard').classList.toggle('foreign', !province.power.playable);
    if (province.power.tribal) {
      const ruler = game.characters.find((c) => c.power === province.power);
      $('provinceRuler').replaceChildren(ruler ? linkTo(ruler) : 'None');
      $('provinceRelations').replaceChildren(game.conquered[province.power.id] ? 'Conquered' : relationBadge(levelOf(province.power, game.player)));
      $('provinceRetake').textContent = province.power.breakaway ? historyOf(province.power) : '';
      return;
    }
    $('provinceTreasury').textContent = province.treasury + ' Wealth';
    $('provinceTax').textContent = taxOf(province) + ' Wealth';
    $('provinceWorks').textContent = [[province.estates, 'estate'], [province.monuments, 'monument']]
      .filter(([n]) => n).map(([n, what]) => n + ' ' + what + (n === 1 ? '' : 's')).join(', ') || 'None';
    const settled = settlersIn(province).map((t) => t.name);
    $('provinceCard').classList.toggle('settled', settled.length > 0);
    $('provinceSettlers').textContent = settled.join(', ');
    $('provinceStore').textContent = storeText(province);
    const governor = governorOf(province);
    $('provinceCard').classList.toggle('governed', PEOPLE.HAS_GOVERNORS);
    $('provinceGovernor').replaceChildren(governor ? linkTo(governor, governor.name) : 'None');
    const need = SUPPLY.provinceNeed(province);
    const short = province.power.playable && province.store < need;
    $('provinceCities').replaceChildren(...province.cities.map((city) => {
      const b = make('button', 'link', city.name);
      b.type = 'button';
      b.addEventListener('click', () => select({ city }));
      return b;
    }));
    $('provincePopulation').textContent = province.population.toLocaleString('en-US');
    $('provinceNeed').textContent = need + ' grain a season';
    $('provinceNeedNote').textContent = short ? 'Not enough in store.' : '';
    const assets = assetsIn(province);
    $('provinceCard').classList.toggle('no-assets', !assets.length);
    $('provinceAssets').textContent = assets.length + ' (' + assets.filter((a) => a.owner).length + ' owned)';
    $('provinceUnrest').textContent = province.unrest;
    $('provinceOdds').textContent = oddsOfRevolt(province);
    $('provinceOdds').classList.toggle('problem', Boolean(rebelsIn(province)) ||
      UNREST.revoltOn(province, isGuarded(province)) > 0);
    $('provinceFarms').textContent = all.length + (stripped ? ' (' + stripped + ' stripped)' : '');
  }

  /** What the next revolt roll means, in words. */
  function oddsOfRevolt(v) {
    if (rebelsIn(v)) {
      return 'In revolt. Rebel legions: ' + rebelsIn(v).legions + '. ' + (isMarching(rebelsIn(v))
        ? 'They are marching on ' + v.capital.name + '. If they take it, the province breaks away.'
        : 'With ' + UNREST.RULES.marchAt + ' they will march on ' + v.capital.name + '.');
    }
    if (!v.unrest) return 'The people are calm.';
    const highest = UNREST.revoltOn(v, isGuarded(v));
    const guard = isGuarded(v) ? ' An army is keeping order.' : '';
    if (!highest) return 'No risk of revolt yet.' + guard;
    if (highest >= UNREST.RULES.dice) return 'Revolt is certain.' + guard;
    return 'Revolt on a roll of ' + (highest === 1 ? '1' : '1 to ' + highest) + '.' + guard;
  }

  function fillArmyCard(problem) {
    const { army } = picked;
    const own = isYours(army);
    const host = own && army.power.tribal; // of a people settled in the empire
    $('armyName').textContent = army.name;
    $('armyHolder').textContent = holderName(army.power) + (host ? ', your ally' : '');
    const known = own || army.power.playable || army.rising || Boolean(army.power.breakaway);
    $('armyCard').classList.toggle('unknown', !known);
    $('armyCard').classList.toggle('host', Boolean(host));
    $('armyCard').classList.toggle('rebels', Boolean(army.rising));
    $('armyCard').classList.toggle('other', !obeysYou(army));
    const leader = characterWith(army);
    $('armyCommander').replaceChildren(leader ? linkTo(leader) : 'No commander');
    $('armyLegions').textContent = known ? army.legions : '';
    $('armyMen').textContent = known ? 'About ' + army.men.toLocaleString('en-US') + ' men' : '';
    $('armyMerges').replaceChildren(...(obeysYou(army) ? armiesToMerge(army) : []).map((a) => {
      const b = make('button', 'btn', 'Merge with ' + a.name);
      b.type = 'button';
      b.addEventListener('click', () => mergeArmies(army, a));
      return b;
    }));
    if (army.power.playable) fillSupply(army);
    if (own || army.power.playable) fillOrders(army, own, problem);
  }

  function fillSupply(army) {
    const { need, capacity, seasonsLeft, isSlow, farmsNear, storesNear } = SUPPLY;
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
    $('btnRequisition').hidden = !near.some((f) => canRequisition(army, f));
  }

  function fillOrders(army, own, problem) {
    const obeys = obeysYou(army);
    const turns = army.stops.length;
    $('armyOrders').textContent = turns
      ? (army.target ? 'Attacking ' + army.target.name + '. ' : '') + 'Arrives ' + dateOf(game.turn + turns) + ' (' + turns + (turns === 1 ? ' turn)' : ' turns)')
      : 'Holding position';
    const courier = own && courierTo(army);
    $('armyCourier').textContent = courier ? courierText(courier, army) : '';
    const recall = Boolean(courier && !courier.sent);
    $('btnHalt').hidden = !obeys || !(turns || recall) || Boolean(courier && !courier.order.goal && !recall);
    $('btnHalt').textContent = recall ? 'Recall courier' : own && awaitsCourier(army) ? 'Send order to halt' : 'Cancel march';
    $('armyHint').hidden = !own;
    const orderless = hasCommand(army) ? null : noCommand() + (PEOPLE.IS_REPUBLIC ? ' One is named as soon as a man is free.' : rulerOf(game.player) && isOwn(rulerOf(game.player))
      ? ' ' + rulerOf(game.player).name + ' can appoint a ' + PEOPLE.titleOf('legate', game.player) + ' through Patronage.' : '');
    const warning = own && attackWarning(army);
    if (own && !obeys) {
      const giver = senderFor(game.player);
      const leader = characterWith(army);
      const names = [...new Set([leader, giver])].filter(Boolean).map((c) => c.name);
      $('armyHint').textContent = 'It does not take your orders' + (names.length ? ', only those of ' + names.join(' or ') : '') + '.';
      $('armyHint').classList.remove('problem');
      return;
    }
    $('armyHint').textContent = orderless || problem || warning || 'Right-click the map to march there, an enemy to attack, or another army of yours to meet it.' + orderDelay(army);
    $('armyHint').classList.toggle('problem', Boolean(orderless || problem || warning));
  }

  /** The orders a courier brings, and when they take effect. */
  function courierText({ order }, army) {
    const foe = order.target && game.armies.find((a) => a.id === order.target);
    const what = foe ? 'attack ' + foe.name : order.goal ? 'march' : 'halt';
    return 'A courier brings orders to ' + what + ', arriving ' +
      dateOf(game.turn + courierTurns(courierTo(army), army)) + '.' + (order.goal ? ' It sets out the turn after.' : '');
  }

  /** What the player should know before an army attacks the people it is sent against, or null. */
  function attackWarning(army) {
    const sent = courierTo(army)?.order;
    const foe = sent ? armyById(sent.target) : army.target;
    if (!foe) return null;
    const declaring = foe.power.tribal && missionTo(foe.power, game.player)?.order.errand === 'war';
    if (declaring) return 'You declare war on the ' + foe.power.name + ' as this turn begins. No army of yours can attack them until the turn after.';
    if (breaksPeace(army, foe) && isPressing(foe.power, masterOf(army))) return 'You are not at war with the ' + foe.power.name + '. Attacking means war, but costs no Morale, as the Senate ordered it.';
    return breaksPeace(army, foe) ? 'You are not at war with the ' + foe.power.name + '. Attacking without declaring war will cost ' +
      DIPLOMACY.RULES.ambushMorale + ' Morale.' : null;
  }

  /** How long orders take to arrive, for the hint. */
  function orderDelay(army) {
    if (!isYours(army) || !awaitsCourier(army)) return '';
    const sender = senderFor(masterOf(army));
    if (!sender) return ' Nobody is left who can send it orders.';
    const turns = turnsToReach(army);
    return ' It waits for a courier from ' + sender.name + ': ' + turns + (turns === 1 ? ' turn.' : ' turns.');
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
    $('characterName').textContent = c.name + kinNote(c);
    $('characterTitle').textContent = roleOf(c);
    $('characterTitle').hidden = !roleOf(c);
    $('characterPlace').textContent = whereIs(c);
    $('characterAge').textContent = PEOPLE.ageOf(c, game.turn).years;
    for (const [key, label, , max] of PEOPLE.STATS) $('character' + label).textContent = c[key] + (max ? ' of ' + max : '');
    $('characterAction').textContent = [journeyOf(c), ...c.orders.map(describeOrder)].filter(Boolean).join('; ') || 'None';
    $('btnStay').hidden = !isOwn(c) || !going;
    $('btnLeave').hidden = !isOwn(c) || !c.army || !canAct(c);
    $('characterJoins').replaceChildren(...(isOwn(c) ? armiesToJoin(c) : []).map((a) => {
      const b = make('button', 'btn', 'Join ' + a.name);
      b.type = 'button';
      b.addEventListener('click', () => joinArmy(c, a));
      return b;
    }));
    $('btnDetails').hidden = c.power !== game.player;
    $('characterHint').hidden = !isOwn(c);
    const young = canAct(c) ? null : tooYoung(c);
    $('characterHint').textContent = young || problem || 'Right-click a city, an army of yours, or anywhere on land to travel there.';
    $('characterHint').classList.toggle('problem', Boolean(problem && !young));
  }

  // What happened this turn, shown over the map until closed or replaced
  function notify(lines) {
    $('notice').hidden = !lines.length;
    $('noticeLines').replaceChildren(...lines.map((text) => make('p', '', text)));
  }

  function showDate() {
    $('date').textContent = dateOf(game.turn);
    const you = yourself();
    $('youName').textContent = you?.name || '';
    $('youCareer').textContent = you ? lineageOf(you) + ' | ' + (roleOf(you) || 'No career') : game.player.note ? game.player.ruler : '';
    $('treasury').textContent = game.treasury[game.player.id];
    const crisis = inCrisis(game.player);
    $('crisis').hidden = !crisis;
    $('empire').classList.toggle('in-crisis', crisis);
  }

  onChange(({ problem, notice }) => {
    if (notice) notify(notice);
    showDate();
    refreshCards(problem);
  });

  for (const b of document.querySelectorAll('.card .close')) b.addEventListener('click', () => select());
  $('btnCloseNotice').addEventListener('click', () => notify([]));
  $('btnHalt').addEventListener('click', cancelMarch);
  $('btnLeave').addEventListener('click', () => leaveArmy(picked.character));
  $('btnStay').addEventListener('click', () => cancelTravel(picked.character));
  $('btnRequisition').addEventListener('click', () => {
    const { army } = picked;
    requisition(army, SUPPLY.farmsNear(army, farms).find((f) => canRequisition(army, f)));
  });

  Object.assign(window.PHALANX, { select, notify, showDate });
})();

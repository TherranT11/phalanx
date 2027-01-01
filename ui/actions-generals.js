/*
 * The actions tab for whoever leads an army, and choosing on the map where it marches.
 */
(() => {
  const {
    game, dateOf, picked, canvas, make, redraw, BATTLES, act, far, yourArmy, standing, armyById, reach, ringOf, marchOf, handOf, battleCard, points, influenceOf,
    whyNoMarch, whyNoSiege, siegeFor, siegeOf, siegeLength, citiesInMarch, cancelMarch, whyNoMorale, whyNoCards, raiseCost, whyNoRaise, withinSight, monarch, requestChance, reserveOf, orderOf, wordsOf, deadlineOf, seasonsAway, nearestCity,
    keepPlace, para, doer, chooser, action, row, addPanel, fillActions
  } = window.GAME;
  const many = (n) => n.toLocaleString('en-US');

  // --- Choosing where to march -----------------------------------------------

  let aim = null; // while choosing: { forced, range, ring }, for the map to draw
  let missed = ''; // why the last click would not do
  const aiming = () => aim;

  function startAiming(forced) {
    const range = marchOf(forced);
    aim = { forced, range, ring: ringOf(yourArmy(), range) };
    missed = '';
    canvas.classList.add('aiming');
    fillActions();
  }
  function stopAiming() {
    if (!aim) return;
    aim = null;
    canvas.classList.remove('aiming');
    redraw();
  }
  /** A click on the map while choosing. */
  function aimAt(point) {
    const { forced, range } = aim;
    const army = yourArmy();
    if (reach(army, point, range).whole) {
      stopAiming();
      act('march', point, forced);
    } else {
      missed = far(army, point) > range ? 'That is too far for one season.' : 'The way there is barred, by the sea or by a nation you are not at war with.';
      fillActions();
    }
  }
  const plain = (text, onClick) => {
    const b = doer(text, 0, onClick);
    b.disabled = false;
    return b;
  };

  // --- The actions -----------------------------------------------------------

  function march() {
    const { winter, forced, forcedMorale } = BATTLES;
    const km = (forcedToo) => Math.round(BATTLES.march * (game.turn % 4 === 3 ? winter : 1) * (forcedToo ? forced : 1));
    const about = 'Up to ' + km(false) + ' km this season, or ' + km(true) + ' km in a forced march for −' + forcedMorale + ' Morale.' +
      (game.turn % 4 === 3 ? ' Winter slows everybody.' : '') + ' It sets out when the season ends, and stops if an enemy is near.';
    const { march: orders } = game.life;
    if (orders) {
      return action('March', about, row(make('span', '', 'Ordered towards ' + nearestCity(orders).name + (orders.forced ? ', by forced march.' : '.')), plain('Call It Off', () => {
        cancelMarch();
        keepPlace();
        fillActions();
      })));
    }
    if (aim) {
      const near = citiesInMarch(aim.forced);
      const where = chooser('March to', [['Cities in reach', near.map((c, i) => [i, c.name])]]);
      const go = doer('March', 0, () => {
        const { forced: hard } = aim;
        stopAiming();
        act('march', near[where.value], hard);
      });
      return action(aim.forced ? 'Forced March' : 'March', 'Click anywhere inside the ring on the map, or choose a city.', missed && para(missed, 'why'),
        near.length ? row(where, go) : null, row(plain('Never Mind', () => {
          stopAiming();
          fillActions();
        })));
    }
    if (whyNoMarch(false)) return action('March', about, para(whyNoMarch(false), 'why'));
    return action('March', about, row(doer('March', 0, () => startAiming(false)), ...(whyNoMarch(true) ? [] : [doer('Forced March', 0, () => startAiming(true))])), whyNoMarch(true) && para(whyNoMarch(true), 'why'));
  }

  function besiege() {
    const v = siegeFor(yourArmy());
    const now = v && siegeOf(v)?.by === game.nation.id ? siegeOf(v).done : 0;
    return action('Besiege', 'From within ' + BATTLES.zone + ' km of the capital of an enemy’s province. Small provinces fall after ' + BATTLES.siege.seasons[0] + ' seasons and great ones after ' + BATTLES.siege.seasons.at(-1) +
      '. Your army cannot march meanwhile, and an enemy army nearby spoils the season’s work.',
      v && para(v.name + ': ' + now + ' of ' + siegeLength(v) + ' seasons done.'),
      whyNoSiege() ? para(whyNoSiege(), 'why') : row(make('span', '', v.capital.name), doer('Besiege', 0, () => act('besiege'))));
  }

  function drill() {
    const { morale, cards } = BATTLES.drill;
    const offer = (text, why, what) => (why ? para(why, 'why') : row(make('span', '', text), doer('Drill', 0, () => act('train', what))));
    return action('Drill', 'Morale is how many cards your army can play. Your Command is how many you can hold.',
      offer('+' + morale + ' Morale', whyNoMorale(), 'morale'), offer('Draw ' + cards + ' Battle Cards', whyNoCards(), 'cards'));
  }

  function raise() {
    const { men, costs } = BATTLES.raise;
    const why = whyNoRaise();
    return action('Raise Troops', 'In your own nation. ' + costs[0] + ' Wealth the first time each season, then ' + costs[1] + ', then ' + costs[2] + '.',
      why ? para(why, 'why') : row(make('span', '', '+' + many(men) + ' men'), doer('Raise: ' + raiseCost() + ' Wealth', raiseCost(), () => act('raise'))));
  }

  function patrol() {
    const { armies, revolts } = withinSight();
    const n = armies.length + revolts.length;
    return action('Cavalry Patrols', 'Learn the Morale of every foreign army and revolt within ' + BATTLES.patrol + ' km, and how many Battle Cards their generals hold.',
      n ? row(make('span', '', n + ' in range'), doer('Send Patrols', 0, () => act('patrol'))) : para('Nobody is in range.', 'why'));
  }

  function request() {
    if (monarch() === game.you) return null; // who can send them: see actions-raising.js
    const ours = standing().filter((a) => a.nation === game.nation).sort((a, b) => (b === yourArmy()) - (a === yourArmy()) || a.name.localeCompare(b.name));
    const where = chooser('Reinforce', [['Your nation’s armies', ours.map((a) => [a.id, a.name])]]);
    if (picked.army && ours.includes(picked.army)) where.value = picked.army.id;
    const ruler = monarch();
    const about = many(BATTLES.request.men) + ' men from the reserves, who march to an army from your capital. ' + 'You roll 1D6 + Influence against 1D6 + the Influence of ' + (ruler ? ruler.name : 'your government') + ', ' + influenceOf(game.nation) + '. A tie goes to you. There are ' + many(reserveOf(game.nation)) + ' in reserve.';
    return action('Request Reinforcements', about, where, reserveOf(game.nation) < BATTLES.request.men ? para('There are not enough left to send.', 'why') : row(make('span', '', 'Chance: ' + requestChance() + '%'), doer('Request', 0, () => act('request', armyById(where.value)))),
      ...game.life.columns.map((c) => para(many(c.men) + ' men are on their way to the ' + armyById(c.army).name + ': about ' + seasonsAway(c) + (seasonsAway(c) === 1 ? ' season.' : ' seasons.'))));
  }

  function cards() {
    const box = make('div', 'hand');
    box.append(...handOf(game.you).map(battleCard));
    return action('Battle Cards', 'If an enemy is still within ' + BATTLES.zone + ' km when the season ends, there is a battle, and you play these one at a time. Each costs 1 Morale.',
      handOf(game.you).length ? box : para('You hold no cards. Drill to draw some.', 'why'), para('Your strength: ' + points(yourArmy().men) + ' for your men.'));
  }

  addPanel('general', {
    stays: true, // generals march, and do not travel
    facts: () => {
      const army = yourArmy();
      const orders = orderOf(army);
      return [['Army', army.name], ['Men', many(army.men)], ['Morale', army.morale + ' of ' + BATTLES.morale.most], ['Battle Cards', handOf(game.you).length + ' of ' + game.life.command],
        ...(orders ? [['Current Orders', wordsOf(orders)], ['Deadline', deadlineOf(orders)]] : [])];
    },
    boxes: () => [cards(), march(), besiege(), drill(), raise(), patrol(), request()].filter(Boolean)
  });
  addPanel('commanders', { facts: () => [], boxes: () => [para(/admiral|navy/i.test(game.you.position) ? 'Only Travel, for now. Fleets for admirals are still to come.'
    : game.life.barred > game.turn ? 'You have been dismissed, and cannot lead an army until ' + dateOf(game.life.barred).replace(',', '') + '.' : 'You have no army at present. You will be given one when a command falls empty.', 'note')] });

  Object.assign(window.GAME, { aiming, stopAiming, aimAt });
})();

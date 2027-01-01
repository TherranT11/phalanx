/*
 * What generals can do, whether you or the computer: march, drill, raise troops, send out
 * patrols and ask for more men. You act as a general for as long as you lead an army.
 * A general without one serves in another's, and can do all that does not move it, or ask to lead it.
 * Numbers are in data/battles.js.
 */
(() => {
  const {
    game, armyOf, inNavy, whyNoDrill, standingOf, reserveOf, addReserve, keyOf, cities, far, pay, provinces, headOf, influenceOf, statsOf, addCareer, setCareerNow, inRevolt, revoltIn, standing, changeArmy, yourArmy,
    nearestCity, groundOf, leaderOf, BATTLES, KM, atWar, marchOf, reach, towards, columnsTo, CARDS, valueOf, handOf, drawCards, points, sum, ration, onMarching, moraleOf, addMorale, postOf, appoint, gainLegacy,
    ZONE, siegeFor, siegeOf, siegeLength, seatOf, orderOf, goalOf, mayBesiege, many, list, twoDice, oddsOf, mayTake, isTooFar, unrestIn, easeUnrest, mayFortify, fortify
  } = window.GAME;

  // --- March -----------------------------------------------------------------

  const near = (p) => {
    const city = nearestCity(p);
    return (far(city, p) < 3 ? 'to ' : 'towards ') + city.name;
  };
  function whyNoMarch(forced) {
    if (game.life.march) return 'Your army has its orders for this season.';
    if (game.life.siege) return 'Your army is besieging this season.';
    return forced && moraleOf(game.nation) < BATTLES.forcedMorale ? 'Your nation has no Morale left for it.' : '';
  }
  /** Every city your army could be in by the end of the season, nearest first. */
  function citiesInMarch(forced) {
    const army = yourArmy();
    const range = marchOf(forced);
    return cities.filter((c) => far(c, army) <= range && far(c, army) > 1 && reach(army, c, range).whole).sort((a, b) => far(a, army) - far(b, army));
  }
  function march(to, forced) {
    const army = yourArmy();
    if (whyNoMarch(forced) || !reach(army, to, marchOf(forced)).whole) return '';
    game.life.march = { x: to.x, y: to.y, forced };
    if (forced) addMorale(game.nation, -BATTLES.forcedMorale);
    return 'You order ' + (forced ? 'a forced march ' : 'your army ') + near(to) + '. It sets out when the season ends.';
  }
  /** Take back the order to march, and the action. */
  function cancelMarch() {
    const { life } = game;
    if (!life.march) return;
    if (life.march.forced) addMorale(game.nation, BATTLES.forcedMorale);
    life.march = null;
    life.left++;
    const i = life.log.findLastIndex((e) => e.turn === game.turn && / sets out when the season ends\.$/.test(e.text));
    if (i >= 0) life.log.splice(i, 1);
  }

  // --- Besiege ---------------------------------------------------------------

  function whyNoSiege() {
    if (game.life.siege) return 'Your army is besieging this season.';
    if (!siegeFor(yourArmy()) && isTooFar(yourArmy())) return 'Your nation can only take provinces that border its own land.';
    if (!siegeFor(yourArmy())) return 'March to the capital of an enemy’s province first.';
    return game.life.march ? 'Your army is about to march.' : '';
  }
  function besiege() {
    if (whyNoSiege()) return '';
    const v = siegeFor(yourArmy());
    game.life.siege = true;
    return 'Your army digs in around ' + v.capital.name + '. This is season ' + ((siegeOf(v)?.by === game.nation.id ? siegeOf(v).done : 0) + 1) + ' of ' + siegeLength(v) + '.';
  }

  // --- Your army -------------------------------------------------------------

  const cardName = (c) => CARDS[c][0] + ' (' + valueOf(c) + ')';
  const whyNoMorale = () => (moraleOf(game.nation) >= BATTLES.morale.most ? 'National Morale is as high as it goes.' : game.life.ran.includes('morale') ? 'You have raised it this season.' : '');
  const whyNoCards = () => (handOf(game.you).length >= game.life.command ? 'You hold as many cards as your Command allows.' : '');
  function train(what) {
    if (what === 'morale') {
      if (whyNoMorale()) return '';
      game.life.ran.push('morale');
      return 'Your army drills until the whole nation believes in it. +' + addMorale(game.nation, BATTLES.drill.morale) + ' National Morale.';
    }
    if (whyNoCards()) return '';
    return 'Your officers work out new ways to win. You draw ' + list(drawCards(game.you, BATTLES.drill.cards).map(cardName)) + '.';
  }

  const raiseCost = () => BATTLES.raise.costs[Math.min(game.life.raises, BATTLES.raise.costs.length - 1)];
  const whyNoRaise = () => (groundOf(postOf()).nation !== game.nation ? 'Your army must be in your own nation.' : reserveOf(game.nation) < BATTLES.raise.men ? 'Your nation has less than 1 Manpower left.' : '');
  function raise() {
    const cost = raiseCost();
    if (whyNoRaise() || !pay(cost)) return '';
    game.life.raises++;
    addReserve(game.nation, -BATTLES.raise.men);
    changeArmy(postOf(), { men: postOf().men + BATTLES.raise.men });
    return many(BATTLES.raise.men) + ' recruits join your army for ' + cost + ' Wealth and 1 Manpower.';
  }

  // --- Officers drill too ----------------------------------------------------

  /** Who gets the card an officer's drill earns: the army's general, or the officer if that hand is full. Null if both are. */
  function pupil() {
    const leader = armyOf(game.you) && leaderOf(armyOf(game.you));
    return [leader, game.you].find((p) => p && handOf(p).length < statsOf(p).command) || null;
  }
  function whyNoDrillFor(what) {
    if (whyNoDrill()) return whyNoDrill();
    if (what === 'morale') return moraleOf(game.nation) >= BATTLES.morale.most ? 'National Morale is as high as it goes.' : '';
    return !armyOf(game.you) ? 'Battle Cards are for armies.' : pupil() ? '' : 'Your general and you hold as many cards as you can.';
  }
  function drill(what) {
    if (whyNoDrillFor(what)) return '';
    const who = pupil();
    game.life.ran.push('drill');
    if (what === 'morale') return 'You drill your ' + (inNavy() ? 'crew' : 'men') + ' until they move as one. +' + addMorale(game.nation, BATTLES.drill.morale) + ' National Morale.';
    return 'Your men learn something new. ' + (who === game.you ? 'You draw ' : who.name + ' draws ') + list(drawCards(who, BATTLES.drill.cards).map(cardName)) + ' for the ' + armyOf(game.you).name + '.';
  }
  addCareer('officers', { doing: { drill } });

  // --- Cavalry patrols -------------------------------------------------------

  const inSight = (p) => far(p, postOf()) <= BATTLES.patrol * KM;
  /** Whoever patrols would find: armies of other nations, and provinces in revolt. */
  const withinSight = () => ({ armies: standing().filter((a) => a.nation !== game.nation && inSight(a)), revolts: inRevolt().filter((v) => inSight(v.middle)) });
  function patrol() {
    const { armies, revolts } = withinSight();
    if (!armies.length && !revolts.length) return '';
    for (const a of armies) game.life.seen[a.id] = game.turn;
    for (const v of revolts) game.life.seen[v.name] = game.turn;
    const cards = (n) => n + (n === 1 ? ' card' : ' cards');
    return 'Your patrols return. ' + [
      ...armies.map((a) => a.name + ' (' + a.nation.short + '): ' + cards(leaderOf(a) ? handOf(leaderOf(a)).length : 0)),
      ...revolts.map((v) => 'Rebels of ' + v.name + ': Morale ' + BATTLES.rebels.morale + ', ' + cards(BATTLES.rebels.cards))
    ].join('; ') + '.';
  }
  const isSeen = (key) => game.life?.seen[key] === game.turn;

  // --- Reinforcements --------------------------------------------------------

  /** Your ruler, if they are in the game and alive. */
  const monarch = () => headOf(game.nation);
  const theirInfluence = () => influenceOf(game.nation);
  /** How often, in 100, a request is granted. Rulers need not ask: see raising.js. */
  const requestChance = () => oddsOf(game.life.influence - theirInfluence());
  const canRequest = (army) => monarch() !== game.you && Boolean(postOf()) && Boolean(seatOf(game.nation)) && army.nation === game.nation && army.men > 0;
  function request(army) {
    const { men } = BATTLES.request;
    if (!canRequest(army) || reserveOf(army.nation) < men) return '';
    const capital = seatOf(game.nation);
    const send = () => {
      addReserve(army.nation, -men);
      game.life.columns.push({ army: army.id, men, x: capital.x, y: capital.y });
      return many(men) + ' men form up in ' + capital.name + ' and will march to the ' + army.name + '.';
    };
    const [mine, theirs] = twoDice('request' + game.turn + '/' + game.life.left);
    const [a, b] = [mine + game.life.influence, theirs + theirInfluence()];
    const who = monarch() ? monarch().name : 'the government';
    const rolls = 'You ask ' + who + ' for reinforcements: you ' + mine + ' + ' + game.life.influence + ' = ' + a + ', they ' + theirs + ' + ' + theirInfluence() + ' = ' + b + '. ';
    return rolls + (a >= b ? 'Granted! ' + send() : 'Refused.');
  }

  // --- Generals played by the computer ---------------------------------------

  const spend = (p, n) => {
    if (statsOf(p).wealth < n) return false;
    game.life.spent[keyOf(p)] = (game.life.spent[keyOf(p)] || 0) + n;
    return true;
  };
  /** What an army could bring to a battle, by its own count. */
  const might = (army) => points(army.men) + (leaderOf(army) ? sum(handOf(leaderOf(army)).slice(0, ration(moraleOf(army.nation)))) : 0);
  /** What others would guess: everybody can count men, and knows a general by name. */
  const repute = (army) => points(army.men) + 2 * Math.min(ration(moraleOf(army.nation)), leaderOf(army) ? statsOf(leaderOf(army)).command : 0);

  function campaigns() {
    const { staff, rebels, drill: drills, raise: raising } = BATTLES;
    const mine = yourArmy();
    const armies = standing().filter((a) => a !== mine && leaderOf(a));
    const range = marchOf(false);
    const answers = staff.answers * KM;
    const orders = [];
    const sent = new Set();
    const busy = new Set(); // provinces somebody has kept in order, or fortified
    const prizes = new Map(); // what each nation at war could take
    const prizesOf = (nation) => {
      if (!prizes.has(nation)) prizes.set(nation, provinces.filter((v) => atWar(v.nation, nation) && mayTake(nation, v)));
      return prizes.get(nation);
    };
    const go = (army, to) => {
      const p = towards(army, to, range);
      if (far(p, army) < 4) return false;
      orders.push({ army, to: p });
      sent.add(army);
      return true;
    };
    const tired = (nation) => moraleOf(nation) < staff.tired;
    // Revolts first: each is answered by the nearest army that can beat it
    const revolts = inRevolt().map((v) => ({ v, needs: points(revoltIn(v)) + 2 * rebels.cards }));
    for (const { v, needs } of revolts.sort((a, b) => b.needs - a.needs)) {
      const able = armies.filter((a) => a.nation === v.nation && !sent.has(a) && (!orderOf(a) || orderOf(a).quiet) && far(a, v.middle) < answers && might(a) >= needs).sort((a, b) => far(a, v.middle) - far(b, v.middle));
      able.slice(0, 3).some((a) => go(a, v.middle));
    }
    // An army with orders does as it is told
    const told = new Map(armies.map((a) => [a, orderOf(a)]).filter(([, o]) => o));
    for (const army of armies) {
      const foes = standing().filter((a) => atWar(a.nation, army.nation)).map((a) => ({ a, d: far(a, army) })).filter(({ d }) => d < answers).sort((p, q) => p.d - q.d);
      let left = 3;
      let drilled = false;
      const order = told.get(army);
      const calmFrom = order?.kind === 'calm' ? 1 : staff.unrest; // the Unrest from which it keeps order
      const safe = !foes.some(({ a, d }) => d < 2 * ZONE && repute(a) > might(army));
      const siege = siegeFor(army);
      const besiege = (v) => {
        orders.push({ army, siege: v });
        sent.add(army);
      };
      if (order && !sent.has(army)) {
        const wanted = order.kind === 'conquer' && provinces.find((v) => v.name === order.target);
        if (wanted && mayBesiege(army, wanted)) besiege(wanted);
        else if (far(army, goalOf(order)) > 4) go(army, goalOf(order));
      } else if (tired(army.nation)) { // no more fights than it has to: home, to wait for better days
        if (!sent.has(army) && far(army, army.start) > 4 && !inRevolt().some((v) => v.nation === army.nation && far(v.middle, army.start) < 2 * ZONE)) go(army, army.start);
      } else if (siege && safe) besiege(siege);
      else if (!sent.has(army)) {
        const prey = foes.find(({ a }) => might(army) >= repute(a));
        const prize = safe && prizesOf(army.nation).filter((v) => far(v.capital, army) < answers).sort((a, b) => far(a.capital, army) - far(b.capital, army))[0];
        // Nobody to fight and nothing to take: home, if it is away
        if (!(prey && go(army, prey.a)) && !(prize && go(army, prize.capital)) && !prey && !prize && far(army, army.start) > 4) go(army, army.start);
      }
      if (sent.has(army)) left--;
      const leader = leaderOf(army);
      const drillTo = foes.length ? staff.drillAtWar : staff.drillTo;
      for (; left > 0; left--) {
        const due = army.first.men - columnsTo(army).reduce((n, c) => n + c.men, 0); // less whoever is already on the way
        const recruits = Math.min(due - army.men, raising.men);
        if (recruits > army.first.men * 0.1 && groundOf(army).nation === army.nation && reserveOf(army.nation) >= recruits && spend(leader, 1)) {
          addReserve(army.nation, -recruits);
          changeArmy(army, { men: army.men + recruits });
        }
        else if (moraleOf(army.nation) < drillTo && !drilled) {
          drilled = true;
          addMorale(army.nation, drills.morale);
        }
        else if (handOf(leader).length < statsOf(leader).command) drawCards(leader, drills.cards);
        else {
          const v = groundOf(army);
          if (v.nation !== army.nation || busy.has(v)) break;
          if (unrestIn(v) >= calmFrom && !revoltIn(v)) easeUnrest(v);
          else if (foes.length && v === seatOf(army.nation)?.province && mayFortify(v)) fortify(v); // only there, or no war would ever be won
          else break;
          busy.add(v);
        }
      }
    }
    return orders;
  }
  // Yours comes first, so that a city is yours if others besiege it beside you
  onMarching(() => {
    const siege = game.life.siege && yourArmy() && siegeFor(yourArmy());
    game.life.siege = false;
    return siege ? [{ army: yourArmy(), siege }] : [];
  });
  onMarching(campaigns);

  // --- You -------------------------------------------------------------------

  /** Why you cannot ask for the army you serve in, or ''. */
  function whyNoCommand() {
    const leader = leaderOf(postOf());
    if (!leader) return 'Nobody leads it. A general will be appointed when the season ends.';
    if (leader === monarch()) return leader.name + ' rules the nation, and leads it in person.';
    return game.life.ran.includes('command') ? 'You have asked this season.' : '';
  }
  const commandChance = () => oddsOf(game.life.command - statsOf(leaderOf(postOf())).command);
  function takeCommand() {
    if (!postOf() || yourArmy() || whyNoCommand()) return '';
    const army = postOf();
    const leader = leaderOf(army);
    game.life.ran.push('command');
    const [mine, theirs] = twoDice('command' + game.turn);
    const [a, b] = [mine + game.life.command, theirs + statsOf(leader).command];
    const rolls = 'You ask for the command of the ' + army.name + ': you ' + mine + ' + ' + game.life.command + ' = ' + a + ', ' + leader.name + ' ' + theirs + ' + ' + statsOf(leader).command + ' = ' + b + '. ';
    if (a < b) return rolls + 'Refused.' + gainLegacy(BATTLES.command.refused);
    appoint(game.you, army);
    return rolls + 'It is yours, and ' + leader.name + ' serves under you.';
  }

  setCareerNow(() => (yourArmy() ? 'general' : postOf() ? 'corps' : standingOf(game.you)));
  addCareer('general', { doing: { march, besiege, train, raise, patrol, request } });
  addCareer('corps', { doing: { takeCommand, train, raise, patrol, request } });
  addCareer('commanders', { season() { game.life.wealth += BATTLES.pay; } });

  Object.assign(window.GAME, {
    whyNoDrillFor, pupil, whyNoCommand, commandChance, whyNoMarch, whyNoSiege, citiesInMarch, cancelMarch, whyNoMorale, whyNoCards, raiseCost, whyNoRaise, withinSight, isSeen, monarch, theirInfluence, requestChance, canRequest
  });
})();

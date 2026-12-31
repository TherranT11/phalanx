/*
 * Revolts on the map: raising rebels, and moving them about their province until they
 * are strong enough to march on its capital. What follows is in game/breakaway.js.
 * The odds are in rules/unrest.js.
 */
(() => {
  const { UNREST, COURT, DIPLOMACY, PEOPLE, CAMPAIGN, game, provinces, farmsOf, provinceAt, ground } = window.PHALANX;

  // Rebels stand on the map like armies, but `rising` names their province.
  const REBELS = { id: 'rebels', name: 'Rebels', tone: 'rebels', playable: false };

  const rebelsIn = (v) => game.armies.find((a) => a.rising === v) || null;
  const isGuarded = (v) => game.armies.some((a) => a.power === v.power && provinceAt(a) === v);

  /** Whether something is close enough to a provincial capital to hold it. */
  const atCapital = (p, v, reach = UNREST.RULES.reach) => Math.hypot(p.x - v.capital.x, p.y - v.capital.y) <= reach;

  /** A rebel force. Its leader is a character, new unless one from a save is given. */
  function makeRebels(v, legions, at, person = null) {
    const rebels = {
      id: 'rebels-' + v.name,
      name: 'Rebels of ' + v.name,
      power: REBELS,
      rising: v,
      side: null, // its battle cards and morale
      legions,
      men: legions * CAMPAIGN.menPerLegion,
      x: at.x, y: at.y,
      food: 0, hungry: 0, route: [], stops: []
    };
    const leader = {
      ...(person || PEOPLE.rebelLeader('leader-' + v.name, CAMPAIGN.rebelLeaders[v.power.id], game.turn)),
      power: REBELS,
      x: at.x, y: at.y, city: null, bound: null, army: rebels, joining: null, route: [], stops: [], orders: []
    };
    PEOPLE.appoint(leader, 'rebel');
    game.characters.push(leader);
    return rebels;
  }

  /** Somewhere rebels may stand in a province, near `from` if given. */
  function somewhereIn(v, from) {
    const landmarks = [...farmsOf(v), ...v.cities];
    for (let i = 0; i < 40; i++) {
      const start = from || landmarks[Math.floor(Math.random() * landmarks.length)];
      const angle = Math.random() * Math.PI * 2;
      const d = Math.random() * (from ? UNREST.RULES.wander : 40);
      const p = { x: start.x + Math.cos(angle) * d, y: start.y + Math.sin(angle) * d };
      if (provinceAt(p) === v && !ground.problemAt(p)) return p;
    }
    return null;
  }

  /** Where a new revolt begins: well away from the capital, or as far as can be found. */
  function risingPlace(v) {
    const away = (p) => Math.hypot(p.x - v.capital.x, p.y - v.capital.y);
    let best = null;
    for (let i = 0; i < 12 && !(best && away(best) >= UNREST.RULES.startAway); i++) {
      const p = somewhereIn(v);
      if (p && (!best || away(p) > away(best))) best = p;
    }
    return best || farmsOf(v)[0];
  }

  const isMarching = (rebels) => rebels.legions >= UNREST.RULES.marchAt;

  /**
   * Rebels gather more men each turn. At first they wander; once strong enough they march
   * on the capital. Either way they never leave their province.
   */
  function moveRebels() {
    for (const a of game.armies.filter((r) => r.rising)) {
      const marching = isMarching(a); // decided before more join, so that there is a turn's warning
      a.legions = UNREST.swell(a.legions);
      a.men = a.legions * CAMPAIGN.menPerLegion;
      for (let i = 0; i < 4; i++) {
        const goal = i === 0 && marching ? a.rising.capital : somewhereIn(a.rising, a);
        const route = goal && ground.findRoute(a, goal);
        if (!route) continue;
        const { at, covered } = ground.march(a, route, UNREST.RULES.speed);
        const strays = covered.some((p, n) => n % 6 === 0 && provinceAt(p) !== a.rising);
        // On the way to the capital they may cut a corner of the next province
        if ((strays && goal !== a.rising.capital) || (provinceAt(at) !== a.rising && !atCapital(at, a.rising))) continue;
        Object.assign(a, { x: at.x, y: at.y, trail: covered });
        break;
      }
    }
  }

  /** A province rises, or more men join a revolt already there. */
  function raiseRevolt(v, legions) {
    let rebels = rebelsIn(v);
    if (rebels) {
      rebels.legions = UNREST.swell(rebels.legions, legions);
      rebels.men = rebels.legions * CAMPAIGN.menPerLegion;
    } else {
      rebels = makeRebels(v, legions, risingPlace(v));
      game.armies.push(rebels);
    }
    v.unrest = 0; // the angry have gone to fight
    return rebels;
  }

  /**
   * After the season's meals: change each province's Unrest, then roll for revolts.
   * A province already in revolt does not raise a second force, and its Unrest stays at 0.
   * One that has broken away is no longer anyone's to lose.
   */
  function stirProvinces(hungry, raids = []) {
    const revolts = [];
    for (const v of provinces) {
      if (rebelsIn(v) || v.power.breakaway) {
        Object.assign(v, { unrest: 0, taxed: false });
        continue;
      }
      UNREST.settle(v, hungry.includes(v), v.taxed ? COURT.RULES.taxUnrest : 0);
      v.taxed = false;
      UNREST.stir(v, raids.filter((r) => r.province === v).length * DIPLOMACY.raidUnrest(v));
      const legions = UNREST.rollForRevolt(v, isGuarded(v));
      if (!legions) continue;
      revolts.push(raiseRevolt(v, legions));
    }
    return revolts;
  }

  Object.assign(window.PHALANX, { REBELS, rebelsIn, isMarching, atCapital, isGuarded, makeRebels, moveRebels, raiseRevolt, stirProvinces });
})();

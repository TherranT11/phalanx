/*
 * Revolts on the map: raising rebels, and moving them about their province.
 * The odds are in rules/unrest.js.
 */
(() => {
  const { UNREST, COURT, DIPLOMACY, PEOPLE, CAMPAIGN, game, provinces, farmsOf, provinceAt, ground } = window.PHALANX;

  // Rebels stand on the map like armies, but `rising` names their province.
  const REBELS = { id: 'rebels', name: 'Rebels', tone: 'rebels', playable: false };

  const rebelsIn = (v) => game.armies.find((a) => a.rising === v) || null;
  const isGuarded = (v) => game.armies.some((a) => a.power === v.power && provinceAt(a) === v);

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

  /** Rebels gather more men each turn, and wander without leaving their province. */
  function moveRebels() {
    for (const a of game.armies.filter((r) => r.rising)) {
      a.legions += UNREST.growth();
      a.men = a.legions * CAMPAIGN.menPerLegion;
      for (let i = 0; i < 4; i++) {
        const goal = somewhereIn(a.rising, a);
        const route = goal && ground.findRoute(a, goal);
        if (!route) continue;
        const { at, covered } = ground.march(a, route, UNREST.RULES.speed);
        const strays = covered.some((p, n) => n % 6 === 0 && provinceAt(p) !== a.rising);
        if (strays || provinceAt(at) !== a.rising) continue;
        Object.assign(a, { x: at.x, y: at.y, trail: covered });
        break;
      }
    }
  }

  /** A province rises, or more men join a revolt already there. */
  function raiseRevolt(v, legions) {
    let rebels = rebelsIn(v);
    if (rebels) {
      rebels.legions += legions;
      rebels.men = rebels.legions * CAMPAIGN.menPerLegion;
    } else {
      rebels = makeRebels(v, legions, somewhereIn(v) || farmsOf(v)[0]);
      game.armies.push(rebels);
    }
    v.unrest = 0; // the angry have gone to fight
    return rebels;
  }

  /**
   * After the season's meals: change each province's Unrest, then roll for revolts.
   * A province already in revolt does not raise a second force.
   */
  function stirProvinces(hungry, raids = []) {
    const revolts = [];
    for (const v of provinces) {
      UNREST.settle(v, hungry.includes(v), v.taxed ? COURT.RULES.taxUnrest : 0);
      v.taxed = false;
      v.unrest += raids.filter((r) => r.province === v).length * DIPLOMACY.RULES.raidUnrest;
      if (rebelsIn(v)) continue;
      const legions = UNREST.rollForRevolt(v, isGuarded(v));
      if (!legions) continue;
      revolts.push(raiseRevolt(v, legions));
    }
    return revolts;
  }

  Object.assign(window.PHALANX, { REBELS, rebelsIn, isGuarded, makeRebels, moveRebels, raiseRevolt, stirProvinces });
})();

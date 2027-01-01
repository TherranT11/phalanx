/*
 * Armies on the move. Every army holds a zone around it. An enemy who comes inside has to
 * stop, and if they are still that close when the season ends there is a battle: see
 * battles.js. Numbers are in data/battles.js.
 */
(() => {
  const {
    CONTENT, game, addReserve, project, cities, provinceAt, far, note, inRevolt, atWar, allied, onSeasonEnd,
    standing, armyById, changeArmy, recount, yourArmy, armyOf, leaderOf, nearestCity, sentTo, setService, here, many
  } = window.GAME;
  const RULES = CONTENT.battles;
  const KM = far(project(19, 46), project(19, 47)) / 111.2; // map units in a kilometre
  const ZONE = RULES.zone * KM;

  // --- Marching --------------------------------------------------------------

  const mayEnter = (nation, land) => land === nation || RULES.openTo.includes(land.id) || atWar(nation, land) || allied(nation, land);

  const STEP = 4; // how finely the ground is felt, in map units
  const ground = new Map(); // the province at a point, or null for sea and desert, as it is asked for
  function landAt(x, y) {
    const key = Math.round(x / 3) * 100000 + Math.round(y / 3);
    if (!ground.has(key)) ground.set(key, provinceAt({ x, y }));
    return ground.get(key)?.nation || null;
  }

  /** How far an army can go from now to the end of the season, in map units. */
  const marchOf = (forced) => RULES.march * KM * (game.turn % 4 === 3 ? RULES.winter : 1) * (forced ? RULES.forced : 1);

  /**
   * As far as an army gets towards a point within `range`: { x, y, whole }. It stops at the
   * sea, at deserts and at the border of a nation it may not enter. `whole` if it gets there.
   */
  function reach(army, to, range) {
    const d = Math.min(far(army, to), range);
    if (!d) return { x: army.x, y: army.y, whole: true };
    const [dx, dy] = [(to.x - army.x) / far(army, to), (to.y - army.y) / far(army, to)];
    const from = landAt(army.x, army.y);
    const allowed = new Map();
    const open = (land) => {
      if (!allowed.has(land)) allowed.set(land, land === from || mayEnter(army.nation, land));
      return allowed.get(land);
    };
    let best = 0;
    for (let s = STEP; ; s += STEP) {
      const at = Math.min(s, d);
      const [x, y] = [army.x + dx * at, army.y + dy * at];
      const land = at === d ? provinceAt({ x, y })?.nation || null : landAt(x, y);
      if (land && !open(land)) break;
      if (land) best = at;
      else if (at - best > RULES.ferry * KM) break;
      if (at === d) break;
    }
    while (best > 0 && !provinceAt({ x: army.x + dx * best, y: army.y + dy * best })) best = Math.max(0, best - 1); // landAt is only roughly right
    return { x: army.x + dx * best, y: army.y + dy * best, whole: best === d && far(army, to) <= range + 0.01 };
  }
  /** The outline of everywhere an army can march to. */
  const ringOf = (army, range) => Array.from({ length: 90 }, (_, i) => {
    const a = i * Math.PI / 45;
    return reach(army, { x: army.x + Math.cos(a) * range, y: army.y + Math.sin(a) * range }, range);
  });
  /** The city to go by when the straight way is barred, by water for instance. Null if none helps. */
  function cityOnTheWay(army, to) {
    const direct = far(army, to);
    const ways = cities.map((c) => ({ c, d: far(army, c) + far(c, to) })).filter(({ c, d }) => d < 2.2 * direct + 150 * KM && far(army, c) > STEP && far(c, to) > 0);
    const found = ways.sort((a, b) => a.d - b.d).slice(0, 50).find(({ c }) => reach({ x: c.x, y: c.y, nation: army.nation }, to, Infinity).whole && reach(army, c, Infinity).whole);
    return found ? found.c : null;
  }
  /** The best an army can do towards somewhere, going round whatever is in the way. */
  function towards(army, goal, range) {
    const to = reach(army, goal, Infinity).whole ? goal : cityOnTheWay(army, goal) || goal;
    let best = { x: army.x, y: army.y };
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) {
      const a = Math.atan2(to.y - army.y, to.x - army.x) + turn;
      const d = turn ? range : Math.min(range, far(army, to));
      const p = reach(army, { x: army.x + Math.cos(a) * d, y: army.y + Math.sin(a) * d }, range);
      if (far(p, to) < far(best, to) - 2) best = p;
      if (!turn && p.whole) break;
    }
    return best;
  }

  const rebelsFacing = (army) => inRevolt().filter((v) => v.nation === army.nation);
  /** Whoever an army would fight: [{ x, y }], armies and rebels. */
  const foesOf = (army) => [...standing().filter((a) => atWar(a.nation, army.nation)), ...rebelsFacing(army).map((v) => v.middle)];

  /** Everybody marches at once, in small steps, and stops where an enemy's zone begins. */
  function marchAll(orders) {
    const moving = new Map(orders.map(({ army, to }) => [army, { from: { x: army.x, y: army.y }, to, at: { x: army.x, y: army.y } }]));
    const now = (a) => moving.get(a)?.at || a;
    const foes = new Map([...moving.keys()].map((a) => [a, foesOf(a)]));
    const halted = new Set();
    const STEPS = 40;
    for (let i = 1; i <= STEPS; i++) {
      for (const [army, m] of moving) {
        if (halted.has(army)) continue;
        const next = { x: m.from.x + (m.to.x - m.from.x) * i / STEPS, y: m.from.y + (m.to.y - m.from.y) * i / STEPS };
        const near = foes.get(army).some((f) => far(next, now(f)) < ZONE && far(next, now(f)) < far(m.at, now(f)));
        m.at = next;
        if (near) halted.add(army);
      }
    }
    for (const [army, { from, at }] of moving) {
      // Nobody is stopped out on the water: they wait on the shore they came from
      let back = 1;
      const spot = () => ({ x: from.x + (at.x - from.x) * back, y: from.y + (at.y - from.y) * back });
      while (back > 0 && !provinceAt(spot())) back = Math.max(0, back - 0.05);
      changeArmy(army, spot());
    }
  }

  // --- Reinforcements --------------------------------------------------------

  /** They head straight for their army. Enemies in the way scatter them. */
  function moveColumns(range) {
    const { life } = game;
    life.columns = life.columns.filter((c) => {
      const army = armyById(c.army);
      if (!army.men) {
        addReserve(army.nation, c.men);
        note('The ' + army.name + ' is no more, and its reinforcements go home.', army.nation.id);
        return false;
      }
      const d = far(c, army);
      if (d <= range + ZONE) {
        changeArmy(army, { men: army.men + c.men });
        note(many(c.men) + ' reinforcements reach the ' + army.name + '.', army.nation.id);
        return false;
      }
      c.x += (army.x - c.x) * range / d;
      c.y += (army.y - c.y) * range / d;
      const foe = standing().find((a) => atWar(a.nation, army.nation) && far(a, c) < ZONE);
      if (foe) note('The ' + foe.name + ' scatters the reinforcements on their way to the ' + army.name + '.', foe.nation.id);
      return !foe;
    });
  }
  const columnsTo = (army) => (game.life ? game.life.columns.filter((c) => c.army === army.id) : []);
  /** In how many seasons a column arrives, if nobody moves and it is not winter. */
  const seasonsAway = (c) => Math.max(1, Math.ceil((far(c, armyById(c.army)) - ZONE) / (RULES.march * KM)));

  // --- The end of a season ---------------------------------------------------

  // --- Officers and their army ------------------------------------------------

  const isBeside = (army) => far(here(), army) < RULES.near * KM;
  setService(() => {
    const army = armyOf(game.you);
    return army && { army, city: nearestCity(army), leader: leaderOf(army), near: isBeside(army) };
  }, (p) => sentTo(p)?.start || p.home);

  // In the season just ending: which armies besiege which provinces, which ones marched, and how far they could
  const lately = { sieges: new Map(), marched: new Set(), range: 0, with: null };
  const planners = [];
  /** Have a say in what armies do: a function that returns [{ army, to }] or [{ army, siege }]. */
  const onMarching = (plan) => planners.push(plan);

  onSeasonEnd(() => {
    const { life } = game;
    game.turn--; // all this is still the season before
    const range = marchOf(false);
    const mine = yourArmy();
    const served = armyOf(game.you);
    lately.with = served && served !== mine && isBeside(served) ? { army: served, city: nearestCity(served) } : null;
    const plans = planners.flatMap((plan) => plan());
    const orders = plans.filter((o) => o.to);
    lately.sieges = new Map(plans.filter((o) => o.siege).map((o) => [o.army, o.siege]));
    if (mine && life.march) orders.push({ army: mine, to: life.march });
    marchAll(orders);
    game.turn++;
    recount();
    life.march = null;
    life.raises = 0;
    lately.marched = new Set(orders.map((o) => o.army));
    lately.range = range;
  });

  Object.assign(window.GAME, { BATTLES: RULES, KM, ZONE, lately, marchOf, reach, ringOf, towards, foesOf, rebelsFacing, moveColumns, columnsTo, seasonsAway, onMarching });
})();

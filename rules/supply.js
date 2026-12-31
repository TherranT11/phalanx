/*
 * Supply: farms, the harvest, grain stores and feeding armies.
 *
 * The rules work on plain objects and know nothing about the screen:
 *   army     { power, x, y, men, food, hungry }
 *   province { power, store, population, capital: { x, y } }
 *   farm     { province, x, y, stripped }
 * Distances are in the map's world units; 40 units is about 111 km.
 */
(() => {
  const RULES = {
    reach: 50,           // how near a farm or provincial capital must be (about 140 km)
    carrySeasons: 3,     // how many seasons of food an army can carry
    startSeasons: 2,     // how many it carries when the campaign opens
    startStorePerFarm: 4,
    menPerGrain: 5000,   // one grain feeds this many men for a season
    peoplePerGrain: 120000, // and this many townspeople, who also have local food
    hungrySpeed: 0.5,    // how fast a hungry army marches
    starvation: 0.1      // share of its men lost each season after the first
  };

  const d6 = () => 1 + Math.floor(Math.random() * 6);
  const harvestRoll = () => d6() + 3;
  const HARVEST_RANGE = '4 to 9';

  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= RULES.reach;
  const byDistance = (from) => (a, b) =>
    Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y);

  /** Grain an army eats in a season. */
  const need = (army) => Math.ceil(army.men / RULES.menPerGrain);
  /** Grain a province's people eat in a season. */
  const provinceNeed = (v) => Math.ceil(v.population / RULES.peoplePerGrain);
  const capacity = (army) => need(army) * RULES.carrySeasons;
  const room = (army) => Math.max(0, capacity(army) - army.food);
  /** Whole seasons an army can last on what it carries. */
  const seasonsLeft = (army) => Math.floor(army.food / need(army));
  /** Hungry armies march slowly until they have a season's food again. */
  const isSlow = (army) => army.hungry > 0 && army.food < need(army);

  /** Armies may strip their own power's farms, and any in enemy Parthia. */
  const mayStrip = (army, farm) =>
    farm.province.power === army.power || !farm.province.power.playable;

  /** Farms within reach that an army may requisition, nearest first. */
  const farmsNear = (army, farms) => farms
    .filter((f) => mayStrip(army, f) && near(army, f))
    .sort(byDistance(army));

  /** This power's provinces whose capital is within reach, nearest first. */
  const storesNear = (army, provinces) => provinces
    .filter((v) => v.power === army.power && near(army, v.capital))
    .sort((a, b) => byDistance(army)(a.capital, b.capital));

  /** Take the standing crop. What the army cannot carry is wasted. */
  function requisition(army, farm) {
    const rolled = d6();
    const taken = Math.min(rolled, room(army));
    army.food += taken;
    farm.stripped = true;
    return { rolled, taken };
  }

  /** Armies beside a provincial capital fill up from its store. */
  function restock(armies, provinces) {
    for (const army of armies) {
      for (const v of storesNear(army, provinces)) {
        const taken = Math.min(room(army), v.store);
        army.food += taken;
        v.store -= taken;
      }
    }
  }

  /** Every farm not stripped feeds the armies in reach, then its provincial capital. */
  function harvest(armies, farms, blightOn) {
    const loads = [];
    for (const farm of farms) {
      if (farm.stripped) continue;
      let grain = Math.max(0, harvestRoll() - blightOn(farm));
      const hungriest = armies
        .filter((a) => a.power === farm.province.power && near(a, farm) && room(a) > 0)
        .sort((a, b) => a.food / need(a) - b.food / need(b));
      for (const army of hungriest) {
        const given = Math.min(room(army), grain);
        if (!given) break;
        army.food += given;
        grain -= given;
        loads.push({ farm, army, grain: given });
      }
      if (grain) {
        farm.province.store += grain;
        loads.push({ farm, province: farm.province, grain });
      }
    }
    return loads;
  }

  function eat(army) {
    const meal = need(army);
    if (army.food >= meal) {
      army.food -= meal;
      army.hungry = 0;
      return 0;
    }
    army.food = 0;
    army.hungry += 1;
    if (army.hungry === 1) return 0;
    const lost = Math.round(army.men * RULES.starvation);
    army.men -= lost;
    return lost;
  }

  /** Townspeople eat from their province's store. Returns the provinces that ran short. */
  function feedPeople(provinces) {
    return provinces.filter((v) => {
      const meal = provinceNeed(v);
      const short = v.store < meal;
      v.store = Math.max(0, v.store - meal);
      return short;
    });
  }

  /**
   * Close one season and open the next, once armies have marched.
   * `season` is the one closing: 0 spring, 1 summer, 2 autumn, 3 winter.
   * `blightOn` says how much less than usual a farm yields.
   * Armies draw on the stores before the townspeople do. Returns the grain carted
   * from farms, the men lost to hunger, and the provinces not fully fed.
   */
  function endSeason({ season, armies, provinces, farms, player, blightOn = () => 0 }) {
    restock(armies, provinces);
    if (season === 1) {
      // The other side requisitions only when it would otherwise go hungry.
      for (const army of armies) {
        if (army.power === player) continue;
        for (const farm of farmsNear(army, farms)) {
          if (army.food >= need(army)) break;
          if (!farm.stripped) requisition(army, farm);
        }
      }
    }
    const losses = armies.map((army) => ({ army, lost: eat(army) })).filter((l) => l.lost);
    const hungry = feedPeople(provinces);
    let loads = [];
    if (season === 1) loads = harvest(armies, farms, blightOn);
    if (season === 2) for (const farm of farms) farm.stripped = false; // sown again
    restock(armies, provinces);
    return { loads, losses, hungry };
  }

  // --- Artwork --------------------------------------------------------------

  const FARM_W = 76;
  const FARM_H = 52;
  const WAGON_W = 66;
  const WAGON_H = 36;
  const LINE = 'stroke="#2a2118" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';

  /** Repeats `draw(x, y)` over the field's rows, back to front. */
  function rows(draw) {
    let out = '';
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 6; i++) out += draw(15 + i * 9 - r * 3.5, 27 + r * 8.5);
    }
    return out;
  }

  // The field in each season, then as an army leaves it.
  const FIELDS = {
    spring: ['#8a7442', rows((x, y) =>
      `<path d="M${x} ${y}v-5M${x} ${y - 1}l-3 -3M${x} ${y - 1}l3 -3" stroke="#4f8a34" stroke-width="2.2" fill="none"/>`)],
    summer: ['#b98a2c', rows((x, y) =>
      `<path d="M${x} ${y + 1}v-13" stroke="#8d6414" stroke-width="1.8"/>
       <ellipse cx="${x}" cy="${y - 14}" rx="3.1" ry="6" fill="#f7cf4d" stroke="#8d6414" stroke-width="1.2"/>`)],
    autumn: ['#c7a45c', rows((x, y) => `<path d="M${x} ${y}v-3" stroke="#8d6a2c" stroke-width="1.8"/>`) +
      [[22, 34], [40, 31], [33, 44], [52, 41]].map(([x, y]) =>
        `<path d="M${x - 5} ${y}L${x - 2} ${y - 7}L${x - 6} ${y - 14}H${x + 6}L${x + 2} ${y - 7}L${x + 5} ${y}Z" fill="#efc24a" ${LINE}/>`).join('')],
    winter: ['#857257', rows((x, y) =>
      `<path d="M${x - 4} ${y - 1}h8" stroke="#e9e6dc" stroke-width="2.6"/>`)],
    stripped: ['#6b5232', rows((x, y) =>
      `<path d="M${x - 3} ${y - 1}l5 -2M${x + 1} ${y}l2 -4" stroke="#3f2f1b" stroke-width="1.6"/>`)]
  };

  const farmSvg = ([soil, crop]) => `
    <path d="M14 20H72L58 49H2Z" fill="${soil}" ${LINE}/>
    ${crop}
    <path d="M52 13h16v12H52Z" fill="#ead9b4" ${LINE}/>
    <path d="M48 14L60 4L72 14Z" fill="#b5502f" ${LINE}/>
    <path d="M58 18h5v7h-5Z" fill="#5a3b20"/>`;

  // A farmer leading a loaded cart to the left
  const WAGON_SVG = `
    <ellipse cx="33" cy="33" rx="30" ry="3" fill="rgba(20, 14, 10, 0.3)"/>
    <path d="M9 31V22M13 31V22" stroke="#2a2118" stroke-width="2.6"/>
    <path d="M6 14h10l1 10H5Z" fill="#6f8a3c" ${LINE}/>
    <circle cx="11" cy="9.500" r="4.200" fill="#e6be9a" ${LINE}/>
    <path d="M4 8Q11 0 18 8Z" fill="#e3bd62" ${LINE}/>
    <path d="M15 19L30 22" ${LINE}/>
    <path d="M30 17q3 -10 9 -8q3 -6 9 -2q8 -2 9 5q4 1 4 5Z" fill="#f2c94e" ${LINE}/>
    <path d="M28 16H63L60 25H31Z" fill="#8a5a2e" ${LINE}/>
    <circle cx="46" cy="26" r="7" fill="#a8763f" ${LINE}/>
    <path d="M46 19v14M39 26h14" ${LINE}/>`;

  /** Draws an SVG once, at three times size, and returns it as a canvas. */
  function paint(w, h, body, onReady) {
    const picture = document.createElement('canvas');
    picture.width = w * 3;
    picture.height = h * 3;
    const image = new Image();
    image.onload = () => {
      picture.getContext('2d').drawImage(image, 0, 0);
      onReady();
    };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}">${body}</svg>`);
    return picture;
  }

  function paintSupply(onReady) {
    const fields = {};
    for (const [state, field] of Object.entries(FIELDS)) {
      fields[state] = paint(FARM_W, FARM_H, farmSvg(field), onReady);
    }
    return { fields, wagon: paint(WAGON_W, WAGON_H, WAGON_SVG, onReady) };
  }

  window.EMPIRE_SUPPLY = {
    near, provinceNeed,
    RULES, HARVEST_RANGE, need, capacity, room, seasonsLeft, isSlow,
    farmsNear, storesNear, requisition, endSeason,
    FARM_W, FARM_H, WAGON_W, WAGON_H, paintSupply
  };
})();

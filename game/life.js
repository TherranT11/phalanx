/*
 * Your life in this campaign: what you can do each season, what came of it, and travel,
 * which everyone can do. Each career adds its own actions: see business.js and officers.js.
 *
 * `game.life` is everything that is yours alone, kept plain so that it can be saved as it is.
 */
(() => {
  const {
    CONTENT, game, project, isLand, provinces, cities, chance, whereIs, legacyOf, statsAtFirst, setBuilt, NOBODY
  } = window.GAME;
  const RULES = CONTENT.actions;

  /*
   * By standing: { begin(person), doing, season() }
   *   begin    what a new life has besides the below
   *   doing    the actions, by name. Each returns what happened, or nothing if it could not be done
   *   season   what falls due when a season begins
   */
  const careers = {};
  let careerNow = () => game.you.standing.id; // generals.js knows better: whoever leads an army acts as a general
  const setCareerNow = (find) => { careerNow = find; };
  /** What a career adds. More can be added to it later. */
  const addCareer = (standing, career) => { careers[standing] = { ...careers[standing], ...career, doing: { ...careers[standing]?.doing, ...career.doing } }; };

  const newLife = (p) => ({
    luck: Math.random().toString(36).slice(2), // settles every throw of the dice, so that a refresh cannot change one
    at: p.home.id,
    left: RULES.perSeason,
    ...statsAtFirst(p), // wealth, influence and command
    legacy: 0, // gained or lost since the beginning
    ran: [], // what can be done once a season, and has been
    sizes: {}, // asset id: size, where it has grown
    built: [], // { kind, name, city, makes, ready }
    career: '', // your position, once it has changed
    wounded: false,
    dead: '', // how you died, if you have
    unrest: {}, // province: level, where it has changed
    revolts: {}, // province: how many are in revolt
    generals: {}, // army id: [who, turn], where a nation has appointed somebody
    raised: {}, // person: their rank, for those promoted so that they could lead
    armies: {}, // army id: { x, y, men }, where anything has changed
    renamed: {}, // army id: what it is called now, if not as at first
    merged: false, // whether the armies of older saves have been joined up: see armies.js
    morale: {}, // nation: its National Morale, once that has changed
    hands: {}, // person: the battle cards they hold, once they have drawn or played one
    spent: {}, // person: the Wealth that other generals have spent on their armies
    army: '', // id of the army you lead
    march: null, // where it is going this season: { x, y, forced }
    learned: {}, // person: the Command others have gained in battle
    raises: 0, // how often you have raised troops this season
    seen: {}, // army id or province: when your patrols last saw who is there
    columns: [], // reinforcements on their way: { army, men, x, y }
    battle: null, // the battle you are in, or have yet to read about: see battles.js
    posts: {}, // person: [standing, title, turn], for those who have won or lost an office: see politics.js
    died: NOBODY, // person: the turn they died of old age in
    crowned: NOBODY, // nation: [who, turn], where somebody has followed a ruler who did
    marriages: [], // whoever you have married, latest last
    sway: {}, // person: the Influence others have gained or lost
    laws: {}, // nation: { last, passed }, when it last passed a law, and all it has
    faction: null, // the one you are in: see factions.js
    ownFaction: null, // the one you founded
    support: {}, // faction: its Support, once that has changed
    garrison: null, // when you last won over the soldiers in the capital
    funded: {}, // nation: how many men its ministers have paid for this season
    arrested: false,
    arrests: 0, // how often you have been
    reserves: {}, // nation: how many troops belong to no army, once that has changed
    founded: [], // new armies: { id, name, nation, city, men, turn }
    reports: [], // battles on your nation's land that you have yet to read about
    treasury: {}, // nation: what is in it, once it has changed
    owners: {}, // province: the nation that holds it, where it is not its own
    forts: {}, // province: how many seasons longer its walls hold, where somebody has worked on them
    sieges: {}, // province: { by, done }, the nation besieging it and for how many seasons
    siege: false, // whether your army besieges this season
    orders: [], // from rulers to armies, on their way or being carried out: see orders.js
    given: 0, // how many orders you have given this season
    victory: null, // when you last won a battle
    barred: 0, // the turn from which you may lead an army again, if you have been dismissed
    news: [], // { title, text } that you have yet to read
    world: null, // who is at war, and in which coalition, once anybody has asked: see diplomacy.js
    goodwill: {}, // two nations: how they feel about each other, where it has changed
    truces: {}, // two nations: the turn until which they may not go to war
    declared: [], // wars that begin when the season ends: [who, on whom], by nation id
    leads: null, // the nations you rule, by id, as you last knew
    missed: [], // events that did not happen, because armies were elsewhere
    victories: {}, // person: the battles they have won as a general
    revolution: null, // what France has decided: see revolution.js
    log: [], // { turn, text, nation }: with the nation's id if it is news of theirs
    ...careers[p.standing.id]?.begin?.(p)
  });

  const taking = [];
  /** Do something whenever another life is taken up. */
  const onLife = (job) => taking.push(job);
  function setLife(life) {
    game.life = life;
    taking.forEach((job) => job());
    setBuilt(life ? life.built : []);
  }

  const here = () => whereIs(game.you);
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const tidy = (text) => text.replace(/\bthe (?=\S+’s Corps)/gi, ''); // for armies named after somebody
  const note = (text, nation) => game.life.log.push({ turn: game.turn, text: tidy(text), nation });
  /** Put something in front of the player, in a window of its own. */
  const tell = (title, text, more) => game.life.news.push({ title, text: tidy(text), ...more });
  /** True so many times in 100. */
  const lucky = (what, percent) => chance(game.life.luck + what)() * 100 < percent;
  /** Yours and theirs, whenever two people contend. */
  function twoDice(what) {
    const rand = chance(game.life.luck + what);
    return [1, 2].map(() => 1 + Math.floor(rand() * 6));
  }
  /** How often, in 100, a die and so much more matches another die. */
  function oddsOf(ahead) {
    let good = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + ahead >= b) good++;
    return Math.round(good / 0.36);
  }
  const pay = (amount) => {
    if (game.life.wealth < amount) return false;
    game.life.wealth -= amount;
    return true;
  };
  /** Add to your Legacy, or take away, but never below nothing. Returns words for it. */
  function gainLegacy(n) {
    const change = Math.max(n, -legacyOf(game.you));
    game.life.legacy += change;
    return change ? ' ' + (change > 0 ? '+' : '−') + Math.abs(change) + ' Legacy.' : '';
  }

  // --- Travel ----------------------------------------------------------------

  const neighbours = new Map(provinces.map((v) => [v, new Set([v])]));
  {
    const corners = new Map();
    for (const v of provinces) {
      for (const line of CONTENT.shapes.provinces[v.name]) {
        for (let i = 0; i < line.length; i += 2) {
          const key = line[i] + ',' + line[i + 1];
          if (!corners.has(key)) corners.set(key, new Set());
          corners.get(key).add(v);
        }
      }
    }
    // Provinces also meet out at sea, where no road goes
    const ashore = ([key, meeting]) => meeting.size > 1 && isLand(project(...key.split(',').map((n) => n / 100)));
    for (const [, meeting] of [...corners].filter(ashore)) for (const a of meeting) for (const b of meeting) neighbours.get(a).add(b);
  }

  const seaOf = (city) => Object.keys(RULES.seas).find((s) => RULES.seas[s].includes(city.name) || RULES.seas[s].includes(city.province.name)) || 'atlantic';

  /** How far apart two ports are by ship, or Infinity if none sails between them. */
  function voyage(a, b) {
    const [from, to] = [seaOf(a), seaOf(b)];
    if (from === to) return far(a, b);
    const strait = RULES.straits.find((s) => s.includes(from) && s.includes(to));
    if (!strait) return Infinity;
    const p = project(strait[2], strait[3]);
    return far(a, p) + far(p, b);
  }

  /** How one action takes you to a city: 'road', 'sea', or null. */
  function wayTo(city) {
    const from = here();
    if (city === from) return null;
    if (neighbours.get(from.province).has(city.province)) return 'road';
    return from.port && city.port && voyage(from, city) <= RULES.sail ? 'sea' : null;
  }

  let reached = { from: null, list: [] };
  /** Every city one action away. */
  function withinReach() {
    if (reached.from !== here()) reached = { from: here(), list: cities.filter(wayTo) };
    return reached.list;
  }

  function travel(city) {
    const way = wayTo(city);
    if (!way) return '';
    game.life.at = city.id;
    return 'You travel to ' + city.name + (way === 'sea' ? ' by sea.' : '.');
  }

  // --- Doing it --------------------------------------------------------------

  const ending = [];
  /** Do something as every season ends, before anything else. */
  const onSeasonEnd = (job) => ending.push(job);

  const seasonal = [];
  /** Do something at the start of every season, whoever you are. */
  const onSeason = (job) => seasonal.push(job);

  const common = { travel };
  /** Actions that do not depend on a career. */
  const addCommon = (doing) => Object.assign(common, doing);

  const listeners = [];
  /** Hear about every action once it is done, as text. */
  const onAct = (listener) => listeners.push(listener);

  /** Do something with one of your actions. Returns whether it was done. */
  function act(what, ...details) {
    const doing = common[what] || careers[careerNow()]?.doing?.[what];
    if (!doing || game.life.left < 1 || game.life.dead) return false;
    const text = doing(...details);
    if (!text) return false;
    game.life.left--;
    game.unsaved = true;
    note(text);
    listeners.forEach((l) => l(text));
    return true;
  }

  const leaving = [];
  /** Do something just before a season ends. */
  const onLeaving = (job) => leaving.push(job);

  /** On to the next season: new actions, and whatever falls due. */
  function passSeason() {
    const { life } = game;
    leaving.forEach((job) => job());
    game.turn++;
    game.unsaved = true;
    ending.forEach((job) => job());
    life.left = life.wounded || life.arrested ? 1 : RULES.perSeason;
    if (life.wounded) note('You are recovering from your wound, and have one action this season.');
    if (life.arrested) note('You are let out of prison late, and have one action this season.');
    life.wounded = false;
    life.arrested = false;
    life.ran = [];
    careers[game.you.standing.id]?.season?.();
    seasonal.forEach((job) => job());
  }

  Object.assign(window.GAME, {
    RULES, addCareer, addCommon, areNeighbours: (a, b) => neighbours.get(a).has(b), setCareerNow, careerNow: () => careerNow(), newLife, setLife, onLife, here, far, note, tell, lucky, twoDice, oddsOf, pay, gainLegacy, wayTo, withinReach, act, onAct, onSeason, onSeasonEnd, onLeaving, passSeason
  });
})();

/*
 * Provinces that break away. If rebels take a provincial capital, the province becomes a
 * people of its own, much like those beyond the frontiers in data/: with a name, a colour,
 * a ruler, an army, and relations with each empire. It is at War with the one it left.
 *
 * It can be taken by any empire at War with it, or by Parthia: an army must reach its city
 * while no enemy army is left in the province. The people is then no more.
 *
 * Each is an entry in TRIBES with `breakaway: { province, from, since }`, for as long as it lasts.
 */
(() => {
  const {
    UNREST, DIPLOMACY, BATTLE, PEOPLE, CAMPAIGN, TRIBES, EVERYONE, TONES, REBELS, EMPIRES, game, picked, hovered, provinces,
    provinceNamed, provinceAt, atCapital, rebelsIn, characterWith, setJourney, makeArmy, standingRoomNear, relation, levelOf, setLevel,
    settledIn, rulerOfTribe, flagOf, willPass, record, dateOf
  } = window.PHALANX;

  const { WAR, NEUTRAL } = DIPLOMACY;
  const NEARBY = 300 * CAMPAIGN.mapScale; // how far away the provinces are that they might raid

  /** What a province is called now. */
  const landName = (v) => (v.power.breakaway ? v.power.region[0] : v.name);

  /** What makes a rebel leader who they are; most others are in the era's characters.js. */
  const personal = (c) => c && {
    id: c.id, name: c.name, sex: c.sex, years: c.years,
    wealth: c.wealth, command: c.command, influence: c.influence, relationships: c.relationships, cards: c.cards
  };

  /** The two provinces of an empire nearest to one. */
  function nearestTo(v, power) {
    const far = (o) => Math.hypot(o.capital.x - v.capital.x, o.capital.y - v.capital.y);
    return provinces.filter((o) => o.power === power && far(o) <= NEARBY)
      .sort((a, b) => far(a) - far(b)).slice(0, 2).map((o) => o.name);
  }

  /** A new people, holding a province. `from` is the id of the power it left, and `leader` its ruler. */
  function found({ province, from, since, leader }) {
    const v = provinceNamed(province);
    const [realm, name, colour] = CAMPAIGN.breakaways[province];
    const { capital } = v;
    const id = 'free-' + province;
    const people = {
      id, name, colour,
      region: [realm, ...CAMPAIGN.regions.find((r) => r[0] === province).slice(1)],
      seat: [capital.name, capital.modern, capital.lon, capital.lat, capital.population],
      tone: id,
      playable: false,
      tribal: true,
      breakaway: { province, from, since },
      relations: Object.fromEntries(EMPIRES.map((p) => [p.id, {
        level: p.id === from ? WAR : NEUTRAL,
        get near() { return nearestTo(v, p); } // lands change hands
      }])),
      letter: name[0],
      rulerTitle: 'King of the ' + name,
      ruler: { ...leader, office: 'ruler', power: id, home: capital.name }
    };
    TONES[id] = { fill: colour + 'a6', line: '#2c2417', swatch: colour, banner: colour };
    TRIBES.push(people);
    EVERYONE.push(people);
    v.power = people;
    return people;
  }

  /** Take a people off every list. Who holds its province is for the caller to say. */
  function strikeOut(people) {
    for (const list of [TRIBES, EVERYONE]) if (list.includes(people)) list.splice(list.indexOf(people), 1);
  }

  // --- Breaking away --------------------------------------------------------------

  /** Whether rebels have reached the capital of their province, with nobody there to stop them. */
  const hasFallen = (v) => Boolean(rebelsIn(v)) && atCapital(rebelsIn(v), v) &&
    !game.armies.some((a) => flagOf(a) === v.power && atCapital(a, v, UNREST.RULES.guard));

  /** Returns a line of news. */
  function breakAway(v) {
    const rebels = rebelsIn(v);
    const leader = characterWith(rebels);
    const from = v.power;
    // Peoples settled there are left without the home they were given
    for (const t of TRIBES.filter((o) => settledIn(o) && relation(o, settledIn(o)).home === v.name)) {
      const r = relation(t, settledIn(t));
      setLevel(t, settledIn(t), NEUTRAL);
      Object.assign(r, { home: null, due: null });
    }
    for (const c of game.characters.filter((o) => o.office === 'governor' && o.province === v)) PEOPLE.appoint(c, null);
    game.musters = game.musters.filter((m) => m.province !== v.name);
    game.requests = game.requests.filter((r) => r.province !== v.name);
    game.petitions = game.petitions.filter((p) => p.province !== v.name);

    const people = found({ province: v.name, from: from.id, since: game.turn, leader: personal(leader) });
    game.relations[people.id] = Object.fromEntries(EMPIRES.map((p) => [p.id, { level: people.relations[p.id].level, ask: null }]));
    game.sides[people.id] = { morale: BATTLE.RULES.morale, settlers: [] };
    const host = makeArmy({
      id: people.id + '-1', number: people.letter, name: 'Host of the ' + people.name, legions: rebels.legions, power: people,
      ...standingRoomNear(v.capital)
    });
    game.armies = game.armies.map((a) => (a === rebels ? host : a));
    for (const a of game.armies) if (a.target === rebels) a.target = host;
    for (const k of game.couriers) if (k.order.target === rebels.id) k.order.target = host.id;
    for (const held of [picked, hovered]) if (held.army === rebels) held.army = host;
    PEOPLE.appoint(leader, 'ruler');
    Object.assign(leader, { power: people, army: host, x: host.x, y: host.y, home: v.capital.name });
    leader.title = people.rulerTitle;
    v.unrest = 0;

    const line = v.capital.name + ' has fallen to the rebels! ' + v.name + ' breaks away from the ' + from.name + ' as ' + landName(v) +
      ', under ' + leader.name + ', ' + people.rulerTitle + '.';
    if (from === game.player) {
      record('The ' + people.name + ' break away with ' + v.name + '. You are at War with them.', 'bad');
      return line + ' You are at War. ' + howToRetake(people);
    }
    record('The ' + people.name + ' break away from the ' + from.name + '. Your relations with them are Neutral.');
    return line;
  }

  // --- Taking a province back -------------------------------------------------------

  /** Whether an army's side may take a people's city: an empire at War with it, or Parthia. */
  const mayTake = (power, people) => !power.tribal && power !== REBELS &&
    (power.playable ? levelOf(people, power) === WAR || !rulerOfTribe(people) : true);

  /** An army that has taken the city of a people that broke away, or null. */
  function conqueror(people) {
    const v = provinceNamed(people.breakaway.province);
    const within = game.armies.filter((a) => a.power === people || provinceAt(a) === v || atCapital(a, v));
    return within.find((a) => atCapital(a, v) && mayTake(a.power, people) &&
      !within.some((o) => (o.power === people && provinceAt(o) === v) || (flagOf(o) !== a.power && !willPass(a, o)))) || null;
  }

  /** A people's armies, its ruler and all its leaders are gone. */
  function disbandAll(people) {
    const gone = game.armies.filter((a) => a.power === people); // any of theirs still elsewhere go home
    game.armies = game.armies.filter((a) => !gone.includes(a));
    game.characters = game.characters.filter((c) => c.power !== people);
    for (const a of game.armies) if (gone.includes(a.target)) a.target = null;
    for (const c of game.characters) if (gone.includes(c.joining)) setJourney(c, []);
    for (const held of [picked, hovered]) {
      if (gone.includes(held.army)) held.army = null;
      if (held.character?.power === people) held.character = null;
    }
  }

  /** Returns a line of news. */
  function retake(people, army) {
    const v = provinceNamed(people.breakaway.province);
    disbandAll(people);
    strikeOut(people);
    delete game.relations[people.id];
    delete game.sides[people.id];
    v.power = army.power;
    v.unrest = 0;
    const back = people.breakaway.from === army.power.id;
    const line = 'The ' + army.name + ' takes ' + v.capital.name + '. ' + v.name + (back ? ' is part of the ' + army.power.name + ' again.'
      : ' now belongs to the ' + army.power.name + '.');
    record(line, army.power === game.player ? 'good' : 'plain');
    return line;
  }

  /** What it takes, in words. */
  const howToRetake = ({ breakaway: { province } }) => 'To take the province while at War, clear it of enemy armies and march one of your own to ' +
    provinceNamed(province).capital.name + '.';

  /** The same, after where they came from. */
  const historyOf = (people) => 'Broke away from the ' + CAMPAIGN.powers.find((p) => p.id === people.breakaway.from).name + ' in ' +
    dateOf(people.breakaway.since) + '. ' + howToRetake(people);

  /** Once the turn's battles are over: who has taken which cities. Returns news. */
  function landsChangeHands() {
    const news = [];
    for (const people of TRIBES.filter((t) => t.breakaway)) {
      const army = conqueror(people);
      if (army) news.push(retake(people, army));
    }
    for (const v of provinces.filter(hasFallen)) news.push(breakAway(v));
    return news;
  }

  // --- Saving ---------------------------------------------------------------------

  const saveLands = () => ({
    owners: provinces.map((v) => v.power.id),
    breakaways: TRIBES.filter((t) => t.breakaway).map(({ breakaway, ruler }) => ({ ...breakaway, leader: personal(ruler) }))
  });

  /** Put every province in the hands it was saved in, or for a new game its first. */
  function loadLands(state) {
    for (const people of TRIBES.filter((t) => t.breakaway)) strikeOut(people);
    provinces.forEach((v, i) => {
      v.power = CAMPAIGN.powers.find((p) => p.id === state?.owners?.[i]) || v.homeland;
    });
    for (const was of state?.breakaways || []) found(was);
  }

  Object.assign(window.PHALANX, {
    landName, personal, disbandAll, landsChangeHands, historyOf, saveLands, loadLands
  });
})();

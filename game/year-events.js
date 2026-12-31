/*
 * The event of each year as it happens to Rome: whether it does, what it does, what a
 * Consul may decide, and whatever goes on for turns afterwards. If the player is not of a
 * Consul's family, a Consul of the computer's decides. If the player is not Rome at all,
 * they only hear of it. What is remembered between turns is described in game/annals.js.
 */
(() => {
  const {
    CAMPAIGN, DATA, DIPLOMACY, PEOPLE, UNREST, game, picked, hovered, changed, dateOf, isOwn, rulersOf, freeSlots, project, provincesOf, provinceNamed,
    provinceAt, atCapital, ground, farmsOf, tribeNamed, relation, levelOf, setLevel, shift, record, hostOf, rulerOfTribe, makeArmy, standingRoomNear,
    setJourney, characterWith, hasAnnals, missionOf, remember, enthroneHeir, billNamed, introduceLaw, moveSeat, inGreatWar, BATTLE, conquer, isToTheEnd
  } = window.PHALANX;
  const { RULES, d, dice, turnOf, events } = window.EMPIRE_ANNALS;
  const { WAR, RAIDS, AGGRESSIVE, NEUTRAL } = DIPLOMACY;

  const rome = CAMPAIGN.powers.find(hasAnnals) || null;
  const isPlayers = () => game.player === rome;
  const heard = (news) => (isPlayers() ? news : []);
  const cityNamed = (name) => DATA.cities.find((c) => c.name === name);
  const eventNamed = (id) => events.find((e) => e.id === id);
  /** What it says, with each people's ruler named as he is now. */
  const describe = ({ description }) => description.replace(/\{(\w+)\}/g, (_, id) => rulerOfTribe(tribeNamed(id))?.name || 'the leader of the ' + tribeNamed(id).name);
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // --- Small changes ----------------------------------------------------------------

  const treasury = () => game.treasury[rome.id];
  function pay(n) { game.treasury[rome.id] -= n; }
  function lift(n) {
    const side = game.sides[rome.id];
    side.morale = Math.max(0, side.morale + n);
  }
  /** Change the Unrest of whichever of these provinces are Rome's. */
  function stir(names, n) {
    for (const v of names.map(provinceNamed)) if (v?.power === rome) UNREST.stir(v, n);
  }
  /** A line for the player's diplomatic log as well. */
  function log(text, tone) {
    if (isPlayers()) record(text, tone);
    return text;
  }
  /** Relations are at best this from now on, and whatever bribe held them is forgotten. */
  function worsenTo(tribe, level) {
    if (levelOf(tribe, rome) <= level || game.conquered[tribe.id]) return;
    relation(tribe, rome).bribe = null;
    setLevel(tribe, rome, level);
  }

  const isFighting = (id) => inGreatWar(tribeNamed(id), rome);
  const isHostileTo = (id) => levelOf(tribeNamed(id), rome) <= AGGRESSIVE;
  /** Whether a people can still fight. The Samnites are not done for until the great war has been won. */
  function exists(id) {
    const t = tribeNamed(id);
    if (game.conquered[id]) return false;
    return Boolean(hostOf(t) || rulerOfTribe(t)) || (id === 'samnites' && (isFighting(id) || game.turn <= turnOf(eventNamed('samnite_war').trigger, CAMPAIGN.year)));
  }
  const mainHost = (tribe) => game.armies.find((a) => a.power === tribe && !missionOf(a)) || null;
  const legionsIn = (v) => game.armies.filter((a) => a.power === rome && provinceAt(a) === v).reduce((n, a) => n + a.legions, 0);

  // --- Armies the events raise -------------------------------------------------------

  /** An army for one campaign, under a leader of its own. */
  function raiseForce({ id, tribe, name, number, legions, at, mission }) {
    const army = makeArmy({ id, number, name, legions, power: tribe, ...standingRoomNear(at) });
    const taken = game.characters.map((c) => c.name);
    const leader = {
      id: 'captain-' + id, name: DIPLOMACY.rulerName({ people: tribe.kin, sex: 'm', taken }), sex: 'm', years: 38 - Math.floor(game.turn / 4),
      command: 4 + d(3), influence: 4, wealth: 1, born: true, home: tribe.seat[0], relationships: [], power: tribe,
      x: army.x, y: army.y, city: null, army, bound: null, joining: null, route: [], stops: [], title: '', province: null, orders: [], cards: null
    };
    PEOPLE.appoint(leader, 'captain');
    game.characters.push(leader);
    game.armies.push(army);
    game.annals.missions.push({ army: id, ...mission });
    return army;
  }

  /** A people whose host was destroyed takes the field again, under its ruler or a new one. */
  function raiseHost(tribe, legions) {
    const army = makeArmy({
      id: tribe.id + '-1', number: tribe.letter, name: 'Host of the ' + tribe.name, legions, power: tribe, ...standingRoomNear(cityNamed(tribe.seat[0]))
    });
    game.armies.push(army);
    const leader = rulerOfTribe(tribe);
    if (leader) Object.assign(leader, { army, city: null, x: army.x, y: army.y });
    else enthroneHeir({ power: tribe, army, x: army.x, y: army.y, city: null, sex: 'm' });
  }

  /** It goes home, and is seen no more. */
  function disband(id) {
    const a = game.armies.find((o) => o.id === id);
    game.annals.missions = game.annals.missions.filter((m) => m.army !== id);
    if (!a) return;
    game.armies = game.armies.filter((o) => o !== a);
    game.characters = game.characters.filter((c) => c.army !== a);
    for (const o of game.armies) if (o.target === a) Object.assign(o, { target: null, route: [], stops: [] });
    for (const c of game.characters) if (c.joining === a) setJourney(c, []);
    for (const held of [picked, hovered]) {
      if (held.army === a) held.army = null;
      if (held.character?.army === a) held.character = null;
    }
  }

  const armiesOn = (kind) => game.annals.missions.filter((m) => m.kind === kind && game.armies.some((a) => a.id === m.army));
  const armyOn = (kind) => armiesOn(kind)[0] || null;

  /** Send a people's host to plunder the closest Roman city. Returns a line about it. */
  function sendRaid(tribe, light) {
    const host = mainHost(tribe);
    const towns = provincesOf(rome).flatMap((v) => v.cities.map((city) => ({ v, city, goal: standingRoomNear(city) })));
    const near = towns.sort((p, q) => far(p.city, host) - far(q.city, host)).find(({ goal }) => ground.findRoute(host, goal));
    if (!near) return 'They find no road to any Roman city, and turn back.';
    worsenTo(tribe, RAIDS);
    game.annals.missions.push({ army: host.id, kind: 'raid', city: near.city.name, province: near.v.name, goal: near.goal, ...(light && { light }) });
    return log('The ' + tribe.name + ' are marching on ' + near.city.name + ', in ' + near.v.name + ', with ' + host.legions + ' legions.', 'bad');
  }

  /** Peoples gather one army, to seek out the nearest of Rome's. Returns a line about it. */
  function gather({ id, name, title, leader, allies, at, place }) {
    const legions = RULES.ally * allies.length;
    raiseForce({ id, tribe: leader, name: title, number: 'C', legions, at, mission: { kind: 'hunt', name, until: game.turn + RULES.year } });
    return log('The ' + allies.map((t) => t.name).join(', ') + ' gather ' + legions + ' legions at ' + place + '.', 'bad');
  }

  /** War that no envoy can end. */
  function startWar(tribe, more) {
    const r = relation(tribe, rome);
    if (r.bribe) r.bribe = null; // it has bought nothing
    setLevel(tribe, rome, WAR);
    game.annals.wars.push({ tribe: tribe.id, since: game.turn, ...more });
  }

  /** An army that has just landed stays at its base for a while, and fights whoever comes near. False if it is free to go. */
  function holdBase(a) {
    const war = game.annals.wars.find((w) => w.tribe === a.power.id && w.waits > game.turn);
    if (!war || a !== mainHost(a.power)) return false;
    const [comer] = game.armies.filter((o) => o.power === rome && provinceAt(o) === provinceAt(a)).sort((p, q) => far(p, a) - far(q, a));
    a.target = comer || null;
    a.route = comer || far(a, a.post) > 1 ? ground.findRoute(a, comer || a.post) || [] : [];
    return true;
  }

  /** Point an army with a mission where it is going this turn. False if it has none. */
  function directMission(a) {
    const m = missionOf(a);
    if (!m) return holdBase(a);
    let goal = m.goal || m.stages?.[0];
    a.target = null;
    if (m.kind === 'hunt') {
      const [prey] = game.armies.filter((o) => o.power === rome).sort((p, q) => far(p, a) - far(q, a)).filter((o) => ground.findRoute(a, o));
      a.target = goal = prey || null;
    }
    a.route = (goal && ground.findRoute(a, goal)) || [];
    return true;
  }

  // --- The Etruscans on the road to Rome ------------------------------------------------

  function buyOff(c) {
    const m = armyOn('advance');
    pay(RULES.ransom);
    disband(m.army);
    remember(c, 'Paid the Etruscans ' + RULES.ransom + ' Wealth to go home.');
    return log('The Etruscans take ' + RULES.ransom + ' Wealth, and go home.', 'good');
  }

  /** Costs an action, as any envoy does. */
  function parley(c) {
    const m = armyOn('advance');
    m.parley = game.turn;
    c.orders.push({ kind: 'done', cost: 0, done: true, what: 'Sent an envoy to the Etruscans' });
    const roll = d(RULES.parley.dice);
    const agreed = roll >= RULES.parley.on;
    remember(c, 'Sent an envoy to the Etruscans, who ' + (agreed ? 'went home.' : 'would not listen.'));
    if (agreed) disband(m.army);
    return log('The envoy needs a ' + RULES.parley.on + ' or more, and rolls ' + roll + '. The Etruscans ' + (agreed ? 'agree to go home.' : 'will not listen, and march on.'), agreed ? 'good' : 'bad');
  }

  const short = (n) => (treasury() < n ? 'The treasury has only ' + treasury() + ' Wealth.' : null);
  const idle = (c) => (freeSlots(c) > 0 ? null : c.name + ' has no action left this turn.');

  // --- The events -----------------------------------------------------------------------

  const CHECKS = {
    always: () => true,
    senones_exist: () => Boolean(mainHost(tribeNamed('senones'))),
    samnites_exist: () => exists('samnites'),
    etruscans_exist_and_hostile: () => exists('etrusci') && (isFighting('samnites') || isHostileTo('etrusci')),
    umbrians_exist: () => exists('umbri'),
    samnite_war_active: () => isFighting('samnites'),
    south_held: () => ['Daunia', 'Campania'].some((name) => provinceNamed(name).power === rome),
    picentes_exist: () => exists('picentes'),
    boii_exist: () => Boolean(mainHost(tribeNamed('boii'))),
    gauls_hostile: () => ['senones', 'boii'].some((id) => exists(id) && isHostileTo(id)),
    tarentines_exist: () => exists('tarentini'),
    epirotes_called: () => exists('epirotae') && isHostileTo('tarentini'),
    epirote_war_active: () => isFighting('epirotae')
  };

  /*
   * `begin` does what happens at once and returns lines about it. `choices` are for a Consul:
   * `problem` says why he cannot, or is null, and `act` does it and returns a line. `advise`
   * is which one a Consul of the computer's takes.
   */
  const EVENTS = {
    lex_ogulnia: { begin: () => introduceLaw(billNamed('lex_ogulnia'), rome) },
    venusia: { begin: () => introduceLaw(billNamed('venusia'), rome) },
    tresviri: { begin: () => introduceLaw(billNamed('tresviri'), rome) },
    lex_hortensia: { begin: () => introduceLaw(billNamed('lex_hortensia'), rome) },
    lex_aquilia: { begin: () => introduceLaw(billNamed('lex_aquilia'), rome) },

    senones_raid: { begin: () => [sendRaid(tribeNamed('senones'))] },
    boii_raid: { begin: () => [sendRaid(tribeNamed('boii'), true)] },

    samnite_war: {
      begin() {
        const tribe = tribeNamed('samnites');
        startWar(tribe);
        if (!mainHost(tribe)) raiseHost(tribe, RULES.newHost);
        return [log('War with the Samnites! It can only end in ' + tribe.seat[0] + '.', 'bad')];
      }
    },

    etruscan_coalition: {
      begin() {
        const tribe = tribeNamed('etrusci');
        worsenTo(tribe, AGGRESSIVE);
        const stages = [cityNamed('Caere'), cityNamed('Roma')].map(standingRoomNear);
        raiseForce({
          id: 'etrusci-raid', tribe, name: 'Etruscan Raiders', number: 'E', legions: RULES.raiders, at: cityNamed(tribe.seat[0]), mission: { kind: 'advance', stages }
        });
        return [log(RULES.raiders + ' Etruscan legions gather at ' + tribe.seat[0] + '. They will reach Latium next turn, and Rome the turn after.', 'bad')];
      },
      choices: [
        { id: 'fight', label: 'Leave it to the legions', act: (c) => {
          remember(c, 'Left the Etruscan raiders to the legions.');
          return 'The legions are to stop them.' + (isPlayers() ? ' You can still pay them, or send an envoy, from the Diplomacy page.' : '');
        } },
        { id: 'pay', label: 'Pay them ' + RULES.ransom + ' Wealth', problem: () => short(RULES.ransom), act: buyOff },
        { id: 'parley', label: 'Send an envoy (1 action)', note: 'They go home on a ' + RULES.parley.on + ' or more on 1D' + RULES.parley.dice + '.', problem: idle, act: parley }
      ],
      advise: () => (legionsIn(provinceNamed('Latium')) >= RULES.raiders ? 'fight' : treasury() >= RULES.ransom + 10 ? 'pay' : 'parley')
    },

    prodigies: {
      begin() {
        lift(-RULES.omen.morale);
        return ['Morale falls by ' + RULES.omen.morale + '.'];
      },
      choices: [
        { id: 'pay', label: 'Pay for the rites: ' + RULES.omen.wealth + ' Wealth', problem: () => short(RULES.omen.wealth), act(c) {
          pay(RULES.omen.wealth);
          return expiate(c);
        } },
        { id: 'act', label: 'Lead the rites (1 action)', problem: idle, act(c) {
          c.orders.push({ kind: 'done', cost: 0, done: true, what: 'Led the rites of expiation' });
          return expiate(c);
        } },
        { id: 'ignore', label: 'Ignore it', act(c) {
          game.annals.omen = true;
          remember(c, 'Ignored the prodigies at the Tiber.');
          return 'The omen goes unanswered. The next Roman attack has ' + -RULES.omen.strength + ' less Strength.';
        } }
      ],
      advise: () => (treasury() >= RULES.omen.wealth + 10 ? 'pay' : 'act')
    },

    sentinum: {
      begin() {
        const allies = ['samnites', 'etrusci', 'umbri', 'senones'].filter(exists).map(tribeNamed);
        worsenTo(tribeNamed('samnites'), AGGRESSIVE);
        return [gather({
          id: 'coalition', name: 'sentinum', title: 'Coalition Army', leader: tribeNamed('samnites'), allies, at: project(12.86, 43.41), place: 'Sentinum'
        })];
      }
    },

    umbrian_truce: {
      begin: () => [],
      choices: [
        { id: 'pay', label: 'Pay for the truce: ' + RULES.truce + ' Wealth', problem: () => (isToTheEnd(tribeNamed('umbri'), rome) ? 'You are at War with them, and no truce can end it.' : short(RULES.truce)), act(c) {
          const tribe = tribeNamed('umbri');
          const was = levelOf(tribe, rome);
          pay(RULES.truce);
          if (was < NEUTRAL) setLevel(tribe, rome, NEUTRAL);
          relation(tribe, rome).bribe = { until: game.turn + RULES.year, falls: was < NEUTRAL };
          remember(c, 'Paid the Umbrians ' + RULES.truce + ' Wealth for a truce.');
          return log('The Umbrians take ' + RULES.truce + ' Wealth, and keep the peace until ' + dateOf(game.turn + RULES.year) + '.', 'good');
        } },
        { id: 'refuse', label: 'Refuse', act(c) {
          const tribe = tribeNamed('umbri');
          remember(c, 'Refused to pay the Umbrians for a truce.');
          const lines = shift(tribe, rome, levelOf(tribe, rome) - 1);
          const helped = legionsIn(provinceNamed('Marsica')) ? RULES.skirmish.army : 0;
          const roll = d(RULES.skirmish.dice) + helped;
          const held = roll >= RULES.skirmish.on;
          if (!held) stir(['Marsica'], 1);
          return log(['Relations with the Umbrians fall to ' + DIPLOMACY.LEVELS[levelOf(tribe, rome)].name + '. In Marsica there is a skirmish: a ' + RULES.skirmish.on +
            ' or more is needed, and it is ' + roll + (helped ? ', with 1 for the army there' : '') + '. ' + (held ? 'They are driven off.' : 'They burn what they can, and Unrest there rises by 1.'), ...lines].join(' '), held ? 'plain' : 'bad');
        } }
      ],
      advise: () => (treasury() >= RULES.truce + 10 && levelOf(tribeNamed('umbri'), rome) < NEUTRAL ? 'pay' : 'refuse')
    },

    aquilonia: {
      begin() {
        game.annals.edge = game.turn + RULES.year;
        stir(['Campania', 'Daunia'], -1);
        return ['Until ' + dateOf(game.annals.edge) + ', Rome’s armies have ' + RULES.breakthrough + ' more Strength against the Samnites.', ...endWar()];
      }
    },

    plague: {
      begin() {
        const { morale, unrest, grain, farms } = RULES.plague;
        lift(-morale);
        stir(['Latium'], unrest);
        game.annals.plague = game.turn + RULES.year;
        const losses = provincesOf(rome).map((v) => {
          const lost = Math.min(v.store, Math.max(0, d(grain) - (farmsOf(v).some((f) => !f.stripped) ? d(farms) : 0)));
          v.store -= lost;
          return lost && v.name + ' ' + lost;
        }).filter(Boolean);
        return ['Morale falls by ' + morale + ', and Unrest in Latium rises by ' + unrest + '.', 'Grain lost: ' + (losses.join(', ') || 'none') + '.'];
      }
    },

    sabine_push: {
      begin() {
        game.annals.push = { tribe: 'picentes', until: game.turn + RULES.year };
        return ['The Senate looks for an army in Asculum by ' + dateOf(game.turn + RULES.year) + '.', ...endPush()];
      }
    },

    dark_skies: {
      begin: () => [],
      choices: [
        { id: 'pay', label: 'Pay for sacrifices: ' + RULES.dark.wealth + ' Wealth', problem: () => short(RULES.dark.wealth), act(c) {
          pay(RULES.dark.wealth);
          remember(c, 'Held public sacrifices when the skies went dark.');
          return 'The sacrifices are made, and the sky clears. The fields are sown.';
        } },
        { id: 'ignore', label: 'Ignore it', act(c) {
          game.annals.dark = true;
          lift(-RULES.dark.morale);
          remember(c, 'Ignored the dark skies over Marsica.');
          return 'Little is sown in Marsica and Latium. Morale falls by ' + RULES.dark.morale + '.';
        } }
      ],
      advise: () => (treasury() >= RULES.dark.wealth + 10 ? 'pay' : 'ignore')
    },

    arretium: {
      begin() {
        const { legions, morale } = RULES.ambush;
        const joined = ['senones', ...(exists('boii') && isHostileTo('boii') ? ['boii'] : [])].filter((id) => !game.conquered[id]).map(tribeNamed);
        for (const t of joined) worsenTo(t, WAR);
        lift(-morale);
        const [column] = game.armies.filter((a) => a.power === rome && a.legions > legions).sort((a, b) => a.y - b.y); // north is up
        if (column) {
          column.legions -= legions;
          column.men = Math.max(CAMPAIGN.menPerLegion, column.men - legions * CAMPAIGN.menPerLegion);
        }
        return [
          (column ? 'The ' + column.name + ' loses ' + legions + (legions === 1 ? ' legion' : ' legions') + ', and Morale' : 'Morale') + ' falls by ' + morale + '.',
          ...(joined.length ? [log('You are at war with the ' + joined.map((t) => t.name).join(' and the ') + '.', 'bad')] : [])
        ];
      }
    },

    vadimo: {
      begin() {
        const gauls = ['senones', 'boii'].filter((id) => exists(id) && isHostileTo(id));
        return [gather({
          id: 'vadimo', name: 'vadimo', title: 'Host of Lake Vadimo', leader: tribeNamed(gauls[0]),
          allies: [...gauls, ...['etrusci'].filter(exists)].map(tribeNamed), at: project(12.3, 42.49), place: 'Lake Vadimo'
        })];
      }
    },

    tarentine_incident: {
      begin() {
        const tribe = tribeNamed('tarentini');
        worsenTo(tribe, Math.max(AGGRESSIVE, levelOf(tribe, rome) - RULES.incident.levels));
        return [log('Relations with the Tarentines are now ' + DIPLOMACY.LEVELS[levelOf(tribe, rome)].name + '.', 'bad')];
      },
      choices: [
        { id: 'demand', label: 'Demand satisfaction', note: 'War next season, unless they are bribed.', act(c) {
          game.annals.ultimatum = { tribe: 'tarentini', turn: game.turn + 1 };
          remember(c, 'Demanded satisfaction from the Tarentines.');
          return 'The Tarentines jeer at the envoys. They will be at War with Rome in ' + dateOf(game.turn + 1) + ', unless they are bribed first.';
        } },
        { id: 'stand', label: 'Stand down', note: '−' + RULES.incident.morale + ' Morale, and the Traditionalists lose a seat.', act(c) {
          lift(-RULES.incident.morale);
          moveSeat(rome, 'trad', 'patricians');
          remember(c, 'Let the Tarentines sink Roman ships unpunished.');
          return 'Rome swallows the insult. Morale falls by ' + RULES.incident.morale + ', and 1 seat goes from the Traditionalists to the Patricians.';
        } }
      ],
      advise: () => 'demand'
    },

    epirote_war: {
      begin() {
        const tribe = tribeNamed('epirotae');
        const allies = tribeNamed('tarentini');
        const { base, legions, waits } = RULES.wars.epirotae;
        if (!mainHost(tribe)) raiseHost(tribe, legions);
        const host = mainHost(tribe);
        startWar(tribe, { home: { x: host.post.x, y: host.post.y }, waits: game.turn + waits });
        worsenTo(allies, WAR);
        host.men += Math.max(0, legions - host.legions) * CAMPAIGN.menPerLegion;
        host.legions = Math.max(legions, host.legions);
        land(host, cityNamed(base));
        return [log('The Epirots land at ' + base + ' with ' + host.legions + ' legions, under ' + (characterWith(host)?.name || 'no leader') + '. You are at War with them, and with the Tarentines.', 'bad')];
      }
    },

    heraclea: {
      begin() {
        const { cards, others } = RULES.elephants;
        game.annals.shock = game.turn;
        for (const c of game.armies.filter((a) => a.power.id === 'epirotae').map(characterWith).filter(Boolean)) {
          c.cards = BATTLE.newCards(others);
          c.cards.hand = [...c.cards.hand, ...cards].sort((a, b) => a - b);
        }
        return ['The elephants are brought up. Whoever fights the Epirots will face them.'];
      }
    }
  };

  /** Put an army ashore somewhere, with everyone in it. It belongs there until told otherwise. */
  function land(army, at) {
    const spot = standingRoomNear(at);
    Object.assign(army, { ...spot, post: spot, route: [], stops: [], target: null, trail: null, resume: null });
    for (const c of game.characters) if (c.army === army) Object.assign(c, spot);
  }

  function expiate(c) {
    lift(RULES.omen.morale + RULES.omen.gain);
    remember(c, 'Held rites of expiation for the prodigies at the Tiber.');
    return 'The rites are held, and the gods are content. Morale rises by ' + (RULES.omen.morale + RULES.omen.gain) + '.';
  }

  /** Let this turn's event happen, if there is one. Returns news. */
  function openYear() {
    if (!rome) return [];
    const news = [];
    for (const e of events.filter((o) => turnOf(o.trigger, CAMPAIGN.year) === game.turn && !game.annals.done.includes(o.id))) {
      game.annals.done.push(e.id);
      if (!CHECKS[e.check]()) continue;
      const { begin, choices, advise } = EVENTS[e.id];
      const lines = begin();
      const [consul] = rulersOf(rome);
      const choosing = Boolean(choices) && isPlayers() && rulersOf(rome).some(isOwn);
      if (choices && !choosing && consul) {
        const wanted = choices.find((o) => o.id === advise());
        const chosen = wanted.problem?.(consul) ? choices.find((o) => !o.problem?.(consul)) : wanted;
        lines.push('Consul ' + consul.name + ' decides: ' + chosen.label + '.', chosen.act(consul));
      }
      if (isPlayers()) game.annals.showing.push({ id: e.id, lines, choosing });
      news.push(...(isPlayers() ? [e.title + '. ' + lines.join(' ')] : ['News from Rome: ' + e.title + '.']));
    }
    return news;
  }

  // --- The player's answers ------------------------------------------------------------

  const nextEvent = () => game.annals.showing[0] || null;
  const decider = () => rulersOf(rome).find(isOwn) || null;

  /** What the player's Consul can do about the event showing: [{ id, label, note, problem }]. */
  const choicesFor = ({ id }) => EVENTS[id].choices.map((o) => ({ id: o.id, label: o.label, note: o.note, problem: o.problem?.(decider()) || null }));

  /** Decide, or with no choice waiting, put the event away. */
  function answerEvent(item, id) {
    const rest = game.annals.showing.filter((o) => o !== item);
    if (!item.choosing) {
      game.annals.showing = rest;
      changed();
      return;
    }
    const choice = EVENTS[item.id].choices.find((o) => o.id === id);
    if (!choice || choice.problem?.(decider())) return;
    const line = choice.act(decider());
    game.annals.showing = [{ ...item, choosing: false, lines: [line] }, ...rest];
    changed({ notice: [line] });
  }

  /** What is going on now, for the Diplomacy page: [{ title, text, actions: [{ label, problem, act }] }]. */
  function conflicts() {
    if (!isPlayers()) return [];
    const list = [];
    const { wars, push, ultimatum, secession } = game.annals;
    for (const war of wars) {
      const tribe = tribeNamed(war.tribe);
      const { title, base } = RULES.wars[war.tribe];
      list.push({
        title, kind: 'Adversary', actions: [],
        text: 'Since ' + dateOf(war.since) + '. ' + (base ? 'To end it, destroy the army of the ' + tribe.name + ', or march an army to ' + base + ' and leave none of theirs around it.' +
          (war.waits > game.turn ? ' They hold ' + base + ' until ' + dateOf(war.waits) + ', and then march on you.' : '')
          : 'To end it, march an army to ' + tribe.seat[0] + ', and leave no Samnite army in ' + tribe.region[0] + '. ' +
          (mainHost(tribe) ? 'Their host is in the field.' : 'Their host is destroyed, but more may be raised.')) + ' No envoy can end this war: win it, or ' + rome.short + ' falls.'
      });
    }
    if (ultimatum) {
      list.push({
        title: 'Tarentine Ultimatum', kind: 'Conflict', actions: [],
        text: 'The Tarentines go to War with you in ' + dateOf(ultimatum.turn) + ', unless you bribe them first, or an envoy takes them a gift.'
      });
    }
    if (push) {
      list.push({
        title: 'Picentes & Sabine Push', kind: 'Conflict', actions: [],
        text: 'Until ' + dateOf(push.until) + ', +' + RULES.push.strength + ' Strength when you attack in or beside Picenum. Attacking the Picentes undeclared costs no Morale. Stand an army in Asculum with no Picentes army in Picenum to win ' +
          RULES.push.morale + ' Morale and 1D6 Wealth.'
      });
    }
    if (secession) {
      list.push({ title: 'Secession to the Janiculum', kind: 'At home', actions: [], text: 'The people have left the city until Lex Hortensia passes. The Senate votes on it again each Spring.' });
    }
    for (const raid of armiesOn('raid')) {
      list.push({
        title: game.armies.find((a) => a.id === raid.army).power.name + ' Raid', kind: 'Conflict', actions: [], text: 'On their way to ' + raid.city + ', in ' + raid.province + '.'
      });
    }
    const advance = armyOn('advance');
    if (advance) {
      const c = decider();
      const denied = c ? null : 'Only a Consul can do this.';
      const act = (what) => () => { changed({ notice: [what(c)] }); };
      list.push({
        title: 'Etruscan Raiders', kind: 'Conflict', text: advance.stages.length > 1 ? 'They reach Latium next turn, and Rome the turn after.' : 'They reach Rome next turn.',
        actions: [
          { label: 'Pay ' + RULES.ransom + ' Wealth', problem: denied || short(RULES.ransom), act: act(buyOff) },
          { label: 'Send an envoy', problem: denied || idle(c) || (advance.parley === game.turn ? 'One has gone to them already this turn.' : null), act: act(parley) }
        ]
      });
    }
    for (const hunt of armiesOn('hunt')) {
      list.push({
        title: hunt.name === 'vadimo' ? 'Host of Lake Vadimo' : 'Sentinum Coalition', kind: 'Conflict', actions: [],
        text: game.armies.find((a) => a.id === hunt.army).legions + ' legions are marching on your nearest army. They go home in ' + dateOf(hunt.until) + '.'
      });
    }
    return list;
  }

  // --- As turns end -----------------------------------------------------------------------

  /** Peace, wherever what a war needs has been done. Returns news. */
  function endWar() {
    const news = [];
    for (const war of game.annals.wars.slice()) {
      const tribe = tribeNamed(war.tribe);
      const { title, spoils, base, hosts } = RULES.wars[war.tribe];
      const capital = cityNamed(base || tribe.seat[0]);
      const sides = [tribe, ...(hosts ? [tribeNamed(hosts)] : [])];
      const host = mainHost(tribe);
      const holder = game.armies.find((a) => a.power === rome && atCapital(a, { capital }));
      const held = holder && !game.armies.some((a) => sides.includes(a.power) && sides.includes(provinceAt(a)?.power) && (!base || provinceAt(a).power !== tribe));
      const beaten = Boolean(base) && !host;
      if (!held && !beaten) continue;
      game.annals.wars = game.annals.wars.filter((w) => w !== war);
      if (base && host) land(host, war.home); // it sails home
      const lost = held ? tribeNamed(hosts || war.tribe) : null; // whose city it is
      if (lost) conquer(lost, rome, holder);
      for (const t of sides) if (levelOf(t, rome) < NEUTRAL) setLevel(t, rome, NEUTRAL); // the rest concede
      const won = dice(spoils);
      pay(-won);
      news.push(log((held ? 'The ' + holder.name + ' holds ' + capital.name + '. The ' + lost.name + ' are conquered.' : 'The army of the ' + tribe.name + ' is destroyed.') +
        ' The ' + title + ' is over, and ' + won + ' Wealth comes to the treasury.', 'good'));
    }
    return heard(news);
  }

  /** Tribute, once a Roman army stands in the city of those Rome is pressing. Returns news. */
  function endPush() {
    const { push } = game.annals;
    if (!push) return [];
    const tribe = tribeNamed(push.tribe);
    const capital = cityNamed(tribe.seat[0]);
    const holder = game.armies.find((a) => a.power === rome && atCapital(a, { capital }));
    if (!holder || game.armies.some((a) => a.power === tribe && provinceAt(a)?.power === tribe)) return [];
    game.annals.push = null;
    const won = dice(RULES.push.wealth);
    pay(-won);
    lift(RULES.push.morale);
    remember(characterWith(holder), 'Took ' + capital.name + ', and made the ' + tribe.name + ' pay tribute.');
    return heard([log('The ' + holder.name + ' holds ' + capital.name + '. The ' + tribe.name + ' pay ' + won + ' Wealth in tribute, and Morale rises by ' + RULES.push.morale + '.', 'good')]);
  }

  /** Each turn of some wars the enemy may raise more men. Returns news. */
  function levyForWar() {
    const war = game.annals.wars.find((w) => RULES.wars[w.tribe].levies);
    if (!war || war.since === game.turn || d(RULES.levy.dice) < RULES.levy.on) return [];
    const tribe = tribeNamed(war.tribe);
    const more = d(RULES.levy.legions);
    const host = mainHost(tribe);
    if (host) {
      const joined = Math.min(more, tribe.army[2] - host.legions); // never more than they began with
      if (joined <= 0) return [];
      host.legions += joined;
      host.men += joined * CAMPAIGN.menPerLegion;
      return [log('The Samnites reinforce their host with ' + joined + (joined === 1 ? ' legion.' : ' legions.'), 'bad')];
    }
    const seat = cityNamed(tribe.seat[0]);
    if (game.armies.some((a) => a.power === rome && far(a, seat) < UNREST.RULES.guard)) return []; // nowhere to gather
    raiseHost(tribe, more);
    return [log('The Samnites raise a new host at ' + seat.name + ': ' + more + (more === 1 ? ' legion.' : ' legions.'), 'bad')];
  }

  /** Those with orders of their own have moved. Returns { news, raids }, `raids` being where they plunder. */
  function tendMissions() {
    const news = [];
    const raids = [];
    for (const m of game.annals.missions.slice()) {
      const a = game.armies.find((o) => o.id === m.army);
      const drop = () => { game.annals.missions = game.annals.missions.filter((o) => o !== m); };
      if (!a) {
        drop();
        continue;
      }
      const goal = m.goal || m.stages?.[0];
      const arrived = goal && far(a, goal) < 1;
      if (m.kind === 'home' && arrived) drop();
      else if (m.kind === 'raid' && arrived) {
        const v = provinceNamed(m.province);
        Object.assign(m, { kind: 'home', goal: a.post });
        if (v.power === rome) raids.push({ tribe: a.power, province: v, sack: m.light ? 'light' : 'full' });
        const lines = shift(a.power, rome, levelOf(a.power, rome) - 1);
        news.push(log('Relations with the ' + a.power.name + ' fall to ' + DIPLOMACY.LEVELS[levelOf(a.power, rome)].name + '.', 'bad'), ...lines);
      } else if (m.kind === 'advance' && arrived) {
        m.stages.shift();
        if (m.stages.length) {
          news.push(log('The Etruscan raiders are in Latium. They reach Rome next turn.', 'bad'));
          continue;
        }
        lift(-RULES.sack.morale);
        stir(['Latium'], RULES.sack.unrest);
        disband(m.army);
        news.push(log('The Etruscan raiders reach Rome, and plunder up to its walls. Morale falls by ' + RULES.sack.morale + ', and Unrest in Latium rises by ' + RULES.sack.unrest + '.', 'bad'));
      } else if (m.kind === 'hunt' && m.until <= game.turn + 1) {
        disband(m.army);
        news.push(log(m.name === 'vadimo' ? 'The host of Lake Vadimo breaks up, and its men go home.' : 'The coalition of Sentinum breaks up, and its men go home.', 'good'));
      }
    }
    return { news: heard(news), raids };
  }

  /** What a raid leaves behind, once its Unrest is counted and nothing stopped it. */
  function sack({ province: v, sack: how }) {
    game.annals.untaxed[v.name] = game.turn + RULES.year;
    if (how === 'light') return v.name + ' is plundered. It cannot be taxed until ' + dateOf(game.turn + RULES.year) + '.';
    for (const f of farmsOf(v)) f.stripped = true;
    return v.name + ' is laid waste. It cannot be taxed until ' + dateOf(game.turn + RULES.year) + ', and its next harvest is lost.';
  }

  /** A colony stops one raid a year near it. Returns { stopped, raids }, those that go on. */
  function guardByColony(raids) {
    const { colony } = game.annals;
    if (!colony || colony.guards > game.turn) return { news: [], raids };
    const stopped = raids.find((r) => r.province.power === rome && RULES.colony.near.includes(r.province.name));
    if (!stopped) return { news: [], raids };
    colony.guards = game.turn + RULES.year;
    return { news: heard([log('The colonists of ' + colony.city + ' turn back a raid by the ' + stopped.tribe.name + ' on ' + stopped.province.name + '.', 'good')]), raids: raids.filter((r) => r !== stopped) };
  }

  /** The year goes on: call once the turn has been counted, and before the next event. Returns news. */
  function tendAnnals() {
    const { colony, untaxed } = game.annals;
    for (const name of Object.keys(untaxed)) if (untaxed[name] <= game.turn) delete untaxed[name];
    if (colony && game.turn > colony.since && (game.turn - colony.since) % RULES.year === 0) stir(RULES.colony.near, -RULES.colony.unrest);
    if (game.turn % RULES.year === 2) game.annals.dark = false; // the harvest is in
    return heard([...levyForWar(), ...patrol(), ...countDebts(), ...endUltimatum(), ...missTribute(), ...voteAgain()]);
  }

  /** Night patrols prevent some of the first rise of Unrest in a year. */
  function patrol() {
    const { watch } = game.annals;
    if (!watch) return [];
    const v = provinceNamed(watch.province);
    const worse = v.power === rome && v.unrest > watch.was && watch.next <= game.turn;
    if (worse) {
      stir([v.name], -RULES.watch);
      watch.next = game.turn + RULES.year;
    }
    watch.was = v.unrest;
    return worse ? ['The night patrols keep order in ' + v.name + '. Unrest there is ' + v.unrest + ', 1 less than it would be.'] : [];
  }

  function countDebts() {
    const { debt } = game.annals;
    if (!debt || debt.turn > game.turn) return [];
    game.annals.debt = null;
    if (treasury() > 0) return [];
    stir([debt.province], 1);
    return ['The year ends with an empty treasury, and nobody to keep order. Unrest in ' + debt.province + ' rises by 1.'];
  }

  function endUltimatum() {
    const { ultimatum } = game.annals;
    if (!ultimatum || ultimatum.turn > game.turn) return [];
    game.annals.ultimatum = null;
    const tribe = tribeNamed(ultimatum.tribe);
    if (!exists(tribe.id)) return [];
    if (relation(tribe, rome).bribe || levelOf(tribe, rome) > AGGRESSIVE) return [log('The ' + tribe.name + ' have been bought off, and will not go to war.', 'good')];
    return [log('The ' + tribe.name + ' go to War with you.', 'bad'), ...shift(tribe, rome, WAR)];
  }

  function missTribute() {
    const { push } = game.annals;
    if (!push || push.until > game.turn) return [];
    game.annals.push = null;
    const tribe = tribeNamed(push.tribe);
    const lines = shift(tribe, rome, levelOf(tribe, rome) - 1);
    return [log('The year is over, and the ' + tribe.name + ' have paid no tribute. Relations with them fall to ' + DIPLOMACY.LEVELS[levelOf(tribe, rome)].name + '.', 'bad'), ...lines];
  }

  /** While the people are out of the city, their law comes back each Spring. */
  function voteAgain() {
    if (!game.annals.secession || game.turn % RULES.year) return [];
    const lines = introduceLaw(billNamed('lex_hortensia'), rome, RULES.secession * game.annals.secession);
    game.annals.secession += 1;
    if (isPlayers()) game.annals.showing.push({ id: 'lex_hortensia', lines, choosing: false });
    return ['Lex Hortensia is before the Senate again. ' + lines.join(' ')];
  }

  /** A battle is over: what it means for the events. Returns news. */
  function markBattle(victor, beaten, attacker) {
    const { annals } = game;
    if (hasAnnals(attacker.power)) annals.omen = false; // spent
    const m = annals.missions.find((o) => o.army === beaten.id);
    if (m) annals.missions = annals.missions.filter((o) => o !== m);
    const hunter = missionOf(victor);
    if (hunter?.kind === 'hunt') hunter.until = game.turn; // it has done what it came for
    const news = [];
    if (beaten.power === rome && annals.shock === game.turn) {
      annals.shock = null;
      const tribe = tribeNamed('bruttii');
      lift(-RULES.shock.morale);
      if (exists('bruttii')) shift(tribe, rome, levelOf(tribe, rome) - 1);
      news.push(log('The defeat shakes the south. Morale falls by ' + RULES.shock.morale + ', and relations with the Bruttians are now ' + DIPLOMACY.LEVELS[levelOf(tribe, rome)].name + '.', 'bad'));
    }
    if (hunter?.name === 'vadimo' && beaten.power === rome) {
      stir(['Latium'], RULES.vadimo.unrest);
      news.push(log('Rome is beaten by the host of Lake Vadimo. Unrest in Latium rises by ' + RULES.vadimo.unrest + '.', 'bad'));
    }
    if (m?.kind === 'hunt' && victor.power === rome) news.push(m.name === 'vadimo' ? avenge() : breakCoalition());
    return heard(news);
  }

  function breakCoalition() {
    lift(RULES.coalition.morale);
    const near = new Set(['samnites', 'etrusci', 'umbri', 'senones'].flatMap((id) => tribeNamed(id).relations[rome.id].near));
    for (const v of provincesOf(rome)) if (near.has(v.name)) v.unrest = Math.floor(v.unrest / 2);
    return log('The coalition of Sentinum is broken! Morale rises by ' + RULES.coalition.morale + ', and Unrest halves in ' + [...near].join(', ') + '.', 'good');
  }

  function avenge() {
    const { morale, wealth } = RULES.vadimo;
    const won = dice(wealth);
    pay(-won);
    lift(morale);
    const tribe = tribeNamed('etrusci');
    const calmed = exists('etrusci') && levelOf(tribe, rome) < NEUTRAL && !isToTheEnd(tribe, rome);
    if (calmed) setLevel(tribe, rome, levelOf(tribe, rome) + 1);
    return log('Arretium is avenged at Lake Vadimo! ' + won + ' Wealth comes to the treasury, and Morale rises by ' + morale + '.' +
      (calmed ? ' Relations with the Etruscans rise to ' + DIPLOMACY.LEVELS[levelOf(tribe, rome)].name + '.' : ''), 'good');
  }

  Object.assign(window.PHALANX, {
    directMission, openYear, nextEvent, decider, eventNamed, describe, choicesFor, answerEvent, conflicts, endWar, endPush, tendMissions, sack, guardByColony, tendAnnals, markBattle
  });
})();

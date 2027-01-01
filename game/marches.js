/*
 * What politicians do with a faction: found one, join one, take it over, rally people to it,
 * win over the soldiers in the capital, and march on the government. The computer's leaders
 * march as well. Numbers are in data/factions.js.
 */
(() => {
  const {
    game, nations, nationNamed, provincesOf, personByKey, keyOf, careerOf, statsOf, here, note, tell, pay, onSeason, addCareer, lucky, oddsOf, gainLegacy, standing, groundOf, leaderOf, yourArmy,
    FACTIONS: RULES, factionsOf, factionNamed, yourFaction, withThe, leaderOfFaction, supportOf, addSupport, causeOf, standingOf, headOf,
    POLITICS, contest, passLaw, whyNoLaw, takeOffice, dismissMinister, die, settled, inWords, sway, jail, crisis, ministers, isYours, seatOf, enemiesOf, canTreat, advised, nameOf, influenceOf, raiseUnrest, revoltIn, unrestIn, dateOf
  } = window.GAME;
  const once = (what) => game.life.ran.includes(what);
  const mark = (what) => game.life.ran.push(what);
  const SPENT = 'Once a season is enough.';
  const leads = () => Boolean(game.life.faction?.leads);

  // --- Founding, joining, leading, leaving -----------------------------------

  function whyNoFounding() {
    const { influence, wealth } = RULES.found;
    if (yourFaction()) return 'Leave ' + withThe(yourFaction()) + ' first.';
    if (game.life.influence < influence) return 'It takes Influence ' + influence + ' to be followed. You have ' + game.life.influence + '.';
    return game.life.wealth < wealth ? 'It takes ' + wealth + ' Wealth.' : '';
  }
  function foundFaction(name, cause) {
    const called = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    if (!called || !RULES.causes[cause] || whyNoFounding() || !pay(RULES.found.wealth)) return '';
    const { life } = game;
    life.ownFaction = { name: called, cause };
    life.support.own = RULES.found.support;
    life.faction = { id: 'own', leads: true, tried: null };
    return 'You found a faction in ' + here().name + ': ' + withThe(yourFaction()) + '. Its cause: ' + RULES.causes[cause].name.toLowerCase() + '. It begins with Support ' + supportOf(yourFaction()) + '.' + gainLegacy(RULES.found.legacy);
  }
  function joinFaction(id) {
    const f = factionNamed(id);
    if (yourFaction() || !f || !factionsOf(game.nation).includes(f)) return '';
    game.life.faction = { id, leads: false, tried: null };
    const leader = leaderOfFaction(f);
    return 'You join ' + withThe(f) + (leader ? ', led by ' + leader.name : '') + '.';
  }
  function leaveFaction() {
    const f = yourFaction();
    if (!f) return '';
    game.life.faction = null;
    if (f.id !== 'own') return 'You leave ' + withThe(f) + '.';
    game.life.ownFaction = null;
    return 'You leave ' + withThe(f) + ', and without you it falls apart.';
  }

  const toBeat = () => {
    const leader = leaderOfFaction(yourFaction());
    return leader ? statsOf(leader).influence : RULES.lead.nobody;
  };
  function whyNoTakeover() {
    if (!yourFaction() || leads()) return 'You lead it already.';
    const { tried } = game.life.faction;
    return tried !== null && game.turn - tried < RULES.lead.every ? 'They have heard you. Ask again in ' + dateOf(tried + RULES.lead.every).replace(',', '') + '.' : '';
  }
  const takeoverChance = () => oddsOf(game.life.influence - toBeat());
  function takeOver() {
    if (whyNoTakeover()) return '';
    const f = yourFaction();
    const leader = leaderOfFaction(f);
    game.life.faction.tried = game.turn;
    const { won, words } = contest(game.you, leader ? leader.name : 'the others', toBeat());
    if (won) game.life.faction.leads = true;
    return 'You stand for leader of ' + withThe(f) + ' ' + words + '. ' + (won ? 'They choose you!' + gainLegacy(RULES.found.legacy) : 'They want ' + (leader ? leader.name : 'somebody else') + '.' + inWords(sway(game.you, -1)));
  }

  // --- Support ---------------------------------------------------------------

  const needed = () => RULES.rally + supportOf(yourFaction());
  const rallyChance = () => Math.round(Math.max(0, Math.min(6, 7 - (needed() - game.life.influence))) / 0.06);
  function whyNoRally() {
    if (supportOf(yourFaction()) >= RULES.most) return 'It has all the Support there is.';
    return once('rally') ? SPENT : here().province.nation === game.nation ? '' : 'Go to a city of your own nation.';
  }
  function rally() {
    const f = yourFaction();
    if (!f || whyNoRally()) return '';
    mark('rally');
    const [roll, need] = [die('rally'), needed()];
    const mine = roll + game.life.influence;
    return 'You rally people to ' + withThe(f) + ' in ' + here().name + ' (' + roll + ' + ' + game.life.influence + ' = ' + mine + ', against ' + need + '). ' + (mine >= need ? 'They sign up by the page.' + addSupport(f, 1) : 'They listen, and go home.');
  }

  // --- The march -------------------------------------------------------------

  const capitalOf = (nation) => seatOf(nation)?.province || null;
  /** The armies that guard a capital, your own not among them. */
  const guards = (nation) => standing().filter((a) => a.nation === nation && a !== yourArmy() && groundOf(a) === capitalOf(nation));
  const isWonOver = () => game.life.garrison !== null && game.turn - game.life.garrison <= RULES.march.stays;
  const soldiers = (nation) => guards(nation).reduce((n, a) => n + a.men, 0);
  /** What a march has to beat: { total, men }, with what the soldiers add. */
  function guardOf(nation, wonOver) {
    const { guard, per, most } = RULES.march;
    const men = wonOver ? 0 : Math.min(most, Math.floor(soldiers(nation) / per));
    return { total: guard + men, men };
  }
  const marchChance = () => oddsOf(supportOf(yourFaction()) + crisis(game.nation) - guardOf(game.nation, isWonOver()).total);

  function whyNotInCapital() {
    const seat = seatOf(game.nation);
    if (!seat) return 'There is no government left.';
    return here() === seat ? '' : 'Go to ' + seat.name + ', where the government is.';
  }
  function whyNoGarrison() {
    if (whyNotInCapital()) return whyNotInCapital();
    if (!soldiers(game.nation)) return 'There are no soldiers near ' + seatOf(game.nation).name + '.';
    if (isWonOver()) return 'They are on your side until the end of ' + dateOf(game.life.garrison + RULES.march.stays).replace(',', '') + '.';
    return once('garrison') ? SPENT : '';
  }
  const general = () => guards(game.nation).map(leaderOf).filter(Boolean).sort((a, b) => statsOf(b).command - statsOf(a).command)[0] || null;
  const garrisonChance = () => oddsOf(game.life.influence - (general() ? statsOf(general()).command : 0));
  function winGarrison() {
    if (!leads() || whyNoGarrison() || !pay(RULES.garrison)) return '';
    mark('garrison');
    const chief = general();
    const { won, words } = contest(game.you, chief ? chief.name : 'their officers', chief ? statsOf(chief).command : 0);
    if (won) game.life.garrison = game.turn;
    return 'You share wine and promises with the soldiers in ' + here().name + ' ' + words + '. ' + (won ? 'They will not fire on your people.' : 'Somebody tells their general. ' + jail(false));
  }

  /** What can be demanded of a government: [[value, name, about]]. */
  function demands() {
    const nation = game.nation;
    return [
      ...POLITICS.laws.map((l) => ['law:' + l.id, l.name, l.about]),
      ...enemiesOf(nation).filter((n) => canTreat(nation, n)).map((n) => ['peace:' + n.id, 'Peace with ' + n.short, 'Your ruler offers them peace, with each keeping what it holds. They may still say no.']),
      ...Object.entries(POLITICS.offices).map(([id, o]) => ['office:' + id, 'You as ' + o.name, 'In this office, ' + o.about + '.'])
    ];
  }
  const dismissals = () => ministers(game.nation).filter((p) => p !== game.you).map((p) => ['dismiss:' + keyOf(p), 'Dismiss ' + p.name, careerOf(p) + ', Influence ' + statsOf(p).influence + '.']);
  const parts = (demand) => [demand.slice(0, demand.indexOf(':')), demand.slice(demand.indexOf(':') + 1)];
  function whyNoDemand(demand) {
    const [kind, what] = parts(demand);
    return kind === 'law' ? whyNoLaw(game.nation, what) : '';
  }
  /** The ruler gives way. Returns what comes of it. */
  function grant(demand) {
    const [kind, what] = parts(demand);
    if (kind === 'law') return POLITICS.laws.find((l) => l.id === what).name + ' becomes law.' + passLaw(game.nation, what, game.you);
    if (kind === 'office') return takeOffice(game.you, what);
    if (kind === 'peace') return advised(game.nation, 'peace', nationNamed(what));
    const p = personByKey(what);
    dismissMinister(p);
    return p.name + ' is dismissed.';
  }

  function whyNoUprising() {
    if (!leads()) return 'Only its leader can call a faction onto the streets.';
    if (isYours(game.nation)) return 'You lead the nation already.';
    if (supportOf(yourFaction()) < RULES.march.support) return 'Nobody would come. It takes Support ' + RULES.march.support + '.';
    return whyNotInCapital() || (once('march') ? SPENT : '');
  }
  function march(demand) {
    if (!yourFaction() || whyNoUprising() || ![...demands(), ...dismissals()].some(([value]) => value === demand) || whyNoDemand(demand)) return '';
    mark('march');
    const f = yourFaction();
    const nation = game.nation;
    const [support, help, guard] = [supportOf(f), crisis(nation), guardOf(nation, isWonOver())];
    const [mine, theirs] = [die('march'), die('guard')];
    const [a, b] = [mine + support + help, theirs + guard.total];
    const start = 'You march on the government at the head of ' + withThe(f) + ' (' + mine + ' + ' + support + (help ? ' + ' + help : '') + ' = ' + a + ', the guard ' + theirs + ' + ' + guard.total + ' = ' + b + '). ';
    if (a >= b) {
      const text = start + 'The guard steps aside, and ' + nameOf(nation) + ' gives way. ' + grant(demand) + gainLegacy(RULES.march.legacy) + addSupport(f, RULES.march.won);
      tell('The March Succeeds', text, { large: true });
      return text;
    }
    const shot = guard.men > 0;
    const v = capitalOf(nation);
    const lost = addSupport(f, -Math.ceil(support / 2));
    if (shot && !revoltIn(v)) raiseUnrest(v, 'march');
    const text = start + (shot ? 'The soldiers fire into the crowd. Unrest rises in ' + v.name + '.' : 'The guard holds, and the crowd melts away.') + lost + (mine === 1 ? ' ' + jail(false) : '');
    tell('The March Fails', text, { large: true });
    return text;
  }

  function petitionPeace(id) {
    const to = nationNamed(id);
    if (once('petition') || !to || !canTreat(game.nation, to) || isYours(game.nation)) return '';
    mark('petition');
    const { won, words } = contest(game.you, nameOf(game.nation), influenceOf(game.nation), crisis(game.nation) + window.GAME.backing());
    return 'You petition for peace with ' + to.short + ' ' + words + '. ' + (won ? 'The ruler listens. ' + advised(game.nation, 'peace', to) : nameOf(game.nation) + ' will not hear of it.' + refused());
  }
  /** Being turned away brings people to your faction. */
  const refused = () => (yourFaction() ? addSupport(yourFaction(), 1) : '');

  addCareer('notables', { doing: settled({ foundFaction, joinFaction, leaveFaction, takeOver, rally, winGarrison, march, petitionPeace }) });

  // --- The computer's --------------------------------------------------------

  /** One of the computer's factions takes to the streets. */
  function rise(nation, f, leader) {
    const [mine, theirs] = [die('march' + f.id), die('guard' + f.id)];
    const [support, help, guard] = [supportOf(f), crisis(nation), guardOf(nation, false)];
    const won = mine + support + help >= theirs + guard.total;
    const law = causeOf(f).laws.find((id) => !whyNoLaw(nation, id));
    const minister = ministers(nation).find((p) => !f.leads.some(([, q]) => q === p) && !f.members.includes(p) && !(p === game.you && yourFaction()?.id === f.id));
    if (!law && !minister) return;
    let text = leader.name + ' leads ' + withThe(f) + ' through ' + seatOf(nation).name + ' (' + (mine + support + help) + ' against ' + (theirs + guard.total) + '). ';
    if (won && law) {
      passLaw(nation, law, leader);
      text += 'The government gives way: ' + POLITICS.laws.find((l) => l.id === law).name + ' becomes law.';
    } else if (won) {
      dismissMinister(minister);
      text += 'The government gives way, and ' + (minister === game.you ? 'you have' : minister.name + ' has') + ' to go.';
    } else text += 'The guard holds.';
    addSupport(f, won ? RULES.march.won : -Math.ceil(support / 2));
    note(text, nation.id);
    if (isYours(nation) || (won && !law && minister === game.you)) tell('A March on ' + seatOf(nation).name, text, { large: true });
  }

  onSeason(() => {
    const { life } = game;
    for (const nation of nations) {
      if (!provincesOf(nation).length) continue;
      const { back, chance, unrest, most } = RULES.drift;
      const angry = Math.min(most, provincesOf(nation).filter((v) => revoltIn(v) || unrestIn(v) >= unrest).length);
      for (const f of factionsOf(nation)) {
        const now = supportOf(f);
        const key = f.id + game.turn;
        if (lucky('angry' + key, angry * RULES.drift.angry)) addSupport(f, 1);
        else if (lucky('moves' + key, chance)) addSupport(f, lucky('up' + key, 50) ? 1 : -1);
        else if (now !== f.support && lucky('back' + key, back)) addSupport(f, now > f.support ? -1 : 1);
        const leader = leaderOfFaction(f);
        if (leader && leader !== game.you && standingOf(leader) !== 'ministers' && headOf(nation) !== leader && angry && seatOf(nation) && supportOf(f) >= RULES.others.support && lucky('rise' + key, RULES.others.often)) rise(nation, f, leader);
      }
    }
    if (life.garrison !== null && !isWonOver()) life.garrison = null;
  });

  Object.assign(window.GAME, {
    whyNoFounding, whyNoTakeover, takeoverChance, toBeat, whyNoRally, rallyChance, soldiers: () => soldiers(game.nation), isWonOver, guardOf: () => guardOf(game.nation, isWonOver()), marchChance, whyNoGarrison, garrisonChance, garrisonChief: general,
    demands, dismissals, whyNoDemand, whyNoUprising, leadsFaction: leads
  });
})();

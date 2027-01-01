/*
 * What rulers do about other nations: envoys, subsidies, war, peace and coalitions. And what
 * happens by itself: the computer's rulers follow history, and come to the aid of their
 * friends. Players who rule are asked first. Numbers are in data/diplomacy.js.
 *
 * Every deal is settled by a throw: a die, Influence and Goodwill against a die and Influence.
 * A tie goes to whoever asks.
 */
(() => {
  const {
    CONTENT, game, nations, nationNamed, provinces, provincesOf, lucky, note, tell, rulerOf, treasuryOf, fillTreasury, dateOf, eventsSoFar, timeline, onSeasonEnd, addCommon, raiseUnrest, hand, siegeLength,
    DEALS: RULES, headOf, influenceOf, ruledNations, isYours, seatOf, wars, sideIn, other, warBetween, scoreFor, atWar, coalitions, membersOf, coalitionOf, relationOf,
    goodwill, addGoodwill, truceOf, names, called, canJoin, join, beginWar, payForWar, endWar, leave, enter, whyNotIn, scored, isWar, upper, twoDice, oddsOf, standing, many, list, reachOf, mayTake
  } = window.GAME;
  const { fronts } = CONTENT.officers;
  const nameOf = (nation) => (headOf(nation) ? headOf(nation).name : rulerOf(nation));
  const signed = (n) => (n < 0 ? '− ' : '+ ') + Math.abs(n);
  const plain = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

  // --- The throw -------------------------------------------------------------

  /** How often, in 100, one nation gets what it asks of another. */
  const dealChance = (by, to, bonus = 0) => oddsOf(influenceOf(by) + goodwill(by, to) + bonus - influenceOf(to));
  function deal(by, to, what, bonus = 0) {
    const [mine, theirs] = twoDice(what + by.id + to.id + game.turn + '/' + game.life.left);
    const extra = goodwill(by, to) + bonus;
    const [a, b] = [mine + influenceOf(by) + extra, theirs + influenceOf(to)];
    const who = isYours(by) ? 'you' : nameOf(by);
    return { won: a >= b, words: '(' + who + ' ' + mine + ' + ' + influenceOf(by) + (extra ? ' ' + signed(extra) : '') + ' = ' + a + ', ' + nameOf(to) + ' ' + theirs + ' + ' + influenceOf(to) + ' = ' + b + ')' };
  }

  // --- Envoys and subsidies --------------------------------------------------

  let listening = null; // the nation whose ruler is following a minister's advice
  const mayAct = (by) => isYours(by) || listening === by;

  const did = (what, by, to) => what + by.id + '/' + to.id;
  function whyNoGift(what, by, to) {
    if (goodwill(by, to) >= RULES.most) return 'Goodwill is as high as it goes.';
    if (what === 'subsidy' && atWar(by, to)) return 'You are at war.';
    if (what === 'subsidy' && treasuryOf(by) < RULES.subsidy) return 'Your treasury holds only ' + treasuryOf(by) + '.';
    return game.life.ran.includes(did(what, by, to)) ? 'Once a season is enough.' : '';
  }
  const better = (by, to) => {
    addGoodwill(by, to, 1);
    return ' Goodwill with ' + to.short + ' is now ' + plain(goodwill(by, to)) + '.';
  };
  function envoy(by, to) {
    if (!mayAct(by) || whyNoGift('envoy', by, to)) return '';
    game.life.ran.push(did('envoy', by, to));
    const { won, words } = deal(by, to, 'envoy');
    return 'Your envoy to ' + to.short + ' is ' + (won ? 'well received ' : 'sent home ') + words + '.' + (won ? better(by, to) : '');
  }
  function subsidy(by, to) {
    if (!mayAct(by) || whyNoGift('subsidy', by, to)) return '';
    game.life.ran.push(did('subsidy', by, to));
    fillTreasury(by, -RULES.subsidy);
    fillTreasury(to, RULES.subsidy);
    return 'You send ' + RULES.subsidy + ' Wealth from your treasury to that of ' + to.short + '.' + better(by, to);
  }

  // --- War -------------------------------------------------------------------

  const menOf = (ids) => standing().filter((a) => ids.includes(a.nation.id)).reduce((n, a) => n + a.men, 0);
  /** A window for everybody: a war has begun, or some have come into it. */
  function proclaim(war, by, on, attacked = true) {
    const yours = sideIn(war, game.nation);
    const sides = yours === 'b' ? [war.b, war.a] : [war.a, war.b];
    tell('War is declared', (attacked ? upper(called(by)) + ' goes to war with ' : 'War breaks out between ' + called(by) + ' and ') + list(on.map(called)) + '.' + (yours ? ' Your nation is at war.' : ''), {
      large: true, rows: sides.map((ids) => [names(ids.map(nationNamed)), many(menOf(ids)) + ' men under arms'])
    });
  }

  const isDeclared = (by, on) => game.life.declared.some(([a, b]) => a === by.id && b === on.id);
  function whyNoWar(by, on) {
    if (by === on || isYours(on)) return 'You rule both.';
    if (atWar(by, on)) return 'You are at war already.';
    if (isDeclared(by, on)) return 'War begins when the season ends.';
    if (relationOf(by, on) === 'coalition') return 'You are in the same coalition.';
    if (truceOf(by, on)) return 'You have a truce until ' + dateOf(truceOf(by, on)).replace(',', '') + '.';
    return provincesOf(on).length && provincesOf(by).length ? '' : 'There is nothing left to fight for.';
  }
  /** Who would come to a nation's aid if another attacked it: its coalition, but for those who bear it a grudge. */
  function aidFor(on, by) {
    const c = coalitionOf(on);
    if (!c) return { come: [], stay: [] };
    const able = membersOf(c).filter((n) => n !== on && canJoin({ a: [by.id], b: [on.id] }, 'b', n));
    const comes = (n) => n === c.head || goodwill(n, on) >= 0;
    return { come: able.filter(comes), stay: able.filter((n) => !comes(n)) };
  }
  function declare(by, on) {
    if (!mayAct(by) || whyNoWar(by, on)) return '';
    game.life.declared.push([by.id, on.id]);
    return 'You declare war on ' + on.short + '. It begins when the season ends.';
  }
  function attack(by, on) {
    if (whyNoWarNow(by, on)) return;
    const { come, stay } = aidFor(on, by);
    payForWar(by, on);
    const war = beginWar([by], [on]);
    note(upper(by.short) + ' goes to war with ' + on.short + '.', on.id);
    const c = coalitionOf(on);
    const joining = come.filter((n) => !isYours(n));
    for (const n of joining) join(war, 'b', n);
    if (joining.length) note(names(joining) + (joining.length > 1 ? ' come' : ' comes') + ' to the aid of ' + on.short + '.', c.head.id);
    for (const n of stay.filter((o) => !isYours(o))) {
      leave(c, n, 0);
      addGoodwill(n, on, RULES.refuse);
      note(n.short + ' will not fight for ' + on.short + ', and is put out of the ' + c.name + '.', n.id);
    }
    proclaim(war, by, [on]);
    for (const n of [...come, ...stay].filter(isYours)) {
      ask(on.short + ' is attacked', by.short + ' has gone to war with ' + on.short + ', your partner in the ' + c.name + '. Will you fight beside them? If not, ' + (n === c.head ? 'they will remember it.' : 'you are put out of the coalition.'), 'Go to war', 'Refuse', { kind: 'aid', war: war.id, nation: n.id, for: on.id });
    }
  }
  const whyNoWarNow = (by, on) => atWar(by, on) || relationOf(by, on) === 'coalition' || truceOf(by, on) || !provincesOf(on).length || !provincesOf(by).length;

  // --- Peace -----------------------------------------------------------------

  /** Whether two nations can make peace: one of them, at least, has to lead its side. */
  function canTreat(by, to) {
    const war = warBetween(by, to);
    return Boolean(war) && [war.a[0], war.b[0]].some((id) => id === by.id || id === to.id);
  }
  /** Provinces that fell in a war and are held by the other side: [those a nation's side holds, those it lost]. */
  function fallen(war, nation) {
    const side = sideIn(war, nation);
    const all = Object.entries(war.taken).map(([name, id]) => ({ v: provinces.find((o) => o.name === name), from: nationNamed(id) })).filter(({ v, from }) => v.nation !== from);
    return [all.filter(({ v }) => war[side].includes(v.nation.id)), all.filter(({ from }) => war[side].includes(from.id))];
  }
  /** Land taken in a war that no border joins to whoever holds it. It cannot be kept in a peace. */
  function cutOff(war, nation) {
    const reach = new Map();
    const joined = (v) => {
      if (!reach.has(v.nation)) reach.set(v.nation, reachOf(v.nation));
      return reach.get(v.nation).has(v);
    };
    return fallen(war, nation).flat().filter(({ v }) => !joined(v));
  }
  /** Of some fallen provinces, those that a peace between two nations decides about. */
  function settledBy(war, by, to, land) {
    const both = [by.id, to.id];
    const whole = both.every((id) => id === war.a[0] || id === war.b[0]);
    return land.filter(({ v, from }) => whole || (both.includes(from.id) && both.includes(v.nation.id)));
  }
  /** Two nations stop fighting, and what cannot be kept goes back. Returns whoever fights on, and a function that tells everybody how it ended. */
  function conclude(war, by, to) {
    const whole = [by.id, to.id].every((id) => id === war.a[0] || id === war.b[0]);
    const theirs = whole ? [...war.a, ...war.b] : [by.id, to.id];
    const before = new Map(provinces.map((v) => [v, war.taken[v.name] || v.nation.id]));
    const battles = whole ? war.battles || 0 : Math.min(...theirs.map((id) => war.fought?.[id] || 0)); // those of whoever leaves it
    const lost = theirs.map((id) => [nationNamed(id).short + ' Men Lost', many(war.fallen?.[id] || 0)]);
    for (const { v, from } of settledBy(war, by, to, cutOff(war, by))) hand(v, from);
    const still = endWar(war, by, to);
    const end = (more = '') => {
      const gains = {};
      for (const [v, was] of before) {
        if (v.nation.id === was || !theirs.includes(was) || !theirs.includes(v.nation.id)) continue;
        const key = upper(called(v.nation)) + '/' + called(nationNamed(was));
        gains[key] = [...(gains[key] || []), v.name];
      }
      const words = Object.entries(gains).map(([key, land]) => key.split('/')[0] + ' gains ' + list(land) + ' from ' + key.split('/')[1] + '.');
      tell('Peace', 'The war between ' + called(by) + ' and ' + called(to) + ' has ended.' + (still ? ' It goes on without ' + called(still === by ? to : by) + '.' : ''), {
        large: true, rows: [['Total Battles', String(battles)], ...lost, ['Result of Peace', [...words, more].filter(Boolean).join(' ') || 'No land changes hands.']]
      });
    };
    return { still, end };
  }
  const yearsOf = (war) => Math.floor((game.turn - war.since) / 4);
  /** What the war, and the terms, add to a roll for peace: [[why, how much]]. */
  function peaceBonus(by, to, terms) {
    const war = warBetween(by, to);
    const { most, tired, demand } = RULES.peace;
    const back = new Set(cutOff(war, by).map(({ v }) => v));
    const [won, lost] = fallen(war, by).map((l) => l.filter(({ v }) => !back.has(v)).length);
    const parts = [['Battles and provinces', Math.max(-most, Math.min(most, scoreFor(war, by)))], ['Years of war', yearsOf(war) * tired]];
    if (terms.kind !== 'back') parts.push(['Land you keep', -won], ['Land they keep', lost]);
    if (terms.kind === 'wealth') parts.push(['The Wealth you ask', -demand]);
    if (terms.kind === 'concede') parts.push(['The province you give', siegeLength(provinces.find((v) => v.name === terms.province))]);
    if (terms.kind === 'province') parts.push(['The province you ask', -siegeLength(provinces.find((v) => v.name === terms.province))]);
    return parts.filter(([, n]) => n);
  }
  const bonusOf = (by, to, terms) => peaceBonus(by, to, terms).reduce((n, [, m]) => n + m, 0);
  /** Provinces one nation could give up to another: those beside its land, but never the seat of government. */
  const concedable = (by, to) => provincesOf(by).filter((v) => v !== seatOf(by).province && mayTake(to, v)).sort((a, b) => a.name.localeCompare(b.name));
  /** Provinces one nation could ask of another. */
  const askable = (by, to) => concedable(to, by);
  /** Land taken by two nations that goes back whatever they agree, as its holder could not reach it. */
  const returning = (by, to) => settledBy(warBetween(by, to), by, to, cutOff(warBetween(by, to), by)).map(({ v }) => v);
  const termsInWords = (terms, by) => ({
    keep: 'Each side keeps what it holds.', back: 'All the land taken is given back.',
    wealth: 'Each side keeps what it holds, and ' + by.short + '’s treasury is paid ' + RULES.peace.wealth + ' Wealth.', province: 'Each side keeps what it holds, and ' + by.short + ' is given ' + terms.province + '.', concede: 'Each side keeps what it holds, and ' + by.short + ' gives up ' + terms.province + '.'
  })[terms.kind];

  function makePeace(by, to, terms) {
    const war = warBetween(by, to);
    if (terms.kind === 'back') for (const { v, from } of settledBy(war, by, to, fallen(war, by).flat())) hand(v, from);
    const { still, end } = conclude(war, by, to);
    let paid = '';
    if (terms.kind === 'wealth') {
      const wealth = fillTreasury(to, -RULES.peace.wealth);
      fillTreasury(by, wealth);
      paid = upper(called(to)) + ' pays ' + called(by) + ' ' + wealth + ' Wealth.';
    }
    if (terms.kind === 'province') hand(provinces.find((v) => v.name === terms.province), by);
    if (terms.kind === 'concede') hand(provinces.find((v) => v.name === terms.province), to);
    end(paid);
    note(by.short + ' and ' + to.short + ' make peace. ' + termsInWords(terms, by) + (still ? ' The war goes on without ' + (still === by ? to : by).short + '.' : ''), (isYours(by) ? to : by).id);
  }
  function peace(by, to, terms) {
    if (!mayAct(by) || !canTreat(by, to) || (terms.kind === 'province' && !askable(by, to).some((v) => v.name === terms.province)) || (terms.kind === 'concede' && !concedable(by, to).some((v) => v.name === terms.province)) || game.life.ran.includes(did('peace', by, to))) return '';
    game.life.ran.push(did('peace', by, to));
    const { won, words } = deal(by, to, 'peace', bonusOf(by, to, terms));
    if (won) makePeace(by, to, terms);
    return to.short + (won ? ' accepts your peace ' : ' refuses your peace ') + words + '.' + (won ? ' There is a truce until ' + dateOf(game.turn + RULES.peace.truce).replace(',', '') + '.' : '');
  }

  // --- Coalitions ------------------------------------------------------------

  const ledBy = (nation) => coalitions.find((c) => c.head === nation) || null;
  function invite(by, to) {
    const c = ledBy(by);
    if (!isYours(by) || !c || whyNotIn(c, to) || game.life.ran.includes(did('invite', by, to))) return '';
    game.life.ran.push(did('invite', by, to));
    const { won, words } = deal(by, to, 'invite');
    if (won) enter(c, to);
    return to.short + (won ? ' joins the ' : ' will not join the ') + c.name + ' ' + words + '.';
  }
  function expel(by, to) {
    const c = ledBy(by);
    if (!isYours(by) || !c || by === to || coalitionOf(to) !== c) return '';
    leave(c, to, 0);
    addGoodwill(by, to, RULES.expel);
    return 'You put ' + to.short + ' out of the ' + c.name + '.';
  }
  function enlist(by, c) {
    if (!isYours(by) || whyNotIn(c, by) || game.life.ran.includes(did('enlist', by, c.head))) return '';
    game.life.ran.push(did('enlist', by, c.head));
    const { won, words } = deal(by, c.head, 'enlist');
    if (won) enter(c, by);
    return nameOf(c.head) + (won ? ' welcomes you into the ' : ' will not have you in the ') + c.name + ' ' + words + '.';
  }
  function quit(by) {
    const c = coalitionOf(by);
    if (!isYours(by) || !c || c.head === by) return '';
    leave(c, by, RULES.leave);
    return 'You leave the ' + c.name + '. Its members will not forget it.';
  }
  /** Members who are not in one of their head's wars, and could be. */
  const callable = (by, war) => (ledBy(by) ? membersOf(ledBy(by)).filter((n) => !isYours(n) && canJoin(war, sideIn(war, by), n) && !war[other(sideIn(war, by))].some((id) => truceOf(n, nationNamed(id)))) : []);
  function call(by, id) {
    const found = wars().find((w) => w.war.id === id);
    const war = found && found.war;
    if (!isYours(by) || !war || !sideIn(war, by) || !callable(by, war).length || game.life.ran.includes('call' + id)) return '';
    game.life.ran.push('call' + id);
    const answers = callable(by, war).map((n) => ({ n, ...deal(by, n, 'call') }));
    for (const { n, won } of answers) if (won) join(war, sideIn(war, by), n);
    return 'You call your coalition to war. ' + answers.map(({ n, won, words }) => n.short + (won ? ' comes ' : ' stays at home ') + words).join('. ') + '.';
  }

  /** A ruler follows their minister's advice. Returns what came of it. */
  function advised(by, what, to) {
    listening = by;
    const text = { envoy, subsidy, declare, peace }[what](by, to, { kind: 'keep' });
    listening = null;
    return text.replace(/^Your envoy/, 'The envoy').replace(/^You send/, by.short + ' sends').replace('from your treasury', 'from its treasury').replace(/^You declare/, by.short + ' declares').replace('your peace', 'the peace');
  }

  addCommon({ envoy, subsidy, declare, peace, invite, expel, enlist, quit, call });

  // --- Questions for you -----------------------------------------------------

  /** Put a question in front of the player. `restore` names events that happen only if they say yes. */
  function ask(title, text, yes, no, more) {
    game.life.news.push({ title, text, yes, no, turn: game.turn, ask: more });
  }
  const happens = (texts) => { game.life.missed = game.life.missed.filter((t) => !texts.includes(t)); };
  const warNamed = (id) => wars().map((w) => w.war).find((w) => w.id === id) || null;

  const answers = {};
  /** What comes of a kind of question asked elsewhere: a function of what was asked, and whether you said yes. */
  const addAnswer = (kind, job) => { answers[kind] = job; };

  /** What you said to a question. */
  function answer({ ask: q }, yes) {
    const n = q.nation && nationNamed(q.nation);
    game.unsaved = true;
    if (answers[q.kind]) answers[q.kind](q, yes);
    else if (q.kind === 'war') {
      if (!yes) return note('You keep ' + n.short + ' out of ' + fronts[q.front].name + '.');
      const begun = startFront(q.front, q.others.map(nationNamed), n);
      if (begun) happens(q.restore);
    } else if (q.kind === 'peace') {
      const from = nationNamed(q.from);
      if (!canTreat(from, n)) return null;
      if (!yes) return note('You refuse to make peace with ' + from.short + '.');
      makePeace(from, n, { kind: 'keep' });
      happens(q.restore || []);
    } else if (q.kind === 'treaty') {
      if (!yes) return note('You refuse the treaty.');
      for (const [name, from, to] of q.owners) {
        const v = provinces.find((o) => o.name === name);
        if (v.nation.id === from) hand(v, nationNamed(to));
      }
      happens(q.restore);
      note('You agree to the treaty.');
    } else if (q.kind === 'aid') {
      const [war, friend] = [warNamed(q.war), nationNamed(q.for)];
      const c = coalitionOf(n);
      if (yes && war && sideIn(war, friend) && canJoin(war, sideIn(war, friend), n)) {
        join(war, sideIn(war, friend), n);
        note('You go to war beside ' + friend.short + '.');
      } else if (!yes) {
        if (c && c.head !== n) leave(c, n, 0);
        addGoodwill(n, friend, RULES.refuse);
        note('You will not fight for ' + friend.short + (c && c.head !== n ? ', and are put out of the ' + c.name : '') + '.');
      }
    } else if (q.kind === 'enter') {
      const c = coalitions.find((o) => o.id === q.coalition);
      if (yes && !whyNotIn(c, n)) {
        enter(c, n);
        note(n.short + ' joins the ' + c.name + '.');
      } else if (!yes) addGoodwill(c.head, n, -1);
    }
    return null;
  }

  // --- History ---------------------------------------------------------------

  /** A war of history begins, or `late` comes into it. Returns whether it did. */
  function startFront(i, others, late) {
    const f = fronts[i];
    const lead = nationNamed(f.sides[0]);
    const fit = others.filter((n) => !atWar(lead, n) && provincesOf(n).length);
    if (!fit.length || !provincesOf(lead).length) return false;
    for (const n of fit) {
      const c = coalitionOf(n);
      if (c && c === coalitionOf(lead)) leave(c, c.head === n ? lead : n, 0);
    }
    if (late && isYours(lead)) for (const n of fit) payForWar(lead, n);
    else for (const n of fit) addGoodwill(lead, n, RULES.war.declared);
    const war = warNamed('h' + i);
    if (war) for (const n of fit) join(war, 'b', n);
    else beginWar([lead], fit, { id: 'h' + i, name: f.name, front: i });
    proclaim(warNamed('h' + i), lead, fit, false); // history does not say here who began it
    return true;
  }

  const events = () => eventsSoFar().filter((e) => e.turn === game.turn);
  const misses = (e) => { if (!game.life.missed.includes(e.text)) game.life.missed.push(e.text); };

  /** A war of history breaks out. Whoever is played and rules is asked first, or not, if it was theirs to decide. */
  function breakOut(f, decided) {
    const i = fronts.indexOf(f);
    const lead = nationNamed(f.sides[0]);
    const others = f.sides.slice(1).map(nationNamed).filter((n) => !atWar(lead, n) && !truceOf(lead, n) && provincesOf(n).length);
    if (!others.length || !provincesOf(lead).length) return;
    const restore = (foes) => timeline.filter((e) => e.turn === game.turn && e.war && foes.some((n) => e.war.includes(n.id)) && e.war.includes(lead.id)).map((e) => e.text);
    const urge = (n, foes, text) => ask('War?', text, 'Go to war', 'Keep the peace', { kind: 'war', front: i, nation: n.id, others: foes.map((o) => o.id), restore: restore(foes) });
    if (isYours(lead) && !decided) {
      urge(lead, others, 'Your ministers urge war with ' + names(others) + '. Your Goodwill with their friends would suffer, and Unrest would rise at home.');
      return;
    }
    const yours = others.filter(isYours);
    const rest = others.filter((n) => !isYours(n));
    if (rest.length) startFront(i, rest);
    for (const n of yours) urge(n, [n], 'Your ministers urge war with ' + lead.short + (rest.length ? ', beside ' + names(rest) : '') + '.');
  }
  function quits(c, n) {
    leave(c, n, -1);
    note(n.short + ' leaves the ' + c.name + '.', n.id);
  }
  /** A nation is ready to come into a coalition. Players on either side are asked. */
  function comesIn(c, n) {
    if (whyNotIn(c, n)) return;
    if (isYours(n)) ask('An invitation', nameOf(c.head) + ' invites ' + n.short + ' into the ' + c.name + '. Will you join?', 'Join', 'Decline', { kind: 'enter', coalition: c.id, nation: n.id });
    else if (isYours(c.head)) ask(n.short + ' asks to join', nameOf(n) + ' asks to bring ' + n.short + ' into the ' + c.name + '. Will you have them?', 'Accept', 'Refuse', { kind: 'enter', coalition: c.id, nation: n.id });
    else {
      enter(c, n);
      note(n.short + ' joins the ' + c.name + '.', n.id);
    }
  }
  /** Two nations end their war, each keeping what it holds. If you rule the second you are asked. */
  function settleWith(by, to) {
    const war = warBetween(by, to);
    if (!war) return;
    if (isYours(to)) ask('Peace?', by.short + ' is ready to end ' + war.name + '. Each side would keep what it holds, with a truce of a year. Will you sign?', 'Make peace', 'Fight on', { kind: 'peace', from: by.id, nation: to.id });
    else makePeace(by, to, { kind: 'keep' });
  }

  function followHistory() {
    const { life, turn } = game;
    // Who changes sides
    for (const c of coalitions) {
      for (const [id, [from, to]] of Object.entries(c.members)) {
        const n = nationNamed(id);
        if (RULES.decided.includes(id)) continue;
        if (to === turn && coalitionOf(n) === c && !isYours(n) && !(isYours(c.head) && goodwill(c.head, n) >= 2)) quits(c, n);
        if (from === turn) comesIn(c, n);
      }
    }
    // Wars that begin
    for (const f of fronts) if (isWar(f) && f.from === turn && !f.decided) breakOut(f);
    // Wars that end, and everything else that depends on war or peace
    const ended = [];
    const settle = (war, restore) => {
      const [a, b] = [war.a[0], war.b[0]].map(nationNamed);
      if (!isYours(a) && !isYours(b)) {
        ended.push(conclude(war, a, b).end); // told once treaties are signed as well
        if (!restore.length && !timeline.some((e) => e.turn === turn && e.peace?.includes(a.id) && e.peace.includes(b.id))) note(a.short + ' and ' + b.short + ' make peace.', a.id);
        return;
      }
      const [you, them] = isYours(a) ? [a, b] : [b, a];
      const old = life.news.find((o) => o.ask?.kind === 'peace' && o.ask.from === them.id && o.ask.nation === you.id);
      if (old) old.ask.restore = [...(old.ask.restore || []), ...restore];
      else ask('Peace?', them.short + ' is ready to end ' + war.name + '. Each side would keep what it holds, with a truce of a year. Will you sign?', 'Make peace', 'Fight on', { kind: 'peace', from: them.id, nation: you.id, restore });
    };
    for (const { war } of wars()) if (war.front !== undefined && fronts[war.front].to === turn - 1) settle(war, []);
    for (const e of events()) {
      if (e.war && !atWar(...e.war.map(nationNamed))) misses(e);
      if (e.peace) {
        const war = warBetween(...e.peace.map(nationNamed));
        if (war) settle(war, [e.text]);
        if (war ? warNamed(war.id) : !truceOf(...e.peace.map(nationNamed))) misses(e);
      }
      if (e.armies && !atWar(...e.armies.map((id) => nationNamed(id.split('/')[0])))) {
        misses(e);
        continue;
      }
      if (!e.owners) continue;
      const due = e.owners.filter(([name, from]) => provinces.find((v) => v.name === name).nation.id === from);
      const fighting = e.ask && due.some(([, from, to]) => atWar(nationNamed(from), nationNamed(to)));
      const given = e.owners.some(([name, , to]) => { const v = provinces.find((o) => o.name === name); return v.nation.id === to && v.home !== v.nation; }); // won already
      if (fighting || (e.ask && !due.length && !given)) misses(e);
      else if (e.ask && due.some(([, from, to]) => isYours(nationNamed(from)) || isYours(nationNamed(to)))) {
        misses(e);
        ask('A treaty', e.ask + ' Will you agree?', 'Agree', 'Refuse', { kind: 'treaty', owners: due, restore: [e.text] });
      } else {
        for (const [name, from, to] of due) {
          const v = provinces.find((o) => o.name === name);
          hand(v, nationNamed(to));
          if (e.armies) scored(nationNamed(to), nationNamed(from), v); // taken in war, and not yet by treaty
        }
      }
    }
    ended.forEach((end) => end());
  }

  // --- The end of a season ---------------------------------------------------

  /** Computer's rulers who have had enough of a war that history does not decide. */
  function seekPeace() {
    const { years, score } = RULES.enough;
    for (const { war } of wars()) {
      const [a, b] = [war.a[0], war.b[0]].map(nationNamed);
      if (war.front !== undefined && !isYours(a) && !isYours(b)) continue;
      for (const [by, to] of [[a, b], [b, a]]) {
        if (isYours(by) || (yearsOf(war) < years && scoreFor(war, by) > score) || !lucky('tired' + war.id + by.id + game.turn, RULES.offers)) continue;
        if (isYours(to)) {
          if (!game.life.news.some((o) => o.ask?.kind === 'peace' && o.ask.from === by.id)) ask(by.short + ' offers peace', nameOf(by) + ' offers to end ' + war.name + '. Each side would keep what it holds, with a truce of a year. Will you sign?', 'Make peace', 'Fight on', { kind: 'peace', from: by.id, nation: to.id });
        } else if (deal(by, to, 'peace', bonusOf(by, to, { kind: 'keep' })).won) makePeace(by, to, { kind: 'keep' });
        break;
      }
    }
  }

  onSeasonEnd(() => {
    const { life } = game;
    life.news = life.news.filter((o) => !o.ask || game.turn - o.turn < RULES.lapse);
    // A republic may have chosen you
    const now = ruledNations(game.you).map((n) => n.id);
    for (const id of now.filter((o) => life.leads && !life.leads.includes(o))) {
      const words = 'You now speak for ' + nationNamed(id).short + ', and can deal with other nations and give orders to its armies.';
      note(words);
      tell('Power is yours', words);
    }
    life.leads = now;
    const declared = life.declared;
    life.declared = [];
    for (const [by, on] of declared) attack(nationNamed(by), nationNamed(on));
    followHistory();
    const weary = new Set(); // once each, however many wars they are in
    for (const { war } of wars()) {
      const lasted = game.turn - war.since;
      if (!lasted || lasted % RULES.war.yearly) continue;
      for (const id of [...war.a, ...war.b]) weary.add(id);
    }
    for (const id of weary) {
      const seat = seatOf(nationNamed(id));
      if (seat) raiseUnrest(seat.province, 'long');
    }
    seekPeace();
  });

  Object.assign(window.GAME, {
    nameOf, dealChance, whyNoGift, whyNoWar, aidFor, canTreat, peaceBonus, bonusOf, askable, concedable, returning, termsInWords, ledBy, callable, answer, addAnswer, askYou: ask, breakOut, quits, comesIn, settleWith, advised, plain, hasRun: (what, by, to) => game.life.ran.includes(did(what, by, to)), yourNations: () => nations.filter(isYours)
  });
})();

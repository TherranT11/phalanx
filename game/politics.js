/*
 * Politicians and ministers. Politicians have the crowd: they speak, publish, propose laws
 * and bring ministers down. Ministers have the National Treasury, and the ruler's ear. Either
 * can become the other. The computer's do the same, and ask you first if you rule.
 *
 * Every contest is a die and Influence against a die and Influence. A tie goes to whoever
 * begins it. Numbers are in data/politics.js.
 */
(() => {
  const {
    CONTENT, game, nations, provincesOf, nationNamed, personByKey, keyOf, chance, diedOn, careerOf, standingOf, statsOf, unrestIn, revoltIn, raiseUnrest, gainLegacy, pay, note, tell, here, DEALS,
    onSeason, addCareer, addAnswer, askYou, headOf, influenceOf, isYours, isRepublic, isAfterTerror, seatOf, treasuryOf, fillTreasury, lawsOf, whyNoGift, whyNoWar, canTreat, advised, nameOf, dateOf,
    yourFaction, addSupport, backing, standing, changeArmy, groundOf, enemiesOf, many, oddsOf, easeUnrest, reserveOf, addReserve
  } = window.GAME;
  const RULES = CONTENT.politics;
  /** A republic where politicians send each other to the guillotine. */
  const isDeadly = (nation) => isRepublic(nation) && !isAfterTerror();
  const isActive = (p) => diedOn(p) === null && !/^Prisoner/.test(careerOf(p));
  const byInfluence = (a, b) => statsOf(b).influence - statsOf(a).influence;
  const inOrder = (nation, kind) => nation.people.filter((p) => standingOf(p) === kind && isActive(p)).sort(byInfluence);
  const politicians = (nation) => inOrder(nation, 'notables');
  const ministers = (nation) => inOrder(nation, 'ministers').filter((p) => statsOf(p).influence > 0);

  // --- Dice ------------------------------------------------------------------

  let thrown = 0; // tells apart what the computer's people throw in one season
  const die = (what) => 1 + Math.floor(chance(game.life.luck + what + game.turn + '/' + game.life.left + '/' + thrown++)() * 6);
  const sum = (roll, influence, bonus) => roll + ' + ' + influence + (bonus ? ' + ' + bonus : '') + ' = ' + (roll + influence + bonus);
  function contest(p, name, influence, bonus = 0) {
    const own = statsOf(p).influence;
    const [a, b] = [die('mine' + keyOf(p)), die('theirs' + keyOf(p))];
    return { won: a + own + bonus >= b + influence, words: '(' + (p === game.you ? 'you' : p.name) + ' ' + sum(a, own, bonus) + ', ' + name + ' ' + sum(b, influence, 0) + ')' };
  }

  /** Every few restless provinces make a ruler readier to listen to politicians. */
  function crisis(nation) {
    const { unrest, per, most } = RULES.crisis;
    return Math.min(most, Math.floor(provincesOf(nation).filter((v) => revoltIn(v) || unrestIn(v) >= unrest).length / per));
  }

  // --- Influence, offices and prison -----------------------------------------

  /** Influence gained or lost, from 0 to the most there is. Returns how much it changed. */
  function sway(p, n) {
    const now = statsOf(p).influence;
    const next = n > 0 ? Math.max(now, Math.min(RULES.most, now + n)) : Math.max(0, now + n);
    if (p === game.you) game.life.influence = next;
    else game.life.sway[keyOf(p)] = (game.life.sway[keyOf(p)] || 0) + next - now;
    return next - now;
  }
  const inWords = (n) => (n ? ' ' + (n > 0 ? '+' : '−') + Math.abs(n) + ' Influence.' : '');
  const give = (p, kind, title) => { game.life.posts[keyOf(p)] = [kind, title, game.turn]; };
  const dismiss = (p) => give(p, 'notables', 'Former minister');

  /** The great office a minister holds: 'foreign', 'finance', 'war', or null. */
  const officeOf = (p) => (standingOf(p) === 'ministers' && Object.keys(RULES.offices).find((id) => RULES.offices[id].is.some((sign) => sign.test(careerOf(p))))) || null;
  function holderOf(nation, office) {
    const all = inOrder(nation, 'ministers').filter((p) => officeOf(p) === office);
    const sure = (p) => RULES.offices[office].is[0].test(careerOf(p));
    return all.find(sure) || all[0] || null;
  }
  /** Somebody takes a great office, and whoever held it has to go. Returns words for it. */
  function appoint(p, office) {
    const before = holderOf(p.nation, office);
    const title = before ? careerOf(before) : RULES.offices[office].name;
    if (before) dismiss(before);
    give(p, 'ministers', title);
    return (p === game.you ? 'You are' : p.name + ' is') + ' now ' + title + (before ? ', in place of ' + (before === game.you ? 'you' : before.name) : '') + '.';
  }

  /** You are arrested: one action in the season that begins, or the one begun already. Returns words for it. */
  function jail(now) {
    const { life } = game;
    life.arrests++;
    if (now) life.left = Math.min(life.left, 1);
    else life.arrested = true;
    let words = 'You are arrested, and have one action ' + (now ? 'this' : 'next') + ' season.';
    if (life.arrests > 1 && isDeadly(game.nation)) {
      const roll = die('blade');
      if (roll <= RULES.guillotine) life.dead = 'Sent to the guillotine by the Revolution.';
      words = roll <= RULES.guillotine ? 'You are arrested again. Rolled ' + roll + ': you are sent to the guillotine.' : words + ' Rolled ' + roll + ': you escape the guillotine.';
    }
    return words;
  }

  // --- What politicians do, whoever plays them -------------------------------

  const once = (what) => game.life.ran.includes(what);
  const spent = (what) => (once(what) ? 'Once a season is enough.' : '');
  const mark = (what) => game.life.ran.push(what);
  const restless = (v) => !revoltIn(v) && unrestIn(v) > 0;
  const quiet = (nation) => provincesOf(nation).filter((v) => !revoltIn(v)).sort((a, b) => unrestIn(a) - unrestIn(b));

  function speech(p, v, stir) {
    const roll = die('speech' + keyOf(p));
    const [mine, needed] = [roll + statsOf(p).influence, RULES.speech + unrestIn(v)];
    const good = mine >= needed;
    if (good && stir) raiseUnrest(v, 'speech' + keyOf(p) + thrown);
    else if (good) easeUnrest(v);
    return { roll, good, words: '(' + sum(roll, statsOf(p).influence, 0) + ', against ' + RULES.speech + ' + ' + (needed - RULES.speech) + ' = ' + needed + ')' };
  }
  const happened = (v) => (revoltIn(v) ? ' ' + many(revoltIn(v)) + ' rise in revolt!' : ' Unrest is now ' + unrestIn(v) + '.');

  /** Turn opinion against somebody. Ministers fall at 0 Influence, and in a republic politicians are arrested. */
  function denounce(p, target) {
    const { won, words } = contest(p, target === game.you ? 'you' : target.name, statsOf(target).influence);
    const loser = won ? target : p;
    sway(loser, -1);
    const ruined = won && !statsOf(target).influence;
    const falls = ruined && standingOf(target) === 'ministers';
    if (falls) dismiss(target);
    return { won, falls, jailed: ruined && !falls && isDeadly(target.nation), words };
  }

  const lawNamed = (id) => RULES.laws.find((l) => l.id === id);
  const atHome = (nation) => standing().filter((a) => a.nation === nation && groundOf(a).nation === nation);
  /** Why a nation cannot pass a law now, or ''. */
  function whyNoLaw(nation, id) {
    const { last, passed } = lawsOf(nation);
    if (lawNamed(id).forGood && passed.includes(id)) return 'This is the law already.';
    if (last !== null && game.turn - last < RULES.law.every) return 'One law a year. The next can pass in ' + dateOf(last + RULES.law.every).replace(',', '') + '.';
    if (treasuryOf(nation) < (lawNamed(id).cost || 0)) return 'The National Treasury holds only ' + treasuryOf(nation) + '.';
    if (id !== 'militia') return '';
    return !atHome(nation).length ? 'No army is inside the nation.' : reserveOf(nation) < lawNamed(id).men ? 'There is less than 1 Manpower left.' : '';
  }
  function passLaw(nation, id, p) {
    const law = lawNamed(id);
    game.life.laws[nation.id] = { last: game.turn, passed: [...new Set([...lawsOf(nation).passed, id])] };
    if (law.cost) fillTreasury(nation, -law.cost);
    if (id === 'nobles') quiet(nation).slice(0, 2).forEach((v) => raiseUnrest(v, 'law'));
    if (id === 'bread') provincesOf(nation).filter(restless).forEach(easeUnrest);
    if (id === 'militia') {
      for (const a of atHome(nation).sort((x, y) => y.men - x.men)) {
        if (reserveOf(nation) < law.men) break;
        addReserve(nation, -law.men);
        changeArmy(a, { men: a.men + law.men });
      }
      const left = quiet(nation);
      for (let i = 0; i < law.restless && left.length; i++) raiseUnrest(left.splice(Math.floor(chance(game.life.luck + 'militia' + nation.id + game.turn + i)() * left.length), 1)[0], 'law');
    }
    return inWords(sway(p, RULES.law.influence)) + (p === game.you ? gainLegacy(RULES.law.legacy) : '');
  }

  // --- What ministers do -----------------------------------------------------

  const taxOf = (p) => (officeOf(p) === 'finance' ? RULES.tax.finance : RULES.tax.raises);
  const perWealth = (p) => (officeOf(p) === 'war' ? RULES.fund.war : RULES.fund.men);
  const room = (nation) => Math.min(RULES.fund.most - (game.life.funded[nation.id] || 0), Math.floor(reserveOf(nation) / 5000) * 5000);
  /** What a minister could raise for an army now: [[Wealth, men]]. */
  function funding(p) {
    const list = [];
    for (let men = 0, n = 1; men < room(p.nation) && n * RULES.fund.cost <= treasuryOf(p.nation); n++) {
      men = Math.min(room(p.nation), n * perWealth(p));
      list.push([n * RULES.fund.cost, men]);
    }
    return list;
  }
  const fundable = (nation) => standing().filter((a) => a.nation === nation);
  function fundArmy(p, army, [wealth, men]) {
    const seat = seatOf(p.nation);
    fillTreasury(p.nation, -wealth);
    addReserve(p.nation, -men);
    game.life.funded[p.nation.id] = (game.life.funded[p.nation.id] || 0) + men;
    game.life.columns.push({ army: army.id, men, x: seat.x, y: seat.y });
    return many(men) + ' men form up in ' + seat.name + ' and will march to the ' + army.name + '.';
  }
  function levy(p, v) {
    fillTreasury(p.nation, taxOf(p));
    raiseUnrest(v, 'tax' + thrown++);
  }
  function build(nation, v) {
    fillTreasury(nation, -RULES.works);
    easeUnrest(v);
  }

  // --- You -------------------------------------------------------------------

  const ruler = () => nameOf(game.nation);
  const leads = () => isYours(game.nation);
  /** What unrest and your faction add when you ask something of the ruler, for a law or for anything else. */
  const appeal = (law) => crisis(game.nation) + backing(law);
  const appealChance = (law) => (leads() ? 100 : oddsOf(game.life.influence + appeal(law) - influenceOf(game.nation)));
  /** Being turned away brings people to your faction. */
  const refused = () => (yourFaction() ? addSupport(yourFaction(), 1) : '');
  const againstRuler = (bonus) => contest(game.you, ruler(), influenceOf(game.nation), bonus);

  function whyNoSpeech() {
    const v = here().province;
    if (v.nation !== game.nation) return 'Go to a province of your own nation.';
    return revoltIn(v) ? 'Nobody listens in a revolt.' : spent('speech' + v.name);
  }
  const speechChance = () => Math.round(Math.max(0, Math.min(6, 7 - (RULES.speech + unrestIn(here().province) - game.life.influence))) / 0.06);
  function speak(stir) {
    const v = here().province;
    if (whyNoSpeech() || (!stir && !unrestIn(v)) || (stir && unrestIn(v) >= CONTENT.unrest.most)) return '';
    mark('speech' + v.name);
    const { roll, good, words } = speech(game.you, v, stir);
    return 'You speak to the people of ' + v.name + ' ' + words + '. ' + (good ? (stir ? 'They roar.' : 'They go home.') + happened(v) : 'Nobody is moved.') + (stir && roll === 1 ? ' ' + jail(false) : '');
  }
  function publish() {
    const { cost, from } = RULES.pamphlet;
    if (once('pamphlet') || !pay(cost)) return '';
    mark('pamphlet');
    const roll = die('pamphlet');
    return 'You publish a pamphlet. Rolled ' + roll + ': ' + (roll >= from ? 'everybody is reading it.' + inWords(sway(game.you, 1)) + (yourFaction() ? addSupport(yourFaction(), 1) : '') : 'hardly anybody reads it.');
  }
  function propose(id) {
    if (!lawNamed(id) || once('law') || whyNoLaw(game.nation, id)) return '';
    mark('law');
    const { won, words } = leads() ? { won: true, words: '' } : againstRuler(appeal(id));
    const start = 'You propose a law, ' + lawNamed(id).name + (words && ' ' + words) + '. ';
    return start + (won ? 'It passes!' + passLaw(game.nation, id, game.you) : ruler() + ' refuses to sign it.' + refused());
  }
  /** Who can be denounced: ministers, and in a republic other politicians. */
  const targets = (nation, by) => [...ministers(nation), ...(isDeadly(nation) ? politicians(nation).filter((p) => statsOf(p).influence > 0) : [])].filter((p) => p !== by);
  const denounceChance = (target) => oddsOf(game.life.influence - statsOf(target).influence);
  function accuse(target) {
    if (!targets(game.nation, game.you).includes(target)) return '';
    const { won, falls, words } = denounce(game.you, target);
    return 'You denounce ' + target.name + ' ' + words + '. ' + (falls ? 'They fall from office!' : won ? 'They lose 1 Influence, and have ' + statsOf(target).influence + ' left.' : 'Nobody believes you.' + (game.life.influence ? ' You lose 1 Influence.' : ''));
  }
  function whyNoOffice() {
    if (leads()) return 'You lead the nation already.';
    if (!seatOf(game.nation)) return 'There is no government left.';
    return here() === seatOf(game.nation) ? spent('office') : 'Go to ' + seatOf(game.nation).name + ', where the government is.';
  }
  function seek(office) {
    if (!RULES.offices[office] || whyNoOffice()) return '';
    mark('office');
    const { won, words } = againstRuler(appeal());
    return 'You ask ' + ruler() + ' for office ' + words + '. ' + (won ? appoint(game.you, office) : 'You are turned away.' + refused());
  }

  const taxable = () => quiet(game.nation);
  const improvable = () => quiet(game.nation).filter(restless).reverse();
  function tax(v) {
    if (!taxable().includes(v) || once('tax' + v.name)) return '';
    mark('tax' + v.name);
    levy(game.you, v);
    return 'You tax ' + v.name + '. +' + taxOf(game.you) + ' to the National Treasury.' + happened(v);
  }
  function works(v) {
    if (!improvable().includes(v) || treasuryOf(game.nation) < RULES.works) return '';
    build(game.nation, v);
    return 'You spend ' + RULES.works + ' from the National Treasury on roads, grain and work in ' + v.name + '.' + happened(v);
  }
  function fund(army, men) {
    const deal = funding(game.you).find(([, n]) => n === men);
    if (!deal || !fundable(game.nation).includes(army) || !seatOf(game.nation)) return '';
    return 'You spend ' + deal[0] + ' from the National Treasury. ' + fundArmy(game.you, army, deal);
  }
  const ADVICE = { envoy: 'Send an envoy', subsidy: 'Pay a subsidy of ' + DEALS.subsidy, peace: 'Offer peace, keeping what is held', declare: 'Declare war' };
  /** Why a ruler could not follow your advice, or ''. */
  function whyNoAdvice(what, to) {
    const by = game.nation;
    if (once('advise')) return 'Once a season is enough.';
    if (!to || to === by) return 'Choose another nation.';
    if (what === 'peace') return canTreat(by, to) ? (once('peace' + by.id + '/' + to.id) ? 'They have given their answer for this season.' : '') : 'There is no war that the two of them could end.';
    return what === 'declare' ? whyNoWar(by, to) : whyNoGift(what, by, to);
  }
  const adviceBonus = () => (officeOf(game.you) === 'foreign' ? RULES.advice : 0);
  const adviceChance = () => oddsOf(game.life.influence + adviceBonus() - influenceOf(game.nation));
  function advise(what, to) {
    if (!ADVICE[what] || whyNoAdvice(what, to)) return '';
    mark('advise');
    const { won, words } = againstRuler(adviceBonus());
    return 'You advise ' + ruler() + ' ' + words + '. ' + (won ? 'They listen. ' + advised(game.nation, what, to) : 'They will not hear of it.');
  }
  function pocket() {
    const { takes, gives, caught, influence } = RULES.pockets;
    if (once('pocket') || treasuryOf(game.nation) < takes) return '';
    mark('pocket');
    const roll = die('pocket');
    if (roll <= caught) {
      dismiss(game.you);
      return 'You reach into the National Treasury. Rolled ' + roll + ': you are caught, and dismissed.' + inWords(sway(game.you, influence));
    }
    fillTreasury(game.nation, -takes);
    game.life.wealth += gives;
    return 'You reach into the National Treasury. Rolled ' + roll + ': nobody notices. ' + takes + ' Wealth is gone, and ' + gives + ' of it is yours.';
  }

  // Your throws depend only on the season and the actions you have left, so that a refresh changes none
  const settled = (doing) => Object.fromEntries(Object.entries(doing).map(([name, job]) => [name, (...details) => {
    thrown = 0;
    return job(...details);
  }]));
  addCareer('notables', { doing: settled({ speak, publish, propose, accuse, seek }) });
  addCareer('ministers', { doing: settled({ tax, works, fund, advise, pocket }) });

  // --- The computer's --------------------------------------------------------

  addAnswer('law', (q, yes) => {
    const [n, p] = [nationNamed(q.nation), personByKey(q.by)];
    if (!yes) return note('You refuse to sign ' + lawNamed(q.law).name + ', the law of ' + p.name + '.');
    const why = whyNoLaw(n, q.law);
    if (why) return note(lawNamed(q.law).name + ' cannot become law now. ' + why);
    passLaw(n, q.law, p);
    return note('You sign ' + lawNamed(q.law).name + ', the law of ' + p.name + '.');
  });

  function wanted(nation) {
    const ideas = [];
    if (enemiesOf(nation).length) ideas.push('militia');
    if (provincesOf(nation).filter((v) => unrestIn(v) >= 3).length > 2) ideas.push('bread');
    ideas.push(treasuryOf(nation) < 60 ? 'nobles' : 'trade');
    return ideas.find((id) => !whyNoLaw(nation, id));
  }

  /** What one of the computer's politicians does with their season. News of it only where it matters to you. */
  function scheme(p) {
    const { nation } = p;
    const near = nation === game.nation;
    const say = (text) => near && note(text, nation.id);
    const rand = chance(game.life.luck + 'scheme' + keyOf(p) + game.turn);
    const accusing = (target) => {
      if (!target) return;
      const { won, falls, jailed, words } = denounce(p, target);
      const text = p.name + ' denounces ' + (target === game.you ? 'you' : target.name) + ' ' + words + '. ' +
        (falls ? (target === game.you ? 'You fall from office.' : 'They fall from office.') : won ? (target === game.you ? 'You lose' : 'They lose') + ' 1 Influence.' : 'Nobody believes it.') + (jailed && target === game.you ? ' ' + jail(true) : '');
      if (near || falls) note(text, target === game.you ? undefined : nation.id);
      if (target === game.you && won) tell('You are denounced', text);
    };
    if (isDeadly(nation) && rand() * 100 < RULES.republic) return accusing(politicians(nation).find((q) => q !== p && statsOf(q).influence > 0));
    let n = rand() * 100;
    const what = Object.keys(RULES.habits).find((id) => (n -= RULES.habits[id]) < 0);
    const angriest = quiet(nation).at(-1);
    if (what === 'calm' && angriest && unrestIn(angriest) > 2) {
      if (speech(p, angriest, false).good) say(p.name + ' calms the people of ' + angriest.name + '. Unrest is now ' + unrestIn(angriest) + '.');
    } else if (what === 'stir' && angriest && unrestIn(angriest) < CONTENT.unrest.most) {
      if (speech(p, angriest, true).good) say(p.name + ' stirs up the people of ' + angriest.name + '.');
    } else if (what === 'pamphlet') {
      if (die('pamphlet' + keyOf(p)) >= RULES.pamphlet.from && sway(p, 1)) say('Everybody is reading a pamphlet by ' + p.name + '. +1 Influence.');
    } else if (what === 'denounce') accusing(ministers(nation).find((q) => q !== p));
    else if (what === 'law') {
      const id = wanted(nation);
      if (!id) return;
      if (isYours(nation)) {
        if (!game.life.news.some((o) => o.ask?.kind === 'law')) askYou('A law', p.name + ' proposes a law, ' + lawNamed(id).name + '. ' + lawNamed(id).about + ' Will you sign it?', 'Sign', 'Refuse', { kind: 'law', law: id, nation: nation.id, by: keyOf(p) });
      } else if (headOf(nation) === p || contest(p, nameOf(nation), influenceOf(nation), crisis(nation)).won) {
        passLaw(nation, id, p);
        note(nation.short + ': ' + p.name + ' passes a law, ' + lawNamed(id).name + '. ' + lawNamed(id).about, nation.id);
      }
    } else if (what === 'office' && !isYours(nation) && headOf(nation) !== p) {
      const office = Object.keys(RULES.offices).find((id) => holderOf(nation, id) && holderOf(nation, id) !== game.you && statsOf(holderOf(nation, id)).influence <= statsOf(p).influence);
      if (office && contest(p, nameOf(nation), influenceOf(nation), crisis(nation)).won) note(appoint(p, office), nation.id);
    }
  }

  /** What the computer's most influential minister does for a nation whose ruler is the computer's too. */
  function administer(nation) {
    const p = ministers(nation).find((q) => q !== game.you);
    if (!p || isYours(nation) || !seatOf(nation)) return;
    const weak = enemiesOf(nation).length ? fundable(nation).filter((a) => a.men <= a.first.men - perWealth(p) && !game.life.columns.some((c) => c.army === a.id)).sort((a, b) => a.men / a.first.men - b.men / b.first.men)[0] : null;
    const lacks = weak ? weak.first.men - weak.men : 0;
    const deal = weak && funding(p).filter(([, men]) => men <= lacks).at(-1);
    const [calmest, angriest] = [quiet(nation)[0], quiet(nation).at(-1)];
    if (deal) {
      const text = fundArmy(p, weak, deal);
      if (nation === game.nation) note(p.name + ' finds the Wealth for more men. ' + text, nation.id);
    } else if (treasuryOf(nation) < 15 && calmest && unrestIn(calmest) < 2) levy(p, calmest);
    else if (treasuryOf(nation) >= RULES.works * 4 && angriest && unrestIn(angriest) > 3) build(nation, angriest);
  }

  onSeason(() => {
    thrown = 0;
    game.life.funded = {};
    if (!game.life.dead && standingOf(game.you) === 'notables') game.life.wealth += RULES.pay;
    for (const nation of nations) {
      if (!provincesOf(nation).length) continue;
      administer(nation);
      politicians(nation).filter((p) => p !== game.you).slice(0, RULES.rivals).forEach(scheme);
    }
  });

  Object.assign(window.GAME, {
    POLITICS: RULES, politicians, ministers, crisis, appealChance, whyNoSpeech, speechChance, whyNoLaw, targets, denounceChance, whyNoOffice, holderOf, officeOf, taxable, improvable, taxOf, perWealth, funding, fundable, ADVICE,
    whyNoAdvice, adviceChance, sway, jail, contest, passLaw, takeOffice: appoint, dismissMinister: dismiss, die, settled, inWords
  });
})();

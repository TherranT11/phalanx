/*
 * The actions tab for politicians and for ministers. The rules are in game/politics.js.
 */
(() => {
  const {
    game, act, here, POLITICS: RULES, unrestIn, crisis, appealChance, whyNoSpeech, speechChance, whyNoLaw, targets, denounceChance, whyNoOffice, holderOf, officeOf, taxable, improvable, taxOf, perWealth, funding, fundable, ADVICE,
    whyNoAdvice, adviceChance, treasuryOf, incomeOf, nations, nationNamed, nameOf, influenceOf, statsOf, careerOf, personByKey, keyOf, armyById, make, para, doer, chooser, action, row, addPanel, fillActions, isYours, many, upkeepOf, plain, asManpower, reserveOf,
    FACTIONS, factionsOf, yourFaction, causeOf, leaderOfFaction, leadsFaction, supportOf, backing, whyNoFounding, whyNoTakeover, takeoverChance, whyNoRally, rallyChance, soldiers, isWonOver, guardOf, marchChance, whyNoGarrison, garrisonChance, garrisonChief,
    demands, dismissals, whyNoDemand, whyNoUprising
  } = window.GAME;

  const chosen = { petition: '', join: '', name: null, cause: '', march: '', rival: '', tax: '', works: '', army: '', men: '', advice: 'envoy', to: '' }; // kept while you look around
  const odds = (n) => make('span', '', 'Chance ' + n + '%');
  const why = (text) => para(text, 'why');
  const done = (what) => game.life.ran.includes(what);

  /** A list to choose from, which remembers what was chosen for as long as it is there. */
  function pick(what, label, options) {
    const values = options.map(([value]) => String(value));
    if (!values.includes(chosen[what])) chosen[what] = values[0];
    const box = chooser(label, [[label, options]]);
    box.value = chosen[what];
    box.addEventListener('change', () => {
      chosen[what] = box.value;
      fillActions();
    });
    return box;
  }
  const provinceNames = (list) => list.map((v) => [v.name, v.name + ': Unrest ' + unrestIn(v)]);
  const named = (list, name) => list.find((v) => v.name === name);

  function speech() {
    const v = here().province;
    const button = (text, stir, off) => {
      const b = doer(text, 0, () => act('speak', stir));
      b.disabled ||= off;
      return b;
    };
    return action('Give a Speech', 'In the province you are in, calm the people or stir them up. Your 1D6 + Influence has to match ' + RULES.speech + ' + its Unrest. If you stir them up and roll a 1, you are arrested.',
      whyNoSpeech() ? why(whyNoSpeech()) : para(v.name + ' has Unrest ' + unrestIn(v) + '. Chance ' + speechChance() + '%.'),
      !whyNoSpeech() && row(button('Calm: −1 Unrest', false, unrestIn(v) < 1), button('Stir Up: +1 Unrest', true, unrestIn(v) > 5)));
  }
  function pamphlet() {
    const { cost, from } = RULES.pamphlet;
    return action('Publish a Pamphlet', 'Roll 1D6. On ' + from + ' or more, +1 Influence' + (yourFaction() ? ' and +1 Support.' : '.'),
      done('pamphlet') ? why('Once a season is enough.') : row(odds(Math.round((7 - from) / 0.06)), doer('Publish: ' + cost + ' Wealth', cost, () => act('publish'))));
  }
  /** What helps when you ask for something, in words. */
  function helps(law) {
    const [angry, friends] = [crisis(game.nation), backing(law)];
    return (angry ? ' Unrest in the nation adds ' + angry + '.' : ' Every ' + RULES.crisis.per + ' provinces in revolt, or at Unrest ' + RULES.crisis.unrest + ' or more, would add 1.') + (friends ? ' Your faction adds ' + friends + '.' : '');
  }
  const against = () => nameOf(game.nation) + ', Influence ' + influenceOf(game.nation);

  /** A petition: for a law, for peace, or for an office. */
  function petition() {
    const head = isYours(game.nation);
    const options = demands().filter(([value]) => !head || value.startsWith('law:'));
    const box = pick('petition', 'Ask for', options);
    const [kind, what] = chosen.petition.split(':');
    const isLaw = kind === 'law';
    const no = isLaw ? whyNoLaw(game.nation, what) || (done('law') ? 'Once a season is enough.' : '') : kind === 'office' ? whyNoOffice() : done('petition') ? 'Once a season is enough.' : '';
    const held = kind === 'office' ? holderOf(game.nation, what) : null;
    const job = { law: ['propose', 'Propose'], office: ['seek', 'Ask for Office'], peace: ['petitionPeace', 'Petition'] }[kind];
    return action('Petition the Ruler', (head ? 'You lead the nation, so your laws pass.' : 'Roll against ' + against() + '.' + helps(isLaw ? what : undefined) + (yourFaction() ? ' If you are refused, your faction gains 1 Support.' : '')) + (isLaw ? ' A law is worth +' + RULES.law.influence + ' Influence and +' + RULES.law.legacy + ' Legacy.' : ''),
      box, para(options.find(([value]) => value === chosen.petition)[2] + (kind === 'office' ? ' ' + (held ? held.name + ', ' + careerOf(held) + ', would have to go.' : 'Nobody holds it.') : '')),
      no ? why(no) : row(odds(appealChance(isLaw ? what : undefined)), doer(job[1], 0, () => act(job[0], what))));
  }

  /** The faction you are in, or those you could join, and your own. */
  function faction() {
    const f = yourFaction();
    if (f) {
      const leader = leaderOfFaction(f);
      const [lead, no] = [leadsFaction(), whyNoTakeover()];
      return action('Your Faction: ' + f.name, f.about + ' Cause: ' + causeOf(f).name.toLowerCase() + '.',
        para((lead ? 'You lead it.' : leader ? leader.name + ' leads it, with Influence ' + statsOf(leader).influence + '.' : 'Nobody well known leads it.') + ' Support ' + supportOf(f) + ' of ' + FACTIONS.most + '.'),
        para('Rally people: your 1D6 + Influence has to match ' + FACTIONS.rally + ' + its Support.', 'note'),
        whyNoRally() ? why(whyNoRally()) : row(odds(rallyChance()), doer('Rally: +1 Support', 0, () => act('rally'))),
        !lead && (no ? why(no) : row(odds(takeoverChance()), doer('Stand for Leader', 0, () => act('takeOver')))),
        row(make('span', '', f.id === 'own' ? 'It ends without you' : 'You can join another'), doer('Leave', 0, () => act('leaveFaction'))));
    }
    const list = factionsOf(game.nation);
    const { influence, wealth, support, legacy } = FACTIONS.found;
    const parts = [];
    if (list.length) {
      const box = pick('join', 'Join', list.map((o) => [o.id, o.name + ': Support ' + supportOf(o)]));
      const o = list.find(({ id }) => id === chosen.join);
      const leader = leaderOfFaction(o);
      parts.push(box, para(o.about + ' Cause: ' + causeOf(o).name.toLowerCase() + '. ' + (leader ? 'Led by ' + leader.name + '.' : 'Nobody well known leads it.')), row(make('span', '', 'Free'), doer('Join', 0, () => act('joinFaction', o.id))));
    } else parts.push(para('There is no faction in your nation yet.'));
    parts.push(para('Or found your own, for ' + wealth + ' Wealth and with Influence ' + influence + ' or more. It begins with Support ' + support + ', and is worth +' + legacy + ' Legacy.'));
    const no = whyNoFounding();
    if (no) return action('Join or Found a Faction', FACTION, ...parts, why(no));
    const name = make('input');
    name.type = 'text';
    name.maxLength = 30;
    name.setAttribute('aria-label', 'Name of your faction');
    name.value = chosen.name ?? 'Friends of ' + game.you.name.split(' ').at(-1);
    name.addEventListener('input', () => { chosen.name = name.value; });
    const cause = pick('cause', 'Cause', Object.entries(FACTIONS.causes).map(([id, c]) => [id, c.name]));
    const wants = FACTIONS.causes[chosen.cause].laws.map((id) => RULES.laws.find((l) => l.id === id).name);
    return action('Join or Found a Faction', FACTION, ...parts, name, cause, para('Easier to ask for: ' + wants.join(' and ') + '.', 'note'), row(make('span', '', wealth + ' Wealth'), doer('Found It', wealth, () => act('foundFaction', name.value, chosen.cause))));
  }
  const FACTION = 'With Support behind you, rulers listen: every ' + FACTIONS.perHelp + ' adds 1 to your petitions. Its leader can march on the government.';

  function march() {
    const about = '1D6 + Support against 1D6 + the guard. Win, and the ruler has to give you what you ask. Lose, and half your Support is gone; if you rolled a 1, so is your liberty.';
    if (!yourFaction()) return action('Lead a March', about, why('You need a faction behind you.'));
    const guard = guardOf();
    const facts = para('Support ' + supportOf(yourFaction()) + (crisis(game.nation) ? ' + ' + crisis(game.nation) + ' for unrest' : '') + ', against a guard of ' + guard.total + '. ' +
      (isWonOver() ? 'The soldiers are on your side.' : guard.men ? many(soldiers()) + ' soldiers nearby are ' + guard.men + ' of it.' : ''));
    if (whyNoUprising()) return action('Lead a March', about, facts, why(whyNoUprising()));
    const options = [...demands(), ...dismissals()];
    const box = pick('march', 'Demand', options);
    const no = whyNoDemand(chosen.march);
    const chief = garrisonChief();
    const bribe = whyNoGarrison() ? null : row(odds(garrisonChance()), doer('Win Over the Soldiers: ' + FACTIONS.garrison + ' Wealth', FACTIONS.garrison, () => act('winGarrison')));
    return action('Lead a March', about, facts,
      bribe && para('Your 1D6 + Influence against ' + (chief ? chief.name + ', Command ' + statsOf(chief).command : 'their officers') + '. Fail, and you are arrested.', 'note'), bribe,
      box, para(options.find(([value]) => value === chosen.march)[2]), no ? why(no) : row(odds(marchChance()), doer('March!', 0, () => act('march', chosen.march))));
  }

  function denounce() {
    const list = targets(game.nation, game.you);
    const about = 'Roll against them. If you win they lose 1 Influence, and a minister with none left falls from office. If you lose, you lose 1.';
    if (!list.length) return action('Denounce a Minister', about, why('There is nobody to denounce.'));
    const box = pick('rival', 'Denounce', list.map((p) => [keyOf(p), p.name + ', ' + careerOf(p)]));
    const p = personByKey(chosen.rival);
    return action('Denounce a Minister', about, box, para(p.name + ' has Influence ' + statsOf(p).influence + '.'), row(odds(denounceChance(p)), doer('Denounce', 0, () => act('accuse', p))));
  }
  const treasury = () => ['Treasury', treasuryOf(game.nation) + ', ' + plain(incomeOf(game.nation) - upkeepOf(game.nation)) + ' a season'];
  addPanel('notables', {
    facts: () => [['Ruler', nameOf(game.nation) + ', ' + influenceOf(game.nation)], ...(yourFaction() ? [['Faction', yourFaction().name + ', Support ' + supportOf(yourFaction())]] : [])],
    boxes: () => [speech(), pamphlet(), faction(), petition(), march(), denounce()]
  });

  function tax() {
    const list = taxable().filter((v) => !done('tax' + v.name));
    const about = '+' + taxOf(game.you) + ' to the National Treasury, and +1 Unrest in the province that pays. Once each, every season.';
    if (!list.length) return action('Levy a Tax', about, why('There is nobody left to tax.'));
    return action('Levy a Tax', about, row(pick('tax', 'Province to tax', provinceNames(list)), doer('Levy', 0, () => act('tax', named(list, chosen.tax)))));
  }
  function works() {
    const list = improvable();
    const about = RULES.works + ' Wealth from the National Treasury, for −1 Unrest in a province.';
    if (!list.length || treasuryOf(game.nation) < RULES.works) return action('Public Works', about, why(list.length ? 'The National Treasury holds only ' + treasuryOf(game.nation) + '.' : 'All is calm.'));
    return action('Public Works', about, row(pick('works', 'Province to build in', provinceNames(list)), doer('Build', 0, () => act('works', named(list, chosen.works)))));
  }
  function fund() {
    const [armies, deals] = [fundable(game.nation), funding(game.you)];
    const about = RULES.fund.cost + ' Wealth from the National Treasury for every ' + many(perWealth(game.you)) + ' men, up to ' + many(RULES.fund.most) + ' men a season. Every 10,000 take 1 Manpower, and there is ' + asManpower(reserveOf(game.nation)) + '. They form up in the capital and march to the army.';
    if (!armies.length || !deals.length) return action('Fund an Army', about, why(!armies.length ? 'There is no army.' : treasuryOf(game.nation) ? 'No more men can be raised this season.' : 'The National Treasury is empty.'));
    return action('Fund an Army', about, pick('army', 'Army to fund', armies.map((a) => [a.id, a.name + ': ' + many(a.men)])),
      row(pick('men', 'Men', deals.map(([wealth, men]) => [men, many(men) + ' men for ' + wealth])), doer('Fund', 0, () => act('fund', armyById(chosen.army), Number(chosen.men)))));
  }
  function advise() {
    const others = nations.filter((n) => n !== game.nation).sort((a, b) => a.short.localeCompare(b.short));
    const boxes = [pick('advice', 'Advice', Object.entries(ADVICE)), pick('to', 'Nation', others.map((n) => [n.id, n.short]))];
    const to = nationNamed(chosen.to);
    const no = whyNoAdvice(chosen.advice, to);
    return action('Advise the Ruler', 'Roll against ' + against() + '. If you win, they do as you say.' + (officeOf(game.you) === 'foreign' ? ' As you speak for the nation abroad, you add ' + RULES.advice + '.' : ''),
      ...boxes, no ? why(no) : row(odds(adviceChance()), doer('Advise', 0, () => act('advise', chosen.advice, to))));
  }
  function pockets() {
    const { takes, gives, caught, influence } = RULES.pockets;
    return action('Line Your Pockets', takes + ' Wealth from the National Treasury becomes ' + gives + ' of yours. Roll 1D6: on ' + caught + ' you are caught, lose ' + Math.abs(influence) + ' Influence and are dismissed.',
      done('pocket') ? why('Once a season is enough.') : treasuryOf(game.nation) < takes ? why('The National Treasury holds only ' + treasuryOf(game.nation) + '.') : row(odds(Math.round((6 - caught) / 0.06)), doer('Take It', 0, () => act('pocket'))));
  }
  addPanel('ministers', {
    facts: () => [treasury(), ['Ruler', nameOf(game.nation) + ', ' + influenceOf(game.nation)]],
    boxes: () => [tax(), works(), fund(), advise(), pockets()]
  });
})();

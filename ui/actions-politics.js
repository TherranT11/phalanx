/*
 * The actions tab for politicians and for ministers. The rules are in game/politics.js.
 */
(() => {
  const {
    game, act, here, POLITICS: RULES, unrestIn, crisis, appealChance, whyNoSpeech, speechChance, whyNoLaw, targets, denounceChance, whyNoOffice, holderOf, officeOf, taxable, improvable, taxOf, perWealth, funding, fundable, ADVICE,
    whyNoAdvice, adviceChance, treasuryOf, incomeOf, lawsOf, nations, nationNamed, nameOf, influenceOf, statsOf, careerOf, personByKey, keyOf, armyById, make, para, doer, chooser, action, row, addPanel, fillActions, isYours, many, upkeepOf, plain, asManpower, reserveOf
  } = window.GAME;

  const chosen = { law: '', rival: '', office: 'foreign', tax: '', works: '', army: '', men: '', advice: 'envoy', to: '' }; // kept while you look around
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
    return action('Publish a Pamphlet', 'Roll 1D6. On ' + from + ' or more, +1 Influence.',
      done('pamphlet') ? why('Once a season is enough.') : row(odds(Math.round((7 - from) / 0.06)), doer('Publish: ' + cost + ' Wealth', cost, () => act('publish'))));
  }
  const unrestHelps = () => (crisis(game.nation) ? ' Unrest in the nation adds ' + crisis(game.nation) + ' to your roll.' : ' Every ' + RULES.crisis.per + ' provinces in revolt, or at Unrest ' + RULES.crisis.unrest + ' or more, would add 1 to your roll.');
  const against = () => nameOf(game.nation) + ', Influence ' + influenceOf(game.nation);
  function law() {
    const box = pick('law', 'Law', RULES.laws.map((l) => [l.id, l.name]));
    const { id, about } = RULES.laws.find((l) => l.id === chosen.law);
    const no = whyNoLaw(game.nation, id) || (done('law') ? 'Once a season is enough.' : '');
    const { passed } = lawsOf(game.nation);
    return action('Propose a Law', (isYours(game.nation) ? 'You lead the nation, so it passes.' : 'Roll against ' + against() + '.' + unrestHelps()) + ' Passing one is worth +' + RULES.law.influence + ' Influence and +' + RULES.law.legacy + ' Legacy.',
      box, para(about), no ? why(no) : row(odds(appealChance()), doer('Propose', 0, () => act('propose', id))),
      passed.length > 0 && para('Passed so far: ' + passed.map((l) => RULES.laws.find((o) => o.id === l).name).join(', ') + '.', 'note'));
  }
  function denounce() {
    const list = targets(game.nation, game.you);
    const about = 'Roll against them. If you win they lose 1 Influence, and a minister with none left falls from office. If you lose, you lose 1.';
    if (!list.length) return action('Denounce a Minister', about, why('There is nobody to denounce.'));
    const box = pick('rival', 'Denounce', list.map((p) => [keyOf(p), p.name + ', ' + careerOf(p)]));
    const p = personByKey(chosen.rival);
    return action('Denounce a Minister', about, box, para(p.name + ' has Influence ' + statsOf(p).influence + '.'), row(odds(denounceChance(p)), doer('Denounce', 0, () => act('accuse', p))));
  }
  function office() {
    const box = pick('office', 'Office', Object.entries(RULES.offices).map(([id, o]) => [id, o.name]));
    const held = holderOf(game.nation, chosen.office);
    return action('Seek Office', 'In the capital, roll against ' + against() + ', to become a minister.' + unrestHelps(),
      box, para('In this office, ' + RULES.offices[chosen.office].about + '. ' + (held ? held.name + ', ' + careerOf(held) + ', would have to go.' : 'Nobody holds it.')),
      whyNoOffice() ? why(whyNoOffice()) : row(odds(appealChance()), doer('Seek Office', 0, () => act('seek', chosen.office))));
  }

  const treasury = () => ['Treasury', treasuryOf(game.nation) + ', ' + plain(incomeOf(game.nation) - upkeepOf(game.nation)) + ' a season'];
  addPanel('notables', {
    facts: () => [['Ruler', nameOf(game.nation) + ', ' + influenceOf(game.nation)]],
    boxes: () => [speech(), pamphlet(), law(), denounce(), office()]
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

/*
 * The desk of the Head of Government: the mood of the peoples, and Parliament, where they put one
 * bill to the vote each season, with a roll of the die, or pass it by emergency decree.
 */
(() => {
  const { CONTENT, campaign, desks, parts } = window.GAME;
  const { make, button, panel, dossier, die } = parts;
  const { mine, peopleOf, wordsOf, moodName, seasonOf } = campaign;
  const { moods, content, success, decree } = CONTENT.parliament;

  const home = make('div'); // stability, and the mood of the peoples
  const actions = make('div', 'actions');
  let last = null; // the last vote while the window is open: { bill, roll, bonus, isPassed }

  const namesOf = (ids) => ids.map((id) => peopleOf(mine()).find((p) => p.id === id).name).join(', ');

  /** The mood of each people, as lines. */
  const peopleLines = () => peopleOf(mine()).map(({ name, mood }) => {
    const line = make('div', 'people' + (mood < 3 ? ' bad' : mood >= content ? ' good' : ''));
    const scale = make('span', 'mood');
    scale.append(...moods.map((m, i) => make('i', i < mood ? 'on' : '')));
    line.append(make('span', '', name), scale, make('b', '', mood + ' ' + moodName(mine(), mood)));
    return line;
  });

  function refreshHome() {
    const { nation } = mine();
    const { group, groups } = wordsOf(mine());
    const { stability, morale } = CONTENT.statistics[nation.id];
    const figure = (label, value) => {
      const p = make('p', '', label + ': ');
      p.append(make('b', '', value));
      return p;
    };
    home.replaceChildren(figure('Stability', stability + ' of 8, ' + CONTENT.stabilities[stability - 1]), figure('National Morale', morale),
      make('h3', '', 'Mood of the ' + groups), ...peopleLines(), make('p', 'faint', 'At ' + content + ' or more, a ' + group + ' votes for what pleases it. At 1 it ' + (group === 'people' ? 'riots' : 'turns on you') + ': −1 Stability each season.'));
  }

  function result() {
    const { bill, roll, bonus, isPassed } = last;
    const box = make('div', 'result ' + (isPassed ? 'won' : 'lost'));
    const words = make('p');
    words.append(make('b', '', isPassed ? 'Passed!' : 'Voted down.'), ' ' + bill.name
      + (roll ? ': rolled ' + roll + (bonus ? ' + ' + bonus + ' = ' + (roll + bonus) : '') + ', and needed ' + success + '. ' : ', ' + wordsOf(mine()).passes + '. ')
      + (isPassed ? campaign.billText(bill) : ''));
    box.setAttribute('role', 'status');
    box.append(...(roll ? [die(roll)] : []), words);
    return box;
  }

  function billCard(bill) {
    const card = make('article', 'ambition bill');
    const title = make('h3', '', bill.name);
    const note = campaign.billNote(bill);
    if (note) title.append(make('span', 'price', note));
    const gains = make('p', 'gains', 'Result: ');
    gains.append(make('b', '', campaign.billText(bill) || 'Hungary stays content.'));
    const sides = make('p', 'sides');
    sides.append(make('span', 'pleases', '▲ ' + namesOf(bill.pleases)), ...(bill.angers ? [make('span', 'angers', '▼ ' + namesOf(bill.angers))] : []));
    const bonus = campaign.supportOf(bill);
    const odds = make('p', 'odds', 'Roll 1D6' + (bonus ? ' + ' + bonus : '') + '. ');
    odds.append(make('b', '', 'Chance now: ' + Math.round(Math.min(6, 7 - success + bonus) / 6 * 100) + '%'));
    const act = (text, label, why, isDecree) => {
      const b = button('give', text, () => {
        last = { bill, ...campaign.vote(bill, isDecree) };
        refresh();
      }, bill.name + ': ' + label);
      b.disabled = Boolean(why);
      b.title = why || (isDecree ? 'Passes ' + (wordsOf(mine()).group === 'people' ? 'without a vote' : 'after new elections') + ', for ' + decree + ' Stability' : '');
      return b;
    };
    const buttons = make('div', 'choices');
    buttons.append(act('Vote', 'Vote', campaign.voteObstacle(false), false), act(wordsOf(mine()).decree + ' (−' + decree + ' Stability)', 'Decree', campaign.voteObstacle(true), true));
    card.append(title, make('p', 'faint', bill.about), gains, sides, odds, buttons);
    return card;
  }

  function refresh() {
    refreshHome();
    const cards = make('div', 'ambitions');
    cards.append(...campaign.getOpenBills().map(billCard));
    const { laws, hasVoted } = mine();
    const status = make('div', 'status', hasVoted ? wordsOf(mine()).name + ' has dealt with its bill for this season.' : 'Bills left this season: ');
    if (!hasVoted) status.append(make('b', '', 1));
    actions.replaceChildren(...(last ? [result()] : []), cards, ...(cards.children.length ? [] : [make('p', 'faint', 'There are no bills now.')]),
      ...(laws.length ? [make('h3', 'fulfilled', 'Passed'), ...laws.map(({ id, turn }) => make('p', '', campaign.billOf(id).name + ', ' + seasonOf(turn)))] : []), status);
  }

  Object.assign(parts, { peopleLines, peopleNames: namesOf });

  desks['Head of Government'] = (player) => {
    last = null;
    refresh();
    return [dossier(player, [], [home]), panel(wordsOf(mine()).name, actions)];
  };
})();

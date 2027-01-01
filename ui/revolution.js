/*
 * The politics tab: the factions of your nation, how the French Revolution stands, and what has been decided so far.
 * The rules are in game/revolution.js.
 */
(() => {
  const { $, game, make, FACTIONS, factionsOf, yourFaction, causeOf, leaderOfFaction, supportOf, dateOf, nationNamed, rulerOf, REVOLUTION, revolution, moodInWords, decisionsSoFar, questionNamed, showCharacter, showTabs } = window.GAME;

  /** The factions of a nation, yours first. */
  function factions(nation) {
    const list = factionsOf(nation);
    const box = make('ul', 'decided');
    box.append(...list.map((f) => {
      const item = make('li');
      const leader = leaderOfFaction(f);
      const own = yourFaction()?.id === f.id;
      item.append(make('b', '', f.name + (own ? ' (yours)' : '')), make('span', '', 'Support ' + supportOf(f) + ' of ' + FACTIONS.most + '. ' + causeOf(f).name + '.'), make('small', '', leader ? 'Led by ' + (leader === game.you ? 'you' : leader.name) : 'Nobody well known leads it'));
      return item;
    }));
    return [make('h3', '', 'Factions in ' + nation.short), list.length ? box : make('p', 'note', 'None yet.')];
  }

  function fillPolitics() {
    if (!game.debating) return; // built when the tab opens
    const is = revolution();
    const facts = make('dl', 'facts');
    const fact = (name, value) => facts.append(make('dt', '', name), make('dd', '', value));
    fact('France is', REVOLUTION.regimes[is.regime].title);
    fact('Ruler', rulerOf(nationNamed('france')));
    fact('The mood', moodInWords(is.mood));

    const scale = make('div', 'mood');
    scale.setAttribute('role', 'img');
    scale.setAttribute('aria-label', 'The mood of France: ' + is.mood + ', from −' + REVOLUTION.most + ' for the King to ' + REVOLUTION.most + ' for the radicals');
    const mark = make('i');
    mark.style.left = (is.mood + REVOLUTION.most) / (2 * REVOLUTION.most) * 100 + '%';
    scale.append(mark);
    const ends = make('p', 'mood-ends');
    ends.append(make('span', '', 'For the King'), make('span', '', 'For the radicals'));

    const fame = make('p', 'note', 'Napoleon’s fame: ' + is.glory + '. Every command he is given and wins adds to it. From 2, he may reach for power in 1799.');
    const decided = decisionsSoFar().filter(([id]) => questionNamed[id].by !== 'you').reverse().map(([id, option, turn]) => {
      const item = make('li');
      const chosen = questionNamed[id].options?.find((o) => o.id === option);
      item.append(make('b', '', questionNamed[id].title), make('span', '', chosen ? chosen.label : 'It happened.'), make('small', '', dateOf(turn)));
      return item;
    });
    const list = make('ul', 'decided');
    list.append(...decided);
    $('politicsBody').replaceChildren(...factions(game.nation), make('h3', '', 'The French Revolution'), facts, scale, ends, fame, make('h3', '', 'Decided so far'),
      decided.length ? list : make('p', 'note', 'Nothing yet. The Estates General have only just met.'),
      ...(game.nation.id === 'france' ? [] : factions(nationNamed('france'))));
  }

  function showPolitics(open) {
    window.GAME.showActions(false);
    if (open) showCharacter();
    game.debating = open;
    showTabs();
    fillPolitics();
    if (open) $('politics').scrollTop = 0;
  }
  $('tabPolitics').addEventListener('click', () => showPolitics(!game.debating));
  $('btnClosePolitics').addEventListener('click', () => {
    showPolitics(false);
    $('tabPolitics').focus();
  });

  Object.assign(window.GAME, { fillPolitics });
})();

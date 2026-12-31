/*
 * The windows for a man's career: enlisting, deserting, and standing for Quaestor.
 */
(() => {
  const {
    COURT, PEOPLE, $, game, make, onChange, dateOf, openWindow, field, choice, radioList, giveOrder, ACTIONS, mustAnswer,
    enlistName, ranksFor, payerFor, enlist, answerDesertion, becomeSenator, ELECTED, nextElection, candidacyOf, appealOf
  } = window.PHALANX;
  const { service: SERVICE, elections: RULES } = COURT.RULES;

  function enlistNow(c) {
    openWindow(enlistName(c), 'Enlist', (ready) => {
      const ranks = ranksFor(c);
      const says = [make('p', '', (payerFor(c) === c ? c.name + ' pays ' + SERVICE.cost + ' Wealth of his own' : payerFor(c).name + ' pays ' + SERVICE.cost + ' Wealth for ' + c.name + ', who') + (payerFor(c) === c ? ' and' : '') + ' is assigned to a legion by lot. He must travel there on the map before going anywhere else, and then goes wherever it goes for ' + SERVICE.turns / 4 + ' years.')];
      if (ranks.length > 1) {
        says.push(make('p', '', 'He may be:'), radioList(ranks.map((r) => [r, r, '']), (rank) => ready(() => enlist(c, rank))));
      } else says.push(make('p', '', 'He will be ' + ranks[0] + '.'));
      $('actionForm').replaceChildren(...says, make('p', 'note', 'A battle may teach him Command, or kill him. To leave early is to desert, and he can hold no title while he serves.'));
      ready(ranks.length > 1 ? null : () => enlist(c, ranks[0]));
    });
  }

  function run(c) {
    const title = PEOPLE.titleOf(ELECTED.id, c.power);
    openWindow('Run for ' + title, 'Stand for election', (ready) => {
      const standing = candidacyOf(c);
      const bid = choice(Array.from({ length: c.wealth + 1 }, (_, n) => [n, n ? n + ' Wealth' : 'Nothing']));
      const answer = make('p', 'answer', '');
      function show() {
        const more = Number(bid.value);
        const all = (standing?.wealth || 0) + more;
        answer.textContent = 'His appeal: Influence ' + c.influence + ' + Wealth ' + all + ' × ' + RULES.perWealth + ' = ' + appealOf(c, all) + '.' +
          (standing ? ' He is standing already, and can put up more Wealth.' : '');
        ready(!standing || more ? () => giveOrder(c, { kind: 'run', cost: more, office: ELECTED.id }) : null);
      }
      bid.addEventListener('change', show);
      $('actionForm').replaceChildren(
        make('p', '', 'Next election is ' + dateOf(nextElection()) + ' and they are held every ' + RULES.every / 4 + ' years. There can be a max of ' +
          ELECTED.elected + ' ' + title + 's in ' + c.power.short + ' at 1 time. All eligible Senators attempt to run for ' + title + ' if possible.'),
        field('Put up', bid), answer,
        make('p', 'note', 'The ' + ELECTED.elected + ' with the most appeal win. ' + (PEOPLE.gainFor(c, ELECTED.id) ? 'He would gain ' + ELECTED.gain + ' Influence.'
          : 'He has stood as high before, so he would gain no Influence.') + ' Wealth is his own, and is spent either way. A ' + title + ' must stand again to keep the office.'));
      show();
    });
  }

  ACTIONS.push([enlistName, enlistNow, SERVICE.cost, 'enlist'], ['Become a Senator', becomeSenator, 0, 'senator'],
    [(c) => 'Run for ' + PEOPLE.titleOf(ELECTED.id, c.power), run, 0, 'run']);

  const { show, clear } = mustAnswer('desertWindow', () => game.desertion, ({ who }) => {
    $('desertText').textContent = who.name + ' is about to desert! They will lose all Influence, their parents will lose -' + SERVICE.shame +
      ' Influence! Do you wish to continue?';
  }, (question, button) => answerDesertion(button.value === 'yes'));

  onChange(show);

  Object.assign(window.PHALANX, { showDesertion: show, clearDesertion: clear });
})();

/*
 * The windows for a man's career: enlisting, deserting, and standing for office.
 */
(() => {
  const {
    COURT, PEOPLE, $, game, make, onChange, dateOf, openWindow, field, choice, radioList, giveOrder, ACTIONS, mustAnswer,
    enlistName, ranksFor, payerFor, enlist, answerDesertion, becomeSenator, ELECTED, afterwards, termOf, nextElection,
    officesFor, mayRun, mayRunForConsul, candidacyFor, appealOf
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

  /** Stand for one of `offices`, picked from a list if there are several. */
  function stand(c, name, offices) {
    openWindow(name, 'Stand for election', (ready) => {
      let office = offices.length === 1 ? offices[0] : null;
      const facts = make('p', '', '');
      const bid = choice(Array.from({ length: c.wealth + 1 }, (_, n) => [n, n ? n + ' Wealth' : 'Nothing']));
      const answer = make('p', 'answer', '');
      const called = (id) => PEOPLE.titleOf(id, c.power);
      const rules = (id) => ELECTED.find((o) => o.id === id);

      function show() {
        const standing = office && candidacyFor(c, office);
        const more = Number(bid.value);
        const all = (standing?.wealth || 0) + more;
        const years = office && termOf(office) / 4;
        facts.textContent = !office ? 'Choose an office to see when its next election is.'
          : 'Next election is ' + dateOf(nextElection(office, c.power)) + ' and they are held every ' + (years === 1 ? '4 turns' : years + ' years') +
            '. There can be a max of ' + rules(office).elected + ' in ' + c.power.short + ' at 1 time. All eligible Senators attempt to run for ' + called(office) + ' if possible.';
        answer.textContent = 'His appeal: Influence ' + c.influence + ' + Wealth ' + all + ' × ' + RULES.perWealth + ' = ' + appealOf(c, all) + '.' +
          (standing ? ' He is standing already, and can put up more Wealth.' : '');
        ready(office && (!standing || more) ? () => giveOrder(c, { kind: 'run', cost: more, office }) : null);
      }
      const gain = (id) => (PEOPLE.gainFor(c, id) ? '+' + PEOPLE.gainFor(c, id) + ' Influence' : '');
      const list = offices.length > 1 ? [radioList(offices.map((id) => [id, called(id) + '. ' + rules(id).duties, gain(id)]), (id) => {
        office = id;
        show();
      })] : [make('p', '', called(office) + '. ' + rules(office).duties + (gain(office) ? ' ' + gain(office) + '.' : ''))];
      bid.addEventListener('change', show);
      $('actionForm').replaceChildren(...list, facts, field('Put up', bid), answer,
        make('p', 'note', 'Those with the most appeal win, and give up any other title. Wealth is his own, and is spent either way. Only a step up brings Influence.' +
          (offices[0] === 'emperor' ? ' He serves for a year. ' + afterwards(c.power) : '')));
      show();
    });
  }

  const consul = (c) => 'Run for ' + PEOPLE.titleOf('emperor', c.power);

  ACTIONS.push([enlistName, enlistNow, SERVICE.cost, 'enlist'], ['Become a Senator', becomeSenator, 0, 'senator'],
    ['Run for Office', (c) => stand(c, 'Run for Office', officesFor(c)), 0, 'run', mayRun],
    [consul, (c) => stand(c, consul(c), ['emperor']), 0, 'run', mayRunForConsul]);

  const { show, clear } = mustAnswer('desertWindow', () => game.desertion, ({ who }) => {
    $('desertText').textContent = who.name + ' is about to desert! They will lose all Influence, their parents will lose -' + SERVICE.shame +
      ' Influence! Do you wish to continue?';
  }, (question, button) => answerDesertion(button.value === 'yes'));

  onChange(show);

  Object.assign(window.PHALANX, { showDesertion: show, clearDesertion: clear });
})();

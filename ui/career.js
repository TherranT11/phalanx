/*
 * The windows for a man's career: Enlist, and Run for Office.
 */
(() => {
  const {
    COURT, PEOPLE, $, make, dateOf, holderOf, kinNote, openWindow, field, choice, radioList, giveOrder, ACTIONS, enlist,
    ELECTED, nextElection, candidacyOf, appealOf
  } = window.PHALANX;
  const RULES = COURT.RULES.elections;

  function enlistNow(c) {
    openWindow('Enlist', 'Enlist', (ready) => {
      $('actionForm').replaceChildren(
        make('p', '', c.name + ' will be assigned to one of your side’s armies by lot, and must travel there on the map before going anywhere else.'),
        make('p', '', 'He serves until he leaves it, or is given a title.'));
      ready(() => enlist(c));
    });
  }

  function runForOffice(c) {
    openWindow('Run for Office', 'Stand for election', (ready) => {
      const standing = candidacyOf(c);
      let office = standing?.office || null;
      const bid = choice(Array.from({ length: c.wealth + 1 }, (_, n) => [n, n ? n + ' Wealth' : 'Nothing']));
      const answer = make('p', 'answer', '');

      function show() {
        const more = Number(bid.value);
        const appeal = appealOf(c, (standing?.wealth || 0) + more);
        answer.textContent = 'His appeal: Influence ' + c.influence + ' + Wealth ' + ((standing?.wealth || 0) + more) + ' × ' + RULES.perWealth + ' = ' + appeal + '.' +
          (standing ? ' He is standing for ' + PEOPLE.titleOf(office, c.power) + ' already, and can put up more Wealth.' : '');
        ready(office && (!standing || more) ? () => giveOrder(c, { kind: 'run', cost: more, office }) : null);
      }
      const list = radioList(ELECTED.map((o) => {
        const holder = holderOf(o.id, c.power);
        return [o.id, PEOPLE.titleOf(o.id, c.power) + '. ' + (holder ? 'Now ' + holder.name + (holder === c ? kinNote(c) : '') : 'Nobody holds it') + '. ' + o.duties,
          '+' + o.gain + ' Influence', Boolean(standing) && standing.office !== o.id];
      }), (id) => {
        office = id;
        show();
      });
      if (standing) list.querySelector('input:not(:disabled)').checked = true;
      bid.addEventListener('change', show);
      $('actionForm').replaceChildren(
        make('p', '', 'The next elections are in ' + dateOf(nextElection()) + ', and then every ' + RULES.every / 4 + ' years. The ' + RULES.votes +
          ' votes are shared out by appeal, and the most wins. Others will stand as well.'),
        list, field('Put up', bid), answer,
        make('p', 'note', 'Wealth is his own, and is spent whether he wins or not. Winning gives up any other title he holds. Whoever holds an office must stand again to keep it.'));
      show();
    });
  }

  ACTIONS.push(['Enlist', enlistNow, 0, 'enlist'], ['Run for Office', runForOffice, 0, 'run']);
})();

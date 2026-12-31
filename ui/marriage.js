/*
 * The window for Seek to Marry.
 */
(() => {
  const {
    COURT, PEOPLE, $, game, make, person, openWindow, radioList, giveOrder, ACTIONS,
    familyOf, standingOf, brides, bonusFor, rollNeeded
  } = window.PHALANX;
  const RULES = COURT.RULES.marriage;

  const oneDecimal = (n) => String(Math.round(n * 10) / 10);

  function seekToMarry(c) {
    openWindow('Seek to Marry', 'Ask for her hand', (ready) => {
      const women = brides(c);
      if (!women.length) {
        $('actionForm').replaceChildren(make('p', '', 'There is no unmarried woman of ' + RULES.brideAge + ' or older for ' + c.name + ' to ask.'));
        ready(null);
        return;
      }
      let chosen = null;
      const box = make('input', '');
      box.type = 'checkbox';
      box.id = 'dowry';
      box.disabled = c.wealth < RULES.dowry;
      const dowry = make('label', 'role');
      dowry.append(box, make('span', '', 'Offer a Dowry of ' + RULES.dowry + ' Wealth to her family' +
        (box.disabled ? '. ' + c.name + ' has only ' + c.wealth + '.' : '. He has ' + c.wealth)), make('b', '', '+1'));
      const offer = make('div', 'roles');
      offer.append(dowry);
      const odds = make('p', 'answer', '');

      function showOdds() {
        if (!chosen) return;
        const need = rollNeeded(c, chosen, box.checked);
        const bonus = bonusFor(c, chosen, box.checked);
        const above = c.influence > standingOf(chosen);
        odds.textContent = 'Roll 1D' + RULES.dice + (bonus ? ' + ' + bonus : '') + '. ' + c.name + '’s Influence of ' + c.influence + ' is ' +
          (above ? 'above her family’s, for +1.' : 'not above her family’s.') + ' They accept on a roll of ' + need +
          (need < RULES.dice ? ' or more' : '') + ': ' + (RULES.dice + 1 - need) + ' in ' + RULES.dice + '.';
        ready(() => giveOrder(c, { kind: 'marry', cost: box.checked ? RULES.dowry : 0, to: chosen.id }));
      }
      const list = radioList(women.map((o) => {
        const kin = familyOf(o);
        return [o.id, o.name + ', ' + PEOPLE.ageOf(o, game.turn).years + '. ' +
          (kin.length ? 'Family: ' + kin.map((k) => k.name).join(', ') : 'No parents or siblings living'),
        'Influence ' + oneDecimal(standingOf(o))];
      }), (id) => {
        chosen = person(id);
        showOdds();
      });
      list.classList.add('brides');
      box.addEventListener('change', showOdds);
      $('actionForm').replaceChildren(
        make('p', '', 'Her family answers next turn, on a roll of ' + RULES.accept + ' or more. The Influence shown is the average of her, her parents and her siblings.'),
        list, offer, odds);
      ready(null);
    });
  }

  ACTIONS.push(['Seek to Marry', seekToMarry, 0, 'marry']);
})();

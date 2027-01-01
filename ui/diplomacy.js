/*
 * The diplomacy tab, on the left of the map: who is at war, in a coalition, or neutral.
 */
(() => {
  const {
    $, game, make, nations, nationName, rulerOf, headOf, crownOf, wars, enemiesOf, coalitions, membersOf, coalitionOf, relationOf, goodwill, truceOf, dateOf, plain, nameOf, isYours, yourNations, dealWith, treasuryOf, incomeOf, provincesOf, showCharacter, showTabs, flyTo, viewOf
  } = window.GAME;

  const NAMES = { war: 'At War', coalition: 'Coalition', neutral: 'Neutral' };
  const list = (items) => (items.length > 1 ? items.slice(0, -1).join(', ') + ' and ' + items.at(-1) : items[0] || '');
  const names = (them) => list(them.map((n) => n.short));

  /** A nation's name with its colour, leading there on the map. */
  function nationLink(n) {
    const b = make('button', 'link nation-link', n.short);
    b.type = 'button';
    b.style.setProperty('--swatch', n.colour);
    b.addEventListener('click', () => flyTo(viewOf(n), 0.7));
    return b;
  }
  const chip = (kind, text) => make('span', 'chip ' + kind, text || NAMES[kind]);

  function coalition(c) {
    const box = make('section', 'coalition');
    box.append(make('h3', '', c.name));
    for (const n of membersOf(c)) {
      const row = make('div', 'stand');
      row.append(nationLink(n), ...(n === c.head ? [chip('head', 'Head')] : []));
      box.append(row);
    }
    if (membersOf(c).length === 1) box.append(make('p', 'note', 'Nobody else is left in it.'));
    return box;
  }

  function nation(n) {
    const row = make('div', 'stand');
    const text = make('div');
    const foes = enemiesOf(n);
    const facts = [
      foes.length ? 'At war with ' + names(foes) : 'At peace',
      'Treasury ' + treasuryOf(n),
      coalitionOf(n) && coalitionOf(n).name,
      truceOf(game.nation, n) && 'Truce with you until ' + dateOf(truceOf(game.nation, n)).replace(',', ''),
      !provincesOf(n).length && 'Conquered'
    ].filter(Boolean);
    text.append(nationLink(n), make('small', '', rulerOf(n) + (headOf(n) && headOf(n) !== crownOf(n) ? ', led by ' + nameOf(n) : '')), make('small', '', facts.join('. ') + '.'));
    const end = make('div', 'stand-end');
    end.append(chip(relationOf(game.nation, n)), make('small', '', 'Goodwill ' + plain(goodwill(game.nation, n))));
    if (yourNations().length && !isYours(n)) {
      const b = make('button', 'link', 'Deal');
      b.type = 'button';
      b.setAttribute('aria-label', 'Deal with ' + n.short);
      b.addEventListener('click', () => dealWith(n));
      end.append(b);
    }
    row.append(text, end);
    return row;
  }

  function fillDiplomacy() {
    if (!game.dealing) return;
    const { nation: yours } = game;
    const own = coalitionOf(yours);
    const foes = enemiesOf(yours);
    $('dealYours').textContent = nationName(yours) + ' is ' + (foes.length ? 'at war with ' + names(foes) : 'at peace') +
      (own ? ', and ' + (own.head === yours ? 'leads' : 'belongs to') + ' the ' + own.name + '.' : ', and belongs to no coalition.') + ' Its National Treasury holds ' + treasuryOf(yours) + ' Wealth, and takes in ' + incomeOf(yours) + ' a season.';
    $('dealCoalitions').replaceChildren(...coalitions.map(coalition));
    const now = wars();
    $('dealWars').replaceChildren(...(now.length ? now.map((w) => {
      const p = make('p');
      p.append(make('b', '', w.name[0].toUpperCase() + w.name.slice(1)), make('small', '', names(w.a) + ' against ' + names(w.b)), ...(w.war.score ? [make('small', '', (w.war.score > 0 ? w.a : w.b)[0].short + ' is ahead by ' + Math.abs(w.war.score))] : []));
      return p;
    }) : [make('p', 'note', 'Europe is at peace.')]));
    const order = ['war', 'coalition', 'neutral'];
    $('dealNations').replaceChildren(...nations.filter((n) => n !== yours)
      .sort((a, b) => order.indexOf(relationOf(yours, a)) - order.indexOf(relationOf(yours, b)) || a.short.localeCompare(b.short)).map(nation));
  }

  function showDiplomacy(open) {
    if (open) showCharacter(); // which closes the other tabs
    game.dealing = open;
    showTabs();
    fillDiplomacy();
    if (open) $('diplomacy').scrollTop = 0;
  }
  $('tabDiplomacy').addEventListener('click', () => {
    window.GAME.showActions(false);
    showDiplomacy(!game.dealing);
  });
  $('btnCloseDiplomacy').addEventListener('click', () => {
    showDiplomacy(false);
    $('tabDiplomacy').focus();
  });

  // The politics tab is empty so far
  function showPolitics(open) {
    window.GAME.showActions(false);
    if (open) showCharacter();
    game.debating = open;
    showTabs();
  }
  $('tabPolitics').addEventListener('click', () => showPolitics(!game.debating));
  $('btnClosePolitics').addEventListener('click', () => {
    showPolitics(false);
    $('tabPolitics').focus();
  });

  Object.assign(window.GAME, { fillDiplomacy });
})();

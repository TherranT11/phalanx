/*
 * What a ruler can do about other nations, in the actions tab. The rules are in game/rulers.js.
 */
(() => {
  const {
    game, act, nations, nationNamed, influenceOf, goodwill, relationOf, truceOf, dateOf, coalitions, coalitionOf, wars, sideIn, warBetween, whyNotIn, names, atWar, yourNations, nameOf,
    dealChance, whyNoGift, whyNoWar, aidFor, canTreat, peaceBonus, bonusOf, askable, concedable, termsInWords, ledBy, callable, plain, hasRun, treasuryOf, budgetOf, DEALS, make, para, doer, chooser, action, row, addExtra, fillActions, showActions, returning
  } = window.GAME;

  const STANDS = { war: 'At war', coalition: 'In your coalition', neutral: 'Neutral' };
  const chosen = { by: null, to: null, terms: 'keep', province: '', gift: '' }; // kept while you look around
  const odds = (by, to, bonus) => make('span', '', 'Chance ' + dealChance(by, to, bonus) + '%');
  const why = (text) => para(text, 'why');

  function keep(box, value, change) {
    box.value = value;
    box.addEventListener('change', () => {
      change(box.value);
      fillActions();
    });
    return box;
  }

  function peace(by, to) {
    const about = 'End the war, with a truce of a year. Battles won and provinces taken make it easier, and harsh terms harder.';
    if (!canTreat(by, to)) return action('Offer Peace', about, why('Only whoever leads a side can speak for it. Talk to ' + names([nationNamed(warBetween(by, to)[sideIn(warBetween(by, to), to)][0])]) + '.'));
    const lands = askable(by, to);
    const gifts = concedable(by, to);
    if (!lands.some((v) => v.name === chosen.province)) chosen.province = lands.length ? lands[0].name : '';
    if (!gifts.some((v) => v.name === chosen.gift)) chosen.gift = gifts.length ? gifts[0].name : '';
    if ((chosen.terms === 'province' && !lands.length) || (chosen.terms === 'concede' && !gifts.length)) chosen.terms = 'keep';
    const terms = { kind: chosen.terms, province: chosen.terms === 'concede' ? chosen.gift : chosen.province };
    const kinds = [['keep', 'Status Quo'], ...(gifts.length ? [['concede', 'Offer Territorial Concession']] : []), ['back', 'Give it all back'], ['wealth', 'Demand ' + DEALS.peace.wealth + ' Wealth'], ...(lands.length ? [['province', 'Demand a province']] : [])];
    const parts = [['Goodwill', goodwill(by, to)], ...peaceBonus(by, to, terms)].filter(([, n]) => n);
    return action('Offer Peace', about,
      keep(chooser('Terms', [['Terms', kinds]]), chosen.terms, (v) => { chosen.terms = v; }),
      chosen.terms === 'province' && keep(chooser('Province', [['Nearest to you first', lands.map((v) => [v.name, v.name])]]), chosen.province, (v) => { chosen.province = v; }),
      chosen.terms === 'concede' && keep(chooser('Province to give', [['Beside their land', gifts.map((v) => [v.name, v.name])]]), chosen.gift, (v) => { chosen.gift = v; }),
      returning(by, to).length > 0 && para('Goes back whatever you agree, as no border joins it to whoever holds it: ' + returning(by, to).map((v) => v.name).join(', ') + '.', 'note'),
      !lands.length && para('None of their provinces borders your land, so you can demand none.', 'note'),
      !gifts.length && para('None of your provinces lies beside their land, so you have none to offer.', 'note'),
      para(termsInWords(terms, by) + (parts.length ? ' On your roll: ' + parts.map(([name, n]) => name + ' ' + plain(n)).join(', ') + '.' : '')),
      hasRun('peace', by, to) ? why('Once a season is enough.') : row(odds(by, to, bonusOf(by, to, terms)), doer('Offer Peace', 0, () => act('peace', by, to, terms))));
  }

  function war(by, to) {
    const { declared, friends } = DEALS.war;
    const { come } = aidFor(to, by);
    return action('Declare War', 'It begins when the season ends. It costs ' + Math.abs(declared) + ' Goodwill with them and ' + Math.abs(friends) + ' with each of their friends. Unrest rises by 1 at your capital now, and after every year of war.',
      whyNoWar(by, to) ? null : para(come.length ? names(come) + ' would come to their aid.' : 'Nobody is bound to come to their aid.'),
      whyNoWar(by, to) ? why(whyNoWar(by, to)) : row(make('span', '', to.short), doer('Declare War', 0, () => act('declare', by, to))));
  }

  function coalition(by, to) {
    const own = coalitionOf(by);
    const led = ledBy(by);
    if (led) {
      const calls = wars().filter((w) => sideIn(w.war, by)).map((w) => ({ ...w, able: callable(by, w.war) })).filter((w) => w.able.length);
      return action('Coalition', 'You lead the ' + led.name + '. If a member is attacked, the others go to war for it. If you want them in a war of yours, call them.',
        coalitionOf(to) === led ? row(make('span', '', to.short), doer('Expel', 0, () => act('expel', by, to)))
          : whyNotIn(led, to) ? why(whyNotIn(led, to)) : hasRun('invite', by, to) ? why(to.short + ' has given its answer for this season.') : row(odds(by, to), doer('Invite ' + to.short, 0, () => act('invite', by, to))),
        ...calls.map((w) => (game.life.ran.includes('call' + w.war.id) ? why('You have called them to ' + w.name + ' this season.')
          : row(make('span', '', names(w.able)), doer('Call to War', 0, () => act('call', by, w.war.id))))));
    }
    if (own) return action('Coalition', 'You belong to the ' + own.name + ', led by ' + own.head.short + '. Leaving costs ' + Math.abs(DEALS.leave) + ' Goodwill with every member.', row(make('span', '', own.name), doer('Leave', 0, () => act('quit', by))));
    return action('Coalition', 'If you are attacked, the members of your coalition come to your aid, and you to theirs.',
      ...coalitions.map((c) => (whyNotIn(c, by) || hasRun('enlist', by, c.head) ? why(c.name + ': ' + (whyNotIn(c, by) || 'they have given their answer for this season.'))
        : row(make('span', '', c.name + ', ' + dealChance(by, c.head) + '%'), doer('Ask to Join', 0, () => act('enlist', by, c))))));
  }

  function rule() {
    const yours = yourNations();
    if (!yours.length) return [];
    if (!yours.includes(chosen.by)) chosen.by = yours.includes(game.nation) ? game.nation : yours[0];
    const { by } = chosen;
    const others = nations.filter((n) => n !== by).sort((a, b) => a.short.localeCompare(b.short));
    if (!others.includes(chosen.to)) chosen.to = others.find((n) => atWar(n, by)) || others[0];
    const { to } = chosen;
    const groups = ['war', 'coalition', 'neutral'].map((kind) => [STANDS[kind], others.filter((n) => relationOf(by, n) === kind).map((n) => [n.id, n.short])]);
    const gift = (what, title, about, button, cost) => action(title, about, whyNoGift(what, by, to) ? why(whyNoGift(what, by, to)) : row(what === 'envoy' ? odds(by, to) : make('span', '', 'Certain'), doer(button, cost, () => act(what, by, to))));
    return [
      action('Foreign Affairs', 'Choose a nation to deal with. Your 1D6 + Influence + Goodwill is set against their 1D6 + Influence, and a tie goes to you.',
        yours.length > 1 && keep(chooser('For', [['You speak for', yours.map((n) => [n.id, n.short])]]), by.id, (id) => { chosen.by = nationNamed(id); }),
        keep(chooser('Nation', groups), to.id, (id) => { chosen.to = nationNamed(id); }),
        para('Your National Treasury holds ' + treasuryOf(by) + ' Wealth, ' + budgetOf(by) + '.'),
        para(nameOf(to) + ', Influence ' + influenceOf(to) + '. Treasury ' + treasuryOf(to) + '. Goodwill ' + plain(goodwill(by, to)) + '. ' + STANDS[relationOf(by, to)] + '.' + (truceOf(by, to) ? ' Truce until ' + dateOf(truceOf(by, to)).replace(',', '') + '.' : ''))),
      gift('envoy', 'Send an Envoy', 'For +1 Goodwill, if they are well received.', 'Send Envoy', 0),
      gift('subsidy', 'Pay a Subsidy', DEALS.subsidy + ' Wealth from your National Treasury to theirs, for +1 Goodwill.', 'Pay ' + DEALS.subsidy + ' Wealth', 0),
      atWar(by, to) ? peace(by, to) : war(by, to),
      coalition(by, to)
    ];
  }
  addExtra(rule);

  /** Open the tab to deal with a nation. */
  function dealWith(nation) {
    chosen.to = nation;
    showActions(true);
    document.querySelector('#actionList select[aria-label="Nation"]').closest('section').scrollIntoView();
  }

  Object.assign(window.GAME, { dealWith });
})();

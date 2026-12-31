/*
 * Windows for governors and the Praefectus Aerarii, and the Treasury page.
 */
(() => {
  const {
    COURT, PEOPLE, CAMPAIGN, $, game, make, onChange, openWindow, field, choice, ACTIONS, giveOrder, provincesOf, provinceNamed,
    farmsOf, governorOf, taxOf, roomForWork, nextRequest, answerRequest, rulersOf, isTaxed, roleOf, lineEnded, successors, become, canBeTaxed
  } = window.PHALANX;

  const { RULES } = COURT;

  /** A list to pick one from, each with its effect. `pick` is told the value chosen. */
  function radioList(rows, pick) {
    const list = make('div', 'roles');
    for (const [value, text, effect, off] of rows) {
      const row = make('label', 'role' + (off ? ' off' : ''));
      const radio = make('input', '');
      radio.type = 'radio';
      radio.name = 'choice';
      radio.disabled = Boolean(off);
      radio.addEventListener('change', () => pick(value));
      row.append(radio, make('span', '', text), make('b', '', effect));
      list.append(row);
    }
    return list;
  }

  /**
   * The window for work in a province. A governor has only their own; an officer of the
   * Republic picks one first. `fill(v, show)` is called with it, to show its contents.
   */
  function forProvince(c, name, button, fill) {
    openWindow(c.province ? name + ' ' + c.province.name : name, button, (ready) => {
      if (c.province) {
        fill(c.province, (...contents) => $('actionForm').replaceChildren(...contents), ready);
        return;
      }
      const which = choice(provincesOf(c.power).map((v) => [v.name, v.name + ': tax ' + taxOf(v) + ', Unrest ' + v.unrest + ', treasury ' + v.treasury]));
      const rest = make('div', '');
      const refill = () => fill(provinceNamed(which.value), (...contents) => rest.replaceChildren(...contents), ready);
      which.addEventListener('change', refill);
      $('actionForm').replaceChildren(field('Province', which), rest);
      refill();
    });
  }

  function tax(c) {
    forProvince(c, 'Tax', 'Collect taxes', (v, show, ready) => {
      const amount = taxOf(v);
      if (!amount || isTaxed(v.name)) {
        show(make('p', '', amount ? v.name + ' is already being taxed this turn.' : v.name + (canBeTaxed(v) ? '' : ' was laid waste by raiders, and') + ' would yield nothing now. Unrest there is ' + v.unrest + '.'));
        ready(null);
        return;
      }
      let skim = 0;
      const rows = [[0, 'Take nothing', '']];
      for (let n = 1; n <= Math.min(RULES.mostSkimmed, amount); n++) rows.push([n, 'Skim ' + n, '+' + n + ' Wealth for ' + c.name]);
      const list = radioList(rows, (n) => { skim = n; });
      list.querySelector('input').checked = true;
      show(
        make('p', '', amount + ' Wealth in taxation recovered. Skim some of it?'), list,
        make('p', 'note', 'The rest goes to the treasury of ' + v.name + '. Taxing raises its Unrest by ' + RULES.taxUnrest + '.'));
      ready(() => giveOrder(c, { kind: 'tax', cost: 0, province: v.name, amount, skim }));
    });
  }

  function develop(c) {
    forProvince(c, 'Develop', 'Build', (v, show, ready) => {
      const rows = Object.entries(RULES.works).map(([work, { name, cost, effect }]) => {
        const full = roomForWork(v, work) <= 0;
        return [work, name[0].toUpperCase() + name.slice(1) + ': ' + effect,
          full ? 'No room for more' : cost + ' Wealth', full || v.treasury < cost];
      });
      show(
        make('p', '', 'Paid for by the province. Its treasury holds ' + v.treasury + ' Wealth.'),
        radioList(rows, (work) => ready(() => giveOrder(c, {
          kind: 'develop', cost: RULES.works[work].cost, province: v.name, work
        }))));
      ready(null);
    });
  }

  function remit(c) {
    openWindow('Remit', PEOPLE.HAS_GOVERNORS ? 'Send requests' : 'Bring it in', (ready) => {
      const list = make('div', 'roles');
      const boxes = provincesOf(c.power).filter((v) => !PEOPLE.HAS_GOVERNORS || governorOf(v)).map((v) => {
        const row = make('label', 'role');
        const box = make('input', '');
        box.type = 'checkbox';
        box.value = v.name;
        row.append(box, make('span', '', v.name + (governorOf(v) ? ', under ' + governorOf(v).name : '')), make('b', '', v.treasury + ' Wealth'));
        list.append(row);
        return box;
      });
      const chosen = () => boxes.filter((b) => b.checked).map((b) => b.value);
      list.addEventListener('change', () => {
        const names = chosen();
        for (const b of boxes) b.disabled = !b.checked && names.length >= RULES.mostRemitted;
        ready(names.length ? () => giveOrder(c, { kind: 'remit', cost: 0, provinces: chosen() }) : null);
      });
      $('actionForm').replaceChildren(
        make('p', '', PEOPLE.HAS_GOVERNORS
          ? 'Ask up to ' + RULES.mostRemitted + ' governors to send taxes to the ' + CAMPAIGN.words.treasury + '. Each decides how much.'
          : 'Bring everything held by up to ' + RULES.mostRemitted + ' provinces to the ' + CAMPAIGN.words.treasury + '.'), list);
      ready(null);
    });
  }

  ACTIONS.push(
    ['Tax', tax, 0, 'tax'],
    ['Develop', develop, 0, 'develop'],
    ['Remit', remit, 0, 'remit']);

  // --- Questions that must be answered -------------------------------------------

  /**
   * A dialog that asks one question at a time, once any marching is over, and cannot
   * be dismissed. `next` gives the question or null, `fill` shows it, and `answer` is
   * told the question and the button pressed.
   */
  function mustAnswer(id, next, fill, answer) {
    const dialog = $(id);
    let asked = null; // the question now showing
    let waiting = 0;

    function show() {
      window.clearTimeout(waiting);
      const question = game.screen === 'campaign' && !game.battle ? next() : null;
      if (!question) {
        asked = null;
        if (dialog.open) dialog.close();
        return;
      }
      if (game.marching) {
        waiting = window.setTimeout(show, 60);
        return;
      }
      if (question === asked && dialog.open) return;
      asked = question;
      fill(question);
      if (!dialog.open) dialog.showModal();
    }

    function clear() {
      asked = null;
      window.clearTimeout(waiting);
      if (dialog.open) dialog.close();
    }

    dialog.addEventListener('submit', (e) => {
      e.preventDefault();
      if (asked) answer(asked, e.submitter);
    });
    // Escape does not dismiss it. If the browser closes it anyway, reopen it.
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dialog.open) e.preventDefault(); });
    dialog.addEventListener('close', () => { if (asked) show(); });
    return { show, clear };
  }

  // A governor answers the Praefectus Aerarii
  const { show: showRequest, clear: clearRequest } = mustAnswer('requestWindow', nextRequest, (request) => {
    const v = provinceNamed(request.province);
    const from = game.characters.find((c) => c.id === request.from);
    $('requestText').textContent = governorOf(v).name + ', ' + (from ? from.name : 'the ' + PEOPLE.titleOf('aerarii', game.player)) +
      ' asks ' + v.name + ' to send taxes to the ' + CAMPAIGN.words.treasury + '. Your treasury holds ' + v.treasury + ' Wealth. How much will you send?';
    const amounts = choice(Array.from({ length: v.treasury + 1 }, (_, n) => [n, n ? n + ' Wealth' : 'Nothing']), v.treasury);
    amounts.id = 'requestAmount';
    $('requestForm').replaceChildren(field('Send', amounts));
  }, (request) => answerRequest(request, Number($('requestAmount').value)));

  onChange(showRequest);

  // --- When your line has ended -------------------------------------------------------

  const { show: showLineEnded, clear: clearLineEnded } = mustAnswer('lineWindow', lineEnded, () => {
    const who = choice(successors().map((c) => [c.id, c.name + ', ' + (roleOf(c) || 'no title') + ', ' + PEOPLE.ageOf(c, game.turn).years]));
    who.id = 'lineChoice';
    $('lineForm').replaceChildren(field('Become', who));
  }, () => become($('lineChoice').value));

  onChange(showLineEnded);

  // --- The Treasury page -------------------------------------------------------

  function fillTreasuryPage() {
    const { player } = game;
    const table = make('table', 'roster');
    const row = (cells, tag) => {
      const tr = make('tr', '');
      tr.append(...cells.map((text) => make(tag, '', text)));
      table.append(tr);
    };
    const governors = PEOPLE.HAS_GOVERNORS;
    row(['Province', ...(governors ? ['Governor'] : []), 'Treasury', 'Tax now', 'Unrest', 'Farms', 'Estates', 'Monuments'], 'th');
    for (const v of provincesOf(player)) {
      row([v.name, ...(governors ? [governorOf(v)?.name || 'None'] : []), v.treasury, taxOf(v), v.unrest, farmsOf(v).length, v.estates, v.monuments], 'td');
    }
    const called = (id) => PEOPLE.titleOf(id, player);
    $('treasuryPage').replaceChildren(
      make('p', 'sum display', game.treasury[player.id] + ' Wealth'),
      make('p', '', governors
        ? 'Governors tax their provinces into the treasuries below. It comes here only when the ' + called('aerarii') + ' asks them to Remit it.'
        : 'The ' + called('aerarii') + ' and the ' + called('censor') + ' tax the provinces into the treasuries below, and the ' + called('aedile') +
          ' builds with what is there. It comes here when the ' + called('aerarii') + ' Remits it.'),
      make('p', '', (rulersOf(player).map((c) => c.name).join(' and ') || 'The ' + CAMPAIGN.words.ruler) +
        ' can spend it on ' + (governors ? 'Donatives and ' : '') + 'Raise Legions. Whoever commands an army can Train Cohorts.'),
      table);
  }

  Object.assign(window.PHALANX, { fillTreasuryPage, radioList, mustAnswer, showRequest, clearRequest, showLineEnded, clearLineEnded });
})();

/*
 * Windows for governors and the Praefectus Aerarii, and the Treasury page.
 */
(() => {
  const {
    COURT, PEOPLE, CAMPAIGN, $, game, make, onChange, openWindow, field, choice, ACTIONS, giveOrder, provincesOf, provinceNamed,
    farmsOf, governorOf, taxOf, roomForWork, nextRequest, answerRequest, rulerOf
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

  function tax(c) {
    const v = c.province;
    const amount = taxOf(v);
    openWindow('Tax ' + v.name, 'Collect taxes', (ready) => {
      if (!amount) {
        $('actionForm').replaceChildren(make('p', '', v.name + ' would yield nothing now. Unrest there is ' + v.unrest + '.'));
        ready(null);
        return;
      }
      let skim = 0;
      const rows = [[0, 'Take nothing', '']];
      for (let n = 1; n <= Math.min(RULES.mostSkimmed, amount); n++) rows.push([n, 'Skim ' + n, '+' + n + ' Wealth for ' + c.name]);
      const list = radioList(rows, (n) => { skim = n; });
      list.querySelector('input').checked = true;
      $('actionForm').replaceChildren(
        make('p', '', amount + ' Wealth in taxation recovered. Skim some of it?'), list,
        make('p', 'note', 'The rest goes to the treasury of ' + v.name + '. Taxing raises its Unrest by ' + RULES.taxUnrest + '.'));
      ready(() => giveOrder(c, { kind: 'tax', cost: 0, province: v.name, amount, skim }));
    });
  }

  function develop(c) {
    const v = c.province;
    openWindow('Develop ' + v.name, 'Build', (ready) => {
      const rows = Object.entries(RULES.works).map(([work, { name, cost, effect }]) => {
        const full = roomForWork(v, work) <= 0;
        return [work, name[0].toUpperCase() + name.slice(1) + ': ' + effect,
          full ? 'No room for more' : cost + ' Wealth', full || v.treasury < cost];
      });
      $('actionForm').replaceChildren(
        make('p', '', 'Paid for by the province. Its treasury holds ' + v.treasury + ' Wealth.'),
        radioList(rows, (work) => ready(() => giveOrder(c, {
          kind: 'develop', cost: RULES.works[work].cost, province: v.name, work
        }))));
      ready(null);
    });
  }

  function remit(c) {
    openWindow('Remit', 'Send requests', (ready) => {
      const list = make('div', 'roles');
      const boxes = provincesOf(c.power).filter(governorOf).map((v) => {
        const row = make('label', 'role');
        const box = make('input', '');
        box.type = 'checkbox';
        box.value = v.name;
        row.append(box, make('span', '', v.name + ', under ' + governorOf(v).name), make('b', '', v.treasury + ' Wealth'));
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
        make('p', '', 'Ask up to ' + RULES.mostRemitted + ' governors to send taxes to the ' + CAMPAIGN.words.treasury + '. Each decides how much.'), list);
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

  // --- The Treasury page -------------------------------------------------------

  function fillTreasuryPage() {
    const { player } = game;
    const table = make('table', 'roster');
    const row = (cells, tag) => {
      const tr = make('tr', '');
      tr.append(...cells.map((text) => make(tag, '', text)));
      table.append(tr);
    };
    row(['Province', 'Governor', 'Treasury', 'Tax now', 'Unrest', 'Farms', 'Estates', 'Monuments'], 'th');
    for (const v of provincesOf(player)) {
      row([v.name, governorOf(v)?.name || 'None', v.treasury, taxOf(v), v.unrest, farmsOf(v).length, v.estates, v.monuments], 'td');
    }
    $('treasuryPage').replaceChildren(
      make('p', 'sum display', game.treasury[player.id] + ' Wealth'),
      make('p', '', 'Governors tax their provinces into the treasuries below. It comes here only when the ' + PEOPLE.titleOf('aerarii', game.player) + ' asks them to Remit it.'),
      make('p', '', (rulerOf(player)?.name || 'The ' + CAMPAIGN.words.ruler) + ' can spend it on Donatives, Raise Legions and Train Army. ' + PEOPLE.titleOf('legate', game.player) + 's and the ' + PEOPLE.titleOf('magister', game.player) + ' can also Train Army.'),
      table);
  }

  Object.assign(window.PHALANX, { fillTreasuryPage, radioList, mustAnswer, showRequest, clearRequest });
})();

/*
 * The Diplomacy page, and the window in which a governor hears a people that asks to
 * settle.
 */
(() => {
  const {
    DIPLOMACY, TRIBES, CAMPAIGN, $, game, make, onChange, changed, dateOf, levelOf, rulerOfTribe, payFor, nextRequest, roleOf, lineEnded,
    nextPetition, answerPetition, petitioners, mustAnswer, rivalOf, nearTo, textButton: button,
    relationBadge: badge, termsWith, openEnvoy, conflicts, openWars
  } = window.PHALANX;

  const { LEVELS, WAR, RAIDS, AGGRESSIVE, CONCILIATORY, ALLIED, RULES } = DIPLOMACY;

  // --- The page -------------------------------------------------------------------

  // Only a people that has settled can be Allied
  const FRIENDLY = CAMPAIGN.settling ? 'Conciliatory / Allied' : 'Conciliatory';
  const FILTERS = [
    ['all', () => 'All (' + TRIBES.length + ')', () => true],
    ['near', () => 'Neighbors only', (t) => isNear(t)],
    ['hostile', () => 'Hostile', (t) => levelOf(t, game.player) <= AGGRESSIVE],
    ['friendly', () => FRIENDLY, (t) => levelOf(t, game.player) >= CONCILIATORY],
    ['rival', () => rivalOf().adjective + ' threats', (t) => levelOf(t, rivalOf()) <= AGGRESSIVE]
  ];
  $('settlingNote').hidden = !CAMPAIGN.settling;

  let filter = 'all';
  let onlyLevel = null; // chosen in the key, in place of a filter

  const isNear = (t) => nearTo(t).length > 0;

  function fillCounts() {
    const count = (test) => TRIBES.filter((t) => test(levelOf(t, game.player), t)).length;
    $('diplomacyCounts').replaceChildren(...[
      [WAR, 'At War', count((l) => l === WAR), 'Their hosts march on you'],
      [RAIDS, 'Open Raids', count((l) => l === RAIDS), 'Rolling 1D6 for Unrest'],
      [CONCILIATORY, FRIENDLY, count((l) => l >= CONCILIATORY), CAMPAIGN.settling ? 'Open to ' + CAMPAIGN.words.pacts + ' pacts' : 'They leave you in peace'],
      [AGGRESSIVE, 'Hostile Neighbors', count((l, t) => l <= AGGRESSIVE && isNear(t)), 'War, raids or Aggressive']
    ].map(([level, label, n, note]) => {
      const card = make('div', 'count');
      card.style.setProperty('--tone', LEVELS[level].colour);
      card.append(make('h3', '', label), make('b', '', String(n)), make('span', '', note));
      return card;
    }));
  }

  /** Wars and raids the year's events have brought, and what a Consul can do about them. */
  function fillConflicts() {
    const list = [...openWars(), ...conflicts()];
    $('conflicts').hidden = !list.length;
    const header = make('header', '');
    header.append(make('h2', '', 'Ongoing Conflict'));
    $('conflicts').replaceChildren(header, ...list.map(({ title, kind, text, actions }) => {
      const row = make('div', 'conflict');
      const words = make('div', '');
      const name = make('h3', '', title);
      name.append(make('small', '', kind));
      words.append(name, make('p', '', text));
      row.append(words);
      for (const { label, problem, act } of actions) {
        const el = button('small', label, act);
        el.disabled = Boolean(problem);
        el.title = problem || '';
        if (problem) words.append(make('p', 'why', label + ': ' + problem));
        row.append(el);
      }
      return row;
    }));
  }

  function fillFilters() {
    $('peopleFilters').replaceChildren(...FILTERS.map(([id, label]) => {
      const el = button('', label(), () => {
        filter = id;
        onlyLevel = null;
        fillDiplomacyPage();
      });
      el.setAttribute('aria-pressed', String(onlyLevel === null && filter === id));
      return el;
    }));
  }

  function fillKey() {
    $('levelKey').replaceChildren(...LEVELS.filter((l, i) => CAMPAIGN.settling || i !== ALLIED).map(({ effect }, i) => {
      const el = button('', '', () => {
        onlyLevel = onlyLevel === i ? null : i;
        fillDiplomacyPage();
      });
      el.setAttribute('aria-pressed', String(onlyLevel === i));
      el.append(badge(i), make('span', '', effect));
      return el;
    }));
    $('btnClearLevel').hidden = onlyLevel === null;
  }

  function fillRows() {
    const sought = $('peopleSearch').value.trim().toLowerCase();
    const [, , wanted] = FILTERS.find(([id]) => id === filter);
    const shown = TRIBES
      .filter((t) => (onlyLevel === null ? wanted(t) : levelOf(t, game.player) === onlyLevel))
      .filter((t) => [t.name, rulerOfTribe(t)?.name, ...nearTo(t)].join(' ').toLowerCase().includes(sought))
      .sort((a, b) => levelOf(a, game.player) - levelOf(b, game.player) || isNear(b) - isNear(a));
    $('peopleShown').textContent = 'Known peoples (' + shown.length + ' of ' + TRIBES.length + ')';
    $('peopleRows').replaceChildren(...shown.map((t) => {
      const level = levelOf(t, game.player);
      const tr = make('tr', isNear(t) ? '' : 'distant');
      if (level <= RAIDS) tr.style.setProperty('--tone', LEVELS[level].colour);
      const name = make('td', 'people', t.name);
      const terms = termsWith(t);
      if (terms) name.append(make('small', '', terms));
      const cells = [name, make('td', '', rulerOfTribe(t)?.name || 'None'), make('td', '', nearTo(t).join(', ') || 'None')];
      for (const content of [badge(level), badge(levelOf(t, rivalOf())), button('small', 'Envoy', () => {})]) {
        const td = make('td', '');
        td.append(content);
        cells.push(td);
      }
      tr.append(...cells);
      tr.addEventListener('click', () => openEnvoy(t)); // the button's clicks arrive here too
      return tr;
    }));
    if (!shown.length) {
      const td = make('td', 'none', 'No peoples match.');
      td.colSpan = 6;
      const tr = make('tr', '');
      tr.append(td);
      $('peopleRows').append(tr);
    }
  }

  /** The log, with each people's name in bold. */
  function fillLog() {
    const names = new RegExp('(' + TRIBES.map((t) => t.name).join('|') + ')');
    $('diplomacyLog').replaceChildren(...game.diplomacyLog.map(({ turn, text, tone }) => {
      const li = make('li', tone);
      li.append(make('time', '', dateOf(turn).replace(/ (AD|BC)$/, '')));
      text.split(names).forEach((bit, i) => li.append(i % 2 ? make('strong', '', bit) : bit));
      return li;
    }));
  }

  function fillDiplomacyPage() {
    $('withRival').textContent = 'With ' + rivalOf().short;
    $('diplomacySubtitle').textContent = 'External peoples, frontier posture and ' + (CAMPAIGN.words.pacts || 'treaty') + ' relations';
    fillCounts();
    fillConflicts();
    fillFilters();
    fillKey();
    fillRows();
    fillLog();
  }

  $('peopleSearch').addEventListener('input', fillRows);
  $('btnClearLevel').addEventListener('click', () => {
    onlyLevel = null;
    fillDiplomacyPage();
  });
  $('btnClearLog').addEventListener('click', () => {
    game.diplomacyLog = [];
    changed();
  });

  const { show, clear } = mustAnswer('petitionWindow', () => (nextRequest() || lineEnded() ? null : nextPetition()), (petition) => {
    const { people, v, ruler, steward } = petitioners(petition);
    $('petitionTitle').textContent = 'The ' + people.name + ' ask to settle';
    $('petitionText').textContent = (steward.office === 'governor' ? 'Governor' : roleOf(steward)) + ' ' + steward.name + ': ' + ruler.name + ', ' + ruler.title + ', has asked to migrate into ' + v.name + '.';
    $('petitionNote').textContent = 'If you agree, relations become ' + LEVELS[CONCILIATORY + 1].name + ', you gain ' +
      RULES.cards.length + ' strong battle cards and their host fights for you, for ' + payFor(people) + ' Wealth a year. Up to ' + RULES.settlers + ' young people of both nations will appear in ' + v.capital.name + '.';
  }, (petition, button) => answerPetition(petition, button.value === 'yes'));

  onChange(show);

  Object.assign(window.PHALANX, {
    fillDiplomacyPage, showPetition: show, clearPetition: clear
  });
})();

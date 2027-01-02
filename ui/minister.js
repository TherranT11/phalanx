/*
 * The desk of the Armaments Minister: where they divide the industry of their nation between kinds
 * of production, and the directives that they can give.
 */
(() => {
  const { CONTENT, armies, sheetOf, campaign, desks, parts } = window.GAME;
  const { make, button, row, plural, panel, dossier, changeText, projectLines } = parts;
  const { state, mine, yearOf, seasonOf, getPoints } = campaign;

  let draft = null; // how production is divided here, before it is committed
  let draftTurn = -1; // the season that was for

  const sum = (points) => points.reduce((a, b) => a + b, 0);

  // Small pictures, drawn in a square of 24 by 24
  const ICONS = {
    industry: '<path d="M3 21V9l6 4V9l6 4V3h5v18z"/>',
    resources: '<path d="M8 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9zM18 11c2 3 3.5 4 3.5 6.5a3.5 3.5 0 0 1-7 0c0-2.5 1.5-3.5 3.5-6.5z"/>',
    manpower: '<circle cx="12" cy="6" r="3.5"/><circle cx="4.5" cy="8" r="2.5"/><circle cx="19.5" cy="8" r="2.5"/><path d="M7 21v-7q0-3 5-3t5 3v7zM1 19v-5q0-2 4.5-2v7zM23 19v-5q0-2-4.5-2v7z"/>',
    kinds: [
      '<path d="M4 2l8 8 8-8 2 2-8 8 6 6 2 0 0 3-3 0 0-1-7-6-7 6 0 1-3 0 0-3 2 0 6-6-8-8z"/>',
      '<path d="M3 12q-3-9 2-9h14q5 0 2 9zM1 13h22v3H1z"/><circle cx="6" cy="18.5" r="3.5"/><circle cx="18" cy="18.5" r="3.5"/>',
      '<path d="M11 2h2l1 6 9 4v2l-9-1-1 5 3 2v2l-4-1-4 1v-2l3-2-1-5-9 1v-2l9-4z"/>',
      '<path fill-rule="evenodd" d="M10 1h4l.6 3 2.5 1 2.6-1.7 2.8 2.800L20.8 8.600l1 2.5 3 .9-3 2.9-1 2.5 1.7 2.6-2.8 2.8-2.6-1.7-2.5 1-.6 3h-4l-.6-3-2.5-1-2.6 1.7-2.8-2.8 1.7-2.6-1-2.5-3-.9 3-2.9 1-2.5L1.5 6.100l2.8-2.800L6.9 5l2.5-1zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
      '<path d="M1 3h4l1 3h16l-3 9H8L4 5H1zM8 17h11v1H8z"/><circle cx="9.5" cy="20.5" r="2"/><circle cx="17.5" cy="20.5" r="2"/>',
      '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 3a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 2v7l5 3 1-2-4-2V6z"/>',
      '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 4l2 5 5 0-4 3 2 6-5-4-5 4 2-6-4-3 5 0z"/>',
      '<path d="M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM7 7v3h10V7zM10.5 12v6h3v-6z" fill-rule="evenodd"/>',
      '<path d="M2 15h20l-3 6H5zM6 14V9h3V5h3V2h2v3h2v4h3v5z"/>'
    ],
    favor: '<path d="M12 2l3 6.500 7 .9-5.200 4.900 1.400 7.200L12 18l-6.200 3.500 1.400-7.200L2 9.400l7-.9z"/>',
    padlock: '<path fill-rule="evenodd" d="M12 1a6 6 0 0 0-6 6v3H4v13h16V10h-2V7a6 6 0 0 0-6-6zm-3 9V7a3 3 0 0 1 6 0v3zm2 4h2v5h-2z"/>'
  };

  // --- Production ------------------------------------------------------------

  function productionPanel(player) {
    const { industry, resources, manpower } = CONTENT.statistics[player.nation.id];
    const { kinds, unlocks } = CONTENT.production;
    const year = yearOf(state.turn);
    const until = seasonOf(state.turn + 1);
    if (!draft || draftTurn !== state.turn) draft = [...getPoints()];
    draftTurn = state.turn;

    const allocated = make('p', 'allocated');
    const warning = make('p', 'warning');
    const commit = button('commit', '', () => {
      campaign.commit(draft);
      update();
      refresh(player.nation);
    });

    // The sliders, one for each kind of production that is open
    const sliders = [];
    const production = CONTENT.production.order.map((i) => {
      const kind = kinds[i];
      if (unlocks[kind] > year) {
        const line = row(ICONS.padlock, kind);
        line.classList.add('locked');
        const note = make('div', 'note');
        note.append(make('span', '', 'LOCKED (Unlocks ' + unlocks[kind] + ')'), make('span', '', '[ LOCKED ]'));
        line.append(note);
        return line;
      }
      const slider = make('input', 'slider');
      slider.type = 'range';
      slider.min = 0;
      slider.max = industry;
      slider.style.setProperty('--steps', industry);
      slider.setAttribute('aria-label', kind);
      slider.addEventListener('input', () => {
        // No further than there are points left, and one step from the last season
        const [least, most] = campaign.limitsOf(i);
        draft[i] = Math.max(least, Math.min(Number(slider.value), most, draft[i] + industry - sum(draft)));
        update();
      });
      const value = make('b', 'value');
      const effect = make('span', 'effect');
      sliders.push({ i, slider, value, effect });
      const control = make('div', 'control');
      control.append(slider, value);
      const line = row(ICONS.kinds[i], kind);
      line.append(effect, control);
      line.title = effectOf(i)[1];
      return line;
    });

    // What the others ask for, and what is advised
    const asked = []; // { line, kind, points }: ticked while the points are enough
    const ask = (line, kind, points) => {
      asked.push({ line, kind, points });
      return line;
    };
    const requests = make('div', 'requests');
    requests.append(...campaign.getRequests().map(({ office, kind, points, purpose }) => {
      const line = make('p', 'request');
      if (kind === undefined) line.append(make('b', '', office), make('span', 'faint', purpose));
      else line.append(make('b', '', office), make('small', '', kinds[kind] + ': ' + points), make('span', '', 'Requesting Production for ' + purpose + '.'));
      return kind === undefined ? line : ask(line, kind, points);
    }));
    const advice = campaign.getAdvice();
    if (advice) {
      const { favor, chance } = CONTENT.production.advice;
      const box = make('div', 'advice');
      const { name } = CONTENT.characters[player.nation.id][CONTENT.offices.indexOf(advice.from)];
      box.append(make('small', '', name + ', ' + advice.from + ', advises you:'), make('b', '', '“Allocate at least ' + advice.points + ' to ' + kinds[advice.kind] + '.”'),
        make('span', 'faint', 'If you do: +' + favor + ' Favor. If not: a ' + chance * 100 + '% chance of −' + favor + ' Favor.'));
      requests.prepend(ask(box, advice.kind, advice.points));
    }
    requests.prepend(make('h3', '', 'Requests'));

    /** What the points for a kind of production do each season: in short, and in full. */
    function effectOf(i) {
      const { training, heavy, march, train } = CONTENT.production;
      const made = campaign.yieldOf(draft);
      const blockades = campaign.getBlockades();
      return {
        'Armed Forces Training': ['+' + made.units + ' ' + training.quality, 'Each point: 1 ' + training.quality + ' unit joins the Force Pool next season, and takes ' + training.manpower + ' Manpower.'],
        'Logistics & Supply': [plural(draft[i], 'train'), 'Each point: 1 army can travel by train, ' + march * train + ' km in a season instead of ' + march + '.'],
        'Heavy Industry': [(made.industry ? '+' + made.industry + ' Industry, ' : '') + made.heavy + ' of ' + heavy, 'For every ' + heavy + ' points, added up over the seasons: +1 Industrial Production.'],
        'Consumer Goods': [(made.morale < 0 ? '−' + -made.morale : '+' + made.morale) + ' Morale' + (blockades ? ' (blockade: −' + blockades + ')' : ''), 'At peace: +1 Morale for each point. At war: +1 for 2 points, and +2 for 3. An enemy blockade takes ' + CONTENT.navy.war.blockade + ' points, and 1 Morale for each that is missing.'],
        'Aviation Manufacturing': ['Nothing yet', 'There are no airplanes in the game yet, so points here do nothing.'],
        Shipbuilding: ['+' + plural(draft[i], 'Ship Point'), 'Each point: 1 Ship Point for the Head of the Navy, besides what the yards make for free.'],
        'Production Directives': ['You', 'For you to spend on directives.'],
        'Political Directives': ['Foreign Minister', 'Given to the Foreign Minister.'],
        'Military Directives': ['General Staff', 'Given to the Chief of the General Staff.']
      }[kinds[i]] || ['', ''];
    }

    function update() {
      const total = sum(draft);
      allocated.textContent = 'Total Allocated: ' + total + ' / ' + industry;
      for (const { i, slider, value, effect } of sliders) {
        effect.textContent = effectOf(i)[0];
        slider.value = draft[i];
        slider.style.setProperty('--part', draft[i] / industry);
        slider.disabled = mine().isCommitted;
        value.textContent = draft[i] + ' / ' + industry;
        slider.title = mine().isCommitted ? '' : 'This season: ' + campaign.limitsOf(i).join(' to ');
      }
      for (const { line, kind, points } of asked) line.classList.toggle('met', draft[kind] >= points);
      commit.disabled = mine().isCommitted || total !== industry;
      commit.textContent = mine().isCommitted ? 'Committed' : '[ Commit ]';
      warning.textContent = mine().isCommitted ? 'Allocations are locked until ' + until + '.'
        : total < industry ? 'Allocate every point before you commit.'
          : 'Warning: Allocations remain locked until ' + until + '.';
    }
    update();

    return dossier(player, [allocated, commit, warning], [
      row(ICONS.industry, 'Industrial Production', make('b', '', industry)),
      row(ICONS.resources, 'Natural Resources', make('b', '', resources)),
      row(ICONS.manpower, 'Manpower', make('b', '', manpower)),
      ...(advice ? [row(ICONS.favor, 'Favor', make('b', '', mine().favor + ' of ' + campaign.MOST_FAVOR))] : []),
      requests,
      make('h3', '', 'Production - ' + year),
      make('p', 'faint', mine().isSettled ? 'Each kind can move by ' + plural(CONTENT.production.step, 'point') + ' from last season.' : 'Divide the points as you like now. After this, each kind can move by only ' + plural(CONTENT.production.step, 'point') + ' a season.'),
      ...production
    ]);
  }

  // --- The directives --------------------------------------------------------

  /** A picture of the nation's own soldiers, for a card. `views` are which of their eight sides to show. */
  function soldiers(nation, views, isDugIn = false) {
    const canvas = make('canvas', 'art');
    const c = canvas.getContext('2d');
    const { soldier } = armies.find((a) => a.nation === nation).look;
    const gap = 84;
    canvas.width = gap * (views.length - 1) + soldier.w;
    canvas.height = soldier.h;
    const sheet = sheetOf(soldier);
    if (sheet) views.forEach((view, i) => c.drawImage(sheet, view * soldier.w, 0, soldier.w, soldier.h, i * gap, 0, soldier.w, soldier.h));
    if (isDugIn) {
      // Two rows of sandbags in front of them
      c.fillStyle = '#b9975f';
      c.strokeStyle = '#4a3318';
      c.lineWidth = 2.5;
      const w = canvas.width / 7;
      for (const [y, shift] of [[canvas.height - 44, 0.5], [canvas.height - 24, 0]]) {
        for (let i = 0; i + shift <= 6; i++) {
          c.beginPath();
          c.roundRect((i + shift) * w + 1.5, y, w - 1, 22, 9);
          c.fill();
          c.stroke();
        }
      }
    }
    return canvas;
  }

  function directiveCard(nation, directive) {
    const card = make('article', 'directive');
    const cost = make('span', 'cost', 'PRD cost');
    cost.append(make('b', '', campaign.costOf(directive)));
    const head = make('div', 'head');
    head.append(cost, make('span', 'time', plural(directive.seasons, 'season')));
    card.append(head, soldiers(nation, directive.upgrades ? [3, 4] : directive.redraw ? [3, 4, 5] : [4, 5, 6], directive.redraw), make('h3', '', directive.name));
    if (directive.morale) card.append(make('p', 'loss', '−' + directive.morale + ' Morale'));
    const give = (upgrade) => () => {
      campaign.give(directive, upgrade);
      refresh(nation);
    };
    const choice = (text, upgrade) => {
      const b = button('give', text, give(upgrade), directive.name + ': ' + text);
      const why = campaign.obstacle(directive, upgrade);
      b.disabled = Boolean(why);
      b.title = why;
      return b;
    };
    if (directive.upgrades) card.append(...directive.upgrades.map((u, i) => choice(changeText(u), i)));
    else {
      const { adds, effects, redraw, about } = directive;
      if (about) card.append(make('p', 'faint', about));
      card.append(make('p', '', [
        effects ? campaign.gainsText(effects) : '',
        adds ? 'Add ' + plural(campaign.expansionOf(directive), adds.quality + ' unit') + ' to the Force Pool' + (adds.perProvinces ? ': 1 for every ' + adds.perProvinces + ' provinces you have, and at least 1.' : '.') : '',
        redraw ? 'Every commander draws 1 Battle Card, then discards the lowest in hand.' : ''
      ].filter(Boolean).join(' ')), choice('Give Directive'));
    }
    return card;
  }

  const actions = make('div', 'actions');
  function refresh(nation) {
    const cards = make('div', 'directives');
    const open = campaign.getOpenDirectives();
    cards.append(...(open.length ? open.map((d) => directiveCard(nation, d)) : [make('p', 'faint', 'You have given every directive there is.')]));

    const rise = make('p', 'faint rise', 'Each directive can be given only once.');

    const underWay = make('div', 'notes');
    underWay.append(make('h3', '', 'Under Way'), ...(mine().projects.length ? projectLines()
      : [make('p', 'faint', 'Nothing yet. Commit points to Production Directives, and you can spend them at once.')]));

    const pool = make('div', 'notes');
    const held = campaign.unitsText(mine().pool);
    pool.append(make('h3', '', 'Force Pool'), make('p', held ? '' : 'faint', held || 'Empty'),
      make('p', 'faint', 'Trained units. The Head of the Army assigns them to an army when the season ends.'));

    const status = make('div', 'status', 'Available Directives: ');
    status.append(make('b', '', mine().directives));
    actions.replaceChildren(cards, rise, underWay, pool, status);
  }

  desks['Armaments Minister'] = (player) => {
    refresh(player.nation);
    return [productionPanel(player), panel('Station Actions & Production Directives', actions)];
  };
})();

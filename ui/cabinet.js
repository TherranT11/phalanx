/*
 * The Cabinet: a window with the dossier of the player's character, where they divide the industry
 * of their nation between kinds of production, and the directives that they can give.
 */
(() => {
  const { CONTENT, redraw, armies, sheetOf, campaign } = window.GAME;
  const { state, yearOf, seasonOf, getPoints } = campaign;

  const LATER = ['Political Directives']; // kinds of production that have no use yet
  const dialog = document.getElementById('cabinet');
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
      '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 3a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 2v7l5 3 1-2-4-2V6z"/>'
    ],
    padlock: '<path fill-rule="evenodd" d="M12 1a6 6 0 0 0-6 6v3H4v13h16V10h-2V7a6 6 0 0 0-6-6zm-3 9V7a3 3 0 0 1 6 0v3zm2 4h2v5h-2z"/>'
  };

  function make(tag, className = '', text = '') {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }
  function button(className, text, onClick, label) {
    const b = make('button', className, text);
    b.type = 'button';
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', onClick);
    return b;
  }
  function picture(className, src, alt) {
    const image = make('img', className);
    image.src = src;
    image.alt = alt;
    return image;
  }
  /** A line with a small picture, a label, and then whatever is given. */
  function row(icon, label, ...rest) {
    const line = make('div', 'row');
    line.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon + '</svg>';
    line.append(make('span', '', label + ': '), ...rest);
    return line;
  }

  const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');

  // --- The dossier -----------------------------------------------------------

  function dossierPanel({ nation, person, office }) {
    const { industry, resources, manpower } = CONTENT.statistics[nation.id];
    const { kinds, unlocks } = CONTENT.production;
    const year = yearOf(state.turn);
    const until = seasonOf(state.turn + 1);
    const file = CONTENT.dossiers[person.name];
    if (!draft || draftTurn !== state.turn) draft = [...getPoints()];
    draftTurn = state.turn;

    const allocated = make('p', 'allocated');
    const warning = make('p', 'warning');
    const commit = button('commit', '', () => {
      campaign.commit(draft);
      update();
    });

    // The sliders, one for each kind of production that is open
    const sliders = [];
    const production = kinds.flatMap((kind, i) => {
      if (LATER.includes(kind)) return [];
      if (unlocks[kind] > year) {
        const line = row(ICONS.padlock, kind);
        line.classList.add('locked');
        const note = make('div', 'note');
        note.append(make('span', '', 'LOCKED (Unlocks ' + unlocks[kind] + ')'), make('span', '', '[ LOCKED ]'));
        line.append(note);
        return [line];
      }
      const slider = make('input', 'slider');
      slider.type = 'range';
      slider.min = 0;
      slider.max = industry;
      slider.style.setProperty('--steps', industry);
      slider.setAttribute('aria-label', kind);
      slider.addEventListener('input', () => {
        // No further than there are points left
        draft[i] = Math.min(Number(slider.value), draft[i] + industry - sum(draft));
        update();
      });
      const value = make('b', 'value');
      sliders.push({ i, slider, value });
      const control = make('div', 'control');
      control.append(slider, value);
      const line = row(ICONS.kinds[i], kind);
      line.append(control);
      return [line];
    });

    function update() {
      const total = sum(draft);
      allocated.textContent = 'Total Allocated: ' + total + ' / ' + industry;
      for (const { i, slider, value } of sliders) {
        slider.value = draft[i];
        slider.style.setProperty('--part', draft[i] / industry);
        slider.disabled = state.isCommitted;
        value.textContent = draft[i] + ' / ' + industry;
      }
      commit.disabled = state.isCommitted || total !== industry;
      commit.textContent = state.isCommitted ? 'Committed' : '[ Commit ]';
      warning.textContent = state.isCommitted ? 'Allocations are locked until ' + until + '.'
        : total < industry ? 'Allocate every point before you commit.'
          : 'Warning: Allocations remain locked until ' + until + '.';
    }
    update();

    const who = make('div', 'who');
    who.append(make('strong', '', person.name + ' — ' + office), make('span', '', (nation.short || nation.name) + ', ' + year));
    const left = make('div', 'left');
    left.append(picture('portrait', file.portrait, 'Portrait of ' + person.name), allocated, commit, warning);
    const figures = make('div', 'figures');
    figures.append(
      row(ICONS.industry, 'Industrial Production', make('b', '', industry)),
      row(ICONS.resources, 'Natural Resources', make('b', '', resources)),
      row(ICONS.manpower, 'Manpower', make('b', '', manpower)),
      make('h3', '', 'Production - ' + year),
      ...production
    );
    const right = make('div');
    right.append(make('h3', '', 'Overview'), make('p', '', 'Role: ' + office), make('p', '', file.workplace), figures);
    const dossier = make('div', 'dossier');
    dossier.append(left, right);
    const panel = make('section', 'panel');
    panel.append(picture('emblem', file.emblem, ''), make('h2', '', 'Dossier & Portfolio'), who, dossier);
    return panel;
  }

  // --- The directives --------------------------------------------------------

  const changeText = ({ count, from, to }) => 'Upgrade ' + count + ' ' + from + ' to ' + to;

  /** A picture of the nation's own soldiers, for a card. `views` are which of their eight sides to show. */
  function soldiers(nation, views) {
    const canvas = make('canvas', 'art');
    const c = canvas.getContext('2d');
    const { soldier } = armies.find((a) => a.nation === nation).look;
    const gap = 84;
    canvas.width = gap * (views.length - 1) + soldier.w;
    canvas.height = soldier.h;
    const sheet = sheetOf(soldier);
    if (sheet) views.forEach((view, i) => c.drawImage(sheet, view * soldier.w, 0, soldier.w, soldier.h, i * gap, 0, soldier.w, soldier.h));
    return canvas;
  }

  function directiveCard(nation, directive) {
    const card = make('article', 'directive');
    const cost = make('span', 'cost', 'PRD cost');
    cost.append(make('b', '', campaign.costOf(directive)));
    const head = make('div', 'head');
    head.append(cost, make('span', 'time', plural(directive.seasons, 'season')));
    card.append(head, soldiers(nation, directive.upgrades ? [3, 4] : [4, 5, 6]), make('h3', '', directive.name));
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
      card.append(make('p', '', 'Add ' + plural(campaign.expansionOf(directive), directive.adds.quality + ' unit')
        + ' to the Force Pool: 1 for every ' + directive.adds.perProvinces + ' provinces you have, and at least 1.'), choice('Give Directive'));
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
    underWay.append(make('h3', '', 'Under Way'), ...(state.projects.length ? state.projects.map(({ id, upgrade, left }) => {
      const { name, upgrades } = campaign.directiveOf(id);
      return make('p', '', name + (upgrades ? ' (' + changeText(upgrades[upgrade]) + ')' : '') + ': done in ' + seasonOf(state.turn + left));
    }) : [make('p', 'faint', 'Nothing yet. Points for Production Directives reach you when the season ends.')]));

    const pool = make('div', 'notes');
    const held = CONTENT.qualities.map((quality, i) => [state.pool[i], quality]).filter(([count]) => count > 0);
    pool.append(make('h3', '', 'Force Pool'), make('p', held.length ? '' : 'faint', held.map((h) => h.join(' ')).join(', ') || 'Empty'),
      make('p', 'faint', 'Trained units, to be assigned to armies by the Chief of Staff later.'));

    const status = make('div', 'status', 'Available Directives: ');
    status.append(make('b', '', state.directives));
    actions.replaceChildren(cards, rise, underWay, pool, status);
  }

  function openCabinet(player) {
    const panel = make('section', 'panel');
    panel.append(make('h2', '', 'Station Actions & Production Directives'), button('close', '×', () => dialog.close(), 'Close'), actions);
    refresh(player.nation);
    dialog.replaceChildren(dossierPanel(player), panel);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  // A click beside the panels closes the window, and keys do not reach the map behind it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('close', redraw);

  Object.assign(window.GAME, { openCabinet });
})();

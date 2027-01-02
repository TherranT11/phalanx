/*
 * The Cabinet: a window with the dossier of the player's character, where they divide the industry
 * of their nation between kinds of production, and their directives, of which there are none yet.
 */
(() => {
  const { CONTENT } = window.GAME;

  const UNTIL = 'Summer, 1900'; // when what is committed can be changed again
  const DIVIDED = 5; // of the kinds of production, the first ones are divided here. The others are directives
  const dialog = document.getElementById('cabinet');
  const committed = new Set(); // the nations whose production is locked
  const drafts = new Map(); // what has been divided but not committed, by nation

  const pointsOf = (nation) => CONTENT.production.points[nation.id];
  const sum = (points) => points.reduce((a, b) => a + b, 0);

  // Small pictures, drawn in a square of 24 by 24
  const ICONS = {
    industry: '<path d="M3 21V9l6 4V9l6 4V3h5v18z"/>',
    resources: '<path d="M8 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9zM18 11c2 3 3.5 4 3.5 6.5a3.5 3.5 0 0 1-7 0c0-2.5 1.5-3.5 3.5-6.5z"/>',
    manpower: '<circle cx="12" cy="6" r="3.5"/><circle cx="4.5" cy="8" r="2.5"/><circle cx="19.5" cy="8" r="2.5"/><path d="M7 21v-7q0-3 5-3t5 3v7zM1 19v-5q0-2 4.5-2v7zM23 19v-5q0-2-4.5-2v7z"/>',
    kinds: [
      '<path d="M4 2l8 8 8-8 2 2-8 8 6 6 2 0 0 3-3 0 0-1-7-6-7 6 0 1-3 0 0-3 2 0 6-6-8-8z"/>',
      '<path d="M22 2l1 2-9 8-1 3-3 0-5 7-4-2 6-9 2 0z"/>',
      '<path d="M11 2h2l1 6 9 4v2l-9-1-1 5 3 2v2l-4-1-4 1v-2l3-2-1-5-9 1v-2l9-4z"/>',
      '<path fill-rule="evenodd" d="M10 1h4l.6 3 2.5 1 2.6-1.7 2.8 2.800L20.8 8.600l1 2.5 3 .9-3 2.9-1 2.5 1.7 2.6-2.8 2.8-2.6-1.7-2.5 1-.6 3h-4l-.6-3-2.5-1-2.6 1.7-2.8-2.8 1.7-2.6-1-2.5-3-.9 3-2.9 1-2.5L1.5 6.100l2.8-2.800L6.9 5l2.5-1zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
      '<path d="M1 3h4l1 3h16l-3 9H8L4 5H1zM8 17h11v1H8z"/><circle cx="9.5" cy="20.5" r="2"/><circle cx="17.5" cy="20.5" r="2"/>'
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

  function openCabinet({ nation, person, office }) {
    const { industry, resources, manpower } = CONTENT.statistics[nation.id];
    const { kinds, year, unlocks } = CONTENT.production;
    const file = CONTENT.dossiers[person.name];
    if (!drafts.has(nation.id)) drafts.set(nation.id, [...pointsOf(nation)]);
    const draft = drafts.get(nation.id);
    const isLocked = () => committed.has(nation.id);

    const allocated = make('p', 'allocated');
    const warning = make('p', 'warning');
    const commit = button('commit', '', () => {
      CONTENT.production.points[nation.id] = [...draft];
      committed.add(nation.id);
      update();
    });

    // The sliders, one for each kind of production that is open
    const sliders = [];
    const production = kinds.slice(0, DIVIDED).map((kind, i) => {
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
      return line;
    });

    function update() {
      const total = sum(draft);
      allocated.textContent = 'Total Allocated: ' + total + ' / ' + industry;
      for (const { i, slider, value } of sliders) {
        slider.value = draft[i];
        slider.style.setProperty('--part', draft[i] / industry);
        slider.disabled = isLocked();
        value.textContent = draft[i] + ' / ' + industry;
      }
      commit.disabled = isLocked() || total !== industry;
      commit.textContent = isLocked() ? 'Committed' : '[ Commit ]';
      warning.textContent = isLocked() ? 'Allocations are locked until ' + UNTIL + '.'
        : total < industry ? 'Allocate every point before you commit.'
          : 'Warning: Allocations remain locked until ' + UNTIL + '.';
    }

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
    const portfolio = make('section', 'panel');
    portfolio.append(picture('emblem', file.emblem, ''), make('h2', '', 'Dossier & Portfolio'), who, dossier);

    const status = make('div', 'status');
    status.append('Available Directives: ', make('b', '', '0'));
    const actions = make('section', 'panel');
    actions.append(make('h2', '', 'Station Actions & Production Directives'), button('close', '×', () => dialog.close(), 'Close'),
      make('div', 'directives', 'No directives yet'), status);

    update();
    dialog.replaceChildren(portfolio, actions);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  /** What is kept of a nation's production when the campaign is saved. */
  const getBudget = (nation) => ({ points: pointsOf(nation), isCommitted: committed.has(nation.id) });
  function restoreBudget(nation, budget) {
    const points = budget?.points;
    const fits = Array.isArray(points) && points.length === CONTENT.production.kinds.length
      && points.every((n) => Number.isInteger(n) && n >= 0) && sum(points) === CONTENT.statistics[nation.id].industry;
    if (!fits) return;
    CONTENT.production.points[nation.id] = points;
    if (budget.isCommitted) committed.add(nation.id);
  }

  // A click beside the panels closes the window, and keys do not reach the map behind it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (e) => e.stopPropagation());

  Object.assign(window.GAME, { openCabinet, getBudget, restoreBudget });
})();

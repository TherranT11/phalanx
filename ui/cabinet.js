/*
 * The Cabinet: a window with two panels, for the office that the player holds. Tabs above them show the desks of
 * the other offices of the nation, where nothing can be done. What is in them comes
 * from the desk of that office: head.js, navy.js, war-office.js,
 * foreign.js, parliament.js, crown.js or minister.js. Here is the window, and what desks share.
 */
(() => {
  const { CONTENT, redraw, nations, armies, characters, seatMinisters, campaign } = window.GAME;
  const { state, yearOf, seasonOf } = campaign;

  const dialog = document.getElementById('cabinet');
  const desks = {}; // by office: gives [the dossier, the other panel] for a player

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

  function panel(title, ...content) {
    const section = make('section', 'panel');
    section.append(make('h2', '', title), ...content);
    return section;
  }

  /** Where a character works and how they look. Who came later works where the first of that office did, and has no portrait. */
  function fileOf({ nation, person, office }) {
    const people = CONTENT.characters[nation.id];
    const first = people[CONTENT.offices.indexOf(office)];
    const anyone = people.map(({ name }) => CONTENT.dossiers[name]).find(Boolean);
    const { workplace = first.title } = CONTENT.dossiers[first.name] || {};
    return { workplace, emblem: anyone?.emblem, ...CONTENT.dossiers[person.name] };
  }
  /** A frame with a shadow in it, for a character without a portrait. */
  function silhouette(name) {
    const frame = make('div', 'portrait nobody');
    frame.setAttribute('role', 'img');
    frame.setAttribute('aria-label', 'No portrait of ' + name);
    frame.innerHTML = '<svg viewBox="0 0 150 190" aria-hidden="true"><ellipse cx="75" cy="95" rx="66" ry="86" fill="#e4d2a6" stroke="#8a7046" stroke-width="8"/><path d="M75 48a27 27 0 0 1 27 29c0 17-9 31-16 35v9c19 4 33 12 38 26-13 18-30 28-49 28s-36-10-49-28c5-14 19-22 38-26v-9c-7-4-16-18-16-35a27 27 0 0 1 27-29z" fill="#7b6540"/></svg>';
    return frame;
  }

  /** The panel about the player's character. `below` goes under their portrait, `beside` in the box next to it. */
  function dossier({ nation, person, office }, below, beside) {
    const file = fileOf({ nation, person, office });
    const who = make('div', 'who');
    who.append(make('strong', '', person.name + ' — ' + office), make('span', '', (nation.short || nation.name) + ', ' + yearOf(state.turn)));
    const left = make('div', 'left');
    left.append(file.portrait ? picture('portrait', file.portrait, 'Portrait of ' + person.name) : silhouette(person.name), ...below);
    const figures = make('div', 'figures');
    figures.append(...beside);
    const right = make('div');
    right.append(make('h3', '', 'Overview'), make('p', '', 'Role: ' + office), make('p', '', file.workplace), figures);
    const columns = make('div', 'dossier');
    columns.append(left, right);
    return panel('Dossier & Portfolio', ...(file.emblem ? [picture('emblem', file.emblem, '')] : []), who, columns);
  }

  const DOTS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }; // places on the face of a die, in rows of three
  /** A die that has fallen. */
  function die(roll) {
    const face = make('span', 'die');
    face.setAttribute('role', 'img');
    face.setAttribute('aria-label', 'Rolled ' + roll);
    for (let i = 1; i <= 9; i++) face.append(make('i', DOTS[roll].includes(i) ? 'dot' : ''));
    return face;
  }

  const changeText = ({ count, from, to }) => 'Upgrade ' + count + ' ' + from + ' to ' + to;
  /** A line for each directive under way. */
  const projectLines = () => campaign.mine().projects.map(({ id, upgrade, left }) => {
    const { name, upgrades } = campaign.directiveOf(id);
    return make('p', '', name + (upgrades ? ' (' + changeText(upgrades[upgrade]) + ')' : '') + ': done in ' + seasonOf(state.turn + left));
  });

  /** Who leads an army, in words. */
  function commanderOf(army) {
    const { rank, name } = CONTENT.commanders[army.nation.id][army.name];
    return rank + ' ' + name;
  }

  const shortOf = (id) => nations.find((n) => n.id === id).short;
  /** What can be decided about war and peace, as [nation, text], and how to name a nation. */
  const warOptions = () => [[...campaign.getEnemies().map((id) => [id, 'Peace with ' + shortOf(id)]), ...campaign.getTargets().map((id) => [id, 'War on ' + shortOf(id)])], shortOf];
  /** How strong the armies of a nation are beside the player's. */
  function strengthText(id) {
    const of = (nation) => armies.filter((a) => a.nation.id === nation).reduce((all, a) => all + campaign.strengthOf(a.units), 0);
    return 'Strength: ' + shortOf(id) + ' ' + of(id) + ', ' + shortOf(campaign.mine().nation.id) + ' ' + of(campaign.mine().nation.id) + '.';
  }

  /** What a war would rest on, as a line, or what it costs to have nothing. */
  function casusLine(enemy) {
    const casus = campaign.casusOf(enemy);
    return make('p', casus ? 'casus' : 'loss', casus ? 'Casus Belli: ' + casus : 'No Casus Belli: −' + CONTENT.war.casus.stability + ' Stability.');
  }
  /** Goes on with a war if there is a casus belli, and asks first if there is none. `declare` begins it. */
  function beSure(enemy, declare) {
    if (campaign.getEnemies().includes(enemy) || campaign.casusOf(enemy)) declare();
    else window.GAME.askPlayer('War on ' + shortOf(enemy) + '?', ['You have no Casus Belli.', 'Are you prepared to do this?'], '−' + CONTENT.war.casus.stability + ' Stability', 'Declare War', declare);
  }

  /** Who has the upper hand in a war, and why, as lines. */
  function handLines({ ours, theirs, hand }, enemy) {
    const who = campaign.mine().nation.short;
    const line = make('p', 'upper-hand', 'Upper Hand: ');
    line.append(make('b', hand > 0 ? 'won' : hand < 0 ? 'lost' : '', hand ? (hand > 0 ? who : shortOf(enemy)) + ' +' + Math.abs(hand) : 'even'));
    const why = (name, counts) => make('p', 'faint', name + ': ' + (counts.map(([text, n]) => text + ' +' + n).join(', ') || 'nothing') + '.');
    return [line, why(who, ours), why(shortOf(enemy), theirs)];
  }

  // --- The desks of the others -----------------------------------------------

  const SHORT = { 'Chief of Staff of the Army': 'Chief of Staff' };
  const holderOf = (nation, office) => characters[nation.id].find((p) => p.offices.some((o) => o.office === office));
  /** Whether an office of a nation has a desk to look at: not every power has a court yet. */
  const hasDesk = (nation, office) => Boolean(desks[office]) && (office !== 'Head of State' || Boolean(CONTENT.crown.nations[nation.id]));

  let isViewOnly = false;
  /** Nothing at the desk of another office can be used, save to look at another army. */
  function lock() {
    if (!isViewOnly) return;
    for (const control of dialog.querySelectorAll('.panel :is(button, select, input)')) {
      if (control.matches('.close, .army-choice')) continue;
      control.disabled = true;
      control.title = 'You can only look';
    }
  }
  dialog.addEventListener('click', lock); // a desk may have been drawn anew

  function tabs(player, office) {
    const list = make('nav', 'tabs');
    list.setAttribute('aria-label', 'The offices of ' + player.nation.short);
    list.append(...CONTENT.offices.map((o) => {
      const person = holderOf(player.nation, o);
      const b = button('tab', '', () => {
        openCabinet(player, o);
        dialog.querySelector('.tab[aria-current]')?.focus();
      }, o + ': ' + person.name + (o === player.office ? ' (you)' : ''));
      b.append(make('b', '', SHORT[o] || o), make('span', '', o === player.office ? 'You' : person.name));
      if (o === office) b.setAttribute('aria-current', 'page');
      b.disabled = !hasDesk(player.nation, o);
      b.title = b.disabled ? 'Not open yet' : '';
      return b;
    }));
    return list;
  }

  /** Opens the window at the player's own desk, or to look at that of another office. */
  function openCabinet(player, office = player.office) {
    seatMinisters(); // one may have been replaced
    isViewOnly = office !== player.office;
    const [left, right] = desks[office](isViewOnly ? { nation: player.nation, person: holderOf(player.nation, office), office } : player);
    if (isViewOnly) right.querySelector('h2').after(make('p', 'view-only', 'View only. The ' + office + ' decides here, not you.'));
    // World events that wait for an answer
    else right.querySelector('h2').after(...campaign.openEvents().map((event) => {
      const card = make('article', 'matter waiting');
      card.append(make('small', '', 'World Event'), make('h3', '', event.name), button('give', 'Answer', () => {
        dialog.close();
        window.GAME.showWorldEvent(event);
      }, event.name + ': Answer'), make('p', 'faint', 'By the end of this season.'));
      return card;
    }));
    right.append(button('close', '×', () => dialog.close(), 'Close'));
    dialog.replaceChildren(tabs(player, office), left, right);
    dialog.classList.toggle('looking', isViewOnly);
    lock();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  // A click beside the panels closes the window, and keys do not reach the map behind it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('close', redraw);

  Object.assign(window.GAME, { openCabinet, desks, parts: { make, button, row, plural, panel, dossier, commanderOf, die, handLines, casusLine, beSure, warOptions, strengthText, changeText, projectLines } });
})();

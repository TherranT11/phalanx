/*
 * The Cabinet: a window with two panels, for the office that the player holds. What is in them comes
 * from the desk of that office: head.js, navy.js, war-office.js,
 * foreign.js, parliament.js, crown.js or minister.js. Here is the window, and what desks share.
 */
(() => {
  const { CONTENT, redraw, nations, armies, campaign } = window.GAME;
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

  /** The panel about the player's character. `below` goes under their portrait, `beside` in the box next to it. */
  function dossier({ nation, person, office }, below, beside) {
    const file = CONTENT.dossiers[person.name];
    const who = make('div', 'who');
    who.append(make('strong', '', person.name + ' — ' + office), make('span', '', (nation.short || nation.name) + ', ' + yearOf(state.turn)));
    const left = make('div', 'left');
    left.append(picture('portrait', file.portrait, 'Portrait of ' + person.name), ...below);
    const figures = make('div', 'figures');
    figures.append(...beside);
    const right = make('div');
    right.append(make('h3', '', 'Overview'), make('p', '', 'Role: ' + office), make('p', '', file.workplace), figures);
    const columns = make('div', 'dossier');
    columns.append(left, right);
    return panel('Dossier & Portfolio', picture('emblem', file.emblem, ''), who, columns);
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

  const shortOf = (id) => nations.find((n) => n.id === id).short;
  /** What can be decided about war and peace, as [nation, text], and how to name a nation. */
  const warOptions = () => [[...campaign.getEnemies().map((id) => [id, 'Peace with ' + shortOf(id)]), ...campaign.getTargets().map((id) => [id, 'War on ' + shortOf(id)])], shortOf];
  /** How strong the armies of a nation are beside the player's. */
  function strengthText(id) {
    const of = (nation) => armies.filter((a) => a.nation.id === nation).reduce((all, a) => all + campaign.strengthOf(a.units), 0);
    return 'Strength: ' + shortOf(id) + ' ' + of(id) + ', ' + shortOf(campaign.mine().nation.id) + ' ' + of(campaign.mine().nation.id) + '.';
  }

  /** Who has the upper hand in a war, and why, as lines. */
  function handLines({ ours, theirs, hand }, enemy) {
    const who = campaign.mine().nation.short;
    const line = make('p', 'upper-hand', 'Upper Hand: ');
    line.append(make('b', hand > 0 ? 'won' : hand < 0 ? 'lost' : '', hand ? (hand > 0 ? who : shortOf(enemy)) + ' +' + Math.abs(hand) : 'even'));
    const why = (name, counts) => make('p', 'faint', name + ': ' + (counts.map(([text, n]) => text + ' +' + n).join(', ') || 'nothing') + '.');
    return [line, why(who, ours), why(shortOf(enemy), theirs)];
  }

  function openCabinet(player) {
    const [left, right] = desks[player.office](player);
    // World events that wait for an answer
    right.querySelector('h2').after(...campaign.openEvents().map((event) => {
      const card = make('article', 'matter waiting');
      card.append(make('small', '', 'World Event'), make('h3', '', event.name), button('give', 'Answer', () => {
        dialog.close();
        window.GAME.showWorldEvent(event);
      }, event.name + ': Answer'), make('p', 'faint', 'By the end of this season.'));
      return card;
    }));
    right.append(button('close', '×', () => dialog.close(), 'Close'));
    dialog.replaceChildren(left, right);
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  // A click beside the panels closes the window, and keys do not reach the map behind it
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  dialog.addEventListener('close', redraw);

  Object.assign(window.GAME, { openCabinet, desks, parts: { make, button, row, plural, panel, dossier, die, handLines, warOptions, strengthText, changeText, projectLines } });
})();

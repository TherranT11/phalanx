/*
 * The Diplomacy page, and the window in which a governor hears a people that asks
 * to settle.
 */
(() => {
  const {
    DIPLOMACY, TRIBES, CAMPAIGN, $, game, make, onChange, levelOf, rulerOfTribe, nextRequest, nextPetition, answerPetition,
    petitioners, mustAnswer
  } = window.PHALANX;

  const { LEVELS, CONCILIATORY, RULES } = DIPLOMACY;

  function badge(level) {
    const el = make('span', 'relation', LEVELS[level].name);
    el.style.setProperty('--tone', LEVELS[level].colour);
    return el;
  }

  function fillDiplomacyPage() {
    const { player } = game;
    const rival = CAMPAIGN.powers.find((p) => p.playable && p !== player);
    const table = make('table', 'roster');
    const row = (cells, tag) => {
      const tr = make('tr', '');
      for (const cell of cells) {
        const el = make(tag, '');
        el.append(cell);
        tr.append(el);
      }
      table.append(tr);
    };
    row(['People', 'Ruler', 'Your provinces nearby', 'With you', 'With the ' + rival.name], 'th');
    for (const t of [...TRIBES].sort((a, b) => levelOf(a, player) - levelOf(b, player))) {
      row([t.name, rulerOfTribe(t)?.name || 'None', t.relations[player.id].near.join(', ') || 'None',
        badge(levelOf(t, player)), badge(levelOf(t, rival))], 'td');
    }
    const key = make('dl', 'levels');
    LEVELS.forEach(({ effect }, i) => {
      const dt = make('dt', '');
      dt.append(badge(i));
      key.append(dt, make('dd', '', effect));
    });
    const side = make('section', 'panel');
    side.append(make('h3', 'display', 'Relations'), key,
      make('p', 'note', 'Attacking a people means war. A people whose host is destroyed sues for peace.'));
    $('diplomacyPage').replaceChildren(table, side);
  }

  const { show, clear } = mustAnswer('petitionWindow', () => (nextRequest() ? null : nextPetition()), (petition) => {
    const { people, v, ruler, governor } = petitioners(petition);
    $('petitionTitle').textContent = 'The ' + people.name + ' ask to settle';
    $('petitionText').textContent = 'Governor ' + governor.name + ': ' + ruler.name + ', ' + ruler.title + ', has asked to migrate into ' + v.name + '.';
    $('petitionNote').textContent = 'If you agree, relations become ' + LEVELS[CONCILIATORY + 1].name + ', your empire gains ' +
      RULES.cards.length + ' strong battle cards, and up to ' + RULES.settlers + ' young people of both nations appear in ' + v.capital.name + '.';
  }, (petition, button) => answerPetition(petition, button.value === 'yes'));

  onChange(show);

  Object.assign(window.PHALANX, { fillDiplomacyPage, showPetition: show, clearPetition: clear, relationBadge: badge });
})();

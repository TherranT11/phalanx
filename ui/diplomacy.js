/*
 * The Diplomacy page, and the window in which a governor hears a people that asks
 * to settle.
 */
(() => {
  const {
    DIPLOMACY, TRIBES, CAMPAIGN, $, game, make, onChange, levelOf, rulerOfTribe, nextRequest, nextPetition, answerPetition,
    petitioners, mustAnswer, dateOf, relation, bribable, askPrice, payFor, enemiesOf, alliesOf, openWindow, radioList,
    field, choice, giveOrder, changed, ACTIONS
  } = window.PHALANX;

  const { LEVELS, CONCILIATORY, RULES } = DIPLOMACY;

  function badge(level) {
    const el = make('span', 'relation', LEVELS[level].name);
    el.style.setProperty('--tone', LEVELS[level].colour);
    return el;
  }

  /** Bribes, settlements and calls to arms between a people and the player. */
  function termsWith(t) {
    const r = relation(t, game.player);
    const foe = r.call && game.armies.find((a) => a.id === r.call);
    return [
      r.bribe && 'Bribed until ' + dateOf(r.bribe.until) + '.',
      r.home && 'Settled in ' + r.home + '.',
      r.home && payFor(t) > 0 && payFor(t) + ' Wealth due ' + dateOf(r.due) + '.',
      foe && 'Marching against ' + foe.name + '.'
    ].filter(Boolean).join(' ');
  }

  function offerBribe(c) {
    openWindow('Offer Bribe', 'Accept their price', (ready) => {
      const answer = make('p', 'answer', '');
      const offer = make('button', 'btn', 'Offer Bribe');
      offer.type = 'button';
      offer.disabled = true;
      let chosen = null;
      const list = radioList(bribable(c.power).map((t) => [t, t.name + ', under ' + rulerOfTribe(t).name,
        LEVELS[levelOf(t, c.power)].name]), (t) => {
        chosen = t;
        offer.disabled = false;
        answer.textContent = '';
        ready(null);
      });
      offer.addEventListener('click', () => {
        const tribe = chosen;
        const cost = askPrice(tribe, c.power);
        changed(); // so that a refresh cannot change the price
        const held = game.treasury[c.power.id];
        answer.textContent = rulerOfTribe(tribe).name + ' wants ' + cost + ' Wealth. The treasury holds ' + held + '.' +
          (cost > held ? ' You cannot afford it.' : '');
        offer.disabled = true;
        ready(cost > held ? null : () => giveOrder(c, { kind: 'bribe', cost, tribe: tribe.id }));
      });
      $('actionForm').replaceChildren(
        make('p', '', list.children.length ? 'A people at War or raiding names a price of up to ' + RULES.bribeDice +
          ' Wealth. If you pay, relations improve by 1 for up to ' + RULES.bribeLasts + ' turns, then fall back.'
          : 'No people that is at War with you or raiding can be bribed now.'),
        list, ...(list.children.length ? [offer, answer] : []));
      ready(null);
    });
  }

  function callAllies(c) {
    openWindow('Call Allies', 'Call them to war', (ready) => {
      const allies = alliesOf(c.power);
      const foes = enemiesOf(c.power);
      if (!allies.length || !foes.length) {
        $('actionForm').replaceChildren(make('p', '', allies.length
          ? 'There is nobody for your allies to fight.' : 'You have no allies with a host to send.'));
        ready(null);
        return;
      }
      const ally = choice(allies.map((t) => [t.id, t.name]));
      const foe = choice(foes.map((a) => [a.id, a.name]));
      $('actionForm').replaceChildren(
        make('p', '', 'Their host marches until that enemy is beaten or makes peace, if there is a way by land.'),
        field('Ally', ally), field('Against', foe));
      ready(() => giveOrder(c, { kind: 'call', cost: 0, tribe: ally.value, foe: foe.value }));
    });
  }

  ACTIONS.push(['Offer Bribe', offerBribe, 1, 'bribe'], ['Call Allies', callAllies, 0, 'call']);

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
    row(['People', 'Ruler', 'Your provinces nearby', 'With you', 'With the ' + rival.name, 'Terms'], 'th');
    for (const t of [...TRIBES].sort((a, b) => levelOf(a, player) - levelOf(b, player))) {
      row([t.name, rulerOfTribe(t)?.name || 'None', t.relations[player.id].near.join(', ') || 'None',
        badge(levelOf(t, player)), badge(levelOf(t, rival)), termsWith(t)], 'td');
    }
    const key = make('dl', 'levels');
    LEVELS.forEach(({ effect }, i) => {
      const dt = make('dt', '');
      dt.append(badge(i));
      key.append(dt, make('dd', '', effect));
    });
    const side = make('section', 'panel');
    side.append(make('h3', 'display', 'Relations'), key,
      make('p', 'note', 'Attacking a people means war. A people whose host is destroyed sues for peace. ' +
        'Those who settle are paid 1 Wealth a year for each legion in their host. Miss a payment and relations fall by 1; each one made restores 1. If it comes to war, they revolt where they settled.'));
    $('diplomacyPage').replaceChildren(table, side);
  }

  const { show, clear } = mustAnswer('petitionWindow', () => (nextRequest() ? null : nextPetition()), (petition) => {
    const { people, v, ruler, governor } = petitioners(petition);
    $('petitionTitle').textContent = 'The ' + people.name + ' ask to settle';
    $('petitionText').textContent = 'Governor ' + governor.name + ': ' + ruler.name + ', ' + ruler.title + ', has asked to migrate into ' + v.name + '.';
    $('petitionNote').textContent = 'If you agree, relations become ' + LEVELS[CONCILIATORY + 1].name + ', your empire gains ' +
      RULES.cards.length + ' strong battle cards and their host fights for you, for ' + payFor(people) + ' Wealth a year. Up to ' + RULES.settlers + ' young people of both nations will appear in ' + v.capital.name + '.';
  }, (petition, button) => answerPetition(petition, button.value === 'yes'));

  onChange(show);

  Object.assign(window.PHALANX, { fillDiplomacyPage, showPetition: show, clearPetition: clear, relationBadge: badge });
})();

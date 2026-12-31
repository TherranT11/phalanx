/*
 * The windows for dealing with a people: sending an envoy, offering a bribe, and
 * calling allies to war.
 */
(() => {
  const {
    DIPLOMACY, CAMPAIGN, $, game, make, onChange, changed, dateOf, levelOf, rulerOfTribe, relation, bribable,
    askPrice, payFor, hostOf, isYours, obeysYou, openWindow, radioList, giveOrder, cancelOrder,
    describeOrder, freeSlots, rulerOf, historyOf, ACTIONS, ENVOYS, envoyProblem, envoyOrder, missionTo
  } = window.PHALANX;

  const { LEVELS, RULES } = DIPLOMACY;

  const rivalOf = () => CAMPAIGN.powers.find((p) => p.playable && p !== game.player);
  const nearTo = (t) => t.relations[game.player.id].near;

  function button(className, text, act) {
    const el = make('button', className, text);
    el.type = 'button';
    el.addEventListener('click', act);
    return el;
  }

  function badge(level) {
    const el = make('span', 'relation', LEVELS[level].name);
    el.style.setProperty('--tone', LEVELS[level].colour);
    return el;
  }

  /** Bribes and settlements between a people and the player. */
  function termsWith(t) {
    const r = relation(t, game.player);
    return [
      t.breakaway && historyOf(t),
      game.conquered[t.id] && 'Conquered in ' + dateOf(game.conquered[t.id].since) + ', by ' + CAMPAIGN.powers.find((p) => p.id === game.conquered[t.id].by).short + '.',
      r.bribe && 'Bribed until ' + dateOf(r.bribe.until) + '.',
      r.home && 'Settled in ' + r.home + '.',
      r.home && payFor(t) > 0 && payFor(t) + ' Wealth due ' + dateOf(r.due) + '.',
      hostOf(t) && isYours(hostOf(t)) && (obeysYou(hostOf(t)) ? 'Their host is yours to command.' : 'Their host fights for you.')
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
        make('p', '', list.children.length ? 'A people ' + (CAMPAIGN.warsToTheEnd ? '' : 'at War or ') + 'raiding names a price of up to ' + RULES.bribeDice +
          ' Wealth. If you pay, relations improve by 1 for up to ' + RULES.bribeLasts + ' turns, then fall back.'
          : 'No people that is ' + (CAMPAIGN.warsToTheEnd ? '' : 'at War with you or ') + 'raiding can be bribed now.'),
        list, ...(list.children.length ? [offer, answer] : []));
      ready(null);
    });
  }

  ACTIONS.push(['Offer Bribe', offerBribe, 1, 'bribe']);

  // --- Sending an envoy -------------------------------------------------------------

  const costText = ({ wealth, morale }) => (wealth ? '−' + wealth + ' Wealth' : '−' + morale + ' Morale');

  const CHOICES = [
    ['gift', 'Send Gift', (level) => 'Improves relations by 1: ' + LEVELS[level].name + ' → ' + LEVELS[level + 1].name + '.'],
    ['truce', 'Propose Truce', () => 'Ends ' + (CAMPAIGN.warsToTheEnd ? '' : 'War or ') + 'Open Raids. Relations become Neutral.'],
    ['foederati', CAMPAIGN.words.settle, () => 'They settle in a province near them for a yearly payment, and you command their host.'],
    ['war', 'Declare War', (level, t) => (t.breakaway ? 'Their army stays in its own land.' : 'Their host will march on you.') + ' You can attack them from the turn after.' + (CAMPAIGN.warsToTheEnd ? ' No envoy can end it: win, or fall.' : '')]
  ].filter(([errand]) => CAMPAIGN.settling || errand !== 'foederati');

  let envoyTo = null; // the people whose window is open

  function fillEnvoy() {
    const t = envoyTo;
    const level = levelOf(t, game.player);
    $('envoyFrom').textContent = game.player.envoysFrom;
    $('envoyPeople').textContent = t.name;
    const facts = [['Ruler', rulerOfTribe(t)?.name || 'None'], ['Nearby', nearTo(t).join(', ') || 'None'],
      ['With you', badge(level)], ['With ' + rivalOf().short, badge(levelOf(t, rivalOf()))]];
    const terms = termsWith(t);
    if (terms) facts.push(['Terms', terms]);
    $('envoyFacts').replaceChildren(...facts.map(([label, value]) => {
      const row = make('div', label === 'Terms' ? 'wide' : '');
      const dd = make('dd', '');
      dd.append(value);
      row.append(make('dt', '', label), dd);
      return row;
    }));
    fillMission(t);
    $('envoyActions').replaceChildren(...CHOICES.map(([errand, title, effect]) => {
      const problem = envoyProblem(t, errand);
      const el = button(errand === 'war' ? 'danger' : '', '', () => giveOrder(rulerOf(game.player), envoyOrder(t, errand)));
      el.disabled = Boolean(problem);
      const words = make('span', '');
      words.append(make('b', '', title), make('small', '', problem || effect(level, t)));
      el.append(words, make('i', '', costText(ENVOYS[errand].cost)));
      return el;
    }));
  }

  /** Who sends envoys and what they have left, or whoever is on the way to this people. */
  function fillMission(t) {
    const sender = rulerOf(game.player);
    const mission = missionTo(t, game.player);
    const line = make('p', '', mission ? describeOrder(mission.order) + ', this turn.'
      : sender ? 'Each takes one action. ' + sender.name + ' has ' + freeSlots(sender) + ' left this turn.' : '');
    $('envoyMission').replaceChildren(line);
    if (mission) $('envoyMission').append(button('btn', 'Cancel', () => cancelOrder(mission.c, mission.order)));
  }

  function openEnvoy(t) {
    envoyTo = t;
    fillEnvoy();
    $('envoyWindow').showModal();
  }

  $('btnCloseEnvoy').addEventListener('click', () => $('envoyWindow').close());
  $('envoyWindow').addEventListener('click', (e) => { if (e.target === $('envoyWindow')) $('envoyWindow').close(); });
  $('envoyWindow').addEventListener('close', () => { envoyTo = null; });
  onChange(() => {
    if (!envoyTo) return;
    if (game.screen === 'campaign') fillEnvoy();
    else $('envoyWindow').close();
  });

  Object.assign(window.PHALANX, {
    rivalOf, nearTo, textButton: button, relationBadge: badge, termsWith, openEnvoy
  });
})();

/*
 * The windows for dealing with a people: sending an envoy, offering a bribe, and
 * calling allies to war.
 */
(() => {
  const {
    DIPLOMACY, CAMPAIGN, $, game, make, onChange, changed, dateOf, levelOf, rulerOfTribe, relation, bribable,
    askPrice, payFor, enemiesOf, alliesOf, openWindow, radioList, field, choice, giveOrder, cancelOrder,
    describeOrder, freeSlots, rulerOf, ACTIONS, ENVOYS, envoyProblem, envoyOrder, missionTo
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

  // --- Sending an envoy -------------------------------------------------------------

  const costText = ({ wealth, morale }) => (wealth ? '−' + wealth + ' Wealth' : '−' + morale + ' Morale');

  const CHOICES = [
    ['gift', 'Send Gift', (level) => 'Improves relations by 1: ' + LEVELS[level].name + ' → ' + LEVELS[level + 1].name + '.'],
    ['truce', 'Propose Truce', () => 'Ends War or Open Raids. Relations become Neutral.'],
    ['foederati', 'Offer Foederati Settlement', () => 'They settle in a province near them and become Allied, for a yearly payment.'],
    ['war', 'Declare War', () => 'Their host will march on you.']
  ];

  let envoyTo = null; // the people whose window is open

  function fillEnvoy() {
    const t = envoyTo;
    const level = levelOf(t, game.player);
    $('envoyFrom').textContent = 'Imperial Chancellery · ' + (game.player.id === 'west' ? 'Mediolanum' : 'Constantinople');
    $('envoyPeople').textContent = t.name;
    const facts = [['Ruler', rulerOfTribe(t)?.name || 'None'], ['Nearby', nearTo(t).join(', ') || 'None'],
      ['With you', badge(level)], ['With the ' + (rivalOf().id === 'west' ? 'West' : 'East'), badge(levelOf(t, rivalOf()))]];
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
      words.append(make('b', '', title), make('small', '', problem || effect(level)));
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

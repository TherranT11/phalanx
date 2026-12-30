/*
 * Battle cards: the player's hand, their morale, and the battle window.
 */
(() => {
  const {
    BATTLE, PEOPLE, $, TONES, game, make, onChange, holderName, playerMove, cardsLeftFor, leaveBattle, abandonBattles,
    cam, flyTo, showTab
  } = window.PHALANX;

  let chosen = null; // place in the hand of the card about to be played

  function card(value, tag = 'span') {
    const el = make(tag, 'battleCard value' + value);
    el.append(make('b', '', value), make('small', '', BATTLE.CARD_NAMES[value]));
    return el;
  }

  function cardBack() {
    const el = make('span', 'battleCard back');
    el.setAttribute('aria-label', 'A face-down card');
    return el;
  }

  function showHand() {
    const side = game.sides?.[game.player?.id];
    if (!side) return;
    $('morale').textContent = side.morale;
    $('handCards').replaceChildren(...side.hand.map((value) => card(value)));
  }

  // --- The battle window ------------------------------------------------------

  function showSide(who) {
    const b = game.battle;
    const { result } = b;
    const army = b.armies[who];
    const own = who === b.player;
    const box = make('section', 'combatant');
    box.style.setProperty('--tone', TONES[army.power.tone].banner);
    if (result) box.classList.add(result.winner === who ? 'won' : 'lost');

    box.append(make('p', 'role', who === 'attacker' ? 'Attacker' : 'Defender'));
    const names = make('h3', 'display', holderName(army.power));
    names.append(make('span', '', army.name));
    box.append(names);

    const { name, command } = b.commander[who];
    const hidden = !army.power.playable && !army.rising && !result;
    const facts = make('dl', '');
    for (const [label, value] of [
      ['Commander', name],
      ['Command', command ?? 'Unknown'],
      ['Strength', hidden ? 'Unknown' : b.strength[who]],
      ['Morale', b.side[who].morale]
    ]) facts.append(make('dt', '', label), make('dd', '', value));
    box.append(facts);

    const played = make('div', 'played');
    // Your own cards stay visible to you; the enemy's are face down until the end.
    played.append(...b.played[who].map((value) => (own || result ? card(value) : cardBack())));
    if (!b.played[who].length) played.append(make('span', 'none', 'No cards played'));
    box.append(played);

    if (result) {
      box.append(make('p', 'total', b.strength[who] + ' strength + ' + BATTLE.sum(b.played[who]) +
        ' cards = ' + result.total[who]));
    } else {
      box.append(make('p', 'total', b.passed[who] ? 'Passed' : ''));
    }
    return box;
  }

  function statusText() {
    const b = game.battle;
    const foe = b.player === 'attacker' ? 'defender' : 'attacker';
    const { result } = b;
    if (result) {
      const won = result.winner === b.player;
      const lines = [won ? 'Victory!' : 'Defeat.'];
      if (result.total.attacker === result.total.defender) lines.push('A tie goes to the defender.');
      lines.push((won ? 'The enemy is destroyed. You lose ' : 'Your army is destroyed. The enemy loses ') +
        result.lost + (result.lost === 1 ? ' legion.' : ' legions.'));
      if (result.fallen.length) lines.push('Fallen: ' + result.fallen.map(PEOPLE.styled).join('; ') + '.');
      if (result.emperor) lines.push(result.successor ? result.successor.name + ' is now Emperor.' : 'There is no Heir: a Succession Crisis begins.');
      if (result.drew[b.player]) lines.push('You draw a ' + result.drew[b.player] + '.');
      return lines.join(' ');
    }
    const left = cardsLeftFor(b.player);
    const count = b.played[foe].length;
    const enemy = b.passed[foe] ? 'The enemy has passed.'
      : count ? 'The enemy has played ' + count + (count === 1 ? ' card.' : ' cards.') : '';
    return (enemy + ' Your move: play a card, or pass. You can play ' + left + ' more ' +
      (left === 1 ? 'card' : 'cards') + ', limited by Command, Morale and your hand. Once you pass, you cannot play again.').trim();
  }

  function fillBattle() {
    const b = game.battle;
    $('battleTitle').textContent = 'Battle in ' + b.place;
    $('combatants').replaceChildren(showSide('attacker'), make('span', 'versus display', 'vs'), showSide('defender'));
    $('battleStatus').textContent = statusText();
    const over = Boolean(b.result);
    $('battleHand').hidden = over;
    $('btnPlayCard').hidden = over;
    $('btnPass').hidden = over;
    $('btnLeaveBattle').hidden = !over;
    $('btnPlayCard').disabled = chosen === null;
    $('battleHand').replaceChildren(...b.side[b.player].hand.map((value, i) => {
      const el = card(value, 'button');
      el.type = 'button';
      el.setAttribute('aria-pressed', String(i === chosen));
      el.addEventListener('click', () => {
        chosen = i === chosen ? null : i;
        fillBattle();
        $('battleHand').children[i].focus();
      });
      return el;
    }));
  }

  let waiting = 0;

  /** Open, update or close the window to match the game. Marches finish first. */
  function showBattle() {
    window.clearTimeout(waiting);
    const dialog = $('battle');
    if (!game.battle) {
      if (dialog.open) dialog.close();
      return;
    }
    if (game.marching) {
      waiting = window.setTimeout(showBattle, 60);
      return;
    }
    fillBattle();
    if (!dialog.open) {
      showTab('map');
      const { x, y } = game.battle.armies.defender;
      flyTo({ x, y, scale: cam.scale }, 0.5);
      dialog.showModal();
    }
    $(game.battle.result ? 'btnLeaveBattle' : 'btnPass').focus(); // the card just played is gone
  }

  function playChosen(index) {
    chosen = null;
    playerMove(index);
  }

  $('btnPlayCard').addEventListener('click', () => { if (chosen !== null) playChosen(chosen); });
  $('btnPass').addEventListener('click', () => playChosen(-1));
  $('btnLeaveBattle').addEventListener('click', leaveBattle);
  // A battle can't be dismissed with Escape. If the browser closes it anyway, reopen it.
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('battle').open) e.preventDefault(); });
  $('battle').addEventListener('cancel', (e) => e.preventDefault());
  $('battle').addEventListener('close', () => { if (game.battle) showBattle(); });

  onChange(() => {
    showHand();
    showBattle();
  });

  /** Forget any battle when moving to another screen. */
  function clearBattle() {
    chosen = null;
    abandonBattles();
    showBattle();
  }

  Object.assign(window.PHALANX, { showHand, clearBattle });
})();

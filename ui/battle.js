/*
 * The battle window: your battle, played card by card. The rules are in game/battles.js.
 */
(() => {
  const {
    $, game, make, nationNamed, personByKey, statsOf, dateOf, points, totalOf, turnOf, isYourTurn, holding, playable, move, playOne, playOut, CARDS, valueOf, armyById, battleCard, redraw,
    fillEvents, fillActions, fillCharacter, select, picked
  } = window.GAME;
  const many = (n) => n.toLocaleString('en-US');
  const PAUSE = 900; // milliseconds before the computer plays
  const nameOf = (key) => personByKey(key).name;
  let waiting = null;
  let done = () => {};
  /** What to do once the player has read how it ended. */
  const onBattleOver = (job) => { done = job; };

  function side(b, i) {
    const s = b.sides[i];
    const box = make('section', !b.over && turnOf(b).side === i ? 'moving' : '');
    box.style.setProperty('--tone', nationNamed(s.nation).colour);
    const who = (key) => nameOf(key) + ' (Command ' + statsOf(personByKey(key)).command + ')';
    const played = make('div', 'hand');
    played.append(...s.cards.map(([c, by]) => {
      const card = battleCard(c);
      if (by && by !== s.leader) card.title = nameOf(by);
      if (by && by !== s.leader) card.append(make('small', '', nameOf(by).split(/[ ,]/).slice(-1)[0]));
      return card;
    }));
    if (!s.cards.length) played.append(make('p', 'note', 'No cards played.'));
    box.append(
      make('p', 'note', i ? 'Defender' : 'Attacker'), make('h3', '', s.name + (b.mine === i ? ' (yours)' : '')),
      make('p', '', s.leader ? who(s.leader) : s.revolt ? 'No general' : 'Nobody leads them'),
      make('p', 'note', many(s.men) + ' men' + (s.armies.length > 1 ? ', with the ' + s.armies.filter((a) => a.id !== s.lead).map((a) => armyById(a.id).name).join(' and the ') : '') + '. Morale ' + s.morale + '.'),
      make('p', 'strength', String(totalOf(s))), make('p', 'note', points(s.men) + ' for men + ' + (totalOf(s) - points(s.men)) + ' for cards'), played
    );
    if (s.officers.length) box.append(make('p', 'note', 'With them: ' + s.officers.map(who).join(', ') + '.'));
    return box;
  }

  function words(b) {
    if (b.over) {
      const [won, s] = [b.winner === b.mine, b.sides[b.mine]];
      const tie = totalOf(b.sides[0]) === totalOf(b.sides[1]);
      const army = armyById(s.lead);
      const rolls = b.rolls.map((r) => nameOf(r.who) + ' ' + r.roll + (r.gained ? ' (+1 Command)' : '')).join(', ');
      return (won ? 'Victory! ' : 'Defeat. ') + (tie ? 'A tie goes to the defender. ' : '') + b.sides.map((o) => o.name + ': ' + many(o.fallen) + ' fallen').join('. ') + '. ' +
        (army.men ? 'The ' + army.name + ' has ' + many(army.men) + ' men and Morale ' + army.morale + '.' : 'The ' + army.name + ' is no more.') + (b.legacy ? ' ' + b.legacy : '') +
        (rolls ? ' ' + (won ? 'Your side' : 'The victors') + ' roll 1D10: ' + rolls + '.' : '');
    }
    const last = b.moves.at(-1);
    const before = last ? (last[1] ? nameOf(last[1]) : last[0] === b.mine ? 'Your side' : b.sides[last[0]].name) + (last[2] === null ? ' passed. ' : ' played ' + CARDS[last[2]][0] + ', ' + valueOf(last[2]) + '. ') : '';
    const { officer, who } = turnOf(b);
    if (!isYourTurn(b)) return before + (who ? nameOf(who) : b.sides[turnOf(b).side].name) + ' is deciding…';
    if (officer) return before + 'The generals have passed. You may play one card, worth no more than your Command of ' + game.life.command + '. It costs no Morale.';
    return before + (playable(b).length ? 'Your turn: play a card for 1 Morale, or pass. It ends when both of you pass in a row.' : 'You have nothing to play.');
  }

  function fill() {
    const { battle: b } = game.life;
    $('battleTitle').textContent = 'Battle of ' + b.place + ' (' + dateOf(b.turn).slice(-4) + ')';
    $('battleSides').replaceChildren(side(b, 0), make('b', 'versus', 'vs'), side(b, 1));
    $('battleText').textContent = words(b);
    const yours = isYourTurn(b);
    const able = yours ? playable(b) : [];
    $('battleHand').replaceChildren(...(yours ? holding(b) : []).map((card) => {
      const button = make('button', 'battle-card');
      button.type = 'button';
      button.disabled = !able.includes(card);
      button.append(make('b', '', String(valueOf(card))), CARDS[card][0]);
      button.addEventListener('click', () => play(card));
      return button;
    }));
    $('battleHand').hidden = b.over;
    $('btnPass').hidden = !yours;
    $('btnStaff').hidden = b.over;
    $('btnBattleOver').hidden = !b.over;
    clearTimeout(waiting);
    if (!b.over && !yours) waiting = setTimeout(() => {
      if (game.life?.battle !== b || !$('battleWindow').open) return;
      playOne(b);
      after();
    }, PAUSE);
  }
  function after() {
    const { battle: b } = game.life;
    game.unsaved = true;
    window.GAME.keepPlace();
    fill();
    if (!b.over) {
      if (isYourTurn(b)) ($('battleHand').querySelector('button:enabled') || $('btnPass')).focus();
      return;
    }
    fillEvents();
    fillActions();
    fillCharacter();
    select(picked);
    redraw();
    $('btnBattleOver').focus();
  }
  function play(card) {
    if (!isYourTurn(game.life.battle)) return;
    move(game.life.battle, card);
    after();
  }
  $('btnPass').addEventListener('click', () => play(null));
  $('btnStaff').addEventListener('click', () => {
    playOut(game.life.battle);
    after();
  });
  $('btnBattleOver').addEventListener('click', () => {
    game.life.battle = null;
    $('battleWindow').close();
    done();
  });
  // It has to be fought to the end
  $('battleWindow').addEventListener('cancel', (e) => e.preventDefault());
  $('battleWindow').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });

  function showBattle() {
    fill();
    $('battleWindow').showModal();
  }

  Object.assign(window.GAME, { showBattle, onBattleOver });
})();

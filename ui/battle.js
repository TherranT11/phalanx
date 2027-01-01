/*
 * The battle window: your battle, played card by card, and reports of other battles on your
 * nation's land, whose result is shown when you ask for it. The rules are in game/battles.js.
 */
(() => {
  const {
    $, game, make, nationNamed, personByKey, statsOf, dateOf, points, totalOf, areHidden, turnOf, isYourTurn, holding, playable, move, playOne, playOut, CARDS, valueOf, armyById, moraleOf, battleCard, redraw,
    fillEvents, fillActions, fillCharacter, select, picked, many
  } = window.GAME;
  const PAUSE = 900; // milliseconds before the computer plays
  const nameOf = (key) => personByKey(key).name;
  let waiting = null;
  let report = null; // while you read about a battle that is not yours: { open }, once its result is shown
  const shown = () => (report ? game.life.reports[0] : game.life.battle);
  let done = () => {};
  /** What to do once the player has read how it ended. */
  const onBattleOver = (job) => { done = job; };

  function side(b, i) {
    const s = b.sides[i];
    const box = make('section', !b.over && turnOf(b).side === i ? 'moving' : '');
    box.style.setProperty('--tone', nationNamed(s.nation).colour);
    const who = (key) => nameOf(key) + ' (Command ' + statsOf(personByKey(key)).command + ')';
    const played = make('div', 'hand');
    const secret = report ? !report.open : !b.over && areHidden(b); // cards lie face down, and only you know yours
    const unseen = secret && i !== b.mine;
    played.append(...s.cards.map(([c, by]) => {
      if (unseen) {
        const back = make('span', 'battle-card back');
        back.setAttribute('role', 'img');
        back.setAttribute('aria-label', 'A card, face down');
        return back;
      }
      const card = battleCard(c);
      if (by && by !== s.leader) {
        card.title = nameOf(by);
        card.append(make('small', '', nameOf(by).split(/[ ,]/).slice(-1)[0]));
      }
      return card;
    }));
    if (!s.cards.length && !(report && unseen)) played.append(make('p', 'note', 'No cards played.'));
    box.append(
      make('p', 'note', i ? 'Defender' : 'Attacker'), make('h3', '', s.name + (b.mine === i || (report && s.nation === game.nation.id && !s.revolt) ? ' (yours)' : '') + (b.over && !unseen ? (b.winner === i ? ': Victory' : ': Defeat') : '')),
      make('p', '', s.leader ? who(s.leader) : s.revolt ? 'No general' : 'Nobody leads them'),
      make('p', 'note', many(s.men) + ' men' + (s.armies.length > 1 ? ', with the ' + s.armies.filter((a) => a.id !== s.lead).map((a) => armyById(a.id).name).join(' and the ') : '') + (report && unseen ? '.' : '. ' + (s.revolt ? 'Morale ' : 'National Morale ') + s.morale + (b.over && s.change ? (s.change > 0 ? ' (+' : ' (−') + Math.abs(s.change) + ')' : '') + '.')),
      ...(report && unseen ? [] : [make('p', 'strength', unseen ? points(s.men) + ' + ?' : String(totalOf(s))),
        make('p', 'note', points(s.men) + ' for men + ' + (unseen ? s.cards.length + (s.cards.length === 1 ? ' card' : ' cards') + ' face down' : totalOf(s) - points(s.men) + ' for cards')), played])
    );
    if (s.officers.length) box.append(make('p', 'note', 'With them: ' + s.officers.map(who).join(', ') + '.'));
    return box;
  }

  const dice = (b) => b.rolls.map((r) => nameOf(r.who) + ' ' + r.roll + (r.gained ? ' (+1 Command)' : '')).join(', ');
  const fallen = (b) => b.sides.map((o) => o.name + ': ' + many(o.fallen) + ' fallen').join('. ') + '.';
  const tied = (b) => (totalOf(b.sides[0]) === totalOf(b.sides[1]) ? 'A tie goes to the defender. ' : '');

  function words(b) {
    if (report) {
      if (!report.open) return 'A battle has been fought in your nation.';
      const w = b.sides[b.winner];
      return (w.leader ? nameOf(w.leader) + ' and the ' + w.name + ' win' : w.revolt ? 'The rebels win' : 'The ' + w.name + ' wins') + ' the day. ' + tied(b) + fallen(b) + (b.sides[1 - b.winner].revolt ? ' The revolt is over.' : '') + (dice(b) ? ' The victors roll 1D10: ' + dice(b) + '.' : '');
    }
    if (b.over) {
      const [won, s] = [b.winner === b.mine, b.sides[b.mine]];
      const army = armyById(s.lead);
      const rolls = dice(b);
      return (won ? 'Victory! ' : 'Defeat. ') + tied(b) + fallen(b) + ' ' +
        (army.men ? 'The ' + army.name + ' has ' + many(army.men) + ' men. National Morale is ' + moraleOf(game.nation) + '.' : 'The ' + army.name + ' is no more.') + (b.legacy ? ' ' + b.legacy : '') +
        (rolls ? ' ' + (won ? 'Your side' : 'The victors') + ' roll 1D10: ' + rolls + '.' : '');
    }
    const last = b.moves.at(-1);
    const before = last ? (last[1] ? nameOf(last[1]) : last[0] === b.mine ? 'Your side' : b.sides[last[0]].name) + (last[2] === null ? ' passed. ' : areHidden(b) && last[0] !== b.mine ? ' played a card face down. ' : ' played ' + CARDS[last[2]][0] + ', ' + valueOf(last[2]) + '. ') : '';
    const { officer, who } = turnOf(b);
    if (!isYourTurn(b)) return before + (who ? nameOf(who) : b.sides[turnOf(b).side].name) + ' is deciding…';
    if (officer) return before + 'The generals have passed, and their cards are turned up. You may play one card, worth no more than your Command of ' + game.life.command + '. It costs 1 National Morale.';
    return before + (playable(b).length ? 'Your turn: play a card for 1 National Morale, or pass. Cards stay face down until both of you pass in a row.' : 'You have nothing to play.');
  }

  function fill() {
    const b = shown();
    $('battleTitle').textContent = 'Battle of ' + b.place + ' (' + dateOf(b.turn).slice(-4) + ')';
    $('battleSides').replaceChildren(side(b, 0), make('b', 'versus', 'vs'), side(b, 1));
    $('battleText').textContent = words(b);
    const yours = !report && isYourTurn(b);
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
    $('btnResult').hidden = !report || report.open;
    $('btnBattleOver').hidden = !b.over;
    $('btnBattleSkip').hidden = !report || game.life.reports.length < 2;
    $('btnBattleSkip').textContent = 'Skip the Other ' + (game.life.reports.length - 1);
    clearTimeout(waiting);
    if (!report && !b.over && !yours) waiting = setTimeout(() => {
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
  $('btnResult').addEventListener('click', () => {
    report.open = true;
    fill();
    $('btnBattleOver').focus();
  });
  /** Close the window, having read so many reports, or your own battle. */
  function finish(read) {
    if (report) game.life.reports.splice(0, read);
    else game.life.battle = null;
    report = null;
    $('battleWindow').close();
    done();
  }
  $('btnBattleOver').addEventListener('click', () => finish(1));
  $('btnBattleSkip').addEventListener('click', () => finish(Infinity));
  // It has to be fought to the end
  $('battleWindow').addEventListener('cancel', (e) => e.preventDefault());
  $('battleWindow').addEventListener('keydown', (e) => { if (e.key === 'Escape') e.preventDefault(); });

  /** Show your battle, or else the first report. */
  function showBattle() {
    report = game.life.battle ? null : { open: false };
    fill();
    $('battleWindow').showModal();
    if (report) $('btnResult').focus();
  }

  Object.assign(window.GAME, { showBattle, onBattleOver });
})();

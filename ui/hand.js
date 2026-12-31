/*
 * The hand along the bottom of the map: the battle cards of whichever commander of
 * yours is selected, or commands the army selected.
 */
(() => {
  const { BATTLE, PEOPLE, playersOf, $, game, picked, make, commands, isYours, characterWith, cardsOf, cardLimit } = window.PHALANX;

  function card(value, tag = 'span') {
    const el = make(tag, 'battleCard value' + value);
    el.append(make('b', '', value), make('small', '', BATTLE.CARD_NAMES[value]));
    return el;
  }

  function showHand() {
    if (!game.player) return;
    $('morale').textContent = game.sides[game.player.id].morale;
    const c = picked.army ? characterWith(picked.army) : picked.character;
    const shown = c && (c.power === game.player || (picked.army && isYours(picked.army))) && commands(c);
    $('hand').hidden = !shown;
    if (!shown) return;
    const { hand } = cardsOf(c);
    const legates = c.army && characterWith(c.army) === c ? playersOf(c.army).length - 1 : 0;
    $('handOwner').textContent = c.name + ': ' + hand.length + ' of ' + cardLimit(c) + ' cards. In battle: up to ' + c.command +
      (legates ? ', +' + legates + ' from ' + PEOPLE.titleOf('legate', c.power) + (legates > 1 ? 's' : '') : '');
    $('handCards').replaceChildren(...hand.map((value) => card(value)));
  }

  Object.assign(window.PHALANX, { card, showHand });
})();

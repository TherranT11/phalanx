/*
 * The hand along the bottom of the map: the battle cards of whichever commander of
 * yours is selected, or commands the army selected.
 */
(() => {
  const { BATTLE, $, game, picked, make, COMMANDERS, isYours, characterWith, cardsOf, cardLimit } = window.PHALANX;

  function card(value, tag = 'span') {
    const el = make(tag, 'battleCard value' + value);
    el.append(make('b', '', value), make('small', '', BATTLE.CARD_NAMES[value]));
    return el;
  }

  function showHand() {
    if (!game.player) return;
    $('morale').textContent = game.sides[game.player.id].morale;
    const c = picked.army ? characterWith(picked.army) : picked.character;
    const shown = c && (c.power === game.player || (picked.army && isYours(picked.army))) && COMMANDERS.includes(c.office);
    $('hand').hidden = !shown;
    if (!shown) return;
    const { hand } = cardsOf(c);
    $('handOwner').textContent = c.name + ': ' + hand.length + ' of ' + cardLimit(c) + ' cards';
    $('handCards').replaceChildren(...hand.map((value) => card(value)));
  }

  Object.assign(window.PHALANX, { card, showHand });
})();

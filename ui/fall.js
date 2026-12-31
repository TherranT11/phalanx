/*
 * The window that ends a campaign: the player's capital has been taken.
 */
(() => {
  const { $, game, onChange, dateOf, capitalOf, mustAnswer } = window.PHALANX;

  const { show, clear } = mustAnswer('fallWindow', () => game.fallen, ({ to, turn }) => {
    $('fallTitle').textContent = game.player.short + ' has fallen';
    $('fallText').textContent = 'In ' + dateOf(turn) + ' the ' + to + ' took ' + capitalOf(game.player).capital.name + ', and nobody came to win it back. The ' + game.player.name + ' is no more.';
  }, () => { window.location.hash = ''; });

  onChange(show);

  Object.assign(window.PHALANX, { showFall: show, clearFall: clear });
})();

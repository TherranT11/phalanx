/*
 * What has happened in this campaign: every notice shown to the player, kept in
 * `game.events` as { turn, text }, the oldest first.
 */
(() => {
  const { game, onChange } = window.PHALANX;
  const KEPT = 400;

  // Before save.js listens, so that each is saved at once
  onChange(({ notice }) => {
    if (!notice || !notice.length || !game.player) return;
    game.events = [...game.events, ...notice.map((text) => ({ turn: game.turn, text }))].slice(-KEPT);
  });
})();

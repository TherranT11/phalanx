/*
 * What each character has done, for the History tab beside their sheet:
 *   c.history = [[turn, text], ...], the oldest first, or undefined
 * Only for the player's own side, as nobody else's can be read. Wherever something is
 * done, that file calls remember().
 */
(() => {
  const { game, isOwn } = window.PHALANX;
  const KEPT = { own: 400, others: 200 }; // the latest of each, so that saved games stay small

  /** Note down something a character has done this season. `c` may be null. */
  function remember(c, text) {
    if (!c || !game.player || c.power !== game.player) return;
    const past = c.history || [];
    const last = past.at(-1);
    if (last && last[0] === game.turn && last[1] === text) return;
    c.history = [...past, [game.turn, text]].slice(-(isOwn(c) ? KEPT.own : KEPT.others));
  }

  /** What someone has done, the latest season first: [{ turn, lines }]. */
  function historyByTurn(c) {
    const seasons = new Map();
    for (const [turn, text] of c.history || []) seasons.set(turn, [...(seasons.get(turn) || []), text]);
    return [...seasons].map(([turn, lines]) => ({ turn, lines })).sort((a, b) => b.turn - a.turn);
  }

  Object.assign(window.PHALANX, { remember, historyByTurn });
})();

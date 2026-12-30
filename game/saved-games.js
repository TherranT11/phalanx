/*
 * Saved games: kept in this browser until deleted, even after it closes.
 * (The game in progress is kept separately, by game/save.js.)
 */
(() => {
  const { CAMPAIGN, game, snapshot, resumeFrom, markSaved } = window.PHALANX;

  const KEY = 'phalanx-saved-games-1';
  const MOST = 10;

  /** Every saved game, newest first: { id, power, turn, savedAt, state }. */
  function savedGames() {
    try {
      const list = JSON.parse(window.localStorage.getItem(KEY));
      return Array.isArray(list) ? list.filter((s) => powerOf(s)) : [];
    } catch {
      return [];
    }
  }

  const powerOf = (saved) => CAMPAIGN.powers.find((p) => p.playable && p.id === saved.power) || null;

  function store(list) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch {
      return false; // storage is full, or switched off in the browser
    }
  }

  /** Save the game being played. Returns what went wrong, or null. */
  function saveGame() {
    const list = savedGames();
    if (list.length >= MOST) return 'You have ' + MOST + ' saved games, the most there can be. Delete one from Load Game on the home screen.';
    const now = Date.now();
    const saved = { id: now + '-' + Math.random().toString(36).slice(2, 7), power: game.player.id, turn: game.turn, savedAt: now, state: snapshot() };
    if (!store([saved, ...list])) return 'Not saved. This browser is not letting the game store anything.';
    markSaved();
    return null;
  }

  const deleteSave = (id) => store(savedGames().filter((s) => s.id !== id));

  /** Open a saved game. The address change does the rest. */
  function loadGame(saved) {
    resumeFrom(saved.state);
    window.location.hash = 'campaign/' + saved.power;
  }

  Object.assign(window.PHALANX, { savedGames, powerOf, saveGame, deleteSave, loadGame });
})();

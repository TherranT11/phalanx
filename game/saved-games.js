/*
 * Saved games: kept in this browser until deleted, even after it closes.
 * (The game in progress is kept separately, by game/save.js.)
 */
(() => {
  const { ERAS, ERA, game, dateOf, yourself, snapshot, resumeFrom, handOver, markSaved } = window.PHALANX;

  const KEY = 'phalanx-saved-games-1';
  const MOST = 10;

  /** Every saved game, newest first: { id, power, turn, savedAt, name, state }. */
  function savedGames() {
    try {
      const list = JSON.parse(window.localStorage.getItem(KEY));
      return Array.isArray(list) ? list.filter((s) => eraOf(s)) : [];
    } catch {
      return [];
    }
  }

  const eraOf = (saved) => ERAS.find((e) => e.ready && saved.power in e.powers) || null;
  /** What a saved game is called in the list: who is played, and when. */
  const titleOfSave = (saved) => eraOf(saved).powers[saved.power] + ', ' + dateOf(saved.turn, eraOf(saved).year);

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
    const saved = { id: now + '-' + Math.random().toString(36).slice(2, 7), power: game.player.id, turn: game.turn, savedAt: now, name: yourself()?.name, state: snapshot() };
    if (!store([saved, ...list])) return 'Not saved. This browser is not letting the game store anything.';
    markSaved();
    return null;
  }

  const deleteSave = (id) => store(savedGames().filter((s) => s.id !== id));

  /** Open a saved game. The address change does the rest. */
  function loadGame(saved) {
    if (eraOf(saved) === ERA) resumeFrom(saved.state);
    else handOver(saved.power, saved.state); // the page is about to load again
    window.location.hash = 'campaign/' + saved.power;
  }

  Object.assign(window.PHALANX, { savedGames, titleOfSave, saveGame, deleteSave, loadGame });
})();

/*
 * Saved campaigns: kept in this browser until deleted, even after it closes.
 */
(() => {
  const { game, nationNamed, personIn, dateOf } = window.GAME;

  const KEY = 'crowns-and-cannon-saves-1';
  const MOST = 10;

  /** Every saved campaign, newest first: { id, nation, person, name, turn, savedAt }. */
  function savedCampaigns() {
    try {
      const list = JSON.parse(window.localStorage.getItem(KEY));
      return Array.isArray(list) ? list.filter((s) => nationNamed(s?.nation)) : [];
    } catch {
      return [];
    }
  }

  function store(list) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch {
      return false; // storage is full, or switched off in the browser
    }
  }

  /** Save the campaign being played. Returns what went wrong, or null. */
  function saveCampaign() {
    const list = savedCampaigns();
    if (list.length >= MOST) return 'You have ' + MOST + ' saved campaigns, the most there can be. Delete one from Load Campaign on the home screen.';
    const now = Date.now();
    const saved = { id: now + '-' + Math.random().toString(36).slice(2, 7), nation: game.nation.id, person: game.you.id, name: game.you.name, turn: game.turn, savedAt: now };
    return store([saved, ...list]) ? null : 'Not saved. This browser is not letting the game store anything.';
  }

  const deleteSave = (id) => store(savedCampaigns().filter((s) => s.id !== id));

  /** Whether the person played is still in the game: lists of people may change. */
  const canLoad = (saved) => Boolean(personIn(nationNamed(saved.nation), saved.person));
  const describeSave = (saved) => nationNamed(saved.nation).name + ', ' + dateOf(saved.turn);

  function loadCampaign(saved) {
    game.turn = saved.turn;
    window.location.hash = 'play/' + saved.nation + '/' + saved.person;
  }

  Object.assign(window.GAME, { savedCampaigns, saveCampaign, deleteSave, canLoad, describeSave, loadCampaign });
})();

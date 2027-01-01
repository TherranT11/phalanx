/*
 * Saved campaigns: kept in this browser until deleted, even after it closes. The campaign
 * in progress is kept as well, until the tab closes, so that a refresh loses nothing.
 */
(() => {
  const { game, nationNamed, personIn, cityNamed, dateOf, newLife, setLife } = window.GAME;

  const KEY = 'crowns-and-cannon-saves-1';
  const MOST = 10;

  const CURRENT = 'crowns-and-cannon-current-1';

  function keepPlace() {
    const { nation, you, turn, begun, unsaved, life } = game;
    try {
      window.sessionStorage.setItem(CURRENT, JSON.stringify({ nation: nation.id, person: you.id, turn, begun, unsaved, life }));
    } catch { /* then a refresh starts over */ }
  }

  /** Take up a life where it was left, or begin one. Older saves may have only part of one, or none. */
  const resume = (life) => setLife({ ...newLife(game.you), ...(cityNamed(life?.at) ? life : null) });

  /** Go on as `game.you` from where they were, or from the beginning. */
  function findPlace() {
    let kept = null;
    try {
      kept = JSON.parse(window.sessionStorage.getItem(CURRENT));
    } catch { /* nothing kept */ }
    const same = kept && kept.nation === game.nation.id && kept.person === game.you.id;
    const { turn, begun, unsaved, life } = same ? kept : { turn: 0, begun: false, unsaved: false, life: null };
    Object.assign(game, { turn, begun, unsaved });
    resume(life);
    keepPlace();
  }

  function forgetPlace() {
    try {
      window.sessionStorage.removeItem(CURRENT);
    } catch { /* nothing kept */ }
  }

  const hasUnsaved = () => game.unsaved;

  /** Every saved campaign, newest first: { id, nation, person, name, turn, life, savedAt }. */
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
    const saved = { id: now + '-' + Math.random().toString(36).slice(2, 7), nation: game.nation.id, person: game.you.id, name: game.you.name, turn: game.turn, life: game.life, savedAt: now };
    if (!store([saved, ...list])) return 'Not saved. This browser is not letting the game store anything.';
    game.unsaved = false;
    keepPlace();
    return null;
  }

  const deleteSave = (id) => store(savedCampaigns().filter((s) => s.id !== id));

  /** Whether the person played is still in the game: lists of people may change. */
  const canLoad = (saved) => Boolean(personIn(nationNamed(saved.nation), saved.person));
  const describeSave = (saved) => nationNamed(saved.nation).name + ', ' + dateOf(saved.turn);

  function loadCampaign(saved) {
    const nation = nationNamed(saved.nation);
    Object.assign(game, { nation, you: personIn(nation, saved.person), turn: saved.turn, begun: true, unsaved: false });
    resume(saved.life);
    keepPlace(); // for when the address changes
    window.location.hash = 'play/' + saved.nation + '/' + saved.person;
  }

  Object.assign(window.GAME, { keepPlace, findPlace, forgetPlace, hasUnsaved, savedCampaigns, saveCampaign, deleteSave, canLoad, describeSave, loadCampaign });
})();

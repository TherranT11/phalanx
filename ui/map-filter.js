/*
 * The legend, and the filter that colours the map by faction or by relations.
 */
(() => {
  const { CAMPAIGN, DIPLOMACY, TRIBES, TONES, OURS, $, game, make, onChange, levelOf, hostOf, rulerOfTribe, relationsShown, refreshOverview } = window.PHALANX;

  const key = (text, swatch) => {
    const item = make('span', '', text);
    if (swatch) item.style.setProperty('--swatch', swatch);
    return item;
  };

  /** Every level that somebody is at, the worst first, and how many are. */
  function levelKeys() {
    const peoples = TRIBES.filter((t) => !game.conquered[t.id] && (hostOf(t) || rulerOfTribe(t) || !t.breakaway));
    return DIPLOMACY.LEVELS.flatMap(({ name, mapColour }, level) => {
      const n = peoples.filter((t) => levelOf(t, game.player) === level).length;
      return n ? [key(name + ' (' + n + ')', mapColour)] : [];
    });
  }

  function fillLegend() {
    if (!game.player) return;
    if (CAMPAIGN.mapOnly) {
      const shown = CAMPAIGN.powers.filter((p) => p.great || p === game.player);
      $('legend').replaceChildren(...shown.map((p) => key(p.name + (p === game.player ? ' (yours)' : ''), TONES[p.tone].swatch)));
      return;
    }
    const others = CAMPAIGN.powers.filter((p) => p !== game.player);
    if (game.view === 'relations') {
      $('legend').replaceChildren(key(game.player.name + ' (yours)', OURS.swatch), ...levelKeys(), ...others.map((p) => key(p.name, TONES[p.tone].swatch)));
      return;
    }
    const frontier = key('Frontier peoples');
    frontier.className = 'frontier';
    $('legend').replaceChildren(...CAMPAIGN.powers.map((p) => key(p.name + (p === game.player ? ' (yours)' : ''), TONES[p.tone].swatch)), frontier);
  }

  let painted = '';

  /** Paint the ground again if relations have changed since, and they show. */
  function keepUp() {
    if (game.screen !== 'campaign') return;
    fillLegend();
    const now = relationsShown();
    if (now === painted) return;
    painted = now;
    refreshOverview();
  }

  function setView(view) {
    game.view = view;
    for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
    keepUp();
  }

  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => setView(b.dataset.view));
  onChange(keepUp);

  /** A campaign opens: what was painted before was another's. */
  function fillMapKey() {
    painted = null;
    keepUp();
  }

  Object.assign(window.PHALANX, { setView, fillMapKey });
})();

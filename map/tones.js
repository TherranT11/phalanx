/*
 * What colours the map is in: each faction's own, or how each people stands with the player.
 * `game.view` says which, 'factions' or 'relations'.
 */
(() => {
  const { DIPLOMACY, TRIBES, TONES, game, levelOf, CAMPAIGN } = window.PHALANX;

  const toneFrom = (colour) => ({ fill: colour + 'd9', line: '#2c2013', swatch: colour, banner: colour });
  const OURS = { ...toneFrom('#d9b551'), banner: '#80601a' };

  // The Diplomacy page's colours are close to each other, for a page. On a map those that matter stand further apart.
  const BY_LEVEL = DIPLOMACY.LEVELS.map(({ mapColour }) => toneFrom(mapColour));

  const byRelations = () => game.view === 'relations' && Boolean(game.player);

  /** The colours of a power or a people as the map shows them now. No envoy goes to the other great powers, so they keep their own. */
  function toneOf(power) {
    const { by } = game.conquered[power.id] || {};
    if (by) return toneOf(CAMPAIGN.powers.find((p) => p.id === by));
    if (!byRelations()) return TONES[power.tone];
    if (power === game.player) return OURS;
    return power.tribal ? BY_LEVEL[levelOf(power, game.player)] : TONES[power.tone];
  }

  /** Changes whenever the ground has to be painted again. */
  const relationsShown = () => Object.keys(game.conquered).join() + '|' + (byRelations() ? TRIBES.map((t) => levelOf(t, game.player)).join('') : '');

  Object.assign(window.PHALANX, { toneOf, relationsShown, OURS });
})();

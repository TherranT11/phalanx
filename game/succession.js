/*
 * Who sits on each throne, and who is next. If an emperor dies without an Heir,
 * the empire is in a Succession Crisis for as long as it has no emperor.
 */
(() => {
  const { PEOPLE, game, changed, isOwn } = window.PHALANX;

  const holderOf = (office, power) =>
    game.characters.find((c) => c.office === office && c.power === power) || null;
  const inCrisis = (power) => power.playable && !holderOf('emperor', power);

  const governorOf = (v) => game.characters.find((c) => c.office === 'governor' && c.province === v) || null;

  /** Men of the player's side with no other title, while there is an emperor to name them. */
  const canBeHeir = (c) => isOwn(c) && c.sex === 'm' && !c.office && !inCrisis(c.power);

  /** Name an Heir in place of any earlier one. */
  function nameHeir(c) {
    if (game.battle || !canBeHeir(c)) return;
    const earlier = holderOf('heir', c.power);
    if (earlier) PEOPLE.appoint(earlier, null);
    PEOPLE.appoint(c, 'heir');
    changed();
  }

  /** The emperor is dead: crown the Heir. Returns the new emperor, or null in a crisis. */
  function succeed(power) {
    const heir = holderOf('heir', power);
    if (heir) PEOPLE.appoint(heir, 'emperor');
    return heir;
  }

  Object.assign(window.PHALANX, { inCrisis, governorOf, canBeHeir, nameHeir, succeed });
})();

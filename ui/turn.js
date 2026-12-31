/*
 * The Advance Turn button: a question first if you still have actions, and then everyone's
 * marches, played on the map before any battle is fought. Skip ends them at once.
 * The map draws itself from `game.marching`; empire.js moves its clock on.
 */
(() => {
  const { $, game, picked, make, redraw, advanceTurn, kinship, yourself, freeSlots, canAct, canStillDo, notify, showTab, stopFlight } = window.PHALANX;

  const SECONDS = { armies: 3.5, others: 1.5 };
  const LOCKED = ['topBar', 'mapUI', 'page']; // no orders while they march

  // --- Actions left -------------------------------------------------------------

  /** You, and those of your family who have something they could do: anyone could travel, so that does not count for them. */
  const idle = () => game.characters
    .filter((c) => kinship(c) && canAct(c) && freeSlots(c) > 0 && (c === yourself() || canStillDo(c)))
    .sort((a, b) => (b === yourself()) - (a === yourself()));

  function pressed() {
    if (game.battle || game.marching) return;
    const left = idle();
    if (!left.length) {
      advanceTurn(playMarches);
      return;
    }
    $('idleLines').replaceChildren(...left.map((c) => make('p', '', 'You have ' + freeSlots(c) + (freeSlots(c) === 1 ? ' Action' : ' Actions') + ' remaining with ' + c.name + ' still.')));
    $('idleWindow').showModal();
    $('btnProceed').focus();
  }

  $('btnTurn').addEventListener('click', pressed);
  $('btnProceed').addEventListener('click', () => {
    $('idleWindow').close();
    advanceTurn(playMarches);
  });
  $('btnGoBack').addEventListener('click', () => $('idleWindow').close());

  // --- The marches ----------------------------------------------------------------

  let cameFrom = 'map'; // the tab to go back to

  function lock(on) {
    for (const id of LOCKED) $(id).inert = on;
    $('btnSkip').hidden = !on;
  }

  /** Show everyone on the way, and then call `then`. */
  function playMarches(then) {
    cameFrom = game.tab;
    const lasts = game.armies.some((a) => a.trail) ? SECONDS.armies : SECONDS.others;
    game.marching = { t: 0, lasts, then };
    notify([]);
    stopFlight();
    showTab('map');
    lock(true);
    $('btnSkip').focus({ preventScroll: true });
    redraw();
  }

  function clearMarches() {
    game.marching = null;
    lock(false);
  }

  /** They have arrived, or been skipped. */
  function endMarches() {
    if (!game.marching) return;
    const { then } = game.marching;
    clearMarches();
    showTab(cameFrom);
    if (!picked.army && !picked.character) $('btnTurn').focus({ preventScroll: true });
    then();
    redraw();
  }

  $('btnSkip').addEventListener('click', endMarches);

  Object.assign(window.PHALANX, { endMarches, clearMarches });
})();

/*
 * What generals can do in peacetime, besides drilling: keep order, strengthen walls, and press
 * their ruler for a war. Each once a season. The computer's generals keep order and build too:
 * see `campaigns` in generals.js.
 */
(() => {
  const {
    game, nations, provincesOf, areNeighbours, groundOf, yourArmy, unrestIn, revoltIn, easeUnrest, siegeLength, fortsOf, mayFortify, fortify, BATTLES, influenceOf, isYours, nameOf, twoDice, oddsOf, whyNoWar, advised, addCareer
  } = window.GAME;
  const done = (what) => game.life.ran.includes(what);
  const ONCE = 'Once a season is enough.';
  const AWAY = 'Your army must be in your own nation.';
  const ground = () => groundOf(yourArmy());

  function whyNoOrder() {
    const v = ground();
    if (v.nation !== game.nation) return AWAY;
    if (revoltIn(v)) return 'It is too late for that: ' + v.name + ' is in revolt.';
    if (!unrestIn(v)) return v.name + ' is calm.';
    return done('keepOrder') ? ONCE : '';
  }
  function keepOrder() {
    if (whyNoOrder()) return '';
    const v = ground();
    game.life.ran.push('keepOrder');
    easeUnrest(v);
    return 'Your men patrol the streets and guard the markets. Unrest in ' + v.name + ' falls to ' + unrestIn(v) + '.';
  }

  function whyNoFort() {
    const v = ground();
    if (v.nation !== game.nation) return AWAY;
    if (fortsOf(v) >= BATTLES.siege.forts) return 'The walls of ' + v.capital.name + ' are as strong as they can be.';
    if (!mayFortify(v)) return v.capital.name + ' is under siege.';
    return done('build') ? ONCE : '';
  }
  function build() {
    if (whyNoFort()) return '';
    const v = ground();
    game.life.ran.push('build');
    fortify(v);
    return 'Your men dig and build around ' + v.capital.name + '. ' + v.name + ' now takes ' + siegeLength(v) + ' seasons to besiege.';
  }

  /** Every nation with land beside yours. */
  const bordering = () => nations.filter((n) => n !== game.nation && provincesOf(n).some((v) => provincesOf(game.nation).some((o) => areNeighbours(v, o))));
  /** Those your ruler could go to war with. */
  const prey = () => bordering().filter((n) => !whyNoWar(game.nation, n));
  const pressChance = () => oddsOf(game.life.influence - influenceOf(game.nation));
  function whyNoPress() {
    if (!bordering().length) return 'Your nation has no neighbours by land.';
    if (done('press')) return ONCE;
    return prey().length ? '' : 'There is no neighbour your nation could go to war with now.';
  }
  function press(on) {
    if (isYours(game.nation) || whyNoPress() || !prey().includes(on)) return '';
    game.life.ran.push('press');
    const [mine, theirs] = twoDice('press' + on.id + game.turn);
    const [own, rulers] = [game.life.influence, influenceOf(game.nation)];
    const won = mine + own >= theirs + rulers;
    return 'You press ' + nameOf(game.nation) + ' for war with ' + on.short + ' (you ' + mine + ' + ' + own + ' = ' + (mine + own) + ', they ' + theirs + ' + ' + rulers + ' = ' + (theirs + rulers) + '). ' +
      (won ? 'They are persuaded. ' + advised(game.nation, 'declare', on) : 'They will not hear of it.');
  }

  addCareer('general', { doing: { keepOrder, build, press } });

  Object.assign(window.GAME, { whyNoOrder, whyNoFort, prey, pressChance, whyNoPress, groundOfYours: ground });
})();

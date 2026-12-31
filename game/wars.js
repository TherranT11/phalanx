/*
 * Wars to the end. In an era with `warsToTheEnd` in its world.js, no envoy, gift or bribe
 * stops a war once it has begun. It is over when
 *   - a power's army stands in their city, with none of theirs left in their land: they are conquered;
 *   - their host is destroyed, and they concede; those in a great war (rules/annals.js) fight on; or
 *   - they stand in the player's own capital, unopposed, for as long as it can hold out: the game is lost.
 * A host at war marches on that capital whenever no army is left in its province.
 *
 *   game.conquered  { samnites: { by: 'rome', since }, … }: they have no ruler or army ever again
 *   game.siege      { since }, while an enemy stands in the player's capital, or null
 *   game.fallen     { to, turn }, the people who took it, or null
 * Great wars are ended in game/year-events.js.
 */
(() => {
  const {
    UNREST, CAMPAIGN, DIPLOMACY, TRIBES, EMPIRES, DATA, game, provinces, provinceAt, atCapital, relation, levelOf, setLevel, hostOf, flagOf,
    isAtWar, inGreatWar, isToTheEnd, endOfWar, missionOf, characterWith, disbandAll, remember, record, dateOf
  } = window.PHALANX;

  const { WAR, NEUTRAL, RULES } = DIPLOMACY;
  /** Turns left to save the capital. */
  const timeLeft = () => game.siege.since + RULES.holdsOut - game.turn;
  const within = (n) => (n > 1 ? 'within ' + n + ' turns' : 'this turn');

  const capitalOf = (power) => provinces.find((v) => v.homeland === power && CAMPAIGN.capitals.includes(v.capital.name));

  // --- Winning ---------------------------------------------------------------------

  /** A people is finished, and its land is the victor's. */
  function conquer(tribe, power, holder) {
    disbandAll(tribe);
    for (const p of EMPIRES) {
      setLevel(tribe, p, NEUTRAL);
      Object.assign(relation(tribe, p), { bribe: null, demand: null, ask: null });
    }
    game.conquered[tribe.id] = { by: power.id, since: game.turn };
    remember(characterWith(holder), 'Took ' + tribe.seat[0] + ', and conquered the ' + tribe.name + '.');
  }

  /** The army of a power that has taken a people's city, or null. */
  function takerOf(tribe, power) {
    const capital = DATA.cities.find((c) => c.name === tribe.seat[0]);
    const enemies = game.armies.filter((a) => a.power === tribe || isAtWar(a.power, power));
    if (enemies.some((a) => provinceAt(a)?.power === tribe)) return null;
    return game.armies.find((a) => a.power === power && atCapital(a, { capital })) || null;
  }

  /** Wars won this turn, other than the great ones. Returns news. */
  function settleWars() {
    if (!CAMPAIGN.warsToTheEnd) return [];
    const news = [];
    for (const power of EMPIRES) {
      for (const tribe of TRIBES.filter((t) => !t.breakaway && levelOf(t, power) === WAR && !inGreatWar(t, power))) {
        const taker = takerOf(tribe, power);
        if (!taker && hostOf(tribe)) continue;
        if (taker) conquer(tribe, power, taker);
        else setLevel(tribe, power, NEUTRAL);
        if (power !== game.player) continue;
        const line = taker ? 'The ' + taker.name + ' takes ' + tribe.seat[0] + '. The ' + tribe.name + ' are conquered, and the war is won.'
          : 'With no army left, the ' + tribe.name + ' concede. The war is won.';
        record(line, 'good');
        news.push(line);
      }
    }
    return news;
  }

  // --- Losing ----------------------------------------------------------------------

  /** Armies at war with a power in the province of its capital. */
  const atTheGates = (power) => (CAMPAIGN.warsToTheEnd
    ? game.armies.filter((a) => isAtWar(a.power, power) && !missionOf(a) && provinceAt(a) === capitalOf(power)) : []);

  /** The player's capital, if a host is at war with them and no army of theirs is left in its province. Or null. */
  function openCapital(a) {
    if (!CAMPAIGN.warsToTheEnd || !game.player || a.power.breakaway || !isAtWar(a.power, game.player)) return null;
    const v = capitalOf(game.player);
    return game.armies.some((o) => flagOf(o) === game.player && provinceAt(o) === v) ? null : v.capital;
  }

  /** Whoever stands in the player's capital with nobody to stop them, or null. */
  function besieger() {
    const v = capitalOf(game.player);
    if (game.armies.some((a) => flagOf(a) === game.player && atCapital(a, v, UNREST.RULES.guard))) return null;
    return atTheGates(game.player).find((a) => atCapital(a, v)) || null;
  }

  /** Call as each turn ends. A capital held for too long is lost. Returns news. */
  function watchCapital() {
    if (!CAMPAIGN.warsToTheEnd || !game.player) return [];
    const { capital } = capitalOf(game.player);
    const enemy = besieger();
    let line = null;
    if (enemy && game.siege && timeLeft() <= 0) {
      game.fallen = { to: enemy.power.name, turn: game.turn };
      Object.assign(game, { siege: null, requests: [], petitions: [], births: [], desertion: null }); // nothing is left to decide
      game.annals.showing = [];
      line = capital.name + ' has fallen to the ' + enemy.power.name + '. The ' + game.player.name + ' is no more.';
    } else if (enemy) {
      game.siege ||= { since: game.turn };
      line = 'The ' + enemy.power.name + ' are in ' + capital.name + '! Destroy the ' + enemy.name + ', or bring an army into the city, ' + within(timeLeft()) + ', or the ' + game.player.name + ' falls.';
    } else if (game.siege) {
      game.siege = null;
      line = capital.name + ' is saved.';
    }
    if (!line) return [];
    record(line, enemy ? 'bad' : 'good');
    return [line];
  }

  // --- In words --------------------------------------------------------------------

  /** What the player is fighting for, for the Diplomacy page. As `conflicts` in game/year-events.js. */
  function openWars() {
    if (!CAMPAIGN.warsToTheEnd) return [];
    const wars = TRIBES.filter((t) => isToTheEnd(t, game.player) && !inGreatWar(t, game.player))
      .map((t) => ({ title: 'War with the ' + t.name, kind: 'War', actions: [], text: endOfWar(t) }));
    if (!game.siege) return wars;
    const { capital } = capitalOf(game.player);
    return [{
      title: capital.name + ' is taken', kind: 'Siege', actions: [],
      text: 'Since ' + dateOf(game.siege.since) + '. Drive the enemy out ' + within(timeLeft() + 1) + ', or the ' + game.player.name + ' falls.'
    }, ...wars];
  }

  function loadWars(state) {
    game.conquered = { ...state?.conquered };
    game.siege = state?.siege || null;
    game.fallen = state?.fallen || null;
  }

  Object.assign(window.PHALANX, { conquer, settleWars, capitalOf, atTheGates, openCapital, watchCapital, openWars, loadWars });
})();

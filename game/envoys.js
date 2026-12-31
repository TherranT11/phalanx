/*
 * Bribes and envoys. Both are orders an emperor or regent gives, and take an action
 * slot like any other. A people receives only one of them each turn.
 */
(() => {
  const {
    DIPLOMACY, PEOPLE, TRIBES, CAMPAIGN, game, dateOf, isOwn, stewardOf, provinceNamed, rulerOf, freeSlots, tribeNamed, relation,
    levelOf, levelName, settledIn, setLevel, shift, rulerOfTribe, record, welcomeIn, remember, isToTheEnd, endOfWar, isThreatening
  } = window.PHALANX;

  const { RULES, WAR, RAIDS, NEUTRAL, WARM, CONCILIATORY, ALLIED } = DIPLOMACY;

  // --- Bribes -------------------------------------------------------------------

  /** The bribe or envoy an empire is sending a people this turn, as { c, order }, or null. */
  const missionTo = (tribe, power) => game.characters.filter((c) => c.power === power)
    .flatMap((c) => c.orders.map((order) => ({ c, order })))
    .find(({ order }) => ['bribe', 'envoy'].includes(order.kind) && order.tribe === tribe.id) || null;

  /** Peoples an empire could bribe now: at War (where a war can be bought off), raiding or about to go to War, with nobody sent to them already. */
  const bribable = (power) => TRIBES.filter((t) => rulerOfTribe(t) && (levelOf(t, power) <= RAIDS || isThreatening(t, power)) &&
    !relation(t, power).bribe && !isToTheEnd(t, power) && !missionTo(t, power));

  /** What a people asks for. It keeps to its price for the rest of the turn. */
  function askPrice(tribe, power) {
    const r = relation(tribe, power);
    if (r.demand?.turn !== game.turn) r.demand = { turn: game.turn, amount: DIPLOMACY.bribeAsked() };
    return r.demand.amount;
  }

  function carryOutBribe(c, { tribe, cost }) {
    const people = tribeNamed(tribe);
    const r = relation(people, c.power);
    r.bribe = { until: game.turn + DIPLOMACY.bribeTurns(), falls: true };
    setLevel(people, c.power, r.level + 1);
    const line = 'The ' + people.name + ' take ' + cost + ' Wealth. Relations are now ' + levelName(people, c.power) +
      ', until ' + dateOf(r.bribe.until) + '.';
    if (c.power === game.player) record(line, 'good');
    remember(c, 'Bribed the ' + people.name + ' with ' + cost + ' Wealth.');
    return line;
  }

  // --- Envoys ---------------------------------------------------------------------
  // Sent from the Diplomacy page, by the player only. Each takes one of the Emperor's
  // action slots, and arrives as the turn begins.

  /** Where a people could settle in the player's empire, or null. */
  const placeFor = (tribe) => tribe.relations[game.player.id].near.map(provinceNamed).filter(stewardOf)[0] || null;

  /** Bring a people into the empire. If they have settled already, they are allies again. */
  function ally(tribe) {
    if (!relation(tribe, game.player).home) return welcomeIn({ tribe: tribe.id, province: placeFor(tribe).name });
    setLevel(tribe, game.player, ALLIED);
    const line = 'The ' + tribe.name + ' are your allies once more.';
    record(line, 'good');
    return [line];
  }

  /** What an envoy can do. `problem` says why not, or is null; `act` returns lines of news. */
  const ENVOYS = {
    gift: {
      cost: { wealth: RULES.gift },
      problem(tribe) {
        const level = levelOf(tribe, game.player);
        if (level === ALLIED) return 'They are your allies already.';
        return level === CONCILIATORY ? homeProblem(tribe) : null;
      },
      act(tribe) {
        const level = levelOf(tribe, game.player) + 1;
        record('A gift of ' + RULES.gift + ' Wealth goes to the ' + tribe.name + '.', 'good');
        if (level === ALLIED) return ally(tribe);
        setLevel(tribe, game.player, level);
        const line = 'The ' + tribe.name + ' accept your gift. Relations are now ' + levelName(tribe, game.player) + '.';
        record(line, 'good');
        return [line];
      }
    },
    truce: {
      cost: { wealth: RULES.truce },
      problem: (tribe) => (levelOf(tribe, game.player) <= RAIDS ? null : 'Only for those at War or raiding.'),
      act(tribe) {
        endBribe(tribe);
        setLevel(tribe, game.player, NEUTRAL);
        const line = 'A truce is signed with the ' + tribe.name + ' for ' + RULES.truce + ' Wealth. Relations are now Neutral.';
        record(line, 'good');
        return [line];
      }
    },
    foederati: {
      cost: { morale: RULES.foederatiMorale },
      problem(tribe) {
        const level = levelOf(tribe, game.player);
        if (level === ALLIED) return 'They are your allies already.';
        return level < WARM ? 'Only for peoples who are Warm or Conciliatory.' : homeProblem(tribe);
      },
      act: ally
    },
    war: {
      cost: { morale: RULES.warMorale },
      problem: (tribe) => (levelOf(tribe, game.player) === WAR ? 'You are at war already.' : null),
      act(tribe) {
        endBribe(tribe);
        relation(tribe, game.player).declared = game.turn;
        const lines = ['You declare war on the ' + tribe.name + '.', ...shift(tribe, game.player, WAR)];
        for (const line of lines) record(line, 'bad');
        return lines;
      }
    }
  };

  function homeProblem(tribe) {
    if (tribe.breakaway) return 'They have a land of their own, and will come no closer.';
    if (!CAMPAIGN.settling) return 'Relations can go no higher: no people may settle in your lands.';
    const home = settledIn(tribe);
    if (home && home !== game.player) return 'They have settled in the ' + home.name + '.';
    return home || placeFor(tribe) ? null : PEOPLE.HAS_GOVERNORS
      ? 'You have no governor in a province near them to take them in.' : 'You have no province near them to take them in.';
  }

  function endBribe(tribe) {
    const { bribe } = relation(tribe, game.player);
    if (bribe) bribe.falls = false; // relations no longer hang on it
  }

  /** Why an errand would come to nothing, or null. */
  const errandProblem = (tribe, errand) => (game.conquered[tribe.id] ? 'They have been conquered.' : isToTheEnd(tribe, game.player) ? endOfWar(tribe) : rulerOfTribe(tribe) ? ENVOYS[errand].problem(tribe)
    : 'They have no ruler to receive an envoy.');

  /** Why the player cannot send an envoy on this errand now, or null. */
  function envoyProblem(tribe, errand) {
    const why = errandProblem(tribe, errand);
    if (why) return why;
    const sender = rulerOf(game.player);
    if (!sender) return 'There is no ' + CAMPAIGN.words.ruler + ' to send one.';
    if (!isOwn(sender)) return 'Only ' + sender.name + ' can send envoys.';
    if (missionTo(tribe, game.player)) return 'Someone is already being sent to them this turn.';
    if (!freeSlots(sender)) return sender.name + ' has no action left this turn.';
    const { cost } = ENVOYS[errand];
    if (cost.wealth > game.treasury[game.player.id]) return 'The treasury cannot afford it.';
    return cost.morale > game.sides[game.player.id].morale ? 'Morale is too low.' : null;
  }

  /** The order that sends an envoy: { kind: 'envoy', cost, morale, tribe, errand }. */
  const envoyOrder = (tribe, errand) => {
    const { wealth = 0, morale = 0 } = ENVOYS[errand].cost;
    return { kind: 'envoy', cost: wealth, morale, tribe: tribe.id, errand };
  };

  /** Returns a line of news. If things have changed since, what it cost is returned. */
  const DEEDS = { gift: 'Sent a gift to', truce: 'Sent an envoy for a truce with', foederati: 'Sent an envoy with an offer of land to', war: 'Declared war on' };

  function carryOutEnvoy(c, { tribe, errand, cost, morale }) {
    const people = tribeNamed(tribe);
    if (!errandProblem(people, errand)) {
      remember(c, DEEDS[errand] + ' the ' + people.name + '.');
      return ENVOYS[errand].act(people).join(' ');
    }
    game.treasury[c.power.id] += cost;
    game.sides[c.power.id].morale += morale;
    return 'The envoy to the ' + people.name + ' was no longer needed, and turned back.';
  }

  Object.assign(window.PHALANX, {
    ENVOYS, missionTo, bribable, askPrice, carryOutBribe, envoyProblem, envoyOrder, carryOutEnvoy
  });
})();

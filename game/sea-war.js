/*
 * War at sea: the battles at the end of each season, blockades, and submarines, and how the admirals
 * of the game command their fleets in a war. It is given what it needs by campaign.js.
 */
(() => {
  const { CONTENT, drawCard } = window.GAME;
  const { navy: rules } = CONTENT;
  const { war } = rules;

  function makeSeaWar({ realms, navies, change, changePrestige, announce, between, nameOf }) {
    const { strengthIn, leadOver, isAway, enemiesOf, hasCoast, routesOf, sail, getUndersea } = navies;
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const indexOf = (id) => rules.ships.findIndex((s) => s.id === id);
    const realmOf = (id) => realms.find((r) => r.nation.id === id);
    const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');
    const tacticOf = (id) => war.tactics.find((t) => t.id === id);
    const fleetsIn = (realm, sea) => realm.navy.fleets.filter((f) => f.sea === sea && sum(f.ships));
    /** The fleets that can be brought to battle in a sea. */
    const afloat = (realm, sea) => fleetsIn(realm, sea).filter((f) => !isAway(f));
    const has = (fleets, ids) => fleets.some((f) => ids.some((id) => f.ships[indexOf(id)]));

    /** What an admiral plays: what the player has chosen, if their ships can do it, or else anything that they can. */
    function playOf(realm, fleets) {
      const open = war.tactics.filter((t) => has(fleets, t.ships));
      return open.find((t) => t.id === realm.navy.tactic) || open[between([0, open.length - 1])] || null;
    }

    // --- Admirals and their battle cards ---------------------------------------

    const MOST_HELD = ({ command }) => command + war.admirals.spare;
    /** Every admiral draws a card, if they can hold another. */
    function drawCards() {
      for (const { admiral } of realms.flatMap((r) => r.navy.fleets)) if (admiral.hand.length < MOST_HELD(admiral)) admiral.hand.push(drawCard(between));
    }
    /** Trains that carry no army bring supplies to the ports: each fleet in harbor draws a card more, if its admiral can hold it. */
    function supply(realm) {
      const fed = realm.navy.fleets.filter((f) => f.order === 'harbor' && f.admiral.hand.length < MOST_HELD(f.admiral));
      for (const { admiral } of fed) admiral.hand.push(drawCard(between));
      return fed.map((f) => f.name);
    }
    /** The fleet whose admiral leads all those of a realm that can fight in a sea: the one with the most Command. */
    const leaderOf = (realm, sea) => afloat(realm, sea).reduce((best, f) => (!best || f.admiral.command > best.admiral.command ? f : best), null);
    /** Chooses the cards for the next battle, or leaves it to the admiral if `cards` is undefined. */
    function playCards(realm, name, cards) {
      const { admiral } = realm.navy.fleets.find((f) => f.name === name);
      if (!cards) delete admiral.play;
      else if (cards.length <= admiral.command && left(admiral.hand, cards)) admiral.play = [...cards];
    }
    /** A hand without some of its cards, or null if they are not all in it. */
    function left(hand, cards) {
      const rest = [...hand];
      for (const card of cards) {
        const i = rest.indexOf(card);
        if (i < 0) return null;
        rest.splice(i, 1);
      }
      return rest;
    }
    /** Takes the cards for a battle out of the hand. An admiral who decides plays their best, unless they win by far without. */
    function spend(admiral, lead) {
      const cards = admiral.play || (lead >= war.results[0].from ? [] : [...admiral.hand].sort((a, b) => b - a).slice(0, admiral.command));
      admiral.hand = left(admiral.hand, cards);
      if (cards.length) delete admiral.play;
      return cards;
    }

    // --- Battles ---------------------------------------------------------------

    /** Sinks ships of some fleets, in an order of kinds. Returns what has been lost, as { kind: number }. */
    function sink(fleets, count, order) {
      const lost = {};
      for (let i = 0; i < count; i++) {
        const kind = order.find((id) => has(fleets, [id]));
        if (!kind) break;
        const k = indexOf(kind);
        fleets.reduce((a, b) => (b.ships[k] > a.ships[k] ? b : a)).ships[k]--;
        lost[kind] = (lost[kind] || 0) + 1;
      }
      return lost;
    }
    const lostText = (lost) => Object.entries(lost).map(([id, n]) => plural(n, rules.ships[indexOf(id)].name.toLowerCase())).join(' and ') || 'nothing';

    /** Two navies meet in a sea. Returns a report. */
    function fight(realmsHere, sea) {
      const sides = realmsHere.map((realm) => {
        const fleets = afloat(realm, sea.id);
        return { realm, id: realm.nation.id, fleets, base: strengthIn(realm, sea.id), play: playOf(realm, fleets) };
      });
      const lead = sides[0].base - sides[1].base;
      sides.forEach((side, i) => {
        side.cards = spend(leaderOf(side.realm, sea.id).admiral, i ? -lead : lead);
        side.isCancelled = Boolean(side.play) && sides[1 - i].play?.cancels === side.play.id;
        side.total = side.base + (side.play && !side.isCancelled ? side.play.adds : 0) + sum(side.cards);
      });
      const [winner, loser] = sides[0].total >= sides[1].total ? sides : [sides[1], sides[0]];
      const result = war.results.find((r) => winner.total - loser.total >= r.from);
      const breaks = result.morale && !winner.isCancelled ? winner.play?.breaks || 0 : 0;
      winner.lost = sink(winner.fleets, result.winner, war.firstLost);
      loser.lost = sink(loser.fleets, result.loser + breaks, war.firstLost);
      if (result.morale) {
        change(winner.id, 'morale', result.morale);
        change(loser.id, 'morale', -result.morale);
      }
      if (result.prestige) {
        changePrestige(winner.realm, result.prestige);
        changePrestige(loser.realm, -result.prestige);
      }
      const told = ({ id, base, play, isCancelled, cards, total }) => nameOf(id) + ' ' + base + (play ? ' + ' + play.name + ' ' + (isCancelled ? '0 (cancelled)' : play.adds) : '') + (cards.length ? ' + Battle Card' + (cards.length > 1 ? 's ' : ' ') + cards.join(' + ') : '') + ' = ' + total;
      const isWon = Boolean(result.from);
      const losses = sides.map((s) => nameOf(s.id) + ' lost ' + lostText(s.lost)).join(', ') + '.';
      announce((isWon ? winner : sides[0]).realm, (isWon ? 'has won a battle in the ' + sea.name + ' against ' + nameOf(loser.id) : 'has fought ' + nameOf(sides[1].id) + ' in the ' + sea.name + ', and nobody has won') + '. ' + losses);
      return {
        members: sides.map((s) => s.id),
        text: 'Battle in the ' + sea.name + '. ' + sides.map(told).join(', ') + '. ' + result.name + (isWon ? ' for ' + nameOf(winner.id) : '') + ': ' + losses
          + (result.morale ? ' Morale: ' + nameOf(winner.id) + ' +' + result.morale + ', ' + nameOf(loser.id) + ' −' + result.morale + '.' : '')
      };
    }

    /** The submarines of a realm go out against an enemy. Returns reports. */
    function hunt(realm, enemy) {
      const { id } = realm.nation;
      const chance = chanceOf(id, enemy);
      if (chance < 1) return [];
      const members = [id, enemy];
      const foe = realmOf(enemy);
      const isAtTrade = realm.navy.hunt === 'trade' || !foe || !has(foe.navy.fleets, war.firstHunted);
      const roll = between([1, 6]);
      const name = 'Submarines of ' + nameOf(id) + ': rolled ' + roll + ', and needed ' + chance + (chance > 1 ? ' or less' : '') + '. ';
      if (roll > chance) return [{ members, text: name + 'They come home with nothing.' }];
      if (isAtTrade) {
        change(enemy, 'morale', -war.raid);
        return [{ members, text: name + 'They sink merchant ships. ' + nameOf(enemy) + ': −' + war.raid + ' Morale.' }];
      }
      const lost = lostText(sink(foe.navy.fleets, 1, war.firstHunted));
      announce(realm, 'has sunk ' + lost + ' of ' + nameOf(enemy) + ' with its submarines!');
      return [{ members, text: name + 'They sink ' + lost + ' of ' + nameOf(enemy) + '.' }];
    }
    /** The number that the die may not pass, for submarines to sink something: what they can do, less what the enemy can do against them. */
    const chanceOf = (id, enemy) => Math.max(0, Math.min(6, getUndersea(id)[0][1] - getUndersea(enemy)[1][1]));

    /** The season ends at sea. Returns reports: { members, text }. */
    function resolve() {
      const reports = [];
      for (const realm of realms) realm.blockades = 0;
      for (const conflict of [...CONTENT.wars]) {
        const { members } = conflict;
        conflict.blockaders = [];
        const sides = members.map(realmOf);
        for (const sea of sides.every(Boolean) ? rules.seas : []) {
          const seeks = sides.map((r) => afloat(r, sea.id).some((f) => f.order === 'engage'));
          if (!seeks.includes(true)) continue;
          if (sides.every((r) => afloat(r, sea.id).length)) reports.push(fight(sides, sea));
          else if (sides.every((r) => fleetsIn(r, sea.id).length)) reports.push({ members, text: 'The ' + sea.name + ': the ships of ' + nameOf(members[seeks.indexOf(false)]) + ' stay in harbor, and there is no battle.' });
        }
        sides.forEach((realm, i) => {
          if (!realm) return;
          const enemy = members[1 - i];
          const fleet = realm.navy.fleets.find((f) => f.order === 'blockade' && sum(f.ships) && hasCoast(enemy, f.sea) && leadOver(realm, enemy, f.sea) >= rules.superiority);
          if (fleet) {
            conflict.blockaders.push(realm.nation.id);
            if (realmOf(enemy)) realmOf(enemy).blockades += war.blockade;
            else change(enemy, 'morale', -war.hunger);
            reports.push({ members, text: nameOf(realm.nation.id) + ' blockades ' + nameOf(enemy) + ' in the ' + rules.seas.find((s) => s.id === fleet.sea).name + ': −' + (realmOf(enemy) ? war.blockade + ' Consumer Goods.' : war.hunger + ' Morale.') });
          }
          reports.push(...hunt(realm, enemy));
        });
      }
      return reports;
    }

    // --- The admirals of the game ----------------------------------------------

    /** The sea to sail to next, on the shortest way to one that `isGoal` and is no further than `most` seas, or null. */
    function wayTo(realm, fleet, isGoal, most = Infinity) {
      const seen = new Set([fleet.sea]);
      let paths = [[fleet.sea]];
      for (let far = 0; paths.length && far < most; far++) {
        paths = paths.flatMap((path) => routesOf(realm, { sea: path[path.length - 1] }).filter((s) => !seen.has(s.id)).map((s) => {
          seen.add(s.id);
          return [...path, s.id];
        }));
        const found = paths.find((path) => isGoal(path[path.length - 1]));
        if (found) return found[1];
      }
      return null;
    }

    /** In a war they fight where they are stronger, hide where they are much weaker, and blockade where nobody is left. */
    function command(realm) {
      const { navy } = realm;
      const enemies = enemiesOf(realm.nation.id);
      const foes = enemies.map(realmOf).filter(Boolean);
      const foeIn = (sea) => Math.max(0, ...foes.map((r) => strengthIn(r, sea, true)));
      navy.tactic = '';
      navy.hunt = foes.some((r) => sum(navies.shipsOf(r))) && between([0, 1]) ? 'ships' : 'trade';
      for (const fleet of navy.fleets) Object.assign(fleet, { order: 'patrol', host: '' });
      for (const fleet of navy.fleets.filter((f) => sum(f.ships))) {
        const theirs = foeIn(fleet.sea);
        const lead = strengthIn(realm, fleet.sea, true) - theirs;
        const blocked = enemies.some((id) => hasCoast(id, fleet.sea) && leadOver(realm, id, fleet.sea) >= rules.superiority);
        if (theirs) {
          const isHiding = foes.every((r) => !afloat(r, fleet.sea).length);
          fleet.order = lead >= 1 ? (isHiding && blocked ? 'blockade' : 'engage') : lead < -war.caution ? 'harbor' : 'patrol';
        } else if (blocked) fleet.order = 'blockade';
        else {
          const own = navies.fleetStrength(realm, fleet);
          const next = wayTo(realm, fleet, (sea) => (foeIn(sea) || enemies.some((id) => hasCoast(id, sea))) && strengthIn(realm, sea, true) + own > foeIn(sea), war.range);
          if (next) sail(realm, fleet.name, next);
        }
      }
    }
    /** In peace they sail home. */
    function goHome(realm) {
      realm.navy.fleets.forEach((fleet, i) => {
        const home = rules.fleets[realm.nation.id][i].sea;
        const next = fleet.sea !== home && wayTo(realm, fleet, (sea) => sea === home);
        if (next) sail(realm, fleet.name, next);
      });
    }

    /** The seas where a realm and an enemy have something to fight over: { sea, ours, theirs, lead }. */
    const frontsOf = (realm, enemy) => rules.seas.filter((sea) => fleetsIn(realm, sea.id).length && (hasCoast(enemy, sea.id) || (realmOf(enemy) && fleetsIn(realmOf(enemy), sea.id).length)))
      .map((sea) => ({ sea, ours: strengthIn(realm, sea.id), theirs: realmOf(enemy) ? strengthIn(realmOf(enemy), sea.id) : 0, lead: leadOver(realm, enemy, sea.id) }));

    const setTactic = (realm, id) => { realm.navy.tactic = tacticOf(id) ? id : ''; };
    const setHunt = (realm, id) => { realm.navy.hunt = id === 'trade' ? 'trade' : 'ships'; };
    const huntChance = (realm, enemy) => chanceOf(realm.nation.id, enemy);

    return { drawCards, supply, leaderOf, playCards, resolve, command, goHome, frontsOf, setTactic, setHunt, huntChance };
  }

  Object.assign(window.GAME, { makeSeaWar });
})();

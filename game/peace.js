/*
 * Peace: who has the upper hand in a war, and how it ends. The Foreign Minister puts together what is
 * demanded and offered, the Head of State approves or rejects it, and then the enemy's Head of State
 * signs it or not. It is given what it needs by campaign.js.
 *
 * Terms are { asks, gives }: lists of what the enemy gives up, and of what one's own nation does. Each thing is a
 * string: 'reparations', 'battleship', 'humiliate', 'province:' with its name, or 'alliance:' with its name.
 */
(() => {
  const { CONTENT, nations, provinces } = window.GAME;
  const { war: { peace: rules }, wars } = CONTENT;
  const BATTLESHIP = CONTENT.navy.ships.findIndex((s) => s.id === 'battleship');

  function makePeaceTalks({ state, realms, warfare, change, changePrestige, trim, seasonOf, isPlayer, offices }) {
    const { warOf, isCapital } = warfare;
    const sum = (list) => list.reduce((a, b) => a + b, 0);
    const realmOf = (id) => realms.find((r) => r.nation.id === id);
    const nameOf = (id) => nations.find((n) => n.id === id).short;
    const enemyIn = (war, id) => war.members.find((m) => m !== id);
    const held = (war, id) => provinces.filter((v) => v.occupier?.id === id && v.nation.id === enemyIn(war, id));
    /** Whether the player holds an office of a nation. */
    const isOurs = (id, office) => Boolean(realmOf(id)) && isPlayer(realmOf(id), office);

    // --- The upper hand --------------------------------------------------------

    /** What counts for one side of a war: [[text, points], ...]. */
    function countsOf(war, id) {
      const { province, capital, blockade, tired, beaten } = rules.hand;
      const enemy = enemyIn(war, id);
      const land = held(war, id);
      return [
        [land.length + (land.length === 1 ? ' province held' : ' provinces held'), land.length * province],
        ['their capital held', land.some(isCapital) ? capital : 0],
        ['blockading them', war.blockaders?.includes(id) ? blockade : 0],
        ['their Morale is below ' + tired.below, CONTENT.statistics[enemy].morale < tired.below ? tired.adds : 0],
        ['they are beaten', war.beaten === enemy ? beaten : 0]
      ].filter(([, points]) => points);
    }
    /** By how much a side has the upper hand. */
    const handOf = (war, id) => sum(countsOf(war, id).map(([, n]) => n)) - sum(countsOf(war, enemyIn(war, id)).map(([, n]) => n));

    // --- Terms -----------------------------------------------------------------

    const provinceIn = (thing) => provinces.find((v) => 'province:' + v.name === thing);
    /** What `to` can be given by `from`. */
    function thingsOf(to, from) {
      const land = provinces.filter((v) => v.nation.id === from);
      const isHeld = (v) => v.occupier?.id === to;
      return [
        ...[...land.filter(isHeld), ...land.filter((v) => !isHeld(v))].map((v) => 'province:' + v.name),
        ...(CONTENT.statistics[from].industry > rules.reparations.loses ? ['reparations'] : []),
        ...(realmOf(to) && realmOf(from)?.navy.fleets.some((f) => f.ships[BATTLESHIP]) ? ['battleship'] : []),
        ...CONTENT.alliances.filter((a) => a.members.length > 1 && a.members.includes(from)).map((a) => 'alliance:' + a.name),
        'humiliate'
      ];
    }
    function priceOf(thing, to) {
      const province = provinceIn(thing);
      if (province) return (province.occupier?.id === to ? rules.costs.held : rules.costs.land) + (isCapital(province) ? rules.costs.capital : 0);
      return rules.costs[thing.split(':')[0]];
    }
    /** What terms are worth to the side that proposes them. */
    const worthOf = (id, enemy, { asks, gives }) => sum(asks.map((t) => priceOf(t, id))) - sum(gives.map((t) => priceOf(t, enemy)));
    const isPossible = (id, enemy, { asks, gives }) => asks.every((t) => thingsOf(id, enemy).includes(t)) && gives.every((t) => thingsOf(enemy, id).includes(t));
    /** What a nation does that gives something other than land, in words. */
    function deedOf(thing) {
      const [kind, name] = thing.split(':');
      return { alliance: 'leaves the ' + name, reparations: 'pays war reparations', battleship: 'surrenders a battleship', humiliate: 'is humiliated' }[kind];
    }
    function termsText(id, enemy, { asks, gives }) {
      const side = (who, things) => {
        const land = things.map(provinceIn).filter(Boolean).map((v) => v.name);
        const deeds = [...(land.length ? ['gives up ' + land.join(', ')] : []), ...things.filter((t) => !provinceIn(t)).map(deedOf)];
        return deeds.length ? nameOf(who) + ' ' + deeds.join(', ') + '.' : '';
      };
      return [side(enemy, asks), side(id, gives), asks.length + gives.length ? 'All other land goes back.' : 'White peace: all land goes back.'].filter(Boolean).join(' ');
    }

    /** What a Foreign Minister of the game puts together: as much as the upper hand is worth, or what the enemy will settle for. */
    function draft(war, id) {
      const enemy = enemyIn(war, id);
      const hand = handOf(war, id);
      const [to, from] = hand >= 0 ? [id, enemy] : [enemy, id];
      const land = held(war, to);
      const things = [...land.filter((v) => !isCapital(v)).map((v) => 'province:' + v.name), 'reparations', 'battleship', ...land.filter(isCapital).map((v) => 'province:' + v.name),
        'humiliate', ...thingsOf(to, from).filter((t) => t.startsWith('alliance:'))].filter((t) => thingsOf(to, from).includes(t));
      const need = Math.abs(hand);
      const chosen = [];
      const worth = () => sum(chosen.map((t) => priceOf(t, to)));
      for (const thing of things) {
        // A winner takes no more than they can, and a loser gives until it is enough
        if (hand >= 0 ? worth() + priceOf(thing, to) <= need : worth() < need) chosen.push(thing);
      }
      if (hand < 0) for (const thing of [...chosen]) if (worth() - priceOf(thing, to) >= need) chosen.splice(chosen.indexOf(thing), 1);
      return hand >= 0 ? { asks: chosen, gives: [] } : { asks: [], gives: chosen };
    }

    // --- Who agrees ------------------------------------------------------------

    /** Whether an enemy who is led by the game would sign. One that is beaten must. */
    const wouldSign = (war, id, terms) => worthOf(id, enemyIn(war, id), terms) <= handOf(war, id);
    /** The season from which a side can send its next petition. */
    const nextFor = (war, id) => (war.beaten === enemyIn(war, id) ? state.turn : (war.petitions?.[id] ?? war.turn) + rules.wait);
    /** Why no terms can be put together now, or ''. */
    function obstacle(realm, enemy) {
      const { id } = realm.nation;
      const war = warOf(id, enemy);
      if (realm.petition) return 'A petition is on the desk of the Head of State';
      if (state.turn < nextFor(war, id)) return 'The next petition can be sent in ' + seasonOf(nextFor(war, id));
      if (war.beaten) return '';
      return realm.political < rules.directives ? (isPlayer(realm, offices.foreign) ? 'Not enough Political Directives' : 'The Foreign Minister has no Political Directive') : '';
    }
    /** Why a head of state who is led by the game rejects terms, or ''. */
    function objection(realm, enemy, terms) {
      const war = warOf(realm.nation.id, enemy);
      if (war.beaten) return '';
      if (realm.prestige < rules.prestige) return 'The Head of State needs ' + rules.prestige + ' Prestige to make peace, and has ' + realm.prestige + '.';
      const least = handOf(war, realm.nation.id) - rules.patience;
      if (worthOf(realm.nation.id, enemy, terms) >= least) return '';
      return 'The Head of State rejects it: ' + (terms.gives.length ? 'we would give too much.' : 'we should demand more.');
    }

    // --- The end of a war ------------------------------------------------------

    /** Hands something over, for good. */
    function hand(thing, to, from) {
      const [kind, name] = thing.split(':');
      if (kind === 'province') warfare.take(provinceIn(thing), to);
      if (kind === 'reparations') {
        change(from, 'industry', -rules.reparations.loses);
        change(to, 'industry', rules.reparations.gains);
        if (realmOf(from)) trim(realmOf(from));
      }
      if (kind === 'battleship') {
        realmOf(from).navy.fleets.reduce((a, b) => (b.ships[BATTLESHIP] > a.ships[BATTLESHIP] ? b : a)).ships[BATTLESHIP]--;
        realmOf(to).navy.fleets[0].ships[BATTLESHIP]++;
      }
      if (kind === 'alliance') {
        state.broken.push({ alliance: name, member: from });
        breakAlliances([{ alliance: name, member: from }]);
      }
      if (kind === 'humiliate') {
        change(from, 'stability', -rules.humiliation.stability);
        if (realmOf(to)) changePrestige(realmOf(to), rules.humiliation.prestige);
      }
    }
    const breakAlliances = (list) => {
      for (const { alliance, member } of list) for (const a of CONTENT.alliances) if (a.name === alliance) a.members = a.members.filter((m) => m !== member);
    };

    /** Both have signed. Returns a report. */
    function settle(war, id, terms) {
      const enemy = enemyIn(war, id);
      const worth = worthOf(id, enemy, terms);
      const text = termsText(id, enemy, terms);
      const winner = war.beaten ? id : worth > 0 ? id : worth < 0 ? enemy : '';
      const [realm, other] = [realmOf(id), realmOf(enemy)];
      if (realm && !war.beaten) changePrestige(realm, -rules.prestige - (worth < 0 ? rules.shame : 0));
      if (other && worth > 0) changePrestige(other, -rules.shame);
      for (const r of [realm, other]) if (r) Object.assign(r, { petition: null, offer: null });
      return warfare.makePeace(war, winner, text, () => {
        for (const thing of terms.asks) hand(thing, id, enemy);
        for (const thing of terms.gives) hand(thing, enemy, id);
      });
    }

    /** Terms that the head of state has approved go to the enemy. Returns { isSigned, text }, with isSigned null if they think about it. */
    function send(war, id, terms) {
      const enemy = enemyIn(war, id);
      if (war.beaten) return { isSigned: true, text: settle(war, id, terms).text };
      war.petitions = { ...war.petitions, [id]: state.turn };
      if (isOurs(enemy, offices.state)) {
        realmOf(enemy).offer = { from: id, terms };
        return { isSigned: null, text: nameOf(id) + ' proposes peace. ' + termsText(id, enemy, terms) + ' It waits on your desk.' };
      }
      if (wouldSign(war, id, terms)) return { isSigned: true, text: settle(war, id, terms).text };
      return { isSigned: false, text: nameOf(enemy) + ' has refused the peace that ' + nameOf(id) + ' proposed.' };
    }

    /** The Foreign Minister sends terms to the Head of State, who sends them on. Returns { isSigned, text }. */
    function propose(realm, enemy, terms, isSure = false) {
      const { id } = realm.nation;
      const war = warOf(id, enemy);
      if (!war || obstacle(realm, enemy) || !isPossible(id, enemy, terms)) return null;
      if (!war.beaten) realm.political -= rules.directives;
      if (isPlayer(realm, offices.state)) {
        realm.petition = { enemy, terms };
        return { isSigned: null, text: 'The Foreign Minister has put together terms for ' + nameOf(enemy) + '. They wait for your approval.' };
      }
      const why = isSure ? '' : objection(realm, enemy, terms);
      return why ? { isSigned: false, text: why } : send(war, id, terms);
    }
    /** Another office asks for peace. Returns what comes of it, in words. */
    const ask = (realm, enemy) => propose(realm, enemy, draft(warOf(realm.nation.id, enemy), realm.nation.id), realm.prestige >= rules.prestige)?.text || '';

    // --- The desk of the Head of State -----------------------------------------

    const getPetition = (realm) => (realm.petition && warOf(realm.nation.id, realm.petition.enemy) ? realm.petition : null);
    const getOffer = (realm) => (realm.offer && warOf(realm.nation.id, realm.offer.from) ? realm.offer : null);
    /** Why a petition cannot be approved, or ''. */
    const approvalObstacle = (realm) => (realm.prestige < rules.prestige && !warOf(realm.nation.id, realm.petition.enemy).beaten ? 'Not enough Prestige' : '');
    function decide(realm, isApproved) {
      const { enemy, terms } = realm.petition;
      const war = warOf(realm.nation.id, enemy);
      if (isApproved && approvalObstacle(realm)) return null;
      realm.petition = null;
      realm.rejected = isApproved ? null : state.turn;
      return isApproved ? send(war, realm.nation.id, terms) : { isSigned: false, text: 'You have rejected the terms. They have not been sent.' };
    }
    function reply(realm, isSigned) {
      const { from, terms } = realm.offer;
      realm.offer = null;
      if (!isSigned) return { isSigned, text: 'You have refused the peace that ' + nameOf(from) + ' proposed.' };
      return { isSigned, text: settle(warOf(realm.nation.id, from), from, terms).text };
    }

    // --- Seasons ---------------------------------------------------------------

    const whoever = (war, id) => realmOf(id) && (isOurs(id, offices.state) || isOurs(id, offices.foreign)) && war.members.includes(id);
    /** A nation is beaten, and the winner says how the war ends: the player has a season for it. Returns a report. */
    function dictate(war, winner) {
      war.beaten = enemyIn(war, winner);
      if (!whoever(war, winner)) return settle(war, winner, draft(war, winner));
      const realm = realmOf(winner);
      realm.petition = isOurs(winner, offices.state) ? { enemy: war.beaten, terms: draft(war, winner) } : null;
      return { members: war.members, text: nameOf(war.beaten) + ' is beaten, and has to sign what you demand. Decide the peace this season, or others will.' };
    }
    /** The season ends: what has been left on a desk is refused, and those who are beaten sign. Returns reports. */
    function close() {
      const reports = [];
      for (const realm of realms) {
        if (getOffer(realm)) reports.push({ members: [realm.nation.id], text: 'You gave no answer to ' + nameOf(realm.offer.from) + ', and the war goes on.' });
        Object.assign(realm, { offer: null, petition: null });
      }
      for (const war of wars.filter((w) => w.beaten)) reports.push(settle(war, enemyIn(war, war.beaten), draft(war, enemyIn(war, war.beaten))));
      return reports;
    }
    /** A season begins: the Foreign Ministers of the game ask for peace when their people are tired or the war is long. Returns reports. */
    function open() {
      const reports = [];
      for (const war of [...wars]) {
        for (const id of war.members) {
          if (!wars.includes(war) || war.beaten || isOurs(id, offices.foreign) || state.turn < nextFor(war, id)) continue;
          const realm = realmOf(id);
          const enemy = enemyIn(war, id);
          const isTired = CONTENT.statistics[id].morale <= rules.tired.morale || state.turn - war.turn >= rules.tired.seasons;
          if (!isTired || (realm && (obstacle(realm, enemy) || realm.prestige < rules.prestige || state.turn < (realm.rejected ?? -rules.wait) + rules.wait))) continue;
          const terms = draft(war, id);
          if (!wouldSign(war, id, terms)) continue; // they have not enough to give
          const { text } = realm ? propose(realm, enemy, terms, true) : send(war, id, terms);
          reports.push({ members: war.members, text });
        }
      }
      return reports;
    }

    /** All that a desk shows about a war: the upper hand, and what can be demanded and offered. */
    function talksWith(realm, enemy) {
      const { id } = realm.nation;
      const war = warOf(id, enemy);
      const priced = (to, from) => thingsOf(to, from).map((thing) => ({ thing, price: priceOf(thing, to), isHeld: provinceIn(thing)?.occupier?.id === to }));
      return { ours: countsOf(war, id), theirs: countsOf(war, enemy), hand: handOf(war, id), isBeaten: war.beaten === enemy, asks: priced(id, enemy), gives: priced(enemy, id) };
    }
    /** What would come of terms: what they are worth, and why each head of state would say no, or ''. */
    const judge = (realm, enemy, terms) => ({
      worth: worthOf(realm.nation.id, enemy, terms),
      objection: objection(realm, enemy, terms),
      isSigned: wouldSign(warOf(realm.nation.id, enemy), realm.nation.id, terms)
    });

    function restore(realm, kept) {
      const isTerms = (t) => Array.isArray(t?.asks) && Array.isArray(t.gives);
      const { petition, offer, rejected } = kept;
      const { id } = realm.nation;
      if (isTerms(petition?.terms) && warOf(id, petition.enemy) && isPossible(id, petition.enemy, petition.terms)) realm.petition = petition;
      if (isTerms(offer?.terms) && warOf(id, offer.from) && isPossible(offer.from, id, offer.terms)) realm.offer = offer;
      if (Number.isInteger(rejected)) realm.rejected = rejected;
    }

    return { obstacle, propose, ask, getPetition, getOffer, approvalObstacle, decide, reply, dictate, close, open, talksWith, judge, termsText, breakAlliances, restore };
  }

  Object.assign(window.GAME, { makePeaceTalks });
})();

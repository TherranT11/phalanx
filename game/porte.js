/*
 * The Sublime Porte: the treasury of the Ottoman Empire, the suspicion of the Sultan, and the
 * edicts of the Grand Vizier. What they are is in data/porte.js. Here is how they work, and what the
 * game does when the player holds another office.
 */
(() => {
  const { CONTENT } = window.GAME;
  const rules = CONTENT.porte;

  /** `campaign` gives what the porte needs from the rest of the rules. */
  function makePorte({ state, between, yearOf, moodOf, appoint, change, gain, gainsText, announce, openBills, bearableBills, enact, needOf, sway, nameOf }) {
    const isPorte = ({ nation }) => Boolean(CONTENT.parliament.nations[nation.id]?.isPorte);
    const newPorte = () => ({ gold: rules.gold.start, debt: rules.debt.start, suspicion: rules.suspicion.start, revolution: rules.revolution.start, hasDealt: false, early: 0 }); // hasDealt: whether it has borrowed or repaid this season. early: what the revolution begins with, or how many of its first points do not count
    /** Whether the Sultan shares his power. Then he signs everything. */
    const isFree = (realm) => realm.laws.some((law) => law.id === rules.constitution);

    /** Whether gold, debt, suspicion or revolution matters now: the last two end with the constitution, and the last begins in its year. */
    const counts = (realm, what) => !((what === 'suspicion' || what === 'revolution') && isFree(realm)) && !(what === 'revolution' && yearOf(state.turn) < rules.revolution.from);

    /** Changes gold, debt, suspicion or revolution, within their limits. */
    function add(realm, what, by) {
      if (!counts(realm, what)) return;
      if (what === 'revolution' && by > 0 && realm.porte.early < 0) {
        const lost = Math.min(by, -realm.porte.early);
        realm.porte.early += lost;
        by -= lost;
      }
      realm.porte[what] = Math.max(0, Math.min(rules[what].most, realm.porte[what] + by));
    }

    /** What the die must be higher than, for the Sultan to sign. What calms him he always signs. */
    const doubtOf = (realm, edict) => (isFree(realm) || edict.willing || edict.effects.suspicion < 0 ? 0 : realm.porte.suspicion + (edict.hated || 0));
    const chanceOf = (realm, edict) => Math.max(0, 6 - doubtOf(realm, edict)) / 6;
    const edictObstacle = (realm, edict) => (realm.hasVoted ? 'One edict each season' : realm.porte.gold < edict.cost ? 'Not enough Gold'
      : chanceOf(realm, edict) ? '' : 'The Sultan would never sign this now');

    /** Lays an edict before the Sultan. Gold is spent only if he signs. Returns { roll, doubt, isPassed }, or null if it cannot be. */
    function issue(realm, edict) {
      if (edictObstacle(realm, edict) || !openBills(realm).includes(edict)) return null;
      realm.hasVoted = true;
      const doubt = doubtOf(realm, edict);
      const roll = doubt ? between([1, 6]) : 0;
      const isPassed = !doubt || roll > doubt;
      if (isPassed) {
        add(realm, 'gold', -edict.cost);
        enact(realm, edict, 'has issued an edict: ' + edict.name + '.');
        if (isFree(realm)) Object.assign(realm.porte, { suspicion: 0, revolution: 0 });
      }
      return { roll, doubt, isPassed };
    }

    const loanObstacle = (realm) => (realm.porte.hasDealt ? 'One deal with the banks each season' : '');
    const repayObstacle = (realm) => loanObstacle(realm) || (realm.porte.gold < rules.repay.gold ? 'Not enough Gold' : realm.porte.debt < rules.repay.debt ? 'There is no debt' : '');
    /** Borrows from a power. Unless `isQuiet`, it is won over for the next foreign ambition. */
    function borrow(realm, loan, isQuiet = false) {
      if (loanObstacle(realm)) return;
      realm.porte.hasDealt = true;
      gain(realm, { ...loan.effects, ...(isQuiet ? {} : { visit: loan.id }) });
    }
    function repay(realm) {
      if (repayObstacle(realm)) return;
      realm.porte.hasDealt = true;
      add(realm, 'gold', -rules.repay.gold);
      add(realm, 'debt', -rules.repay.debt);
    }

    const { revolution } = rules;
    /** What moves the revolution each season, as things are: some of `signs`. */
    const signsOf = (realm) => revolution.signs.filter(({ statistic, people, atMost, atLeast }) => {
      const value = statistic ? CONTENT.statistics[realm.nation.id][statistic] : people ? moodOf(realm, people) : realm.porte.suspicion;
      return atMost ? value <= atMost : value >= atLeast;
    });
    /** The constitution comes back by force. */
    function revolt(realm) {
      realm.laws.push({ id: rules.constitution, turn: state.turn });
      realm.porte.suspicion = 0;
      realm.porte.revolution = 0;
      gain(realm, revolution.effects);
      for (const [office, id] of Object.entries(revolution.ministers)) appoint(realm, office, id);
      announce(realm, revolution.news);
      return ['Revolution! The army in Macedonia has made the Sultan restore the constitution, and the Young Turks choose new ministers. ' + gainsText(revolution.effects)];
    }
    /** A season of the Young Turks. Returns sentences. */
    function runRevolution(realm) {
      if (!counts(realm, 'revolution')) return [];
      if (realm.porte.early > 0) {
        add(realm, 'revolution', realm.porte.early);
        realm.porte.early = 0;
      }
      const before = realm.porte.revolution;
      const signs = signsOf(realm);
      add(realm, 'revolution', signs.reduce((sum, { by }) => sum + by, 0));
      const now = realm.porte.revolution;
      if (Math.max(before, now) >= revolution.most) return revolt(realm);
      if (now === before) return [];
      const why = signs.filter(({ by }) => (by > 0) === (now > before)).map(({ text }) => text).join(', and ');
      return ['The Young Turks ' + (now > before ? 'gain' : 'lose') + ' followers, as ' + why + ': Revolution ' + now + ' of ' + revolution.most + '.'
        + (now >= revolution.warning && now > before ? ' The army in Macedonia is plotting.' : '')];
    }

    const interestOf = (realm) => Math.floor(realm.porte.debt / rules.debt.interest);
    /** A season begins at the treasury. Returns sentences. */
    function runTreasury(realm) {
      if (!isPorte(realm)) return [];
      const news = [];
      realm.porte.hasDealt = false;
      add(realm, 'gold', rules.gold.each);
      if (state.turn % 4 === 0 && interestOf(realm)) {
        const interest = interestOf(realm);
        const unpaid = Math.max(0, interest - realm.porte.gold);
        add(realm, 'gold', -interest);
        add(realm, 'debt', unpaid);
        news.push('The banks of Europe took ' + interest + ' Gold of interest' + (unpaid ? '. What we could not pay is new debt: +' + unpaid : '') + '.');
      }
      if (state.turn % 4 === 0) {
        const people = rules.nationalism[between([0, rules.nationalism.length - 1])];
        if (sway(realm, people, -1)) news.push('Nationalism spreads among the ' + nameOf(realm, people) + ': −1 Mood.');
        if (Math.min(...realm.moods) < 3) {
          change(realm.nation.id, 'stability', -rules.unrest);
          news.push('Unrest in the provinces: −' + rules.unrest + ' Stability, as a people is angry.');
        }
      }
      if (realm.porte.debt >= rules.debt.most) {
        for (const [statistic, by] of Object.entries(rules.bankrupt)) change(realm.nation.id, statistic, by);
        realm.porte.debt = rules.debt.after;
        realm.porte.gold = 0;
        add(realm, 'revolution', revolution.bankrupt);
        announce(realm, 'is bankrupt!');
        news.push('The state is bankrupt: ' + gainsText(rules.bankrupt));
      }
      return [...news, ...runRevolution(realm)];
    }

    /** What the game does as Grand Vizier: each spring, and when a people is angry. Returns sentences. */
    function actAsVizier(realm, wish) {
      const { porte } = realm;
      if (porte.debt > rules.debt.after && porte.gold > 5) repay(realm);
      const isPressed = porte.revolution >= revolution.warning;
      if (!wish && state.turn % 4 && Math.min(...realm.moods) > 2 && !isPressed) return [];
      const open = bearableBills(realm).filter((e) => chanceOf(realm, e) >= 0.5 && !(porte.revolution < e.remedy));
      const remedies = isPressed && between([0, 1]) ? open.filter((e) => e.remedy) : []; // he does not always see it coming
      const calming = porte.suspicion > 2 ? open.filter((e) => e.effects.suspicion < 0) : [];
      const pleasing = open.filter((e) => e.pleases.includes(wish));
      const wanted = [pleasing, remedies, calming, open].find((list) => list.length);
      if (!wanted) return [];
      const edict = wanted.reduce((best, e) => (needOf(realm, e) < needOf(realm, best) ? e : best));
      if (porte.gold < edict.cost) {
        if (porte.debt + 2 < rules.debt.most - 2 && !loanObstacle(realm)) {
          const loan = rules.loans[between([0, rules.loans.length - 1])];
          borrow(realm, loan, Boolean(realm.visit));
          return ['The Grand Vizier has borrowed from ' + loan.name + ': ' + gainsText(loan.effects)];
        }
        return [];
      }
      return [issue(realm, edict).isPassed ? 'The Grand Vizier has issued an edict: ' + edict.name + '. ' + gainsText(edict.effects)
        : 'The Sultan would not sign an edict: ' + edict.name + '.'];
    }

    function restore(realm, kept) {
      if (Number.isInteger(kept?.early)) realm.porte.early = kept.early;
      for (const what of ['gold', 'debt', 'suspicion', 'revolution']) {
        if (Number.isInteger(kept?.[what]) && kept[what] >= 0 && kept[what] <= rules[what].most) realm.porte[what] = kept[what];
      }
      realm.porte.hasDealt = Boolean(kept?.hasDealt);
    }

    return { isPorte, newPorte, isFree, counts, signsOf, add, doubtOf, chanceOf, edictObstacle, issue, loanObstacle, repayObstacle, borrow, repay, interestOf, runTreasury, actAsVizier, restore };
  }

  Object.assign(window.GAME, { makePorte });
})();

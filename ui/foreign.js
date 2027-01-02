/*
 * The desk of the Foreign Minister: the alliances and wars of their nation, and its foreign
 * ambitions, which they try to fulfil with political directives and a roll of the die.
 */
(() => {
  const { CONTENT, nations, campaign, desks, parts } = window.GAME;
  const { make, button, panel, dossier, die, handLines } = parts;
  const { mine, applies, bonusOf, effectsText, SUCCESS } = campaign;

  const nameOf = (id) => nations.find((n) => n.id === id).short;

  /** The alliances or wars of a nation, as lines. */
  function relations(title, list, nation) {
    const ours = list.filter((r) => r.members.length > 1 && r.members.includes(nation.id));
    return [make('h3', '', title), ...(ours.length ? ours.map(({ name, year, renewed, members }) => {
      const line = make('p', 'relation');
      line.append(make('b', '', name + ' (' + year + (renewed ? ', renewed ' + renewed : '') + ')'), make('span', '', members.map(nameOf).join(', ')));
      return line;
    }) : [make('p', 'faint', 'N/A')])];
  }

  const signed = (n) => (n > 0 ? ' + ' : ' − ') + Math.abs(n);
  const actions = make('div', 'actions');
  const standing = make('div'); // alliances and wars
  const history = make('section', 'history'); // the attempts so far
  const terms = {}; // the terms that are being put together, by enemy: { asks, gives }
  let answer = null; // what came of the last ones: { isSigned, text }
  let last = null; // the last attempt made while the window is open: { ambition, roll, bonus, isSuccess }

  function result() {
    const { ambition, roll, bonus, isSuccess } = last;
    const box = make('div', 'result ' + (isSuccess ? 'won' : 'lost'));
    const words = make('p');
    words.append(make('b', '', isSuccess ? 'Success!' : 'Failure.'),
      ' ' + ambition.name + ': rolled ' + roll + (bonus ? signed(bonus) + ' = ' + (roll + bonus) : '') + ', and needed ' + (ambition.success || SUCCESS) + '. ' + (isSuccess ? (ambition.partner ? 'Now ' + nameOf(ambition.partner.nation) + ' has to approve, by the end of ' + campaign.seasonOf(campaign.state.turn + CONTENT.patience) + '. Otherwise what you have spent is lost.' : effectsText(ambition)) : 'You can try again in ' + campaign.seasonOf(campaign.waitOf(ambition)) + '.'));
    box.setAttribute('role', 'status');
    box.append(die(roll), words);
    return box;
  }

  const isShown = (bonus) => !bonus.answered || applies(bonus); // what depends on a world event is not told before

  function ambitionCard(ambition) {
    const card = make('article', 'ambition');
    const title = make('h3', '', ambition.name);
    title.append(make('span', 'price', ambition.cost + (ambition.cost === 1 ? ' Political Directive' : ' Political Directives') + (ambition.morale ? ', −' + ambition.morale + ' Morale' : '')));
    const bonuses = make('ul');
    bonuses.append(...ambition.bonuses.filter(isShown).map((bonus) => make('li', applies(bonus) ? 'on' : '', '+1 if ' + bonus.text + '.')),
      ...(ambition.penalties || []).filter(isShown).map((penalty) => make('li', 'penalty' + (applies(penalty) ? ' on' : ''), '−1 if ' + penalty.text + '.')));
    const bonus = bonusOf(ambition);
    const needed = ambition.success || SUCCESS;
    const good = campaign.facesFor(ambition);
    const odds = make('p', 'odds', 'Roll 1D6' + (bonus ? signed(bonus) : '') + '. Success on ' + (bonus ? needed + ' or more' : [4, 5, 6].filter((n) => n >= needed).join(', ')) + '. ');
    odds.append(make('b', '', 'Chance now: ' + Math.round(good / 6 * 100) + '%'));
    const gains = make('p', 'gains', 'Result: ');
    gains.append(make('b', '', effectsText(ambition)));
    const roll = button('give', 'Roll the Die', () => {
      last = { ambition, ...campaign.attempt(ambition) };
      refresh();
    }, ambition.name + ': Roll the Die');
    const wait = campaign.waitOf(ambition);
    if (ambition.partner && campaign.ambitionObstacle(ambition) === 'It waits for an answer') roll.textContent = 'Waiting for an answer';
    if (wait) roll.textContent = 'Try again in ' + campaign.seasonOf(wait);
    roll.title = wait ? 'After a failure, an ambition has to wait' : !good ? 'No roll can succeed now' : campaign.ambitionObstacle(ambition);
    roll.disabled = Boolean(roll.title);
    const { partner } = ambition;
    const notes = [...(partner ? ['If the die succeeds, the Foreign Minister of ' + nameOf(partner.nation) + ' has to approve, for ' + partner.cost + ' Political Directives. Otherwise what you spent is lost.'] : []), ...(ambition.closes ? ['Until the end of ' + ambition.closes] : []), ...(ambition.against ? ['If it fails: a Casus Belli against ' + ambition.against.map(nameOf).join(' and ')] : [])];
    card.append(title, make('p', 'faint', ambition.about), ...(notes.length ? [make('p', 'faint term', notes.join(' · '))] : []), gains, bonuses, odds, roll);
    return card;
  }

  /** What the Foreign Minister of another nation asks us to approve. */
  function requestCard() {
    const request = campaign.getRequest();
    if (!request) return [];
    const { from, until, ambition } = request;
    const { cost } = ambition.partner;
    const card = make('article', 'matter request-card');
    const answers = make('div', 'answers');
    answers.append(...[[true, 'Approve', campaign.consentObstacle() || '−' + cost + ' Political Directives'], [false, 'Reject', 'What ' + nameOf(from) + ' spent is lost']].map(([isApproved, label, about]) => {
      const b = button('give', '', () => {
        campaign.consent(isApproved);
        last = null;
        refresh();
      }, ambition.name + ': ' + label);
      b.append(make('b', '', label), make('small', '', about));
      b.disabled = isApproved && Boolean(campaign.consentObstacle());
      return b;
    }));
    const gains = make('p', '', 'Result: ');
    gains.append(make('b', '', effectsText(ambition)));
    card.append(make('small', '', 'A Request from ' + nameOf(from)), make('h3', '', ambition.name), gains,
      make('p', 'faint', 'Approve it for ' + cost + ' Political Directives by the end of ' + campaign.seasonOf(until) + '. Otherwise it is lost.'), answers);
    return [card];
  }

  /** What can be saved up for: the ambitions of the next years, and what others wait for. */
  function horizon() {
    const coming = campaign.getComingAmbitions();
    if (!coming.length) return [];
    const list = make('ul');
    list.append(...coming.map(({ ambition, wants }) => {
      const line = make('li', '', ambition.name + ' ');
      line.append(make('span', 'faint', [ambition.cost + (ambition.cost === 1 ? ' Political Directive' : ' Political Directives'), ...(ambition.opens > campaign.yearOf(campaign.state.turn) ? ['from ' + ambition.opens] : []),
        ...(wants.length ? ['once ' + wants.join(', and ')] : [])].join(' · ')));
      return line;
    }));
    const box = make('section', 'history');
    box.append(make('h3', '', 'On the Horizon'), list);
    return [box];
  }

  const NAMES = { reparations: 'War Reparations', battleship: 'A Battleship', humiliate: 'Humiliation' };
  function thingText(thing) {
    const [kind, name] = thing.split(':');
    return kind === 'alliance' ? 'Leave the ' + name : name || NAMES[kind];
  }
  const ABOUT = {
    reparations: '−' + CONTENT.war.peace.reparations.loses + ' Industrial Production for who pays, +' + CONTENT.war.peace.reparations.gains + ' for who is paid.',
    battleship: 'It joins the first fleet of who gets it.',
    humiliate: '−' + CONTENT.war.peace.humiliation.stability + ' Stability for who is humiliated, +' + CONTENT.war.peace.humiliation.prestige + ' Prestige for the other.',
    alliance: 'The nation leaves this alliance for good.'
  };

  /** The table of peace with an enemy: who has the upper hand, and the terms. */
  function peaceCard(enemy) {
    const talks = campaign.talksWith(enemy);
    const mineOnly = (list, open) => list.filter((t) => open.some((o) => o.thing === t));
    const now = terms[enemy] || { asks: [], gives: [] };
    const chosen = terms[enemy] = { asks: mineOnly(now.asks, talks.asks), gives: mineOnly(now.gives, talks.gives) };
    const card = make('article', 'matter peace');
    const change = (act, label) => {
      act();
      answer = null;
      refresh();
      actions.querySelector('[aria-label="' + label + '"]')?.focus();
    };
    /** What one side can give: buttons, and a list of the land that the other does not hold. */
    const choices = (key, title, open) => {
      const row = make('div', 'hand');
      const isOn = (t) => chosen[key].includes(t);
      const isFar = (o) => o.thing.startsWith('province:') && !o.isHeld && !isOn(o.thing);
      const label = (o) => title + ': ' + thingText(o.thing);
      row.append(...open.filter((o) => !isFar(o)).map((o) => {
        const b = button('card-choice', '', () => change(() => { chosen[key] = isOn(o.thing) ? chosen[key].filter((t) => t !== o.thing) : [...chosen[key], o.thing]; }, label(o)), label(o));
        b.append(make('b', '', o.price), make('span', '', thingText(o.thing)));
        b.title = ABOUT[o.thing.split(':')[0]] || (o.isHeld ? 'It is held already.' : 'It is not held, so it costs more.');
        b.setAttribute('aria-pressed', isOn(o.thing));
        return b;
      }));
      const far = open.filter(isFar);
      const select = make('select');
      select.setAttribute('aria-label', title + ': other land');
      select.append(new Option('Other land…', ''), ...far.map((o) => new Option(thingText(o.thing) + ' (' + o.price + ')', o.thing)));
      select.addEventListener('change', () => change(() => { chosen[key].push(select.value); }, title + ': other land'));
      return [make('h3', '', title), row, ...(far.length ? [select] : [])];
    };
    const { worth, objection, isSigned } = campaign.judgeTerms(enemy, chosen);
    const why = campaign.warObstacle(enemy);
    const verdict = (text, isGood) => make('p', isGood ? 'won' : 'lost', text);
    const send = button('give', why || 'Send to the Head of State', () => {
      answer = { enemy, ...campaign.proposePeace(enemy, chosen) };
      delete terms[enemy];
      refresh();
    }, 'Peace with ' + nameOf(enemy) + ': Send');
    send.disabled = Boolean(why || objection);
    const price = make('span', 'price', talks.isBeaten ? 'Free' : CONTENT.war.peace.directives + ' Political Directive');
    const title = make('h3', '', 'Peace with ' + nameOf(enemy));
    title.append(price);
    card.append(title, ...handLines(talks, enemy), ...choices('asks', 'We demand', talks.asks), ...choices('gives', 'We offer', talks.gives),
      make('p', 'terms', campaign.termsText(mine().nation.id, enemy, chosen)),
      make('p', '', 'Worth ' + (worth < 0 ? '−' + -worth : worth) + ' of our ' + (talks.hand < 0 ? '−' + -talks.hand : talks.hand) + '.'),
      verdict(objection || 'Our Head of State approves.', !objection),
      verdict(nameOf(enemy) + (isSigned ? (talks.isBeaten ? ' has to sign.' : ' would sign.') : ' would refuse: it is ' + (worth - talks.hand) + ' too much.'), isSigned),
      send, make('p', 'faint', talks.isBeaten ? 'They are beaten. If nothing is sent this season, the peace is made without you.' : 'If they refuse, the next petition has to wait ' + CONTENT.war.peace.wait + ' seasons.'));
    return card;
  }
  /** The wars of the nation, and what came of the last petition. */
  function peaceSection() {
    const enemies = campaign.getEnemies();
    const box = answer && make('div', 'result ' + (answer.isSigned ? 'won' : 'lost'));
    if (box) {
      const words = make('p');
      words.append(make('b', '', answer.isSigned ? 'Peace!' : 'No peace.'), ' ' + answer.text);
      box.setAttribute('role', 'status');
      box.append(words);
    }
    return [...(box ? [box] : []), ...(enemies.length ? [make('h3', 'part', 'Peace'), ...enemies.map(peaceCard), make('h3', 'part', 'Foreign Ambitions')] : [])];
  }

  function refresh() {
    const open = campaign.getOpenAmbitions();
    const attempts = campaign.getAttempts();
    const cards = make('div', 'ambitions rows');
    const asked = campaign.getRequest()?.ambition.id; // shown as a request already
    cards.append(...open.filter((a) => a.id !== asked).map(ambitionCard));
    const status = make('div', 'purse', 'Available Political Directives: ');
    const { nation } = mine();
    const granted = CONTENT.production.points[nation.id][CONTENT.production.kinds.indexOf('Political Directives')];
    status.append(make('b', '', mine().political), make('p', 'faint', 'The Armaments Minister has assigned you ' + (granted || 'none') + ' this season.'));
    standing.replaceChildren(...relations('Current Alliances', CONTENT.alliances, nation), ...relations('Current Wars', CONTENT.wars, nation));
    const list = make('ul');
    list.append(...attempts.map(({ ambition, turn, isSuccess }) => {
      const line = make('li', '', campaign.seasonOf(turn) + ': ' + ambition.name + ' ');
      line.append(make('b', isSuccess ? 'won' : 'lost', isSuccess ? '[SUCCESS]' : '[FAILED]'));
      if (isSuccess) line.append(make('span', 'faint', effectsText(ambition)));
      return line;
    }));
    history.replaceChildren(make('h3', '', 'History of Foreign Ambitions'), attempts.length ? list : make('p', 'faint', 'No ambition has been tried yet.'));
    actions.replaceChildren(status, ...requestCard(), ...peaceSection(), ...(last ? [result()] : []), cards,
      ...(open.length ? [] : [make('p', 'faint', 'There is no ambition to try now.')]), ...horizon());
  }

  desks['Foreign Minister'] = (player) => {
    last = null;
    answer = null;
    refresh();
    const portfolio = dossier(player, [], [standing]);
    portfolio.querySelector('.dossier').after(history);
    return [
      portfolio,
      panel('Foreign Ambitions', actions)
    ];
  };
})();

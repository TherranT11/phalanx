/*
 * The Senate page: the chamber with its 100 seats, the bills before it, and its record.
 * Only for an era with a Senate; see game/senate.js for what each button does.
 */
(() => {
  const {
    $, PEOPLE, game, changed, make, dateOf, roleOf, kinNote, lineageOf, electedIn, nextElection, rulersOf, textButton: button, openSheet,
    HAS_SENATE, BILLS, billNamed, billTitle, senateOf, houseOf, seatsOf, votesOn, effectsOf, honorOf, victoryFor, speaker, briber, presider, freeSlots,
    speechProblem, bribeProblem, voteProblem, giveSpeech, bribeParty, callVote, nextSession, lawBefore
  } = window.PHALANX;
  const SENATE = window.EMPIRE_SENATE;

  const VOTES = { aye: ['#2e5e4e', 'Aye'], abstain: ['#6e6254', 'Abstain'], nay: ['#8b2e2e', 'Nay'] };
  // Five rows around the podium, the inner first: 100 seats
  const ROWS = [[14, 140], [17, 182], [20, 224], [23, 266], [26, 308]];
  const CENTRE = { x: 350, y: 325 };

  /** Places from left to right, so that each party fills a wedge of the chamber. */
  const PLACES = ROWS.flatMap(([count, radius], row) => Array.from({ length: count }, (_, k) => {
    const across = k / (count - 1);
    const angle = Math.PI * (1 - across);
    return { across, row, x: CENTRE.x + radius * Math.cos(angle), y: CENTRE.y - radius * Math.sin(angle) };
  })).sort((a, b) => a.across - b.across || a.row - b.row);

  let bill = BILLS[0]; // the one being looked at
  let lawSeen = null; // the last to be put in front of the player
  let onlyParty = null; // the others are dimmed
  let chosen = null; // a seat
  let byVote = null; // colour by vote: 'now' for how they lean, 'roll' for the last vote
  let seenOn = 0; // the turn the page was last filled

  function svg(tag, attributes, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /** Text with **names** in bold. */
  function withBold(el, text) {
    text.split('**').forEach((bit, i) => el.append(i % 2 ? make('strong', '', bit) : bit));
    return el;
  }

  const shownVotes = () => (byVote === 'roll' ? senateOf(game.player).roll.votes : votesOn(bill, game.player));

  /** 'Gens Valeria', for a Roman. */
  function gensOf(name) {
    const family = name.split(' ')[1];
    return game.player.id === 'rome' && /ius$/.test(family) ? 'Gens ' + family.replace(/us$/, 'a') : null;
  }

  function buildChamber() {
    const arcs = svg('g', { class: 'arcs' });
    for (const [, r] of ROWS) arcs.append(svg('path', { d: `M ${CENTRE.x - r} ${CENTRE.y} A ${r} ${r} 0 0 1 ${CENTRE.x + r} ${CENTRE.y}` }));
    const podium = svg('g', { class: 'podium', transform: `translate(${CENTRE.x}, ${CENTRE.y})` });
    podium.append(
      svg('path', { d: 'M -78 0 A 78 78 0 0 1 78 0 L 92 26 L -92 26 Z' }),
      svg('rect', { x: -46, y: -22, width: 92, height: 22, rx: 2 }),
      svg('text', { y: -7.5, id: 'podiumName' }), svg('text', { y: 16, class: 'below', id: 'podiumFor' }));
    $('chamber').append(arcs, svg('g', { id: 'seats' }), podium);
  }

  function fillSeats(seats) {
    const votes = shownVotes();
    $('seats').replaceChildren(...seats.map((s) => {
      const { x, y } = PLACES[s.seat];
      const el = svg('g', {
        class: ['seat', s.c && 'known', onlyParty && s.party.id !== onlyParty && 'dimmed', s.seat === chosen && 'chosen'].filter(Boolean).join(' '),
        transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})`,
        'data-seat': s.seat
      });
      const seat = svg('g', {});
      seat.append(svg('circle', { class: 'ring', r: 10.5, fill: byVote ? VOTES[votes[s.seat]][0] : s.party.colour }),
        svg('circle', { class: 'bust', cy: -2.6, r: 2.7 }), svg('path', { class: 'bust', d: 'M -5 5.2 C -4.8 1.2, 4.8 1.2, 5 5.2 Z' }));
      el.append(seat);
      el.addEventListener('mouseenter', () => fillDossier(s, votes[s.seat]));
      el.addEventListener('click', () => {
        chosen = chosen === s.seat ? null : s.seat;
        fillSenatePage();
      });
      return el;
    }));
  }

  /** Who sits in a seat, or with none, how to find out. */
  function fillDossier(s, vote) {
    if (!s) {
      const words = make('div', '');
      words.append(make('b', '', 'Point at any seat'), make('p', '', 'A gold ring marks a character in the game. Click a seat to keep it open.'));
      $('dossier').replaceChildren(words);
      return;
    }
    const words = make('div', '');
    const facts = make('p', '', [s.c && roleOf(s.c), gensOf(s.name), s.c && lineageOf(s.c), 'Sits with the ' + s.party.name, 'Influence '].filter(Boolean).join(' · '));
    const pips = make('span', 'pips');
    pips.append(...[1, 2, 3, 4, 5].map((n) => make('i', n <= s.influence ? 'full' : '')));
    facts.append(pips);
    words.append(make('b', '', s.name + (s.c ? kinNote(s.c) : '')), facts);
    const badge = make('span', 'vote', (byVote === 'roll' ? 'Voted ' : 'Leans ') + VOTES[vote][1]);
    badge.style.setProperty('--tone', VOTES[vote][0]);
    const right = make('div', 'right');
    right.append(badge);
    if (s.c) {
      right.append(button('small', 'Open', () => {
        openSheet(s.c);
        document.querySelector('[data-tab="characters"]').click();
      }));
    }
    $('dossier').replaceChildren(words, right);
  }

  function fillParties() {
    $('partyKey').replaceChildren(...houseOf(game.player).parties.map((p) => {
      const el = button('', '', () => {
        onlyParty = onlyParty === p.id ? null : p.id;
        fillSenatePage();
      });
      el.style.setProperty('--tone', p.colour);
      el.setAttribute('aria-pressed', String(onlyParty === p.id));
      const words = make('span', '');
      words.append(make('b', '', p.name), make('small', '', p.note));
      el.append(make('i', ''), words, make('strong', '', p.seats + '%'));
      return el;
    }));
  }

  function fillCounts(seats, { aye, nay }) {
    const consuls = rulersOf(game.player);
    const { majority } = SENATE.RULES;
    const title = PEOPLE.titleOf('emperor', game.player);
    const cards = Array.from({ length: PEOPLE.CONSULS }, (_, i) => {
      const c = consuls[i];
      const party = c && seats.find((s) => s.c === c)?.party;
      return [party?.colour || '#8c7a5b', title, c ? c.name + kinNote(c) : 'None',
        c ? [gensOf(c.name), lineageOf(c)].filter(Boolean).join(' · ') : 'The seat is empty'];
    });
    cards.push(['#c8a252', 'Treasury', game.treasury[game.player.id] + ' Wealth', 'Pays for bribes and bills'],
      ['#8b2e2e', 'Next Vote', majority + ' of 100 needed', aye + ' for, ' + nay + ' against. ' +
        (aye >= majority ? 'Passing by ' + (aye - majority + 1) : 'Needs ' + (majority - aye) + ' more')]);
    $('senateCounts').replaceChildren(...cards.map(([tone, label, value, sub]) => {
      const card = make('div', 'count');
      card.style.setProperty('--tone', tone);
      card.append(make('h3', '', label), make('b', '', value), make('span', '', sub));
      return card;
    }));
  }

  function fillBills() {
    const law = lawBefore(game.player);
    $('billList').replaceChildren(...[...(law ? [law] : []), ...BILLS].map((b) => {
      const el = button('', '', () => {
        bill = b;
        if (byVote === 'roll') byVote = null;
        fillSenatePage();
      });
      el.setAttribute('aria-pressed', String(b === bill));
      const honor = b.law ? 'Must be voted on this season. If nobody calls it, the vote is held as the turn ends.' : honorOf(b, game.player);
      el.classList.toggle('law', Boolean(b.law));
      el.classList.toggle('idle', Boolean(b.honors) && !victoryFor(b, game.player));
      el.append(make('b', '', billTitle(b, game.player)), make('span', '', b.about), ...(honor ? [make('em', '', honor)] : []), make('small', '', effectsOf(b, game.player).join(' · ')));
      return el;
    }));
  }

  function fillVotes(count) {
    $('voteCounts').replaceChildren(...Object.entries(VOTES).map(([vote, [colour, label]]) => {
      const el = make('span', '', label + ': ' + count[vote]);
      el.style.color = colour;
      return el;
    }));
    $('voteBar').replaceChildren(...Object.entries(VOTES).map(([vote, [colour]]) => {
      const el = make('i', '');
      Object.assign(el.style, { width: count[vote] + '%', background: colour });
      return el;
    }));
  }

  /** The three things to do. A button that is off says why under them. */
  function fillButtons() {
    const party = $('bribeParty').value;
    const problems = [[$('btnBribe'), 'Bribe', bribeProblem(bill, party)], [$('btnSpeech'), 'Deliver Oration', speechProblem(bill)],
      [$('btnVote'), 'Call Vote', voteProblem(bill)]];
    for (const [el, , problem] of problems) {
      el.disabled = Boolean(problem);
      el.title = problem || '';
    }
    $('bribeParty').disabled = !briber();
    const { bribe, bribed, swayed } = SENATE.RULES;
    const actors = [...new Set([speaker(), briber()])].filter(Boolean).map((c) => c.name + ' has ' + freeSlots(c) + (freeSlots(c) === 1 ? ' action' : ' actions') + ' left.');
    const lines = [
      ...problems.filter(([, , problem]) => problem).map(([, name, problem]) => '**' + name + ':** ' + problem),
      !presider() && 'The next vote is called in ' + dateOf(nextSession()) + '. The ' + PEOPLE.titleOf('emperor', game.player) + 's favor whatever has been spoken for, if it can pass.',
      'Next elections: ' + electedIn(game.player)
        .map((o) => PEOPLE.titleOf(o.id, game.player) + ' in ' + dateOf(nextElection(o.id, game.player))).join(', ') + '.',
      '**Bribe** wins ' + bribed.join('–') + ' votes for ' + bribe + ' Wealth. **Oration** wins ' + swayed.join('–') + '. Each takes one action. ' + actors.join(' ')
    ].filter(Boolean);
    $('senateHelp').replaceChildren(...lines.map((line) => withBold(make('p', ''), line)));
  }

  function fillRecord() {
    $('senateLog').replaceChildren(...senateOf(game.player).log.map(({ turn, text, tone }) => {
      const li = make('li', tone);
      li.append(make('time', '', dateOf(turn)));
      return withBold(li, text);
    }));
  }

  function fillSenatePage() {
    if (seenOn !== game.turn && byVote === 'roll') byVote = null;
    if (byVote === 'roll' && !senateOf(game.player).roll) byVote = null;
    seenOn = game.turn;
    const law = lawBefore(game.player);
    if (law && law !== lawSeen) bill = law;
    if (bill.law && bill !== law) bill = BILLS[0];
    lawSeen = law;
    const house = houseOf(game.player);
    const seats = seatsOf(game.player);
    const count = SENATE.tally(votesOn(bill, game.player));
    $('senateSubtitle').textContent = house.house + ' · 100 seats · ' + game.player.name;
    $('recordTitle').textContent = house.body + ' Record';
    $('chamberTitle').textContent = house.house + ': 100 Senators';
    $('podiumName').textContent = house.podium;
    $('podiumFor').textContent = PEOPLE.titleOf('emperor', game.player) + 's & Scribes';
    $('chamberView').textContent = byVote === 'roll' ? 'Roll call: ' + billTitle(billNamed(senateOf(game.player).roll.bill), game.player)
      : byVote ? 'How they lean' : 'Parties';
    $('btnChamberView').textContent = byVote ? 'Show Parties' : 'Show Votes';
    const seated = game.player.id + house.parties.map((p) => p.seats);
    if ($('bribeParty').dataset.seated !== seated) {
      $('bribeParty').dataset.seated = seated;
      $('bribeParty').replaceChildren(...house.parties.map((p) => {
        const option = make('option', '', p.name + ' (' + p.seats + ' seats)');
        option.value = p.id;
        return option;
      }));
    }
    fillCounts(seats, count);
    fillSeats(seats);
    fillDossier(seats[chosen], chosen === null ? null : shownVotes()[chosen]);
    fillParties();
    fillBills();
    fillVotes(count);
    fillButtons();
    fillRecord();
  }

  if (HAS_SENATE) {
    buildChamber();
    $('chamber').addEventListener('mouseleave', () => {
      const seats = seatsOf(game.player);
      fillDossier(seats[chosen], chosen === null ? null : shownVotes()[chosen]);
    });
    $('btnChamberView').addEventListener('click', () => {
      byVote = byVote ? null : 'now';
      fillSenatePage();
    });
    $('btnClearRecord').addEventListener('click', () => {
      senateOf(game.player).log = [];
      changed();
    });
    $('bribeParty').addEventListener('change', fillButtons);
    $('btnBribe').addEventListener('click', () => bribeParty(bill, $('bribeParty').value));
    $('btnSpeech').addEventListener('click', () => giveSpeech(bill));
    $('btnVote').addEventListener('click', () => {
      byVote = 'roll';
      callVote(bill);
    });
  }

  Object.assign(window.PHALANX, { fillSenatePage });
})();

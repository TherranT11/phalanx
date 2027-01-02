/*
 * The desk of the Head of State: their prestige, the loyalty of the ministers, the matter that has
 * landed on the desk this season, and the decrees they can give.
 */
(() => {
  const { CONTENT, nations, campaign, seatMinisters, desks, parts } = window.GAME;
  const { make, button, panel, dossier, die, handLines, casusLine, beSure, warOptions, strengthText } = parts;
  const { state, mine, seasonOf, gainsText } = campaign;
  const { crown } = CONTENT;

  const court = make('div'); // prestige, morale, stability and the ministers
  const actions = make('div', 'actions office crown');
  let last = null; // what the last act brought, as an element
  const wordsOf = () => crown.nations[mine().nation.id].words;
  /** Who leads an army, where we know their name. */
  const generalOf = (army) => CONTENT.commanders[mine().nation.id][army].name;
  const chosen = {}; // what is chosen in the lists of the cards, by their label

  function refreshCourt() {
    const { nation, prestige, councils, porte } = mine();
    const { stability, morale } = CONTENT.statistics[nation.id];
    const figure = (label, value) => {
      const p = make('p', '', label + ': ');
      p.append(make('b', '', value));
      return p;
    };
    court.replaceChildren(figure('Prestige', prestige + ' of ' + crown.prestige.most), figure('National Morale', morale),
      figure('Stability', stability + ' of 8, ' + CONTENT.stabilities[stability - 1]),
      ...(porte ? [figure('Gold', porte.gold), figure('Debt', porte.debt + ' of ' + CONTENT.porte.debt.most)] : []), make('h3', '', 'Ministers and Loyalty'),
      ...campaign.getMinisters().map(({ office, name, loyalty }) => {
        const line = make('div', 'people minister' + (loyalty < 3 ? ' bad' : loyalty > 3 ? ' good' : ''));
        const scale = make('span', 'mood');
        scale.append(...[1, 2, 3, 4, 5, 6].map((n) => make('i', n <= loyalty ? 'on' : '')));
        line.append(make('span', '', name), make('b', '', loyalty), make('small', '', office), scale);
        const wish = councils[office] && campaign.prioritiesOf(office).find((p) => p.id === councils[office].id);
        if (wish) line.append(make('small', 'wish', '► ' + wish.name + ', until ' + seasonOf(state.turn + councils[office].left)));
        return line;
      }));
  }

  /** Shows what an act has brought. */
  function tell(isGood, title, text, roll) {
    last = make('div', 'result ' + (isGood ? 'won' : 'lost'));
    last.setAttribute('role', 'status');
    const words = make('p');
    words.append(make('b', '', title), ' ' + text);
    last.append(...(roll ? [die(roll)] : []), words);
  }

  function matterCard() {
    const matter = campaign.getMatter();
    const card = make('article', 'matter');
    card.append(make('small', '', wordsOf().desk));
    if (!matter) {
      card.append(make('p', 'faint', 'The papers of this season are dealt with.'));
      return card;
    }
    const choices = make('div', 'answers');
    choices.append(...matter.choices.map(([text, effects], i) => {
      const b = button('give', '', () => {
        tell(true, matter.name + ':', text + '. ' + campaign.answer(i));
        refresh();
      }, text);
      b.append(make('b', '', text), make('small', '', gainsText(effects)));
      return b;
    }));
    card.append(make('h3', '', matter.name), choices);
    return card;
  }

  /** Terms of peace that wait for a yes or a no. */
  function peacePaper(small, title, enemy, text, notes, answers) {
    const card = make('article', 'matter peace');
    const choices = make('div', 'answers');
    choices.append(...answers.map(([label, about, why, act]) => {
      const b = button('give', '', () => {
        const { isSigned, text: words } = act();
        tell(isSigned, isSigned ? 'Peace!' : 'No peace.', words);
        refresh();
      }, title + ': ' + label);
      b.append(make('b', '', label), make('small', '', why || about));
      b.disabled = Boolean(why);
      return b;
    }));
    card.append(make('small', '', small), make('h3', '', title), ...handLines(campaign.talksWith(enemy), enemy), make('p', 'terms', text), ...notes, choices);
    return card;
  }
  function peaceCards() {
    const { nation } = mine();
    const nameOf = (id) => nations.find((n) => n.id === id).short;
    const { prestige, shame } = CONTENT.war.peace;
    const petition = campaign.getPetition();
    const offer = campaign.getOffer();
    const cards = [];
    if (petition) {
      const { enemy, terms } = petition;
      const { worth, isSigned } = campaign.judgeTerms(enemy, terms);
      const { isBeaten } = campaign.talksWith(enemy);
      cards.push(peacePaper('From the Foreign Minister', 'Peace with ' + nameOf(enemy), enemy, campaign.termsText(nation.id, enemy, terms),
        [make('p', isSigned ? 'won' : 'lost', nameOf(enemy) + (isBeaten ? ' has to sign.' : isSigned ? ' would sign.' : ' would refuse.'))],
        [['Approve', isBeaten ? 'The war is over' : '−' + (prestige + (worth < 0 ? shame : 0)) + ' Prestige, if they sign', campaign.approvalObstacle(), () => campaign.decidePetition(true)],
          ['Reject', 'The war goes on', '', () => campaign.decidePetition(false)]]));
    }
    if (offer) {
      const isLoss = offer.terms.asks.length > 0;
      cards.push(peacePaper('From ' + nameOf(offer.from), nameOf(offer.from) + ' proposes peace', offer.from, campaign.termsText(offer.from, nation.id, offer.terms), [],
        [['Sign', isLoss ? '−' + shame + ' Prestige' : 'The war is over', '', () => campaign.replyToOffer(true)], ['Refuse', 'The war goes on', '', () => campaign.replyToOffer(false)]]));
    }
    return cards;
  }

  /** A list to choose from. `options` are [value, text]. Returns it, and what is chosen in it. */
  function list(label, options) {
    const select = make('select');
    select.setAttribute('aria-label', label);
    if (!options.some(([value]) => value === chosen[label])) chosen[label] = options[0]?.[0];
    for (const [value, text] of options) select.append(new Option(text, value, false, value === chosen[label]));
    select.addEventListener('change', () => {
      chosen[label] = select.value;
      refresh();
      actions.querySelector('[aria-label="' + label + '"]').focus();
    });
    return [select, chosen[label]];
  }

  function card(name, cost, lines, action, obstacle, act) {
    const article = make('article', 'order');
    const title = make('h3', '', name);
    if (cost) {
      const price = make('span', 'price', cost);
      price.title = 'Costs ' + cost + ' Prestige';
      title.append(price);
    }
    const b = button('give', action, () => {
      act();
      refresh();
    }, name + ': ' + action);
    b.disabled = Boolean(obstacle);
    b.title = obstacle;
    article.append(title, ...lines, b);
    return article;
  }

  function councilCard() {
    const ministers = campaign.getMinisters();
    const [who, office] = list('Minister to advise', ministers.map((m) => [m.office, m.office]));
    const [what, wish] = list('Priority', campaign.prioritiesOf(office).map((p) => [p.id, p.name]));
    const { name, loyalty } = ministers.find((m) => m.office === office);
    return card('Council', 0, [make('p', '', 'Set a minister’s priority for a year. They listen on a roll of ' + loyalty + (loyalty > 1 ? ' or less.' : '.')), who, what,
      make('p', 'loss', '−' + crown.council.morale + ' Morale')], 'Hold Council', wish ? campaign.decreeObstacle('council') : 'There is nothing to put first now', () => {
      const { roll, isHeard } = campaign.holdCouncil(office, wish);
      tell(isHeard, isHeard ? name + ' will see to it.' : name + ' ignores you.', 'Rolled ' + roll + ', and needed ' + loyalty + ' or less.', roll);
    });
  }

  function replaceCard() {
    const [who, office] = list('Minister to replace', campaign.getMinisters().map((m) => [m.office, m.office]));
    const candidates = campaign.candidatesOf(office);
    const [whom, id] = list('Successor', candidates.map((c) => [c.id, c.name]));
    const { name, loyalty, yearly } = candidates.find((c) => c.id === id);
    return card('Replace a Minister', crown.replace.cost, [who, whom,
      make('p', '', 'Loyalty ' + loyalty + '. ' + (yearly ? 'Each spring: ' + gainsText(yearly) : 'No strengths or weaknesses.'))], 'Appoint', campaign.decreeObstacle('replace'), () => {
      campaign.replaceMinister(office, id);
      seatMinisters();
      tell(true, name, 'is the new ' + office + '.');
    });
  }

  function visitCard() {
    const nameOf = (id) => nations.find((n) => n.id === id).short;
    const hosts = campaign.getHosts();
    const [where, id] = list('Power to visit', hosts.map((h) => [h, nameOf(h)]));
    const { visit } = mine();
    return card('State Visit', crown.visit.cost, [make('p', '', 'The next foreign ambition that involves this power gets +1, and is tried as soon as it can be.'), ...(hosts.length ? [where] : []),
      ...(visit ? [make('p', 'faint', 'Won over now: ' + nameOf(visit))] : [])], 'Travel', hosts.length ? campaign.decreeObstacle('visit') : 'No ambition involves another power', () => {
      campaign.visitPower(id);
      tell(true, 'A warm welcome.', nameOf(id) + ' will listen to your Foreign Minister.');
    });
  }

  function honorsCard() {
    const { generals } = mine();
    const [whom, army] = list('General', campaign.getArmies().map((a) => [a.name, generalOf(a.name)]));
    return card('Honors', crown.honors.cost, [make('p', '', 'Decorate a general: +' + crown.honors.favor + ' Favor.'), whom, make('p', 'faint', 'Favor now: ' + generals[army].favor)], 'Decorate',
      campaign.decreeObstacle('honors') || (generals[army].favor >= campaign.MOST_FAVOR ? 'He could not be in higher favor' : ''), () => {
        campaign.honor(army);
        tell(true, generalOf(army), 'has been decorated. Favor: ' + mine().generals[army].favor + '.');
      });
  }

  function warCard() {
    const [options, shortOf] = warOptions();
    const [who, id] = list('War or peace', options);
    const isPeace = campaign.getEnemies().includes(id);
    return card('Declare War or Ask for Peace', isPeace ? 0 : CONTENT.war.prestige, [...(options.length ? [who, make('p', 'faint', isPeace ? 'Your Foreign Minister puts together terms, for you to approve. This is no decree.' : strengthText(id)), ...(isPeace ? [] : [casusLine(id)])] : [make('p', 'faint', 'There is nobody to fight.')])],
      isPeace ? 'Ask for Terms' : 'Declare War', options.length ? campaign.warObstacle(id) : 'There is nobody to fight', () => {
        beSure(id, () => {
          tell(isPeace, isPeace ? 'Terms of peace.' : 'War with ' + shortOf(id) + '!', campaign.decideWar(id));
          refresh();
        });
      });
  }

  function refresh() {
    refreshCourt();
    const grid = make('div', 'orders-row decrees');
    grid.append(councilCard(), replaceCard(),
      card(wordsOf().tour, crown.tour.cost, [make('p', '', wordsOf().travel), make('p', '', gainsText(crown.tour.effects))], wordsOf().go, campaign.decreeObstacle('tour'), () => {
        campaign.goOnTour();
        tell(true, 'The crowds cheer.', gainsText(crown.tour.effects));
      }),
      visitCard(), honorsCard(),
      warCard());
    const head = make('h3', 'heading', wordsOf().decrees);
    head.append(make('span', 'faint', mine().hasDecreed ? 'You have given your decree for this season.' : 'One each season. The red circle is its cost in Prestige.'));
    actions.replaceChildren(...(last ? [last] : []), ...peaceCards(), matterCard(), head, grid);
  }

  desks['Head of State'] = (player) => {
    last = null;
    refresh();
    return [dossier(player, [], [court]), panel('The Crown', actions)];
  };
})();

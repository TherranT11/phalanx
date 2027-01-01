/*
 * The French Revolution, from the summer of 1789 to the winter of 1800: what France has to
 * decide, and where every choice leads. The rules are in game/revolution.js.
 *
 * Each event happens once, in the first season from `when` to `until` in which its `needs`
 * are met, and not at all if they never are. Events are taken in this order.
 *   by       who decides:
 *              crown     the King, or whoever wears the crown. The player does if it is theirs
 *              vote      the Assembly of the day
 *              streets   the people of Paris
 *              fate      nobody: one of its `outcomes`
 *              you       only the player, and only if their path is in `paths`
 *   about    whose life is at stake in it. If that is the player, they cannot escape
 *   asks     somebody who, if they are played, can only try: each option with `his` is what they see,
 *            as [label, about], and the one that `tries` is put to the vote without them
 *   options  each has `votes`, the say it has with nobody's help, as a number or worked out.
 *            `lean` is 1 if radicals want it and −1 if royalists do. The `past` one is what history chose
 * An option, or one of its `outcomes` (each so likely, by `odds`), can have:
 *   text     what happens
 *   regime   how France is governed from now on: see `regimes`
 *   crown    who wears the crown from now on, with `ruler`, what they are called
 *   becomes, dies    as in data/timeline.js. KING is whoever wore the crown until then
 *   mood     how far France moves to the radicals, or if it is less than 0 to the King
 *   glory    how much greater the name of Napoleon is
 *   unrest, calm     provinces where Unrest rises, or falls, by 1
 *   treasury, men    for France
 *   war      a war of history, by its name in data/officers.js, which begins
 *   peace, quit, join    nations that make peace with France, leave its coalition, or join Britain’s
 *   title    what Napoleon is from now on, or '' for nothing.   triumph   he has won in Italy
 *   general  Napoleon is made one, with so much more Command.  army   and given an army
 *   end      how the player dies, if it is them.   cost   the Wealth they pay first
 *   you      { wealth, influence, command } for the player
 *
 * In `needs`, `votes` and `odds`, `is` tells how things stand: regime, mood, glory, command and wins (both
 * Napoleon’s), triumph, king (a name), assembly (whether it sits), did(event, option), war(nation), lives(name).
 */
(() => {
  const NAPOLEON = 'Napoleone Buonaparte';
  const KINGS = 'the war of France against the kings';
  const SEA = 'the war of France against Britain and the Dutch';
  const ALPS = 'the French attack on Savoy and Nice';
  const PROVENCE = 'Louis, Count of Provence';
  const EVERYBODY = ['britain', 'austria', 'prussia', 'sardinia']; // who stops fighting once France has a king again
  const monarchy = (is) => is.regime === 'kingdom' || is.regime === 'constitutional';
  const republic = (is) => is.regime === 'republic' || is.regime === 'directory';
  const wars = (is) => is.war('austria') || is.war('britain') || is.war('sardinia');

  window.CONTENT.revolution = {
    napoleon: NAPOLEON,
    most: 5, // the mood goes from −5, for the King, to 5, for the radicals
    votes: {
      perMood: 2, // for everybody who leans that way
      luck: 60, // the most that chance adds to an option
      perPoint: 3, // for each of a player’s Influence, or of a soldier’s Command
      wealth: 2, bought: 10, // what people of business pay, and the votes it buys
      age: 16 // the youngest who is heard
    },
    legacy: 1, // for a player who ends up on the winning side
    list: 2, // on a die, or less: what a player has to roll to die, when their name is on a list
    last: '1800 Winter',

    // What France is called, who rules it while nobody is crowned, and how the years to 1800 end
    regimes: {
      kingdom: { title: 'Kingdom of France', name: 'Kingdom of France', end: 'The crown has outlived the storm. There is no constitution, and the King answers to God alone. In the cafés of Paris they still whisper about the summer of 1789.' },
      constitutional: { title: 'Constitutional Monarchy', name: 'Kingdom of the French', end: 'France has a king who reigns and an assembly that governs. Mirabeau’s dream came true after all, and the English are flattered.' },
      fallen: { title: 'No king, and not yet a republic', name: 'Kingdom of the French', crown: null, ruler: 'The Legislative Assembly', end: 'The throne is empty.' },
      republic: { title: 'French Republic', name: 'French Republic', crown: null, ruler: 'The National Convention', end: 'Against all the kings of Europe, and against itself, the Republic lives. No man rules it alone.' },
      directory: { title: 'French Directory', name: 'French Republic', crown: null, ruler: 'The Directory', end: 'Five Directors still govern from the Luxembourg Palace. Nobody loves them, and nobody has managed to get rid of them.' },
      consulate: { title: 'French Republic, under a First Consul', name: 'French Republic', crown: NAPOLEON, ruler: 'Napoleon Bonaparte, First Consul', end: 'It is still called a republic. Its First Consul is thirty-one, signs himself Bonaparte, and has refused a crown. For now.' },
      empire: { title: 'French Empire', name: 'French Empire', crown: NAPOLEON, ruler: 'Napoleon I', end: 'The second lieutenant of 1789 is Emperor of the French, four years sooner than anybody will later believe. Europe holds its breath.' }
    },

    events: [
      // --- 1789 ---------------------------------------------------------------
      {
        id: 'oath', when: '1789 Summer', until: '1789 Summer', title: 'The Tennis Court Oath', by: 'crown',
        text: 'Locked out of their hall, the deputies of the Third Estate have met on a tennis court. They call themselves the National Assembly, and swear not to part until France has a constitution.',
        options: [
          { id: 'sit', label: 'Order all three orders to sit together', about: 'The Assembly gets its way, and may write its constitution.', votes: 60, lean: 1, past: true, mood: 1, text: 'The King gives way. Nobles, clergy and commons sit as one National Assembly, and begin to write a constitution.' },
          { id: 'charter', label: 'Grant a charter from the throne', about: 'A constitutional monarchy at once, on the English model.', votes: 30, lean: 0, regime: 'constitutional', text: 'The King gives France a charter: two houses, and no tax without consent. Mirabeau weeps for joy, and the Queen does not.' },
          { id: 'close', label: 'Close the Assembly with troops', about: 'The crown keeps its power. Paris will be furious.', votes: 30, lean: -1, mood: 1, unrest: ['Île-de-France', 'Burgundy'], text: 'The King’s troops clear the hall. The deputies scatter to Paris, and take their anger with them.' }
        ]
      },
      {
        id: 'bastille', when: '1789 Summer', until: '1789 Summer', title: 'Paris Takes Up Arms', by: 'crown', needs: monarchy,
        text: 'It is the fourteenth of July. A crowd has taken thirty thousand muskets from the Invalides, and is marching on the Bastille for powder. Regiments wait on the Champ de Mars.',
        options: [
          { id: 'hold', label: 'Keep the troops out of it', about: 'The fortress is on its own.', votes: 60, lean: 1, past: true, mood: 1, unrest: ['Île-de-France'], text: 'The Bastille falls, and its governor’s head goes round Paris on a pike. “Is it a revolt?” asks the King. “No, Sire. It is a revolution.”' },
          { id: 'fire', label: 'Send in the regiments', about: 'The Bastille may hold, at the price of blood.', votes: 35, lean: -1, mood: -1, unrest: ['Île-de-France', 'Normandy', 'Champagne and Lorraine'], text: 'The regiments fire on the Rue Saint-Antoine. The Bastille holds. Hundreds are dead, and Paris will not forget it.' }
        ]
      },
      {
        id: 'rights', when: '1789 Autumn', until: '1789 Autumn', title: 'The Rights of Man', by: 'vote', needs: (is) => is.assembly,
        text: 'Fear has swept the countryside, and châteaux are burning. The Assembly can end what feeds it: the dues and services that peasants owe their lords.',
        options: [
          { id: 'all', label: 'Abolish them all, and declare the Rights of Man', about: 'Peace in the villages. The nobles will not forgive it.', votes: 65, lean: 1, past: true, calm: ['Burgundy', 'Normandy', 'Lyonnais and Auvergne', 'Champagne and Lorraine'], text: 'In a single night the Assembly abolishes the old order. Then it declares that men are born free, and equal in rights.' },
          { id: 'part', label: 'Let the peasants buy them out', about: 'Property is safe, and the villages are not.', votes: 40, lean: -1, mood: -1, unrest: ['Burgundy', 'Normandy'], text: 'The peasants may buy their freedom, in twenty-five yearly payments. They burn the offers with the châteaux.' }
        ]
      },
      {
        id: 'october', when: '1789 Autumn', until: '1789 Autumn', title: 'The Women March on Versailles', by: 'crown', needs: (is) => monarchy(is) && is.assembly && is.lives('Louis XVI'),
        text: 'Seven thousand women with pikes and two cannon have walked from Paris in the rain. They want bread, and they want the King. By dawn some are inside the palace.',
        options: [
          { id: 'paris', label: 'Go with them to Paris', about: 'The crown lives among its people, and in their power.', votes: 65, lean: 1, past: true, calm: ['Île-de-France'], text: 'The royal family rides to Paris among the pikes, and moves into the Tuileries. Nobody has to say that they are prisoners.' },
          { id: 'stand', label: 'Order the guards to hold the palace', about: 'It may work. It may not.', votes: 30, lean: -1, outcomes: [
            { odds: 50, mood: -1, text: 'The guards hold the marble staircase until Lafayette arrives. The women go home with bread and a promise.' },
            { odds: 50, mood: 2, unrest: ['Île-de-France'], text: 'The guards are cut down on the marble staircase. The King is taken to Paris all the same, with their heads carried before him.' }
          ] },
          { id: 'metz', label: 'Ride for the army at Metz', about: 'A king among his soldiers can bargain. A king caught fleeing cannot.', votes: 25, lean: -1, outcomes: [
            { odds: 50, mood: -2, text: 'By evening the King is among the regiments at Metz. The Assembly, suddenly polite, sends a deputation.' },
            { odds: 50, mood: 2, unrest: ['Île-de-France'], text: 'The harness is cut in the stable yard. The King is taken to Paris as one who tried to run.' }
          ] }
        ]
      },
      {
        id: 'cockade', when: '1789 Autumn', until: '1790 Winter', title: 'A Cockade for Your Hat', by: 'you', paths: ['military'],
        text: 'Half your regiment has pinned on the tricolour. The other half wears the King’s white. Both halves are looking at you.',
        options: [
          { id: 'tricolour', label: 'Wear the tricolour', about: '+1 Influence.', you: { influence: 1 }, mood: 0, text: 'You pin on blue, white and red. The sergeants cheer, and the Colonel looks away.' },
          { id: 'white', label: 'Wear the white', about: '+2 Wealth, from friends at court.', you: { wealth: 2 }, text: 'You keep the white cockade. A purse arrives from Versailles, without a letter.' },
          { id: 'drill', label: 'Tell them both to get back to drill', about: '+1 Command.', you: { command: 1 }, text: '“It will not stop a ball,” you tell them. They drill until dark.' }
        ]
      },
      {
        id: 'jewels', when: '1789 Autumn', until: '1789 Winter', title: 'The Gifts of the Nation', by: 'you', paths: ['politics'], standing: 'rulers',
        text: 'Ladies of Paris have given their jewels to the nation to pay its debt. People are asking what the royal family will give.',
        options: [
          { id: 'give', label: 'Send your silver to the Mint', about: '−4 Wealth, +2 Influence.', cost: 4, you: { influence: 2 }, text: 'Your plate goes to the Mint by the cartload, in daylight, for all to see.' },
          { id: 'hide', label: 'Send it abroad', about: '+5 Wealth, −1 Influence.', you: { wealth: 5, influence: -1 }, text: 'Your plate goes to Turin by night. Somebody saw the carts.' }
        ]
      },
      {
        id: 'church', when: '1789 Winter', until: '1789 Winter', title: 'The Lands of the Church', by: 'vote', needs: (is) => is.assembly,
        text: 'The treasury is empty. Talleyrand, himself a bishop, proposes that the nation take the Church’s lands: a tenth of France.',
        options: [
          { id: 'take', label: 'Take them for the nation', about: '+40 to the National Treasury, and trouble in the pious west.', votes: 65, lean: 1, past: true, treasury: 40, unrest: ['Brittany'], text: 'The Church’s lands belong to the nation. Paper money is printed on the strength of them, and called assignats.' },
          { id: 'tax', label: 'Tax everybody alike instead', about: '+15 to the National Treasury.', votes: 40, lean: -1, mood: -1, treasury: 15, text: 'The Church keeps its lands. For the first time bishops and dukes pay tax like bakers, and complain like them too.' }
        ]
      },

      // --- 1790 and 1791 -------------------------------------------------------
      {
        id: 'lands', when: '1790 Spring', until: '1790 Winter', title: 'An Abbey for Sale', by: 'you', paths: ['economics'], needs: (is) => is.did('church', 'take'),
        text: 'The nation is selling what it took from the Church. An abbey near your home, with four farms and a mill, could be had for a good deal less than it is worth.',
        options: [
          { id: 'buy', label: 'Buy it', about: '−4 Wealth. It should bring you 9.', cost: 4, outcomes: [
            { odds: 75, you: { wealth: 9 }, text: 'You sell the farms one by one, and keep the mill. 9 Wealth comes back to you.' },
            { odds: 25, text: 'The monks’ debts come with the abbey. Your money is gone.' }
          ] },
          { id: 'leave', label: 'Leave it alone', about: 'Your conscience is clear.', text: 'You leave the abbey to somebody with fewer scruples.' }
        ]
      },
      {
        id: 'clergy', when: '1790 Summer', until: '1790 Summer', title: 'The Priests’ Oath', by: 'vote', needs: (is) => is.assembly,
        text: 'The Church is to be a department of state, with elected bishops. Should priests have to swear loyalty to the constitution?',
        options: [
          { id: 'oath', label: 'Every priest must swear', about: 'The Church obeys the nation. Half of it will refuse.', votes: 60, lean: 1, past: true, mood: 1, unrest: ['Anjou and Poitou', 'Brittany', 'Alsace'], text: 'Priests must swear or lose their parishes. About half refuse, and their villages stand by them.' },
          { id: 'free', label: 'Leave it to their conscience', about: 'The west stays quiet.', votes: 45, lean: -1, mood: -1, calm: ['Anjou and Poitou', 'Brittany'], text: 'No oath is asked. The Jacobins call it weakness, and the villages call it Sunday.' }
        ]
      },
      {
        id: 'mirabeau', when: '1790 Autumn', until: '1790 Autumn', title: 'Mirabeau Has a Price', by: 'crown', needs: (is) => monarchy(is) && is.assembly && is.lives('Honoré, Count of Mirabeau'),
        text: 'The greatest voice in the Assembly has debts to match. In secret, Mirabeau offers his advice to the crown: accept the Revolution, and lead it.',
        options: [
          { id: 'hire', label: 'Pay him, and listen', about: '−10 from the National Treasury. The crown has a friend in the Assembly.', votes: 50, lean: -1, past: true, treasury: -10, mood: -1, text: 'Mirabeau’s debts are paid. He speaks for the King’s veto, and carries it.' },
          { id: 'refuse', label: 'Have nothing to do with him', about: 'Nobody buys a king’s conscience. Or sells one.', votes: 40, lean: 1, text: 'Mirabeau is sent away. “You will see,” he says, “the mob trample on their corpses.”' }
        ]
      },
      {
        id: 'club', when: '1790 Winter', until: '1791 Spring', title: 'Choose Your Club', by: 'you', paths: ['politics'], standing: 'notables', needs: (is) => is.assembly,
        text: 'Nobody votes alone any more. Two old convents in Paris want you as a member, and a gentleman from the Tuileries wants a word.',
        options: [
          { id: 'jacobins', label: 'The Jacobins', about: '+1 Influence, and France leans to the radicals.', you: { influence: 1 }, mood: 1, text: 'You speak at the Jacobins until midnight. They print it.' },
          { id: 'moderates', label: 'The moderates', about: '+1 Influence, and France leans to the King.', you: { influence: 1 }, mood: -1, text: 'You dine with Lafayette’s friends. The soup is excellent, and so are the connections.' },
          { id: 'pension', label: 'The gentleman from the Tuileries', about: '+4 Wealth.', you: { wealth: 4 }, text: 'You take the King’s money. He has a cupboard of iron, he says, for the receipts.' }
        ]
      },
      {
        id: 'varennes', when: '1791 Summer', until: '1791 Summer', title: 'A Berline in the Night', by: 'crown', needs: (is) => monarchy(is) && is.assembly && is.lives('Louis XVI') && is.king === 'Louis XVI' && !is.did('oath', 'charter'),
        text: 'Count Fersen has a coach ready, with false passports and a green leather seat. In two nights it could reach the loyal troops at Montmédy.',
        options: [
          { id: 'flee', label: 'Flee Paris', about: 'Most likely they are caught. If they are not, the King can bargain.', votes: 60, lean: 0, past: true, outcomes: [
            { odds: 80, mood: 1, unrest: ['Île-de-France'], becomes: { 'Louis XVI': 'King of France, under guard' }, text: 'A postmaster knows the King’s face from his money. The family is stopped at Varennes, and brought back through silent streets.' },
            { odds: 20, mood: -2, text: 'The coach reaches Montmédy at dawn. From among his soldiers the King offers to talk, and the Assembly listens.' }
          ] },
          { id: 'stay', label: 'Stay, and be a king under the law', about: 'France is calmed.', votes: 45, lean: 0, mood: -2, text: 'The coach leaves empty. In the morning the King reviews the National Guard, and is cheered.' }
        ]
      },
      {
        id: 'colonels', when: '1791 Summer', until: '1791 Winter', title: 'Over the Rhine', by: 'you', paths: ['military'], needs: (is) => is.assembly,
        text: 'Your fellow officers are leaving by night to join the princes at Koblenz. A friend holds two horses, and looks at you.',
        options: [
          { id: 'stay', label: 'Stay, and take their places', about: '+1 Command.', you: { command: 1 }, text: 'In the morning there are eleven empty chairs at breakfast. By noon you have the work of three of them.' },
          { id: 'help', label: 'Stay, but see him over the river', about: '+3 Wealth, −1 Influence.', you: { wealth: 3, influence: -1 }, text: 'You see him to the boat. He gives you his watch, and somebody writes down your name.' }
        ]
      },
      {
        id: 'constitution', when: '1791 Autumn', until: '1791 Autumn', title: 'The Constitution of 1791', by: 'vote', needs: (is) => is.regime === 'kingdom' && is.assembly,
        text: 'After two years the constitution is ready. It leaves the King a veto and a salary. After this summer, not everybody would leave him even that.',
        options: [
          { id: 'sign', label: 'A king under the law', about: 'France becomes a constitutional monarchy.', votes: 65, lean: 0, past: true, mood: -1, regime: 'constitutional', becomes: { KING: 'King of the French' }, text: 'The King swears to the constitution, sitting on a plain chair. “The Revolution is over,” says half of Paris.' },
          { id: 'depose', label: 'No king at all', about: 'France becomes a republic, a year early.', votes: 35, lean: 1, needs: (is) => is.mood >= 1, regime: 'republic', mood: 1, becomes: { KING: 'Former King' }, unrest: ['Anjou and Poitou', 'Brittany'], war: KINGS, join: ['austria'], text: 'The Assembly finds that the throne has been vacant since Varennes. France is a republic, and the kings of Europe reach for their armies.' },
          { id: 'old', label: 'Leave the King his power', about: 'The kingdom goes on as it was.', votes: 30, lean: -1, mood: -1, text: 'The constitution is sent back for study. It is still being studied.' }
        ]
      },

      // --- 1792 ----------------------------------------------------------------
      {
        id: 'war', when: '1792 Spring', until: '1792 Spring', title: 'War on the Emperor?', by: 'vote', needs: (is) => is.assembly && !is.war('austria'),
        text: 'The émigrés gather on the Rhine under Austria’s eyes. Brissot wants a crusade for liberty. “Nobody,” says Robespierre, “loves armed missionaries.”',
        options: [
          { id: 'declare', label: 'Declare war', about: 'War with Austria and Prussia.', votes: 70, lean: 1, past: true, mood: 1, war: KINGS, join: ['austria'], unrest: ['Île-de-France', 'Languedoc'], text: 'France declares war on Austria. At Strasbourg an officer of engineers writes a marching song.' },
          { id: 'peace', label: 'Keep the peace', about: 'The Revolution minds its own house.', votes: 45, lean: -1, mood: -1, text: 'The vote for war fails by a handful. The song is never written.' }
        ]
      },
      {
        id: 'tuileries', when: '1792 Summer', until: '1792 Summer', title: 'The Tenth of August', by: 'streets', needs: (is) => monarchy(is) && is.assembly && (is.war('austria') || is.mood >= 2),
        text: 'The bells have rung all night. Twenty thousand men with pikes are marching on the Tuileries, where the Swiss Guard stands on the stairs.',
        options: [
          { id: 'falls', label: 'Down with the King', about: 'The monarchy is suspended.', votes: (is) => (is.war('austria') ? 65 : 50), lean: 1, past: true, mood: 1, regime: 'fallen', war: ALPS, join: ['sardinia'], unrest: ['Île-de-France'], becomes: { KING: 'Prisoner in the Temple', 'Marie Antoinette': 'Prisoner in the Temple', 'Gilbert, Marquis of Lafayette': 'Prisoner of the Austrians' }, text: 'The Swiss are cut down to the last man. The King is locked up in the Temple, and Lafayette flees across the lines into an Austrian prison.' },
          { id: 'holds', label: 'Defend the palace', about: 'The constitution, and the King, survive.', votes: 50, lean: -1, mood: -2, text: 'The National Guard stands beside the Swiss, and the crowd goes home. Danton leaves Paris in a hurry.' }
        ]
      },
      {
        id: 'republic', when: '1792 Autumn', until: '1792 Autumn', title: 'Who Shall Have France?', by: 'vote', needs: (is) => is.regime === 'fallen',
        text: 'The throne is empty, and a National Convention has been elected to decide what is to stand in its place.',
        options: [
          { id: 'republic', label: 'The Republic, one and indivisible', about: 'France becomes a republic.', votes: 65, lean: 1, past: true, regime: 'republic', unrest: ['Anjou and Poitou', 'Brittany'], text: 'The Convention abolishes the monarchy. This is the first day of Year One.' },
          { id: 'regent', label: 'The King’s son, under a regent', about: 'A constitutional monarchy, with a boy of seven on the throne.', votes: 35, lean: -1, needs: (is) => is.lives('Louis Charles'), regime: 'constitutional', crown: 'Louis Charles', ruler: 'Louis XVII, under a regent', mood: -2, becomes: { 'Louis Charles': 'King of the French, as Louis XVII' }, text: 'The boy is carried to the throne on a cushion. The Convention will govern in his name, and choose his tutors.' },
          { id: 'orleans', label: 'The Duke of Orléans', about: 'A constitutional monarchy, under the King’s radical cousin.', votes: 30, lean: 0, needs: (is) => is.lives('Louis Philippe, Duke of Orléans'), regime: 'constitutional', crown: 'Louis Philippe, Duke of Orléans', ruler: 'King Philippe', mood: -1, becomes: { 'Louis Philippe, Duke of Orléans': 'King of the French' }, text: 'The richest man in France calls himself Philippe Égalité, and now Your Majesty. He had always thought he would look well on a coin.' }
        ]
      },
      {
        id: 'trial', when: '1792 Winter', until: '1792 Winter', title: 'The Trial of Louis Capet', by: 'vote', about: 'Louis XVI', needs: (is) => is.regime === 'republic' && is.lives('Louis XVI'),
        text: 'An iron cupboard full of letters has been found in the Tuileries. The Convention calls its members one by one to say, aloud, what is to be done with the man who was king.',
        options: [
          { id: 'death', label: 'Death', about: 'War with Britain and the Dutch follows, and the Bourbon courts turn away.', votes: 55, lean: 1, past: true, mood: 1, dies: ['Louis XVI'], end: 'Guillotined in Paris, by a vote of the Convention.', war: SEA, quit: ['spain', 'naples', 'duchies'], unrest: ['Anjou and Poitou', 'Brittany', 'Lyonnais and Auvergne'], text: 'Louis dies on the guillotine before a silent square. Drums drown his last words, and Britain’s ambassador asks for his passports.' },
          { id: 'prison', label: 'Prison until the peace', about: 'A hostage is worth more alive.', votes: 40, lean: 0, text: 'Louis stays in the Temple. He teaches his son geography, from a map that keeps changing.' },
          { id: 'exile', label: 'Exile to America', about: 'Thomas Paine’s idea.', votes: 35, lean: -1, mood: -1, becomes: { 'Louis XVI': 'Former King, in exile', 'Marie Antoinette': 'Former Queen, in exile' }, text: 'Louis sails for Philadelphia. He is said to be happy there, mending locks.' }
        ]
      },

      // --- 1793 to 1795: the Republic in danger ----------------------------------
      {
        id: 'bread', when: '1793 Spring', until: '1793 Autumn', title: 'Bread, and a Bankrupt Crown', by: 'crown', needs: (is) => is.regime === 'kingdom',
        text: 'The Revolution was put off, and its bills were not. The crown cannot pay its soldiers, and bread costs a day’s wages.',
        options: [
          { id: 'grant', label: 'Grant a constitution', about: 'France becomes a constitutional monarchy.', votes: 45, lean: 1, past: true, regime: 'constitutional', becomes: { KING: 'King of the French' }, text: 'The King signs what he refused four years ago. Nobody calls it generosity.' },
          { id: 'ovens', label: 'Empty the treasury into the ovens', about: '−30 from the National Treasury, and calm.', votes: 35, lean: 0, treasury: -30, mood: -1, calm: ['Île-de-France', 'Burgundy', 'Normandy', 'Champagne and Lorraine'], text: 'The crown buys grain in Genoa and Danzig, at any price. There is bread. There is nothing else.' },
          { id: 'troops', label: 'Send soldiers to the markets', about: 'Order, of a kind.', votes: 35, lean: -1, mood: 2, unrest: ['Île-de-France', 'Burgundy', 'Languedoc'], text: 'Dragoons guard the bakers. Half of them have not been paid since March, and some are in the queue.' }
        ]
      },
      {
        id: 'vendee', when: '1793 Spring', until: '1793 Spring', title: 'Three Hundred Thousand Men', by: 'vote', needs: (is) => is.regime !== 'kingdom' && wars(is),
        text: 'France is at war with half of Europe and is running out of soldiers. In the west, they say, they will fight the recruiters before they fight the Austrians.',
        options: [
          { id: 'levy', label: 'Take them by lot', about: '+3 Manpower. The Vendée will rise.', votes: 65, lean: 1, past: true, men: 30000, unrest: ['Anjou and Poitou', 'Anjou and Poitou', 'Brittany'], text: 'The lots are drawn. In the Vendée the peasants pin hearts to their coats, and fetch their old lords to lead them.' },
          { id: 'call', label: 'Call for volunteers', about: '+1 Manpower.', votes: 40, lean: -1, men: 10000, mood: -1, text: 'Ten thousand come. The Vendée gets in its harvest.' }
        ]
      },
      {
        id: 'girondins', when: '1793 Summer', until: '1793 Summer', title: 'Cannon Around the Convention', by: 'streets', needs: (is) => is.regime === 'republic',
        text: 'The National Guard of Paris has surrounded the Convention with a hundred and sixty cannon. It wants twenty-nine deputies handed over: the Girondins, who would share power with the provinces.',
        options: [
          { id: 'arrest', label: 'Hand them over', about: 'The Jacobins rule, with a Committee of Public Safety.', votes: 60, lean: 1, past: true, mood: 1, unrest: ['Lyonnais and Auvergne', 'Provence', 'Normandy'], text: 'The Convention walks out, looks into the cannon, and walks back in. The Girondins are arrested. Lyon, Marseille and Toulon rise.' },
          { id: 'refuse', label: 'Refuse', about: 'The Republic stays moderate.', votes: 45, lean: -1, mood: -2, text: 'The deputies sit all night with their hats on. In the morning the gunners have gone home to breakfast.' }
        ]
      },
      {
        id: 'boots', when: '1793 Summer', until: '1793 Winter', title: 'Boots for the Armies', by: 'you', paths: ['economics'], needs: wars,
        text: 'The armies of France are marching barefoot. A clerk at the Ministry of War offers you the contract for boots.',
        options: [
          { id: 'sell', label: 'Take the contract', about: '−5 Wealth. It should bring you 11.', cost: 5, outcomes: [
            { odds: 75, you: { wealth: 11 }, text: 'Your boots march to the Rhine. The Ministry pays, late: 11 Wealth.' },
            { odds: 25, you: { influence: -2 }, text: 'The soles are cardboard. You say that you were cheated too. You lose the money, and 2 Influence.' }
          ] },
          { id: 'gift', label: 'Give the nation a thousand pairs', about: '−3 Wealth, +2 Influence.', cost: 3, you: { influence: 2 }, text: 'A thousand pairs, free. The Convention decrees that you have deserved well of the fatherland.' },
          { id: 'no', label: 'Stay out of sight', about: 'It is a dangerous year to be noticed.', text: 'You regret that you have no leather.' }
        ]
      },
      {
        id: 'toulon', when: '1793 Autumn', until: '1793 Autumn', title: 'The Guns at Toulon', by: 'vote', needs: (is) => is.regime !== 'kingdom' && wars(is) && is.lives(NAPOLEON),
        text: 'Toulon has opened its harbour to the enemy. The siege guns have no commander. A thin captain of twenty-four, called Buonaparte, says that he can see from here where to put them.',
        options: [
          { id: 'buonaparte', label: 'Give them to Captain Buonaparte', about: 'His first chance. It may make his name.', votes: (is) => 55 + 5 * is.wins, lean: 1, past: true, outcomes: [
            { odds: (is) => 65 + 5 * is.command, glory: 1, general: 2, text: 'His guns take the little fort above the harbour, and the enemy fleet has to run. Buonaparte is made a general at twenty-four.' },
            { odds: 15, text: 'The attack fails in the rain. Toulon is starved out by spring, and nobody remembers who had the guns.' }
          ] },
          { id: 'other', label: 'Send for an older man', about: 'Somebody with a name.', votes: 45, lean: -1, text: 'A general of sixty takes the guns. Toulon falls in time. The thin captain is sent to inspect coastal forts.' }
        ]
      },
      {
        id: 'terror', when: '1793 Autumn', until: '1793 Autumn', title: 'Terror Is the Order of the Day', by: 'vote', needs: (is) => is.regime === 'republic' && is.mood >= 1,
        text: 'The Republic is betrayed in the ports, hungry in the towns and invaded on every side. The Committee of Public Safety asks for the power to arrest anybody.',
        options: [
          { id: 'terror', label: 'Give it that power', about: 'The Terror begins. +3 Manpower, and no one is safe.', votes: 65, lean: 1, past: true, mood: 1, men: 30000, dies: ['Marie Antoinette', 'Louis Philippe, Duke of Orléans', 'Jean Sylvain Bailly', 'Olympe de Gouges'], text: 'The whole nation is called to arms, and the guillotine is moved to a larger square. The Queen goes first, and then those who made the Revolution.' },
          { id: 'law', label: 'Keep to the law', about: 'Trials, with lawyers.', votes: 45, lean: -1, mood: -2, text: 'The Convention votes that a republic which fears its citizens is none. Robespierre takes off his spectacles, and wipes them.' }
        ]
      },
      {
        id: 'mission', when: '1793 Autumn', until: '1793 Winter', title: 'On Mission to the Armies', by: 'you', paths: ['politics'], standing: 'notables', needs: (is) => is.regime === 'republic',
        text: 'The Republic sends civilians with plumed hats to watch over its generals. The next coach to the front has an empty seat.',
        options: [
          { id: 'go', label: 'Take it', about: 'Likely +1 Influence and +1 Command.', outcomes: [
            { odds: 80, you: { influence: 1, command: 1 }, text: 'You ride at the head of a column, hat on the point of your sword. The soldiers laugh, and follow.' },
            { odds: 20, you: { influence: -1 }, text: 'The army is beaten on the day you arrive. You are asked to explain it.' }
          ] },
          { id: 'stay', label: 'Stay in Paris', about: 'Absent men are easily denounced.', text: 'You stay, and sit with your back to the wall.' }
        ]
      },
      {
        id: 'danton', when: '1794 Spring', until: '1794 Spring', title: 'The Indulgents', by: 'vote', about: 'Georges Danton', needs: (is) => is.did('terror', 'terror') && is.regime === 'republic' && is.lives('Georges Danton') && is.lives('Maximilien Robespierre'),
        text: 'Danton has had enough of blood, and says so loudly. Robespierre has a list, and Danton’s name is at the top of it.',
        options: [
          { id: 'arrest', label: 'Arrest Danton', about: 'Robespierre has no rival left.', votes: 65, lean: 1, past: true, mood: 1, dies: ['Georges Danton', 'Camille Desmoulins', 'Nicolas de Condorcet', 'Antoine Lavoisier'], end: 'Guillotined in Paris. “Show my head to the people,” you told the executioner. “It is worth it.”', text: '“Show my head to the people,” Danton tells the executioner. “It is worth it.” The carts are fuller every day.' },
          { id: 'mercy', label: 'Open the prisons', about: 'The Terror ends, and Robespierre is alone.', votes: 45, lean: -1, mood: -3, text: 'Danton speaks for two hours, and they can hear him across the river. The prisons are opened. The executioner asks about his pension.' }
        ]
      },
      {
        id: 'ministers', when: '1794 Spring', until: '1794 Summer', title: 'A New Assembly', by: 'vote', needs: (is) => is.regime === 'constitutional',
        text: 'France votes. In every market town they are singing, and not always the same song.',
        options: [
          { id: 'middle', label: 'The party of order', about: 'King and Assembly go on together.', votes: 50, lean: 0, past: true, text: 'The moderates win by a little, and everybody is a little disappointed. That is what they were elected for.' },
          { id: 'jacobins', label: 'The Jacobins', about: 'France moves to the radicals.', votes: 35, lean: 1, mood: 2, text: 'The Jacobins win the towns. On the first day somebody proposes to melt down the throne.' },
          { id: 'royalists', label: 'The King’s friends', about: 'France moves to the King.', votes: 35, lean: -1, mood: -2, text: 'The countryside votes for the King. White cockades are sold openly again.' }
        ]
      },
      {
        id: 'thermidor', when: '1794 Summer', until: '1794 Summer', title: 'The Ninth of Thermidor', by: 'vote', about: 'Maximilien Robespierre', needs: (is) => is.did('terror', 'terror') && !is.did('danton', 'mercy') && is.regime === 'republic' && is.lives('Maximilien Robespierre'),
        text: 'Robespierre has told the Convention that there are traitors in it. He would not say who. Every man in the hall now believes that he is on the list.',
        options: [
          { id: 'fall', label: 'Down with the tyrant', about: 'The Terror ends, with one last cart.', votes: 65, lean: -1, past: true, mood: -3, dies: ['Maximilien Robespierre'], end: 'Guillotined in Paris, with your jaw in a bandage, by those you had frightened.', text: '“The blood of Danton chokes him!” Robespierre is shouted down, and dies on the guillotine the next day. Paris dances.' },
          { id: 'stand', label: 'Stand by Robespierre', about: 'The Republic of Virtue, under one man.', votes: 32, lean: 1, mood: 1, crown: 'Maximilien Robespierre', ruler: 'Maximilien Robespierre', becomes: { 'Maximilien Robespierre': 'President of the Convention' }, text: 'His accusers are in the carts by evening. Robespierre governs France alone, and lives in a carpenter’s spare room.' }
        ]
      },
      {
        id: 'estates', when: '1795 Spring', until: '1795 Autumn', title: 'The Estates Again', by: 'crown', needs: (is) => is.regime === 'kingdom',
        text: 'The debt has doubled. There is only one body in France that can agree to new taxes, and the last time it met it moved to a tennis court.',
        options: [
          { id: 'grant', label: 'Call it, and sign what it asks', about: 'France becomes a constitutional monarchy.', votes: 50, lean: 1, past: true, regime: 'constitutional', becomes: { KING: 'King of the French' }, treasury: 20, text: 'They come back older, with the same constitution in their bags. This time it is signed within the month.' },
          { id: 'refuse', label: 'Do without', about: 'The crown stands alone.', votes: 50, lean: -1, mood: 2, unrest: ['Île-de-France', 'Lyonnais and Auvergne', 'Brittany'], text: 'The King rules by decree. The decrees are torn down by night, in every town with a wall to put them on.' }
        ]
      },
      {
        id: 'basel', when: '1795 Summer', until: '1795 Winter', title: 'Prussia Wants Peace', by: 'vote', needs: (is) => is.war('prussia'),
        text: 'Prussia is out of money, and has Poland to digest. Its envoys are at Basel, and would sign tomorrow.',
        options: [
          { id: 'sign', label: 'Sign', about: 'Peace with Prussia. Austria fights on.', votes: 70, lean: 0, past: true, peace: ['prussia'], text: 'Peace is signed at Basel. For the first time a king has made a treaty with the Revolution.' },
          { id: 'fight', label: 'Fight on', about: 'To the Rhine, and over it.', votes: 35, lean: 1, mood: 1, text: 'The envoys are sent home. “Tyrants,” says the reply, “are not treated with.”' }
        ]
      },
      {
        id: 'year3', when: '1795 Summer', until: '1795 Summer', title: 'The Constitution of Year Three', by: 'vote', needs: (is) => is.regime === 'republic',
        text: 'The Convention has sat for three years and is sick of itself. It must leave something behind that is neither a king, nor a mob, nor a Robespierre.',
        options: [
          { id: 'directory', label: 'Five Directors', about: 'France is governed by a Directory.', votes: 65, lean: 0, past: true, regime: 'directory', becomes: { KING: 'Former President of the Convention' }, text: 'Five Directors in plumed hats, two houses to watch them, and a vote for those who own something. Nobody loves it, which was the idea.' },
          { id: 'people', label: 'A vote for every man', about: 'France stays a republic, under the constitution of 1793.', votes: 35, lean: 1, mood: 1, regime: 'republic', ruler: 'The National Assembly', becomes: { KING: 'Former President of the Convention' }, text: 'The constitution of 1793 is taken out of its cedar box. Every man has a vote, and for a week every man uses it.' },
          { id: 'king', label: 'Call back a king', about: 'A constitutional monarchy under Louis, Count of Provence.', votes: 30, lean: -1, needs: (is) => is.lives(PROVENCE), regime: 'constitutional', crown: PROVENCE, ruler: 'Louis XVIII', mood: -1, peace: EVERYBODY, becomes: { KING: 'Former President of the Convention', [PROVENCE]: 'King of the French, as Louis XVIII' }, text: 'The Count of Provence comes home from Verona and signs everything, with gout and good grace. He is Louis XVIII. Church bells ring that had been cannon.' }
        ]
      },
      {
        id: 'vendemiaire', when: '1795 Autumn', until: '1795 Autumn', title: 'The Thirteenth of Vendémiaire', by: 'vote', needs: (is) => republic(is) && is.lives(NAPOLEON),
        text: 'Twenty-five thousand royalists are marching on the government through the rain. There are five thousand men to stop them, forty guns in a field at Sablons, and an unemployed general called Buonaparte in the gallery.',
        options: [
          { id: 'buonaparte', label: 'Send for Buonaparte', about: 'He will use the guns.', votes: (is) => 48 + 10 * is.glory, lean: 1, past: true, outcomes: [
            { odds: (is) => 70 + 5 * is.command, glory: 1, general: 1, text: 'A cavalryman called Murat fetches the guns. By evening it is over: a whiff of grapeshot, people call it later. Buonaparte commands the Army of the Interior.' },
            { odds: 12, mood: -2, unrest: ['Île-de-France'], text: 'The guns come too late. The fighting lasts three days, and the government survives by promising everybody everything.' }
          ] },
          { id: 'menou', label: 'Leave it to General Menou', about: 'He would rather talk.', votes: 45, lean: 0, outcomes: [
            { odds: 60, text: 'Menou talks until the rain has soaked everybody. The royalists go home, and come back on election day.' },
            { odds: 40, mood: -2, unrest: ['Île-de-France'], text: 'Menou is talking when the first shots fall. It takes three days to win back Paris.' }
          ] },
          { id: 'yield', label: 'Give them new elections', about: 'The royalists will win them.', votes: 25, lean: -1, mood: -2, text: 'New elections are promised. All over Paris, tailors are asked for white ribbon.' }
        ]
      },

      // --- 1796 to 1798: the Directory, and the rise of a general ------------------
      {
        id: 'italy', when: '1796 Spring', until: '1796 Spring', title: 'Who Commands in Italy?', by: 'vote', needs: (is) => is.regime !== 'kingdom' && (is.war('austria') || is.war('sardinia')) && is.lives(NAPOLEON),
        text: 'The army at Nice has no bread, no boots and no pay. On the other side of the mountains lies the richest plain in Europe. Carnot has a plan for it by General Buonaparte, who is twenty-six.',
        options: [
          { id: 'buonaparte', label: 'Give him the army', about: 'Win, and nobody will ever forget him.', votes: (is) => 38 + 14 * is.glory + 4 * is.wins, lean: 0, past: true, army: 'Army of Italy', general: 1, text: 'Buonaparte takes command at Nice, and drops the u from his name. “Soldiers, you are naked and hungry,” he says. “I will lead you into the most fertile plains in the world.”' },
          { id: 'other', label: 'Give it to General Kellermann', about: 'The victor of Valmy, and no trouble to anybody.', votes: 55, lean: 0, text: 'Kellermann takes command, and holds the passes. He holds them very well.' }
        ]
      },
      {
        id: 'veto', when: '1796 Summer', until: '1796 Autumn', title: 'The King’s Veto', by: 'crown', needs: (is) => is.regime === 'constitutional',
        text: 'The Assembly wants to sell the crown’s forests and put the King’s guard under its own orders. The constitution allows a king to say no.',
        options: [
          { id: 'sign', label: 'Sign', about: 'Calm, at the price of the forests.', votes: 55, lean: 1, past: true, mood: -1, treasury: 15, text: 'The King signs, and goes hunting in what is left.' },
          { id: 'veto', label: 'Say no', about: 'The Assembly will not take it quietly.', votes: 45, lean: -1, mood: 2, unrest: ['Île-de-France'], text: '“I forbid it,” writes the King. By evening they sing it in the streets, to a rude tune.' }
        ]
      },
      {
        id: 'rivoli', when: '1796 Winter', until: '1796 Winter', title: 'News from Italy', by: 'fate', needs: (is) => is.did('italy', 'buonaparte') && is.lives(NAPOLEON),
        text: 'A courier has come over the Alps, on his fourth horse.',
        outcomes: [
          { odds: (is) => 40 + 5 * is.command + 25 * is.wins, glory: 2, treasury: 40, text: 'Lodi, Arcole, Rivoli. In ten months Bonaparte has beaten five Austrian armies. Wagons of gold and paintings roll into Paris, and his face is in every window.', triumph: true },
          { odds: 20, text: 'Mantua still holds. Bonaparte sends long reports, and the Directors have begun to skim them.' },
          { odds: 10, glory: -1, unrest: ['Provence'], text: 'Bonaparte has been beaten before Mantua, and is falling back on Nice. The army eats its horses.' }
        ]
      },
      {
        id: 'balance', when: '1797 Summer', until: '1797 Summer', title: 'The Crown in the Balance', by: 'streets', needs: monarchy,
        text: 'It has come to the question that everybody had been avoiding. The Guard is in the courtyard, the Assembly is in session, and Paris is in the street.',
        options: [
          { id: 'law', label: 'King and Assembly together', about: 'France is a constitutional monarchy.', votes: 55, lean: 0, past: true, regime: 'constitutional', becomes: { KING: 'King of the French' }, text: 'The King goes to the Assembly on foot, and is given a chair. Both sides say afterwards that they won.' },
          { id: 'king', label: 'The King alone', about: 'The Kingdom of France, as it was of old.', votes: 32, lean: -1, regime: 'kingdom', becomes: { KING: 'King of France' }, text: 'The Guard clears the hall. This time there is no tennis court, as the King has had it locked.' },
          { id: 'people', label: 'The people alone', about: 'France becomes a republic.', votes: 32, lean: 1, regime: 'republic', mood: 1, unrest: ['Anjou and Poitou', 'Brittany'], becomes: { KING: 'Former King, in exile' }, text: 'A carriage leaves the Tuileries by the garden gate. By noon a red cap is sitting on the palace clock. France is a republic.' }
        ]
      },
      {
        id: 'fructidor', when: '1797 Autumn', until: '1797 Autumn', title: 'The Royalists Win the Vote', by: 'vote', needs: (is) => is.regime === 'directory',
        text: 'The elections have gone to friends of the King. Three of the Directors would like to lose the results. The army has offered to help them look.',
        options: [
          { id: 'army', label: 'Call in the army', about: 'The Directory lives. It now owes its life to generals.', votes: 62, lean: 1, past: true, mood: 1, text: 'Troops occupy Paris before dawn. Half the results are annulled, and sixty-five deputies are sent to Guiana. The generals take note.' },
          { id: 'stand', label: 'Let the vote stand', about: 'The King’s friends take their seats, and will ask for him back.', votes: 45, lean: -1, mood: -2, text: 'The new deputies take their seats, and hum a tune under their breath. Everybody knows the words.' }
        ]
      },
      {
        id: 'campo', when: '1797 Autumn', until: '1797 Winter', title: 'Peace with the Emperor?', by: 'vote', needs: (is) => is.war('austria') && is.triumph,
        text: 'Bonaparte is a few days from Vienna, and has begun to make peace on his own. He asks Paris to agree, in the tone of one who is not asking.',
        options: [
          { id: 'sign', label: 'Sign his peace', about: 'Peace with Austria.', votes: 70, lean: 0, past: true, peace: ['austria', 'sardinia'], text: 'Peace is signed at Campo Formio. Bonaparte breaks a tea service to hurry it along, and comes home a hero.' },
          { id: 'fight', label: 'On to Vienna', about: 'The war goes on.', votes: 30, lean: 1, mood: 1, text: 'The Directors want Vienna. Bonaparte says that they may come and fetch it.' }
        ]
      },
      {
        id: 'restoration', when: '1798 Spring', until: '1798 Spring', title: 'A Letter from the Count of Provence', by: 'vote', needs: (is) => is.did('fructidor', 'stand') && is.regime === 'directory' && is.lives(PROVENCE),
        text: 'He promises a pardon, a constitution, and that everybody may keep what they bought from the Church. Royalists have the votes to bring him home, or very nearly.',
        options: [
          { id: 'king', label: 'Bring him home', about: 'A constitutional monarchy, under Louis XVIII.', votes: 55, lean: -1, past: true, regime: 'constitutional', crown: PROVENCE, ruler: 'Louis XVIII', peace: EVERYBODY, becomes: { [PROVENCE]: 'King of the French, as Louis XVIII' }, text: 'Louis XVIII drives into Paris. Old ladies throw lilies, and younger people watch with folded arms.' },
          { id: 'no', label: 'Leave it unanswered', about: 'The Directory goes on.', votes: 50, lean: 1, text: 'The letter is filed. The Directory goes on, from one week to the next.' }
        ]
      },
      {
        id: 'egypt', when: '1798 Spring', until: '1798 Spring', title: 'What to Do with Bonaparte', by: 'vote', needs: (is) => republic(is) && is.glory >= 3 && is.lives(NAPOLEON),
        text: 'He is twenty-eight, adored, and back in Paris with nothing to do. The Directors find that they would like him to be somewhere else.',
        options: [
          { id: 'egypt', label: 'Send him to Egypt', about: 'Glory, or a grave, and either way three weeks’ sail from here.', votes: 62, lean: 0, past: true, outcomes: [
            { odds: 80, glory: 1, text: 'Nelson burns his fleet, but Bonaparte wins under the Pyramids, and Paris wears turbans. He leaves the army behind, slips past the English, and lands at Fréjus.' },
            { odds: 20, glory: -2, text: 'Nelson burns his fleet, and plague does the rest. Bonaparte comes home in a fishing boat, without his army. People cross the street.' }
          ] },
          { id: 'england', label: 'Send him to invade England', about: 'He will see at once that it cannot be done.', votes: 30, lean: 1, glory: -1, text: 'Bonaparte inspects the coast for two weeks, and says that it cannot be done. It is the first time anybody has heard him say so.' },
          { id: 'home', label: 'Keep him where we can see him', about: 'He can see us too.', votes: 30, lean: -1, text: 'Bonaparte joins the Institute, and attends lectures on chemistry. He sits in the front row, and asks the Directors how they are sleeping.' }
        ]
      },
      {
        id: 'palace', when: '1798 Autumn', until: '1798 Winter', title: 'The King’s Ten Years', by: 'streets', needs: (is) => is.regime === 'kingdom',
        text: 'It is nearly ten years since the tennis court. The deputies of that summer are grey now, and some of their sons are in the Guard.',
        options: [
          { id: 'holds', label: 'The crown holds', about: 'The Kingdom of France goes on.', votes: 58, lean: -1, past: true, mood: -1, text: 'The anniversary passes with fireworks. The police count the crowd, and the crowd counts the police.' },
          { id: 'falls', label: 'The crown falls', about: 'France becomes a republic.', votes: 38, lean: 1, regime: 'republic', mood: 1, unrest: ['Anjou and Poitou', 'Brittany'], becomes: { KING: 'Former King, in exile' }, text: 'The Guard opens the gates from the inside. France is a republic, ten years late.' }
        ]
      },

      // --- 1799 and 1800: the sword -----------------------------------------------
      {
        id: 'second', when: '1799 Spring', until: '1799 Spring', title: 'The Second Coalition', by: 'fate', needs: (is) => is.regime !== 'kingdom' && (is.did('war', 'declare') || is.did('constitution', 'depose')) && !is.war('austria'),
        text: 'The Emperor has had a year and a half to think about the last war.',
        outcomes: [{ odds: 1, war: KINGS, text: 'Austria takes up arms again. The armies of France fall back in Italy and on the Rhine.' }]
      },
      {
        id: 'prairial', when: '1799 Summer', until: '1799 Summer', title: 'The Republic Needs a Sword', by: 'vote', needs: (is) => is.regime === 'directory',
        text: 'Italy is lost, the treasury is empty, and highwaymen rob the mail within sight of Paris. Sieyès, the newest Director, is looking for a general. “I need a sword,” he says.',
        options: [
          { id: 'sword', label: 'Find him one', about: 'A general will be asked to save the state.', votes: 58, lean: -1, past: true, text: 'Sieyès tries one general after another. One is killed in Italy. “There is your man,” says the next, when he hears who has landed at Fréjus.' },
          { id: 'levy', label: 'Call out the nation', about: '+3 Manpower. The Jacobins are back.', votes: 50, lean: 1, mood: 1, men: 30000, text: 'Every man of twenty is called up, and the Jacobins meet again in a riding school. The line holds at Zürich.' }
        ]
      },
      {
        id: 'brumaire', when: '1799 Autumn', until: '1799 Autumn', title: 'The Eighteenth of Brumaire', by: 'vote', asks: NAPOLEON, needs: (is) => is.regime !== 'kingdom' && is.glory >= 2 && is.lives(NAPOLEON),
        text: 'The deputies have been moved to Saint-Cloud, for their safety. Grenadiers stand in the park. Bonaparte has gone in to speak to them, and through the doors people are shouting: “Outlaw him!”',
        options: [
          { id: 'consul', label: 'Make Bonaparte First Consul', about: 'One man will govern France.', tries: true, his: ['Call in the grenadiers', 'The deputies decide whether you are First Consul or an outlaw. Your fame speaks for you.'], votes: (is) => 24 + 16 * is.glory + (is.did('prairial', 'sword') ? 8 : 0) - (is.regime === 'constitutional' ? 15 : 0), lean: 0, past: true, regime: 'consulate', title: 'First Consul of the French Republic', becomes: { KING: 'Former King, in exile' }, text: 'Lucien Bonaparte swears to run his own brother through if he betrays liberty. The drums beat, and the deputies leave by the windows. “The Revolution,” says the First Consul, “is over.”' },
          { id: 'serve', label: 'Let the matter rest', his: ['Bow, and go home', 'You remain a general, and France remains as it is.'], text: 'Bonaparte bows, and walks back to his carriage through the grenadiers. Sieyès watches him go with his mouth open.' },
          { id: 'outlaw', label: 'Outlaw him', about: 'The government stands. So does the law.', votes: 65, lean: 0, glory: -3, becomes: { [NAPOLEON]: 'General, in disgrace' }, text: 'The grenadiers look at the deputies, then at their general, and ground their arms. Bonaparte is led out of the hall, very pale.' }
        ]
      },
      {
        id: 'marengo', when: '1800 Summer', until: '1800 Summer', title: 'Over the Great Saint Bernard', by: 'fate', needs: (is) => is.regime === 'consulate' && is.lives(NAPOLEON),
        text: 'The First Consul has taken an army over the Alps in the snow, on a mule.',
        outcomes: [
          { odds: (is) => 85 + 5 * is.command, glory: 1, text: 'At Marengo the battle is lost at three o’clock, and won at five. Bonaparte comes home, and Paris is lit up for three nights.' },
          { odds: 8, regime: 'republic', ruler: 'The Senate', glory: -3, becomes: { [NAPOLEON]: 'General, in disgrace' }, title: '', text: 'At Marengo the battle is lost at three o’clock, and no help comes. In Paris the Senate takes back what it lent him, and France is a republic without a master.' }
        ]
      },
      {
        id: 'luneville', when: '1800 Autumn', until: '1800 Winter', title: 'The Emperor Gives In', by: 'fate', needs: (is) => is.did('marengo') && is.regime === 'consulate' && is.war('austria'),
        text: 'Austrian envoys have asked for passports to Lunéville.',
        outcomes: [{ odds: 1, peace: ['austria', 'sardinia'], text: 'Austria makes peace at Lunéville, and recognizes the Rhine as the border of France.' }]
      },
      {
        id: 'crown', when: '1800 Autumn', until: '1800 Autumn', title: 'The Crown of Charlemagne', by: 'vote', asks: NAPOLEON, needs: (is) => is.regime === 'consulate' && is.lives(NAPOLEON),
        text: 'A bomb has missed the First Consul’s carriage by seconds. Everything, people say, hangs on one life. What if it were not a life, but a dynasty?',
        options: [
          { id: 'emperor', label: 'Emperor of the French', about: 'France becomes an empire.', tries: true, his: ['Ask France for the crown', 'The whole nation votes on it.'], votes: (is) => 54 + 8 * is.glory, lean: 0, past: true, regime: 'empire', title: 'Emperor of the French, as Napoleon I', text: 'The Pope has come from Rome to crown him. At the last moment Napoleon takes the crown out of his hands, and puts it on himself.' },
          { id: 'consul', label: 'First Consul, and no more', about: 'France remains a republic, at least in name.', his: ['Refuse it', 'You remain First Consul.'], votes: 50, lean: 1, text: '“A crown,” says the First Consul, “is a hat that lets in the rain.” He does not say that he will never wear one.' },
          { id: 'recall', label: 'Recall the Bourbons', about: 'A constitutional monarchy, under Louis XVIII.', his: ['Give it back to the Bourbons', 'A constitutional monarchy, under Louis XVIII. You are its Constable.'], votes: 22, lean: -1, needs: (is) => is.lives(PROVENCE), regime: 'constitutional', crown: PROVENCE, ruler: 'Louis XVIII', title: 'Constable of France', peace: EVERYBODY, becomes: { [PROVENCE]: 'King of the French, as Louis XVIII' }, text: 'To everybody’s surprise he answers the letter. Louis XVIII comes home, and makes the man who let him in Constable of France.' }
        ]
      }
    ]
  };
})();

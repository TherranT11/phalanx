// Seek to Marry: who may ask, whom, the odds, and what each answer does.
const check = require('./helper');

check(async ({ part, pg, ev, ok, txt, wait, shot, go }) => {
  const alone = { alone: true };
  const c = (id) => `characters.find((o) => o.id === '${id}')`;
  const open = async (id) => {
    await ev(`(() => { game.you = '${id}'; changed(); openSheet(yourself()); showTab('characters'); })()`);
    return txt('.sheet .actions');
  };

  if (part === 'ask') {
    await go('#campaign/rome', alone);
    ok('a single man may ask', (await open('dentatus')).includes('Seek to Marry'));
    ok('not one with a wife', !(await open('barbatus')).includes('Marry'));
    ok('nor a woman', !(await open('papiria')).includes('Marry'));
    await go('#campaign/west', alone);
    ok('nor a boy, even an Emperor', !(await open('honorius')).includes('Marry') && await ev(`!mayOrder(${c('honorius')}, 'marry')`));
    await ev(`(() => { ${c('honorius')}.years = 18; })()`);
    ok('until he is 18', (await open('honorius')).includes('Seek to Marry'));

    await go('#campaign/rome', alone);
    await open('cursor');
    await pg.click('.actions >> text=Seek to Marry');
    const list = await txt('.brides');
    ok('single women of 16 or more, but not his sister', ['Valeria', 'Fabia', 'Decia', 'Sempronia', 'Junia'].every((n) => list.includes(n)) &&
      !['Papiria', 'Claudia', 'Verginia', 'Cornelia', 'Batbaal'].some((n) => list.includes(n + ',')), list);
    ok('with her family’s average Influence', list.includes('Valeria, 24. Family: Marcus Valerius Corvus, Marcus Valerius Maximus | Influence 11.3') && list.includes('Junia, 26. Family: Gaius Junius Bubulcus | Influence 6.5'), list);
    ok('the button waits for a choice', await pg.isDisabled('#btnGiveOrder'));
    await pg.click('.brides .role:has-text("Valeria")');
    ok('no help: 5 or more', (await txt('#actionForm .answer')).includes('accept on a roll of 5 or more: 2 in 6'), await txt('#actionForm .answer'));
    await pg.check('#dowry');
    ok('a dowry: 4 or more', (await txt('#actionForm .answer')).includes('accept on a roll of 4 or more: 3 in 6'), await txt('#actionForm .answer'));
    await pg.click('.brides .role:has-text("Junia")');
    ok('and more Influence: 3 or more', (await txt('#actionForm .answer')).includes('accept on a roll of 3 or more: 4 in 6'), await txt('#actionForm .answer'));
    await shot('m-ask');
    await pg.click('#btnGiveOrder');
    ok('it takes an action and his own Wealth', (await txt('.slots')).includes('Ask to marry Junia, with a dowry of 2 Wealth') && await ev(`${c('cursor')}.wealth === 1 && game.treasury.rome === 30`), await txt('.slots'));
    ok('only one at a time', (await ev(`giveOrder(${c('cursor')}, { kind: 'marry', cost: 0, to: 'decia' })`)).includes('waiting for an answer'));
    await pg.click('.slots button');
    ok('cancelled, it comes back', await ev(`${c('cursor')}.wealth === 3 && !${c('cursor')}.orders.length`));
    await ev(`(() => { ${c('cursor')}.wealth = 1; changed(); })()`);
    await pg.click('.actions >> text=Seek to Marry');
    ok('no dowry he cannot pay', await pg.isDisabled('#dowry') && (await ev(`giveOrder(${c('cursor')}, { kind: 'marry', cost: 2, to: 'decia' })`)).includes('not have enough'));
  }

  if (part === 'answer') {
    await go('#campaign/rome', alone);
    await ev(`UNREST.rollForRevolt = () => 0`);
    const ask = (man, woman, cost, die) => ev(`(() => {
      const why = giveOrder(${c(man)}, { kind: 'marry', cost: ${cost}, to: '${woman}' });
      if (why) return why;
      for (const o of characters) if (o.id !== '${man}') o.orders = [];
      const random = Math.random;
      Math.random = () => (${die} - 0.5) / 6;
      const lines = carryOutOrders();
      Math.random = random;
      changed();
      return lines.join(' ');
    })()`);
    await ev(`(() => { game.you = 'cursor'; changed(); })()`);
    // Papirius Cursor has Influence 9, and Decia's family 8.5
    const no = await ask('cursor', 'decia', 2, 2);
    ok('2 + 2 is refused, and the dowry returned', no === 'Decia’s family refuses Lucius Papirius Cursor. They rolled 2 + 2 = 4, and 5 was needed. The dowry is returned.' && await ev(`${c('cursor')}.wealth === 3 && !kinship(${c('decia')})`), no);
    const yes = await ask('cursor', 'decia', 2, 3);
    ok('3 + 2 is accepted, and her father keeps it', yes === 'Lucius Papirius Cursor and Decia are married! They rolled 3 + 2 = 5, and 5 was needed. Publius Decius Mus keeps the dowry of 2 Wealth.' && await ev(`${c('cursor')}.wealth === 1 && ${c('decius')}.wealth === 5`), yes);
    ok('she is his wife, and takes your orders', await ev(`kinship(${c('decia')}) === 'wife' && isOwn(${c('decia')}) && !maySeek(${c('cursor')})`));
    const before = await ev('JSON.stringify(snapshot())');
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await wait(700);
    await ev(`(() => { openSheet(yourself()); showTab('characters'); })()`);
    ok('still married after a refresh', await ev('JSON.stringify(snapshot())') === before && (await txt('.sheet')).includes('Spouse | Decia') && (await txt('.roster')).includes('Decia (your wife)'));
    await ev(`(() => { characters.splice(characters.findIndex((o) => o.id === 'decia'), 1); changed(); })()`);
    ok('a widower may marry again', (await ask('cursor', 'junia', 0, 6)).includes('are married!') && await ev(`${c('cursor')}.relationships.filter(([, r]) => r === 'Spouse').length === 1`) && (await txt('.sheet')).includes('Late spouse | Decia (deceased)'), await txt('.sheet'));

    // Two ask for the same woman
    await ev(`(() => { COURT.RULES.onlyYourself = false; for (const o of characters) o.orders = []; for (const id of ['dentatus', 'fabricius']) placeOrder(${"characters.find((o) => o.id === id)"}, { kind: 'marry', cost: 0, to: 'fabia' }); Math.floor2 = Math.random; Math.random = () => 0.99; window.LINES = carryOutOrders(); Math.random = Math.floor2; })()`);
    ok('the first to be accepted has her', await ev(`(() => { const l = window.LINES.join(' '); return l.includes('Manius Curius Dentatus and Fabia are married!') && l.includes('Fabia is no longer free to marry.'); })()`), await ev('window.LINES'));
    // A grown son of yours can ask as well; a new game starts with nobody newly wed
    await go('#campaign/carthage', alone);
    ok('your son asks for himself', await ev(`(() => { game.you = 'hamilcar'; const son = ${c('gisgo')}; return isOwn(son) && giveOrder(son, { kind: 'marry', cost: 0, to: 'arishut' }) === null; })()`));
    await go('#campaign/east', alone);
    await go('#campaign/rome', alone);
    await ev(`(() => { sessionStorage.clear(); loadCampaign(); })()`);
    ok('a new game has no new weddings', await ev(`maySeek(${c('cursor')}) && brides(${c('cursor')}).length === 15`));
  }
});

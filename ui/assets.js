/*
 * The Assets panel under a character, and the window for selling one.
 */
(() => {
  const { $, make, isOwn, openWindow, kindOf, assetsOf, sellAsset, yieldOf } = window.PHALANX;

  function sell(a) {
    openWindow('Sell the ' + a.name, 'Sell for ' + a.price + ' Wealth', (ready) => {
      $('actionForm').replaceChildren(make('p', '', kindOf(a).name + ' in ' + a.province + '. ' + a.about),
        make('p', '', 'It brings in ' + yieldOf(a) + '. Once sold, it is gone from the family.'));
      ready(() => sellAsset(a));
    });
  }

  function assetsPanel(c) {
    const panel = make('section', 'panel assets');
    panel.append(make('h3', 'display', 'Assets'));
    const list = make('ul', '');
    for (const a of assetsOf(c)) {
      const item = make('li', '');
      const words = make('div', '');
      words.append(make('b', '', a.name), make('small', '', kindOf(a).name + ' · ' + a.province + ' · ' + yieldOf(a)), make('p', '', a.about));
      item.append(words);
      if (isOwn(c)) {
        const button = make('button', 'btn', 'Sell for ' + a.price);
        button.type = 'button';
        button.addEventListener('click', () => sell(a));
        item.append(button);
      }
      list.append(item);
    }
    panel.append(list.children.length ? list : make('p', 'note', 'None'));
    return panel;
  }

  Object.assign(window.PHALANX, { assetsPanel });
})();

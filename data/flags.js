/*
 * The flags of 1900, by nation, as drawings 60 wide and 40 high. Coats of arms are simplified.
 */
(() => {
  const across = (...bands) => { // stripes from top to bottom: colour, height
    let y = 0;
    return bands.map(([colour, h]) => {
      const s = `<rect y="${y}" width="60" height="${h}" fill="${colour}"/>`;
      y += h;
      return s;
    }).join('');
  };
  const down = (...bands) => { // stripes from left to right: colour, width
    let x = 0;
    return bands.map(([colour, w]) => {
      const s = `<rect x="${x}" width="${w}" height="40" fill="${colour}"/>`;
      x += w;
      return s;
    }).join('');
  };
  const field = (colour) => `<rect width="60" height="40" fill="${colour}"/>`;
  const star = (x, y, r, colour, turn = -90) => {
    const points = Array.from({ length: 10 }, (_, i) => {
      const a = (turn + i * 36) * Math.PI / 180;
      const d = i % 2 ? r * 0.38 : r;
      return (x + d * Math.cos(a)).toFixed(2) + ',' + (y + d * Math.sin(a)).toFixed(2);
    });
    return `<polygon points="${points.join(' ')}" fill="${colour}"/>`;
  };
  const crescent = (x, y, r, colour, back) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}"/><circle cx="${x + r * 0.27}" cy="${y}" r="${r * 0.8}" fill="${back}"/>`;
  const cross = (x, width, colour) => `<path d="M${x} 0V40M0 20H60" stroke="${colour}" stroke-width="${width}"/>`;
  const shield = (x, y, size, fill, edge, inside = '') =>
    `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-5-6H5V1Q5 5 0 7Q-5 5-5 1Z" fill="${fill}" stroke="${edge}" stroke-width="1.4"/>${inside}</g>`;

  const RED = '#c8202f';
  const WHITE = '#ffffff';
  const THIRD = 40 / 3;
  const tricolour = down(['#21397f', 20], [WHITE, 20], [RED, 20]);
  const ottoman = field(RED) + crescent(24, 20, 10, WHITE, RED) + star(38, 20, 5, WHITE, 180);

  window.CONTENT.flags = {
    britain: field('#1b2f6b')
      + `<path d="M0 0L60 40M60 0L0 40" stroke="${WHITE}" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" stroke="${RED}" stroke-width="2.8"/>`
      + cross(30, 13, WHITE) + cross(30, 8, RED),
    france: tricolour,
    algeria: tricolour,
    tunisia: field(RED) + `<circle cx="30" cy="20" r="11" fill="${WHITE}"/>` + crescent(29, 20, 7.5, RED, WHITE) + star(32, 20, 3.8, RED, 180),
    spain: across([RED, 10], ['#f4c430', 20], [RED, 10]) + shield(21, 20, 1.05, RED, '#8c6a1a'),
    portugal: down(['#2a5caa', 30], [WHITE, 30]) + shield(30, 20, 1.6, WHITE, RED, '<path d="M0-4V4M-3 0H3" stroke="#2a5caa" stroke-width="2"/>'),
    belgium: down(['#1a1a1a', 20], ['#f8d93c', 20], [RED, 20]),
    netherlands: across([RED, THIRD], [WHITE, THIRD], ['#21468b', THIRD]),
    luxembourg: across([RED, THIRD], [WHITE, THIRD], ['#3fa9dc', THIRD]),
    germany: across(['#1a1a1a', THIRD], [WHITE, THIRD], [RED, THIRD]),
    austria: across([RED, THIRD], [WHITE, THIRD], [RED, THIRD]) + `<rect x="30" y="${2 * THIRD}" width="30" height="${THIRD}" fill="#3f7d4e"/>`
      + shield(18, 20, 1, RED, '#b8912c', '<path d="M-4.3-1.5H4.3" stroke="#fff" stroke-width="3"/>')
      + shield(42, 20, 1, RED, '#b8912c', '<path d="M-4.3-3H4.3M-4.3 1H4.3" stroke="#fff" stroke-width="1.8"/>'),
    switzerland: field(RED) + `<path d="M30 9V31M19 20H41" stroke="${WHITE}" stroke-width="7"/>`,
    italy: down(['#2e8b4f', 20], [WHITE, 20], [RED, 20]) + shield(30, 20, 1.15, RED, '#21397f', '<path d="M0-5.2V6M-4.3-.5H4.3" stroke="#fff" stroke-width="2.4"/>'),
    denmark: field(RED) + cross(22, 6, WHITE),
    sweden: field('#1f5d9e') + cross(22, 7, '#f6c927')
      + `<svg width="18.5" height="16.5" viewBox="0 0 60 40" preserveAspectRatio="none">${field(RED)}<path d="M0 0H60L0 40H60Z" fill="#1f5d9e"/><path d="M0 0L60 40M60 0L0 40" stroke="${WHITE}" stroke-width="5"/>${cross(30, 11, WHITE)}${cross(30, 6, '#1f5d9e')}</svg>`,
    romania: down(['#21397f', 20], ['#f8d93c', 20], [RED, 20]),
    serbia: across([RED, THIRD], ['#21468b', THIRD], [WHITE, THIRD]),
    montenegro: field(WHITE) + `<rect x="4" y="4" width="52" height="32" fill="${RED}"/><path d="M30 10V30M20 20H40" stroke="${WHITE}" stroke-width="5"/>`,
    bulgaria: across([WHITE, THIRD], ['#2e8b57', THIRD], [RED, THIRD]),
    greece: field('#2a6ab8') + cross(30, 8, WHITE),
    crete: field('#2a6ab8') + `<rect width="26" height="16" fill="${RED}"/>` + cross(30, 8, WHITE) + star(13, 8, 5.5, WHITE),
    ottoman,
    egypt: ottoman,
    kuwait: ottoman,
    morocco: field('#b3202c'),
    russia: across([WHITE, THIRD], ['#21468b', THIRD], [RED, THIRD]),
    persia: field(WHITE) + `<rect width="60" height="6" fill="#2e8b4f"/><rect y="34" width="60" height="6" fill="${RED}"/>`
      + Array.from({ length: 12 }, (_, i) => `<path d="M30 9.5L31.8 15H28.2Z" fill="#d9a21b" transform="rotate(${i * 30} 30 20)"/>`).join('')
      + '<circle cx="30" cy="20" r="5.6" fill="#d9a21b"/>' // stands for the lion and sun
  };
})();

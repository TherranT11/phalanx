# Foederati

A turn-based strategy game of supply, war and diplomacy across the whole Roman
Empire, starting in 395 AD. You play the Western or the Eastern Empire: feed the
legions, govern the provinces, and choose which peoples beyond the frontier to
fight, to pay and to settle.

**Play it:** https://therrant11.github.io/phalanx/ (a desktop browser is needed)

To run it from a copy of this repository, open `index.html`. There is nothing to
install or build. (The code still uses the game's first name, PHALANX.)

## Where things are

| Folder | What is in it |
|---|---|
| `data/` | Content: the map, provinces, armies, characters, frontier peoples and their starting relations |
| `rules/` | The numbers and dice, one file for each subject. They know nothing of the map or the page |
| `game/` | The state of a campaign and everything that changes it: orders, turns, battles, saving |
| `map/` | The camera, and drawing the map |
| `ui/` | The tabs, windows and boxes, and the mouse and keyboard |
| `checks/` | Automatic checks, which play the game in a real browser |

`empire.js` starts the game and draws each frame. `index.html` holds the page, and
`styles.css` how it looks.

### To change how the game plays

- **Costs, odds and limits:** the `RULES` at the top of each file in `rules/`.
- **Who starts where, and with what:** `data/`. Starting relations are in `data/empire-tribes.js`.
- **How the computer's emperor plays:** `PLAN` in `game/rival.js`.

## How it fits together

- The files are plain scripts, loaded in the order listed at the bottom of
  `index.html`. Each adds its functions to `window.PHALANX`, and can use only those
  of files loaded before it. A new file must be added to that list.
- Nothing in `game/` touches the page. It changes the campaign, then calls
  `changed()`, and the files in `ui/` update what they show.
- What a character is told to do is an order: plain data in their action slots. It is
  paid for at once, refunded if cancelled, and carried out as the turn begins
  (`game/actions.js`).
- `advanceTurn` in `game/turns.js` sets out what happens in a turn, step by step.
- The game in progress is kept until the browser tab closes, and saved games until
  they are deleted. Both are in the browser. Older saves must still open, so give
  anything new in `game/save.js` a default.

## Checks

They need Node, and Playwright with Chromium:

```bash
npm install --no-save playwright
```

```bash
npx playwright install chromium
```

Run them all, or name some:

```bash
node checks/run.js
```

```bash
node checks/run.js diplomacy battles
```

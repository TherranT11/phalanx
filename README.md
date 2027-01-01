# ROME: Rise and Fall

A turn-based strategy game of supply, war and diplomacy in the Roman world. Feed the
legions, govern the provinces, and choose which peoples beyond the frontier to fight,
to pay and to settle. Two of its eras can be played so far:

- **Rise of the Republic**, from 300 BC, in Rome or Carthage
- **Fall of the Empire**, from 395 AD, in the Western or the Eastern Empire

**Age of Revolution**, 1789, is a test of a map: Europe, North Africa and the near East, with
33 nations to explore and nothing to play yet.

You are one character, such as a consul, a legate or a senator. You give orders for
yourself, your spouse and your children, and the computer decides for everyone else.

**Play it:** https://therrant11.github.io/phalanx/ (a desktop browser is needed)

To run it from a copy of this repository, open `index.html`. There is nothing to
install or build. (The code still uses the game's first name, PHALANX.)

## Where things are

| Folder | What is in it |
|---|---|
| `data/` | Content. A folder for each era has its provinces, cities, armies, characters, peoples and their starting relations; coastlines, rivers and mountains are shared |
| `rules/` | The numbers and dice, one file for each subject. They know nothing of the map or the page |
| `game/` | The state of a campaign and everything that changes it: orders, turns, battles, saving |
| `map/` | The camera, and drawing the map |
| `ui/` | The tabs, windows and boxes, and the mouse and keyboard |
| `checks/` | Automatic checks, which play the game in a real browser |

`empire.js` starts the game and draws each frame. `index.html` holds the page, and
`styles.css` how it looks.

### To change how the game plays

- **Costs, odds and limits:** the `RULES` at the top of each file in `rules/`.
- **Who starts where, and with what:** the era's folder in `data/`. Starting relations are in its `peoples.js`.
- **What things are called in an era** (titles, "Emperor" or "Consul"): `titles` and `words`
  in its `world.js`.
- **Which eras can be chosen:** `data/eras.js`. To add one, fill a folder like the other
  two, list its files in `index.html`, and mark it `ready`.
- **The map of 1789:** nations, provinces and cities are in `data/age-of-revolution/world.js`,
  and the shapes in `shapes.js`, which is generated. `mapOnly` is what hides the rest of the game.
- **Marriage:** the odds and the dowry are `marriage` in `rules/court.js`.
- **Assets:** `assets` in `rules/court.js`; names and descriptions in
  `data/rise-of-the-republic/assets.js`.
- **Pregnancy and birth:** `births` in `rules/court.js`. First names are `babyNames` in
  each era's `world.js`.
- **Military service and elections:** `service` and `elections` in `rules/court.js`. Ranks are
  `service` in `data/rise-of-the-republic/world.js`.
- **Senate votes:** `rules/senate.js`; its parties and bills are in
  `data/rise-of-the-republic/senate.js`.
- **Whether wars can be talked out of:** `warsToTheEnd` in an era's `world.js`; how they end is in
  `game/wars.js`.
- **The event of each year:** what is said, and when, in `data/rise-of-the-republic/annals.js`;
  costs and odds in `rules/annals.js`; what each does in `game/year-events.js`.
- **Offices, who may hold them and what they do:** `EMPIRE` and `REPUBLIC` in
  `rules/characters.js`.
- **How everyone but you decides:** `PLAN` in `game/rival.js`.
- **To command a whole faction again,** as when testing: `onlyYourself: false` in
  `rules/court.js`. The checks do this, except those in `checks/household.js`.

## How it fits together

- The files are plain scripts, loaded in the order listed at the bottom of
  `index.html`. Each adds its functions to `window.PHALANX`, and can use only those
  of files loaded before it. A new file must be added to that list.
- The map is built from one era's content as the page loads (`data/choose-era.js`), so
  changing era loads the page again.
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

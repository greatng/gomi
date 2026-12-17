# Gomi ゴミ

Sort the leftovers from a convenience store lunch at a Japanese neighborhood collection station. The rules belong to a fictional town. Actual collection rules vary by municipality.

## Play a shift

Tap a piece and then its destination, drag it there, or use Tab and Enter. Follow the Tuesday collection card and the hint above the bins. The red 済 stamp marks each completed level.

| Level | Object | Goal |
| --- | --- | --- |
| 1 | Ramune soda | Rinse the can at the drain and recycle it as metal. |
| 2 | Green tea | Remove the cap, pour out the tea and rinse. Peel the label. Recycle the cap and label as plastic packaging and the bottle as PET. |
| 3 | Bento | Lift the lid, remove the leftover rice and rinse the tray. Send the rice to burnable waste and both container parts to plastic packaging. |

Pouring and rinsing earn 50 points each. Sorting earns 100 per piece. Every three consecutive successes increase the multiplier by one, up to 5×. A wrong destination or blocked removal resets the combo. Selecting a piece earns no points.

Replay item restores the score and streak from the start of that level. Play again starts a new shift and keeps the best score. The browser saves progress locally after each move when storage is available. Private browsing and opening HTML files directly can limit persistence.

## Run locally

Use Node.js 22.13 or newer and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

- `npm run build` type-checks and builds the Vite site in `dist/`.
- `npm run standalone` also creates `dist/Gomi.html` with scripts, styles, font and license notices embedded.
- `npm test` exercises rules, scoring, replay and persistence without rendering.
- After building the standalone version, run `python tests/puzzle.py` with Python Playwright and Chromium installed to exercise the complete shift via keyboard.

## Where to make changes

- **Game rules** live in `src/game.ts`. A move produces a new state, a feedback message and an effect for the presentation layer. No browser or Three.js dependencies are required.
- **Scoring** lives in `src/score.ts`. **Persistence** in `src/save.ts` accepts any store that reads and writes strings.
- **Models** implement the common contract in `src/model.ts`. Each object owns its geometry and motion. The scene handles rendering, camera projection and disposal of retired models.
- **Controls** in `src/input.ts` translate gestures to commands. The HUD and destination controls live in `src/ui.ts`. The entry point wires these modules together.

See [design notes](DESIGN.md) and [font credits](resources/PROVENANCE.md).

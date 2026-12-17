# Gomi ゴミ

A short browser puzzle set at a Japanese neighborhood collection station. Take apart a green tea bottle and sort every piece according to this fictional town’s rules. Actual collection rules vary by municipality.

## Play

Tap or click a part and then a destination, or drag the part there. Try removing the cap or peeling the label first. Mistakes leave the piece available for another try.

<details>
<summary>One way to finish the shift</summary>

1. Send the cap and label to **Plastic packaging** in either order.
2. Send the open bottle to **Drain** to pour out the tea.
3. Use **Drain** again to rinse.
4. Place the prepared bottle in **PET bottles**. Look for the red 済 stamp on the calendar and replay the puzzle.

</details>

## Run locally

Use Node.js 22.12 or newer and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

- Run `npm run build` to type-check and build the Vite site in `dist/`.
- Run `npm run standalone` to also produce a self-contained `dist/Gomi.html` with the scripts, styles, font and license notices embedded.

## Project

Phase 2 covers one replayable bottle. See [design notes](DESIGN.md) for the visual direction and future phases. The bottle uses Three.js, the station uses CSS and SVG, and the calendar and sleeve use Canvas. [Font and copy credits](resources/PROVENANCE.md).

For the optional keyboard and sorting-order regression test, install Python Playwright and Chromium, build the standalone file, then run `python tests/puzzle.py`.

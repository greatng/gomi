# Gomi ゴミ

Sort the leftovers from a convenience store lunch at a Japanese neighborhood collection station. The rules belong to a fictional town. Actual collection rules vary by municipality.

The main menu offers Campaign, Lunchpocalypse, and Daily Challenge. Open **Practice & challenges** for Classic, Perk Practice, and District 13. Daily rankings are next to the Daily Challenge button.

Choose **Menu → Options → Language** to switch between English and **ไทย**. Gomi uses Thai automatically when the browser’s preferred language is Thai and remembers your selection. The Japanese signs stay visible in both languages.

## Timed shifts

Choose any item on the six-slot belt to load a free bench. Select **A** or **B** to return to a parked puzzle, including its loose parts and washing progress. A completed bench can immediately take another item. Both benches share a score and combo.

Sort 18 objects in three minutes. Play starts on the first move. Load another bench while the shared sink rinses for three seconds, or five for items marked 5s. Rushes begin at 40 and 108 seconds. If the belt cannot accept an arrival, make space within eight seconds or lose a life and a delivery. Three losses end the shift. Every six consecutive successes trigger 12 seconds of double points. Earn stars at 6, 12 and 18 sorted items. Retry repeats the seed, while New shift reshuffles. The music toggle controls an original synthesized chiptune. Switching modes or hiding the tab pauses local simulation.

**Classic** switches to eleven puzzles in order. Each mode saves separately. This phase runs locally with no time limit or online players.

## Tools and tutorials

A short guide pauses the clock when you first encounter an item. Choose **Menu → Discovery manual** to read it again. Classic handles carton preparation automatically and flattens boxes with a tap. In timed shifts, rinse the carton first, choose **Scissors** (1) and tap the carton, then choose **Press** (2) and tap again. Cardboard only needs the press. Tap the selected tool again to cancel. Each use returns you to hands. Preparation stays with its bench.

## Sorting guide

Choose a part from the workbench row and tap its destination. You can also drag from the row or the item itself, or use Tab and Enter. Follow the Tuesday collection card and the hint above the bins. The red 済 stamp marks each completed level.

| Level | Object | Goal |
| --- | --- | --- |
| 1 | Ramune soda | Rinse the can at the sink and recycle it as metal. |
| 2 | Bottled tea | Remove the cap, pour out the tea and rinse. Peel the label. Recycle the cap and label as plastic packaging and the bottle as PET. |
| 3 | Bento | Lift the lid, remove the leftover rice and rinse the tray. Send the rice to burnable waste and both container parts to plastic packaging. |
| 4 | Milk carton 牛乳パック | Rinse, cut and flatten it, then sort as Paper Cartons. |
| 5 | Newspapers 新聞紙 | Sort the tied bundle as Newspapers. |
| 6 | Cardboard 段ボール | Flatten the box before recycling. |
| 7 | Jam jar 空きびん | Remove the metal lid, then rinse and recycle the glass. |
| 8 | Returnable bottle 一升びん | Sort the metal cap separately. Rinse and return this marked bottle to the store. |
| 9 | Yogurt ヨーグルト | Peel off the laminated lid for burnable waste, then rinse and sort the plastic cup. |
| 10 | Onigiri おにぎり | Open the film. Sort the plastic wrapper separately from the leftover rice. |
| 11 | Pudding プリン | Peel the plastic seal, rinse the pot and sort both as plastic packaging. |

The return mark determines the route for this bottle. Size alone does not guarantee that a shop accepts it.

Pouring and rinsing earn 50 points each. Sorting earns 100 per piece. Every three consecutive successes increase the multiplier by one, up to 5×. A wrong destination or blocked removal resets the combo. Selecting a piece earns no points.

In Classic, Replay item restores the score and streak from the start of that level. Play again starts a new shift and keeps the best score. The browser saves progress locally after each move when storage is available. Private browsing and opening HTML files directly can limit persistence.

## Packaging generator

Each item has four coordinated Japanese prints in `src/collection/packaging.ts`. Each bench encounter reveals its print in the manual. The shift seed and batch determine the print with 60% Normal, 25% Rare, 10% Legendary and 5% Epic odds. Each print gets a random nickname on discovery, saved with the collection. Repeats are possible. The collection saves locally and includes three separate District 13 specials. Rarity does not affect scoring. The conveyor and 3D model use the same selection. Classic keeps its seed until Play again. Sorting rules stay in `src/game/sorting.ts`.

## Run locally

Use Node.js 22.13 or newer and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

- `npm run build` type-checks and builds the Vite site in `dist/`.
- `npm run standalone` also creates `dist/Gomi.html` with scripts, styles, font and license notices embedded.
- `npm test` exercises rules, scoring, replay and persistence without rendering.
- After building the standalone version, run `python tests/puzzle.py` with Python Playwright and Chromium installed to exercise Classic via keyboard. Run `python tests/arcade.py` for a Daily Challenge touch run with bench switching, reload and replay.

## Project structure

- `src/main.ts` starts the browser game and wires the sessions and controls together.
- `src/game/` contains sorting rules, timed shifts, scoring, session commands, and save validation. The Node server also uses these rules.
- `src/station/` contains the conveyor, benches, tutorials, input handling, and game HUD. `src/render/` contains the Three.js scene and item models.
- `src/campaign/` contains the map, chapters, cutscenes, and shop. `src/modes/` contains Daily Challenge, District 13, Perk Practice, and Lunchpocalypse.
- `src/collection/` contains packaging designs, collectible perks, inventory, and the Discovery Manual. `src/characters/` contains cast portraits and dialogue.
- `src/localization/` contains language selection and text formatting. Thai strings are grouped by screen in `src/localization/th/`.
- `src/audio/` contains music and sound effects. `src/community/` contains share cards, leaderboard UI, and the room client.
- `server/` contains the local server and leaderboard handler. `api/` contains the Vercel entry point, and `supabase/` contains database migrations.

See [design notes](DESIGN.md) and [font credits](resources/PROVENANCE.md).

## Share a postcard

Choose **Share** on a shift report for that attempt’s score, sorted items and stars. **Share** on the campaign map shows total progress. **Share collection** in the Discovery manual shows discovery counts and up to five unlocked prints, rarest first.

Preview a 1080 × 1350 PNG generated locally. Use the device share sheet where available, or choose **Save image** and **Copy text**. The caption includes the hosted game link without query parameters or fragments. Local files and localhost omit the link. No upload happens automatically.

## Daily challenge and private rooms

Open Menu for Daily. A new challenge starts at midnight UTC. An open tab updates automatically and catches up when it comes back into view. Each date saves its own attempt and first score. Everyone gets the same seeded deliveries that day. The first result stays on this device, and subsequent attempts are practice. Local scores are unverified.

### Private rooms are temporarily disabled

The game ignores invites and reconnect tokens. The server still serves solo play and refuses room connections. To restore multiplayer, set `multiplayerEnabled` in `src/features.ts` to `true`, rebuild the client and restart the server. The multiplayer browser test applies only when enabled.

For enabled private rooms run `npm ci`, `npm run build`, then `npm run rooms`. Open http://127.0.0.1:4173/ and choose Menu → Play together. Enter a name, choose a mode, create a room, and share the invitation link with someone who can reach that server. For two players testing locally use separate browser profiles. The standalone file and Vite development server support solo play only.

- **Versus** gives two players the same seed. Highest score wins, with sorted count as the tiebreaker.
- **Co-op** gives two players one bench each, a shared sink and a team score.
- **Garbage battle** supports two to four players. Each six-action streak brings forward a delivery for an opponent.

Rooms start when everyone is ready. The server owns the clock, validates commands and computes scores. Reload the same tab to reconnect during the grace period. Room data is in memory and disappears at server restart. For a trusted LAN, set HOST to the machine's LAN address and optionally set PORT. Use HTTPS with WebSocket forwarding on /rooms for remote hosting. This prototype has no managed hosting, accounts or persistent rankings.

Run `python tests/daily.py` after building the standalone file and `python tests/multiplayer.py` with the room server running. The Node suite includes WebSocket integration tests.

## District 13 and worker pass

- **District 13** is a fictional containment lab. Route cells to Radiation, eggs to Biohazard, vials to Specimens, and removable packaging to Parts. A vial needs two stabilizer steps. Every 20 seconds a pulse checks both benches. Begin processing every occupied item before the pulse to keep your streak and earn 350 bonus points. An exposed item clears fever and the streak.
- **Worker pass** remembers the highest star count in District 13 and Daily Challenge. Earn three stars across modes to unlock night lights in the menu. Previously earned Lunch rush and Midori Park stars still count toward this unlock. Progress and settings are local to this browser.

The Phase 4A nine-item save and the new timed format have separate keys. The previous personal best carries over, while timed shifts start from the beginning.

## Soundtrack

**Gomi! One More Time!** is the original 32-bar game theme. Tap anywhere on the game to start Web Audio. The music control remembers your preference separately from gameplay sounds. During rush, overflow and fever events the tempo and instrumentation change. The MP3 arrangement adds a victory ending to the normal loop.

To export the stereo listening version after a build, run `python scripts/render-theme.py` with Playwright, Chromium and FFmpeg available. The output is `dist/Gomi-One-More-Time.mp3`.

Run `python tests/phone.py` against the room server to check touch controls and calendar clearance. For the district browser test, run `python tests/districts.py` with the room server running.

## Campaign · ゴミの旅

Choose **Campaign** on the welcome screen or in **Menu**. Tap a numbered district and a stage to see its route, time limit and highest required combo. Each stage has a short animated story in its briefing. The first time you enter a chapter on the campaign map, its 21-second pixel-town cutscene plays automatically. Follow Hana’s kimono repair in English or Thai as each district acts out its own visual gag. The intro returns you to the stage briefing. Pause or skip it, or choose **Watch intro** on the map to replay it. All eight districts are visible from the start. Clear stages in order to unlock the 40 stops. A missed delivery ends the stage. Every fifth stage also ends on a third mistake. In District 13 the 20-second pulse can reset a combo.

The belt shows the maximum stars still possible. Tap **Restart** during a stage to retry the same deliveries with a fresh clock and score. Your personal bests stay saved. Restart is also available in regular solo shifts. Daily keeps its first-attempt rules.

Occupied benches show the same item icon as the belt. Its number counts unsorted parts, including detached pieces. The icon disappears when the last part is sorted. The highlighted bench is active. Tap a belt item to fill a free bench while the sink runs, then tap the original bench when its badge changes from **Rinsing** to **Clean**. A bottle stays **Dirty** after pouring until you rinse it.

A clear earns one star. Finish without a sorting mistake for a second star and beat the posted time for another. The game keeps the best star count, fastest clear and highest score for each stage. Aim for 120 stars. Runs save locally per stage. Returning to an unfinished stage resumes both benches, the timer and any wash. Retry repeats the package designs. Starting a fresh replay from the map rolls new designs.

The Summer Festival introduces a shaved-ice cup and wooden spoon. The Industrial District introduces an old handheld game and its removable dry cell. Their eight prints bring the manual to 55 entries. Classic and Daily Challenge keep their original eleven items.

Run `npm test` to simulate the whole journey. With `npm run rooms` serving the latest build, run `python tests/journey.py` to test touch navigation, district locks, saves and new puzzles in Chromium.

## Meet the neighbors

Choose **Meet the neighbors** from the menu to see the five original pixel portraits and their tips. Gomi-chan helps with first encounters, Obaachan offers recycling advice and Bunbetsu-kun comments on shift results.

In selected campaign stages, watch the conveyor for visitors. The first time Karasu appears, a short tutorial pauses the countdown and shows how to protect the delivery. Tap **Shoo** within six seconds to chase off Karasu. Otherwise the crow keeps one delivery out of reach for three seconds, then returns it in place. Tap **Reveal** to uncover a parcel disguised by Tanuki. Both actions work with full benches. The clock pauses with the menu or tutorial open. These visits do not affect Classic, Arcade or Daily play.

Run `python tests/cast.py` against the room server for touch, pause and checkpoint tests.

## Campaign upgrade shop

Open **Campaign → Upgrade shop**. The map shows the coin range for the selected stage. First clears start at 2 base coins in Sakura Village. Each new district adds one base coin. Add one coin per star, plus one extra coin for stops 3 and 4 or two extra for the finale. Stage 1-1 pays 3–5 coins. A replay pays 1–4 coins by district plus one coin per newly improved star. A perfect opening district pays 29 coins. Equipment unlocks permanently on this device. Start a new stage or replay from the map to use new purchases. Checkpoints and retries keep the equipment the run started with. Arcade and Daily have separate rules and receive no upgrades.

| Purchase | Coins | Effect |
| --- | ---: | --- |
| Faucet | 25 | Shortens both rinse timers by one second |
| Automatic press | 40 | Flattens cardboard and cut cartons |
| Extra bench | 60 | Adds Bench C |
| Scissors | 30 | Cuts a rinsed carton automatically |
| Conveyor | 50 | Holds eight deliveries |
| Lanterns | 20 | Decorates the campaign station |

Run `python tests/shop.py` against the room server to verify purchases, reloads, rewards and isolation from competitive modes.

## Unexpected events

Campaign briefings introduce special routes. Watch the strip above the belt for live timers and actions. In Class Cleanup, Final Bell and Rush Hour, a later delivery can trigger rain or a shortage. Restart repeats the same surprise. A fresh replay from the map can change it.

| Event | What to do |
| --- | --- |
| Crow attack | On food routes, tap Shoo within six seconds to save a food parcel. Otherwise it returns three seconds later. |
| Sudden rain | Cover the newspaper or load it within four seconds. An uncovered bundle must dry for four seconds. |
| Collection truck | Finish the named first item within 16 seconds and win the stage for 3 extra coins. |
| Water shortage | Two rinse cycles use up the tank. Sort dry items during its six-second refill. |
| Power outage | The press loses power from second 3 to second 10. Cut cartons or switch benches. Automatic presses resume on all benches. |
| Festival rush | Scheduled deliveries arrive in pairs. Clear the stage for double Gomi Coins. |

Runs already in progress before this update finish under their previous rules. Open a fresh stage from the map for new events. Run `python tests/events.py` against the room server for touch checks.


### Campaign pacing

Run `node --experimental-strip-types scripts/pace.mjs` to compare all 40 routes at three simulated input speeds. The script uses the campaign rules and a fixed seed, handles one item at a time and waits for each rinse. It assumes correct choices, excludes reading time and does not plan around pulses. Results are a comparison tool, not human playtest data. Existing in-progress saves keep the previous deadlines and delivery schedule until a fresh run.

## Daily leaderboard

Open **Daily leaderboard** in the menu or on the Daily result. Players choose a public nickname and can post their first completed attempt of the UTC day. The game server replays their moves and computes the points before saving to Supabase. Older local scores without a recorded replay cannot be posted. Rankings show the top 20, ordered by score, items sorted, and time of submission.

The leaderboard migration is applied to the Gomi Supabase project. Deploy the repository on Vercel with the Vite preset and Node.js 24. Vercel serves the game and the same-origin `/api/leaderboard/daily` function. In the Vercel project’s private environment settings, set `SUPABASE_URL` to `https://lniozbrecwfxwhamrqtj.supabase.co` and `SUPABASE_SECRET_KEY` to the project’s server secret key. The function also accepts the Supabase integration’s `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Redeploy after changing the environment. Keep server keys out of source and browser builds.

For local use with these variables configured, run `npm run build` followed by `npm run rooms`. The standalone HTML can still be played offline.

Each browser installation can post one score per UTC day. Replay validation checks the game rules, while browser identity and the timing of player inputs are self-reported. The leaderboard is intended for community play.

## Collectibles and Lunchpocalypse

Finish sorting an item to collect its print. Earlier discoveries remain owned. **Inventory & guide → Inventory & hunts** lists all eight equipable prints, their perks and their routes. Pin one missing edition at a time. A campaign clear on a matching route earns one hunt mark, and the third clear guarantees the print. A natural find ends its hunt early. Perk Practice lets players try one equipped perk per shift. The setup screen lets players choose Standard shift, Sudden downpour, Water shortage, or Power outage, then equip a print. Perks activate automatically once per shift in Perk Practice and Lunchpocalypse. Equip one in the inventory. The loadout is fixed for a run and its retries. A fresh shift uses the currently equipped print. Assisted Lunchpocalypse best scores are saved separately.

| Print | Perk |
| --- | --- |
| Yuzu Soda Can | Automatically rescue one parcel when Karasu grabs it |
| Sakura Soda Can | Add five seconds to the first overflow countdown |
| Peach Soda Can | Shorten the first rinse by two seconds |
| Evening Edition Newspaper | Cover the stack during a downpour |
| Makunouchi Bento | Preserve a live combo through one wrong-bin toss |
| Express Cardboard Box | Delay one arrival by four seconds when the belt is full |
| Matcha Tea Bottle | Run one extra rinse when the water tank is empty |
| Rich Milk Carton | Automatically flatten one box or cut carton during an outage |

**Lunchpocalypse** is a local solo prototype with 30-second waves. The belt forecasts incoming items and highlights the last five seconds before delivery. Later waves add more complex items and paired arrivals, with lighter recovery waves between rushes. Three missed deliveries end a run. Retry keeps the same delivery seed, and New shift rolls a different one. Local best scores are saved on the device.

Run `python tests/rush.py` after building the standalone game to check Perk Practice and Lunchpocalypse on a phone-sized viewport.

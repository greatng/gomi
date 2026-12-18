# Gomi ゴミ • Design notes

## First shift at the neighborhood collection station

It’s Tuesday morning in a fictional Japanese town. A faded collection calendar hangs above a pale blue sorting bench. The PET bottle icon on Tuesday’s square matches the one on the crate. A half-finished bottle of green tea rolls to a stop. When the last piece lands, a red 済 stamp marks the day complete.

Use the calendar as a hint, never a deadline. These are local rules invented for play. Later, the same calendar can announce an absurd radioactive waste collection day in a perfectly ordinary tone.

## Art and sound

Build a 500 mL bottle from a turned profile with ribbed shoulders, a detachable cream cap, a green paper-look plastic sleeve and amber tea. Draw a simple leaf and vertical 緑茶 on the sleeve. Keep the neck visible above the label. Generate the sleeve and calendar with Canvas. Use flat toon shading and one soft contact shadow.

| Swatch | Use |
|---|---|
| #243749 | Ink and outlines |
| #FFF6DC | Calendar and signs |
| #98BCC6 | Painted steel bench |
| #326442 | Tea sleeve |
| #AD422C | Completion stamp |

Use system sans for instructions and pixel type for short signs. Give each destination a silhouette and a text label. Synthesize a dry cap click, a short rustle and a two-note completion chime with Web Audio after first input. No model packs, music or paid assets needed for this scene.

## Small releases

Run one phase per session. The director reviews the result and records the next step. Assign one Sol agent per phase to keep spending bounded.

1. **Still scene.** Vite, TypeScript and Three.js. Render the bottle and station at 360 × 800, 768 × 1024 and 1440 × 900. Pass when the cap, sleeve and three destinations are clear without scrolling. Stack destinations below the object on phones. Stop before interactions.
2. **One playable bottle.** Twist off the cap before pouring tea into the drain. Peel the sleeve at any time. Rinse the empty bottle at the drain. Send cap and sleeve to plastic packaging, then the empty bare bottle to PET. Accept tap then tap as well as drag. Use 48 CSS pixel minimum targets. Wrong moves give a reason and preserve the piece. Pass when a player can finish and replay with touch or mouse.
3. **One short shift.** Add a can and a bento box, introduce their destinations one at a time and save the result locally. Test on a real phone before adding physics or more levels.
4. **Expansion.** Add tools, then fictional hazards, only after the ordinary sorting loop is enjoyable.
5. **Campaign.** Forty stages across eight districts, with saved stars and checkpoints.
6. **Neighbors.** Meet the cast and protect deliveries from Karasu and Tanuki.
7. **Upgrades and economy.** Award Gomi Coins on campaign wins. Keep equipment and cosmetics separate from competitive Arcade play.
8. **Unexpected events.** Campaign hazards and opportunities include crow attacks, sudden rain, truck deadlines, water shortages, power outages and festival rushes.

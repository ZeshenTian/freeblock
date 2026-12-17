# FreeBlock

[简体中文](README.zh-CN.md) · **[Play Mercer Street](https://zeshentian.github.io/freeblock/?lang=en)** · [Build a town](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=en) · [Character Studio](https://zeshentian.github.io/freeblock/character.html) · [Soul Studio](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=en) · [20-second teaser](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

FreeBlock is an open-source 3D neighborhood you can play and rebuild in your browser. Start a chase over a cup of coffee, design a street you can walk down, or change one resident’s personality and see what she does next.

[![A yellow car on Mercer Street at dusk](docs/media/street-dusk.jpg)](https://zeshentian.github.io/freeblock/?lang=en)

**30-day open-source challenge · [Day 16 · Character Studio](docs/drops/day-16.md)** — Shape a character with 50 sliders, then export a card you can reopen and edit.

## Take a walk

**[Mercer Street](https://zeshentian.github.io/freeblock/?lang=en)** · How many times can one cup of coffee change hands? Press **V** to switch views, pick a trick with **1**, **2** or **3**, then click a resident. Watch the chase spill into traffic and check the headlines in the street tabloid. [Street controls](docs/COFFEE-HEIST.md)

**[Shibuya, seed 42](https://zeshentian.github.io/freeblock/?mode=studio&lang=en&view=play&scale=town_3x3&seed=42&theme=tokyo_shibuya_rain)** · Click the street, walk with **WASD** and press **F** to interact. Pick up a token at the laundromat and follow the gold ring to the arcade. Hit **F** on two of three flashes to win. For a quieter evening, take a record from the antique shop to the jukebox at the bar.

## Build a neighborhood

[![Nine shops you can enter, from a corner café to a retro arcade](docs/media/day10-nine-shops.jpg)](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=en)

[Open World Studio](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=en) or press **Esc** while exploring Shibuya. Choose New York, Shibuya, Coast or Chinatown. Swap a shop, put a bench outside and switch to **Play** to try the seat. Save the layout as a blueprint. Keep a separate copy of any models you upload.

[Editing guide](docs/VIBE-WORLD-STUDIO.md) · [Add your own room](docs/WORLD-GENERATOR.md) · [Standalone demo](https://zeshentian.github.io/world-studio/) · [Standalone repository](https://github.com/ZeshenTian/world-studio)

## Meet A-Yin

| [Character Studio](https://zeshentian.github.io/freeblock/character.html) | [Soul Studio](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=en) |
| --- | --- |
| ![Sculpting a face in Character Studio](docs/media/character-editor.jpg) | ![A-Yin at the jukebox in Soul Studio](docs/media/day11-street.jpg) |
| **Design her look.** Start with one of four presets or import [A-Yin’s V3 card](docs/drops/day16.json). Sculpt her face, dye an outfit and write a goal. Save a PNG portrait or export an editable JSON card. | **Try a personality experiment.** Choose A-Yin, enter town with seed 42 and wave with **Q**. Watch her first action. Change only curiosity from 96 to 0, replay the same seed and compare. |
| [Editor walkthrough](docs/drops/day-16.md) · [Standalone repository](https://github.com/ZeshenTian/character-studio) | [Replay and local chat guide](docs/drops/day-11.md) · [Sample card](docs/drops/day11.json) |

The two editors run separately. Character Studio has a Chinese interface and saves cards locally. Editing a card leaves the street cast unchanged. Soul Studio uses local rules for street behavior. The online demo previews chat prompts. To get replies, run the dev server with a model configured.

## Run locally

Use Node.js 22.13 or newer. Open the address printed by the dev server.

```sh
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

| Open locally | Path |
| --- | --- |
| Mercer Street | `/` |
| World Studio | `/?mode=studio&view=build` |
| Character Studio | `/character.html` |
| Soul Studio | `/?mode=studio&soul=1` |

Run `node --test scripts/test-*.mjs` for logic tests. Use `npm run build:pages` to build the static site in `dist-pages/`. [Runbook](RUNBOOK.md)

## Explore the source

- **Street systems** · [Walking](docs/MOVEMENT.md) · [Navigation](docs/AUTO-NAV.md) · [Driving](docs/DRIVING.md) · [Interactions](docs/INTERACTIONS.md) · [Weather and light](docs/ATMOSPHERE.md)
- **World and character tools** · [Street slots](docs/SLOTS.md) · [World generator](client/world/) · [Character editor](src/character/) · [Reusable skills](skills/)
- **Release notes** · [Day 16 · Character Studio](docs/drops/day-16.md) · [Day 11 · Soul Studio](docs/drops/day-11.md) · [Day 10 · World Studio](docs/drops/day-10.md) · [All releases](docs/drops/)

Original code and architectural models are available under the [MIT license](LICENSE). See [asset credits](ASSETS.md) for third-party models, animations and their licenses.

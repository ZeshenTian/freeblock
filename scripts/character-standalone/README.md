# Character Studio

[Open the editor](https://zeshentian.github.io/character-studio/) · [简体中文](README.zh-CN.md) · [FreeBlock](https://github.com/ZeshenTian/freeblock)

[![Character Studio in Chrome](docs/media/character-editor.jpg)](https://zeshentian.github.io/character-studio/)

Sculpt a character's face and body, style their hair and wardrobe, and preview them in a browser with WebGL 2. Choose one of four starting characters, switch lighting and poses, and save a PNG portrait. Write the character's identity, personality, and goal, then export a Character Card V3 JSON file to load again later.

This edition includes the standalone editor and manual card editing. Drafts stay in the browser and exported cards are ordinary JSON files. The editor UI is written in Chinese.

## Run locally

Use Node.js 22.13 or later.

```sh
npm ci
npm run dev
```

Open the loopback address printed by the server. Edit `src/character/` to change the editor or presets. Reload the page to see JavaScript changes. Restart the dev server after editing files under `public/`.

Run `npm test` to check the sculpting math and preset card round trips. See [presets.js](src/character/presets.js) for starting characters and [cards.js](src/character/cards.js) for the import and export format.

## Build a static site

```sh
npm run build
```

Serve the contents of `site/` over HTTP or HTTPS. The site works from the root of a host or from a subdirectory. A current browser with WebGL 2 is required.

## Controls and cards

- Drag the preview to rotate it. Scroll or pinch to zoom. Shift-drag to pan vertically. Inspect the face, eyes, upper body or full figure. The full view keeps a fixed scale across heights.
- Start with a preset and use 50 sliders and the color swatches to shape the character. The training outfit (体型 → 换训练服) follows the silhouette. Hold 按住对比 to compare starting proportions and colors in the current clothing. Use the top bar to undo, redo, import or export.
- The exported card includes the fields edited here and the appearance settings in the `freeblock/character-studio` extension. Older FreeBlock Day 11 and Marta V3 cards can be imported. Marta's old outfits are approximated with the available parts.
- Use the camera button to export the current composition as a PNG, about 2048 pixels on its longer side. Only the PNG includes the lighting and pose choices.
- The editor reads up to 1 MiB of JSON. Keep the original file when importing third-party cards. Unrelated extensions, chat history, prompt instructions and lore books are not included in an export.

See [LICENSE](LICENSE) for the MIT code license and [ASSETS.md](ASSETS.md) for model, image, font and dependency notices.

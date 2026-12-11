# World Studio

[简体中文](README.zh-CN.md) · [Open World Studio](https://zeshentian.github.io/world-studio/)

![Four city themes rendered in World Studio](docs/media/world-studio.jpg)

Build a street in your browser, then walk through its shops. Choose New York, Shibuya, the coast or Chinatown. The four map sizes have 3, 4, 6 or 9 shop slots. Each city has seeded streets, moving traffic and one autonomous citizen who visits the shops.

## Run locally

Use Node.js 22.13 or newer. From the project directory run:

```sh
npm ci
npm run dev
```

Open the address printed in the terminal (normally http://127.0.0.1:4173/). Pick a city theme, scale, time, weather and seed in the side panel. Use **Rooms** to swap a storefront. Open **Edit** to change a tile or place a lamp, rotate with **R**, then click to place. Undo and redo work on each edit step (or press **Ctrl/Cmd+Z**).

Switch to **Play**, click the street and use **WASD** to walk. Press **F** at a shop or seat, **E** beside the red car to drive and **H** to honk. The radar locates shops, cars and the citizen. Enable sound beside it to hear traffic soften as you enter a shop. **G** toggles free flight.

## Save and build

Export the blueprint as JSON from the side panel. In the browser console, `worldStudio.toShareUrl()` gives you a link to the same layout. For older shared layouts, open the original query and hash at the Studio root. Locally uploaded GLBs last for the current session. Put reusable models in `public/worlds/assets/` and register them in the room catalog.

```sh
npm test
npm run build
npm run build:pages
```

Serve `dist-pages/` from a static host. It includes the renderer, models and catalogs. For a local tool to change the world while the browser is open, use the loopback development server and its revisioned HTTP and SSE endpoints. [Editing and live API](docs/VIBE-WORLD-STUDIO.md) · [Blueprints and room catalog](docs/WORLD-GENERATOR.md) · [Agent skill](skills/world-studio/SKILL.md)

## Build a shop in Blender

The six builders in `tools/shop-craft/` use Blender 5.3, Python 3.10+, Pillow and NumPy. Each exports to the matching file under `public/worlds/assets/shops/`. Run in a working copy when regenerating a bundled model. For example:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy pillow
SHOP_PYTHON="$PWD/.venv/bin/python" blender --background --python-exit-code 1 --python tools/shop-craft/build_corner_cafe.py
python3 tools/shop-craft/audit_glb.py public/worlds/assets/shops/mod_corner_cafe.glb
```

Each shop has six reference views in `refs/`. Set `SHOP_FONT` or `SHOP_CJK_FONT` to a local TrueType font for signage. Set `CHROME_BIN` to your Chrome executable for the headless capture and QA scripts. Example:

```sh
SHOP_PYTHON="$PWD/.venv/bin/python" node tools/shop-craft/capture-shop.mjs corner_cafe public/worlds/assets/shops/mod_corner_cafe.glb artifacts/cafe
```

Code and shop models use the MIT license. The citizen and motion clips have separate credits. [License](LICENSE) · [Asset credits](ASSETS.md)

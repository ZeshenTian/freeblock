# Contributing to FreeBlock

FreeBlock `v1.0.0` is the milestone final release. You are welcome to fork and build your own 3D AI town, studios, or rules engines under the MIT License. For this repository, maintainers currently review **bug fixes and security fixes only**.

## Local Development

Requirements: **Node.js ≥ 22.13**.

```sh
npm ci
npm run dev
```

After editing source files, verify all tests and the static Pages bundle:

```sh
node --test scripts/test-*.mjs
npm run build:pages
```

## Asset & Licensing Policy

- All contributed code must be compatible with the **MIT License**.
- All contributed 3D models, textures, fonts, or audio must be **original MIT or CC0** assets with clear provenance documented in `ASSETS.md`.
- Binary assets under `public/` are SHA-256 verified by `scripts/test-soul-assets.mjs`. Do not commit unverified or proprietary assets.

## Pull Request Guidelines

1. Keep PRs focused on a single bug or security fix.
2. Add or update a deterministic test under `scripts/test-*.mjs` covering the fix.
3. Ensure `node --test scripts/test-*.mjs && npm run build:pages` passes locally with zero failures.
4. Keep code comments in English; commit messages concise and descriptive.

# Day 10 · World Studio · v0.4.0

The first chapter closes with a playable town editor. Pick a city theme (New York, Shibuya, Coast, or Chinatown), scale, time, weather, and seed from the side panel—complete with unified English architectural signage—then adjust individual tiles, props, and alert zones directly on the canvas. Undo and redo operate atomically on each edit step. A local development server can also publish revisioned patches to an open editor through HTTP, SSE, and live file sync.

At 3×3 scale, nine authored walk-in shops stream in behind the street view. A resident walks between storefronts, takes available seats, and reacts to horns and alarms. In play mode the radar labels the shops, traffic, and resident. Enable sound and walk through a doorway to hear the outdoor mix roll off.

![Four generated neighborhoods](../media/day10-four-cities.jpg)

![Nine shop interiors](../media/day10-nine-shops.jpg)

Run `npm run dev` and open `/?mode=studio`, or try the standalone release at [zeshentian.github.io/world-studio](https://zeshentian.github.io/world-studio/). [World Studio guide](../VIBE-WORLD-STUDIO.md) · [简体中文](day-10.zh-CN.md)

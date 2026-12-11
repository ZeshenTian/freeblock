# Day 10 · World Studio · v0.4.0

The first chapter closes with a playable town editor. Start with a seed, type a command in Chinese or English, then adjust individual tiles and props on the canvas. Undo and redo operate on a whole command. A local development server can publish revisions to an open editor through server-sent events.

At 3×3 scale, nine authored shops load behind the street view. A resident walks between storefronts, takes available seats and reacts to horns and alarms. In play mode the radar labels the shops, traffic and resident. Enable sound and walk through a doorway to hear the outdoor mix roll off.

![Four generated neighborhoods](../media/day10-four-cities.jpg)

![Nine shop interiors](../media/day10-nine-shops.jpg)

Run `npm run dev` and open `/?mode=studio`. Try `2×2 Shibuya rain night, seed 42`. [World Studio guide](../VIBE-WORLD-STUDIO.md) · [简体中文](day-10.zh-CN.md)

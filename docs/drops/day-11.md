# Day 11 · Character Soul Workbench (v0.4.1)

[Open Soul Studio](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=en)

One citizen, three sliders. Watch Mika take a café seat, light up an arcade cabinet or settle into a ramen booth. Export a JSON card and a friend can replay the same preferences.

![Character Soul Workbench](../media/day11-soul.jpg)

Choose a preset to run it, or edit the name and sliders and select Run preview. The highest score wins, with ties resolved in order of Calm, Playful and Appetite. Playful speeds up walking. Calm slows it and extends visits. Each loop starts at the chosen doorway. The arcade lights respond on arrival without a hand animation.

Export saves the form. Import runs the card. The last run is stored locally in this browser. Use the [sample card](day11.json). Files must fit in 16 KiB, with a nonblank name up to 24 UTF-16 units and integer scores from 0 to 100. Invalid imports leave the current citizen intact.

This is a rules-based solo preview with no API key. Regular town play retains its existing citizen tour. Cards exclude meshes, position and quest progress. See [asset credits](../../ASSETS.md).

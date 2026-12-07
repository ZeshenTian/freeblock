# Unlabeled 3D Affordance Detector (`client/world/affordance-detector.js`)

In most 3D worlds, meshes arrive from Blender or Sketchfab with generic names like `Cube_014` and zero interaction metadata. FreeBlock solves **where** an agent can sit or stand using pure 3D math first — zero paid APIs, deterministic, and sub-millisecond per object.

## 1. Core API

```js
import { createAffordanceDetector } from './client/world/affordance-detector.js';

const detector = createAffordanceDetector({
  includeWorktop: true,
  includeLeanable: true,
});

// Plug in your own geometric affordance rule
detector.registerDetector('climbable', (obj, queries) => {
  /* return null or anchor payload */
});

const report = detector.detectAll(snapshot.objects, queries, snapshot.nodes, {
  npcRadius: 0.35,
  npcHeight: 1.7,
  npcEyeHeight: 1.55,
});

console.log(report.summary);
// { objectsScanned, sittableCount, approachPointCount, customAffordanceCount }
```

## 2. How the Pure-Math Solvers Work

1. **Sittable Pad & Facing (`solveSeatAnchor`)**:
   - Filters candidate objects (`height 0.30–1.60 m`, non-skinned).
   - Casts a 5×5 vertical ray patch over the center to find a flat horizontal pad `0.30–0.65 m` above the local floor (`normal.y >= 0.9`).
   - Evaluates candidate forward axes by probing backrest height vs open front legroom, then verifies full body capsule stand-up clearance (`hasBodyClearance` + `isVolumeClear`).
2. **8-Direction Approach Points (`solveApproachPoints`)**:
   - Tests 8 directions × 2 stand-off margins (`0.35 m`, `0.75 m`), rejecting any spot without floor support, capsule clearance, or clear eye-level line of sight (`checkLineOfSight`).
   - Returns up to the top 3 scored approach anchors per object.

## 3. Advanced Extension: Geometry Solves Coordinates + VLM Labels Semantics

Day 6 intentionally stays **100% offline and zero-cost**. When you later want rich semantic labels (e.g., distinguishing an espresso machine from a microwave on a worktop), combine the two cleanly:
- **Step A (Geometry, offline)**: Run `createAffordanceDetector()` to lock exact metric coordinates (`seatPosition`, `standUpPosition`, `approachPoints`).
- **Step B (VLM, optional & cached)**: Render a cropped snapshot from the top approach anchor, ask a vision model for `{ name, category, verbs }`, and cache the result by `sceneFingerprint`. Never let an LLM guess raw 3D world coordinates.

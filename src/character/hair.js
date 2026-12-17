import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { shapePoint } from './sculpt.js';

function generator(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1014804223) | 0) >>> 0) / 4294967296;
}
const vec = (...args) => new Vector3(...args);
const { sin, cos, PI } = Math;
const curve = (pts) =>
  new CatmullRomCurve3(
    pts.map((p) => vec(...p)),
    false,
    'catmullrom',
    0.46
  );

// Sweep families of longitudinal guides. A lock has a closed visual core,
// finer tapered edge strands and a separate tangent field for the comb sheen.
function fibers(id, male) {
  const pony = id === 'low-pony',
    up = id === 'silk-up' || pony;
  const long = id === 'long-layers',
    swept = id === 'street-bob';
  const rand = generator(719),
    pos = [],
    uv = [],
    tangents = [],
    index = [],
    sweeps = [];
  function ribbon(path, segments, columns, seed, bright) {
    const start = pos.length / 3;
    sweeps.push({ start, segments, columns });
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      for (let j = 0; j <= columns; j++) {
        const u = j / columns,
          p = path(t, u);

        pos.push(p.x * 0.001, p.y * 0.001 + (male ? 1.64 : 1.53), p.z * 0.001 + (male ? 0.012 : 0));

        uv.push(seed + u * columns * 3, t, bright);
        if (j && i) {
          const n = start + i * (columns + 1) + j;
          index.push(n - columns - 2, n - columns - 1, n, n - columns - 2, n, n - 1);
        }
      }
    }
  }
  function lock(guides, brightness = 1, fuzz = 26) {
    const curves = guides.map(curve);
    const mix = (t, u) => {
      const a = curves.map((c) => c.getPoint(t));
      const v = Math.min(curves.length - 1.00001, Math.max(0, u * (curves.length - 1)));
      const i = Math.floor(v);
      return a[i].lerp(a[i + 1], v - i);
    };
    const phase = rand() * 7;
    const path = (t, u) => {
      const p = mix(t, u);
      if (p.z < 95) p.y += Math.pow(t, 7) * (1.8 * sin(u * 23 + phase) + 0.8 * cos(u * 46));

      const n = vec(p.x, (p.y - 20) * 0.83, p.z - 42).normalize();
      return p.addScaledVector(n, (0.85 * sin(u * 16 + phase + t * 3) + 0.48 * cos(u * 27 + phase + t)) * sin(PI * t));
    };
    ribbon(path, 27, 22, rand() * 700, brightness);
    for (let i = 0; i < fuzz; i++) {
      const a = rand(),
        sweep = (rand() - 0.5) * 0.12,
        along = 0.87 + rand() * 0.13;
      const w = 0.13 + rand() * 0.32,
        edge = rand() > 0.78,
        fly = (edge ? 6 : 1.65) * rand();
      const off = rand() * 2 * PI;
      ribbon(
        (t, u) => {
          const p = path(t * along, a + sweep * t);
          const n = vec(p.x, p.y * 0.72, p.z - 40).normalize();
          p.addScaledVector(n, 0.19 + fly * sin(t * PI) * (0.85 + 0.33 * sin(t * 8 + off)));
          p.x += (u - 0.5) * w * (1 - t * t);
          p.z += (u - 0.5) * w * (1 - t * t) * 0.68;
          if (edge) {
            p.y -= t * t * t * 6;
            p.x += sin(t * 5 + off) * 3 * t;
          }
          return p;
        },
        18,
        1,
        rand() * 900,
        brightness * (0.68 + 0.88 * rand())
      );
    }
  }
  // Posterior volume wraps under the ears and converges on the nape.
  const end = male ? -0.596 : up ? -0.48 : long ? -0.846 : -0.61;
  for (let i = 0; i < 22; i++) {
    const theta = end + (i / 22) * (Math.PI - 2 * end);
    const wave = rand() * 4,
      spread = (PI - 2 * end) / 22;
    const guides = [-0.16, 0.18, 0.65, 1.16].map((u) => {
      const angle = theta + spread * u;
      const x = cos(angle),
        z = -sin(angle),
        lift = wave + 2 * sin(PI * u),
        side = Math.abs(x);
      const pt = (w, h, d, shift = 0) => [x * w + shift, h, 46 + z * d];
      const root = [[-8 + x * 7, 128 + z * 3, 57 + z * 9], pt(43, 123 + lift, 56, -5), pt(74, 89 + lift, 92, -3)];
      if (up || male) {
        const c = side * side;
        if (male) {
          const edge = Math.max(0, z);
          return [
            ...root,
            pt(79 + lift, 59, 93 + lift),
            pt(79 + lift, 31 + edge * 26, 102 + lift),
            pt(80, 5 - 26 * (1 - c) + edge * 54, 102),
            pt(79, -12 - 29 * (1 - c) + edge * 38, 94),
            pt(75, -21 - 47 * (1 - c) + edge * 41, 81),
            pt(59, -33 - 45 * (1 - c) + edge * 50, 58),
          ];
        }
        return [
          ...root,
          pt(80 + lift, 54, 101),
          pt(82, 21, 108),
          pt(82, 3 - 26 * (1 - c), 104),
          pt(80, -16 - 29 * (1 - c), 96),
          pt(76, -22 - 48 * (1 - c), 81),
          pt(61, -33 - 45 * (1 - c), 60),
        ];
      }
      if (long) {
        const shift = x * side * 9;
        return [
          ...root,
          pt(92 + lift, 50, 114),
          pt(96 + lift, -3, 115),
          [x * 96, -63, 23 + z * 108],
          [x * 112 + shift, -120, -27 + z * 91],
          [x * 126 + shift, -176, -73 + z * 69],
          [x * 133, -241 + 14 * z, -95 + z * 54],
          [x * 119, -300 + 28 * z + 18 * rand(), -110 + z * 37],
        ];
      }
      return [
        ...root,
        pt(87 + lift, 46, 105 + lift),
        pt(93 + lift, 2, 111 + lift, -1),
        pt(86 + lift, -44, 111 + lift),
        pt(72 + lift, -76 + 10 * z, 96 + lift, 2),
        pt(37 + side * 12, -103 + wave + 8 * z + rand() * 6, 61, 2),
      ];
    });
    lock(guides, 0.69 + rand() * 0.27, 16);
  }
  if (pony) {
    for (let j = 0; j < 16; j++) {
      lock(
        [-0.23, 0.43, 1.25].map((k) => {
          const a = ((j + k) * PI) / 8;
          const z = cos(a),
            x = sin(a);
          return [
            [13 * x, 21, -44],
            [19 * x, 23, -74 + 13 * z],
            [26 * x + 2, 1, -99 + 20 * z],
            [33 * x + 10, -64, -118 + 25 * z],
            [34 * x + 15, -117, -123 + 30 * z],
            [26 * x + 22, -177, -121 + 21 * z],
            [18 * x + 22, -223 + rand() * 12, -110 + 14 * z],
          ];
        }),
        0.76 + rand() * 0.3,
        9
      );
    }
  }
  if (up && !pony) {
    for (let i = 0; i < 10; i++) {
      lock(
        [-0.2, 0.5, 1.2].map((u) => {
          const a = ((i + u) * PI) / 5;
          return [
            [0, 66, -29],
            [42 * sin(a), 49 + 44 * cos(a), -45],
            [52 * sin(a + 0.6), 54 + 49 * cos(a + 0.6), -81],
            [34 * sin(a + 1), 54 + 33 * cos(a + 1), -112],
            [0, 54, -112],
          ];
        }),
        0.89,
        12
      );
    }
  }
  // The two sides lift and fall at different depths.
  if (up)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const guides = [-0.27, 0.16, 0.54, 0.9, 1.25].map((k, j) => {
          const u = (i + k) / 6,
            w = 3 * Math.sin(k * PI) + rand();
          const t = (i + j * 0.39) / 6;
          return [
            [-13 + side * 4, 124, 59 - u * 37],
            [-9 + side * (21 + u * 19), 133 + w, 101 - u * 58],
            [-5 + side * (42 + u * 29), 105 + w, 137 - u * 59],
            [side * (63 + t * 17), 61 + t * 10, 132 - t * 65],
            [side * (71 + t * 13), 28 + t * 25, 109 - t * 64],
            [side * (73 + t * 8), 12 + t * 28, 85 - t * 68],
            [side * (74 - t * 6), 2 + t * 31, 67 - t * 83],
            [side * (65 - t * 9), -10 + t * 46, 48 - t * 94],
          ];
        });
        lock(guides, 0.96 + rand() * 0.23, 19);
      }
    }
  if (!male && !up && !long)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 20; i++) {
        const flow = rand() * 3;
        lock(
          [-0.27, 0.32, 0.73, 1.29].map((k) => {
            const u = (k + i) / 20;
            const a = -0.794 + u * 1.9,
              x = cos(a),
              z = -sin(a);
            const pt = (w, h, d) => [side * x * w, h, 45 + z * d];
            const arc = flow + Math.sin(k * PI) * 1.1;
            return [
              [-12 + side * 3, 125 + flow * 0.3, 71 - u * 32],
              [side * (41 * x + 7), 128 + arc, 55 + z * 65],
              pt(80 + arc, 97, 100 + arc),
              pt(94 + arc, 55, 116 + arc),
              pt(98 + arc, 5, 119 + arc),
              pt(91 + arc, -38, 113 + arc),
              pt(81 + arc, -70 + 9 * z, 96 + arc),
              pt(51 + arc, -96 + 16 * z + 2 * rand(), 58 + arc),
            ];
          }),
          0.8 + rand() * 0.29,
          9
        );
      }
    }
  if (!male && !pony)
    for (const side of [-1, 1]) {
      for (let i = 0; i < (up ? 2 : 6); i++) {
        const u = i / 6;
        const end = 4 * Math.sin(1.8 * i) + i;
        lock(
          [0, 0.55, 1].map((a) => [
            [-14, 120, 85],
            [side * (48 + u * 13), 99, 125 - u * 11],
            [side * (59 + u * 20 + 5 * a), 56, 138 - u * 21],
            [side * (63 + u * 22 + 5 * a), 13, 126 - u * 17],
            [side * (64 + u * 23 + 4 * a), -25, 124 - u * 12],
            [side * (59 + u * 23 + 6 * a), -51 - u * 4, 125 - u * 14 - a * 4],
            [side * (42 + u * 21 + 6 * rand()), -67 - u * 15 - rand() * 7 - end, 122 - u * 17 - a * 4],
          ]),
          0.76 + 0.45 * rand(),
          16
        );
      }
    }
  function fringe(guides, l = 1, n = 45) {
    if (up)
      for (const pts of guides)
        for (let i = 1; i < pts.length; i++) {
          const t = i / (pts.length - 1);
          pts[i][1] += t * t * (pony ? 27 : 18);
          pts[i][2] -= t * t * 14;
        }
    lock(guides, l, n);
  }
  if (male) {
    // Short sides meet a swept crest at a receding temple line.
    for (let i = 0; i < 24; i++) {
      lock(
        [-0.41, 0.1, 0.67, 1.31].map((k) => {
          const u = (i + k) / 24,
            x = -1 + 2 * u;
          const fall = x * x,
            r = 1 - fall,
            high = rand() * 3 + Math.sin(u * 8) * 4;
          return [
            [61 * x, 61 - 26 * fall + rand() * 4, 115 - 24 * fall],
            [66 * x - 4, 67 - 19 * fall + high, 144 - 49 * fall],
            [72 * x + 5, 97 - 40 * fall + high, 148 - 62 * fall],
            [77 * x + 15 * r, 120 - 51 * fall + high, 126 - 59 * fall],
            [75 * x + 21 * r, 129 - 36 * fall + high, 97 - 36 * fall],
            [67 * x + 22 * r, 122 - 27 * fall + high, 58 - 14 * fall],
            [56 * x + 16 * r, 95 - 25 * fall, 21 - 22 * fall],
          ];
        }),
        0.89 + 0.19 * rand(),
        13
      );
    }
  } else {
    fringe(
      [
        [
          [-12, 127, 59],
          [-11, 123, 110],
          [-14, 96, 139],
          [-21, 60, 153],
          [-34, 29, 147],
          [-57, 9, 127],
          [-71, -18, 108],
        ],
        [
          [-13, 127, 65],
          [-31, 123, 109],
          [-40, 95, 137],
          [-48, 60, 141],
          [-60, 32, 133],
          [-70, 12, 113],
          [-75, -29, 99],
        ],
        [
          [-18, 125, 64],
          [-42, 118, 93],
          [-61, 88, 110],
          [-72, 54, 117],
          [-76, 26, 112],
          [-79, -1, 109],
          [-75, -36, 99],
        ],
      ],
      0.96
    );
    fringe(
      [
        [
          [-15, 125, 69],
          [-16, 119, 117],
          [-18, 86, 147],
          [-25, 49, 150],
          [-41, 20, 142],
          [-58, -1, 126],
        ],
        [
          [-13, 126, 66],
          [-21, 119, 118],
          [-26, 84, 149],
          [-35, 48, 150],
          [-44, 21, 140],
          [-58, -1, 126],
        ],
      ],
      1.05,
      27
    );
    fringe(
      [
        [
          [-14, 127, 69],
          [-14, 122, 113],
          [-11, 85, 153],
          [-3, 48, 159],
          [18, 19, 154],
          [51, 8, 144],
          [76, -5, 119],
        ],
        [
          [-12, 129, 66],
          [4, 126, 114],
          [17, 89, 151],
          [32, 51, 157],
          [48, 27, 146],
          [66, 9, 134],
          [77, -5, 112],
        ],
        [
          [-10, 129, 63],
          [18, 124, 107],
          [39, 92, 136],
          [55, 54, 142],
          [67, 31, 131],
          [75, 10, 119],
          [79, -13, 103],
        ],
        [
          [-9, 127, 61],
          [27, 121, 92],
          [56, 91, 115],
          [70, 55, 122],
          [78, 33, 114],
          [83, 15, 98],
          [81, -20, 78],
        ],
      ],
      1.09,
      90
    );
    fringe(
      [
        [
          [-11, 124, 78],
          [-12, 110, 133],
          [-14, 76, 155],
          [-6, 45, 158],
          [5, 24, 154],
          [19, 10, 148],
        ],
        [
          [-11, 126, 77],
          [-5, 110, 136],
          [0, 75, 160],
          [6, 43, 159],
          [13, 26, 153],
          [19, 10, 148],
        ],
      ],
      0.81,
      35
    );
    fringe(
      [
        [
          [-10, 127, 70],
          [-4, 116, 126],
          [6, 84, 158],
          [23, 44, 160],
          [42, 21, 149],
          [68, 4, 131],
        ],
        [
          [-10, 127, 70],
          [4, 119, 123],
          [17, 86, 156],
          [33, 46, 158],
          [49, 22, 147],
          [68, 4, 131],
        ],
      ],
      1.14,
      28
    );
  }
  // Loose filaments bridge the main parting. Their tip positions vary
  // independently, so the fringe never ends on a straight polygon edge.
  for (const sign of [-1, 1]) {
    for (let strand = 0; strand < (pony ? 90 : male ? 0 : 480); strand++) {
      const r = rand(),
        long = rand(),
        bias = rand(),
        width = 0.065 + rand() * 0.22;
      const high = up ? 24 : -6;
      const randSeed = rand();
      const edge = sign === 1 ? 1 : 0;
      const finish = sign > 0 ? 13 + r * 58 : -41 - r * 31;
      const spread = rand() * 5;
      const path = curve([
        [-13 + 3 * rand(), 126, 68],
        [-12 + sign * r * 23, 109 + spread, 131 - r * 13 + spread],
        [-13 + sign * r * 32 + edge * 6, 69 + spread, 156 - r * r * 12 + spread],
        [-28 + sign * r * 37 + edge * 29, 34 + high * 0.54 + spread, 154 - r * r * 13 + spread],
        [finish, 6 + high + long * 18 - 8 * r + spread * 0.5, 149 - 24 * r * r + spread],
      ]);
      ribbon(
        (t, u) => {
          const p = path.getPoint(t * (0.8 + randSeed * 0.2));
          p.x += (u - 0.5) * width * (1 - t * t) + sin(t * 6 + spread) * 1.5 * t;
          return p;
        },
        25,
        1,
        r * 890,
        0.64 + bias * 0.82
      );
    }
    for (let i = 0; i < (pony ? 20 : male ? 0 : 180); i++) {
      const side = rand(),
        curveAmt = rand(),
        w = 0.1 + 0.16 * rand();
      const taper = up || male ? 40 : 0;
      const path = curve([
        [-12, 128, 64],
        [sign * 58, 104, 122 - side * 31],
        [sign * (72 + side * 13), 52, 127 - side * 37],
        [sign * (65 + side * 30), 3, 117 - side * 44],
        [sign * (65 + side * 25), -34 + taper * 0.5, 115 - side * 47],
        [sign * (37 + side * 39 + rand() * 6), -52 - curveAmt * 34 + taper, 127 - side * 60],
      ]);
      ribbon(
        (t, u) => {
          const p = path.getPoint(t);
          p.x += (u - 0.5) * w * (1 - t * t) + sign * curveAmt * 2 * sin(t * 8);
          return p;
        },
        22,
        1,
        side * 800,
        0.61 + rand() * 0.67
      );
    }
  }
  if (!up && !male) {
    for (let j = 0; j < 8; j++) {
      const u = j / 7;
      lock(
        [0, 0.5, 1].map((k) => [
          [-13 + u * 4, 127, 78],
          [-11 + u * 20, 119, 124],
          [-8 + u * 23 + k * 6, 80, 159 - u * 4],
          [0 + u * 32 + k * 6, 41, 161 - u * 5],
          [18 + u * 40 + k * 4, 15 + u * 5, 154 - u * 14],
          [29 + u * 48, 6 + u * 1, 149 - u * 26],
        ]),
        0.74 + 0.41 * rand(),
        13
      );
    }
  }
  if (!up && !male && !swept) {
    // A sparse translucent-looking edge across the part, made of individual
    // tapered ribbons which still occlude the face correctly in profile.
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 56; i++) {
        const a = rand(),
          off = rand(),
          width = 0.3 + 0.31 * rand();
        const guide = curve([
          [-13, 125, 73],
          [sign * 58, 98, 121],
          [sign * (72 + a * 6), 44, 130 + off * 4],
          [sign * (67 + a * 9), -6, 131 + off * 3],
          [sign * (58 + a * 14), -44, 136 - 6 * a],
          [sign * (40 + 11 * a), -67 - 13 * off, 133 + 3 * a],
        ]);
        ribbon(
          (t, u) => {
            const p = guide.getPoint(t * (0.89 + 0.11 * off));
            p.x += (u - 0.5) * width * (1 - t * t * t * t * t) + Math.sin(6 * t + 10 * off) * 2;
            return p;
          },
          19,
          1,
          rand() * 311,
          0.94
        );
      }
    }
    for (let j = 0; j < 470; j++) {
      const side = rand() > 0.19 ? 1 : -1,
        a = rand(),
        len = rand(),
        q = rand();
      const bend = (q - 0.5) * 9,
        w = 0.27 + rand() * 0.22;
      const tip = side === 1 ? 7 + 35 * a : -39 - 22 * a;
      const guide = curve([
        [-16, 125 + q * 4, 84],
        [-18 + side * 8 * a, 101, 151 - a * 4],
        [-18 + side * 10 * a + bend, 70, 161 + q * 3 - a * 2],
        [-17 + side * 14 * a + bend, 45, 160 + q * 2 - a * 2],
        [tip * 0.57 - 7, 20 + bend, 157 - a * 2],
        [tip, 7 + bend + 5 * q, 147 + q * 4 - a * 4],
      ]);
      ribbon(
        (t, u) => {
          const p = guide.getPoint(t * (0.64 + 0.36 * len));
          p.x += (u - 0.5) * w * (1 - t * t * t * t) + sin(t * 8 + q * 3) * 1.38 * t;
          return p;
        },
        18,
        1,
        a * 513,
        0.49 + rand() * 0.58
      );
    }
  }
  // Separate, mostly subpixel-length tips break the comb silhouette.
  const cropped = !male && !long && !swept && !up;
  if (cropped) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 320; j++) {
        const a = rand(),
          phase = rand(),
          w = 0.11 + rand() * 0.22;
        const tip = rand(),
          seed = rand(),
          r = 7 * (tip - 0.5);
        const path = curve([
          [-15 + rand() * 3, 128, 66],
          [side * (39 + 9 * phase), 120 + r, 98 - a * 27],
          [side * (76 + r - a * 10), 79 + 5 * tip, 132 - a * 31],
          [side * (62 + 22 * a + r), 31, 137 - a * 24],
          [side * (62 + 16 * a + r), -18, 131 - a * 25 + 6 * phase],
          [side * (61 + 13 * a + r), -46 - 14 * phase, 122 - a * 24],
          [side * (30 + a * 24 + 12 * tip), -59 - 33 * phase, 126 - a * 22 + 8 * tip],
        ]);
        ribbon(
          (t, u) => {
            const p = path.getPoint(t * (0.84 + seed * 0.16));
            const f = (u - 0.5) * w * (1 - t ** 4);
            p.x += f + 2 * Math.sin(t * 11 + tip * 5);
            p.z += f * 0.52;
            return p;
          },
          26,
          1,
          a * 800,
          0.8 + 0.46 * phase
        );
      }
    }
  }
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1] - (male ? 1.64 : 1.53),
      z = pos[i + 2] - (male ? 0.012 : 0);
    if (!male && !up && !swept) {
      const wall = Math.min(1, Math.max(0, (Math.abs(pos[i]) - 0.046) / 0.029));
      pos[i + 2] -=
        0.015 * wall * Math.exp(-((y + 0.008) ** 2) / 0.0022) * Math.min(1, Math.max(0, (z - 0.05) / 0.049));
      const length = Math.min(1, Math.max(0, (0.0 - y) / 0.087));
      const sideLift = (0.006 + 0.007 * Math.min(1, Math.max(0, pos[i] / 0.092))) * length;
      pos[i + 1] += sideLift;
      pos[i] -= Math.sign(pos[i]) * 0.003 * wall * length;
      pos[i + 2] -=
        0.013 * wall * Math.exp(-((y + 0.036) ** 2) / 0.0016) * Math.min(1, Math.max(0, (z - 0.06) / 0.032));
      const curtain = Math.max(0, Math.min(1, (z - 0.11) / 0.036)) * Math.max(0, Math.min(1, (0.097 - y) / 0.061));
      const split = Math.exp(-((pos[i] + 0.003) ** 2) / 0.00086);
      pos[i] -= 0.012 * split * curtain;
      pos[i + 1] -= 0.01 * curtain * Math.max(0, Math.min(1, (pos[i] + 0.026) / 0.035));
      pos[i] *= 1 + 0.098 * Math.max(0, Math.min(1, (y + 0.053) / 0.126));
      pos[i + 1] -= 0.008 * Math.max(0, Math.min(1, (y - 0.06) / 0.075));
    }
    if (!male && !up && !long && !swept) {
      const sideWeight = Math.min(1, Math.max(0, (pos[i] + 0.06) / 0.15));
      pos[i + 1] += 0.006 * sideWeight * Math.exp(-((y - 0.068) ** 2) / 0.0045);
      pos[i] *= 1 - 0.032 * Math.exp(-((y + 0.042) ** 2) / 0.0021);
      pos[i] *= 1 + 0.051 * Math.exp(-((y + 0.049) ** 2) / 0.00077 - (z - 0.043) ** 2 / 0.00145);
    }
    const crown = Math.max(0, Math.min(1, (y - 0.025) / 0.104));
    pos[i + 1] += 0.009 * crown;
    const part = Math.min(1, Math.max(0, (y - 0.05) / 0.07));
    pos[i + 1] += part * 0.005 * Math.cos((pos[i] + 0.02) * 35);
    if (!male && !up) {
      if (swept) {
        pos[i] *= -1;
        const lower = Math.min(1, Math.max(0, (-y + 0.005) / 0.094));
        pos[i + 1] -= lower * (0.051 + 0.023 * Math.min(1, Math.max(-1, pos[i] / 0.08)));
        pos[i] *= 1 + 0.19 * lower;
        if (z > 0.075 && y > 0.002) pos[i + 1] += 0.014 * Math.max(0, 1 - y / 0.075);
      }
      const radius = Math.max(0, 1 - Math.abs(y - 0.007) / 0.103);
      pos[i] *= 1 + 0.024 * radius;
      const tuck = Math.max(0, Math.min(1, (-y - 0.018) / 0.078));
      pos[i + 2] -= 0.026 * tuck * tuck * Math.max(0, Math.min(1, (z - 0.04) / 0.052));
      pos[i] -= Math.sign(pos[i]) * (swept || long ? 0.002 : 0.009) * tuck;
      if (!swept && !long) {
        const nape = Math.min(1, Math.max(0, (-y - 0.034) / 0.065));
        pos[i + 1] += 0.007 * nape * Math.sin(Math.min(1, Math.max(0, (z + 0.01) / 0.09)) * Math.PI);
        pos[i + 2] += 0.006 * nape;
      }
      pos[i + 2] -= 0.007 * radius * Math.min(1, Math.max(0, (0.096 - z) / 0.046));
    }
    if (cropped) {
      // Sweep the bob behind the ear. The temple locks stay forward,
      // with a few longer ends crossing in front of the earlobe.
      const x = pos[i],
        side = Math.sign(x);
      const around = Math.exp(-(((y + 0.025) / 0.043) ** 2 + ((z - 0.053) / 0.057) ** 2));
      const thin = Math.exp(-(((y + 0.033) / 0.061) ** 2 + ((z - 0.064) / 0.074) ** 2));
      const arc = Math.exp(-(((y + 0.008) / 0.056) ** 2 + ((z - 0.064) / 0.092) ** 2));
      const rear = Math.min(1, Math.max(0, (0.115 - z) / 0.084));
      const tucked = side < 0 ? 0.215 : 0.92;
      pos[i] *= 1 - (0.21 * around + 0.123 * thin) * tucked;
      pos[i + 2] -= (0.022 * arc + 0.005 * thin) * tucked;
      pos[i + 1] -= Math.max(0, -y) * 0.18 * rear;
      pos[i] -= side * 0.005 * Math.exp(-(((y - 0.028) / 0.065) ** 2 + ((z - 0.046) / 0.088) ** 2));
      pos[i + 1] += 0.0038 * Math.exp(-(((y - 0.01) / 0.029) ** 2 + ((z - 0.15) / 0.039) ** 2));
      pos[i + 1] += 0.0061 * Math.exp(-(((y - 0.107) / 0.055) ** 2 + ((x - 0.043) / 0.032) ** 2));
    }
    if (male) {
      const cheek = Math.max(0, Math.min(1, (0.059 - y) / 0.034)) * Math.max(0, Math.min(1, (z - 0.047) / 0.049));
      pos[i + 2] -= 0.012 * cheek;
    }
    if (male || up) {
      if (z > 0.075 && Math.abs(pos[i]) > 0.067) {
        pos[i + 2] -=
          0.017 * Math.min(1, Math.max(0, (0.04 - y) / 0.054)) * Math.min(1, (Math.abs(pos[i]) - 0.067) * 75);
      }
      pos[i] *= 1 - 0.084 * crown;
      if (z < 0.084) pos[i] *= 1 - 0.009 * (1 - crown);
      if ((male || pony) && z < 0.035) pos[i + 2] -= 0.014 * Math.min(1, (0.035 - z) / 0.065);
      if (y < 0.021 && z > 0.045 && Math.abs(pos[i]) > 0.054) {
        pos[i + 1] += Math.min(0.023, (0.021 - y) * 0.49) * Math.min(1, (z - 0.045) / 0.04);
      }
    }
  }
  if (cropped) {
    // Curtain locks split into two families, one crossing the temple and
    // one bending behind the ear. All guide points are in head space.
    for (const side of [-1, 1]) {
      const reveal = side > 0;
      for (let i = 0; i < 17; i++) {
        const seed = rand(),
          tilt = rand() - 0.5;
        lock(
          [-0.3, 0.18, 0.73, 1.26].map((k) => {
            const u = (i + k) / 17,
              pinch = 7 * tilt + sin(k * PI) * 2;
            const sideX = reveal ? 0 : 5;
            return [
              [-17 + side * (2 + u * 9), 135 + seed * 3, 69 - u * 34],
              [side * (35 + u * 12), 130 + 2 * seed + pinch * 0.32, 94 - u * 59],
              [side * (74 + u * 7), 93 + pinch, 112 - u * 96],
              [side * (87 + u * 15 + pinch), 54 + pinch, 102 - u * 106],
              [side * (88 + u * 15 + pinch + sideX), 19, 92 - u * 108],
              [side * (85 + u * 8 + pinch + sideX), -4 - u * 36, 57 - u * 84],
              [side * (77 - u * 9 + pinch * 0.43 + sideX), -19 - u * 51, 20 - u * 38],
              [side * (59 - u * 17 + sideX), -29 - u * 51 + tilt * 10, 12 - u * 6],
            ];
          }),
          0.68 + 0.32 * seed,
          14
        );
      }
      for (let i = 0; i < 14; i++) {
        const fall = rand(),
          seed = rand();
        lock(
          [-0.27, 0.1, 0.61, 1.32].map((k) => {
            const u = (i + k) / 14,
              curl = sin(k * PI) * 1.8 + 6 * seed,
              roll = reveal ? 0 : 5;
            const speed = 0.45 * u + 0.55 * fall;
            return [
              [-23 + side * 11, 127, 80 - u * 22],
              [side * (46 + u * 11), 106 + curl, 119 - u * 22],
              [side * (63 + u * 19 + curl), 61 + curl, 133 - u * 38],
              [side * (67 + u * 18 + curl), 22 + 6 * seed, 124 - u * 37],
              [side * (64 + u * 16 + roll + curl), -12 + fall * 5, 109 - u * 32],
              [side * (63 + u * 15 + roll + curl), -39 + fall * 6, 108 - u * 35],
              [side * (50 + u * 19 + roll + curl), -56 + fall * 14, 109 - u * 34],
              [side * (30 + u * 22 + roll + 6 * seed), -56 - 21 * speed + 11 * seed, 123 - u * 42],
            ];
          }),
          0.6 + 0.44 * seed,
          18
        );
      }
    }
    for (let j = 0; j < 245; j++) {
      const a = rand(),
        b = rand(),
        inward = 0.2 + 0.8 * rand(),
        size = 0.14 + 0.28 * rand();
      const guide = curve([
        [-20, 136 + 2 * b, 74],
        [-20 + 21 * a, 127 + 5 * b, 126],
        [-14 + 29 * a, 82 + 4 * b, 162 - 6 * a],
        [-14 + 39 * a, 44 + 8 * b, 169 - 8 * a],
        [1 + 44 * a, 16 + 13 * b, 162 - 14 * a],
        [16 + 42 * a, -3 + 13 * b, 156 - 20 * a],
      ]);
      ribbon(
        (t, u) => {
          const p = guide.getPoint(t * (0.83 + 0.17 * inward));
          p.x += (u - 0.5) * size * (1 - t ** 4) + 1.46 * sin(t * 7 + b * 5);
          return p;
        },
        24,
        1,
        a * 675,
        0.64 + 0.8 * b
      );
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const jitter = rand() * 4;
        lock(
          [-0.2, 0.27, 0.85, 1.25].map((k) => {
            const u = (i + k) / 10;
            const pad = sin(k * PI) * 1.3 + jitter;
            return [
              [side * (64 + 12 * u), 69, 85 - 45 * u],
              [side * (78 + 7 * u + pad), 31, 62 - 54 * u],
              [side * (80 + 4 * u + pad), -11, 19 - 38 * u],
              [side * (78 + pad), -39, 15 - 22 * u],
              [side * (74 - 5 * u + pad), -64, 24 - 13 * u],
              [side * (53 - 6 * u + pad), -82 - jitter * 2, 38 - u * 14],
            ];
          }),
          0.58 + 0.17 * rand(),
          14
        );
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 195; i++) {
        const sweep = rand(),
          stray = rand(),
          d = rand(),
          w = 0.063 + d * 0.21;
        const guide = curve([
          [-14, 138, 68],
          [side * (48 + stray * 7), 123, 114 - sweep * 36],
          [side * (65 + sweep * 28), 83, 134 - sweep * 35],
          [side * (66 + sweep * 25), 36, 138 - sweep * 43],
          [side * (70 + sweep * 22), -3, 129 - sweep * 55],
          [side * (64 + sweep * 24), -44, 115 - sweep * 44],
          [side * (45 + sweep * 12), -54 - d * 19, 125 - sweep * 46],
          [side * (28 + stray * 23), -54 - d * 22, 131 - sweep * 46],
        ]);
        ribbon(
          (t, u) => {
            const p = guide.getPoint(t * (0.8 + 0.2 * stray));
            const off = (u - 0.5) * w * (1 - t ** 5);
            p.x += off + 2.75 * sin(t * 7 + d * 7);
            p.z += off * 0.74;
            return p;
          },
          28,
          1,
          d * 480,
          0.71 + 0.66 * stray
        );
      }
    }
    // Narrow, offset parting. A handful of filaments catch the light
    // across the otherwise sharp boundary between the two sections.
    for (let j = 0; j < 185; j++) {
      const a = rand(),
        w = 0.081 + 0.19 * rand(),
        sweep = rand(),
        side = j % 3 ? 1 : -1;
      const guide = curve([
        [-22 + 6 * sweep, 131 + 5 * a, 69],
        [-20 + side * 29 * a, 128 + 7 * sweep, 119 - 13 * a],
        [-22 + side * (37 * a + 9), 93 + 5 * sweep, 158 - 20 * a],
        [-20 + side * (45 * a + 12), 58 + 8 * sweep, 165 - 33 * a],
        [-19 + side * (39 * a + 25), 26 + 15 * sweep, 159 - 37 * a],
        [-22 + side * (47 * a + 41), 4 + 16 * sweep - 8 * a, 152 - 33 * a],
      ]);
      ribbon(
        (t, u) => {
          const p = guide.getPoint(t);
          p.x += (u - 0.5) * w * (1 - t ** 5) + 1.7 * sin(t * 11 + sweep * 7);
          return p;
        },
        24,
        1,
        a * 675,
        0.69 + 0.45 * sweep
      );
    }
  }
  if (cropped) {
    // The nape turns underneath the occiput. Individual points along the
    // last row converge into small, uneven tips instead of a planar cut.
    for (const { start, columns, segments } of sweeps) {
      const stride = columns + 1;
      const center = 3 * (start + segments * stride + Math.floor(columns / 2));
      if (pos[center + 2] > 0.039 || pos[center + 1] > 1.458) continue;
      const kink = rand();
      for (let j = 0; j < stride; j++) {
        const u = j / columns;
        for (let k = 0; k <= segments; k++) {
          const v = k / segments;
          const n = 3 * (start + k * stride + j);
          const fold = v ** 8;
          pos[n + 1] += fold * (0.0017 + 0.009 * kink + 0.004 * sin(u * 8 + 7 * kink));
          pos[n] += 0.0035 * sin(7 * kink + v * 6) * v ** 3;
          pos[n + 2] -= fold * (0.001 + 0.009 * kink);
        }
      }
    }
    for (let i = 0; i < 25; i++) {
      const seed = rand();
      lock(
        [-0.29, 0.14, 0.78, 1.3].map((k) => {
          const u = ((i + k) / 25) * 2 - 1,
            edge = Math.abs(u);
          const wave = 2 * sin(k * PI) + 3 * seed;
          return [
            [u * 42, 84, -29 + edge * 27],
            [u * 72, 48, -55 + edge * edge * 39 - wave],
            [u * 83, 2, -61 + edge * edge * 43 - wave],
            [u * 76, -45, -59 + edge * edge * 43 - wave],
            [u * 62, -77, -52 + edge * edge * 37 - wave],
            [u * 48 - 4, -96 + seed * 11, -36 + edge * edge * 25 - wave],
            [u * 38 + 5, -109 + edge * 22 + seed * 8, -18 + edge * edge * 25],
          ];
        }),
        0.76 + 0.24 * seed,
        13
      );
    }
  }
  if (cropped) {
    // Feather the tips as they leave the cheek rather than cutting the
    // entire lock in a single plane. Bias inner layers away from the jaw.
    for (const { start, columns, segments } of sweeps) {
      const stride = columns + 1;
      const tip = 3 * (start + segments * stride + Math.floor(columns / 2));
      if (pos[tip + 2] < 0.045 || pos[tip + 1] > 1.492) continue;
      const reach = rand();
      for (let k = 0; k <= segments; k++)
        for (let j = 0; j < stride; j++) {
          const t = k / segments,
            n = 3 * (start + k * stride + j);
          const end = t ** 6;
          pos[n + 1] -= end * (0.006 + 0.012 * reach);
          pos[n + 2] -= end * (Math.max(0, 0.105 - pos[n + 2]) * 0.37 + 0.003 * reach);
          pos[n] += end * 0.004 * Math.sign(pos[n]);
        }
    }
  }
  // Recompute the strand tangent after styling so highlights follow the
  // final curl, independent of the original guides and surface triangles.
  const d = vec(),
    q = vec();
  for (const { start, segments, columns } of sweeps) {
    const stride = columns + 1;
    for (let r = 0; r <= segments; r++)
      for (let c = 0; c < stride; c++) {
        const idx = start + r * stride + c;
        d.fromArray(pos, 3 * (idx + Math.min(segments - r, 2) * stride));
        q.fromArray(pos, 3 * (idx - Math.min(r, 2) * stride));
        d.sub(q)
          .normalize()
          .toArray(tangents, 3 * idx);
      }
  }
  const geo = new BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('strand', new Float32BufferAttribute(uv, 3));
  geo.setAttribute('flow', new Float32BufferAttribute(tangents, 3));
  geo.computeVertexNormals();
  return geo;
}
function silk(male) {
  const mat = new MeshStandardMaterial({ roughness: 0.77, side: DoubleSide, alphaToCoverage: true });
  mat.customProgramCacheKey = () => 'cs-silk-' + male;
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec3 strand,flow;varying vec3 fiber,combed,dome;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      fiber=strand;combed=normalMatrix*flow;
      dome = normalMatrix * ((position - vec3(0., ${male ? '1.665, .055' : '1.555, .043'})) * vec3(10., 7.9, 8.5));`
      );
    s.fragmentShader =
      'varying vec3 fiber,combed,dome;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
      float u=fiber.x+.18*sin(fiber.x*.54+fiber.y*5.);
      float f=length(vec2(dFdx(u), dFdy(u)));
      float grit=sin(u*14.)*.17*(1.-smoothstep(.14,.41,f))
         +sin(u*7.4)*.16*(1.-smoothstep(.21,.73,f))
         +sin(u*2.3)*.13*(1.-smoothstep(.55,1.23,f))
         +sin(u*.73)*.092;
      float tone=sin(u*.163+fiber.y*2.1)*.17+sin(u*.54-fiber.y*3.)*.088;
      float glint=(1.+grit+tone)*fiber.z;
      float stripe=floor((fiber.x+.012*sin(fiber.y*8.))*1.68);
      float strandNoise=fract(14.8*sin(mod(stripe,317.)*11.75));
      float taper=smoothstep(.763,.993,fiber.y);
      float cut=1.-smoothstep(.0,.3,taper*1.32-strandNoise);
      if (cut < .014) discard;
      diffuseColor.a=cut;
      diffuseColor.rgb*=glint*(.59+.47*sin(fiber.y*2.9));`
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 flowV=normalize(combed);
      vec3 viewV=normalize(vViewPosition);
      vec3 domeN=normalize(dome);
      vec3 halfV=normalize(viewV+normalize(vec3(.83,.61,-.05)));
      float slope=dot(flowV,halfV)+.13*grit+.28*tone;
      float lobe=exp(-slope*slope*19.)+.29*exp(-pow(abs(slope+.216),2.)*42.);
      float flank=smoothstep(-.59,.83,dot(domeN,vec3(.78,.71,.08)));
      float spot=smoothstep(.39,.91,dot(domeN,halfV));
      float side=.066+.81*flank*flank*(.19+.81*spot);
      float lift=smoothstep(.02,.32,fiber.y)*(1.-smoothstep(.58,.98,fiber.y));
      float rim=pow(1.-clamp(dot(domeN,viewV),0.,1.),3.);
      vec3 reflected=vec3(.222,.226,.258)*lobe*side*glint*(.32+.62*glint)*(.16+.84*lift);
      reflected+=vec3(.03,.032,.041)*rim*flank*lift;
      outgoingLight=outgoingLight*.49+.43*diffuseColor.rgb+vec3(.0089,.0088,.0103)+reflected;
      #include <opaque_fragment>`
        );
  };
  return mat;
}
export function groom(scene, id, male) {
  const head = scene.getObjectByName('head');
  scene.updateMatrixWorld(true);
  const root = new Group();
  root.matrixAutoUpdate = false;
  root.matrix.copy(head.matrixWorld).invert();
  head.add(root);
  const geo = fibers(id, male);
  const mesh = new Mesh(geo, silk(male));
  mesh.name = 'Silk';
  root.add(mesh);
  const attr = geo.attributes.position,
    rest = attr.clone(),
    p = vec();
  let key;
  return ({ values: v, dyes }) => {
    mesh.material.color.set(dyes.hair);
    const next = [v.faceWidth, v.headSize].join();
    if (next === key) return;
    key = next;
    for (let i = 0; i < attr.count; i++) {
      shapePoint(p.fromBufferAttribute(rest, i), male, v, true);
      attr.setXYZ(i, p.x, p.y, p.z);
    }
    attr.needsUpdate = true;
  };
}

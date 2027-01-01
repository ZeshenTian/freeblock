import * as THREE from 'three';

// Bilingual painted-enamel signboards and civico house plaques adapted from
// commit dd6a63f4 (src/lake/shop-signs.js). Pure procedural CanvasTexture
// generation — zero external binary assets, single-file offline safe.

const CREAM = '#fff2d2';
const LEAF = '#306348';
const OCHRE = '#e19b30';
const RED = '#b43829';
const BLUE = '#265478';

function drawMotif(ctx, kind, ink, color) {
  function drawPath(d, c = color, lineWidth = 0) {
    const p = new Path2D(d);
    if (lineWidth) {
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = c;
      ctx.stroke(p);
    } else {
      ctx.fillStyle = c;
      ctx.fill(p);
    }
  }
  function oval(x, y, rx, ry, c, angle = 0) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  const dot = (x, y, r, c) => oval(x, y, r, r, c);

  switch (kind) {
    case 'bread':
      ctx.rotate(-0.32);
      oval(0, 0, 52, 29, color);
      drawPath('M-32 -19l12 18M-6 -24L5 -4M18 -22L29 -4', CREAM, 6.5);
      break;
    case 'books':
      drawPath('M-50 -29Q-24 -34 0 -15Q27 -35 50 -29V34Q21 28 0 44Q-20 27 -50 34Z');
      drawPath('M0 -15V38M-37 -14L-12 -5M37 -14L12 -5M-37 2L-12 11M37 2L12 11', CREAM, 4);
      drawPath('M19 -26V9L25 4L31 8V-30Z', RED);
      break;
    case 'flower':
      for (let i = 0; i < 7; i++) {
        ctx.rotate((Math.PI * 2) / 7);
        oval(0, -26, 12, 22, i % 2 ? color : '#df6058');
      }
      dot(0, 0, 15, CREAM);
      dot(0, 0, 10, OCHRE);
      break;
    case 'coffee':
      drawPath('M24 -4C60 -12 52 21 22 20', color, 7.5);
      drawPath('M-44 -10H28V4Q28 35 -8 35Q-44 35 -44 4Z');
      drawPath('M-24 -21C-15 -33 -33 -37 -21 -50M-3 -21C9 -33 -11 -37 1 -50', ink, 4.5);
      drawPath('M-48 42H44', ink, 5.5);
      break;
    case 'olive':
      drawPath('M-37 42Q0 -12 40 -42', LEAF, 5);
      oval(-16, -10, 9, 30, LEAF, -0.38);
      oval(16, 7, 26, 9, color, -0.39);
      oval(-29, 16, 12, 17, ink, -0.54);
      oval(14, 26, 11, 17, ink, 0.81);
      break;
    case 'hotel':
      drawPath('M-49 16H50L29 37H-27Z M-3 -50V10H-43Z');
      drawPath('M5 -38V9H39Z', OCHRE);
      drawPath('M-49 44q12 -6 24 0t24 0t24 0t24 0', ink, 4);
      break;
    case 'tailor':
      // Crossed tailor shears and bobbin emblem.
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.scale(s, 1);
        dot(-24, 30, 17, color);
        dot(-24, 30, 9.5, CREAM);
        drawPath('M-20 18L37 -50Q42 -33 24 -14L-11 26', ink);
        ctx.restore();
      }
      dot(0, 0, 5, OCHRE);
      break;
    case 'tea':
      // Ceramic teapot with curved spout, lid knob, and rising steam.
      drawPath('M-38 2C-38 30 30 30 30 2C30 -16 -38 -16 -38 2Z', color);
      drawPath('M26 -2C46 -12 48 -24 54 -26', color, 7);
      drawPath('M-36 -6C-58 -6 -58 20 -34 18', ink, 6);
      oval(-4, -14, 20, 7, ink);
      dot(-4, -22, 6, OCHRE);
      drawPath('M-16 -32C-10 -40 -22 -44 -14 -52M4 -32C10 -40 -2 -44 6 -52', LEAF, 4);
      break;
    case 'pottery':
      // Terracotta amphora vase with twin handles.
      drawPath('M-20 -40H20L15 -22C34 -10 34 26 14 42H-14C-34 26 -34 -10 -15 -22Z', color);
      drawPath('M-16 -24C-40 -22 -40 4 -24 8M16 -24C40 -22 40 4 24 8', ink, 5.5);
      drawPath('M-24 2H24M-22 14H22', CREAM, 4.5);
      break;
    case 'bridge':
      dot(0, -20, 20, OCHRE);
      drawPath('M-52 0Q0 -42 52 0V24H38Q0 -20 -38 24H-52Z');
      for (const y of [30, 43]) {
        drawPath(`M-46 ${y}q11 -5 23 0t23 0t23 0t23 0`, BLUE, 4.5);
      }
      break;
    default:
      dot(0, 0, 26, color);
      break;
  }
}

export function createEnamelSignTexture({ title, subtitle, motif, bg, ink, accent }) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  // Warm painted enamel plate with double framed border and corner rivets.
  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = bg;
  ctx.fillRect(8, 8, w - 16, h - 16);

  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // Circular cream medallion on the left hosting the shop's hand-drawn motif.
  const medX = 96;
  const medY = h * 0.5;
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(medX, medY, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent || OCHRE;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.translate(medX, medY);
  ctx.scale(0.8, 0.8);
  drawMotif(ctx, motif, ink || bg, accent || bg);
  ctx.restore();

  // Crisp bilingual typography centered in the right text panel.
  const textCenterX = 390;
  const maxTextW = 415;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = CREAM;
  const isLatin = /^[\x00-\x7F\u00C0-\u024F\s·\-&'.,0-9]+$/.test(title);
  ctx.font = isLatin
    ? '700 54px Georgia, "Times New Roman", serif'
    : '700 58px "PingFang SC", "Noto Sans SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText(title, textCenterX, subtitle ? h * 0.42 : h * 0.52, maxTextW);

  if (subtitle) {
    ctx.fillStyle = 'rgba(255, 242, 210, 0.88)';
    ctx.font = '600 26px Georgia, "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.fillText(subtitle, textCenterX, h * 0.76, maxTextW);
  }

  // Subtle metallic corner pins.
  ctx.fillStyle = 'rgba(255, 242, 210, 0.65)';
  for (const px of [26, w - 26]) {
    for (const py of [26, h - 26]) {
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createLandmarkPlaqueTexture({ title, subtitle, motif = 'bridge' }) {
  return createEnamelSignTexture({
    title,
    subtitle,
    motif,
    bg: '#1c443c',
    ink: '#0e2f26',
    accent: '#286454',
  });
}

export function createCivicoTexture(num) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff5dc';
  ctx.fillRect(0, 0, 128, 104);
  ctx.strokeStyle = '#253c59';
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, 114, 90);
  ctx.fillStyle = '#1b3352';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(String(num), 64, 56);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

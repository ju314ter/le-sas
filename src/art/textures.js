// ============================================================================
// Tous les assets pixel art du site, dessinés en Canvas2D au chargement.
// Aucune image binaire : chaque texture est générée ici, avec un aléatoire
// seedé pour que le rendu soit identique à chaque visite.
// ============================================================================
import * as THREE from 'three';

export const PAL = {
  steelBase: '#3a4a5e',
  steelDark: '#283242',
  steelDarker: '#1b2330',
  steelLight: '#50627a',
  steelHi: '#70869e',
  wallBase: '#26334a',
  wallDark: '#1a2436',
  wallLight: '#344660',
  rust: '#6e4a2f',
  rustDark: '#523823',
  hazardYellow: '#d9b23a',
  hazardBlack: '#15181e',
  green: '#33ff66',
  greenDark: '#0c3a1d',
  red: '#ff3b3b',
  redDark: '#5a1414',
  amber: '#ffb347',
  white: '#e8f0f8',
  black: '#0a0d13',
};

// -- helpers -----------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function toTexture(canvas, { repeat = false } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// saupoudre des pixels (grime, rouille, éraflures)
function sprinkle(ctx, w, h, color, count, rng, size = 1) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(
      Math.floor(rng() * w),
      Math.floor(rng() * h),
      size, size,
    );
  }
}

function rivet(ctx, x, y, r = 3) {
  px(ctx, x - r + 1, y - r, r * 2 - 2, r * 2, PAL.steelDark);
  px(ctx, x - r, y - r + 1, r * 2, r * 2 - 2, PAL.steelDark);
  px(ctx, x - r + 2, y - r + 1, r * 2 - 4, r * 2 - 2, PAL.steelLight);
  px(ctx, x - r + 2, y - r + 1, r - 2, r - 2, PAL.steelHi);
}

const FONT = '"Press Start 2P", monospace';

function stencil(ctx, text, x, y, size, color, align = 'center') {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// -- textures ----------------------------------------------------------------

// Mur de coque : plaques d'acier rivetées, répétable.
export function wallTexture() {
  const S = 128;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(101);

  ctx.fillStyle = PAL.wallBase;
  ctx.fillRect(0, 0, S, S);

  // deux rangées de plaques décalées
  for (const [py0, ox] of [[0, 0], [64, 32]]) {
    for (let x = -64; x < S; x += 64) {
      px(ctx, x + ox, py0, 64, 2, PAL.wallLight);
      px(ctx, x + ox, py0 + 62, 64, 2, PAL.wallDark);
      px(ctx, x + ox, py0, 2, 64, PAL.wallLight);
      px(ctx, x + ox + 62, py0, 2, 64, PAL.wallDark);
      rivet(ctx, x + ox + 8, py0 + 8, 2);
      rivet(ctx, x + ox + 56, py0 + 8, 2);
      rivet(ctx, x + ox + 8, py0 + 56, 2);
      rivet(ctx, x + ox + 56, py0 + 56, 2);
    }
  }

  sprinkle(ctx, S, S, 'rgba(0,0,0,0.35)', 260, rng);
  sprinkle(ctx, S, S, PAL.wallLight, 90, rng);
  sprinkle(ctx, S, S, 'rgba(110,74,47,0.5)', 60, rng, 2);

  return toTexture(canvas, { repeat: true });
}

// Porte blindée : rectangle arrondi plein cadre, panneaux, texte au pochoir.
export function doorTexture() {
  const W = 256, H = 320, R = 64;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = mulberry32(202);

  // silhouette arrondie (tout le reste est transparent)
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, R);
  ctx.clip();

  ctx.fillStyle = PAL.steelBase;
  ctx.fillRect(0, 0, W, H);

  // bord extérieur épais + liseré clair
  ctx.strokeStyle = PAL.steelDarker;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(3, 3, W - 6, H - 6, R - 3);
  ctx.stroke();
  ctx.strokeStyle = PAL.steelLight;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(12, 12, W - 24, H - 24, R - 10);
  ctx.stroke();

  // couronne de boulons
  const bolts = 22;
  for (let i = 0; i < bolts; i++) {
    const t = i / bolts;
    // périmètre approximé du rectangle arrondi via une super-ellipse
    const a = t * Math.PI * 2;
    const cx = W / 2 + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.62) * (W / 2 - 26);
    const cy = H / 2 + Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.62) * (H / 2 - 26);
    rivet(ctx, cx, cy, 4);
  }

  // panneaux internes
  ctx.strokeStyle = PAL.steelDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(38, 38, W - 76, H - 76, 34);
  ctx.stroke();
  px(ctx, 40, H / 2 - 1, W - 80, 2, PAL.steelDark);
  px(ctx, 40, H / 2 + 1, W - 80, 1, PAL.steelLight);

  // bande hazard en bas
  ctx.save();
  ctx.beginPath();
  ctx.rect(40, H - 66, W - 80, 22);
  ctx.clip();
  for (let x = -24; x < W; x += 24) {
    ctx.fillStyle = PAL.hazardYellow;
    ctx.beginPath();
    ctx.moveTo(x, H - 44); ctx.lineTo(x + 12, H - 66);
    ctx.lineTo(x + 24, H - 66); ctx.lineTo(x + 12, H - 44);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.hazardBlack;
    ctx.beginPath();
    ctx.moveTo(x + 12, H - 44); ctx.lineTo(x + 24, H - 66);
    ctx.lineTo(x + 36, H - 66); ctx.lineTo(x + 24, H - 44);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // marquage au pochoir
  stencil(ctx, 'SAS 07', W / 2, 52, 16, '#c8d4e2');

  // usure
  sprinkle(ctx, W, H, 'rgba(0,0,0,0.3)', 420, rng);
  sprinkle(ctx, W, H, 'rgba(85,103,127,0.55)', 160, rng);
  sprinkle(ctx, W, H, 'rgba(110,74,47,0.45)', 90, rng, 2);

  return toTexture(canvas);
}

// Face interne de la porte (visible quand elle pivote) : acier sombre nu.
export function doorBackTexture() {
  const W = 256, H = 320, R = 64;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = mulberry32(203);
  ctx.beginPath();
  ctx.roundRect(0, 0, W, H, R);
  ctx.clip();
  ctx.fillStyle = PAL.steelDark;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = PAL.steelDarker;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(3, 3, W - 6, H - 6, R - 3);
  ctx.stroke();
  sprinkle(ctx, W, H, 'rgba(0,0,0,0.4)', 350, rng);
  return toTexture(canvas);
}

// Bandes jaune/noir répétables (encadrement du sas).
export function hazardTexture() {
  const S = 32;
  const { canvas, ctx } = makeCanvas(S, S);
  ctx.fillStyle = PAL.hazardBlack;
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = PAL.hazardYellow;
  for (let i = -S; i < S * 2; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, S); ctx.lineTo(i + S, 0);
    ctx.lineTo(i + S + 8, 0); ctx.lineTo(i + 8, S);
    ctx.closePath(); ctx.fill();
  }
  return toTexture(canvas, { repeat: true });
}

// Petite platine de verrou hydraulique (boîtier fixé au cadre).
export function lockPlateTexture() {
  const W = 64, H = 48;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = mulberry32(303);
  ctx.fillStyle = PAL.steelLight;
  ctx.fillRect(0, 0, W, H);
  px(ctx, 0, 0, W, 3, PAL.steelHi);
  px(ctx, 0, H - 3, W, 3, PAL.steelDarker);
  px(ctx, 0, 0, 3, H, PAL.steelHi);
  px(ctx, W - 3, 0, 3, H, PAL.steelDarker);
  rivet(ctx, 8, 8, 3);
  rivet(ctx, W - 8, 8, 3);
  rivet(ctx, 8, H - 8, 3);
  rivet(ctx, W - 8, H - 8, 3);
  sprinkle(ctx, W, H, 'rgba(0,0,0,0.3)', 60, rng);
  return toTexture(canvas);
}

// Panneau « ZONE SÉCURISÉE » — dessiné à ~64 px/m pour rester net en 270p.
export function warningSignTexture() {
  const W = 144, H = 52;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = '#c2ccd8';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#7e8a96';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);
  ctx.fillStyle = '#a41f1f';
  ctx.fillRect(4, 4, W - 8, 20);
  stencil(ctx, 'ZONE SÉCURISÉE', W / 2, 10, 8, '#f2e8e8');
  stencil(ctx, 'ACCÈS RESTREINT', W / 2, 32, 8, '#232a34');
  return toTexture(canvas);
}

// Affiche rétro « LOOSE LIPS SINK SHIPS » — ~64 px/m, un mot par ligne.
export function posterTexture() {
  const W = 72, H = 100;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = '#143352';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c8b98a';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  stencil(ctx, 'LOOSE', W / 2, 8, 8, '#efe0b0');
  stencil(ctx, 'LIPS', W / 2, 21, 8, '#efe0b0');
  stencil(ctx, 'SINK', W / 2, 34, 8, '#e06a55');
  stencil(ctx, 'SHIPS', W / 2, 47, 8, '#e06a55');

  // océan et sous-marin
  ctx.fillStyle = '#1c4066';
  ctx.fillRect(4, 62, W - 8, 32);
  drawSubSilhouette(ctx, 12, 78, 48, '#071422');
  px(ctx, 56, 72, 2, 2, '#63a2c8');
  px(ctx, 60, 67, 2, 2, '#63a2c8');
  return toTexture(canvas);
}

function drawSubSilhouette(ctx, x, y, w, color) {
  const h = Math.round(w * 0.22);
  ctx.fillStyle = color;
  // coque
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  // kiosque
  ctx.fillRect(x + w * 0.42, y - h * 0.7, w * 0.16, h * 0.8);
  // périscope
  ctx.fillRect(x + w * 0.47, y - h * 1.3, 2, h * 0.7);
  ctx.fillRect(x + w * 0.47, y - h * 1.3, 6, 2);
  // barres de plongée
  ctx.fillRect(x + w * 0.05, y + h * 0.25, w * 0.08, 3);
  ctx.fillRect(x + w * 0.9, y + h * 0.1, w * 0.09, 3);
}

// Jauge à aiguille (cadran statique).
export function gaugeTexture(needleAngle = -0.6) {
  const S = 48;
  const { canvas, ctx } = makeCanvas(S, S);
  const c = S / 2;
  ctx.fillStyle = PAL.steelDark;
  ctx.beginPath(); ctx.arc(c, c, c - 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfe8e2';
  ctx.beginPath(); ctx.arc(c, c, c - 5, 0, Math.PI * 2); ctx.fill();
  // graduations
  ctx.strokeStyle = '#26303c';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * 0.75 + (i / 7) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * (c - 8), c + Math.sin(a) * (c - 8));
    ctx.lineTo(c + Math.cos(a) * (c - 13), c + Math.sin(a) * (c - 13));
    ctx.stroke();
  }
  // zone rouge
  ctx.strokeStyle = '#c23a2e';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(c, c, c - 9, Math.PI * 1.95, Math.PI * 2.25); ctx.stroke();
  // aiguille
  ctx.strokeStyle = '#1a1e26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.lineTo(c + Math.cos(needleAngle) * (c - 10), c + Math.sin(needleAngle) * (c - 10));
  ctx.stroke();
  px(ctx, c - 2, c - 2, 4, 4, '#1a1e26');
  return toTexture(canvas);
}

// Volute de vapeur : gros pixels doux, alpha dégradé.
export function steamTexture() {
  const S = 32;
  const { canvas, ctx } = makeCanvas(S, S);
  const rng = mulberry32(404);
  const blobs = [
    [16, 18, 9], [10, 14, 6], [22, 13, 6], [15, 9, 5], [20, 21, 5], [11, 21, 5],
  ];
  for (const [bx, by, br] of blobs) {
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const d = Math.hypot(x - bx, y - by);
        if (d < br && rng() > d / br - 0.15) {
          const a = 0.55 * (1 - d / br);
          ctx.fillStyle = `rgba(220,230,240,${a.toFixed(2)})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }
  return toTexture(canvas);
}

// Canard en plastique 16x16 (easter egg).
export function duckTexture() {
  const { canvas, ctx } = makeCanvas(16, 16);
  const Y = '#f2c832', O = '#e07820', D = '#b8921e', K = '#1a1408';
  // corps
  px(ctx, 3, 8, 10, 5, Y);
  px(ctx, 2, 9, 1, 3, Y);
  px(ctx, 13, 9, 1, 3, Y);
  px(ctx, 4, 13, 8, 1, D);
  // queue
  px(ctx, 12, 7, 2, 2, Y);
  // tête
  px(ctx, 3, 3, 5, 5, Y);
  px(ctx, 2, 4, 1, 3, Y);
  // bec
  px(ctx, 8, 5, 3, 2, O);
  // œil
  px(ctx, 5, 4, 1, 1, K);
  // reflet
  px(ctx, 4, 9, 2, 1, '#fae28c');
  px(ctx, 3, 4, 1, 1, '#fae28c');
  return toTexture(canvas);
}

// Mur du fond de la salle de la victoire (révélée à l'ouverture).
export function victoryRoomTexture() {
  const W = 320, H = 240;
  const { canvas, ctx } = makeCanvas(W, H);
  const rng = mulberry32(505);

  ctx.fillStyle = '#0c1420';
  ctx.fillRect(0, 0, W, H);
  // plaques discrètes
  for (let y = 0; y < H; y += 60) px(ctx, 0, y, W, 2, '#111b2a');
  for (let x = 0; x < W; x += 80) px(ctx, x, 0, 2, H, '#111b2a');

  // grand écran central
  const sx = 60, sy = 34, sw = 200, sh = 110;
  px(ctx, sx - 8, sy - 8, sw + 16, sh + 16, '#1c2634');
  px(ctx, sx - 3, sy - 3, sw + 6, sh + 6, '#05070c');
  px(ctx, sx, sy, sw, sh, '#04140a');
  ctx.save();
  ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
  // scanlines de l'écran
  for (let y = sy; y < sy + sh; y += 3) px(ctx, sx, y, sw, 1, 'rgba(0,0,0,0.35)');
  stencil(ctx, 'ACCESS', sx + sw / 2, sy + 18, 16, PAL.green);
  stencil(ctx, 'GRANTED', sx + sw / 2, sy + 44, 16, PAL.green);
  drawSubSilhouette(ctx, sx + 52, sy + 86, 96, '#1d9c44');
  ctx.restore();

  // consoles au pied de l'écran
  for (let i = 0; i < 4; i++) {
    const cx = 34 + i * 72;
    px(ctx, cx, 176, 52, 40, '#18222f');
    px(ctx, cx + 4, 180, 44, 16, '#04140a');
    for (let j = 0; j < 5; j++) {
      const on = rng() > 0.4;
      px(ctx, cx + 6 + j * 8, 202, 4, 4, on ? (rng() > 0.5 ? PAL.green : PAL.amber) : '#233042');
    }
  }
  sprinkle(ctx, W, H, 'rgba(0,0,0,0.4)', 300, rng);
  return toTexture(canvas);
}

// Sol métallique caillebotis (répétable) — sous la caméra pendant la traversée.
export function floorTexture() {
  const S = 64;
  const { canvas, ctx } = makeCanvas(S, S);
  ctx.fillStyle = PAL.steelDarker;
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = PAL.steelDark;
  for (let y = 4; y < S; y += 16) {
    for (let x = 4; x < S; x += 16) {
      ctx.fillRect(x, y, 10, 10);
    }
  }
  ctx.fillStyle = PAL.steelBase;
  for (let y = 4; y < S; y += 16) {
    for (let x = 4; x < S; x += 16) {
      ctx.fillRect(x, y, 10, 2);
    }
  }
  return toTexture(canvas, { repeat: true });
}

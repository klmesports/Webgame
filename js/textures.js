import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);

function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function getTextureCapForQuality(quality) {
  return quality === 'supersmooth' || quality === 'smooth' ? 256 : 512;
}

export const FOLIAGE_ATLAS_TILES = {
  leafCluster: { col: 0, row: 0, cols: 2, rows: 2 },
  palmFrond: { col: 1, row: 0, cols: 2, rows: 2 },
  bananaLeaf: { col: 0, row: 1, cols: 2, rows: 2 },
  grassBlades: { col: 1, row: 1, cols: 2, rows: 2 },
};

export const PROP_ATLAS_TILES = {
  woodDoor: { col: 0, row: 0, cols: 2, rows: 2 },
  blackboard: { col: 1, row: 0, cols: 2, rows: 2 },
  collegeSign: { col: 0, row: 1, cols: 2, rows: 2 },
  noticeBoard: { col: 1, row: 1, cols: 2, rows: 2 },
};

export function mapGeometryToAtlasTile(geo, tile, pad = 0.015) {
  const uv = geo?.attributes?.uv;
  if (!uv || !tile) return geo;
  const uSpan = 1 / tile.cols;
  const vSpan = 1 / tile.rows;
  const uMin = tile.col * uSpan + pad;
  const vMax = 1 - tile.row * vSpan - pad;
  const vMin = 1 - (tile.row + 1) * vSpan + pad;
  const usableU = uSpan - pad * 2;
  const usableV = vMax - vMin;

  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    uv.setXY(i, uMin + u * usableU, vMin + v * usableV);
  }
  uv.needsUpdate = true;
  return geo;
}

const textureRecipes = new Map();
let cachedBundle = null;
let currentMaxRes = 512;

function renderCanvasWithCap(tex, baseW, baseH, maxRes, aniso, draw) {
  const w = Math.min(baseW, maxRes);
  const h = Math.min(baseH, maxRes);
  const c = tex.image;
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  draw(ctx, w, h);
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
}

function makeCanvasTex(baseW, baseH, draw, options = {}, maxRes = 512) {
  const c = document.createElement('canvas');
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = options.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = options.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (options.repeatX !== undefined && options.repeatY !== undefined) {
    tex.repeat.set(options.repeatX, options.repeatY);
  }
  tex.colorSpace = options.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  const aniso = options.anisotropy ?? 4;
  renderCanvasWithCap(tex, baseW, baseH, maxRes, aniso, draw);
  textureRecipes.set(tex, { baseW, baseH, draw, options });
  return tex;
}

function leafShape(g, x, y, len, ang, color) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-len, 0);
  g.quadraticCurveTo(0, -len * 0.62, len, 0);
  g.quadraticCurveTo(0, len * 0.62, -len, 0);
  g.fill();
  g.restore();
}

export function getTextureBundle(maxAnisotropy = 4, quality = 'balanced') {
  const maxRes = getTextureCapForQuality(quality);
  if (cachedBundle) {
    if (currentMaxRes !== maxRes) {
      updateTextureBundleQuality(quality, maxAnisotropy);
    }
    return cachedBundle;
  }

  currentMaxRes = maxRes;
  const aniso = Math.min(maxRes <= 256 ? 2 : 8, Math.max(1, maxAnisotropy));

  const courtyardAlbedo = makeCanvasTex(
    512,
    512,
    (g, s) => {
      g.fillStyle = '#333634';
      g.fillRect(0, 0, s, s);
      const scale = s / 512;
      for (let i = 0; i < 150; i++) {
        const x = hash2(i, 1) * s;
        const y = hash2(i, 2) * s;
        const r = (18 + hash2(i, 3) * 58) * scale;
        const dark = hash2(i, 4) > 0.4;
        g.fillStyle = dark ? 'rgba(20, 23, 24, 0.38)' : 'rgba(84, 70, 54, 0.28)';
        g.beginPath();
        g.ellipse(x, y, r, r * 0.72, hash2(i, 5) * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      const dots = s <= 256 ? 2200 : 4600;
      for (let i = 0; i < dots; i++) {
        const x = hash2(i, 10) * s;
        const y = hash2(i, 11) * s;
        const shade = Math.floor(26 + hash2(i, 12) * 56);
        g.fillStyle =
          hash2(i, 13) > 0.84 ? 'rgba(98, 66, 42, 0.62)' : `rgba(${shade},${shade},${shade - 2},0.5)`;
        const sz = (1 + hash2(i, 14) * 2.4) * Math.max(0.75, scale);
        g.fillRect(x, y, sz, sz);
      }
      for (let i = 0; i < 240; i++) {
        const x = hash2(i, 20) * s;
        const y = hash2(i, 21) * s;
        g.fillStyle = hash2(i, 22) > 0.45 ? 'rgba(46, 68, 30, 0.55)' : 'rgba(86, 56, 28, 0.62)';
        g.fillRect(x, y, 4 * scale, 2 * scale);
      }
    },
    { srgb: true, repeatX: 16, repeatY: 16, anisotropy: aniso },
    maxRes
  );

  const courtyardRoughness = makeCanvasTex(
    512,
    512,
    (g, s) => {
      g.fillStyle = '#c8c8c8';
      g.fillRect(0, 0, s, s);
      const scale = s / 512;
      for (let i = 0; i < 95; i++) {
        const x = hash2(i, 1) * s;
        const y = hash2(i, 2) * s;
        const r = (22 + hash2(i, 3) * 62) * scale;
        const grad = g.createRadialGradient(x, y, r * 0.15, x, y, r);
        grad.addColorStop(0, '#5a5a5a');
        grad.addColorStop(0.65, '#828282');
        grad.addColorStop(1, 'rgba(200,200,200,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    },
    { srgb: false, repeatX: 16, repeatY: 16, anisotropy: aniso },
    maxRes
  );

  const courtyardBump = makeCanvasTex(
    512,
    512,
    (g, s) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, s, s);
      const dots = s <= 256 ? 2400 : 5000;
      const sz = s <= 256 ? 1.5 : 2.2;
      for (let i = 0; i < dots; i++) {
        const v = Math.floor(70 + hash2(i, 30) * 115);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(hash2(i, 31) * s, hash2(i, 32) * s, sz, sz);
      }
    },
    { srgb: false, repeatX: 16, repeatY: 16, anisotropy: aniso },
    maxRes
  );

  const brickWalkwayAlbedo = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#303622';
      g.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 4;
      const bh = s / rows;
      const bw = s / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * bw + offset;
          const y = r * bh;
          const hue = 12 + hash2(r * 13 + c, 4) * 9;
          const sat = 46 + hash2(r, c + 9) * 18;
          const lit = 21 + hash2(c, r + 15) * 11;
          g.fillStyle = `hsl(${hue}, ${sat}%, ${lit}%)`;
          g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
          g.fillStyle = 'rgba(255,220,195,0.06)';
          g.fillRect(x + 4, y + 4, bw - 10, 4);
        }
      }
    },
    { srgb: true, repeatX: 2, repeatY: 22, anisotropy: aniso },
    maxRes
  );

  const brickWalkwayBump = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#303030';
      g.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 4;
      const bh = s / rows;
      const bw = s / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          g.fillStyle = '#d4d4d4';
          g.fillRect(c * bw + offset + 3, r * bh + 3, bw - 6, bh - 6);
        }
      }
    },
    { srgb: false, repeatX: 2, repeatY: 22, anisotropy: aniso },
    maxRes
  );

  const brickWalkwayRoughness = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#787878';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 45; i++) {
        g.fillStyle = 'rgba(28,28,28,0.45)';
        g.beginPath();
        g.ellipse(hash2(i, 7) * s, hash2(i, 8) * s, s * 0.11, s * 0.07, 0, 0, Math.PI * 2);
        g.fill();
      }
    },
    { srgb: false, repeatX: 2, repeatY: 22, anisotropy: aniso },
    maxRes
  );

  const curbHazardAlbedo = makeCanvasTex(
    256,
    64,
    (g, w, h) => {
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 === 0 ? '#b88e24' : '#212326';
        g.fillRect(i * (w / 4), 0, w / 4, h);
      }
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(0,0,0,0.08)');
      grad.addColorStop(1, 'rgba(26,32,18,0.68)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
    },
    { srgb: true, repeatX: 14, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const wallCreamAlbedo = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#d9ceb6';
      g.fillRect(0, 0, s, s);
      const scale = s / 256;
      for (let i = 0; i < 44; i++) {
        const x = hash2(i, 41) * s;
        const len = (35 + hash2(i, 42) * 115) * scale;
        const grad = g.createLinearGradient(0, 0, 0, len);
        grad.addColorStop(0, 'rgba(54, 58, 44, 0.38)');
        grad.addColorStop(1, 'rgba(54, 58, 44, 0)');
        g.fillStyle = grad;
        g.fillRect(x, 0, (4 + hash2(i, 43) * 8) * scale, len);
      }
      const baseGrad = g.createLinearGradient(0, s * 0.62, 0, s);
      baseGrad.addColorStop(0, 'rgba(42, 50, 32, 0)');
      baseGrad.addColorStop(0.65, 'rgba(46, 54, 32, 0.28)');
      baseGrad.addColorStop(1, 'rgba(38, 42, 26, 0.62)');
      g.fillStyle = baseGrad;
      g.fillRect(0, s * 0.62, s, s * 0.38);

      for (let i = 0; i < 900; i++) {
        g.fillStyle = hash2(i, 45) > 0.5 ? 'rgba(120,110,92,0.16)' : 'rgba(255,250,238,0.14)';
        g.fillRect(hash2(i, 46) * s, hash2(i, 47) * s, 2 * scale, 2 * scale);
      }
    },
    { srgb: true, repeatX: 4, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const wallCreamBump = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 1400; i++) {
        const v = Math.floor(95 + hash2(i, 50) * 65);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(hash2(i, 51) * s, hash2(i, 52) * s, 2, 2);
      }
    },
    { srgb: false, repeatX: 4, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const wallCreamRoughness = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#dadada';
      g.fillRect(0, 0, s, s);
      const dampGrad = g.createLinearGradient(0, s * 0.65, 0, s);
      dampGrad.addColorStop(0, 'rgba(90,90,90,0)');
      dampGrad.addColorStop(1, 'rgba(70,70,70,0.65)');
      g.fillStyle = dampGrad;
      g.fillRect(0, s * 0.65, s, s * 0.35);
    },
    { srgb: false, repeatX: 4, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const wallTerracottaAlbedo = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#923d1e';
      g.fillRect(0, 0, s, s);
      const dampGrad = g.createLinearGradient(0, s * 0.55, 0, s);
      dampGrad.addColorStop(0, 'rgba(35,38,24,0)');
      dampGrad.addColorStop(1, 'rgba(34,40,22,0.55)');
      g.fillStyle = dampGrad;
      g.fillRect(0, s * 0.55, s, s * 0.45);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = hash2(i, 60) > 0.5 ? 'rgba(54,20,8,0.18)' : 'rgba(205,112,68,0.12)';
        g.fillRect(hash2(i, 61) * s, hash2(i, 62) * s, 3, 3);
      }
    },
    { srgb: true, repeatX: 5, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const terracottaRoofAlbedo = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#6c2b17';
      g.fillRect(0, 0, s, s);
      const step = Math.max(12, Math.round((s / 256) * 22));
      for (let y = 0; y < s; y += step) {
        g.fillStyle = 'rgba(22, 10, 5, 0.65)';
        g.fillRect(0, y, s, 3);
        for (let x = 0; x < s; x += step) {
          const tileShade = hash2(x, y);
          g.fillStyle = tileShade > 0.62 ? 'rgba(46, 54, 24, 0.34)' : 'rgba(182, 84, 48, 0.24)';
          g.fillRect(x + 2, y + 3, step * 0.45, step - 4);
          g.fillStyle = 'rgba(18, 6, 3, 0.38)';
          g.fillRect(x + step * 0.55, y + 3, step * 0.2, step - 4);
        }
      }
    },
    { srgb: true, repeatX: 16, repeatY: 7, anisotropy: aniso },
    maxRes
  );

  const terracottaRoofBump = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#686868';
      g.fillRect(0, 0, s, s);
      const step = Math.max(12, Math.round((s / 256) * 22));
      for (let y = 0; y < s; y += step) {
        g.fillStyle = '#202020';
        g.fillRect(0, y, s, 3);
        for (let x = 0; x < s; x += step) {
          g.fillStyle = '#dcdcdc';
          g.fillRect(x + 2, y + 3, step * 0.45, step - 4);
        }
      }
    },
    { srgb: false, repeatX: 16, repeatY: 7, anisotropy: aniso },
    maxRes
  );

  const terracottaRoofRoughness = makeCanvasTex(
    256,
    256,
    (g, s) => {
      g.fillStyle = '#9c9c9c';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = 'rgba(58,58,58,0.38)';
        g.fillRect(hash2(i, 71) * s, hash2(i, 72) * s, s * 0.1, s * 0.05);
      }
    },
    { srgb: false, repeatX: 16, repeatY: 7, anisotropy: aniso },
    maxRes
  );

  const rustedMetalAlbedo = makeCanvasTex(
    128,
    128,
    (g, s) => {
      g.fillStyle = '#4e4844';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = hash2(i, 81) > 0.35 ? 'rgba(136, 68, 32, 0.52)' : 'rgba(65, 72, 78, 0.45)';
        g.beginPath();
        g.arc(hash2(i, 82) * s, hash2(i, 83) * s, 3 + hash2(i, 84) * 10, 0, Math.PI * 2);
        g.fill();
      }
    },
    { srgb: true, repeatX: 3, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const rustedMetalRoughness = makeCanvasTex(
    128,
    128,
    (g, s) => {
      g.fillStyle = '#9a9a9a';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 60; i++) {
        g.fillStyle = 'rgba(45,45,45,0.45)';
        g.fillRect(hash2(i, 85) * s, hash2(i, 86) * s, 14, 14);
      }
    },
    { srgb: false, repeatX: 3, repeatY: 1, anisotropy: aniso },
    maxRes
  );

  const floorTilesAlbedo = makeCanvasTex(
    128,
    128,
    (g, s) => {
      g.fillStyle = '#b9b09f';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = '#7e7668';
      g.lineWidth = 2;
      const step = s / 4;
      for (let i = 0; i <= s; i += step) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, s);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(s, i);
        g.stroke();
      }
    },
    { srgb: true, repeatX: 16, repeatY: 5, anisotropy: aniso },
    maxRes
  );

  const floorTilesRoughness = makeCanvasTex(
    128,
    128,
    (g, s) => {
      g.fillStyle = '#686868';
      g.fillRect(0, 0, s, s);
    },
    { srgb: false, repeatX: 16, repeatY: 5, anisotropy: aniso },
    maxRes
  );

  const woodDoorBump = makeCanvasTex(
    128,
    256,
    (g, w, h) => {
      g.fillStyle = '#909090';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) {
        g.fillStyle = x % 6 === 0 ? '#787878' : '#a8a8a8';
        g.fillRect(x, 0, 2, h);
      }
    },
    { srgb: false, anisotropy: aniso, clamp: true },
    maxRes
  );

  const fabricBump = makeCanvasTex(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(110,110,110,0.45)';
      g.lineWidth = 1;
      for (let i = 0; i < w; i += 4) {
        g.beginPath();
        g.moveTo(i, 0);
        g.lineTo(i, h);
        g.stroke();
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(w, i);
        g.stroke();
      }
      g.strokeStyle = 'rgba(55,55,55,0.45)';
      g.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(i * 22, 0);
        g.quadraticCurveTo(i * 22 + 12, h * 0.5, i * 22 - 8, h);
        g.stroke();
      }
    },
    { srgb: false, repeatX: 2, repeatY: 2, anisotropy: aniso },
    maxRes
  );

  // 2x2 Campus Prop Texture Atlas (woodDoor, blackboard, collegeSign, noticeBoard)
  const propAtlas = makeCanvasTex(
    512,
    512,
    (g, s) => {
      const half = s / 2;

      // Q(0,0): Wood Door
      g.save();
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      g.fillStyle = '#4e2f19';
      g.fillRect(0, 0, half, half);
      g.strokeStyle = '#331c0b';
      g.lineWidth = Math.max(3, half * 0.035);
      g.strokeRect(4, 4, half - 8, half - 8);
      g.strokeRect(half * 0.14, half * 0.09, half * 0.72, half * 0.36);
      g.strokeRect(half * 0.14, half * 0.5, half * 0.72, half * 0.4);
      g.fillStyle = '#d4af37';
      g.beginPath();
      g.arc(half * 0.84, half * 0.52, half * 0.03, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // Q(1,0): Classroom Blackboard
      g.save();
      g.translate(half, 0);
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      g.fillStyle = '#14261d';
      g.fillRect(0, 0, half, half);
      g.strokeStyle = '#6c4220';
      g.lineWidth = Math.max(4, half * 0.04);
      g.strokeRect(0, 0, half, half);
      g.strokeStyle = 'rgba(240,248,255,0.88)';
      g.lineWidth = Math.max(1.2, half * 0.008);
      g.font = `bold ${Math.round(half * 0.068)}px sans-serif`;
      g.fillStyle = '#ffd27a';
      g.fillText('GPTC PUNALUR - S6 ECE', half * 0.07, half * 0.19);
      g.fillStyle = '#ffffff';
      g.font = `${Math.round(half * 0.052)}px monospace`;
      g.fillText('ESP32 -> 3.3V | TX/RX | PWM', half * 0.07, half * 0.32);
      g.strokeRect(half * 0.1, half * 0.42, half * 0.28, half * 0.34);
      g.fillText('ESP32', half * 0.15, half * 0.61);
      g.beginPath();
      g.moveTo(half * 0.38, half * 0.54);
      g.lineTo(half * 0.56, half * 0.54);
      g.moveTo(half * 0.38, half * 0.65);
      g.lineTo(half * 0.56, half * 0.65);
      g.stroke();
      g.strokeRect(half * 0.56, half * 0.42, half * 0.34, half * 0.34);
      g.fillText('RELAY', half * 0.62, half * 0.61);
      g.restore();

      // Q(0,1): College Portico Signboard
      g.save();
      g.translate(0, half);
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      const grad = g.createLinearGradient(0, 0, 0, half);
      grad.addColorStop(0, '#182433');
      grad.addColorStop(1, '#101824');
      g.fillStyle = grad;
      g.fillRect(0, 0, half, half);
      g.strokeStyle = '#738599';
      g.lineWidth = Math.max(2, half * 0.02);
      g.strokeRect(3, 3, half - 6, half - 6);
      g.fillStyle = '#eef3f8';
      g.font = `bold ${Math.round(half * 0.08)}px "Barlow Condensed", sans-serif`;
      g.textAlign = 'center';
      g.fillText('GOVERNMENT POLYTECHNIC', half * 0.5, half * 0.36, half * 0.86);
      g.fillText('COLLEGE, PUNALUR', half * 0.5, half * 0.56, half * 0.86);
      g.fillStyle = '#cbd6e2';
      g.font = `bold ${Math.round(half * 0.062)}px "Rajdhani", sans-serif`;
      g.fillText('DEPT. OF ELECTRONICS', half * 0.5, half * 0.78, half * 0.82);
      g.restore();

      // Q(1,1): Notice / Lab Board
      g.save();
      g.translate(half, half);
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      g.fillStyle = '#f1ede2';
      g.fillRect(0, 0, half, half);
      g.strokeStyle = '#2a3748';
      g.lineWidth = Math.max(2, half * 0.02);
      g.strokeRect(4, 4, half - 8, half - 8);
      g.fillStyle = '#1b2b3e';
      g.font = `bold ${Math.round(half * 0.075)}px sans-serif`;
      g.fillText('ELECTRONICS LAB', half * 0.1, half * 0.28);
      g.fillStyle = '#334155';
      g.font = `${Math.round(half * 0.056)}px monospace`;
      g.fillText('VIVA SAFETY PROTOCOL', half * 0.1, half * 0.48);
      g.fillText('CHECK 3.3V RAIL FIRST', half * 0.1, half * 0.66);
      g.restore();
    },
    { srgb: true, anisotropy: aniso, clamp: true },
    maxRes
  );

  // 2x2 Foliage Texture Atlas (leafCluster, palmFrond, bananaLeaf, grassBlades)
  const foliageAtlas = makeCanvasTex(
    512,
    512,
    (g, s) => {
      const half = s / 2;
      const scale = half / 256;

      // Q(0,0): Leaf Cluster
      g.save();
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      for (let i = 0; i < 88; i++) {
        const a = rnd(0, 6.28);
        const r = Math.sqrt(Math.random()) * half * 0.39;
        leafShape(
          g,
          half * 0.5 + Math.cos(a) * r,
          half * 0.5 + Math.sin(a) * r,
          rnd(14, 25) * scale,
          rnd(0, 6.28),
          `hsl(${rnd(92, 132)}, ${rnd(38, 60)}%, ${rnd(16, 36)}%)`
        );
      }
      g.restore();

      // Q(1,0): Coconut Palm Frond
      g.save();
      g.translate(half, 0);
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      g.strokeStyle = '#47682c';
      g.lineWidth = Math.max(2, 4 * scale);
      g.beginPath();
      g.moveTo(half * 0.04, half * 0.5);
      g.quadraticCurveTo(half * 0.55, half * 0.42, half * 0.96, half * 0.56);
      g.stroke();
      const fStep = Math.max(5, Math.round(9 * scale));
      for (let x = half * 0.07; x < half * 0.94; x += fStep) {
        const len = (Math.sin((x / half) * Math.PI) * 0.36 + 0.06) * half;
        g.fillStyle = `hsl(${rnd(95, 122)}, 44%, ${rnd(20, 34)}%)`;
        g.beginPath();
        g.moveTo(x, half * 0.5);
        g.quadraticCurveTo(x + 6 * scale, half * 0.5 - len * 0.6, x + 11 * scale, half * 0.5 - len);
        g.lineTo(x + 4 * scale, half * 0.5);
        g.fill();
        g.beginPath();
        g.moveTo(x, half * 0.5);
        g.quadraticCurveTo(x + 6 * scale, half * 0.5 + len * 0.6, x + 11 * scale, half * 0.5 + len);
        g.lineTo(x + 4 * scale, half * 0.5);
        g.fill();
      }
      g.restore();

      // Q(0,1): Banana Leaf
      g.save();
      g.translate(0, half);
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      g.fillStyle = '#4f7a2c';
      g.beginPath();
      g.moveTo(half * 0.05, half * 0.5);
      g.quadraticCurveTo(half * 0.45, half * 0.14, half * 0.94, half * 0.48);
      g.quadraticCurveTo(half * 0.45, half * 0.86, half * 0.05, half * 0.5);
      g.fill();
      g.strokeStyle = '#739b43';
      g.lineWidth = Math.max(2, 4 * scale);
      g.beginPath();
      g.moveTo(half * 0.04, half * 0.5);
      g.lineTo(half * 0.92, half * 0.49);
      g.stroke();
      g.strokeStyle = 'rgba(26,48,14,0.35)';
      g.lineWidth = Math.max(1, 2 * scale);
      for (let x = half * 0.14; x < half * 0.88; x += half * 0.08) {
        g.beginPath();
        g.moveTo(x, half * 0.5);
        g.lineTo(x + half * 0.05, half * 0.22);
        g.moveTo(x, half * 0.5);
        g.lineTo(x + half * 0.05, half * 0.78);
        g.stroke();
      }
      g.restore();

      // Q(1,1): Grass Blades
      g.save();
      g.translate(half, half);
      g.beginPath();
      g.rect(0, 0, half, half);
      g.clip();
      for (let i = 0; i < 28; i++) {
        const x = rnd(half * 0.2, half * 0.8);
        g.fillStyle = `hsl(${rnd(82, 118)}, 45%, ${rnd(18, 38)}%)`;
        g.beginPath();
        g.moveTo(x - 4 * scale, half);
        g.quadraticCurveTo(x, half * 0.54, x + rnd(-26, 26) * scale, rnd(half * 0.1, half * 0.54));
        g.lineTo(x + 4 * scale, half);
        g.fill();
      }
      g.restore();
    },
    { srgb: true, anisotropy: aniso, clamp: true },
    maxRes
  );

  const puddleAlpha = makeCanvasTex(
    128,
    128,
    (g, s) => {
      const grad = g.createRadialGradient(s / 2, s / 2, s * 0.14, s / 2, s / 2, s * 0.48);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.65, '#dcdcdc');
      grad.addColorStop(1, '#000000');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    },
    { srgb: false, clamp: true },
    maxRes
  );

  const contactShadow = makeCanvasTex(
    128,
    128,
    (g, s) => {
      const grad = g.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
      grad.addColorStop(0, 'rgba(8,10,12,0.55)');
      grad.addColorStop(0.6, 'rgba(8,10,12,0.22)');
      grad.addColorStop(1, 'rgba(8,10,12,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
    },
    { srgb: false, clamp: true },
    maxRes
  );

  const windowLeafAlbedo = makeCanvasTex(
    128,
    128,
    (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#4f6d82');
      grad.addColorStop(0.55, '#68889e');
      grad.addColorStop(1, '#364d5e');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(210, 232, 245, 0.25)';
      g.beginPath();
      g.moveTo(w * 0.12, h * 0.15);
      g.lineTo(w * 0.52, h * 0.15);
      g.lineTo(w * 0.28, h * 0.85);
      g.lineTo(w * 0.12, h * 0.85);
      g.closePath();
      g.fill();
      g.strokeStyle = '#5d3921';
      g.lineWidth = Math.max(4, w * 0.085);
      g.strokeRect(0, 0, w, h);
      g.fillStyle = '#633e24';
      g.fillRect(0, h * 0.47, w, Math.max(4, h * 0.065));
      g.fillRect(w * 0.47, 0, Math.max(3, w * 0.055), h);
    },
    { clamp: true, srgb: true, anisotropy: aniso },
    maxRes
  );

  cachedBundle = {
    courtyardAlbedo,
    courtyardRoughness,
    courtyardBump,
    brickWalkwayAlbedo,
    brickWalkwayBump,
    brickWalkwayRoughness,
    curbHazardAlbedo,
    wallCreamAlbedo,
    wallCreamBump,
    wallCreamRoughness,
    wallTerracottaAlbedo,
    terracottaRoofAlbedo,
    terracottaRoofBump,
    terracottaRoofRoughness,
    rustedMetalAlbedo,
    rustedMetalRoughness,
    floorTilesAlbedo,
    floorTilesRoughness,
    woodDoorBump,
    fabricBump,
    propAtlas,
    foliageAtlas,
    windowLeafAlbedo,
    puddleAlpha,
    contactShadow,
  };
  return cachedBundle;
}

export function updateTextureBundleQuality(quality, maxAnisotropy = 4) {
  const maxRes = getTextureCapForQuality(quality);
  if (!cachedBundle || currentMaxRes === maxRes) return;
  currentMaxRes = maxRes;
  const aniso = Math.min(maxRes <= 256 ? 2 : 8, Math.max(1, maxAnisotropy));

  Object.values(cachedBundle).forEach((tex) => {
    const recipe = textureRecipes.get(tex);
    if (!tex || !recipe) return;
    tex.dispose();
    renderCanvasWithCap(tex, recipe.baseW, recipe.baseH, maxRes, aniso, recipe.draw);
  });
}

export function disposeTextureBundle() {
  if (!cachedBundle) return;
  Object.values(cachedBundle).forEach((tex) => {
    if (tex && typeof tex.dispose === 'function') {
      tex.dispose();
    }
    textureRecipes.delete(tex);
  });
  cachedBundle = null;
}

export function createMonsoonEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x95a4b0);

  const domeGeo = new THREE.SphereGeometry(20, 16, 12);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `
      varying vec3 vP;
      void main() {
        vec3 d = normalize(vP);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 horizon = vec3(0.58, 0.64, 0.68);
        vec3 cloud = vec3(0.76, 0.80, 0.84);
        vec3 zenith = vec3(0.45, 0.52, 0.58);
        vec3 col = mix(horizon, cloud, smoothstep(0.45, 0.72, h));
        col = mix(col, zenith, smoothstep(0.75, 1.0, h));
        if (d.y < 0.06) {
          col = mix(vec3(0.16, 0.22, 0.14), col, smoothstep(-0.15, 0.06, d.y));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const bldgMat = new THREE.MeshBasicMaterial({ color: 0xc8bfa8 });
  const bldgMesh = new THREE.Mesh(new THREE.BoxGeometry(18, 4.5, 4), bldgMat);
  bldgMesh.position.set(0, 1.8, -10);
  envScene.add(bldgMesh);

  const roofMat = new THREE.MeshBasicMaterial({ color: 0x7e3722 });
  const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(19, 1.6, 4.5), roofMat);
  roofMesh.position.set(0, 4.8, -10);
  envScene.add(roofMesh);

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  domeGeo.dispose();
  domeMat.dispose();
  bldgMesh.geometry.dispose();
  bldgMat.dispose();
  roofMesh.geometry.dispose();
  roofMat.dispose();
  pmrem.dispose();

  return renderTarget.texture;
}

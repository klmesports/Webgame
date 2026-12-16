import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const CAST = [
  ['Shreyas', 2, 0x1f6f8b],
  ['Aliyar', 3, 0x6b4c9a],
  ['Ajayan', 3, 0x3c6e47],
  ['Haris (K Mon)', 4, 0xb5452f],
  ['Sabu', 5, 0x8a6d1d],
  ['Keshu', 5, 0x2d4f8f],
];

export const LOOKS = {
  default: [0xdcd5c5, 0x1d232b, 0xb97a55, 1.0],
  Abin: [0x8e3b46, 0x2f4a6d, 0xc68a62, 1.03],
  'Bibin Raj': [0x5d7290, 0x25364f, 0xa96f4b, 0.98],
  'Muhammed Ishaque': [0x2f6b5a, 0x23262b, 0xc99470, 1.06],
  Akshay: [0xc9a24a, 0x31343c, 0xb07650, 1.0],
  Shreyas: [0x1f6f8b, 0x1a1e24, 0xc18760, 0.98],
  Aliyar: [0x6b4c9a, 0x1a1e24, 0xa66c49, 1.01],
  Ajayan: [0x3c6e47, 0x1a1e24, 0xcf9a74, 1.04],
  'Haris (K Mon)': [0xb5452f, 0x1a1e24, 0xc18760, 0.98],
  Sabu: [0x8a6d1d, 0x1a1e24, 0xa66c49, 1.01],
  Keshu: [0x2d4f8f, 0x1a1e24, 0xcf9a74, 1.04],
};

export const HERO_HAIR_VARIANTS = {
  default: { hairColor: 0x141210, crestScaleY: 1.0, crestOffsetZ: 0.04 },
  Abin: { hairColor: 0x181412, crestScaleY: 1.25, crestOffsetZ: 0.06 },
  'Bibin Raj': { hairColor: 0x121215, crestScaleY: 0.85, crestOffsetZ: 0.02 },
  'Muhammed Ishaque': { hairColor: 0x151210, crestScaleY: 1.35, crestOffsetZ: 0.05 },
  Akshay: { hairColor: 0x1f1914, crestScaleY: 1.05, crestOffsetZ: 0.04 },
  Shreyas: { hairColor: 0x141316, crestScaleY: 1.15, crestOffsetZ: 0.05 },
  Aliyar: { hairColor: 0x101012, crestScaleY: 0.95, crestOffsetZ: 0.03 },
  Ajayan: { hairColor: 0x1c1713, crestScaleY: 1.2, crestOffsetZ: 0.05 },
  'Haris (K Mon)': { hairColor: 0x121010, crestScaleY: 1.3, crestOffsetZ: 0.06 },
  Sabu: { hairColor: 0x1e1b18, crestScaleY: 0.9, crestOffsetZ: 0.02 },
  Keshu: { hairColor: 0x151418, crestScaleY: 1.18, crestOffsetZ: 0.05 },
};

const _tmpMat4 = new THREE.Matrix4();
const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3(1, 1, 1);

function bakeAndMerge(parts) {
  const prepped = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    _tmpPos.set(p.px || 0, p.py || 0, p.pz || 0);
    _tmpEuler.set(p.rx || 0, p.ry || 0, p.rz || 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    g.applyMatrix4(_tmpMat4);
    prepped.push(g);
    if (p.disposeSource) p.geo.dispose();
  }
  const merged = mergeGeometries(prepped, false);
  for (let i = 0; i < prepped.length; i++) prepped[i].dispose();
  if (merged) merged.computeBoundingSphere();
  return merged;
}

const _tmpColor = new THREE.Color();
function bakeAndMergeColored(parts) {
  const prepped = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    _tmpPos.set(p.px || 0, p.py || 0, p.pz || 0);
    _tmpEuler.set(p.rx || 0, p.ry || 0, p.rz || 0);
    _tmpQuat.setFromEuler(_tmpEuler);
    _tmpScale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    g.applyMatrix4(_tmpMat4);

    _tmpColor.setHex(p.color ?? 0xffffff);
    const vCount = g.attributes.position.count;
    const cols = new Float32Array(vCount * 3);
    for (let v = 0; v < vCount; v++) {
      cols[v * 3] = _tmpColor.r;
      cols[v * 3 + 1] = _tmpColor.g;
      cols[v * 3 + 2] = _tmpColor.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    prepped.push(g);
    if (p.disposeSource) p.geo.dispose();
  }
  const merged = mergeGeometries(prepped, false);
  for (let i = 0; i < prepped.length; i++) prepped[i].dispose();
  if (merged) merged.computeBoundingSphere();
  return merged;
}

let geoCache = null;
let sharedMats = null;

function getCharGeometries() {
  if (geoCache) return geoCache;

  const pelvis = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.09),
      new THREE.Vector2(0.14, -0.08),
      new THREE.Vector2(0.185, -0.02),
      new THREE.Vector2(0.188, 0.04),
      new THREE.Vector2(0.175, 0.09),
    ],
    14
  );
  pelvis.scale(1.18, 1.0, 0.78);

  const rawTorso = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.168, -0.03),
      new THREE.Vector2(0.164, 0.08),
      new THREE.Vector2(0.185, 0.22),
      new THREE.Vector2(0.222, 0.39),
      new THREE.Vector2(0.215, 0.51),
      new THREE.Vector2(0.152, 0.58),
      new THREE.Vector2(0.085, 0.6),
    ],
    16
  );
  const torsoShirtMerged = bakeAndMerge([
    { geo: rawTorso, sx: 1.22, sy: 1.0, sz: 0.74, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.044, 0.38, 0.018), px: 0, py: 0.33, pz: 0.16, rx: 0.11, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.088, 0.1, 0.018), px: 0.095, py: 0.39, pz: 0.166, rx: 0.05, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.082, 10, 8), px: -0.22, py: 0.5, pz: 0, sx: 1.02, sy: 0.92, sz: 0.94, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.082, 10, 8), px: 0.22, py: 0.5, pz: 0, sx: 1.02, sy: 0.92, sz: 0.94, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.095, 0.055, 0.03), px: -0.055, py: 0.585, pz: 0.072, rx: 0.32, ry: -0.35, rz: 0.28, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.095, 0.055, 0.03), px: 0.055, py: 0.585, pz: 0.072, rx: 0.32, ry: 0.35, rz: -0.28, disposeSource: true },
    { geo: new THREE.TorusGeometry(0.09, 0.022, 6, 12, Math.PI * 1.25), px: 0, py: 0.585, pz: -0.01, rx: Math.PI / 2, rz: Math.PI * 0.88, disposeSource: true },
  ]);

  const beltMerged = bakeAndMergeColored([
    { geo: new THREE.CylinderGeometry(0.184, 0.188, 0.055, 14), sx: 1.2, sy: 1.0, sz: 0.79, color: 0x22262c, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.065, 0.11, 0.085), px: -0.22, py: -0.02, pz: -0.02, color: 0x22262c, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.065, 0.048, 0.025), px: 0, py: 0, pz: 0.155, color: 0x9aa4ae, disposeSource: true },
  ]);

  const buttonParts = [
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.24, pz: 0.16, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.34, pz: 0.17, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.44, pz: 0.18, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
  ];
  const makeBackpackParts = () => [
    { geo: new THREE.BoxGeometry(0.32, 0.42, 0.16), px: 0, py: 0.33, pz: -0.2, color: 0x26292e, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.15, 0.16, 0.14, 10), px: 0, py: 0.52, pz: -0.19, rz: Math.PI / 2, sx: 0.85, sy: 1.85, sz: 0.9, color: 0x26292e, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.052, 0.38, 0.026), px: -0.145, py: 0.36, pz: 0.168, rx: 0.05, color: 0x26292e, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.052, 0.38, 0.026), px: 0.145, py: 0.36, pz: 0.168, rx: 0.05, color: 0x26292e, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.24, 0.19, 0.05), px: 0, py: 0.24, pz: -0.295, color: 0x1e2228, disposeSource: true },
    { geo: new THREE.TorusGeometry(0.032, 0.008, 6, 8, Math.PI), px: 0, py: 0.59, pz: -0.17, color: 0x1e2228, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.056, 0.032, 0.36), px: -0.145, py: 0.56, pz: 0.022, rx: 0.05, color: 0x1e2228, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.056, 0.032, 0.36), px: 0.145, py: 0.56, pz: 0.022, rx: 0.05, color: 0x1e2228, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.2, 0.018, 0.015), px: 0, py: 0.3, pz: -0.32, color: 0x9aa4ae, disposeSource: true },
  ];
  const makeLanyardParts = () => [
    { geo: new THREE.BoxGeometry(0.016, 0.26, 0.008), px: -0.036, py: 0.47, pz: 0.174, rx: 0.08, rz: -0.24, color: 0x1d4e9e, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.016, 0.26, 0.008), px: 0.036, py: 0.47, pz: 0.174, rx: 0.08, rz: 0.24, color: 0x1d4e9e, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.088, 0.125, 0.014), px: 0, py: 0.305, pz: 0.174, color: 0xf4efe6, disposeSource: true },
  ];

  const upperAccFacultyMerged = bakeAndMergeColored(buttonParts);
  const upperAccStudentMerged = bakeAndMergeColored([
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.24, pz: 0.16, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.34, pz: 0.17, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.44, pz: 0.18, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    ...makeLanyardParts(),
  ]);
  const upperAccFullMerged = bakeAndMergeColored([
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.24, pz: 0.16, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.34, pz: 0.17, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.01, 6), px: 0, py: 0.44, pz: 0.18, rx: Math.PI / 2, color: 0x22262c, disposeSource: true },
    ...makeBackpackParts(),
    ...makeLanyardParts(),
  ]);

  const rawHead = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.158),
      new THREE.Vector2(0.064, -0.148),
      new THREE.Vector2(0.112, -0.105),
      new THREE.Vector2(0.146, -0.03),
      new THREE.Vector2(0.152, 0.045),
      new THREE.Vector2(0.142, 0.115),
      new THREE.Vector2(0.098, 0.155),
      new THREE.Vector2(0.0, 0.172),
    ],
    16
  );
  const headSkinMerged = bakeAndMerge([
    { geo: rawHead, sx: 0.92, sy: 1.02, sz: 1.02, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.064, 0.078, 0.14, 10), px: 0, py: -0.175, pz: 0, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.028, 0.068, 0.042), px: 0, py: -0.01, pz: 0.148, rx: -0.24, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.128, 0.02, 0.026), px: 0, py: 0.045, pz: 0.136, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.034, 8, 6), px: -0.145, py: -0.005, pz: -0.005, sx: 0.42, sy: 1.12, sz: 0.72, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.034, 8, 6), px: 0.145, py: -0.005, pz: -0.005, sx: 0.42, sy: 1.12, sz: 0.72, disposeSource: true },
  ]);

  // Smooth contoured hair cap (covers occiput seamlessly without rear strap seam or forehead gap)
  const hairBaseMerged = bakeAndMerge([
    { geo: new THREE.SphereGeometry(0.158, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), px: 0, py: 0.04, pz: -0.014, rx: -0.18, sx: 0.94, sy: 1.02, sz: 1.02, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.154, 14, 10, Math.PI * 1.02, Math.PI * 0.96, Math.PI * 0.36, Math.PI * 0.42), px: 0, py: 0.014, pz: -0.008, sx: 0.93, sy: 1.01, sz: 1.02, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.018, 0.075, 0.04), px: -0.134, py: 0.008, pz: 0.006, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.018, 0.075, 0.04), px: 0.134, py: 0.008, pz: 0.006, disposeSource: true },
  ]);

  const hairCrest = new THREE.SphereGeometry(0.11, 12, 8);
  hairCrest.scale(1.22, 0.44, 1.38);

  const faceDetailsMerged = bakeAndMergeColored([
    { geo: new THREE.BoxGeometry(0.048, 0.011, 0.014), px: -0.048, py: 0.047, pz: 0.154, rz: 0.08, color: 0x161210, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.048, 0.011, 0.014), px: 0.048, py: 0.047, pz: 0.154, rz: -0.08, color: 0x161210, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.052, 0.008, 0.012), px: 0, py: -0.075, pz: 0.136, color: 0x7b473a, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.016, 6, 6), px: -0.048, py: 0.018, pz: 0.148, sx: 1.15, sy: 0.72, sz: 0.55, color: 0xf4f4f2, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.016, 6, 6), px: 0.048, py: 0.018, pz: 0.148, sx: 1.15, sy: 0.72, sz: 0.55, color: 0xf4f4f2, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.0095, 6, 6), px: -0.048, py: 0.018, pz: 0.154, sx: 1, sy: 1, sz: 0.65, color: 0x161210, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.0095, 6, 6), px: 0.048, py: 0.018, pz: 0.154, sx: 1, sy: 1, sz: 0.65, color: 0x161210, disposeSource: true },
  ]);

  const upperArm = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.058, -0.24),
      new THREE.Vector2(0.064, -0.15),
      new THREE.Vector2(0.072, -0.06),
      new THREE.Vector2(0.068, 0.0),
    ],
    10
  );
  const sleeveCuff = new THREE.TorusGeometry(0.06, 0.012, 6, 12);
  sleeveCuff.rotateX(Math.PI / 2);
  const upperArmMerged = bakeAndMerge([
    { geo: new THREE.SphereGeometry(0.074, 10, 8), disposeSource: true },
    { geo: upperArm, disposeSource: true },
    { geo: sleeveCuff, py: -0.232, disposeSource: true },
  ]);

  const forearm = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.038, -0.24),
      new THREE.Vector2(0.046, -0.14),
      new THREE.Vector2(0.056, -0.04),
      new THREE.Vector2(0.052, 0.0),
    ],
    10
  );
  const buildForearmWithHand = (isLeft) =>
    bakeAndMerge([
      { geo: forearm.clone(), disposeSource: true },
      { geo: new THREE.BoxGeometry(0.042, 0.072, 0.068), py: -0.26, disposeSource: true },
      { geo: new THREE.BoxGeometry(0.036, 0.052, 0.058), px: isLeft ? -0.008 : 0.008, py: -0.312, pz: 0.005, rz: isLeft ? -0.25 : 0.25, disposeSource: true },
      { geo: new THREE.BoxGeometry(0.022, 0.042, 0.022), py: -0.28, pz: 0.04, rx: 0.4, disposeSource: true },
    ]);
  const forearmLeftMerged = buildForearmWithHand(true);
  const forearmRightMerged = buildForearmWithHand(false);
  forearm.dispose();

  const watchFace = new THREE.CylinderGeometry(0.022, 0.022, 0.015, 8);
  watchFace.rotateZ(Math.PI / 2);
  const watchMerged = bakeAndMergeColored([
    { geo: new THREE.CylinderGeometry(0.044, 0.044, 0.024, 10), py: -0.205, color: 0x22262c, disposeSource: true },
    { geo: watchFace, px: 0.042, py: -0.205, pz: 0.008, color: 0x9aa4ae, disposeSource: true },
  ]);

  const rawThigh = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.076, -0.41),
      new THREE.Vector2(0.088, -0.26),
      new THREE.Vector2(0.1, -0.1),
      new THREE.Vector2(0.104, 0.0),
    ],
    10
  );
  const buildThighMerged = (isLeft) =>
    bakeAndMerge([
      { geo: rawThigh.clone(), disposeSource: true },
      { geo: new THREE.BoxGeometry(0.032, 0.145, 0.115), px: isLeft ? 0.09 : -0.09, py: -0.2, pz: 0.01, disposeSource: true },
      { geo: new THREE.SphereGeometry(0.074, 8, 6), py: -0.41, sx: 0.95, sy: 0.85, sz: 1.05, disposeSource: true },
    ]);
  const thighLeftMerged = buildThighMerged(true);
  const thighRightMerged = buildThighMerged(false);
  rawThigh.dispose();

  const shin = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.055, -0.39),
      new THREE.Vector2(0.064, -0.34),
      new THREE.Vector2(0.082, -0.18),
      new THREE.Vector2(0.076, -0.04),
      new THREE.Vector2(0.074, 0.0),
    ],
    10
  );

  const shoeMerged = bakeAndMergeColored([
    { geo: new THREE.BoxGeometry(0.144, 0.036, 0.275), py: -0.032, pz: 0.042, color: 0xd8d6cf, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.132, 0.064, 0.235), py: 0.012, pz: 0.032, color: 0x1e2228, disposeSource: true },
    { geo: new THREE.SphereGeometry(0.064, 8, 6), py: 0.005, pz: 0.132, sx: 1.02, sy: 0.56, sz: 1.15, color: 0x1e2228, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.08, 0.055, 0.035), py: 0.025, pz: -0.075, color: 0x22262c, disposeSource: true },
  ]);

  const contactShadowGeo = new THREE.CircleGeometry(0.48, 12);
  contactShadowGeo.rotateX(-Math.PI / 2);

  // Medium-Detail LOD geometries (10m - 22m, simplified anatomy, no tiny props)
  const medTorsoGeo = new THREE.CylinderGeometry(0.21, 0.17, 0.62, 8);
  medTorsoGeo.scale(1.16, 1, 0.72);
  medTorsoGeo.translate(0, 0.31, 0);
  const medHeadGeo = new THREE.SphereGeometry(0.145, 8, 7);
  const medHairGeo = new THREE.SphereGeometry(0.156, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const medArmGeo = new THREE.CylinderGeometry(0.052, 0.04, 0.54, 6);
  medArmGeo.translate(0, -0.27, 0);
  const medLegGeo = new THREE.CylinderGeometry(0.085, 0.062, 0.85, 6);
  medLegGeo.translate(0, -0.425, 0);

  // Low-Detail LOD geometries (22m+, 1 single vertex-colored draw call for NPCs)
  const lowBodyGeo = new THREE.BoxGeometry(0.44, 0.66, 0.26);
  lowBodyGeo.translate(0, 1.21, 0);
  const lowLegsGeo = new THREE.BoxGeometry(0.36, 0.88, 0.22);
  lowLegsGeo.translate(0, 0.44, 0);
  const lowHeadGeo = new THREE.BoxGeometry(0.24, 0.26, 0.24);
  lowHeadGeo.translate(0, 1.69, 0);

  const wireSpecs = [
    [0xd63636, [[-0.02, 0.022, -0.01], [0.01, 0.065, 0.01], [0.05, 0.028, 0.03]], 0.004],
    [0xe0a82e, [[-0.04, 0.022, -0.04], [0.0, 0.055, -0.05], [0.04, 0.026, 0.02]], 0.0038],
    [0x2a7de1, [[0.01, 0.024, 0.04], [0.05, 0.058, 0.05], [0.08, 0.025, 0.01]], 0.0038],
    [0x191b1f, [[-0.08, 0.012, 0.04], [-0.02, -0.095, 0.06], [0.07, -0.045, 0.05], [0.09, 0.014, 0.03]], 0.0042],
  ];
  const espParts = [
    { geo: new THREE.BoxGeometry(0.24, 0.014, 0.18), color: 0x165e3d, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.14, 0.018, 0.085), px: 0.035, py: 0.015, pz: 0.032, color: 0xebe6dc, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.09, 0.01, 0.052), px: -0.045, py: 0.013, pz: -0.028, color: 0x1a1e24, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.036, 0.011, 0.038), px: -0.064, py: 0.022, pz: -0.028, color: 0xc2cad1, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.011, 0.011, 0.026, 8), px: 0.06, py: 0.022, pz: -0.036, color: 0x1e5ea8, disposeSource: true },
    { geo: new THREE.CylinderGeometry(0.011, 0.011, 0.026, 8), px: 0.088, py: 0.022, pz: -0.036, color: 0x1e5ea8, disposeSource: true },
  ];
  wireSpecs.forEach(([color, pts, radius]) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    espParts.push({ geo: new THREE.TubeGeometry(curve, 10, radius, 5, false), color, disposeSource: true });
  });
  const espBoardMerged = bakeAndMergeColored(espParts);
  const espLedGeo = new THREE.SphereGeometry(0.008, 6, 6);

  const umbrellaShaftGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6);
  umbrellaShaftGeo.translate(0, 0.46, 0);
  const umbrellaCanopyGeo = new THREE.ConeGeometry(0.58, 0.22, 10, 1, true);
  umbrellaCanopyGeo.translate(0, 0.85, 0);

  geoCache = {
    pelvis,
    torsoShirtMerged,
    beltMerged,
    upperAccFacultyMerged,
    upperAccStudentMerged,
    upperAccFullMerged,
    headSkinMerged,
    hairBaseMerged,
    hairCrest,
    faceDetailsMerged,
    upperArmMerged,
    forearmLeftMerged,
    forearmRightMerged,
    watchMerged,
    thighLeftMerged,
    thighRightMerged,
    shin,
    shoeMerged,
    contactShadowGeo,
    medTorsoGeo,
    medHeadGeo,
    medHairGeo,
    medArmGeo,
    medLegGeo,
    lowBodyGeo,
    lowLegsGeo,
    lowHeadGeo,
    espBoardMerged,
    espLedGeo,
    umbrellaShaftGeo,
    umbrellaCanopyGeo,
  };
  return geoCache;
}

function getSharedCharMaterials(textures) {
  if (sharedMats) return sharedMats;
  sharedMats = {
    shoeUpper: new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.52, metalness: 0.08 }),
    shoeSole: new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.78, metalness: 0.02 }),
    gear: new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.6, metalness: 0.18 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.25, metalness: 0.85 }),
    pack: new THREE.MeshStandardMaterial({
      color: 0x26292e,
      roughness: 0.82,
      metalness: 0.06,
      bumpMap: textures.fabricBump,
      bumpScale: 0.02,
    }),
    lanyard: new THREE.MeshStandardMaterial({ color: 0x1d4e9e, roughness: 0.65 }),
    idCard: new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.35 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x7b473a, roughness: 0.7 }),
    sclera: new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.35 }),
    iris: new THREE.MeshBasicMaterial({ color: 0x161210 }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
    umbrellaShaft: new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.35, metalness: 0.7 }),
    umbrellaCanopy: new THREE.MeshStandardMaterial({
      color: 0x1a1e24,
      roughness: 0.3,
      metalness: 0.1,
      side: THREE.DoubleSide,
    }),
    vertexProp: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.14 }),
    espLed: new THREE.MeshStandardMaterial({
      color: 0x2ec4b6,
      emissive: 0x2ec4b6,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    }),
    coneMat: new THREE.MeshBasicMaterial({
      color: 0xe63946,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  };
  return sharedMats;
}

function createNameSprite(text, bgColor = 'rgba(14,18,24,0.88)', textColor = '#ffd27a') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 10, 240, 44, 8);
  ctx.fill();
  ctx.strokeStyle = textColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.font = 'bold 18px "Rajdhani", "Noto Sans Malayalam", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 128, 39);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(2.15, 0.42, 1);
  sprite.position.y = 2.42;
  sprite.frustumCulled = true;
  return sprite;
}

function buildESP32BreadboardProp(geos, mats) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geos.espBoardMerged, mats.vertexProp));
  const led = new THREE.Mesh(geos.espLedGeo, mats.espLed);
  led.position.set(-0.01, 0.021, -0.028);
  group.add(led);
  return group;
}

function buildUmbrellaProp(geos, mats) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geos.umbrellaShaftGeo, mats.umbrellaShaft));
  const canopy = new THREE.Mesh(geos.umbrellaCanopyGeo, mats.umbrellaCanopy);
  canopy.castShadow = true;
  group.add(canopy);
  return group;
}

export function createHumanCharacter(scene, options) {
  const {
    shirtColor,
    pantColor,
    skinColor = 0xb97a55,
    hairColor = 0x141210,
    label = '',
    isFaculty = false,
    hasBackpack = false,
    hasESP32 = false,
    hasUmbrella = false,
    textures,
  } = options;

  const geos = getCharGeometries();
  const mats = getSharedCharMaterials(textures);

  const root = new THREE.Group();
  root.frustumCulled = true;

  const lod = new THREE.LOD();
  lod.frustumCulled = true;
  lod.autoUpdate = true;
  root.add(lod);

  const highGroup = new THREE.Group();
  const medGroup = new THREE.Group();
  const lowGroup = new THREE.Group();

  const matShirt = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.78,
    metalness: 0.02,
    bumpMap: textures.fabricBump,
    bumpScale: 0.016,
  });
  const matPant = new THREE.MeshStandardMaterial({
    color: pantColor,
    roughness: 0.86,
    metalness: 0.02,
    bumpMap: textures.fabricBump,
    bumpScale: 0.014,
  });
  const matSkin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56, metalness: 0.02 });
  const matHair = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.68, metalness: 0.08 });

  const contactShadow = new THREE.Mesh(geos.contactShadowGeo, mats.contactShadow);
  contactShadow.position.y = 0.035;
  highGroup.add(contactShadow);

  // --- LOD 0 (0m - 8m): High Detail Sculpted BGMI Character ---
  const pelvis = new THREE.Mesh(geos.pelvis, matPant);
  pelvis.position.y = 0.87;
  pelvis.castShadow = true;
  highGroup.add(pelvis);

  const belt = new THREE.Group();
  belt.position.y = 0.935;
  belt.add(new THREE.Mesh(geos.beltMerged, mats.vertexProp));
  highGroup.add(belt);

  const upperBody = new THREE.Group();
  upperBody.position.y = 0.89;
  highGroup.add(upperBody);

  const torso = new THREE.Mesh(geos.torsoShirtMerged, matShirt);
  torso.castShadow = true;
  upperBody.add(torso);

  const accGeo = isFaculty
    ? geos.upperAccFacultyMerged
    : hasBackpack
      ? geos.upperAccFullMerged
      : geos.upperAccStudentMerged;
  const upperAccMesh = new THREE.Mesh(accGeo, mats.vertexProp);
  if (hasBackpack) upperAccMesh.castShadow = true;
  upperBody.add(upperAccMesh);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.83;

  const head = new THREE.Mesh(geos.headSkinMerged, matSkin);
  head.castShadow = true;
  headGroup.add(head);

  const hairGroup = new THREE.Group();
  const hairBase = new THREE.Mesh(geos.hairBaseMerged, matHair);
  const hairCrest = new THREE.Mesh(geos.hairCrest, matHair);
  hairCrest.position.set(0, 0.132, 0.02);
  hairCrest.rotation.x = -0.08;
  hairGroup.add(hairBase, hairCrest);
  headGroup.add(hairGroup);

  headGroup.add(new THREE.Mesh(geos.faceDetailsMerged, mats.vertexProp));
  upperBody.add(headGroup);

  function buildArm(sideX, isLeft) {
    const armGroup = new THREE.Group();
    armGroup.position.set(sideX, 0.5, 0);

    const upper = new THREE.Mesh(geos.upperArmMerged, matShirt);
    upper.castShadow = true;
    armGroup.add(upper);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.y = -0.245;
    armGroup.add(elbowGroup);

    const fore = new THREE.Mesh(isLeft ? geos.forearmLeftMerged : geos.forearmRightMerged, matSkin);
    fore.castShadow = true;
    elbowGroup.add(fore);

    if (isLeft) {
      elbowGroup.add(new THREE.Mesh(geos.watchMerged, mats.vertexProp));
    }

    upperBody.add(armGroup);
    armGroup.elbow = elbowGroup;
    return armGroup;
  }

  const leftArm = buildArm(0.268, true);
  const rightArm = buildArm(-0.268, false);

  let esp32Group = null;
  if (hasESP32 && rightArm.elbow) {
    esp32Group = buildESP32BreadboardProp(geos, mats);
    esp32Group.position.set(-0.04, -0.26, 0.12);
    esp32Group.rotation.set(0.35, -0.3, 0.18);
    rightArm.elbow.add(esp32Group);
  }

  let umbrellaGroup = null;
  if (hasUmbrella && rightArm.elbow) {
    umbrellaGroup = buildUmbrellaProp(geos, mats);
    umbrellaGroup.position.set(0, -0.26, 0.04);
    umbrellaGroup.rotation.x = 0.22;
    rightArm.elbow.add(umbrellaGroup);
  }

  function buildLeg(sideX, isLeft) {
    const legGroup = new THREE.Group();
    legGroup.position.set(sideX, 0.88, 0);

    const thighMesh = new THREE.Mesh(isLeft ? geos.thighLeftMerged : geos.thighRightMerged, matPant);
    thighMesh.castShadow = true;
    legGroup.add(thighMesh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.y = -0.41;
    legGroup.add(kneeGroup);

    const shinMesh = new THREE.Mesh(geos.shin, matPant);
    shinMesh.castShadow = true;

    const shoeMesh = new THREE.Mesh(geos.shoeMerged, mats.vertexProp);
    shoeMesh.position.y = -0.42;
    shoeMesh.castShadow = true;

    kneeGroup.add(shinMesh, shoeMesh);
    root.add(legGroup);
    legGroup.knee = kneeGroup;
    return legGroup;
  }

  const leftLeg = buildLeg(0.125, true);
  const rightLeg = buildLeg(-0.125, false);

  // Move leg roots under highGroup so LOD 0 toggles the whole detailed rig
  root.remove(leftLeg);
  root.remove(rightLeg);
  highGroup.add(leftLeg, rightLeg);

  // --- LOD 1 (8m - 16m): Medium Detail Simplified Limbs & Torso ---
  const medUpperBody = new THREE.Group();
  medUpperBody.position.y = 0.89;
  if (isFaculty) {
    const medFacBodyGeo = bakeAndMergeColored([
      { geo: geos.medTorsoGeo, color: shirtColor },
      { geo: geos.medHeadGeo, py: 0.83, color: skinColor },
      { geo: geos.medHairGeo, py: 0.85, pz: -0.01, color: hairColor },
    ]);
    const medFacBody = new THREE.Mesh(medFacBodyGeo, mats.vertexProp);
    medFacBody.castShadow = true;
    medUpperBody.add(medFacBody);
  } else {
    const medTorso = new THREE.Mesh(geos.medTorsoGeo, matShirt);
    medTorso.castShadow = true;
    const medHead = new THREE.Mesh(geos.medHeadGeo, matSkin);
    medHead.position.y = 0.83;
    const medHair = new THREE.Mesh(geos.medHairGeo, matHair);
    medHair.position.set(0, 0.02, -0.01);
    medHead.add(medHair);
    medUpperBody.add(medTorso, medHead);
  }
  const medLeftArm = new THREE.Mesh(geos.medArmGeo, matShirt);
  medLeftArm.position.set(0.268, 0.52, 0);
  const medRightArm = new THREE.Mesh(geos.medArmGeo, matShirt);
  medRightArm.position.set(-0.268, 0.52, 0);
  medUpperBody.add(medLeftArm, medRightArm);
  if (hasUmbrella) {
    const medUmb = new THREE.Mesh(geos.umbrellaCanopyGeo, mats.umbrellaCanopy);
    medUmb.position.set(0, -0.15, 0.12);
    medRightArm.add(medUmb);
  }
  const medLeftLeg = new THREE.Mesh(geos.medLegGeo, matPant);
  medLeftLeg.position.set(0.125, 0.88, 0);
  const medRightLeg = new THREE.Mesh(geos.medLegGeo, matPant);
  medRightLeg.position.set(-0.125, 0.88, 0);
  medGroup.add(medUpperBody, medLeftLeg, medRightLeg);

  // --- LOD 2 (22m+): 1-draw-call Ultra Low-Poly Proxy ---
  const lowProxyGeo = bakeAndMergeColored([
    { geo: geos.lowBodyGeo, color: shirtColor },
    { geo: geos.lowLegsGeo, color: pantColor },
    { geo: geos.lowHeadGeo, color: skinColor },
  ]);
  lowGroup.add(new THREE.Mesh(lowProxyGeo, mats.vertexProp));

  lod.addLevel(highGroup, 0);
  lod.addLevel(medGroup, 8);
  lod.addLevel(lowGroup, 16);

  // Enforce frustumCulled = true across every mesh & sub-group
  root.traverse((obj) => {
    obj.frustumCulled = true;
  });

  let tagSprite = null;
  if (label) {
    tagSprite = createNameSprite(
      label,
      isFaculty ? 'rgba(110,24,24,0.88)' : 'rgba(14,18,24,0.86)',
      isFaculty ? '#ffffff' : '#ffd27a'
    );
    root.add(tagSprite);
  }

  scene.add(root);
  return {
    root,
    lod,
    highGroup,
    medGroup,
    lowGroup,
    pelvis,
    belt,
    upperBody,
    torso,
    head: headGroup,
    hairGroup,
    hairCrest,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    medUpperBody,
    medLeftArm,
    medRightArm,
    medLeftLeg,
    medRightLeg,
    tagSprite,
    umbrellaGroup,
    esp32Group,
    matShirt,
    matPant,
    matSkin,
    matHair,
  };
}

export function createCampusCastAndPatrols(scene, textures) {
  const mats = getSharedCharMaterials(textures);

  const playerChar = createHumanCharacter(scene, {
    shirtColor: 0xdcd5c5,
    pantColor: 0x1d232b,
    label: '',
    isFaculty: false,
    hasBackpack: true,
    hasESP32: true,
    textures,
  });
  playerChar.root.position.set(0, 0, 14);
  playerChar.root.rotation.y = Math.PI;

  const ghostChar = createHumanCharacter(scene, {
    shirtColor: 0x2ec4b6,
    pantColor: 0x2ec4b6,
    label: 'TOP 1 GHOST',
    isFaculty: false,
    textures,
  });
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x2ec4b6, transparent: true, opacity: 0.35 });
  ghostChar.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.material = ghostMat;
  });
  ghostChar.root.visible = false;

  const squadNPCs = [];
  const friendsData = [
    { name: 'Abin', x: -1.6, z: -7.2 },
    { name: 'Bibin Raj', x: -0.6, z: -7.4 },
    { name: 'Muhammed Ishaque', x: 22.5, z: 12.5 },
    { name: 'Akshay', x: -18.5, z: 4.5 },
  ];
  friendsData.forEach((f, idx) => {
    const look = LOOKS[f.name] || LOOKS.default;
    const npc = createHumanCharacter(scene, {
      shirtColor: look[0],
      pantColor: look[1],
      skinColor: look[2],
      label: f.name,
      hasBackpack: idx === 0,
      textures,
    });
    npc.root.position.set(f.x, 0, f.z);
    if (idx === 0) npc.root.rotation.y = 1.2;
    if (idx === 1) npc.root.rotation.y = -1.2;
    squadNPCs.push({ ...npc, name: f.name, homeX: f.x, homeZ: f.z, busyTimer: 0 });
  });

  const rafeekSirNPC = createHumanCharacter(scene, {
    shirtColor: 0x2b4c7e,
    pantColor: 0x14171c,
    label: 'Rafeek Sirajudeen',
    isFaculty: true,
    textures,
  });
  rafeekSirNPC.root.position.set(-2.0, 0.3, -20.5);

  const facultyNPCs = [];
  const patrolList = [
    { name: 'Bini B Tr', x1: -12, z1: -15.2, x2: 12, z2: -15.2, y: 4.4, speed: 2.6, range: 9.5, umbrella: false },
    { name: 'Jayan P Vijayam', x1: -14, z1: -4.8, x2: 14, z2: -4.8, y: 0, speed: 2.3, range: 8.5, umbrella: true },
    { name: 'Lijo', x1: 23, z1: -8, x2: 23, z2: 10, y: 0, speed: 2.2, range: 8.0, umbrella: true },
    { name: 'Namya', x1: -19, z1: -10, x2: -19, z2: 8, y: 0, speed: 2.1, range: 8.0, umbrella: false },
    { name: 'Viswajith S', x1: -10, z1: 16, x2: 14, z2: 16, y: 0, speed: 2.5, range: 9.0, umbrella: true },
  ];

  // Shared sight cone geometry per radius key
  const coneGeos = new Map();
  patrolList.forEach((p) => {
    const npc = createHumanCharacter(scene, {
      shirtColor: 0x9aa4ae,
      pantColor: 0x1c1e22,
      label: p.name,
      isFaculty: true,
      hasUmbrella: p.umbrella,
      textures,
    });
    npc.root.position.set(p.x1, p.y, p.z1);
    if (p.umbrella && npc.rightArm) {
      npc.rightArm.rotation.x = -0.75;
      if (npc.rightArm.elbow) npc.rightArm.elbow.rotation.x = -0.35;
      npc.medRightArm.rotation.x = -0.95;
    }

    if (!coneGeos.has(p.range)) {
      coneGeos.set(p.range, new THREE.RingGeometry(0.4, p.range, 16, 1, -Math.PI / 6, Math.PI / 3));
    }
    const cone = new THREE.Mesh(coneGeos.get(p.range), mats.coneMat);
    cone.rotation.x = -Math.PI / 2;
    cone.rotation.z = -Math.PI / 2;
    cone.position.y = 0.06;
    cone.frustumCulled = true;
    npc.root.add(cone);

    facultyNPCs.push({
      ...npc,
      ...p,
      cone,
      baseSpeed: p.speed,
      targetEnd: true,
      distractedTimer: 0,
    });
  });

  const castNPCs = {};
  CAST.forEach(([name, , color], i) => {
    const npc = createHumanCharacter(scene, {
      shirtColor: color,
      pantColor: 0x1a1e24,
      label: name,
      hasBackpack: true,
      textures,
    });
    npc.root.position.set(-7 + i * 2.8, 0, -3);
    npc.root.visible = false;
    castNPCs[name] = npc;
  });

  const beaconGeo = new THREE.CylinderGeometry(0.68, 0.68, 3.2, 16, 1, true);
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const missionBeacon = new THREE.Mesh(beaconGeo, beaconMat);
  missionBeacon.frustumCulled = true;
  scene.add(missionBeacon);

  return {
    playerChar,
    ghostChar,
    squadNPCs,
    rafeekSirNPC,
    facultyNPCs,
    castNPCs,
    missionBeacon,
  };
}

export function applyHeroLook(name, playerChar, squadNPCs, castNPCs) {
  const paint = (ch, spec, hairKey) => {
    if (!ch || !spec) return;
    ch.matShirt.color.setHex(spec[0]);
    ch.matPant.color.setHex(spec[1]);
    ch.matSkin.color.setHex(spec[2]);
    ch.hairGroup.scale.set(0.93 * spec[3], 1.07 * spec[3], 1.0 * spec[3]);
    const hv = HERO_HAIR_VARIANTS[hairKey] || HERO_HAIR_VARIANTS.default;
    ch.matHair.color.setHex(hv.hairColor);
    ch.hairCrest.scale.y = hv.crestScaleY;
    ch.hairCrest.position.z = hv.crestOffsetZ;
  };
  const slot = (k) => squadNPCs.find((s) => s.name === k) || castNPCs[k];
  Object.keys(LOOKS).forEach((k) => {
    paint(k === 'default' ? playerChar : slot(k), LOOKS[k], k);
  });
  if (name !== 'default' && LOOKS[name]) {
    paint(playerChar, LOOKS[name], name);
    paint(slot(name), LOOKS.default, 'default');
  }
}

export function updateLobbyCharacterPose(playerChar, now) {
  const t = now * 0.001;
  const breath = Math.sin(t * 2.1);
  playerChar.root.visible = true;
  playerChar.root.position.set(0, 0, 6.5);
  playerChar.root.rotation.y = 0.15;
  playerChar.pelvis.position.y = 0.87;
  playerChar.belt.position.y = 0.935;
  playerChar.upperBody.position.y = 0.89 + breath * 0.012;
  playerChar.upperBody.rotation.set(0.02 + breath * 0.015, 0, 0);
  playerChar.head.rotation.set(-0.02, Math.sin(t * 0.9) * 0.14, 0);
  playerChar.leftLeg.position.y = 0.88;
  playerChar.rightLeg.position.y = 0.88;
  playerChar.leftLeg.rotation.set(0.03, 0, -0.04);
  playerChar.rightLeg.rotation.set(-0.03, 0, 0.04);
  if (playerChar.leftLeg.knee) playerChar.leftLeg.knee.rotation.x = 0.04;
  if (playerChar.rightLeg.knee) playerChar.rightLeg.knee.rotation.x = 0.04;
  playerChar.leftArm.rotation.set(0.05, 0, 0.08 + breath * 0.015);
  if (playerChar.leftArm.elbow) playerChar.leftArm.elbow.rotation.x = -0.24;
  playerChar.rightArm.rotation.set(-0.42, 0, -0.2);
  if (playerChar.rightArm.elbow) playerChar.rightArm.elbow.rotation.x = -0.92;
}

export function updatePlayerLocomotion(playerChar, playerState, hSpeed, inputMag, moveRight, speedBoostTimer, now) {
  playerChar.root.position.set(playerState.x, playerState.y, playerState.z);
  if (inputMag > 0.08) {
    playerState.yaw = Math.atan2(playerState.vx, playerState.vz);
  }
  playerChar.root.rotation.y = playerState.yaw;

  const speedRatio = Math.min(1.2, hSpeed / 6.5);
  const inAir = !playerState.isGrounded;
  const targetHipY = playerState.isCrouching
    ? 0.62
    : inAir
      ? 0.94
      : 0.88 - Math.abs(Math.sin(now * 0.026)) * 0.035 * speedRatio;
  const targetTorsoLean = playerState.isCrouching ? 0.42 : inAir ? 0.22 : 0.14 * speedRatio;
  const targetHeadPitch = playerState.isCrouching ? -0.35 : -0.06 * speedRatio;
  const targetRoll = -moveRight * 0.08 * speedRatio;

  playerChar.upperBody.position.y += (targetHipY - 0.02 - playerChar.upperBody.position.y) * 0.28;
  playerChar.upperBody.rotation.x += (targetTorsoLean - playerChar.upperBody.rotation.x) * 0.25;
  playerChar.upperBody.rotation.z += (targetRoll - playerChar.upperBody.rotation.z) * 0.22;
  playerChar.head.rotation.x += (targetHeadPitch - playerChar.head.rotation.x) * 0.25;
  playerChar.pelvis.position.y = targetHipY;
  playerChar.belt.position.y = targetHipY + 0.06;

  const strideFreq = speedBoostTimer > 0 ? 0.018 : 0.0145;
  const swing =
    !inAir && inputMag > 0.08
      ? Math.sin(now * strideFreq) * (playerState.isCrouching ? 0.44 : 0.72) * speedRatio
      : 0;
  const crouchThighAngle = playerState.isCrouching ? -0.72 : inAir ? -0.45 : 0.0;
  const crouchKneeAngle = playerState.isCrouching ? 1.32 : inAir ? 0.85 : 0.0;

  playerChar.leftLeg.position.y = targetHipY;
  playerChar.rightLeg.position.y = targetHipY;
  playerChar.leftLeg.rotation.x = crouchThighAngle + swing;
  playerChar.rightLeg.rotation.x = crouchThighAngle - swing;
  if (playerChar.leftLeg.knee) playerChar.leftLeg.knee.rotation.x = crouchKneeAngle + Math.max(0, -swing * 0.75);
  if (playerChar.rightLeg.knee) playerChar.rightLeg.knee.rotation.x = crouchKneeAngle + Math.max(0, swing * 0.75);

  const idleBreath = hSpeed < 0.25 && !playerState.isCrouching ? Math.sin(now * 0.0024) : 0;
  playerChar.upperBody.position.y += idleBreath * 0.008;
  const armBasePitch = playerState.isCrouching ? -0.55 : inAir ? -0.6 : -0.22 * speedRatio + idleBreath * 0.03;
  playerChar.leftArm.rotation.x = armBasePitch - swing * 0.82;
  playerChar.leftArm.rotation.z = 0.06;
  if (playerChar.leftArm.elbow) {
    playerChar.leftArm.elbow.rotation.x = playerState.isCrouching ? -0.65 : speedRatio > 0.1 ? -0.65 : -0.22;
  }
  playerChar.rightArm.rotation.z = -0.24;
  playerChar.rightArm.rotation.x = -0.45 + swing * 0.14 + idleBreath * 0.025;
  if (playerChar.rightArm.elbow) playerChar.rightArm.elbow.rotation.x = -0.95;
}

// Zero-allocation segment-AABB wall occlusion check (returns true if any wall blocks ray from A to B)
export function isOccludedByWall(ax, ay, az, bx, by, bz, occluders) {
  if (!occluders || occluders.length === 0) return false;
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  for (let i = 0; i < occluders.length; i++) {
    const b = occluders[i];
    let tmin = 0.02;
    let tmax = 0.98;

    if (Math.abs(dx) < 1e-6) {
      if (ax < b.minX || ax > b.maxX) continue;
    } else {
      const invD = 1 / dx;
      let t1 = (b.minX - ax) * invD;
      let t2 = (b.maxX - ax) * invD;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    if (Math.abs(dy) < 1e-6) {
      if (ay < b.minY || ay > b.maxY) continue;
    } else {
      const invD = 1 / dy;
      let t1 = (b.minY - ay) * invD;
      let t2 = (b.maxY - ay) * invD;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    if (Math.abs(dz) < 1e-6) {
      if (az < b.minZ || az > b.maxZ) continue;
    } else {
      const invD = 1 / dz;
      let t1 = (b.minZ - az) * invD;
      let t2 = (b.maxZ - az) * invD;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) continue;
    }

    if (tmin <= tmax) return true;
  }
  return false;
}

function shouldUpdateNpcAnimation(npc, camPos, occluders, frameCounter, slotIdx) {
  const nx = npc.root.position.x;
  const ny = npc.root.position.y + 1.25;
  const nz = npc.root.position.z;
  const dx = nx - camPos.x;
  const dy = ny - camPos.y;
  const dz = nz - camPos.z;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (npc.tagSprite) {
    npc.tagSprite.visible = distSq < 324; // 18m
  }

  // Freeze skeletal/limb updates beyond 35m or behind solid campus walls
  if (distSq > 1225 || isOccludedByWall(camPos.x, camPos.y, camPos.z, nx, ny, nz, occluders)) {
    return -1;
  }
  // 15m - 30m+: throttle animation updates to 20Hz (every 3rd frame)
  if (distSq > 225) {
    return (frameCounter + slotIdx) % 3 === 0 ? 1 : -1;
  }
  // 0m - 15m: full 60Hz updates
  return 0;
}

export function updateSquadAndRafeek(
  squadNPCs,
  rafeekSirNPC,
  world,
  chapterIdx,
  getFloorHeightAt,
  dt,
  now,
  camera = null,
  frameCounter = 0
) {
  const camPos = camera ? camera.position : null;
  const occluders = world ? world.occluders : null;

  for (let i = 0; i < squadNPCs.length; i++) {
    const sq = squadNPCs[i];
    if (camPos && sq.lod) sq.lod.update(camera);
    const tier = camPos ? shouldUpdateNpcAnimation(sq, camPos, occluders, frameCounter, i) : 0;
    if (tier < 0) continue;

    const phase = now * 0.002 + i * 1.3;
    const bob = Math.sin(phase) * 0.01;
    if (!sq.lod || sq.lod.getCurrentLevel() === 0) {
      sq.upperBody.position.y = 0.89 + bob;
      sq.head.rotation.y = Math.sin(phase * 0.45) * 0.14;
      if (sq.leftArm.elbow) sq.leftArm.elbow.rotation.x = -0.22;
      if (sq.rightArm.elbow) sq.rightArm.elbow.rotation.x = -0.26;
    } else if (sq.lod.getCurrentLevel() === 1) {
      sq.medUpperBody.position.y = 0.89 + bob;
    }
  }

  if (camPos && occluders) {
    const rp = rafeekSirNPC.root.position;
    const rOccluded = isOccludedByWall(camPos.x, camPos.y, camPos.z, rp.x, rp.y + 1.25, rp.z, occluders);
    rafeekSirNPC.root.visible = !rOccluded;
  }
  if (camPos && rafeekSirNPC.lod && rafeekSirNPC.root.visible) rafeekSirNPC.lod.update(camera);

  if (chapterIdx >= 11 && chapterIdx <= 13) {
    const rx = rafeekSirNPC.root.position.x;
    const rz = rafeekSirNPC.root.position.z;
    let destX = -25.5;
    let destZ = 15.5;
    if (rz < -15.2 && rx > -18.0) {
      destX = -18.5;
      destZ = -15.0;
    } else if (rx > -23.5 && rz < 7.5) {
      destX = -25.5;
      destZ = 8.2;
    }
    const rdx = destX - rx;
    const rdz = destZ - rz;
    const rdist = Math.hypot(rdx, rdz);
    if (rdist > 0.6) {
      rafeekSirNPC.root.position.x += (rdx / rdist) * 4.6 * dt;
      rafeekSirNPC.root.position.z += (rdz / rdist) * 4.6 * dt;
      rafeekSirNPC.root.position.y = getFloorHeightAt(
        rafeekSirNPC.root.position.x,
        rafeekSirNPC.root.position.z,
        rafeekSirNPC.root.position.y
      );
      rafeekSirNPC.root.rotation.y = Math.atan2(rdx, rdz);

      const animTier = camPos ? shouldUpdateNpcAnimation(rafeekSirNPC, camPos, occluders, frameCounter, 7) : 0;
      if (animTier >= 0) {
        const rSwing = Math.sin(now * 0.012) * 0.52;
        if (!rafeekSirNPC.lod || rafeekSirNPC.lod.getCurrentLevel() === 0) {
          rafeekSirNPC.leftLeg.rotation.x = rSwing;
          rafeekSirNPC.rightLeg.rotation.x = -rSwing;
          if (rafeekSirNPC.leftLeg.knee) rafeekSirNPC.leftLeg.knee.rotation.x = Math.max(0, -rSwing * 0.6);
          if (rafeekSirNPC.rightLeg.knee) rafeekSirNPC.rightLeg.knee.rotation.x = Math.max(0, rSwing * 0.6);
          rafeekSirNPC.leftArm.rotation.x = -rSwing * 0.65;
          rafeekSirNPC.rightArm.rotation.x = rSwing * 0.65;
        } else if (rafeekSirNPC.lod.getCurrentLevel() === 1) {
          rafeekSirNPC.medLeftLeg.rotation.x = rSwing;
          rafeekSirNPC.medRightLeg.rotation.x = -rSwing;
          rafeekSirNPC.medLeftArm.rotation.x = -rSwing * 0.65;
          rafeekSirNPC.medRightArm.rotation.x = rSwing * 0.65;
        }
      }

      if (
        Math.hypot(rafeekSirNPC.root.position.x + 25.5, rafeekSirNPC.root.position.z - 10.0) < 2.2 &&
        world.labEntranceDoor &&
        !world.labEntranceDoor.open
      ) {
        world.labEntranceDoor.open = true;
        world.labEntranceDoor.target = world.labEntranceDoor.openAngle;
      }
    }
  }
}

export function updateFacultyPatrols(
  facultyNPCs,
  playerState,
  cctvDisabledTimer,
  dt,
  now,
  camera = null,
  occluders = null,
  frameCounter = 0
) {
  let maxAlertThisFrame = 0;
  const camPos = camera ? camera.position : null;

  for (let i = 0; i < facultyNPCs.length; i++) {
    const f = facultyNPCs[i];
    let fOccluded = false;
    let fDistSq = 0;
    if (camPos) {
      const fx = f.root.position.x;
      const fy = f.root.position.y + 1.25;
      const fz = f.root.position.z;
      fDistSq = (fx - camPos.x) ** 2 + (fy - camPos.y) ** 2 + (fz - camPos.z) ** 2;
      fOccluded = isOccludedByWall(camPos.x, camPos.y, camPos.z, fx, fy, fz, occluders);
      f.root.visible = !(fOccluded && fDistSq > 144);
      if (f.cone) f.cone.visible = !fOccluded && fDistSq < 324;
      if (f.tagSprite) f.tagSprite.visible = !fOccluded && fDistSq < 324;
      if (f.root.visible && f.lod) f.lod.update(camera);
    }

    if (f.distractedTimer > 0) {
      f.distractedTimer -= dt;
      f.root.rotation.y += 2.5 * dt;
      continue;
    }
    const tx = f.targetEnd ? f.x2 : f.x1;
    const tz = f.targetEnd ? f.z2 : f.z1;
    const dx = tx - f.root.position.x;
    const dz = tz - f.root.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.4) {
      f.targetEnd = !f.targetEnd;
    } else {
      f.root.position.x += (dx / dist) * f.speed * dt;
      f.root.position.z += (dz / dist) * f.speed * dt;
      f.root.rotation.y = Math.atan2(dx, dz);

      const animTier = camPos && f.root.visible ? shouldUpdateNpcAnimation(f, camPos, occluders, frameCounter, i) : -1;
      if (animTier >= 0) {
        const fSwing = Math.sin(now * 0.01) * 0.48;
        const level = f.lod ? f.lod.getCurrentLevel() : 0;
        if (level === 0) {
          f.leftLeg.rotation.x = fSwing;
          f.rightLeg.rotation.x = -fSwing;
          if (f.leftLeg.knee) f.leftLeg.knee.rotation.x = Math.max(0, -fSwing * 0.65);
          if (f.rightLeg.knee) f.rightLeg.knee.rotation.x = Math.max(0, fSwing * 0.65);
          f.leftArm.rotation.x = -fSwing * 0.65;
          if (f.leftArm.elbow) f.leftArm.elbow.rotation.x = -0.35;
          if (!f.umbrellaGroup) {
            f.rightArm.rotation.x = fSwing * 0.65;
            if (f.rightArm.elbow) f.rightArm.elbow.rotation.x = -0.35;
          }
          f.upperBody.position.y = 0.89 + Math.abs(Math.sin(now * 0.01)) * 0.025;
        } else if (level === 1) {
          f.medLeftLeg.rotation.x = fSwing;
          f.medRightLeg.rotation.x = -fSwing;
          f.medLeftArm.rotation.x = -fSwing * 0.65;
          if (!f.umbrellaGroup) f.medRightArm.rotation.x = fSwing * 0.65;
          f.medUpperBody.position.y = 0.89 + Math.abs(Math.sin(now * 0.01)) * 0.02;
        }
      }
    }

    if (cctvDisabledTimer <= 0 && Math.abs(f.y - playerState.y) < 1.8) {
      const toPlayerX = playerState.x - f.root.position.x;
      const toPlayerZ = playerState.z - f.root.position.z;
      const pDist = Math.hypot(toPlayerX, toPlayerZ);
      const effectiveRange = playerState.isCrouching ? f.range * 0.52 : f.range;
      if (pDist < effectiveRange && pDist > 0.01) {
        const forwardX = Math.sin(f.root.rotation.y);
        const forwardZ = Math.cos(f.root.rotation.y);
        const dot = (toPlayerX / pDist) * forwardX + (toPlayerZ / pDist) * forwardZ;
        if (dot > 0.72) {
          maxAlertThisFrame = Math.max(maxAlertThisFrame, (1 - pDist / effectiveRange) * 140);
        }
      }
    }
  }
  return maxAlertThisFrame;
}

export function renderHeroSelector(container, selectedHero, displayName, onSelect) {
  if (!container) return;
  container.textContent = '';
  Object.keys(LOOKS).forEach((name) => {
    const shirtHex = `#${LOOKS[name][0].toString(16).padStart(6, '0')}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.hero = name;
    btn.className = `hero-chip${selectedHero === name ? ' active' : ''}`;

    const swatch = document.createElement('span');
    swatch.className = 'hero-swatch';
    swatch.style.backgroundColor = shirtHex;

    const label = document.createElement('span');
    label.textContent = name === 'default' ? displayName : name;

    btn.append(swatch, label);
    btn.addEventListener('click', () => onSelect(name));
    container.appendChild(btn);
  });
}

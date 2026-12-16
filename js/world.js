import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createHumanCharacter } from './characters.js';
import { FOLIAGE_ATLAS_TILES, PROP_ATLAS_TILES, mapGeometryToAtlasTile } from './textures.js';

const rnd = (a, b) => a + Math.random() * (b - a);

export function openGround(x, z) {
  const ax = Math.abs(x);
  return !(
    (z < -13 && ax < 30) ||
    (ax > 20 && ax < 31 && z > -15 && z < 25) ||
    (ax < 3.4 && z > -8 && z < 44) ||
    (ax < 22.5 && z > 6 && z < 10)
  );
}

export function resolveHorizontalCollisions(nx, nz, py, colliders, radius = 0.38, out = null) {
  let finalX = nx;
  let finalZ = nz;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (py + 1.65 <= c.minY || py + 0.45 >= c.maxY) continue;
    if (
      finalX + radius > c.minX &&
      finalX - radius < c.maxX &&
      finalZ + radius > c.minZ &&
      finalZ - radius < c.maxZ
    ) {
      const overlapLeft = finalX + radius - c.minX;
      const overlapRight = c.maxX - (finalX - radius);
      const overlapFront = finalZ + radius - c.minZ;
      const overlapBack = c.maxZ - (finalZ - radius);
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapFront, overlapBack);
      if (minOverlap === overlapLeft) finalX = c.minX - radius;
      else if (minOverlap === overlapRight) finalX = c.maxX + radius;
      else if (minOverlap === overlapFront) finalZ = c.minZ - radius;
      else finalZ = c.maxZ + radius;
    }
  }
  if (out) {
    out.x = finalX;
    out.z = finalZ;
    return out;
  }
  return { x: finalX, z: finalZ };
}

export function getFloorHeightAt(x, z, currentY) {
  if (x >= 17.65 && x <= 21.15 && z <= -13.2 && z >= -21.4) {
    const progress = Math.max(0, Math.min(1, (-13.6 - z) / 7.2));
    const stairH = progress * 4.4;
    if (currentY >= stairH - 0.75) {
      return stairH;
    }
  }
  const inMainUpper = x >= -29.2 && x <= 29.2 && z >= -24.2 && z <= -13.8;
  const inRectBalcony = x >= -20.2 && x <= -9.8 && z >= -14.3 && z <= -11.1;
  if ((inMainUpper || inRectBalcony) && currentY >= 3.85) {
    return 4.4;
  }
  if (
    (x >= -29.0 && x <= 29.0 && z >= -24.0 && z <= -14.0) ||
    (x >= -30.0 && x <= -21.0 && z >= -14.0 && z <= 24.0) ||
    (x >= 21.0 && x <= 30.0 && z >= -14.0 && z <= 24.0)
  ) {
    return 0.3;
  }
  return 0;
}

export function getCeilingHeightAt(x, z, playerY) {
  if (playerY < 3.5) {
    if (x >= -29.5 && x <= 29.5 && z >= -24.5 && z <= -13.5) return 3.95;
    if (x >= -5.5 && x <= 5.5 && z >= -14.5 && z <= -6.2) return 4.05;
    if (x >= -30.5 && x <= -20.8 && z >= -14.5 && z <= 24.5) return 4.15;
    if (x >= 20.8 && x <= 30.5 && z >= -14.5 && z <= 24.5) return 4.15;
  } else if (x >= -29.5 && x <= 29.5 && z >= -24.5 && z <= -13.5) {
    return 8.2;
  }
  return 99;
}

const _tmpMat4 = new THREE.Matrix4();
const _tmpEuler = new THREE.Euler();
const _tmpQuat = new THREE.Quaternion();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3(1, 1, 1);

function mergeTransformedParts(parts) {
  const prepped = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    _tmpPos.set(p.px || 0, p.py || 0, p.pz || 0);
    if (p.quat) {
      _tmpQuat.copy(p.quat);
    } else {
      _tmpEuler.set(p.rx || 0, p.ry || 0, p.rz || 0);
      _tmpQuat.setFromEuler(_tmpEuler);
    }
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

const _tmpVertColor = new THREE.Color();
function mergeColoredParts(parts) {
  const prepped = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    _tmpPos.set(p.px || 0, p.py || 0, p.pz || 0);
    if (p.quat) {
      _tmpQuat.copy(p.quat);
    } else {
      _tmpEuler.set(p.rx || 0, p.ry || 0, p.rz || 0);
      _tmpQuat.setFromEuler(_tmpEuler);
    }
    _tmpScale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
    _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
    g.applyMatrix4(_tmpMat4);
    _tmpVertColor.setHex(p.color ?? 0xffffff);
    const vCount = g.attributes.position.count;
    const cols = new Float32Array(vCount * 3);
    for (let v = 0; v < vCount; v++) {
      cols[v * 3] = _tmpVertColor.r;
      cols[v * 3 + 1] = _tmpVertColor.g;
      cols[v * 3 + 2] = _tmpVertColor.b;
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

export function buildMonsoonCampusWorld(scene, textures, onPlayTone, allowRoomLights) {
  const colliders = [];
  const occluders = [];
  const animatedDoors = [];
  const windowObjects = [];
  const roomLights = [];
  const interactables = [];
  const ceilingFans = [];
  const studentNPCs = [];
  const detailFoliage = [];
  const worldLods = [];
  const windUniform = { value: 0 };

  // Shared geometry pools so identical props, benches, desks & windows never allocate duplicate buffers
  const boxGeoPool = new Map();
  const cylGeoPool = new Map();
  const getBoxGeo = (w, h, d) => {
    const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
    let g = boxGeoPool.get(key);
    if (!g) {
      g = new THREE.BoxGeometry(w, h, d);
      boxGeoPool.set(key, g);
    }
    return g;
  };
  const getCylGeo = (rt, rb, h, seg = 8) => {
    const key = `${rt.toFixed(3)}_${rb.toFixed(3)}_${h.toFixed(3)}_${seg}`;
    let g = cylGeoPool.get(key);
    if (!g) {
      g = new THREE.CylinderGeometry(rt, rb, h, seg);
      cylGeoPool.set(key, g);
    }
    return g;
  };

  function addBoxCollider(x, y, z, w, h, d, isOccluder = false) {
    const box = {
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    };
    colliders.push(box);
    if (isOccluder) occluders.push(box);
    return box;
  }

  function createMesh(geo, mat, x, y, z, castShadow = true, receiveShadow = true, addCol = false, isOccluder = false) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    m.frustumCulled = true;
    scene.add(m);
    const p = geo.parameters;
    if (addCol && p) {
      addBoxCollider(x, y, z, p.width || 1, p.height || 1, p.depth || 1, isOccluder);
    }
    return m;
  }

  function buildWallWithOpenings(xStart, xEnd, yBottom, height, zPos, thickness, mat, openings = [], addCol = true, isOccluder = true) {
    const yCenter = yBottom + height / 2;
    const sorted = [...openings].sort((a, b) => a.x - b.x);
    let cursor = xStart;

    sorted.forEach((op) => {
      const leftEdge = op.x - op.w / 2;
      const rightEdge = op.x + op.w / 2;
      if (leftEdge > cursor + 0.02) {
        const segW = leftEdge - cursor;
        createMesh(getBoxGeo(segW, height, thickness), mat, cursor + segW / 2, yCenter, zPos, true, true, addCol, isOccluder);
      }
      if (op.sillH && op.sillH > 0.02) {
        createMesh(getBoxGeo(op.w, op.sillH, thickness), mat, op.x, yBottom + op.sillH / 2, zPos, true, true, addCol, false);
      }
      const topOfOpening = yBottom + (op.sillH || 0) + op.h;
      const headerH = yBottom + height - topOfOpening;
      if (headerH > 0.02) {
        createMesh(getBoxGeo(op.w, headerH, thickness), mat, op.x, topOfOpening + headerH / 2, zPos, true, true, addCol, false);
      }
      cursor = rightEdge;
    });

    if (xEnd > cursor + 0.02) {
      const segW = xEnd - cursor;
      createMesh(getBoxGeo(segW, height, thickness), mat, cursor + segW / 2, yCenter, zPos, true, true, addCol, isOccluder);
    }
  }

  // Photorealistic PBR materials
  const matGround = new THREE.MeshStandardMaterial({
    color: 0xd2d6da,
    map: textures.courtyardAlbedo,
    bumpMap: textures.courtyardBump,
    bumpScale: 0.06,
    roughnessMap: textures.courtyardRoughness,
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.42,
  });

  const matBrickWalkway = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.brickWalkwayAlbedo,
    bumpMap: textures.brickWalkwayBump,
    bumpScale: 0.045,
    roughnessMap: textures.brickWalkwayRoughness,
    roughness: 0.65,
    metalness: 0.03,
    clearcoat: 0.45,
    clearcoatRoughness: 0.16,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const matCurb = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.curbHazardAlbedo,
    roughness: 0.78,
    metalness: 0.04,
  });

  const matRustedMetal = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.rustedMetalAlbedo,
    roughnessMap: textures.rustedMetalRoughness,
    roughness: 0.72,
    metalness: 0.55,
  });

  const matWallCream = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.wallCreamAlbedo,
    bumpMap: textures.wallCreamBump,
    bumpScale: 0.03,
    roughnessMap: textures.wallCreamRoughness,
    roughness: 0.86,
    metalness: 0.02,
  });

  const matTerracottaBand = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.wallTerracottaAlbedo,
    bumpMap: textures.wallCreamBump,
    bumpScale: 0.025,
    roughness: 0.8,
    metalness: 0.02,
  });

  const matRoof = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.terracottaRoofAlbedo,
    bumpMap: textures.terracottaRoofBump,
    bumpScale: 0.07,
    roughnessMap: textures.terracottaRoofRoughness,
    roughness: 0.82,
    metalness: 0.03,
    envMapIntensity: 0.42,
  });

  const matFloor = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.floorTilesAlbedo,
    roughnessMap: textures.floorTilesRoughness,
    roughness: 0.42,
    metalness: 0.04,
  });

  const matPropAtlas = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.propAtlas,
    roughness: 0.58,
    metalness: 0.08,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const matDoorLeaf = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.propAtlas,
    bumpMap: textures.woodDoorBump,
    bumpScale: 0.03,
    roughness: 0.65,
  });

  const matFoliageWind = new THREE.MeshStandardMaterial({
    map: textures.foliageAtlas,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.52,
    metalness: 0.04,
  });
  matFoliageWind.onBeforeCompile = (sh) => {
    sh.uniforms.uT = windUniform;
    sh.vertexShader =
      'uniform float uT;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.x += sin(uT + position.x + position.z) * .06 * uv.y;'
      );
  };

  const matFoliageStatic = new THREE.MeshStandardMaterial({
    map: textures.foliageAtlas,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.04,
  });
  const foliageDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: textures.foliageAtlas,
    alphaTest: 0.42,
  });

  const matPillar = new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.82, metalness: 0.02 });
  const matPlinth = new THREE.MeshStandardMaterial({ color: 0x52524c, roughness: 0.88, metalness: 0.04 });
  const matWood = new THREE.MeshStandardMaterial({ color: 0x56341c, roughness: 0.85, metalness: 0.02 });
  const matBark = new THREE.MeshStandardMaterial({ color: 0x453122, roughness: 0.94, metalness: 0.01 });
  const matTrim = new THREE.MeshStandardMaterial({ color: 0x7c5a3e, roughness: 0.78 });
  const matWindowLeaf = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.windowLeafAlbedo,
    roughness: 0.14,
    metalness: 0.16,
    envMapIntensity: 1.0,
  });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x262c33, roughness: 0.52, metalness: 0.7 });
  const matDesk = new THREE.MeshStandardMaterial({ color: 0x6b4524, roughness: 0.72 });
  const matBlackboard = new THREE.MeshStandardMaterial({ color: 0x163326, roughness: 0.85 });
  const matSwitch = new THREE.MeshStandardMaterial({ color: 0xd8d1bf, roughness: 0.5 });
  const matTubeOn = new THREE.MeshBasicMaterial({ color: 0xfff3d4 });
  const matTubeOff = new THREE.MeshStandardMaterial({ color: 0x7c7b74, roughness: 0.7 });
  const matBoundaryWall = new THREE.MeshStandardMaterial({ color: 0x435143, roughness: 0.9 });
  const matShrub = new THREE.MeshStandardMaterial({ color: 0x2e5c26, roughness: 0.8 });
  const matBananaStem = new THREE.MeshStandardMaterial({ color: 0x4f6e2d, roughness: 0.72 });
  const matJack = new THREE.MeshStandardMaterial({ color: 0x7a8a2b, roughness: 0.72 });
  const matVertexLow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02 });

  // Ground & distant misty hills
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, 320), matGround);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.frustumCulled = true;
  scene.add(ground);

  const hillGeo = new THREE.SphereGeometry(1, 14, 8);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3a5443, roughness: 0.96, metalness: 0.0 });
  const hills = new THREE.InstancedMesh(hillGeo, hillMat, 30);
  const hillDummy = new THREE.Object3D();
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const r = 135 + (i % 3) * 18;
    hillDummy.position.set(Math.cos(a) * r, -5, Math.sin(a) * r);
    hillDummy.scale.set(34 + (i % 4) * 8, 18 + ((i * 7) % 16), 34 + (i % 4) * 8);
    hillDummy.updateMatrix();
    hills.setMatrixAt(i, hillDummy.matrix);
  }
  hills.computeBoundingSphere();
  hills.frustumCulled = true;
  scene.add(hills);

  // Reflective clearcoat rain puddles
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x26313a,
    roughness: 0.02,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.85,
    alphaMap: textures.puddleAlpha,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const puddleMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18), puddleMat, 64);
  puddleMesh.receiveShadow = true;
  const pdDummy = new THREE.Object3D();
  let pCount = 0;
  const heroPuddles = [
    [0.4, 9.5, 2.8, 1.9, 0.2],
    [-2.2, 4.5, 3.2, 2.2, -0.4],
    [2.6, 2.2, 2.5, 1.7, 0.5],
    [-1.2, -2.5, 2.4, 1.4, 0.1],
    [5.5, 7.2, 2.2, 1.6, -0.3],
    [-6.2, 11.4, 2.6, 1.7, 0.6],
  ];
  heroPuddles.forEach(([x, z, sx, sz, rot]) => {
    pdDummy.position.set(x, 0.025, z);
    pdDummy.rotation.set(-Math.PI / 2, 0, rot);
    pdDummy.scale.set(sx, sz, 1);
    pdDummy.updateMatrix();
    puddleMesh.setMatrixAt(pCount++, pdDummy.matrix);
  });
  for (let i = 1; pCount < 64 && i < 600; i++) {
    const x = Math.sin(i * 12.9898) * 32;
    const z = Math.sin(i * 78.233) * 30;
    if (!openGround(x, z)) continue;
    pdDummy.position.set(x, 0.025, z);
    pdDummy.rotation.set(-Math.PI / 2, 0, i);
    pdDummy.scale.set(0.9 + (i % 5) * 0.42, 0.65 + (i % 3) * 0.34, 1);
    pdDummy.updateMatrix();
    puddleMesh.setMatrixAt(pCount++, pdDummy.matrix);
  }
  puddleMesh.count = pCount;
  puddleMesh.computeBoundingSphere();
  puddleMesh.frustumCulled = true;
  scene.add(puddleMesh);

  // Compound perimeter wall
  createMesh(getBoxGeo(110, 2.0, 0.7), matBoundaryWall, 0, 1.0, 46, false, true, true, false);
  createMesh(getBoxGeo(110, 2.0, 0.7), matBoundaryWall, 0, 1.0, -48, false, true, true, false);
  createMesh(getBoxGeo(0.7, 2.0, 94), matBoundaryWall, -55, 1.0, -1, false, true, true, false);
  createMesh(getBoxGeo(0.7, 2.0, 94), matBoundaryWall, 55, 1.0, -1, false, true, true, false);

  // Red brick walkways, yellow-black curbs & rusted guardrails
  const mainWalkway = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 44), matBrickWalkway);
  mainWalkway.rotation.x = -Math.PI / 2;
  mainWalkway.position.set(0, 0.04, 16);
  mainWalkway.receiveShadow = true;
  mainWalkway.frustumCulled = true;
  scene.add(mainWalkway);

  const leftWalkway = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 22), matBrickWalkway);
  leftWalkway.rotation.x = -Math.PI / 2;
  leftWalkway.position.set(-7.5, 0.045, 9);
  leftWalkway.receiveShadow = true;
  leftWalkway.frustumCulled = true;
  scene.add(leftWalkway);

  const crossWalkway = new THREE.Mesh(new THREE.PlaneGeometry(44, 3.2), matBrickWalkway);
  crossWalkway.rotation.x = -Math.PI / 2;
  crossWalkway.position.set(0, 0.055, 8);
  crossWalkway.receiveShadow = true;
  crossWalkway.frustumCulled = true;
  scene.add(crossWalkway);

  createMesh(getBoxGeo(0.28, 0.16, 40), matCurb, -2.4, 0.08, 16, true, true, false);
  createMesh(getBoxGeo(0.28, 0.16, 40), matCurb, 2.4, 0.08, 16, true, true, false);
  createMesh(getBoxGeo(0.28, 0.16, 20), matCurb, -5.9, 0.08, 9, true, true, false);

  const buildGuardrail = (gx, zStart, zEnd) => {
    const len = Math.abs(zEnd - zStart);
    const zMid = (zStart + zEnd) / 2;
    const postCount = Math.max(2, Math.floor(len / 2.2) + 1);
    const postGeo = getCylGeo(0.032, 0.036, 0.92, 6);
    for (let i = 0; i < postCount; i++) {
      const pz = zStart + (i / (postCount - 1)) * (zEnd - zStart);
      createMesh(postGeo, matRustedMetal, gx, 0.46, pz, true, true, false);
    }
    createMesh(getCylGeo(0.028, 0.028, len, 6), matRustedMetal, gx, 0.86, zMid, true, false, false).rotation.x = Math.PI / 2;
    createMesh(getCylGeo(0.022, 0.022, len, 6), matRustedMetal, gx, 0.5, zMid, true, false, false).rotation.x = Math.PI / 2;
  };
  buildGuardrail(-5.7, 6.5, 22.5);
  buildGuardrail(5.7, 6.5, 22.5);

  // Main U-shaped GPTC Punalur building
  createMesh(getBoxGeo(58, 0.3, 10), matFloor, 0, 0.16, -19, false, true, false);

  const northOpeningsGF = [
    { x: -20, w: 2.15, h: 1.35, sillH: 1.75 },
    { x: -16, w: 1.45, h: 2.55, sillH: 0 },
    { x: -8.5, w: 1.45, h: 2.55, sillH: 0 },
    { x: 0, w: 2.15, h: 1.35, sillH: 1.75 },
    { x: 8.5, w: 1.45, h: 2.55, sillH: 0 },
    { x: 16, w: 1.45, h: 2.55, sillH: 0 },
    { x: 22, w: 2.15, h: 1.35, sillH: 1.75 },
  ];
  buildWallWithOpenings(-29, 29, 0.3, 3.9, -24, 0.5, matWallCream, northOpeningsGF, true, true);

  const northOpeningsFF = [
    { x: -20, w: 2.15, h: 1.35, sillH: 1.55 },
    { x: -16, w: 1.45, h: 2.55, sillH: 0 },
    { x: -8.5, w: 1.45, h: 2.55, sillH: 0 },
    { x: 0, w: 2.15, h: 1.35, sillH: 1.55 },
    { x: 8.5, w: 1.45, h: 2.55, sillH: 0 },
    { x: 16, w: 1.45, h: 2.55, sillH: 0 },
    { x: 22, w: 2.15, h: 1.35, sillH: 1.55 },
  ];
  buildWallWithOpenings(-29, 29, 4.4, 3.9, -24, 0.5, matWallCream, northOpeningsFF, true, true);

  const partitionGeo = getBoxGeo(0.24, 3.9, 7.6);
  [-13, -4.2, 4.2, 13].forEach((px) => {
    createMesh(partitionGeo, matWallCream, px, 2.25, -19.9, true, true, true, true);
    createMesh(partitionGeo, matWallCream, px, 6.35, -19.9, true, true, true, true);
  });

  buildWallWithOpenings(-13, -4.2, 0.3, 3.9, -16.1, 0.24, matWallCream, [{ x: -8.5, w: 1.5, h: 2.6, sillH: 0 }], true, true);
  buildWallWithOpenings(4.2, 13, 0.3, 3.9, -16.1, 0.24, matWallCream, [{ x: 8.5, w: 1.5, h: 2.6, sillH: 0 }], true, true);
  buildWallWithOpenings(-13, -4.2, 4.4, 3.9, -16.1, 0.24, matWallCream, [{ x: -8.5, w: 1.5, h: 2.6, sillH: 0 }], true, true);
  buildWallWithOpenings(4.2, 13, 4.4, 3.9, -16.1, 0.24, matWallCream, [{ x: 8.5, w: 1.5, h: 2.6, sillH: 0 }], true, true);

  createMesh(getBoxGeo(8.8, 1.35, 0.27), matTerracottaBand, -8.6, 0.98, -16.1, true, true, false);
  createMesh(getBoxGeo(8.8, 1.35, 0.27), matTerracottaBand, 8.6, 0.98, -16.1, true, true, false);

  createMesh(getBoxGeo(46.4, 0.36, 10), matFloor, -5.8, 4.22, -19, true, true, true);
  createMesh(getBoxGeo(7.6, 0.36, 10), matFloor, 25.2, 4.22, -19, true, true, true);
  createMesh(getBoxGeo(4.0, 0.36, 3.2), matFloor, 19.4, 4.22, -22.4, false, true, true);

  createMesh(getBoxGeo(46.4, 0.95, 0.25), matTerracottaBand, -5.8, 4.88, -14.2, true, true, true);
  createMesh(getBoxGeo(7.6, 0.95, 0.25), matTerracottaBand, 25.2, 4.88, -14.2, true, true, true);
  createMesh(getBoxGeo(0.22, 1.05, 6.8), matWallCream, 21.45, 4.95, -17.0, true, true, true);
  createMesh(getBoxGeo(0.22, 1.05, 6.8), matWallCream, 17.35, 4.95, -17.0, true, true, true);

  const northRoof = new THREE.Mesh(getBoxGeo(60.6, 0.38, 13.0), matRoof);
  northRoof.position.set(0, 8.95, -19);
  northRoof.rotation.x = 0.14;
  northRoof.castShadow = true;
  northRoof.receiveShadow = true;
  northRoof.frustumCulled = true;
  scene.add(northRoof);

  createMesh(getBoxGeo(10.4, 2.2, 9.6), matWallCream, 0, 9.3, -18.5, true, true, false);
  const centerGableRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 2.6, 4), matRoof);
  centerGableRoof.position.set(0, 11.4, -18.5);
  centerGableRoof.rotation.y = Math.PI / 4;
  centerGableRoof.castShadow = true;
  centerGableRoof.frustumCulled = true;
  scene.add(centerGableRoof);

  // Portico
  createMesh(getBoxGeo(10.2, 0.34, 7.6), matFloor, 0, 0.18, -10.5, false, true, false);
  createMesh(getBoxGeo(10.4, 1.8, 7.8), matWallCream, 0, 4.8, -10.5, true, true, true);
  createMesh(getBoxGeo(10.5, 0.35, 7.9), matTerracottaBand, 0, 4.1, -10.5, true, true, false);
  const porticoRoof = new THREE.Mesh(new THREE.ConeGeometry(8.0, 2.7, 4), matRoof);
  porticoRoof.position.set(0, 7.0, -10.5);
  porticoRoof.rotation.y = Math.PI / 4;
  porticoRoof.castShadow = true;
  porticoRoof.receiveShadow = true;
  porticoRoof.frustumCulled = true;
  scene.add(porticoRoof);

  const porticoGableTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 1.5, 0.85, 3), matWood);
  porticoGableTrim.rotation.y = Math.PI;
  porticoGableTrim.scale.set(1.5, 1.0, 0.14);
  porticoGableTrim.position.set(0, 6.12, -6.58);
  porticoGableTrim.frustumCulled = true;
  scene.add(porticoGableTrim);

  // Portico College Signboard mapped from Prop Texture Atlas
  const signGeo = mapGeometryToAtlasTile(new THREE.PlaneGeometry(8.2, 1.5), PROP_ATLAS_TILES.collegeSign);
  const signMesh = new THREE.Mesh(signGeo, matPropAtlas);
  signMesh.position.set(0, 4.95, -6.54);
  signMesh.frustumCulled = true;
  scene.add(signMesh);

  // Portico Potted Shrubs as THREE.LOD props (0-12m High, 12-28m Med, 28m+ Low)
  const planterPotGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.46, 10);
  const planterShrubHighGeo = new THREE.SphereGeometry(0.42, 8, 6);
  const planterShrubMedGeo = new THREE.BoxGeometry(0.68, 0.68, 0.68);
  [-4.6, 4.6].forEach((px) => {
    const lod = new THREE.LOD();
    lod.position.set(px, 0, -7.8);
    lod.frustumCulled = true;

    const high = new THREE.Group();
    const pot = new THREE.Mesh(planterPotGeo, matTerracottaBand);
    pot.position.y = 0.42;
    pot.castShadow = true;
    const bush = new THREE.Mesh(planterShrubHighGeo, matShrub);
    bush.position.y = 0.84;
    bush.castShadow = true;
    high.add(pot, bush);

    const med = new THREE.Mesh(planterShrubMedGeo, matShrub);
    med.position.y = 0.62;

    const low = new THREE.Group();

    lod.addLevel(high, 0);
    lod.addLevel(med, 10);
    lod.addLevel(low, 20);
    scene.add(lod);
    worldLods.push(lod);
  });

  // Campus Courtyard Wooden Benches as 1 InstancedMesh draw call
  const benchHighGeo = mergeTransformedParts([
    { geo: new THREE.BoxGeometry(1.85, 0.08, 0.54), py: 0.48, disposeSource: true },
    { geo: new THREE.BoxGeometry(1.85, 0.24, 0.08), py: 0.78, pz: -0.24, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.1, 0.46, 0.44), px: -0.78, py: 0.23, disposeSource: true },
    { geo: new THREE.BoxGeometry(0.1, 0.46, 0.44), px: 0.78, py: 0.23, disposeSource: true },
  ]);
  const benchCoords = [
    [-4.3, 12.0, Math.PI / 2],
    [4.3, 12.0, -Math.PI / 2],
    [-4.3, 20.0, Math.PI / 2],
    [4.3, 20.0, -Math.PI / 2],
  ];
  const benchInst = new THREE.InstancedMesh(benchHighGeo, matWood, benchCoords.length);
  benchInst.castShadow = true;
  benchInst.receiveShadow = true;
  const benchDummy = new THREE.Object3D();
  benchCoords.forEach(([bx, bz, ry], idx) => {
    benchDummy.position.set(bx, 0, bz);
    benchDummy.rotation.set(0, ry, 0);
    benchDummy.scale.set(1, 1, 1);
    benchDummy.updateMatrix();
    benchInst.setMatrixAt(idx, benchDummy.matrix);
    addBoxCollider(bx, 0.45, bz, 0.65, 0.9, 1.85);
  });
  benchInst.computeBoundingSphere();
  benchInst.frustumCulled = true;
  scene.add(benchInst);

  // Balcony
  createMesh(getBoxGeo(10, 0.38, 3.0), matFloor, -15, 4.2, -12.7, true, true, true);
  createMesh(getBoxGeo(10, 0.95, 0.22), matTerracottaBand, -15, 4.85, -11.25, true, true, true);
  createMesh(getBoxGeo(0.22, 0.95, 3.0), matTerracottaBand, -20, 4.85, -12.7, true, true, true);
  createMesh(getBoxGeo(0.22, 0.95, 3.0), matTerracottaBand, -10, 4.85, -12.7, true, true, true);
  const balPillarGeo = getBoxGeo(0.34, 4.0, 0.34);
  for (const bx of [-19.5, -15, -10.5]) {
    createMesh(balPillarGeo, matPillar, bx, 2.0, -12.7, true, true, true);
  }

  // West Wing
  createMesh(getBoxGeo(0.6, 4.4, 38), matWallCream, -30, 2.2, 5, true, true, true, true);
  createMesh(getBoxGeo(9, 0.3, 38), matFloor, -25.5, 0.16, 5, false, true, false);
  createMesh(getBoxGeo(9.8, 0.45, 39), matRoof, -25.5, 4.55, 5, true, true, false);
  buildWallWithOpenings(-30, -21, 0.3, 4.1, 10, 0.45, matWallCream, [{ x: -25.5, w: 1.6, h: 2.7, sillH: 0 }], true, true);
  createMesh(getBoxGeo(0.45, 4.2, 14), matWallCream, -21.2, 2.1, 17, true, true, true, true);
  createMesh(getBoxGeo(0.48, 1.3, 14), matTerracottaBand, -21.2, 0.85, 17, true, true, false);

  // East Wing & Right Outbuilding
  createMesh(getBoxGeo(0.6, 4.4, 38), matWallCream, 30, 2.2, 5, true, true, true, true);
  createMesh(getBoxGeo(9, 0.3, 38), matFloor, 25.5, 0.16, 5, false, true, false);
  createMesh(getBoxGeo(9.8, 0.45, 39), matRoof, 25.5, 4.55, 5, true, true, false);
  createMesh(getBoxGeo(8.5, 4.2, 0.5), matWallCream, 25.5, 2.1, 6, true, true, true, true);

  createMesh(getBoxGeo(4.4, 2.7, 3.6), matWallCream, 20.5, 1.35, -3.5, true, true, true, true);
  const shedRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.3, 4), matRoof);
  shedRoof.position.set(20.5, 3.35, -3.5);
  shedRoof.rotation.y = Math.PI / 4;
  shedRoof.castShadow = true;
  shedRoof.frustumCulled = true;
  scene.add(shedRoof);

  // Instanced Colonnade Pillars
  const pillarPositions = [
    [-26, -14.3], [-18, -14.3], [-10, -14.3], [-4.6, -6.8], [4.6, -6.8],
    [10, -14.3], [16.5, -14.3], [26, -14.3],
    [-21.3, -8], [-21.3, 0], [-21.3, 8], [-21.3, 22],
    [21.3, -8], [21.3, 0], [21.3, 8], [21.3, 16], [21.3, 22],
  ];
  const pillarGeo = new THREE.CylinderGeometry(0.31, 0.35, 4.2, 12);
  const instPillars = new THREE.InstancedMesh(pillarGeo, matPillar, pillarPositions.length);
  instPillars.castShadow = true;
  instPillars.receiveShadow = true;
  const dummy = new THREE.Object3D();
  pillarPositions.forEach((pos, idx) => {
    dummy.position.set(pos[0], 2.1, pos[1]);
    dummy.updateMatrix();
    instPillars.setMatrixAt(idx, dummy.matrix);
    addBoxCollider(pos[0], 2.1, pos[1], 0.65, 4.2, 0.65);
  });
  instPillars.computeBoundingSphere();
  instPillars.frustumCulled = true;
  scene.add(instPillars);

  const capGeo = new THREE.BoxGeometry(0.84, 0.24, 0.84);
  const instBaseCaps = new THREE.InstancedMesh(capGeo, matTerracottaBand, pillarPositions.length);
  const instTopCaps = new THREE.InstancedMesh(capGeo, matPillar, pillarPositions.length);
  pillarPositions.forEach((pos, idx) => {
    dummy.position.set(pos[0], 0.28, pos[1]);
    dummy.updateMatrix();
    instBaseCaps.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(pos[0], 4.05, pos[1]);
    dummy.updateMatrix();
    instTopCaps.setMatrixAt(idx, dummy.matrix);
  });
  instBaseCaps.computeBoundingSphere();
  instTopCaps.computeBoundingSphere();
  instBaseCaps.frustumCulled = true;
  instTopCaps.frustumCulled = true;
  scene.add(instBaseCaps, instTopCaps);

  // Staircase
  const stepCount = 16;
  for (let s = 0; s < stepCount; s++) {
    const progress = (s + 1) / stepCount;
    const stepY = progress * 4.4;
    const stepZ = -13.6 - progress * 7.2;
    const stepThick = Math.min(0.28, Math.max(0.12, stepY));
    createMesh(getBoxGeo(3.4, stepThick, 0.52), matFloor, 19.4, stepY - stepThick / 2, stepZ, false, true, false);
  }
  createMesh(getBoxGeo(3.6, 0.24, 2.6), matFloor, 19.4, 4.28, -22.1, false, true, false);

  const stairSlopeAngle = Math.atan2(4.4, 7.2);
  const stairSlopeLen = Math.hypot(4.4, 7.2);
  const railGeo = getBoxGeo(0.14, 0.12, stairSlopeLen);
  const railLeft = new THREE.Mesh(railGeo, matRustedMetal);
  railLeft.position.set(17.65, 3.12, -17.2);
  railLeft.rotation.x = stairSlopeAngle;
  railLeft.frustumCulled = true;
  scene.add(railLeft);
  const railRight = new THREE.Mesh(railGeo, matRustedMetal);
  railRight.position.set(21.15, 3.12, -17.2);
  railRight.rotation.x = stairSlopeAngle;
  railRight.frustumCulled = true;
  scene.add(railRight);

  addBoxCollider(17.55, 2.8, -17.2, 0.25, 5.6, 7.4);
  addBoxCollider(21.25, 2.8, -17.2, 0.25, 5.6, 7.4);

  // Ceiling fans, blackboards (atlas-mapped), canteen & water tank
  const fanBladesGeo = mergeTransformedParts([
    { geo: getBoxGeo(2.2, 0.04, 0.18) },
    { geo: getBoxGeo(0.18, 0.04, 2.2) },
  ]);
  [
    [-6, 3.9, -15.5],
    [6, 3.9, -15.5],
    [-25.5, 4.1, 17],
  ].forEach((fc) => {
    const fanMesh = new THREE.Mesh(fanBladesGeo, matIron);
    fanMesh.position.set(fc[0], fc[1], fc[2]);
    fanMesh.frustumCulled = true;
    scene.add(fanMesh);
    ceilingFans.push(fanMesh);
  });

  const bbAtlasGeo = mapGeometryToAtlasTile(new THREE.PlaneGeometry(4.0, 1.7), PROP_ATLAS_TILES.blackboard);
  const bb1 = new THREE.Mesh(bbAtlasGeo, matPropAtlas);
  bb1.position.set(0, 2.2, -23.72);
  bb1.frustumCulled = true;
  scene.add(bb1);
  const bb2 = new THREE.Mesh(bbAtlasGeo, matPropAtlas);
  bb2.position.set(0, 6.4, -23.72);
  bb2.frustumCulled = true;
  scene.add(bb2);

  createMesh(getBoxGeo(4.2, 1.1, 1.6), matTerracottaBand, 25.5, 0.55, 14, true, true, true);
  createMesh(getBoxGeo(3.2, 7.5, 3.2), matPillar, -36, 3.75, -28, true, true, true);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 2.6, 12), matTerracottaBand);
  tank.position.set(-36, 8.8, -28);
  tank.castShadow = true;
  tank.frustumCulled = true;
  scene.add(tank);

  // Plinths & sunshades
  createMesh(getBoxGeo(58.4, 0.24, 10.4), matPlinth, 0, 0.1, -19, false, true, false);
  createMesh(getBoxGeo(9.4, 0.24, 38.4), matPlinth, -25.5, 0.1, 5, false, true, false);
  createMesh(getBoxGeo(9.4, 0.24, 38.4), matPlinth, 25.5, 0.1, 5, false, true, false);

  const sunshadeGeo = getBoxGeo(2.6, 0.14, 0.55);
  [-20, 0, 22].forEach((wx) => {
    createMesh(sunshadeGeo, matTerracottaBand, wx, 3.35, -24.45, true, true, false);
    createMesh(sunshadeGeo, matTerracottaBand, wx, 7.45, -24.45, true, true, false);
  });

  function addArchBox(parent, geo, mat, x, y, z, cast = true, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.frustumCulled = true;
    parent.add(m);
    return m;
  }

  function addRoomLight(parent, x, y, z) {
    const light = new THREE.PointLight(0xffe5b2, 1.35, 13, 1.7);
    light.position.set(x, y, z);
    parent.add(light);
    return light;
  }

  const doorHandleGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const unitDoorGeo = mapGeometryToAtlasTile(new THREE.BoxGeometry(1, 1, 0.11), PROP_ATLAS_TILES.woodDoor);
  unitDoorGeo.translate(0.5, 0.5, 0);
  const unitWindowLeafGeo = new THREE.BoxGeometry(1, 1, 0.055);
  unitWindowLeafGeo.translate(0.5, 0, 0);
  const _instHelper = new THREE.Object3D();

  const doorLeafInst = new THREE.InstancedMesh(unitDoorGeo, matDoorLeaf, 24);
  doorLeafInst.castShadow = true;
  doorLeafInst.receiveShadow = true;
  const doorHandleInst = new THREE.InstancedMesh(doorHandleGeo, matIron, 24);
  const windowLeafInst = new THREE.InstancedMesh(unitWindowLeafGeo, matWindowLeaf, 32);
  windowLeafInst.receiveShadow = true;

  function updateDoorMatrix(d) {
    const angle = d.angle;
    const sx = d.width;
    const sy = d.height;
    const hx = d.x - sx / 2;
    const hy = d.y - sy / 2;

    _instHelper.position.set(hx, hy, d.z);
    _instHelper.rotation.set(0, angle, 0);
    _instHelper.scale.set(sx, sy, 1);
    _instHelper.updateMatrix();
    doorLeafInst.setMatrixAt(d.instIdx, _instHelper.matrix);
    doorLeafInst.instanceMatrix.needsUpdate = true;

    const handleDist = sx * 0.89;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    _instHelper.position.set(hx + cosA * handleDist + sinA * 0.1, d.y, d.z - sinA * handleDist + cosA * 0.1);
    _instHelper.rotation.set(0, angle, 0);
    _instHelper.scale.set(1, 1, 1);
    _instHelper.updateMatrix();
    doorHandleInst.setMatrixAt(d.instIdx, _instHelper.matrix);
    doorHandleInst.instanceMatrix.needsUpdate = true;
  }

  function updateWindowMatrix(wObj) {
    const leafW = wObj.width / 2 - 0.06;
    const leafH = wObj.height - 0.08;
    for (let i = 0; i < wObj.leaves.length; i++) {
      const leaf = wObj.leaves[i];
      const hingeX = wObj.x + (leaf.side * wObj.width) / 2;
      const baseRot = leaf.side > 0 ? Math.PI : 0;
      _instHelper.position.set(hingeX, wObj.y, wObj.z);
      _instHelper.rotation.set(0, baseRot + leaf.side * wObj.angle, 0);
      _instHelper.scale.set(leafW, leafH, 1);
      _instHelper.updateMatrix();
      windowLeafInst.setMatrixAt(leaf.instIdx, _instHelper.matrix);
    }
    windowLeafInst.instanceMatrix.needsUpdate = true;
  }

  function addDoor({ x, y, z, width = 1.45, height = 2.55, label = 'Door', openAngle = -1.35 }) {
    const frame = new THREE.Group();
    frame.position.set(x, y - height / 2, z);
    frame.frustumCulled = true;
    scene.add(frame);
    addArchBox(frame, getBoxGeo(width + 0.16, 0.12, 0.22), matTrim, 0, height, 0);
    addArchBox(frame, getBoxGeo(0.12, height, 0.22), matTrim, -width / 2, height / 2, 0);
    addArchBox(frame, getBoxGeo(0.12, height, 0.22), matTrim, width / 2, height / 2, 0);

    const col = {
      minX: x - width / 2 - 0.05,
      maxX: x + width / 2 + 0.05,
      minY: y - height / 2,
      maxY: y + height / 2,
      minZ: z - 0.16,
      maxZ: z + 0.16,
    };
    colliders.push(col);

    const d = { instIdx: animatedDoors.length, collider: col, x, y, z, width, height, angle: 0, open: false, target: 0, openAngle, label };
    animatedDoors.push(d);
    updateDoorMatrix(d);
    interactables.push({
      x,
      y: y - height / 2 + 0.9,
      z,
      kind: 'door',
      label,
      action: () => {
        d.open = !d.open;
        d.target = d.open ? openAngle : 0;
        onPlayTone(d.open ? 420 : 260, 'triangle', 0.09, 0.07);
      },
    });
    return d;
  }

  let windowLeafCursor = 0;
  function addWindow(x, y, z, width = 2.15, height = 1.35) {
    const frame = new THREE.Group();
    frame.position.set(x, y, z);
    frame.frustumCulled = true;
    scene.add(frame);

    const hRailGeo = getBoxGeo(width + 0.18, 0.12, 0.22);
    const vRailGeo = getBoxGeo(0.12, height, 0.22);
    addArchBox(frame, hRailGeo, matTrim, 0, height / 2, 0);
    addArchBox(frame, hRailGeo, matTrim, 0, -height / 2, 0);
    addArchBox(frame, vRailGeo, matTrim, -width / 2, 0, 0);
    addArchBox(frame, vRailGeo, matTrim, width / 2, 0, 0);

    const barGeo = getBoxGeo(0.035, height - 0.12, 0.06);
    for (let i = 1; i <= 3; i++) {
      addArchBox(frame, barGeo, matIron, -width / 2 + (i * width) / 4, 0, 0.09, false, false);
    }

    const leaves = [
      { instIdx: windowLeafCursor++, side: -1 },
      { instIdx: windowLeafCursor++, side: 1 },
    ];
    const wObj = { x, y, z, width, height, angle: 0, leaves, open: false };
    updateWindowMatrix(wObj);
    interactables.push({
      x,
      y,
      z,
      kind: 'window',
      label: 'Casement window',
      action: () => {
        wObj.open = !wObj.open;
        onPlayTone(wObj.open ? 520 : 300, 'triangle', 0.08, 0.06);
      },
    });
    windowObjects.push(wObj);
  }

  const switchBaseGeo = getBoxGeo(0.22, 0.28, 0.07);
  const switchRockerGeo = getBoxGeo(0.08, 0.14, 0.045);
  function addLightSwitch(x, y, z, lightSet, label) {
    const sw = addArchBox(scene, switchBaseGeo, matSwitch, x, y, z, false, false);
    const rocker = addArchBox(sw, switchRockerGeo, matIron, 0, 0, 0.055, false, false);
    lightSet.rockers.push(rocker);
    interactables.push({
      x,
      y,
      z,
      kind: 'switch',
      label,
      action: () => {
        const on = !lightSet.on;
        lightSet.on = on;
        const allow = allowRoomLights();
        lightSet.lights.forEach((l) => {
          l.visible = on && allow;
        });
        lightSet.tubes.forEach((t) => {
          t.material = on ? matTubeOn : matTubeOff;
        });
        lightSet.rockers.forEach((r) => {
          r.rotation.x = on ? -0.22 : 0.22;
        });
        onPlayTone(on ? 780 : 330, 'sine', 0.07, 0.055);
      },
    });
  }

  // Electronics Lab
  addArchBox(scene, getBoxGeo(8.8, 4.2, 0.25), matWallCream, -25.6, 2.1, 24.0, true, true);
  addBoxCollider(-25.6, 2.1, 24.0, 8.8, 4.2, 0.25, true);

  const labEntranceDoor = addDoor({ x: -25.5, y: 1.65, z: 10.0, width: 1.55, height: 2.65, label: 'Electronics Lab entrance' });

  const labBenchTopGeo = getBoxGeo(7.2, 0.16, 1.15);
  const labEquipGeo = getBoxGeo(0.95, 0.5, 0.52);
  const labScreenGeo = getBoxGeo(0.66, 0.42, 0.045);
  const labTraceGeo = getBoxGeo(0.48, 0.025, 0.025);
  for (let row = 0; row < 2; row++) {
    const bz = 13.6 + row * 4.8;
    addArchBox(scene, labBenchTopGeo, matDesk, -25.6, 0.92, bz);
    addBoxCollider(-25.6, 0.48, bz, 7.2, 0.96, 1.15);
    for (let i = 0; i < 4; i++) {
      const bx = -28.2 + i * 1.72;
      addArchBox(scene, labEquipGeo, matIron, bx, 1.25, bz - 0.12);
      addArchBox(scene, labScreenGeo, matBlackboard, bx, 1.62, bz - 0.28, false, false);
      addArchBox(scene, labTraceGeo, matTubeOn, bx, 1.62, bz - 0.245, false, false);
    }
  }

  const noticeGeo = mapGeometryToAtlasTile(new THREE.PlaneGeometry(2.45, 1.1), PROP_ATLAS_TILES.noticeBoard);
  addArchBox(scene, getBoxGeo(2.6, 1.25, 0.08), matSwitch, -25.5, 2.55, 23.82, false, false);
  const noticeBoardMesh = addArchBox(scene, noticeGeo, matPropAtlas, -25.5, 2.55, 23.76, false, false);
  noticeBoardMesh.rotation.y = Math.PI;

  const labSet = { on: true, lights: [], tubes: [], rockers: [] };
  const labTubeGeo = getBoxGeo(1.8, 0.07, 0.12);
  for (let i = 0; i < 2; i++) {
    const x = -27.2 + i * 3.4;
    labSet.tubes.push(addArchBox(scene, labTubeGeo, matTubeOn, x, 3.92, 16 + i * 4, false, false));
    labSet.lights.push(addRoomLight(scene, x, 3.65, 16 + i * 4));
  }
  roomLights.push(labSet);
  addLightSwitch(-26.55, 1.45, 10.28, labSet, 'Electronics Lab light switch');

  const deskTopGeo = getBoxGeo(1.45, 0.12, 0.62);
  const deskLegGeo = getBoxGeo(0.07, 0.82, 0.07);
  const benchSeatGeo = getBoxGeo(1.5, 0.16, 0.34);
  const roomTubeGeo = getBoxGeo(2.0, 0.06, 0.12);
  const sideBoardGeo = getBoxGeo(0.08, 1.4, 3.2);

  function createClassroomFurniture(x, z, y = 0, firstFloor = false) {
    addDoor({ x, y: y + 1.6, z: -16.1, width: 1.45, height: 2.55, label: firstFloor ? '1st Floor Classroom Front' : 'Classroom Front Door' });
    addDoor({ x, y: y + 1.6, z: -24.0, width: 1.45, height: 2.55, label: firstFloor ? '1st Floor Classroom Rear' : 'Classroom Rear Door' });

    const boardX = x < 0 ? -4.36 : 4.36;
    addArchBox(scene, sideBoardGeo, matBlackboard, boardX, y + 2.45, z, false, false);

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const dx = x - 2.3 + c * 2.3;
        const dz = z - 1.6 + r * 2.4;
        addArchBox(scene, deskTopGeo, matDesk, dx, y + 0.92, dz);
        for (const legX of [-0.58, 0.58]) {
          addArchBox(scene, deskLegGeo, matIron, dx + legX, y + 0.43, dz);
        }
        addArchBox(scene, benchSeatGeo, matDesk, dx, y + 0.52, dz + 0.56);
        addBoxCollider(dx, y + 0.48, dz + 0.25, 1.5, 0.95, 1.15);
      }
    }

    const set = { on: true, lights: [], tubes: [], rockers: [] };
    for (let i = 0; i < 2; i++) {
      const tx = x - 1.6 + i * 3.2;
      set.tubes.push(addArchBox(scene, roomTubeGeo, matTubeOn, tx, y + 3.85, z, false, false));
    }
    set.lights.push(addRoomLight(scene, x, y + 3.55, z));
    roomLights.push(set);
    addLightSwitch(x - 1.05, y + 1.4, -15.92, set, 'Classroom light switch');

    for (let i = 0; i < 6; i++) {
      const sx = x - 2.3 + (i % 3) * 2.3;
      const sz = z - 1.6 + Math.floor(i / 3) * 2.4 + 0.54;
      const npc = createHumanCharacter(scene, {
        shirtColor: [0xddd6c5, 0xc9d8e2, 0xe5d1b7][i % 3],
        pantColor: 0x26303a,
        textures,
      });
      npc.root.position.set(sx, y - 0.28, sz);
      npc.root.scale.setScalar(0.84);
      npc.root.rotation.y = Math.PI;
      npc.leftLeg.rotation.x = -1.35;
      npc.rightLeg.rotation.x = -1.35;
      if (npc.leftLeg.knee) npc.leftLeg.knee.rotation.x = 1.42;
      if (npc.rightLeg.knee) npc.rightLeg.knee.rotation.x = 1.42;
      npc.medLeftLeg.rotation.x = -1.35;
      npc.medRightLeg.rotation.x = -1.35;
      npc.root.visible = false;
      studentNPCs.push({ npc, baseY: y - 0.28, phase: i * 1.7 });
    }
  }

  createClassroomFurniture(-8.5, -19.9, 0.3, false);
  createClassroomFurniture(8.5, -19.9, 0.3, false);
  createClassroomFurniture(-8.5, -19.9, 4.4, true);
  createClassroomFurniture(8.5, -19.9, 4.4, true);

  for (const wx of [-20, 0, 22]) {
    addWindow(wx, 2.72, -24.0);
    addWindow(wx, 6.62, -24.0);
  }
  for (const dx of [-16, 16]) {
    addDoor({ x: dx, y: 1.6, z: -24.0, width: 1.45, height: 2.55, label: 'Corridor Rear Door' });
    addDoor({ x: dx, y: 5.7, z: -24.0, width: 1.45, height: 2.55, label: 'Upper Rear Door' });
  }

  doorLeafInst.count = animatedDoors.length;
  doorHandleInst.count = animatedDoors.length;
  windowLeafInst.count = windowLeafCursor;
  doorLeafInst.computeBoundingSphere();
  doorHandleInst.computeBoundingSphere();
  windowLeafInst.computeBoundingSphere();
  doorLeafInst.frustumCulled = true;
  doorHandleInst.frustumCulled = true;
  windowLeafInst.frustumCulled = true;
  scene.add(doorLeafInst, doorHandleInst, windowLeafInst);

  // Lush Kerala Vegetation using 2x2 Foliage Texture Atlas & THREE.LOD
  function foliageMesh(tile, w, h, count, place, shadows) {
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, h / 2, 0);
    mapGeometryToAtlasTile(geo, tile);
    const n = geo.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);

    const m = new THREE.InstancedMesh(geo, matFoliageWind, count);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      place(o, i);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.setHSL(rnd(0.21, 0.31), rnd(0.15, 0.42), rnd(0.68, 1.0)));
    }
    m.computeBoundingSphere();
    m.frustumCulled = true;
    m.receiveShadow = true;
    m.castShadow = shadows;
    if (shadows) m.customDepthMaterial = foliageDepthMat;
    scene.add(m);
    return m;
  }

  // Hero courtyard trees with 3-tier THREE.LOD (0-12m High, 12-28m Med, 28m+ Low Proxy)
  const trees = [
    [-12, 6],
    [13.5, 4],
    [-15, 25],
    [14, 26],
    [-38, 12],
    [38, -8],
    [38, 18],
  ];

  const limbGeo = new THREE.CylinderGeometry(0.45, 0.95, 1, 7);
  limbGeo.translate(0, 0.5, 0);
  const upVec = new THREE.Vector3(0, 1, 0);

  const treeTrunkPartsHigh = [{ geo: limbGeo, sx: 0.44, sy: 4.3, sz: 0.44 }];
  for (let b = 0; b < 5; b++) {
    const a = b * 1.26;
    const q = new THREE.Quaternion().setFromUnitVectors(
      upVec,
      new THREE.Vector3(Math.cos(a), 0.85, Math.sin(a)).normalize()
    );
    treeTrunkPartsHigh.push({
      geo: limbGeo,
      px: 0,
      py: 2.9 + (b % 2) * 0.45,
      pz: 0,
      quat: q,
      sx: 0.18,
      sy: 2.4,
      sz: 0.18,
    });
  }
  const sharedTreeTrunkHighGeo = mergeTransformedParts(treeTrunkPartsHigh);
  const sharedTreeTrunkMedGeo = new THREE.CylinderGeometry(0.24, 0.42, 4.3, 6);
  sharedTreeTrunkMedGeo.translate(0, 2.15, 0);
  const sharedTreeTrunkLowGeo = new THREE.BoxGeometry(0.5, 4.2, 0.5);
  sharedTreeTrunkLowGeo.translate(0, 2.1, 0);

  const baseLeafCardGeo = mapGeometryToAtlasTile(new THREE.PlaneGeometry(1.5, 1.5), FOLIAGE_ATLAS_TILES.leafCluster);
  const crownPartsHigh = [];
  for (let i = 0; i < 42; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const v = ((i % 7) - 3) / 3.5;
    const r = 0.5 + (i % 5) * 0.11;
    const h = Math.sqrt(Math.max(0.05, 1 - v * v)) * r;
    crownPartsHigh.push({
      geo: baseLeafCardGeo,
      px: Math.cos(a) * h * 3.1,
      py: 4.9 + v * r * 1.85,
      pz: Math.sin(a) * h * 3.1,
      rx: ((i % 3) - 1) * 0.45,
      ry: a,
      rz: ((i % 5) - 2) * 0.25,
    });
  }
  const sharedCrownHighGeo = mergeTransformedParts(crownPartsHigh);

  const medCardGeo = mapGeometryToAtlasTile(new THREE.PlaneGeometry(3.4, 3.0), FOLIAGE_ATLAS_TILES.leafCluster);
  const sharedCrownMedGeo = mergeTransformedParts([
    { geo: medCardGeo, px: 0, py: 5.0, pz: 0, ry: 0 },
    { geo: medCardGeo, px: 0, py: 5.0, pz: 0, ry: Math.PI / 3 },
    { geo: medCardGeo, px: 0, py: 5.0, pz: 0, ry: (Math.PI * 2) / 3 },
  ]);
  const sharedTreeLowProxyGeo = mergeColoredParts([
    { geo: sharedTreeTrunkLowGeo, color: 0x453122 },
    { geo: new THREE.IcosahedronGeometry(2.15, 0), py: 5.0, sx: 1.15, sy: 0.85, sz: 1.15, color: 0x2e5c26, disposeSource: true },
  ]);
  baseLeafCardGeo.dispose();
  medCardGeo.dispose();
  sharedTreeTrunkLowGeo.dispose();

  const jackGeo = new THREE.SphereGeometry(0.24, 8, 6);
  trees.forEach(([x, z], idx) => {
    const lod = new THREE.LOD();
    lod.position.set(x, 0, z);
    lod.rotation.y = idx * 0.95;
    lod.frustumCulled = true;

    const high = new THREE.Group();
    const trunkH = new THREE.Mesh(sharedTreeTrunkHighGeo, matBark);
    trunkH.castShadow = true;
    trunkH.receiveShadow = true;
    const crownH = new THREE.Mesh(sharedCrownHighGeo, matFoliageWind);
    crownH.castShadow = true;
    crownH.customDepthMaterial = foliageDepthMat;
    high.add(trunkH, crownH);

    if (idx === 1) {
      [[-0.3, 2.7, -0.3], [0.2, 2.4, 0.3], [-0.1, 3.1, 0.1]].forEach(([jx, jy, jz]) => {
        const jf = new THREE.Mesh(jackGeo, matJack);
        jf.scale.set(0.85, 1.35, 0.85);
        jf.position.set(jx, jy, jz);
        jf.castShadow = true;
        high.add(jf);
      });
    }

    const med = new THREE.Group();
    med.add(new THREE.Mesh(sharedTreeTrunkMedGeo, matBark), new THREE.Mesh(sharedCrownMedGeo, matFoliageStatic));

    const low = new THREE.Mesh(sharedTreeLowProxyGeo, matVertexLow);

    lod.addLevel(high, 0);
    lod.addLevel(med, 10);
    lod.addLevel(low, 22);
    lod.traverse((obj) => {
      obj.frustumCulled = true;
    });
    scene.add(lod);
    worldLods.push(lod);
    addBoxCollider(x, 1.9, z, 0.9, 3.8, 0.9);
  });

  // Perimeter trees (30m+ ring) stay InstancedMesh (2 draw calls total!)
  const perimeterTrees = [];
  for (let x = -62; x <= 62; x += 11) {
    perimeterTrees.push([x + rnd(-3, 3), 52 + rnd(0, 6)], [x + rnd(-3, 3), -55 - rnd(0, 6)]);
  }
  const perimWood = new THREE.InstancedMesh(limbGeo, matBark, perimeterTrees.length);
  const perimDummy = new THREE.Object3D();
  perimeterTrees.forEach(([x, z], i) => {
    perimDummy.position.set(x, 0, z);
    perimDummy.quaternion.identity();
    perimDummy.scale.set(0.42, 4.3, 0.42);
    perimDummy.updateMatrix();
    perimWood.setMatrixAt(i, perimDummy.matrix);
  });
  perimWood.computeBoundingSphere();
  perimWood.frustumCulled = true;
  scene.add(perimWood);

  foliageMesh(
    FOLIAGE_ATLAS_TILES.leafCluster,
    2.4,
    2.4,
    perimeterTrees.length * 32,
    (p, i) => {
      const [x, z] = perimeterTrees[(i / 32) | 0];
      const a = rnd(0, 6.28);
      const v = rnd(-1, 1);
      const r = Math.cbrt(Math.random());
      const h = Math.sqrt(1 - v * v) * r;
      p.position.set(x + Math.cos(a) * h * 3.4, 4.8 + v * r * 2.0, z + Math.sin(a) * h * 3.4);
      p.rotation.set(rnd(-0.7, 0.7), rnd(0, 6.28), rnd(-0.5, 0.5));
    },
    false
  );

  // Coconut Palms with 3-tier THREE.LOD
  const palmSpots = [
    [18.5, -2.5, 10.5],
    [28.5, -18.5, 12.2],
    [-28.5, -24.5, 11.4],
    [35.0, -32.0, 13.0],
    [-35.0, 24.0, 11.0],
  ];
  const rawPalmFrond = mapGeometryToAtlasTile(new THREE.PlaneGeometry(3.8, 1.7), FOLIAGE_ATLAS_TILES.palmFrond);
  rawPalmFrond.translate(1.9, 0, 0);

  const palmBuildCache = new Map();
  palmSpots.forEach(([px, pz, height]) => {
    if (!palmBuildCache.has(height)) {
      const trunkParts = [];
      for (let seg = 0; seg < 6; seg++) {
        const t = seg / 6;
        const segH = height / 6;
        trunkParts.push({
          geo: new THREE.CylinderGeometry(0.18 - t * 0.05, 0.21 - t * 0.05, segH + 0.08, 7),
          px: Math.sin(t * 1.4) * 0.45,
          py: seg * segH + segH / 2,
          pz: 0,
          rz: -Math.cos(t * 1.4) * 0.08,
          disposeSource: true,
        });
      }
      const trunkHighGeo = mergeTransformedParts(trunkParts);
      const topX = Math.sin(1.4) * 0.45;
      const frondsHigh = [];
      for (let f = 0; f < 10; f++) {
        const ang = (f / 10) * Math.PI * 2;
        frondsHigh.push({ geo: rawPalmFrond, px: topX, py: height, pz: 0, rx: 0.35, ry: ang, rz: -0.35 });
      }
      const frondsHighGeo = mergeTransformedParts(frondsHigh);

      const trunkMedGeo = new THREE.CylinderGeometry(0.14, 0.21, height, 6);
      trunkMedGeo.translate(topX * 0.5, height / 2, 0);
      const frondsMed = [];
      for (let f = 0; f < 5; f++) {
        frondsMed.push({ geo: rawPalmFrond, px: topX * 0.5, py: height, pz: 0, rx: 0.35, ry: (f / 5) * Math.PI * 2, rz: -0.35 });
      }
      const frondsMedGeo = mergeTransformedParts(frondsMed);

      const lowGeo = mergeColoredParts([
        { geo: new THREE.BoxGeometry(0.32, height, 0.32), px: topX * 0.4, py: height / 2, color: 0x453122, disposeSource: true },
        { geo: new THREE.ConeGeometry(2.6, 1.35, 6), px: topX * 0.4, py: height + 0.1, color: 0x356429, disposeSource: true },
      ]);
      palmBuildCache.set(height, { trunkHighGeo, frondsHighGeo, trunkMedGeo, frondsMedGeo, lowGeo });
    }
    const pAsset = palmBuildCache.get(height);
    const lod = new THREE.LOD();
    lod.position.set(px, 0, pz);
    lod.frustumCulled = true;

    const high = new THREE.Group();
    const trH = new THREE.Mesh(pAsset.trunkHighGeo, matBark);
    trH.castShadow = true;
    const frH = new THREE.Mesh(pAsset.frondsHighGeo, matFoliageStatic);
    frH.castShadow = true;
    frH.customDepthMaterial = foliageDepthMat;
    high.add(trH, frH);

    const med = new THREE.Group();
    med.add(new THREE.Mesh(pAsset.trunkMedGeo, matBark), new THREE.Mesh(pAsset.frondsMedGeo, matFoliageStatic));

    const low = new THREE.Mesh(pAsset.lowGeo, matVertexLow);

    lod.addLevel(high, 0);
    lod.addLevel(med, 10);
    lod.addLevel(low, 22);
    lod.traverse((obj) => {
      obj.frustumCulled = true;
    });
    scene.add(lod);
    worldLods.push(lod);
    addBoxCollider(px, 2.0, pz, 0.55, 4.0, 0.55);
  });
  rawPalmFrond.dispose();

  // Banana Plants (വാഴ) with 3-tier THREE.LOD
  const bananaSpots = [
    [-6.2, -9.2],
    [-7.3, -11.4],
    [16.2, -7.2],
    [17.4, -5.8],
  ];
  const rawBananaLeaf = mapGeometryToAtlasTile(new THREE.PlaneGeometry(2.1, 0.95), FOLIAGE_ATLAS_TILES.bananaLeaf);
  rawBananaLeaf.translate(1.0, 0, 0);
  const bStemGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.85, 7);
  bStemGeo.translate(0, 0.92, 0);

  const bLeavesHigh = [];
  for (let l = 0; l < 7; l++) {
    bLeavesHigh.push({
      geo: rawBananaLeaf,
      py: 1.7 + (l % 2) * 0.18,
      rx: 0.25,
      ry: (l / 7) * Math.PI * 2 + 0.3,
      rz: -0.22 - (l % 3) * 0.14,
    });
  }
  const bLeavesHighGeo = mergeTransformedParts(bLeavesHigh);
  const bLeavesMedGeo = mergeTransformedParts([
    { geo: rawBananaLeaf, py: 1.55, rx: 0.25, ry: 0.3, rz: -0.28 },
    { geo: rawBananaLeaf, py: 1.55, rx: 0.25, ry: 2.4, rz: -0.28 },
    { geo: rawBananaLeaf, py: 1.55, rx: 0.25, ry: 4.5, rz: -0.28 },
  ]);
  rawBananaLeaf.dispose();

  bananaSpots.forEach(([bx, bz], i) => {
    const lod = new THREE.LOD();
    lod.position.set(bx, 0, bz);
    lod.rotation.y = i * 1.1;
    lod.frustumCulled = true;

    const high = new THREE.Group();
    const stH = new THREE.Mesh(bStemGeo, matBananaStem);
    stH.castShadow = true;
    const lfH = new THREE.Mesh(bLeavesHighGeo, matFoliageStatic);
    lfH.castShadow = true;
    lfH.customDepthMaterial = foliageDepthMat;
    high.add(stH, lfH);

    const med = new THREE.Mesh(bLeavesMedGeo, matFoliageStatic);
    const low = new THREE.Group();

    lod.addLevel(high, 0);
    lod.addLevel(med, 10);
    lod.addLevel(low, 22);
    lod.traverse((obj) => {
      obj.frustumCulled = true;
    });
    scene.add(lod);
    worldLods.push(lod);
  });

  // Roadside Grass (InstancedMesh with Foliage Atlas)
  const grassSpots = () => {
    let x;
    let z;
    do {
      x = rnd(-52, 52);
      z = rnd(-45, 43);
    } while (!openGround(x, z));
    return [x, z];
  };
  const grass = foliageMesh(
    FOLIAGE_ATLAS_TILES.grassBlades,
    0.78,
    0.62,
    1800,
    (p, idx) => {
      if (idx < 480) {
        const side = idx % 2 === 0 ? -1 : 1;
        p.position.set(side * rnd(5.2, 8.8), 0, rnd(2, 24));
      } else {
        const [x, z] = grassSpots();
        p.position.set(x, 0, z);
      }
      p.rotation.set(0, rnd(0, 6.28), 0);
      p.scale.setScalar(rnd(0.75, 1.48));
    },
    false
  );
  detailFoliage.push(grass);

  return {
    colliders,
    occluders,
    animatedDoors,
    windowObjects,
    updateDoorMatrix,
    updateWindowMatrix,
    roomLights,
    interactables,
    ceilingFans,
    studentNPCs,
    labEntranceDoor,
    detailFoliage,
    worldLods,
    windUniform,
    puddleMesh,
    onPlayTone,
    allowRoomLights,
  };
}

export function batchStaticWorldMeshes(scene, dynamicRoots) {
  function isDynamicOrLod(obj) {
    let curr = obj;
    while (curr) {
      if (dynamicRoots.has(curr) || curr instanceof THREE.LOD) return true;
      curr = curr.parent;
    }
    return false;
  }

  const buckets = new Map();
  const toRemove = [];
  scene.updateMatrixWorld(true);

  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || obj instanceof THREE.InstancedMesh || isDynamicOrLod(obj)) return;
    if (!obj.geometry || !obj.geometry.attributes || !obj.geometry.attributes.position) return;
    const mat = obj.material;
    if (!mat || Array.isArray(mat) || mat.transparent) return;

    const key = mat.uuid + '_' + (obj.castShadow ? 1 : 0);
    if (!buckets.has(key)) {
      buckets.set(key, { mat, cast: obj.castShadow, receive: obj.receiveShadow, geos: [] });
    } else if (obj.receiveShadow) {
      buckets.get(key).receive = true;
    }
    const cloned = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    if (!cloned.attributes.uv) {
      const count = cloned.attributes.position.count;
      cloned.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    cloned.applyMatrix4(obj.matrixWorld);
    buckets.get(key).geos.push(cloned);
    toRemove.push(obj);
  });

  buckets.forEach((b) => {
    if (b.geos.length < 2) {
      b.geos.forEach((g) => g.dispose());
      return;
    }
    const merged = mergeGeometries(b.geos, false);
    b.geos.forEach((g) => g.dispose());
    if (merged) {
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.cast;
      mesh.receiveShadow = b.receive;
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      scene.add(mesh);
    }
  });

  const removedSet = new Set(toRemove);
  const keepGeos = new Set();
  toRemove.forEach((obj) => {
    const mat = obj.material;
    const key = mat.uuid + '_' + (obj.castShadow ? 1 : 0);
    const b = buckets.get(key);
    if (b && b.geos.length >= 2 && obj.parent) {
      obj.parent.remove(obj);
    } else {
      keepGeos.add(obj.geometry);
    }
  });

  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry && !removedSet.has(obj)) {
      keepGeos.add(obj.geometry);
    }
  });

  toRemove.forEach((obj) => {
    if (!obj.parent && obj.geometry && !keepGeos.has(obj.geometry)) {
      obj.geometry.dispose();
    }
  });
}

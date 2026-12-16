import * as THREE from 'three';
import {
  createKitchenTextures,
  createThemeTextures,
  createContactShadowTexture,
  createMarblePlateTexture,
  createBeltCalloutTexture,
  createFoodTextures,
  createBrandSignTexture,
  createWindowTexture,
  createOvenFrontTexture,
  createClockTexture,
  createTrashLabelTexture,
  createPrepBoardTexture,
  createFryerFrontTexture,
  createDropGapTexture
} from './textures.js';
import { getCustomModelClone } from './modelLoader.js';

let foodTexCache = null;

// Template cache eliminates per-spawn BufferGeometry & Material GC stutters on Android!
const foodTemplateCache = new Map();
const contactShadowGeo = new THREE.PlaneGeometry(1, 1);
let sharedShadowMatBelt = null;
let sharedShadowMatStack = null;

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

function getContactShadowMat(stacked) {
  if (!sharedShadowMatBelt) {
    sharedShadowMatBelt = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false
    });
    sharedShadowMatStack = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
  }
  return stacked ? sharedShadowMatStack : sharedShadowMatBelt;
}

function createSauceSwirl(material, withBubbles = false) {
  const grp = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 5.2;
    const r = 0.048 + t * 0.30;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.03 + Math.sin(t * Math.PI) * 0.018, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.039, 10, false), material);
  mesh.castShadow = true;
  grp.add(mesh);

  const dropGeo = new THREE.SphereGeometry(0.034, 8, 8);
  dropGeo.scale(1, 0.55, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const drop = new THREE.Mesh(dropGeo, material);
    drop.position.set(Math.cos(a) * 0.35, 0.022, Math.sin(a) * 0.35);
    grp.add(drop);
  }

  if (withBubbles) {
    const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xa3e635, roughness: 0.14, clearcoat: 0.92 });
    [[-0.13, 0.064, 0.08], [0.15, 0.074, -0.09], [0.02, 0.084, 0.15]].forEach(([bx, by, bz], idx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.04 + idx * 0.008, 8, 8), bubMat);
      b.position.set(bx, by, bz);
      grp.add(b);
    });
  }

  return grp;
}

function addSpoiledAura(group, colorHex, withFlies = false) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.062 + i * 0.01, 8, 8), mat);
    s.name = `spoiledPuff_${i}`;
    s.position.set((Math.random() - 0.5) * 0.34, 0.18 + i * 0.12, (Math.random() - 0.5) * 0.34);
    group.add(s);
  }
  if (withFlies) {
    const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (let f = 0; f < 3; f++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.027, 6, 6), flyMat);
      fly.name = `spoiledFly_${f}`;
      fly.userData.phase = f * 2.1;
      group.add(fly);
    }
  }
}

/**
 * Builds and caches a single reusable PBR template per food type (45 items).
 */
function buildFoodTemplate(type) {
  const customGlb = getCustomModelClone(type);
  if (customGlb) {
    if (type.startsWith('burnt')) addSpoiledAura(customGlb, 0x262626, false);
    if (
      type === 'spoiledTomato' ||
      type === 'rottenLettuce' ||
      type === 'moldyCheese' ||
      type === 'rottenOnion' ||
      type === 'spoiledSauce' ||
      type === 'spoiledFish'
    ) {
      addSpoiledAura(customGlb, 0x84cc16, true);
    }
    customGlb.userData.shadowRadius = 0.48;
    return customGlb;
  }

  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.10;
  let shadowRadius = 0.48;

  if (type === 'bottomBun') {
    const geo = new THREE.CylinderGeometry(0.44, 0.40, 0.16, 32, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const organic = 1 + 0.018 * Math.sin(a * 5) + 0.012 * Math.cos(a * 9);
      pos.setXYZ(i, x * organic, y, z * organic);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        map: tex.bunMap,
        normalMap: tex.bunNormal,
        normalScale: new THREE.Vector2(0.7, 0.7),
        roughness: 0.48,
        clearcoat: 0.18
      })
    );
    mesh.position.y = 0.08;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.16;
    shadowRadius = 0.50;
  } else if (type === 'topBun') {
    const domeGeo = new THREE.SphereGeometry(0.45, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const dPos = domeGeo.attributes.position;
    for (let i = 0; i < dPos.count; i++) {
      const x = dPos.getX(i), y = dPos.getY(i), z = dPos.getZ(i);
      const a = Math.atan2(z, x);
      const organic = 1 + 0.016 * Math.sin(a * 4 + y * 5);
      dPos.setXYZ(i, x * organic, y, z * organic);
    }
    domeGeo.computeVertexNormals();
    const dome = new THREE.Mesh(
      domeGeo,
      new THREE.MeshPhysicalMaterial({
        map: tex.bunMap,
        normalMap: tex.bunNormal,
        normalScale: new THREE.Vector2(0.6, 0.6),
        roughness: 0.28,
        clearcoat: 0.68,
        clearcoatRoughness: 0.18
      })
    );
    dome.scale.y = 0.68;
    dome.castShadow = dome.receiveShadow = true;
    group.add(dome);

    const seedGeo = new THREE.SphereGeometry(0.019, 6, 6);
    seedGeo.scale(1.65, 0.5, 0.9);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 });
    for (let i = 0; i < 32; i++) {
      const phi = 0.14 + (i % 5) * 0.12 + 0.03;
      const theta = (i / 32) * Math.PI * 2;
      const r = 0.454;
      const seed = new THREE.Mesh(seedGeo, seedMat);
      seed.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.68, r * Math.sin(phi) * Math.sin(theta));
      seed.lookAt(0, 0, 0);
      group.add(seed);
    }
    height = 0.235;
    shadowRadius = 0.50;
  } else if (type === 'patty') {
    const geo = new THREE.CylinderGeometry(0.46, 0.45, 0.16, 32, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const n = 1 + 0.048 * Math.sin(a * 7 + y * 10) + 0.028 * Math.cos(a * 13);
      pos.setXYZ(i, x * n, y, z * n);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        map: tex.pattyMap,
        normalMap: tex.pattyNormal,
        normalScale: new THREE.Vector2(1.4, 1.4),
        roughness: 0.40,
        clearcoat: 0.38,
        clearcoatRoughness: 0.25
      })
    );
    mesh.position.y = 0.08;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.16;
    shadowRadius = 0.52;
  } else if (type === 'chicken') {
    const geo = new THREE.SphereGeometry(0.45, 30, 18);
    geo.scale(1.08, 0.31, 0.94);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const crunch = 1 + 0.068 * Math.sin(x * 24 + z * 20) * Math.cos(z * 18);
      pos.setXYZ(i, x * crunch, y * crunch, z * crunch);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.chickenMap,
        normalMap: tex.chickenNormal,
        normalScale: new THREE.Vector2(1.6, 1.6),
        roughness: 0.54
      })
    );
    mesh.position.y = 0.09;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.162;
    shadowRadius = 0.52;
  } else if (type === 'sausage') {
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.sausageMap,
      roughness: 0.26,
      clearcoat: 0.62,
      clearcoatRoughness: 0.2
    });
    [-0.20, 0, 0.20].forEach((offset, idx) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.45, 8, 16), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (idx - 1) * 0.12;
      link.position.set(0, 0.084, offset);
      link.castShadow = true;
      group.add(link);
    });
    height = 0.145;
    shadowRadius = 0.50;
  } else if (type === 'fish') {
    const shape = new THREE.Shape();
    shape.moveTo(-0.46, 0.0);
    shape.bezierCurveTo(-0.44, 0.32, -0.05, 0.38, 0.26, 0.26);
    shape.bezierCurveTo(0.46, 0.18, 0.50, 0.06, 0.48, 0.0);
    shape.bezierCurveTo(0.50, -0.08, 0.44, -0.20, 0.24, -0.27);
    shape.bezierCurveTo(-0.08, -0.37, -0.44, -0.30, -0.46, 0.0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.10,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.028,
      bevelSegments: 4
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.fishMap,
        normalMap: tex.fishNormal,
        normalScale: new THREE.Vector2(1.5, 1.5),
        roughness: 0.52
      })
    );
    mesh.position.y = 0.082;
    mesh.rotation.y = 0.15;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.152;
    shadowRadius = 0.52;
  } else if (type === 'salmon') {
    const shape = new THREE.Shape();
    shape.moveTo(-0.42, -0.26);
    shape.quadraticCurveTo(0.0, -0.34, 0.44, -0.22);
    shape.quadraticCurveTo(0.48, 0.0, 0.42, 0.24);
    shape.quadraticCurveTo(0.0, 0.34, -0.42, 0.24);
    shape.quadraticCurveTo(-0.48, 0.0, -0.42, -0.26);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.022,
      bevelSegments: 4
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        map: tex.salmonMap,
        normalMap: tex.salmonNormal,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughness: 0.26,
        clearcoat: 0.65,
        clearcoatRoughness: 0.18
      })
    );
    mesh.position.y = 0.088;
    mesh.rotation.y = -0.14;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);

    const skin = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.022, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.45, metalness: 0.25 })
    );
    skin.position.y = 0.015;
    skin.rotation.y = -0.14;
    group.add(skin);

    height = 0.162;
    shadowRadius = 0.50;
  } else if (type === 'cheese' || type === 'swissCheese') {
    const geo = new THREE.BoxGeometry(0.73, 0.032, 0.73, 14, 1, 14);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const droop = dist > 0.28 ? Math.pow(dist - 0.28, 1.5) * 0.52 : 0;
      pos.setY(i, y - droop);
    }
    geo.computeVertexNormals();
    const mat = type === 'swissCheese'
      ? new THREE.MeshPhysicalMaterial({ map: tex.swissCheeseMap, roughness: 0.20, clearcoat: 0.60 })
      : new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.16, clearcoat: 0.78 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.042;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.05;
    shadowRadius = 0.48;
  } else if (type === 'halloumi') {
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.halloumiMap,
      normalMap: tex.halloumiNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughness: 0.28,
      clearcoat: 0.48
    });
    [-0.17, 0.17].forEach((oz, i) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.095, 0.28), mat);
      slab.position.set((i - 0.5) * 0.04, 0.052, oz);
      slab.rotation.y = (i === 0 ? 1 : -1) * 0.08;
      slab.castShadow = slab.receiveShadow = true;
      group.add(slab);
    });
    height = 0.105;
    shadowRadius = 0.48;
  } else if (type === 'bacon') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.baconMap, roughness: 0.24, clearcoat: 0.72 });
    [-0.13, 0.13].forEach((oz, idx) => {
      const geo = new THREE.BoxGeometry(0.78, 0.03, 0.20, 16, 1, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setY(i, pos.getY(i) + Math.sin(x * 16 + idx * 1.4) * 0.028);
      }
      geo.computeVertexNormals();
      const strip = new THREE.Mesh(geo, mat);
      strip.position.set(0, 0.04, oz);
      strip.rotation.y = idx === 0 ? 0.22 : -0.18;
      strip.castShadow = true;
      group.add(strip);
    });
    height = 0.06;
  } else if (type === 'friedEgg') {
    const whiteGeo = new THREE.CylinderGeometry(0.43, 0.44, 0.04, 24);
    const pos = whiteGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const w = 1 + 0.11 * Math.sin(a * 5) + 0.06 * Math.cos(a * 8);
      pos.setX(i, x * w);
      pos.setZ(i, z * w);
    }
    whiteGeo.computeVertexNormals();
    const white = new THREE.Mesh(
      whiteGeo,
      new THREE.MeshPhysicalMaterial({ color: 0xfffef5, roughness: 0.20, clearcoat: 0.72 })
    );
    white.position.y = 0.024;
    white.castShadow = true;

    const yolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.06, clearcoat: 1.0 })
    );
    yolk.scale.y = 0.65;
    yolk.position.set(0.03, 0.038, -0.02);
    yolk.castShadow = true;
    group.add(white, yolk);
    height = 0.095;
  } else if (type === 'onionRings') {
    const mat = new THREE.MeshStandardMaterial({
      map: tex.chickenMap,
      normalMap: tex.chickenNormal,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.58
    });
    [
      [-0.13, 0.052, -0.09, 0.235],
      [0.15,  0.056,  0.06, 0.215],
      [-0.02, 0.088,  0.11, 0.185]
    ].forEach(([rx, ry, rz, rad]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.052, 12, 24), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(rx, ry, rz);
      ring.castShadow = true;
      group.add(ring);
    });
    height = 0.095;
  } else if (type === 'hashBrown') {
    const geo = new THREE.CylinderGeometry(0.41, 0.40, 0.118, 24);
    geo.scale(1.14, 1.0, 0.78);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.hashBrownMap,
        normalMap: tex.hashBrownNormal,
        normalScale: new THREE.Vector2(1.5, 1.5),
        roughness: 0.60
      })
    );
    mesh.position.y = 0.06;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.118;
  } else if (type === 'caramelizedOnion') {
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.caramelizedOnionMap,
      roughness: 0.16,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12
    });
    const baseMound = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.048, 20), mat);
    baseMound.position.y = 0.028;
    group.add(baseMound);

    const strandMat = new THREE.MeshPhysicalMaterial({ color: 0x85370f, roughness: 0.14, clearcoat: 0.95 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.18 + (i % 2) * 0.07, 0.026, 8, 16, Math.PI * 1.1), strandMat);
      arc.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.16 : -0.14);
      arc.rotation.z = a;
      arc.position.set(Math.cos(a) * 0.08, 0.056 + (i % 3) * 0.008, Math.sin(a) * 0.08);
      arc.castShadow = true;
      group.add(arc);
    }
    height = 0.072;
  } else if (type === 'mushroom') {
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0x78553b, roughness: 0.30, clearcoat: 0.48 });
    const gillMat = new THREE.MeshStandardMaterial({ color: 0xd6c3ad, roughness: 0.48 });
    [[-0.17, -0.10, 0.3], [0.18, -0.06, -0.5], [0.0, 0.17, 1.2]].forEach(([mx, mz, rot]) => {
      const slice = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.046, 16, 1, false, 0, Math.PI), capMat);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.042, 0.14), gillMat);
      stem.position.z = -0.07;
      slice.add(cap, stem);
      slice.position.set(mx, 0.028, mz);
      slice.rotation.y = rot;
      group.add(slice);
    });
    height = 0.058;
  } else if (type === 'avocado') {
    const fleshMat = new THREE.MeshPhysicalMaterial({ color: 0xa3e635, roughness: 0.25, clearcoat: 0.50 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.48 });
    [-0.16, 0, 0.16].forEach((az, i) => {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.048, 0.14), fleshMat);
      wedge.position.set((i - 1) * 0.048, 0.03, az);
      wedge.rotation.y = 0.18 * (i - 1);
      const rind = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, 0.024), skinMat);
      rind.position.z = 0.065;
      wedge.add(rind);
      wedge.castShadow = true;
      group.add(wedge);
    });
    height = 0.06;
  } else if (type === 'lettuce') {
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.lettuceMap,
      roughness: 0.26,
      clearcoat: 0.42,
      side: THREE.DoubleSide
    });
    [0, 0.028].forEach((yOff, idx) => {
      const geo = new THREE.RingGeometry(0.04, 0.50, 36, 3);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const r = Math.hypot(x, z), a = Math.atan2(z, x);
        pos.setY(i, 0.036 + yOff + Math.sin(a * 11 + idx * 1.4) * 0.042 * (r / 0.48));
      }
      geo.computeVertexNormals();
      const layer = new THREE.Mesh(geo, mat);
      layer.castShadow = true;
      group.add(layer);
    });
    height = 0.082;
    shadowRadius = 0.52;
  } else if (type === 'arugula') {
    const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x166534, roughness: 0.28, clearcoat: 0.30, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.17, 7), leafMat);
      leaf.rotation.x = -Math.PI / 2 + ((i % 3) - 1) * 0.08;
      leaf.scale.set(1.55, 0.65, 1);
      leaf.position.set(Math.cos(a) * 0.23, 0.038 + (i % 2) * 0.018, Math.sin(a) * 0.23);
      leaf.rotation.z = a;
      leaf.castShadow = true;
      group.add(leaf);
    }
    height = 0.064;
  } else if (type === 'spinach') {
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: 0x065f46,
      roughness: 0.20,
      clearcoat: 0.58,
      side: THREE.DoubleSide
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.38 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leafGrp = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.CircleGeometry(0.20, 14), leafMat);
      blade.rotation.x = -Math.PI / 2;
      blade.scale.set(1.22, 0.92, 1);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.013, 0.024), stemMat);
      stem.position.x = -0.15;
      leafGrp.add(blade, stem);
      leafGrp.position.set(Math.cos(a) * 0.21, 0.034 + (i % 2) * 0.022, Math.sin(a) * 0.21);
      leafGrp.rotation.y = -a;
      leafGrp.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
      group.add(leafGrp);
    }
    height = 0.064;
  } else if (type === 'pickles') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.pickleMap, roughness: 0.18, clearcoat: 0.72 });
    [[-0.17, -0.11], [0.18, -0.08], [-0.05, 0.17], [0.16, 0.16]].forEach(([ox, oz], idx) => {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), mat);
      chip.position.set(ox, 0.024 + idx * 0.005, oz);
      chip.castShadow = true;
      group.add(chip);
    });
    height = 0.05;
  } else if (type === 'jalapeno') {
    const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.18, clearcoat: 0.75 });
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.38 });
    [[-0.16, -0.11], [0.17, -0.07], [0.02, 0.16]].forEach(([jx, jz]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.036, 10, 18), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(jx, 0.036, jz);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.024, 10), seedMat);
      core.position.set(jx, 0.034, jz);
      ring.castShadow = true;
      group.add(ring, core);
    });
    height = 0.052;
  } else if (type === 'roastedPepper') {
    const pepperMat = new THREE.MeshPhysicalMaterial({ color: 0xe11d48, roughness: 0.14, clearcoat: 0.94 });
    const charMat = new THREE.MeshStandardMaterial({ color: 0x29150b, roughness: 0.9 });
    [-0.17, 0, 0.17].forEach((pz, i) => {
      const strip = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.045, 10, 18, Math.PI * 0.85), pepperMat);
      strip.rotation.x = Math.PI / 2;
      strip.rotation.z = (i - 1) * 0.9 + 0.3;
      strip.position.set((i - 1) * 0.05, 0.044 + (i % 2) * 0.012, pz * 0.45);
      strip.castShadow = true;
      const charDot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), charMat);
      charDot.position.set(0.19, 0.046, 0.05);
      strip.add(charDot);
      group.add(strip);
    });
    height = 0.06;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.39, 0.06, 28),
      new THREE.MeshPhysicalMaterial({ map: tex.tomatoMap, roughness: 0.10, clearcoat: 0.95 })
    );
    mesh.position.y = 0.032;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.062;
  } else if (type === 'lemon') {
    const lemonTopMat = new THREE.MeshPhysicalMaterial({ map: tex.lemonMap, roughness: 0.10, clearcoat: 0.96 });
    const zestSideMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35 });
    const mats = [zestSideMat, lemonTopMat, lemonTopMat];
    [[-0.14, 0.026, -0.05, 0.24], [0.16, 0.036, 0.07, 0.22]].forEach(([lx, ly, lz, rad]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 0.042, 24), mats);
      wheel.position.set(lx, ly, lz);
      wheel.castShadow = true;
      group.add(wheel);
    });
    height = 0.052;
    shadowRadius = 0.44;
  } else if (type === 'onion') {
    const purpleMat = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, roughness: 0.16, clearcoat: 0.55 });
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xfaf5ff, roughness: 0.20, clearcoat: 0.42 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.038, 12, 28), purpleMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.set(-0.02, 0.04, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.032, 12, 24), whiteMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.set(0.05, 0.046, -0.03);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    height = 0.06;
  } else if (type === 'mayo') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.046;
  } else if (type === 'ketchup') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.06, clearcoat: 1.0 })));
    height = 0.046;
  } else if (type === 'mustard') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.08, clearcoat: 0.96 })));
    height = 0.046;
  } else if (type === 'ranch') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.ranchMap, roughness: 0.10, clearcoat: 0.92 })));
    height = 0.046;
  } else if (type === 'bbq') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0x5c1d06, roughness: 0.06, clearcoat: 1.0 })));
    height = 0.046;
  } else if (type === 'sriracha') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0x7c1d06, emissiveIntensity: 0.25, roughness: 0.06, clearcoat: 1.0 })));
    height = 0.046;
  } else if (type === 'garlicMayo') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.garlicMayoMap, roughness: 0.10, clearcoat: 0.94 })));
    height = 0.046;
  } else if (type === 'honeyMustard') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.06, clearcoat: 1.0 })));
    height = 0.046;
  } else if (type === 'tartar') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.tartarMap, roughness: 0.10, clearcoat: 0.94 })));
    height = 0.046;
  } else if (type === 'truffleMayo') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.truffleMayoMap, roughness: 0.09, clearcoat: 0.96 })));
    height = 0.046;
  } else if (type === 'burntPatty') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.41, 0.14, 20),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, normalMap: tex.pattyNormal, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.96 })
    );
    mesh.position.y = 0.07;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x262626, false);
    height = 0.14;
  } else if (type === 'burntBread') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.43, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, normalMap: tex.bunNormal, roughness: 0.98 })
    );
    dome.scale.y = 0.65;
    dome.castShadow = true;
    group.add(dome);
    addSpoiledAura(group, 0x3f3f46, false);
    height = 0.20;
  } else if (type === 'burntSausage') {
    const mat = new THREE.MeshStandardMaterial({ map: tex.burntMap, roughness: 0.95 });
    [-0.17, 0.02, 0.18].forEach((oz, i) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.39, 6, 12), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (i - 1) * 0.25;
      link.position.set(0, 0.064, oz);
      link.castShadow = true;
      group.add(link);
    });
    addSpoiledAura(group, 0x1c1917, false);
    height = 0.12;
  } else if (type === 'spoiledTomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.38, 0.06, 18),
      new THREE.MeshStandardMaterial({ map: tex.spoiledTomatoMap, roughness: 0.86 })
    );
    mesh.position.y = 0.032;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.062;
  } else if (type === 'rottenLettuce') {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.29, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.92 })
    );
    mesh.scale.set(1.3, 0.35, 1.2);
    mesh.position.y = 0.062;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.072;
  } else if (type === 'moldyCheese') {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.036, 0.64),
      new THREE.MeshStandardMaterial({ map: tex.moldyCheeseMap, roughness: 0.85 })
    );
    mesh.position.y = 0.028;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x22c55e, true);
    height = 0.052;
  } else if (type === 'rottenOnion') {
    const rotMat = new THREE.MeshStandardMaterial({ color: 0x574c2c, roughness: 0.88 });
    const moldMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.9 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.038, 10, 22), rotMat);
    r1.rotation.x = Math.PI / 2 + 0.08;
    r1.position.set(-0.02, 0.044, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 10, 18), moldMat);
    r2.rotation.x = Math.PI / 2 - 0.1;
    r2.position.set(0.06, 0.048, -0.04);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.062;
  } else if (type === 'spoiledSauce') {
    group.add(
      createSauceSwirl(
        new THREE.MeshPhysicalMaterial({ map: tex.spoiledSauceMap, roughness: 0.24, clearcoat: 0.72 }),
        true
      )
    );
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.054;
  } else if (type === 'spoiledFish') {
    const shape = new THREE.Shape();
    shape.moveTo(-0.44, 0.0);
    shape.bezierCurveTo(-0.42, 0.28, -0.05, 0.34, 0.24, 0.24);
    shape.bezierCurveTo(0.42, 0.16, 0.46, 0.04, 0.44, 0.0);
    shape.bezierCurveTo(0.45, -0.08, 0.40, -0.18, 0.22, -0.25);
    shape.bezierCurveTo(-0.06, -0.34, -0.42, -0.26, -0.44, 0.0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.022,
      bevelSegments: 3
    });
    geo.rotateX(-Math.PI / 2);
    geo.center();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.spoiledFishMap,
        normalMap: tex.fishNormal,
        roughness: 0.86
      })
    );
    mesh.position.y = 0.075;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.14;
  }

  group.userData.layerHeight = height;
  group.userData.shadowRadius = shadowRadius;
  return group;
}

/**
 * Clones from the per-item PBR template cache (zero geometry/material re-allocations
 * during gameplay) and wires up cloned spoiled puffs, flies, and grounded contact shadow.
 */
export function createFoodMesh(type, options = {}) {
  const withShadow = options.withShadow !== false;
  const stacked = Boolean(options.stacked);

  let template = foodTemplateCache.get(type);
  if (!template) {
    template = buildFoodTemplate(type);
    foodTemplateCache.set(type, template);
  }

  const clone = template.clone(true);
  clone.userData.layerHeight = template.userData.layerHeight;
  clone.userData.shadowRadius = template.userData.shadowRadius || 0.48;

  // Bind cloned animation children so moving puffs/flies never mutate the cached template
  const puffs = [];
  const flies = [];
  clone.traverse((child) => {
    if (child.name && child.name.startsWith('spoiledPuff_')) {
      puffs.push(child);
    } else if (child.name && child.name.startsWith('spoiledFly_')) {
      flies.push(child);
    }
  });
  if (puffs.length > 0) clone.userData.spoiledPuffs = puffs;
  if (flies.length > 0) clone.userData.flies = flies;

  if (withShadow) {
    const r = clone.userData.shadowRadius;
    const disc = new THREE.Mesh(contactShadowGeo, getContactShadowMat(stacked));
    disc.scale.set(r * 2, r * 2, 1);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.008;
    clone.add(disc);
    clone.userData.contactShadow = disc;
  }

  return clone;
}

export function clearFoodTemplateCache() {
  foodTemplateCache.clear();
}

/**
 * Creates a crisp floating label sprite mounted above a conveyor ingredient
 * so players can identify sauces (Tartar, Ranch, Garlic Mayo, Truffle Mayo) at a glance.
 */
export function createBeltCalloutSprite(label, style = 'normal') {
  const tex = createBeltCalloutTexture(label, style);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.92, 0.26, 1);
  sprite.position.set(0, 0.42, 0);
  sprite.renderOrder = 10;
  return sprite;
}

/**
 * Builds the player's equipped Chef Shop Cosmetic Serving Plate:
 * 'classic' | 'skillet' | 'marble' | 'neon' | 'michelin'
 * Auto-loads public/models/plate_<id>.glb if present.
 */
export function createServingPlateMesh(plateId = 'classic') {
  const custom = getCustomModelClone(`plate_${plateId}`);
  if (custom) return custom;

  const grp = new THREE.Group();

  if (plateId === 'skillet') {
    // Matte Seasoned Cast-Iron Skillet with Side Handle
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.62,
      metalness: 0.72
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.09, 32), ironMat);
    base.castShadow = base.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.036, 10, 32), ironMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.13), ironMat);
    handle.position.set(0.68, 0.02, 0.14);
    handle.rotation.y = -0.22;
    handle.castShadow = true;
    grp.add(base, rim, handle);
  } else if (plateId === 'marble') {
    // Polished White Carrara Marble Slab with Gold Accent Rim
    const marbleMat = new THREE.MeshPhysicalMaterial({
      map: createMarblePlateTexture(),
      roughness: 0.10,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.92, roughness: 0.16 });
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.085, 36), marbleMat);
    slab.castShadow = slab.receiveShadow = true;
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.018, 10, 36), goldMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.036;
    grp.add(slab, goldRim);
  } else if (plateId === 'neon') {
    // Dark Carbon Cyber Tray with Glowing Cyan Neon Rim
    const carbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.22,
      metalness: 0.65,
      clearcoat: 0.85
    });
    const neonMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.2,
      roughness: 0.15
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.085, 24), carbonMat);
    base.castShadow = base.receiveShadow = true;
    const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.026, 12, 32), neonMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = 0.035;
    grp.add(base, glowRing);
  } else if (plateId === 'michelin') {
    // Mirror-Brushed Solid Gold Michelin Platter
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      metalness: 0.95,
      roughness: 0.12,
      clearcoat: 0.85
    });
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffbeb,
      roughness: 0.14,
      clearcoat: 0.9
    });
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.48, 0.088, 36), goldMat);
    platter.castShadow = platter.receiveShadow = true;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.012, 32), innerMat);
    inner.position.y = 0.044;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.024, 12, 36), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.036;
    grp.add(platter, inner, ring);
  } else {
    // Classic Glossy Bistro Porcelain Plate
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: 0xfefce8,
      roughness: 0.12,
      clearcoat: 0.90
    });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.72, roughness: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.44, 0.085, 32), plateMat);
    base.castShadow = base.receiveShadow = true;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.525, 0.012, 8, 32), rimMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.04;
    grp.add(base, trim);
  }

  return grp;
}

/**
 * Builds the WIDER (4.44) & LONGER (16.2) 4-lane commercial kitchen with live 10-chapter theming
 * and glowing accent rails for Neon Night (Ch. 6) and Luxury Gold/Michelin (Ch. 9-10).
 */
export function buildKitchenEnvironment(scene, lanes, handZ, initialTheme = null) {
  const tex = createKitchenTextures(initialTheme);

  const steelMat = new THREE.MeshStandardMaterial({
    color: initialTheme?.metalColor ?? 0xdbe3ec,
    normalMap: tex.steelNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    metalness: initialTheme?.metalMetalness ?? 0.78,
    roughness: initialTheme?.metalRoughness ?? 0.24
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x242c3a,
    metalness: 0.82,
    roughness: 0.30
  });
  const cabinetMat = new THREE.MeshStandardMaterial({
    color: initialTheme?.cabinetColor ?? 0x0f766e,
    roughness: 0.32,
    metalness: 0.08
  });
  const warmCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.26
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.20
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    metalness: 0.84,
    roughness: 0.22
  });
  const counterMat = new THREE.MeshPhysicalMaterial({
    map: tex.woodMap,
    normalMap: tex.woodNormal,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: 0.18
  });
  const wallMat = new THREE.MeshPhysicalMaterial({
    map: tex.tileMap,
    normalMap: tex.tileNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughness: 0.24,
    clearcoat: 0.38
  });

  // --- 1. Deep Enclosed Kitchen Room ---
  const backWallZ = -14.35;
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 12.5), wallMat);
  backWall.position.set(0, 4.0, backWallZ);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
  leftWall.position.set(-6.2, 4.0, -3.0);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 12.5), wallMat);
  rightWall.position.set(6.2, 4.0, -3.0);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(15, 0.55, 0.9), counterMat);
  ceilingBeam.position.set(0, 7.0, backWallZ + 0.45);
  scene.add(ceilingBeam);

  // --- 2. Back Kitchen Counter, Built-In Oven & Cabinets ---
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.55, 1.3), cabinetMat);
  backCounterBase.position.set(0, 0.78, backWallZ + 0.68);
  scene.add(backCounterBase);

  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(12.7, 0.12, 1.38), warmCreamMat);
  backCounterTop.position.set(0, 1.58, backWallZ + 0.70);
  scene.add(backCounterTop);

  const ovenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.24),
    new THREE.MeshStandardMaterial({ map: createOvenFrontTexture(), roughness: 0.3 })
  );
  ovenFace.position.set(-3.55, 0.78, backWallZ + 1.34);
  scene.add(ovenFace);

  [-5.05, 3.20].forEach((cx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.12, 0.05), cabinetMat);
    door.position.set(cx, 0.78, backWallZ + 1.34);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), brassMat);
    knob.position.set(cx + 0.32, 0.98, backWallZ + 1.39);
    scene.add(door, knob);
  });

  // --- 3. Sunlit Window + Valance + Knife Strip + Wall Clock ---
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.60, 0.12), warmCreamMat);
  winFrame.position.set(-3.95, 3.95, backWallZ + 0.10);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 1.38),
    new THREE.MeshBasicMaterial({ map: createWindowTexture() })
  );
  winGlass.position.set(-3.95, 3.95, backWallZ + 0.17);
  const valance = new THREE.Mesh(
    new THREE.BoxGeometry(2.28, 0.35, 0.24),
    new THREE.MeshStandardMaterial({ map: tex.checkerMap, roughness: 0.72 })
  );
  valance.position.set(-3.95, 4.64, backWallZ + 0.22);
  scene.add(winFrame, winGlass, valance);

  const knifeBar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.05), darkSteelMat);
  knifeBar.position.set(-3.90, 2.70, backWallZ + 0.08);
  scene.add(knifeBar);
  [-4.24, -3.90, -3.56].forEach((kx, i) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34 - i * 0.03, 0.016), steelMat);
    blade.position.set(kx, 2.66, backWallZ + 0.12);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.18, 0.032), darkSteelMat);
    grip.position.set(kx, 2.42, backWallZ + 0.12);
    scene.add(blade, grip);
  });

  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.40, 0.40, 0.06, 24),
    new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.25 })
  );
  clockDisc.rotation.x = Math.PI / 2;
  clockDisc.position.set(3.35, 5.05, backWallZ + 0.10);
  scene.add(clockDisc);

  // --- 4. Wide 4-Chute Commercial Range Hood + Chapter-Themed Backlit Sign ---
  const hood = new THREE.Mesh(new THREE.BoxGeometry(5.35, 1.25, 1.65), steelMat);
  hood.position.set(0, 4.05, backWallZ + 0.88);
  hood.castShadow = true;
  scene.add(hood);

  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.4, 0.95), steelMat);
  hoodChimney.position.set(0, 5.7, backWallZ + 0.50);
  scene.add(hoodChimney);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: initialTheme?.ledColor ?? 0xffc864,
    emissiveIntensity: 2.0
  });
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.07, 0.16), ledMat);
  ledStrip.position.set(0, 3.40, backWallZ + 1.60);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture('MAHALLE BÜFESİ', initialTheme),
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
    roughness: 0.28
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 0.86), brandSignMat);
  brandSign.position.set(0, 4.05, backWallZ + 1.72);
  scene.add(brandSign);

  // --- 5. Four Rows of Theme-Synced Enamel Pendant Lamps ---
  const lampShadeMats = [0, 1, 2].map((idx) =>
    new THREE.MeshPhysicalMaterial({
      color: initialTheme?.lampColors?.[idx] ?? [0xdc2626, 0xeab308, 0x0d9488][idx],
      roughness: 0.20,
      clearcoat: 0.65,
      side: THREE.DoubleSide
    })
  );

  [-10.8, -7.2, -3.6, 0.0].forEach((pz, rowIdx) => {
    [-2.55, 0.0, 2.55].forEach((lx, colIdx) => {
      const matIdx = (colIdx + (rowIdx % 2 === 1 && colIdx !== 1 ? 2 : 0)) % 3;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 2.1, 8), darkSteelMat);
      cord.position.set(lx, 6.0, pz);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.29, 20, 1, true), lampShadeMats[matIdx]);
      shade.position.set(lx, 4.92, pz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.set(lx, 4.84, pz);
      scene.add(cord, shade, bulb);
    });
  });

  // --- 6. Back-Counter Appliances ---
  const espressoBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.60, 0.42), cabinetMat);
  espressoBody.position.set(-3.30, 1.94, backWallZ + 0.82);
  const espressoTray = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.50), steelMat);
  espressoTray.position.set(-3.30, 1.66, backWallZ + 0.86);
  const coffeeMug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.06, 0.14, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.18, clearcoat: 0.7 })
  );
  coffeeMug.position.set(-3.30, 1.76, backWallZ + 0.98);
  scene.add(espressoBody, espressoTray, coffeeMug);

  const toaster = new THREE.Mesh(
    new THREE.BoxGeometry(0.50, 0.34, 0.32),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.2, clearcoat: 0.8 })
  );
  toaster.position.set(-4.22, 1.78, backWallZ + 0.82);
  const toast = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.058), new THREE.MeshStandardMaterial({ color: 0xc26919, roughness: 0.8 }));
  toast.position.set(-4.22, 1.98, backWallZ + 0.82);
  scene.add(toaster, toast);

  [-3.12, 3.12].forEach((px, idx) => {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.26, 0.06, 20),
      idx === 0 ? copperMat : new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.25, clearcoat: 0.6 })
    );
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.90, backWallZ + 0.60);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.42, 0.032), darkSteelMat);
    handle.position.set(px, 3.22, backWallZ + 0.60);
    scene.add(pan, handle);
  });

  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.08, 0.60), counterMat);
  rightShelf.position.set(4.15, 3.60, backWallZ + 0.38);
  scene.add(rightShelf);

  [0xdc2626, 0xeab308, 0x16a34a, 0x0284c7].forEach((col, i) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.23, 12),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.8 })
    );
    jar.position.set(3.48 + i * 0.22, 3.76, backWallZ + 0.44);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.05, 12), brassMat);
    cap.position.set(3.48 + i * 0.22, 3.89, backWallZ + 0.44);
    scene.add(jar, cap);
  });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 14), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 }));
  pot.position.set(4.68, 3.76, backWallZ + 0.44);
  const basil = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 }));
  basil.position.set(4.68, 3.98, backWallZ + 0.44);
  scene.add(pot, basil);

  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 3.20, 1.15),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.20, clearcoat: 0.85 })
  );
  fridgeBody.position.set(4.50, 1.62, backWallZ + 0.88);
  const fridgeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.80, 10), steelMat);
  fridgeHandle.position.set(3.86, 2.08, backWallZ + 1.48);
  scene.add(fridgeBody, fridgeHandle);

  // --- 7. SPLIT ISLAND COUNTER + REAL 3D RECESSED DROP-CHUTE PIT ---
  const mainCounterBase = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.45, 16.4), counterMat);
  mainCounterBase.position.set(0, -0.72, -5.60);
  mainCounterBase.receiveShadow = true;
  scene.add(mainCounterBase);

  const mainCounterTrim = new THREE.Mesh(new THREE.BoxGeometry(11.84, 0.08, 16.44), steelMat);
  mainCounterTrim.position.set(0, -0.02, -5.60);
  scene.add(mainCounterTrim);

  const dropPitBottom = new THREE.Mesh(
    new THREE.PlaneGeometry(4.74, 1.04),
    new THREE.MeshStandardMaterial({ map: createDropGapTexture(), roughness: 0.75 })
  );
  dropPitBottom.rotation.x = -Math.PI / 2;
  dropPitBottom.position.set(0, -0.62, 3.11);
  scene.add(dropPitBottom);

  const pitWallMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.7, metalness: 0.35 });
  const pitBackWall = new THREE.Mesh(new THREE.PlaneGeometry(4.74, 0.68), pitWallMat);
  pitBackWall.position.set(0, -0.30, 2.60);
  scene.add(pitBackWall);

  [-4.12, 4.12].forEach((bx) => {
    const sideBridge = new THREE.Mesh(new THREE.BoxGeometry(3.55, 1.45, 1.04), counterMat);
    sideBridge.position.set(bx, -0.72, 3.11);
    scene.add(sideBridge);
  });

  const frontLedgeBase = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.45, 2.0), counterMat);
  frontLedgeBase.position.set(0, -0.72, 4.62);
  frontLedgeBase.receiveShadow = true;
  scene.add(frontLedgeBase);

  const frontLedgeTrim = new THREE.Mesh(new THREE.BoxGeometry(11.84, 0.08, 2.04), steelMat);
  frontLedgeTrim.position.set(0, -0.02, 4.62);
  scene.add(frontLedgeTrim);

  const pitFrontRim = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.09, 0.09), steelMat);
  pitFrontRim.position.set(0, 0.01, 3.62);
  scene.add(pitFrontRim);

  // --- 8. LEFT SIDE KITCHEN EQUIPMENT ---
  const fryerBody = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.76, 1.38), steelMat);
  fryerBody.position.set(-3.12, 0.38, -9.0);
  const fryerFront = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.66),
    new THREE.MeshStandardMaterial({ map: createFryerFrontTexture(), roughness: 0.3 })
  );
  fryerFront.position.set(-3.12, 0.38, -8.30);
  scene.add(fryerBody, fryerFront);

  const fryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.52 });
  [-3.36, -2.88].forEach((bx) => {
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.72), darkSteelMat);
    basket.position.set(bx, 0.82, -9.04);
    const bHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.38), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
    bHandle.position.set(bx, 0.88, -8.52);
    scene.add(basket, bHandle);

    for (let f = 0; f < 5; f++) {
      const fry = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.15, 0.048), fryMat);
      fry.position.set(bx + (f - 2) * 0.056, 0.92, -9.0 + (f % 2) * 0.12);
      fry.rotation.z = (f - 2) * 0.12;
      scene.add(fry);
    }
  });

  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.26, 2.35), steelMat);
  grillFrame.position.set(-3.12, 0.13, -3.60);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.04, 2.12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-3.12, 0.27, -3.60);
  scene.add(grillFrame, grillPlate);

  [-3.38, -3.12, -2.86].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.3 }));
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.14, -2.41);
    scene.add(knob);
  });

  [-4.25, -3.55, -2.90].forEach((gz) => {
    const gp = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.07, 16), new THREE.MeshStandardMaterial({ color: 0x4e1f0e, roughness: 0.52 }));
    gp.position.set(-3.12, 0.31, gz);
    scene.add(gp);
  });

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.092, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 0.28 });
  for (let s = 0; s < 9; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -3.12 + (Math.random() - 0.5) * 0.45,
      0.38 + Math.random() * 1.3,
      -3.60 + (Math.random() - 0.5) * 1.3
    );
    puff.userData.speed = 0.38 + Math.random() * 0.24;
    scene.add(puff);
    steamParticles.push(puff);
  }

  [
    { z: -0.15, col: 0x22c55e },
    { z:  0.65, col: 0xdc2626 },
    { z:  1.45, col: 0xfacc15 }
  ].forEach(({ z, col }) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.20, 0.15, 16), steelMat);
    bowl.position.set(-3.02, 0.08, z);
    const fill = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.48 })
    );
    fill.position.set(-3.02, 0.11, z);
    scene.add(bowl, fill);
  });

  // --- 9. RIGHT SIDE KITCHEN EQUIPMENT ---
  const dispBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 1.55), steelMat);
  dispBase.position.set(3.12, 0.17, -8.6);
  scene.add(dispBase);

  [
    { z: -9.05, col: 0xf97316 },
    { z: -8.60, col: 0xef4444 },
    { z: -8.15, col: 0xfacc15 }
  ].forEach(({ z, col }) => {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.64, 16),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 0.9, transparent: true, opacity: 0.88 })
    );
    tank.position.set(3.10, 0.66, z);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.06, 16), darkSteelMat);
    cap.position.set(3.10, 1.00, z);
    scene.add(tank, cap);
  });

  const sideCutBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.05, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.55 })
  );
  sideCutBoard.position.set(3.04, 0.03, -1.35);
  scene.add(sideCutBoard);

  [
    { x: 2.88, z: -4.45, col: 0xdc2626 },
    { x: 3.18, z: -4.32, col: 0xeab308 },
    { x: 2.88, z: -4.02, col: 0xfffbeb },
    { x: 3.18, z: -3.88, col: 0x22c55e },
    { x: 2.88, z: -3.55, col: 0x6b2108 },
    { x: 3.18, z: -3.42, col: 0xf97316 }
  ].forEach(({ x, z, col }) => {
    const bMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.24, clearcoat: 0.55 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.32, 14), bMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 12), bMat);
    body.position.set(x, 0.17, z);
    tip.position.set(x, 0.39, z);
    body.castShadow = true;
    scene.add(body, tip);
  });

  const boxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  for (let b = 0; b < 4; b++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.58), boxMat);
    box.position.set(3.06, 0.08 + b * 0.152, 1.05);
    box.rotation.y = (b % 2 === 0 ? 1 : -1) * 0.08;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.038, 0.59), stripeMat);
    band.position.set(3.06, 0.08 + b * 0.152, 1.05);
    band.rotation.y = box.rotation.y;
    scene.add(box, band);
  }

  // --- 10. WIDER (4.44) & LONGER (16.2) 4-LANE Commercial Conveyor Belt ---
  const beltWidth = 4.44;
  const beltLength = 16.2;
  const beltCenterZ = -5.50;

  const beltMat = new THREE.MeshStandardMaterial({
    map: tex.beltMap,
    normalMap: tex.beltNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.48,
    metalness: 0.18
  });

  const beltMesh = new THREE.Mesh(new THREE.BoxGeometry(beltWidth, 0.14, beltLength), beltMat);
  beltMesh.position.set(0, 0.07, beltCenterZ);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  const frontRoller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.095, beltWidth + 0.08, 20),
    steelMat
  );
  frontRoller.rotation.z = Math.PI / 2;
  frontRoller.position.set(0, 0.075, 2.62);
  scene.add(frontRoller);

  // Side Rails + Emissive Accent Glow Strips (lights up Chapter 6 Neon & Chapters 9-10 Gold/Michelin)
  const railGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: initialTheme?.railGlowColor ?? 0x000000,
    emissiveIntensity: initialTheme?.railGlowIntensity ?? 0,
    roughness: 0.18
  });
  const railGlowStrips = [];

  [-2.28, 2.28].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, beltLength + 0.18), steelMat);
    rail.position.set(x, 0.14, beltCenterZ);
    rail.castShadow = true;
    scene.add(rail);

    const glowStrip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.036, beltLength + 0.12), railGlowMat);
    glowStrip.position.set(x, 0.292, beltCenterZ);
    glowStrip.visible = (initialTheme?.railGlowIntensity ?? 0) > 0.01;
    scene.add(glowStrip);
    railGlowStrips.push(glowStrip);
  });

  // Glowing Lane Alignment Strip (visible in Slide Mode)
  const laneHighlightMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 1.70),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    })
  );
  laneHighlightMesh.rotation.x = -Math.PI / 2;
  laneHighlightMesh.position.set(0, 0.154, 1.72);
  laneHighlightMesh.visible = false;
  scene.add(laneHighlightMesh);

  // --- 11. 4 Wide Overhead Stainless Food Chutes ---
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.38, 1.40, 22), steelMat);
    chute.position.set(laneX, 2.35, -13.45);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 10, 22), darkSteelMat);
    lip.position.set(laneX, 1.68, -13.25);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // --- 12. Front Maple Prep Board ---
  const prepBoardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.085, 1.12),
    new THREE.MeshStandardMaterial({ map: createPrepBoardTexture(), roughness: 0.44 })
  );
  prepBoardMesh.position.set(0, 0.05, handZ);
  prepBoardMesh.receiveShadow = true;
  scene.add(prepBoardMesh);

  // --- 13. Front-Left Brass Service Bell ---
  const servePos = new THREE.Vector3(-2.72, 0.14, 4.30);
  const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 0.06, 20), darkSteelMat);
  bellBase.position.set(-2.68, 0.04, 4.10);
  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    brassMat
  );
  bellDome.position.set(-2.68, 0.07, 4.10);
  const bellPin = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.06, 12), darkSteelMat);
  bellPin.position.set(-2.68, 0.26, 4.10);
  scene.add(bellBase, bellDome, bellPin);

  // --- 14. Right-Edge Peeking Bright-Red Step Trash Can ---
  const trashPos = new THREE.Vector3(2.78, 0.0, 4.25);
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.copy(trashPos);

  const customTrash = getCustomModelClone('trashCan');
  const trashLidPivot = new THREE.Group();
  trashLidPivot.position.set(0, 0.86, -0.32);

  if (customTrash) {
    trashBinGroup.add(customTrash);
  } else {
    const trashBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.31, 0.84, 24),
      new THREE.MeshPhysicalMaterial({ map: createTrashLabelTexture(), roughness: 0.24, clearcoat: 0.68 })
    );
    trashBody.rotation.y = -Math.PI / 2;
    trashBody.position.y = 0.42;
    trashBody.castShadow = true;
    trashBinGroup.add(trashBody);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 10, 24), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.84;
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), darkSteelMat);
    pedal.position.set(0, 0.04, 0.32);
    trashBinGroup.add(rim, pedal);

    const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.068, 24), steelMat);
    trashLid.position.set(0, 0, 0.32);
    const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.046, 0.046), darkSteelMat);
    lidHandle.position.set(0, 0.046, 0.32);
    trashLidPivot.add(trashLid, lidHandle);
  }

  trashBinGroup.add(trashLidPivot);
  scene.add(trashBinGroup);

  const kitchenObj = {
    beltTexture: tex.beltMap,
    beltNormal: tex.beltNormal,
    brandSignMat,
    frontRoller,
    laneHighlightMesh,
    trashLidPivot,
    trashTargetPos: new THREE.Vector3(trashPos.x, 0.74, trashPos.z),
    serveTargetPos: servePos,
    prepBoardMesh,
    steamParticles,
    activeThemeId: -1,
    activeSignTitle: '',

    applyTheme(chapterId, theme, signTitle, targetScene, lights) {
      if (!theme) return;

      if (this.activeThemeId !== chapterId) {
        this.activeThemeId = chapterId;
        const tPack = createThemeTextures(chapterId, theme);

        const prevOffY = this.beltTexture ? this.beltTexture.offset.y : 0;
        tPack.beltMap.offset.y = prevOffY;
        tPack.beltNormal.offset.y = prevOffY;

        wallMat.map = tPack.wallMap;
        wallMat.normalMap = tPack.wallNormal;
        wallMat.roughness = theme.wallStyle === 'brick' ? 0.72 : (theme.wallStyle.includes('Marble') ? 0.14 : 0.24);
        wallMat.clearcoat = theme.wallStyle === 'brick' ? 0.05 : (theme.wallStyle.includes('Marble') ? 0.80 : 0.38);
        wallMat.needsUpdate = true;

        counterMat.map = tPack.counterMap;
        counterMat.normalMap = tPack.counterNormal;
        const isMarble = theme.counterStyle === 'marble' || theme.counterStyle === 'darkMarble';
        counterMat.roughness = isMarble ? 0.16 : (theme.counterStyle === 'stone' ? 0.30 : 0.44);
        counterMat.clearcoat = isMarble ? 0.85 : (theme.counterStyle === 'stone' ? 0.40 : 0.18);
        counterMat.needsUpdate = true;

        beltMat.map = tPack.beltMap;
        beltMat.normalMap = tPack.beltNormal;
        beltMat.needsUpdate = true;
        this.beltTexture = tPack.beltMap;
        this.beltNormal = tPack.beltNormal;

        steelMat.color.setHex(theme.metalColor ?? 0xdbe3ec);
        steelMat.metalness = theme.metalMetalness ?? 0.78;
        steelMat.roughness = theme.metalRoughness ?? 0.24;

        cabinetMat.color.setHex(theme.cabinetColor ?? 0x0f766e);
        ledMat.emissive.setHex(theme.ledColor ?? 0xffc864);

        const glowInt = theme.railGlowIntensity ?? 0;
        railGlowMat.emissive.setHex(theme.railGlowColor ?? 0x000000);
        railGlowMat.emissiveIntensity = glowInt;
        railGlowStrips.forEach((s) => { s.visible = glowInt > 0.01; });

        if (Array.isArray(theme.lampColors)) {
          lampShadeMats.forEach((mat, i) => {
            mat.color.setHex(theme.lampColors[i % theme.lampColors.length]);
          });
        }

        if (targetScene && theme.bgHex !== undefined) {
          targetScene.background.setHex(theme.bgHex);
        }

        if (lights) {
          if (lights.hemi) {
            lights.hemi.color.setHex(theme.hemiSky ?? 0xffe9b8);
            lights.hemi.groundColor.setHex(theme.hemiGround ?? 0x6b4b32);
          }
          if (lights.sun) {
            lights.sun.color.setHex(theme.sunColor ?? 0xffe7b8);
            lights.sun.intensity = theme.sunIntensity ?? 1.18;
          }
          if (Array.isArray(lights.points)) {
            lights.points.forEach((pt) => pt.color.setHex(theme.pointColor ?? 0xffbe5c));
          }
        }
      }

      const cleanTitle = signTitle || 'BURGER KITCHEN';
      if (this.activeSignTitle !== `${chapterId}:${cleanTitle}`) {
        this.activeSignTitle = `${chapterId}:${cleanTitle}`;
        if (brandSignMat.map) brandSignMat.map.dispose();
        brandSignMat.map = createBrandSignTexture(cleanTitle, theme);
        brandSignMat.needsUpdate = true;
      }
    }
  };

  return kitchenObj;
}

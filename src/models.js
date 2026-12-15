import * as THREE from 'three';
import {
  createKitchenTextures,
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

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

function createSauceSwirl(material, withBubbles = false) {
  const grp = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 5.2;
    const r = 0.045 + t * 0.28;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.028 + Math.sin(t * Math.PI) * 0.016, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.036, 10, false), material);
  mesh.castShadow = true;
  grp.add(mesh);

  const dropGeo = new THREE.SphereGeometry(0.032, 8, 8);
  dropGeo.scale(1, 0.55, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const drop = new THREE.Mesh(dropGeo, material);
    drop.position.set(Math.cos(a) * 0.33, 0.02, Math.sin(a) * 0.33);
    grp.add(drop);
  }

  if (withBubbles) {
    const bubMat = new THREE.MeshPhysicalMaterial({ color: 0xa3e635, roughness: 0.15, clearcoat: 0.9 });
    [[-0.12, 0.06, 0.08], [0.14, 0.07, -0.09], [0.02, 0.08, 0.14]].forEach(([bx, by, bz], idx) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.038 + idx * 0.008, 8, 8), bubMat);
      b.position.set(bx, by, bz);
      grp.add(b);
    });
  }

  return grp;
}

function addSpoiledAura(group, colorHex, withFlies = false) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 + i * 0.01, 8, 8), mat);
    s.position.set((Math.random() - 0.5) * 0.32, 0.18 + i * 0.12, (Math.random() - 0.5) * 0.32);
    group.add(s);
    puffs.push(s);
  }
  if (withFlies) {
    const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const flies = [];
    for (let f = 0; f < 3; f++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), flyMat);
      fly.userData.phase = f * 2.1;
      group.add(fly);
      flies.push(fly);
    }
    group.userData.flies = flies;
  }
  group.userData.spoiledPuffs = puffs;
}

/**
 * Loads custom artist .glb from public/models/<type>.glb if uploaded;
 * otherwise builds chunky, glossy clearcoat PBR meshes for all 37 items.
 */
export function createFoodMesh(type) {
  const customGlb = getCustomModelClone(type);
  if (customGlb) {
    if (type.startsWith('burnt')) addSpoiledAura(customGlb, 0x262626, false);
    if (
      type === 'spoiledTomato' ||
      type === 'rottenLettuce' ||
      type === 'moldyCheese' ||
      type === 'rottenOnion' ||
      type === 'spoiledSauce'
    ) {
      addSpoiledAura(customGlb, 0x84cc16, true);
    }
    return customGlb;
  }

  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.10;

  if (type === 'bottomBun') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.37, 0.15, 30),
      new THREE.MeshPhysicalMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.009, roughness: 0.52, clearcoat: 0.15 })
    );
    mesh.position.y = 0.075;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.15;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshPhysicalMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.008, roughness: 0.34, clearcoat: 0.55 })
    );
    dome.scale.y = 0.68;
    dome.castShadow = dome.receiveShadow = true;
    group.add(dome);

    const seedGeo = new THREE.SphereGeometry(0.018, 6, 6);
    seedGeo.scale(1.6, 0.5, 0.9);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.38 });
    for (let i = 0; i < 30; i++) {
      const phi = 0.15 + Math.random() * 0.62;
      const theta = (i / 30) * Math.PI * 2 + Math.random() * 0.2;
      const r = 0.422;
      const seed = new THREE.Mesh(seedGeo, seedMat);
      seed.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.68, r * Math.sin(phi) * Math.sin(theta));
      seed.lookAt(0, 0, 0);
      group.add(seed);
    }
    height = 0.22;
  } else if (type === 'patty') {
    const geo = new THREE.CylinderGeometry(0.43, 0.42, 0.15, 32, 3);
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
      new THREE.MeshPhysicalMaterial({ map: tex.pattyMap, bumpMap: tex.pattyBump, bumpScale: 0.025, roughness: 0.44, clearcoat: 0.32 })
    );
    mesh.position.y = 0.075;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.15;
  } else if (type === 'chicken') {
    const geo = new THREE.SphereGeometry(0.42, 28, 16);
    geo.scale(1.08, 0.31, 0.94);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const crunch = 1 + 0.065 * Math.sin(x * 24 + z * 20) * Math.cos(z * 18);
      pos.setXYZ(i, x * crunch, y * crunch, z * crunch);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex.chickenMap, bumpMap: tex.chickenBump, bumpScale: 0.036, roughness: 0.56 })
    );
    mesh.position.y = 0.085;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.155;
  } else if (type === 'sausage') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.sausageMap, roughness: 0.28, clearcoat: 0.55 });
    [-0.19, 0, 0.19].forEach((offset, idx) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.42, 8, 16), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (idx - 1) * 0.12;
      link.position.set(0, 0.078, offset);
      link.castShadow = true;
      group.add(link);
    });
    height = 0.135;
  } else if (type === 'cheese' || type === 'swissCheese') {
    const geo = new THREE.BoxGeometry(0.68, 0.03, 0.68, 12, 1, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const droop = dist > 0.26 ? Math.pow(dist - 0.26, 1.5) * 0.48 : 0;
      pos.setY(i, y - droop);
    }
    geo.computeVertexNormals();
    const mat = type === 'swissCheese'
      ? new THREE.MeshPhysicalMaterial({ map: tex.swissCheeseMap, roughness: 0.22, clearcoat: 0.55 })
      : new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.18, clearcoat: 0.72 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.038;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.048;
  } else if (type === 'bacon') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.baconMap, roughness: 0.28, clearcoat: 0.65 });
    [-0.12, 0.12].forEach((oz, idx) => {
      const geo = new THREE.BoxGeometry(0.74, 0.028, 0.19, 16, 1, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setY(i, pos.getY(i) + Math.sin(x * 16 + idx * 1.4) * 0.026);
      }
      geo.computeVertexNormals();
      const strip = new THREE.Mesh(geo, mat);
      strip.position.set(0, 0.038, oz);
      strip.rotation.y = idx === 0 ? 0.22 : -0.18;
      strip.castShadow = true;
      group.add(strip);
    });
    height = 0.058;
  } else if (type === 'friedEgg') {
    const whiteGeo = new THREE.CylinderGeometry(0.40, 0.41, 0.038, 24);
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
      new THREE.MeshPhysicalMaterial({ color: 0xfffef5, roughness: 0.22, clearcoat: 0.7 })
    );
    white.position.y = 0.022;
    white.castShadow = true;

    const yolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.08, clearcoat: 1.0 })
    );
    yolk.scale.y = 0.65;
    yolk.position.set(0.03, 0.035, -0.02);
    yolk.castShadow = true;
    group.add(white, yolk);
    height = 0.09;
  } else if (type === 'onionRings') {
    // 3 Crispy Golden Breaded Onion Rings
    const mat = new THREE.MeshStandardMaterial({
      map: tex.chickenMap,
      bumpMap: tex.chickenBump,
      bumpScale: 0.026,
      roughness: 0.62
    });
    [
      [-0.12, 0.048, -0.08, 0.22],
      [0.14,  0.052,  0.06, 0.20],
      [-0.02, 0.082,  0.10, 0.17]
    ].forEach(([rx, ry, rz, rad]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.048, 12, 24), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(rx, ry, rz);
      ring.castShadow = true;
      group.add(ring);
    });
    height = 0.09;
  } else if (type === 'hashBrown') {
    // Crispy Golden Oval Hash Brown Patty
    const geo = new THREE.CylinderGeometry(0.38, 0.37, 0.11, 24);
    geo.scale(1.14, 1.0, 0.78);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.hashBrownMap,
        bumpMap: tex.hashBrownBump,
        bumpScale: 0.028,
        roughness: 0.64
      })
    );
    mesh.position.y = 0.056;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.112;
  } else if (type === 'mushroom') {
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0x78553b, roughness: 0.32, clearcoat: 0.45 });
    const gillMat = new THREE.MeshStandardMaterial({ color: 0xd6c3ad, roughness: 0.5 });
    [[-0.16, -0.09, 0.3], [0.17, -0.06, -0.5], [0.0, 0.16, 1.2]].forEach(([mx, mz, rot]) => {
      const slice = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.044, 16, 1, false, 0, Math.PI), capMat);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.04, 0.13), gillMat);
      stem.position.z = -0.065;
      slice.add(cap, stem);
      slice.position.set(mx, 0.026, mz);
      slice.rotation.y = rot;
      group.add(slice);
    });
    height = 0.055;
  } else if (type === 'avocado') {
    const fleshMat = new THREE.MeshPhysicalMaterial({ color: 0xa3e635, roughness: 0.28, clearcoat: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.5 });
    [-0.15, 0, 0.15].forEach((az, i) => {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.044, 0.13), fleshMat);
      wedge.position.set((i - 1) * 0.045, 0.028, az);
      wedge.rotation.y = 0.18 * (i - 1);
      const rind = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.046, 0.022), skinMat);
      rind.position.z = 0.06;
      wedge.add(rind);
      wedge.castShadow = true;
      group.add(wedge);
    });
    height = 0.056;
  } else if (type === 'lettuce') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.lettuceMap, roughness: 0.30, clearcoat: 0.35, side: THREE.DoubleSide });
    [0, 0.026].forEach((yOff, idx) => {
      const geo = new THREE.RingGeometry(0.04, 0.47, 36, 3);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const r = Math.hypot(x, z), a = Math.atan2(z, x);
        pos.setY(i, 0.034 + yOff + Math.sin(a * 11 + idx * 1.4) * 0.038 * (r / 0.45));
      }
      geo.computeVertexNormals();
      const layer = new THREE.Mesh(geo, mat);
      layer.castShadow = true;
      group.add(layer);
    });
    height = 0.078;
  } else if (type === 'arugula') {
    const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x166534, roughness: 0.32, clearcoat: 0.25, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.16, 7), leafMat);
      leaf.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.25;
      leaf.scale.set(1.55, 0.65, 1);
      leaf.position.set(Math.cos(a) * 0.22, 0.036 + (i % 2) * 0.018, Math.sin(a) * 0.22);
      leaf.rotation.z = a;
      leaf.castShadow = true;
      group.add(leaf);
    }
    height = 0.062;
  } else if (type === 'spinach') {
    // Broad Glossy Deep-Emerald Baby Spinach Leaves
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: 0x065f46,
      roughness: 0.22,
      clearcoat: 0.55,
      side: THREE.DoubleSide
    });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.4 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leafGrp = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), leafMat);
      blade.rotation.x = -Math.PI / 2;
      blade.scale.set(1.22, 0.92, 1);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.022), stemMat);
      stem.position.x = -0.14;
      leafGrp.add(blade, stem);
      leafGrp.position.set(Math.cos(a) * 0.20, 0.032 + (i % 2) * 0.022, Math.sin(a) * 0.20);
      leafGrp.rotation.y = -a;
      leafGrp.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
      group.add(leafGrp);
    }
    height = 0.062;
  } else if (type === 'pickles') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.pickleMap, roughness: 0.20, clearcoat: 0.65 });
    [[-0.16, -0.11], [0.17, -0.08], [-0.05, 0.16], [0.15, 0.15]].forEach(([ox, oz], idx) => {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.038, 20), mat);
      chip.position.set(ox, 0.022 + idx * 0.005, oz);
      chip.castShadow = true;
      group.add(chip);
    });
    height = 0.048;
  } else if (type === 'jalapeno') {
    const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.2, clearcoat: 0.7 });
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
    [[-0.15, -0.10], [0.16, -0.07], [0.02, 0.15]].forEach(([jx, jz]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.034, 10, 18), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(jx, 0.034, jz);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.022, 10), seedMat);
      core.position.set(jx, 0.032, jz);
      ring.castShadow = true;
      group.add(ring, core);
    });
    height = 0.05;
  } else if (type === 'roastedPepper') {
    // 3 Glossy Fire-Roasted Crimson Red Bell Pepper Strips
    const pepperMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      roughness: 0.16,
      clearcoat: 0.92
    });
    const charMat = new THREE.MeshStandardMaterial({ color: 0x29150b, roughness: 0.9 });
    [-0.16, 0, 0.16].forEach((pz, i) => {
      const strip = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 10, 18, Math.PI * 0.85), pepperMat);
      strip.rotation.x = Math.PI / 2;
      strip.rotation.z = (i - 1) * 0.9 + 0.3;
      strip.position.set((i - 1) * 0.05, 0.042 + (i % 2) * 0.012, pz * 0.45);
      strip.castShadow = true;
      const charDot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), charMat);
      charDot.position.set(0.18, 0.045, 0.05);
      strip.add(charDot);
      group.add(strip);
    });
    height = 0.056;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.37, 0.058, 28),
      new THREE.MeshPhysicalMaterial({ map: tex.tomatoMap, roughness: 0.12, clearcoat: 0.9 })
    );
    mesh.position.y = 0.03;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.06;
  } else if (type === 'onion') {
    const purpleMat = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, roughness: 0.18, clearcoat: 0.5 });
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xfaf5ff, roughness: 0.22, clearcoat: 0.4 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.036, 12, 28), purpleMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.set(-0.02, 0.038, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 12, 24), whiteMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.set(0.05, 0.044, -0.03);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    height = 0.058;
  } else if (type === 'mayo') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, roughness: 0.10, clearcoat: 1.0 })));
    height = 0.044;
  } else if (type === 'ketchup') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.044;
  } else if (type === 'mustard') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.10, clearcoat: 0.95 })));
    height = 0.044;
  } else if (type === 'ranch') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.ranchMap, roughness: 0.12, clearcoat: 0.9 })));
    height = 0.044;
  } else if (type === 'bbq') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0x5c1d06, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.044;
  } else if (type === 'sriracha') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0x7c1d06, emissiveIntensity: 0.25, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.044;
  } else if (type === 'garlicMayo') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.garlicMayoMap, roughness: 0.12, clearcoat: 0.92 })));
    height = 0.044;
  } else if (type === 'honeyMustard') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xd97706, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.044;
  } else if (type === 'burntPatty') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39, 0.38, 0.13, 20),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.pattyBump, bumpScale: 0.034, roughness: 0.96 })
    );
    mesh.position.y = 0.065;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x262626, false);
    height = 0.13;
  } else if (type === 'burntBread') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.40, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.bunBump, bumpScale: 0.025, roughness: 0.98 })
    );
    dome.scale.y = 0.65;
    dome.castShadow = true;
    group.add(dome);
    addSpoiledAura(group, 0x3f3f46, false);
    height = 0.19;
  } else if (type === 'burntSausage') {
    const mat = new THREE.MeshStandardMaterial({ map: tex.burntMap, roughness: 0.95 });
    [-0.16, 0.02, 0.17].forEach((oz, i) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.36, 6, 12), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (i - 1) * 0.25;
      link.position.set(0, 0.06, oz);
      link.castShadow = true;
      group.add(link);
    });
    addSpoiledAura(group, 0x1c1917, false);
    height = 0.11;
  } else if (type === 'spoiledTomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.36, 0.058, 18),
      new THREE.MeshStandardMaterial({ map: tex.spoiledTomatoMap, roughness: 0.86 })
    );
    mesh.position.y = 0.03;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.058;
  } else if (type === 'rottenLettuce') {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.27, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.92 })
    );
    mesh.scale.set(1.3, 0.35, 1.2);
    mesh.position.y = 0.058;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.068;
  } else if (type === 'moldyCheese') {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.60, 0.034, 0.60),
      new THREE.MeshStandardMaterial({ map: tex.moldyCheeseMap, roughness: 0.85 })
    );
    mesh.position.y = 0.026;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x22c55e, true);
    height = 0.048;
  } else if (type === 'rottenOnion') {
    // Wilted Brownish-Olive Spoiled Onion Rings + Flies
    const rotMat = new THREE.MeshStandardMaterial({ color: 0x574c2c, roughness: 0.88 });
    const moldMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.9 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 10, 22), rotMat);
    r1.rotation.x = Math.PI / 2 + 0.08;
    r1.position.set(-0.02, 0.042, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 10, 18), moldMat);
    r2.rotation.x = Math.PI / 2 - 0.1;
    r2.position.set(0.06, 0.046, -0.04);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.06;
  } else if (type === 'spoiledSauce') {
    // Bubbling Toxic Green-Brown Spoiled Sauce Swirl + Flies
    group.add(
      createSauceSwirl(
        new THREE.MeshPhysicalMaterial({ map: tex.spoiledSauceMap, roughness: 0.25, clearcoat: 0.7 }),
        true
      )
    );
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.05;
  }

  group.userData.layerHeight = height;
  return group;
}

/**
 * Builds the larger, longer 4-lane warm-yellow commercial kitchen:
 * - Wide 4-lane conveyor: width = 3.96, length = 13.2 (z = -10.60 to z = +2.60)
 * - Real 3D recessed dark Drop-Chute Pit (z = +2.60 to +3.55) so untouched items
 *   tip nose-down over the roller and fall cleanly AWAY from the player's burger!
 * - Separate Front Prep Counter Ledge (z = +3.55 to +5.35) with centered Maple Prep Board at handZ = 4.35
 * - Peeking Red Step Trash Can at the right edge (x = +2.50) & Brass Service Bell on the left (x = -2.46)
 */
export function buildKitchenEnvironment(scene, lanes, handZ) {
  const tex = createKitchenTextures();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdbe3ec,
    bumpMap: tex.steelBump,
    bumpScale: 0.004,
    metalness: 0.78,
    roughness: 0.24
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x27303f,
    metalness: 0.80,
    roughness: 0.32
  });
  const forestCabMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.34,
    metalness: 0.06
  });
  const warmCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.28
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.22
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    metalness: 0.84,
    roughness: 0.22
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.woodMap,
    roughness: 0.50,
    metalness: 0.04
  });
  const wallMat = new THREE.MeshPhysicalMaterial({
    map: tex.tileMap,
    bumpMap: tex.tileBump,
    bumpScale: 0.012,
    roughness: 0.24,
    clearcoat: 0.35
  });

  // --- 1. Deep Enclosed Warm-Yellow Tiled Kitchen Room ---
  const backWallZ = -11.35;
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(16, 11.5), wallMat);
  backWall.position.set(0, 3.8, backWallZ);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(21, 11.5), wallMat);
  leftWall.position.set(-5.6, 3.8, -1.6);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(21, 11.5), wallMat);
  rightWall.position.set(5.6, 3.8, -1.6);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.55, 0.85), oakMat);
  ceilingBeam.position.set(0, 6.6, backWallZ + 0.4);
  scene.add(ceilingBeam);

  // --- 2. Back Kitchen Counter, Glowing Built-In Oven & Teal Cabinets ---
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.5, 1.25), forestCabMat);
  backCounterBase.position.set(0, 0.75, backWallZ + 0.65);
  scene.add(backCounterBase);

  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.12, 1.34), warmCreamMat);
  backCounterTop.position.set(0, 1.54, backWallZ + 0.68);
  scene.add(backCounterTop);

  const ovenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.2),
    new THREE.MeshStandardMaterial({ map: createOvenFrontTexture(), roughness: 0.3 })
  );
  ovenFace.position.set(-3.15, 0.76, backWallZ + 1.28);
  scene.add(ovenFace);

  [-4.55, 2.85].forEach((cx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.08, 0.05), forestCabMat);
    door.position.set(cx, 0.76, backWallZ + 1.28);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), brassMat);
    knob.position.set(cx + 0.30, 0.96, backWallZ + 1.33);
    scene.add(door, knob);
  });

  // --- 3. Sunlit Window + Bistro Valance + Knife Rack + Wall Clock ---
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.55, 0.12), warmCreamMat);
  winFrame.position.set(-3.55, 3.75, backWallZ + 0.10);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.84, 1.34),
    new THREE.MeshBasicMaterial({ map: createWindowTexture() })
  );
  winGlass.position.set(-3.55, 3.75, backWallZ + 0.17);
  const valance = new THREE.Mesh(
    new THREE.BoxGeometry(2.18, 0.34, 0.22),
    new THREE.MeshStandardMaterial({ map: tex.checkerMap, roughness: 0.72 })
  );
  valance.position.set(-3.55, 4.42, backWallZ + 0.22);
  scene.add(winFrame, winGlass, valance);

  const knifeBar = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.05), darkSteelMat);
  knifeBar.position.set(-3.50, 2.55, backWallZ + 0.08);
  scene.add(knifeBar);
  [-3.84, -3.50, -3.16].forEach((kx, i) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32 - i * 0.03, 0.015), steelMat);
    blade.position.set(kx, 2.52, backWallZ + 0.12);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.17, 0.03), darkSteelMat);
    grip.position.set(kx, 2.28, backWallZ + 0.12);
    scene.add(blade, grip);
  });

  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.06, 24),
    new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.25 })
  );
  clockDisc.rotation.x = Math.PI / 2;
  clockDisc.position.set(2.95, 4.85, backWallZ + 0.10);
  scene.add(clockDisc);

  // --- 4. Wide 4-Chute Commercial Range Hood + Backlit Brand Sign ---
  const hood = new THREE.Mesh(new THREE.BoxGeometry(4.85, 1.2, 1.6), steelMat);
  hood.position.set(0, 3.85, backWallZ + 0.85);
  hood.castShadow = true;
  scene.add(hood);

  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.2, 0.9), steelMat);
  hoodChimney.position.set(0, 5.4, backWallZ + 0.50);
  scene.add(hoodChimney);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(4.45, 0.06, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffc864, emissiveIntensity: 1.9 })
  );
  ledStrip.position.set(0, 3.22, backWallZ + 1.55);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture('BURGER KITCHEN'),
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
    roughness: 0.28
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 0.78), brandSignMat);
  brandSign.position.set(0, 3.85, backWallZ + 1.66);
  scene.add(brandSign);

  // --- 5. Three Rows of Colorful Enamel Pendant Lamps Down the Long Kitchen ---
  [-7.8, -4.0, -0.2].forEach((pz, rowIdx) => {
    [
      { x: -2.25, col: rowIdx % 2 === 0 ? 0xdc2626 : 0x0d9488 },
      { x: 0.0,   col: 0xeab308 },
      { x: 2.25,  col: rowIdx % 2 === 0 ? 0x0d9488 : 0xdc2626 }
    ].forEach(({ x, col }) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.9, 8), darkSteelMat);
      cord.position.set(x, 5.7, pz);
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.27, 20, 1, true),
        new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, clearcoat: 0.6, side: THREE.DoubleSide })
      );
      shade.position.set(x, 4.72, pz);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.092, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      bulb.position.set(x, 4.64, pz);
      scene.add(cord, shade, bulb);
    });
  });

  // --- 6. Back-Counter Appliances (Espresso, Toaster, Pans, Spice Shelf, Retro Fridge) ---
  const espressoBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.58, 0.40),
    new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.2, clearcoat: 0.8 })
  );
  espressoBody.position.set(-2.95, 1.88, backWallZ + 0.80);
  const espressoTray = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.48), steelMat);
  espressoTray.position.set(-2.95, 1.62, backWallZ + 0.84);
  const coffeeMug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.058, 0.13, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.18, clearcoat: 0.7 })
  );
  coffeeMug.position.set(-2.95, 1.72, backWallZ + 0.96);
  scene.add(espressoBody, espressoTray, coffeeMug);

  const toaster = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.32, 0.30),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.2, clearcoat: 0.8 })
  );
  toaster.position.set(-3.82, 1.74, backWallZ + 0.80);
  const toast = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.16, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xc26919, roughness: 0.8 })
  );
  toast.position.set(-3.82, 1.94, backWallZ + 0.80);
  scene.add(toaster, toast);

  [-2.82, 2.82].forEach((px, idx) => {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.25, 0.06, 20),
      idx === 0 ? copperMat : new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.25, clearcoat: 0.6 })
    );
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.75, backWallZ + 0.60);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.40, 0.03), darkSteelMat);
    handle.position.set(px, 3.06, backWallZ + 0.60);
    scene.add(pan, handle);
  });

  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.58), oakMat);
  rightShelf.position.set(3.75, 3.45, backWallZ + 0.38);
  scene.add(rightShelf);

  [0xdc2626, 0xeab308, 0x16a34a, 0x0284c7].forEach((col, i) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.076, 0.22, 12),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.8 })
    );
    jar.position.set(3.10 + i * 0.21, 3.60, backWallZ + 0.44);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.048, 12), oakMat);
    cap.position.set(3.10 + i * 0.21, 3.72, backWallZ + 0.44);
    scene.add(jar, cap);
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.11, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 })
  );
  pot.position.set(4.28, 3.60, backWallZ + 0.44);
  const basil = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.22, 1),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 })
  );
  basil.position.set(4.28, 3.80, backWallZ + 0.44);
  scene.add(pot, basil);

  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 3.05, 1.1),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, clearcoat: 0.8 })
  );
  fridgeBody.position.set(4.05, 1.55, backWallZ + 0.85);
  const fridgeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.76, 10), steelMat);
  fridgeHandle.position.set(3.45, 2.0, backWallZ + 1.44);
  scene.add(fridgeBody, fridgeHandle);

  [0xfacc15, 0x38bdf8, 0x4ade80].forEach((col, i) => {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.19, 0.02),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
    );
    note.position.set(3.80 + i * 0.23, 2.48 - (i % 2) * 0.20, backWallZ + 1.42);
    scene.add(note);
  });

  // --- 7. SPLIT ISLAND COUNTER + REAL 3D RECESSED DROP-CHUTE PIT ---
  // 7A. Main Rear Counter supporting the 13.2-long Conveyor & Side Appliances (z = -10.8 to +2.60)
  const mainCounterBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.4, 13.4), oakMat);
  mainCounterBase.position.set(0, -0.70, -4.10);
  mainCounterBase.receiveShadow = true;
  scene.add(mainCounterBase);

  const mainCounterTrim = new THREE.Mesh(new THREE.BoxGeometry(10.64, 0.08, 13.44), steelMat);
  mainCounterTrim.position.set(0, -0.02, -4.10);
  scene.add(mainCounterTrim);

  // 7B. Dark Recessed Drop-Chute Pit (z = +2.60 to +3.55)
  // Untouched items tip nose-down off the front roller and drop right into this pit!
  const dropPitBottom = new THREE.Mesh(
    new THREE.PlaneGeometry(4.24, 1.0),
    new THREE.MeshStandardMaterial({ map: createDropGapTexture(), roughness: 0.75 })
  );
  dropPitBottom.rotation.x = -Math.PI / 2;
  dropPitBottom.position.set(0, -0.58, 3.08);
  scene.add(dropPitBottom);

  const pitWallMat = new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.7, metalness: 0.35 });
  const pitBackWall = new THREE.Mesh(new THREE.PlaneGeometry(4.24, 0.64), pitWallMat);
  pitBackWall.position.set(0, -0.28, 2.60);
  scene.add(pitBackWall);

  // Side counter bridges flanking the drop-gap (keeps counter solid under left/right equipment)
  [-3.70, 3.70].forEach((bx) => {
    const sideBridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 1.0), oakMat);
    sideBridge.position.set(bx, -0.70, 3.08);
    scene.add(sideBridge);
  });

  // 7C. Dedicated Front Prep Counter Ledge (z = +3.55 to +5.45) for the Stationary Burger!
  const frontLedgeBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.4, 1.90), oakMat);
  frontLedgeBase.position.set(0, -0.70, 4.50);
  frontLedgeBase.receiveShadow = true;
  scene.add(frontLedgeBase);

  const frontLedgeTrim = new THREE.Mesh(new THREE.BoxGeometry(10.64, 0.08, 1.94), steelMat);
  frontLedgeTrim.position.set(0, -0.02, 4.50);
  scene.add(frontLedgeTrim);

  // Stainless lip dividing the recessed pit from the front prep counter
  const pitFrontRim = new THREE.Mesh(new THREE.BoxGeometry(4.28, 0.09, 0.08), steelMat);
  pitFrontRim.position.set(0, 0.01, 3.55);
  scene.add(pitFrontRim);

  // --- 8. LEFT SIDE KITCHEN EQUIPMENT (Outside -2.04 rail, x ~ -2.80) ---
  // 8A. Dual-Basket Commercial Deep Fryer with Fries (Back-Left, z = -7.0)
  const fryerBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, 1.32), steelMat);
  fryerBody.position.set(-2.82, 0.37, -7.0);
  const fryerFront = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.64),
    new THREE.MeshStandardMaterial({ map: createFryerFrontTexture(), roughness: 0.3 })
  );
  fryerFront.position.set(-2.82, 0.37, -6.33);
  scene.add(fryerBody, fryerFront);

  const fryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  [-3.06, -2.58].forEach((bx) => {
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.70), darkSteelMat);
    basket.position.set(bx, 0.80, -7.04);
    const bHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    bHandle.position.set(bx, 0.86, -6.54);
    scene.add(basket, bHandle);

    for (let f = 0; f < 5; f++) {
      const fry = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.045), fryMat);
      fry.position.set(bx + (f - 2) * 0.055, 0.90, -7.0 + (f % 2) * 0.12);
      fry.rotation.z = (f - 2) * 0.12;
      scene.add(fry);
    }
  });

  // 8B. Sizzling Flat-Top Griddle + Burner Knobs + Steam (Mid-Left, z = -2.4)
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.26, 2.05), steelMat);
  grillFrame.position.set(-2.82, 0.13, -2.40);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.04, 1.84),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-2.82, 0.27, -2.40);
  scene.add(grillFrame, grillPlate);

  [-3.08, -2.82, -2.56].forEach((kx) => {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.3 })
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.14, -1.36);
    scene.add(knob);
  });

  [-2.95, -2.35, -1.80].forEach((gz) => {
    const gp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0x4e1f0e, roughness: 0.55 })
    );
    gp.position.set(-2.82, 0.31, gz);
    scene.add(gp);
  });

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.088, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 0.28 });
  for (let s = 0; s < 8; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -2.82 + (Math.random() - 0.5) * 0.45,
      0.38 + Math.random() * 1.2,
      -2.40 + (Math.random() - 0.5) * 1.1
    );
    puff.userData.speed = 0.38 + Math.random() * 0.24;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // 8C. Stainless Topping Prep Bowls (Front-Mid-Left, z = +0.65)
  [
    { z: 0.20, col: 0x22c55e },
    { z: 0.90, col: 0xdc2626 },
    { z: 1.60, col: 0xfacc15 }
  ].forEach(({ z, col }) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.19, 0.14, 16), steelMat);
    bowl.position.set(-2.72, 0.08, z);
    const fill = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
    );
    fill.position.set(-2.72, 0.11, z);
    scene.add(bowl, fill);
  });

  // --- 9. RIGHT SIDE KITCHEN EQUIPMENT (Outside +2.04 rail, x ~ +2.80) ---
  // 9A. 3-Tank Colorful Juice & Milkshake Dispenser (Back-Right, z = -6.8)
  const dispBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 1.45), steelMat);
  dispBase.position.set(2.82, 0.17, -6.8);
  scene.add(dispBase);

  [
    { z: -7.22, col: 0xf97316 },
    { z: -6.80, col: 0xef4444 },
    { z: -6.38, col: 0xfacc15 }
  ].forEach(({ z, col }) => {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.62, 16),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 0.9, transparent: true, opacity: 0.88 })
    );
    tank.position.set(2.80, 0.65, z);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.06, 16), darkSteelMat);
    cap.position.set(2.80, 0.98, z);
    scene.add(tank, cap);
  });

  // 9B. Colorful Squeeze Bottle Rack & Veggie Cutting Board (Mid-Right, z = -2.2)
  const sideCutBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.80, 0.05, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.58 })
  );
  sideCutBoard.position.set(2.74, 0.03, -0.75);
  scene.add(sideCutBoard);

  const bottleDefs = [
    { x: 2.58, z: -3.25, col: 0xdc2626 }, // Ketchup
    { x: 2.88, z: -3.12, col: 0xeab308 }, // Mustard
    { x: 2.58, z: -2.85, col: 0xfffbeb }, // Mayo
    { x: 2.88, z: -2.72, col: 0x22c55e }, // Ranch
    { x: 2.58, z: -2.42, col: 0x6b2108 }, // BBQ
    { x: 2.88, z: -2.30, col: 0xf97316 }  // Sriracha
  ];
  bottleDefs.forEach(({ x, z, col }) => {
    const bMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.31, 14), bMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.11, 12), bMat);
    body.position.set(x, 0.16, z);
    tip.position.set(x, 0.37, z);
    body.castShadow = true;
    scene.add(body, tip);
  });

  // 9C. Stacked Branded Takeout Burger Boxes (Front-Mid-Right, z = +1.1)
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  for (let b = 0; b < 4; b++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.56), boxMat);
    box.position.set(2.76, 0.08 + b * 0.145, 1.10);
    box.rotation.y = (b % 2 === 0 ? 1 : -1) * 0.08;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.57, 0.036, 0.57), stripeMat);
    band.position.set(2.76, 0.08 + b * 0.145, 1.10);
    band.rotation.y = box.rotation.y;
    scene.add(box, band);
  }

  // --- 10. WIDER & LONGER 4-LANE Commercial Conveyor Belt (3.96 wide × 13.2 long!) ---
  const beltLength = 13.2;
  const beltCenterZ = -4.0; // Spans z = -10.60 to z = +2.60

  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.96, 0.14, beltLength),
    new THREE.MeshStandardMaterial({
      map: tex.beltMap,
      bumpMap: tex.beltBump,
      bumpScale: 0.012,
      roughness: 0.50,
      metalness: 0.18
    })
  );
  beltMesh.position.set(0, 0.07, beltCenterZ);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  // Rotating Front Stainless Belt Roller at z = +2.62 (items bend down & tip over this!)
  const frontRoller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 4.04, 18),
    steelMat
  );
  frontRoller.rotation.z = Math.PI / 2;
  frontRoller.position.set(0, 0.075, 2.62);
  scene.add(frontRoller);

  // Brushed Stainless Side Rails (x = ±2.04)
  [-2.04, 2.04].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.27, beltLength + 0.18), steelMat);
    rail.position.set(x, 0.14, beltCenterZ);
    rail.castShadow = true;
    scene.add(rail);
  });

  // Subtle Glowing Lane Alignment Strip (visible in Slide Mode only)
  const laneHighlightMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 1.55),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      depthWrite: false
    })
  );
  laneHighlightMesh.rotation.x = -Math.PI / 2;
  laneHighlightMesh.position.set(0, 0.152, 1.82);
  laneHighlightMesh.visible = false;
  scene.add(laneHighlightMesh);

  // --- 11. 4 Wide Overhead Stainless Food Chutes ---
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 1.32, 22), steelMat);
    chute.position.set(laneX, 2.25, -10.45);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 22), darkSteelMat);
    lip.position.set(laneX, 1.62, -10.27);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // --- 12. Front Maple Prep Board (Clearly Separated Across the Drop-Gap at z = handZ) ---
  const prepBoardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.08, 1.05),
    new THREE.MeshStandardMaterial({ map: createPrepBoardTexture(), roughness: 0.45 })
  );
  prepBoardMesh.position.set(0, 0.05, handZ);
  prepBoardMesh.receiveShadow = true;
  scene.add(prepBoardMesh);

  // --- 13. Front-Left Compact Serving Pass Mat & Brass Service Bell (Balances Right Edge) ---
  const servePos = new THREE.Vector3(-2.42, 0.12, 4.25);
  const bellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.06, 20), darkSteelMat);
  bellBase.position.set(-2.38, 0.04, 4.02);
  const bellDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    brassMat
  );
  bellDome.position.set(-2.38, 0.07, 4.02);
  const bellPin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 12), darkSteelMat);
  bellPin.position.set(-2.38, 0.25, 4.02);
  scene.add(bellBase, bellDome, bellPin);

  // --- 14. Right-Edge Peeking Bright-Red Step Trash Can (x = +2.50 so part peeks visibly in!) ---
  const trashPos = new THREE.Vector3(2.50, 0.0, 4.18);
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.copy(trashPos);

  const customTrash = getCustomModelClone('trashCan');
  const trashLidPivot = new THREE.Group();
  trashLidPivot.position.set(0, 0.84, -0.30);

  if (customTrash) {
    trashBinGroup.add(customTrash);
  } else {
    const trashBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.30, 0.82, 24),
      new THREE.MeshPhysicalMaterial({ map: createTrashLabelTexture(), roughness: 0.26, clearcoat: 0.65 })
    );
    trashBody.rotation.y = -Math.PI / 2;
    trashBody.position.y = 0.41;
    trashBody.castShadow = true;
    trashBinGroup.add(trashBody);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.026, 10, 24), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.82;
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), darkSteelMat);
    pedal.position.set(0, 0.04, 0.30);
    trashBinGroup.add(rim, pedal);

    const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.065, 24), steelMat);
    trashLid.position.set(0, 0, 0.30);
    const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.045), darkSteelMat);
    lidHandle.position.set(0, 0.045, 0.30);
    trashLidPivot.add(trashLid, lidHandle);
  }

  trashBinGroup.add(trashLidPivot);
  scene.add(trashBinGroup);

  return {
    beltTexture: tex.beltMap,
    beltBump: tex.beltBump,
    brandSignMat,
    frontRoller,
    laneHighlightMesh,
    trashLidPivot,
    trashTargetPos: new THREE.Vector3(trashPos.x, 0.72, trashPos.z),
    serveTargetPos: servePos,
    prepBoardMesh,
    steamParticles
  };
}

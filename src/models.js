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
  createFryerFrontTexture
} from './textures.js';
import { getCustomModelClone } from './modelLoader.js';

let foodTexCache = null;

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

function createSauceSwirl(material) {
  const grp = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 5.2;
    const r = 0.04 + t * 0.25;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.025 + Math.sin(t * Math.PI) * 0.015, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, 0.032, 10, false), material);
  mesh.castShadow = true;
  grp.add(mesh);

  const dropGeo = new THREE.SphereGeometry(0.028, 8, 8);
  dropGeo.scale(1, 0.55, 1);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const drop = new THREE.Mesh(dropGeo, material);
    drop.position.set(Math.cos(a) * 0.30, 0.018, Math.sin(a) * 0.30);
    grp.add(drop);
  }
  return grp;
}

function addSpoiledAura(group, colorHex, withFlies = false) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.056 + i * 0.01, 8, 8), mat);
    s.position.set((Math.random() - 0.5) * 0.30, 0.16 + i * 0.12, (Math.random() - 0.5) * 0.30);
    group.add(s);
    puffs.push(s);
  }
  if (withFlies) {
    const flyMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const flies = [];
    for (let f = 0; f < 3; f++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), flyMat);
      fly.userData.phase = f * 2.1;
      group.add(fly);
      flies.push(fly);
    }
    group.userData.flies = flies;
  }
  group.userData.spoiledPuffs = puffs;
}

/**
 * Loads real artist .glb from public/models/<type>.glb if uploaded;
 * otherwise builds glossy clearcoat PBR food meshes.
 */
export function createFoodMesh(type) {
  const customGlb = getCustomModelClone(type);
  if (customGlb) {
    if (type.startsWith('burnt')) addSpoiledAura(customGlb, 0x262626, false);
    if (type === 'spoiledTomato' || type === 'rottenLettuce' || type === 'moldyCheese') {
      addSpoiledAura(customGlb, 0x84cc16, true);
    }
    return customGlb;
  }

  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.10;

  if (type === 'bottomBun') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.34, 0.14, 30),
      new THREE.MeshPhysicalMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.009, roughness: 0.52, clearcoat: 0.15 })
    );
    mesh.position.y = 0.07;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.14;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshPhysicalMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.008, roughness: 0.34, clearcoat: 0.55 })
    );
    dome.scale.y = 0.68;
    dome.castShadow = dome.receiveShadow = true;
    group.add(dome);

    const seedGeo = new THREE.SphereGeometry(0.017, 6, 6);
    seedGeo.scale(1.6, 0.5, 0.9);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.38 });
    for (let i = 0; i < 30; i++) {
      const phi = 0.15 + Math.random() * 0.62;
      const theta = (i / 30) * Math.PI * 2 + Math.random() * 0.2;
      const r = 0.392;
      const seed = new THREE.Mesh(seedGeo, seedMat);
      seed.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.68, r * Math.sin(phi) * Math.sin(theta));
      seed.lookAt(0, 0, 0);
      group.add(seed);
    }
    height = 0.21;
  } else if (type === 'patty') {
    const geo = new THREE.CylinderGeometry(0.40, 0.39, 0.14, 32, 3);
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
    mesh.position.y = 0.07;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.14;
  } else if (type === 'chicken') {
    const geo = new THREE.SphereGeometry(0.39, 28, 16);
    geo.scale(1.08, 0.30, 0.94);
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
    mesh.position.y = 0.08;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.145;
  } else if (type === 'sausage') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.sausageMap, roughness: 0.28, clearcoat: 0.55 });
    [-0.18, 0, 0.18].forEach((offset, idx) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 8, 16), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (idx - 1) * 0.12;
      link.position.set(0, 0.072, offset);
      link.castShadow = true;
      group.add(link);
    });
    height = 0.125;
  } else if (type === 'bacon') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.baconMap, roughness: 0.28, clearcoat: 0.65 });
    [-0.11, 0.11].forEach((oz, idx) => {
      const geo = new THREE.BoxGeometry(0.68, 0.025, 0.17, 16, 1, 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setY(i, pos.getY(i) + Math.sin(x * 16 + idx * 1.4) * 0.025);
      }
      geo.computeVertexNormals();
      const strip = new THREE.Mesh(geo, mat);
      strip.position.set(0, 0.035, oz);
      strip.rotation.y = idx === 0 ? 0.22 : -0.18;
      strip.castShadow = true;
      group.add(strip);
    });
    height = 0.055;
  } else if (type === 'cheese') {
    const geo = new THREE.BoxGeometry(0.62, 0.028, 0.62, 12, 1, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const droop = dist > 0.24 ? Math.pow(dist - 0.24, 1.5) * 0.48 : 0;
      pos.setY(i, y - droop);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.18, clearcoat: 0.72 })
    );
    mesh.position.y = 0.035;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.044;
  } else if (type === 'friedEgg') {
    const whiteGeo = new THREE.CylinderGeometry(0.36, 0.37, 0.035, 24);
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
    white.position.y = 0.02;
    white.castShadow = true;

    const yolk = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.08, clearcoat: 1.0 })
    );
    yolk.scale.y = 0.65;
    yolk.position.set(0.03, 0.032, -0.02);
    yolk.castShadow = true;
    group.add(white, yolk);
    height = 0.085;
  } else if (type === 'mushroom') {
    const capMat = new THREE.MeshPhysicalMaterial({ color: 0x78553b, roughness: 0.32, clearcoat: 0.45 });
    const gillMat = new THREE.MeshStandardMaterial({ color: 0xd6c3ad, roughness: 0.5 });
    [[-0.14, -0.08, 0.3], [0.15, -0.05, -0.5], [0.0, 0.14, 1.2]].forEach(([mx, mz, rot]) => {
      const slice = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16, 1, false, 0, Math.PI), capMat);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.036, 0.12), gillMat);
      stem.position.z = -0.06;
      slice.add(cap, stem);
      slice.position.set(mx, 0.024, mz);
      slice.rotation.y = rot;
      group.add(slice);
    });
    height = 0.05;
  } else if (type === 'avocado') {
    const fleshMat = new THREE.MeshPhysicalMaterial({ color: 0xa3e635, roughness: 0.28, clearcoat: 0.45 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.5 });
    [-0.14, 0, 0.14].forEach((az, i) => {
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.12), fleshMat);
      wedge.position.set((i - 1) * 0.04, 0.026, az);
      wedge.rotation.y = 0.18 * (i - 1);
      const rind = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.042, 0.02), skinMat);
      rind.position.z = 0.055;
      wedge.add(rind);
      wedge.castShadow = true;
      group.add(wedge);
    });
    height = 0.052;
  } else if (type === 'lettuce') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.lettuceMap, roughness: 0.30, clearcoat: 0.35, side: THREE.DoubleSide });
    [0, 0.024].forEach((yOff, idx) => {
      const geo = new THREE.RingGeometry(0.04, 0.44, 36, 3);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        const r = Math.hypot(x, z), a = Math.atan2(z, x);
        pos.setY(i, 0.032 + yOff + Math.sin(a * 11 + idx * 1.4) * 0.036 * (r / 0.42));
      }
      geo.computeVertexNormals();
      const layer = new THREE.Mesh(geo, mat);
      layer.castShadow = true;
      group.add(layer);
    });
    height = 0.075;
  } else if (type === 'arugula') {
    const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x166534, roughness: 0.32, clearcoat: 0.25, side: THREE.DoubleSide });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.15, 7), leafMat);
      leaf.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.25;
      leaf.scale.set(1.55, 0.65, 1);
      leaf.position.set(Math.cos(a) * 0.20, 0.035 + (i % 2) * 0.018, Math.sin(a) * 0.20);
      leaf.rotation.z = a;
      leaf.castShadow = true;
      group.add(leaf);
    }
    height = 0.06;
  } else if (type === 'pickles') {
    const mat = new THREE.MeshPhysicalMaterial({ map: tex.pickleMap, roughness: 0.20, clearcoat: 0.65 });
    [[-0.15, -0.10], [0.16, -0.07], [-0.04, 0.15], [0.14, 0.14]].forEach(([ox, oz], idx) => {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.036, 20), mat);
      chip.position.set(ox, 0.02 + idx * 0.005, oz);
      chip.castShadow = true;
      group.add(chip);
    });
    height = 0.046;
  } else if (type === 'jalapeno') {
    const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.2, clearcoat: 0.7 });
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
    [[-0.14, -0.09], [0.15, -0.06], [0.02, 0.14]].forEach(([jx, jz]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 10, 18), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(jx, 0.032, jz);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 10), seedMat);
      core.position.set(jx, 0.03, jz);
      ring.castShadow = true;
      group.add(ring, core);
    });
    height = 0.048;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.055, 28),
      new THREE.MeshPhysicalMaterial({ map: tex.tomatoMap, roughness: 0.12, clearcoat: 0.9 })
    );
    mesh.position.y = 0.028;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.056;
  } else if (type === 'onion') {
    const purpleMat = new THREE.MeshPhysicalMaterial({ color: 0x9333ea, roughness: 0.18, clearcoat: 0.5 });
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xfaf5ff, roughness: 0.22, clearcoat: 0.4 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.034, 12, 28), purpleMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.set(-0.02, 0.036, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 12, 24), whiteMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.set(0.05, 0.042, -0.03);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    height = 0.056;
  } else if (type === 'mayo') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, roughness: 0.10, clearcoat: 1.0 })));
    height = 0.04;
  } else if (type === 'ketchup') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.04;
  } else if (type === 'mustard') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xeab308, roughness: 0.10, clearcoat: 0.95 })));
    height = 0.04;
  } else if (type === 'ranch') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ map: tex.ranchMap, roughness: 0.12, clearcoat: 0.9 })));
    height = 0.04;
  } else if (type === 'bbq') {
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0x5c1d06, roughness: 0.08, clearcoat: 1.0 })));
    height = 0.04;
  } else if (type === 'burntPatty') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.35, 0.12, 20),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.pattyBump, bumpScale: 0.034, roughness: 0.96 })
    );
    mesh.position.y = 0.06;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x262626, false);
    height = 0.12;
  } else if (type === 'burntBread') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.bunBump, bumpScale: 0.025, roughness: 0.98 })
    );
    dome.scale.y = 0.65;
    dome.castShadow = true;
    group.add(dome);
    addSpoiledAura(group, 0x3f3f46, false);
    height = 0.18;
  } else if (type === 'burntSausage') {
    const mat = new THREE.MeshStandardMaterial({ map: tex.burntMap, roughness: 0.95 });
    [-0.15, 0.02, 0.16].forEach((oz, i) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.34, 6, 12), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (i - 1) * 0.25;
      link.position.set(0, 0.055, oz);
      link.castShadow = true;
      group.add(link);
    });
    addSpoiledAura(group, 0x1c1917, false);
    height = 0.10;
  } else if (type === 'spoiledTomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.33, 0.055, 18),
      new THREE.MeshStandardMaterial({ map: tex.spoiledTomatoMap, roughness: 0.86 })
    );
    mesh.position.y = 0.028;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.055;
  } else if (type === 'rottenLettuce') {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.25, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.92 })
    );
    mesh.scale.set(1.3, 0.35, 1.2);
    mesh.position.y = 0.055;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16, true);
    height = 0.065;
  } else if (type === 'moldyCheese') {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.032, 0.56),
      new THREE.MeshStandardMaterial({ map: tex.moldyCheeseMap, roughness: 0.85 })
    );
    mesh.position.y = 0.025;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x22c55e, true);
    height = 0.045;
  }

  group.userData.layerHeight = height;
  return group;
}

/**
 * Builds the 2x LONGER, 4-LANE wide warm-yellow styled restaurant kitchen:
 * - Conveyor spans z = -7.6 to z = +3.1 (length = 10.7, width = 3.52 across 4 lanes)
 * - Front Maple Prep Board sits centered at z = handZ (3.92) for the stationary/sliding burger
 * - Left Serving Pass holds 3 dedicated white ceramic plates (1 per level burger)
 * - Right Bright-Red Step Trash Can sits cleanly outside the +1.82 rail
 * - Full kitchen appliances along both sides: Dual Deep Fryer with fries, Flat-Top Grill,
 *   Drink Dispenser, Condiment Rack, Bun Warmer, Espresso Maker, Toaster, Oven, Fridge & Window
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
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffef8,
    roughness: 0.14,
    clearcoat: 0.85
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.86,
    roughness: 0.24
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
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10.5), wallMat);
  backWall.position.set(0, 3.6, -8.35);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 10.5), wallMat);
  leftWall.position.set(-5.0, 3.6, -0.5);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(18, 10.5), wallMat);
  rightWall.position.set(5.0, 3.6, -0.5);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, 0.8), oakMat);
  ceilingBeam.position.set(0, 6.2, -7.95);
  scene.add(ceilingBeam);

  // --- 2. Back Kitchen Counter, Built-In Oven & Teal Retro Cabinets ---
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.45, 1.2), forestCabMat);
  backCounterBase.position.set(0, 0.72, -7.72);
  scene.add(backCounterBase);

  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.11, 1.28), warmCreamMat);
  backCounterTop.position.set(0, 1.48, -7.68);
  scene.add(backCounterTop);

  const ovenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.18),
    new THREE.MeshStandardMaterial({ map: createOvenFrontTexture(), roughness: 0.3 })
  );
  ovenFace.position.set(-2.65, 0.74, -7.10);
  scene.add(ovenFace);

  [-3.95, 2.20].forEach((cx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.05), forestCabMat);
    door.position.set(cx, 0.74, -7.10);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), brassMat);
    knob.position.set(cx + 0.30, 0.94, -7.05);
    scene.add(door, knob);
  });

  // --- 3. Sunlit Window + Bistro Valance + Knife Strip + Wall Clock ---
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.48, 0.12), warmCreamMat);
  winFrame.position.set(-3.1, 3.55, -8.25);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.74, 1.28),
    new THREE.MeshBasicMaterial({ map: createWindowTexture() })
  );
  winGlass.position.set(-3.1, 3.55, -8.18);
  const valance = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.32, 0.22),
    new THREE.MeshStandardMaterial({ map: tex.checkerMap, roughness: 0.72 })
  );
  valance.position.set(-3.1, 4.18, -8.12);
  scene.add(winFrame, winGlass, valance);

  const knifeBar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.05), darkSteelMat);
  knifeBar.position.set(-3.05, 2.42, -8.28);
  scene.add(knifeBar);
  [-3.38, -3.05, -2.72].forEach((kx, i) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.30 - i * 0.03, 0.015), steelMat);
    blade.position.set(kx, 2.40, -8.24);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.16, 0.03), darkSteelMat);
    grip.position.set(kx, 2.18, -8.24);
    scene.add(blade, grip);
  });

  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.06, 24),
    new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.25 })
  );
  clockDisc.rotation.x = Math.PI / 2;
  clockDisc.position.set(2.45, 4.65, -8.26);
  scene.add(clockDisc);

  // --- 4. Wide 4-Chute Commercial Range Hood + Backlit Brand Sign ---
  const hood = new THREE.Mesh(new THREE.BoxGeometry(4.35, 1.15, 1.55), steelMat);
  hood.position.set(0, 3.65, -7.50);
  hood.castShadow = true;
  scene.add(hood);

  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.1, 0.85), steelMat);
  hoodChimney.position.set(0, 5.15, -7.85);
  scene.add(hoodChimney);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(4.0, 0.06, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffc864, emissiveIntensity: 1.9 })
  );
  ledStrip.position.set(0, 3.05, -6.82);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture('BURGER KITCHEN'),
    emissive: 0xd97706,
    emissiveIntensity: 0.22,
    roughness: 0.28
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.72), brandSignMat);
  brandSign.position.set(0, 3.65, -6.71);
  scene.add(brandSign);

  // --- 5. Two Rows of Colorful Enamel Pendant Lamps (Deep Kitchen Lighting) ---
  [-4.6, -0.4].forEach((pz, rowIdx) => {
    [
      { x: -2.0, col: rowIdx === 0 ? 0xdc2626 : 0x0d9488 },
      { x: 0.0,  col: 0xeab308 },
      { x: 2.0,  col: rowIdx === 0 ? 0x0d9488 : 0xdc2626 }
    ].forEach(({ x, col }) => {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.8, 8), darkSteelMat);
      cord.position.set(x, 5.5, pz);
      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.30, 0.26, 20, 1, true),
        new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, clearcoat: 0.6, side: THREE.DoubleSide })
      );
      shade.position.set(x, 4.58, pz);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      bulb.position.set(x, 4.50, pz);
      scene.add(cord, shade, bulb);
    });
  });

  // --- 6. Back-Counter Appliances (Espresso Maker, Toaster, Spice Shelf, Retro Red Fridge) ---
  const espressoBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.56, 0.38),
    new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.2, clearcoat: 0.8 })
  );
  espressoBody.position.set(-2.45, 1.80, -7.56);
  const espressoTray = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.46), steelMat);
  espressoTray.position.set(-2.45, 1.56, -7.52);
  const coffeeMug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.055, 0.12, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.18, clearcoat: 0.7 })
  );
  coffeeMug.position.set(-2.45, 1.65, -7.40);
  scene.add(espressoBody, espressoTray, coffeeMug);

  const toaster = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.30, 0.28),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.2, clearcoat: 0.8 })
  );
  toaster.position.set(-3.28, 1.68, -7.56);
  const toast = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.15, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xc26919, roughness: 0.8 })
  );
  toast.position.set(-3.28, 1.86, -7.56);
  scene.add(toaster, toast);

  // Hanging Copper & Red Skillets flanking the wide hood
  [-2.42, 2.42].forEach((px, idx) => {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.23, 0.06, 20),
      idx === 0 ? copperMat : new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.25, clearcoat: 0.6 })
    );
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.62, -7.75);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.03), darkSteelMat);
    handle.position.set(px, 2.92, -7.75);
    scene.add(pan, handle);
  });

  // Right Wall Spice Shelf + Jars + Potted Green Basil
  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.56), oakMat);
  rightShelf.position.set(3.25, 3.25, -7.98);
  scene.add(rightShelf);

  [0xdc2626, 0xeab308, 0x16a34a, 0x0284c7].forEach((col, i) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.21, 12),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.8 })
    );
    jar.position.set(2.62 + i * 0.20, 3.39, -7.90);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.045, 12), oakMat);
    cap.position.set(2.62 + i * 0.20, 3.51, -7.90);
    scene.add(jar, cap);
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.10, 0.20, 14),
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 })
  );
  pot.position.set(3.75, 3.39, -7.90);
  const basil = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.20, 1),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 })
  );
  basil.position.set(3.75, 3.58, -7.90);
  scene.add(pot, basil);

  // Retro Cherry-Red Commercial Fridge on Right Back Corner
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 2.90, 1.05),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, clearcoat: 0.8 })
  );
  fridgeBody.position.set(3.55, 1.48, -7.50);
  const fridgeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 10), steelMat);
  fridgeHandle.position.set(2.98, 1.92, -6.94);
  scene.add(fridgeBody, fridgeHandle);

  [0xfacc15, 0x38bdf8, 0x4ade80].forEach((col, i) => {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.02),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
    );
    note.position.set(3.32 + i * 0.22, 2.38 - (i % 2) * 0.20, -6.96);
    scene.add(note);
  });

  // --- 7. Massive 2x Longer Butcher-Block Prep Island Counter ---
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.35, 13.8), oakMat);
  counterBase.position.set(0, -0.68, -1.05);
  counterBase.receiveShadow = true;
  scene.add(counterBase);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(9.24, 0.08, 13.84), steelMat);
  counterTrim.position.set(0, -0.02, -1.05);
  scene.add(counterTrim);

  // --- 8. LEFT SIDE KITCHEN EQUIPMENT (Along x = -2.45, Filling 2x Depth!) ---

  // 8A. Dual-Basket Commercial Deep Fryer with Crispy Golden Fries (Back-Left, z = -4.5)
  const fryerBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 1.25), steelMat);
  fryerBody.position.set(-2.52, 0.36, -4.55);
  const fryerFront = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.62),
    new THREE.MeshStandardMaterial({ map: createFryerFrontTexture(), roughness: 0.3 })
  );
  fryerFront.position.set(-2.52, 0.36, -3.92);
  scene.add(fryerBody, fryerFront);

  // Oil wells + Twin Chrome Fry Baskets + Golden Fries
  const fryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });
  [-2.76, -2.28].forEach((bx) => {
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.68), darkSteelMat);
    basket.position.set(bx, 0.78, -4.58);
    const bHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    bHandle.position.set(bx, 0.84, -4.08);
    scene.add(basket, bHandle);

    // Golden French fries peeking out of basket
    for (let f = 0; f < 5; f++) {
      const fry = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.045), fryMat);
      fry.position.set(bx + (f - 2) * 0.055, 0.88, -4.55 + (f % 2) * 0.12);
      fry.rotation.z = (f - 2) * 0.12;
      scene.add(fry);
    }
  });

  // 8B. Sizzling Flat-Top Griddle + Orange Burner Knobs + Steam (Mid-Left, z = -1.55)
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.26, 1.75), steelMat);
  grillFrame.position.set(-2.50, 0.13, -1.55);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.04, 1.56),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-2.50, 0.27, -1.55);
  scene.add(grillFrame, grillPlate);

  [-2.76, -2.50, -2.24].forEach((kx) => {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.3 })
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.14, -0.66);
    scene.add(knob);
  });

  [-1.95, -1.45, -1.05].forEach((gz) => {
    const gp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0x4e1f0e, roughness: 0.55 })
    );
    gp.position.set(-2.50, 0.31, gz);
    scene.add(gp);
  });

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 0.28 });
  for (let s = 0; s < 8; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -2.50 + (Math.random() - 0.5) * 0.45,
      0.38 + Math.random() * 1.15,
      -1.55 + (Math.random() - 0.5) * 0.95
    );
    puff.userData.speed = 0.38 + Math.random() * 0.24;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // 8C. Stainless Topping Prep Bowls (Front-Mid-Left, z = +0.55)
  [
    { z: 0.22, col: 0x22c55e }, // Shredded lettuce bowl
    { z: 0.78, col: 0xdc2626 }  // Sliced tomato bowl
  ].forEach(({ z, col }) => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.14, 16), steelMat);
    bowl.position.set(-2.45, 0.08, z);
    const fill = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })
    );
    fill.position.set(-2.45, 0.11, z);
    scene.add(bowl, fill);
  });

  // --- 9. RIGHT SIDE KITCHEN EQUIPMENT (Along x = +2.45, Filling 2x Depth!) ---

  // 9A. Colorful 3-Tank Commercial Juice & Milkshake Dispenser (Back-Right, z = -4.4)
  const dispBase = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.32, 1.35), steelMat);
  dispBase.position.set(2.52, 0.16, -4.45);
  scene.add(dispBase);

  [
    { z: -4.85, col: 0xf97316 }, // Orange juice
    { z: -4.45, col: 0xef4444 }, // Berry punch
    { z: -4.05, col: 0xfacc15 }  // Lemonade
  ].forEach(({ z, col }) => {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.58, 16),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, clearcoat: 0.9, transparent: true, opacity: 0.88 })
    );
    tank.position.set(2.50, 0.61, z);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 16), darkSteelMat);
    cap.position.set(2.50, 0.92, z);
    scene.add(tank, cap);
  });

  // 9B. Colorful Squeeze Bottle Rack & Veggie Cutting Board (Mid-Right, z = -1.65)
  const sideCutBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.05, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.58 })
  );
  sideCutBoard.position.set(2.44, 0.03, -0.55);
  scene.add(sideCutBoard);

  const bottleDefs = [
    { x: 2.30, z: -2.25, col: 0xdc2626 }, // Ketchup
    { x: 2.58, z: -2.15, col: 0xeab308 }, // Mustard
    { x: 2.30, z: -1.88, col: 0xfffbeb }, // Mayo
    { x: 2.58, z: -1.78, col: 0x22c55e }, // Ranch
    { x: 2.44, z: -1.52, col: 0x6b2108 }  // BBQ
  ];
  bottleDefs.forEach(({ x, z, col }) => {
    const bMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.30, 14), bMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 12), bMat);
    body.position.set(x, 0.16, z);
    tip.position.set(x, 0.36, z);
    body.castShadow = true;
    scene.add(body, tip);
  });

  // 9C. Stacked Branded Takeout Burger Boxes + Bun Warmer Basket (Front-Mid-Right, z = +1.15)
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });
  for (let b = 0; b < 4; b++) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), boxMat);
    box.position.set(2.46, 0.08 + b * 0.145, 1.05);
    box.rotation.y = (b % 2 === 0 ? 1 : -1) * 0.08;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.035, 0.55), stripeMat);
    band.position.set(2.46, 0.08 + b * 0.145, 1.05);
    band.rotation.y = box.rotation.y;
    scene.add(box, band);
  }

  // --- 10. 2x LONGER & 4-LANE WIDE Commercial Conveyor Belt (3.52 wide × 10.7 long!) ---
  const beltLength = 10.7;
  const beltCenterZ = -2.25; // Spans z = -7.60 to z = +3.10

  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.52, 0.14, beltLength),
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

  // Front stainless belt roller at z = +3.12
  const frontRoller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 3.60, 18),
    steelMat
  );
  frontRoller.rotation.z = Math.PI / 2;
  frontRoller.position.set(0, 0.08, 3.12);
  scene.add(frontRoller);

  // Brushed stainless conveyor side rails (x = ±1.82)
  [-1.82, 1.82].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.26, beltLength + 0.16), steelMat);
    rail.position.set(x, 0.14, beltCenterZ);
    rail.castShadow = true;
    scene.add(rail);
  });

  // --- 11. 4 Overhead Stainless Food Chutes (One per Lane!) ---
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 1.25, 22), steelMat);
    chute.position.set(laneX, 2.15, -7.45);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 10, 22), darkSteelMat);
    lip.position.set(laneX, 1.56, -7.28);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // --- 12. Front Maple Prep Board (Directly in Front of Conveyor for Your Burger!) ---
  const prepBoardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.07, 0.96),
    new THREE.MeshStandardMaterial({ map: createPrepBoardTexture(), roughness: 0.45 })
  );
  prepBoardMesh.position.set(0, 0.04, handZ);
  prepBoardMesh.receiveShadow = true;
  scene.add(prepBoardMesh);

  // --- 13. Left Serving Pass with 3 Dedicated Ceramic Plates (1 per Level Burger!) ---
  const trayX = -2.38;
  const trayBorder = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 2.55), steelMat);
  trayBorder.position.set(trayX, 0.03, 3.10);
  const trayParchment = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.07, 2.42),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
  );
  trayParchment.position.set(trayX, 0.04, 3.10);
  trayParchment.receiveShadow = true;
  scene.add(trayBorder, trayParchment);

  // 3 Distinct White Ceramic Serving Plates (front-to-back on left side)
  const plateSlots = [3.86, 3.10, 2.34].map((pz) => {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.24, 0.04, 24), ceramicMat);
    plate.position.set(trayX, 0.09, pz);
    plate.receiveShadow = true;
    scene.add(plate);
    return new THREE.Vector3(trayX, 0.12, pz);
  });

  // --- 14. Right Bright-Red Step Trash Can (Cleanly Outside +1.82 Rail & Always Visible!) ---
  const trashPos = new THREE.Vector3(2.36, 0.0, 3.65);
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.copy(trashPos);

  const customTrash = getCustomModelClone('trashCan');
  const trashLidPivot = new THREE.Group();
  trashLidPivot.position.set(0, 0.80, -0.28);

  if (customTrash) {
    trashBinGroup.add(customTrash);
  } else {
    const trashBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.26, 0.78, 24),
      new THREE.MeshPhysicalMaterial({ map: createTrashLabelTexture(), roughness: 0.26, clearcoat: 0.65 })
    );
    trashBody.rotation.y = -Math.PI / 2;
    trashBody.position.y = 0.39;
    trashBody.castShadow = true;
    trashBinGroup.add(trashBody);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.025, 10, 24), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.78;
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.048, 0.15), darkSteelMat);
    pedal.position.set(0, 0.04, 0.28);
    trashBinGroup.add(rim, pedal);

    const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.06, 24), steelMat);
    trashLid.position.set(0, 0, 0.28);
    const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.04), darkSteelMat);
    lidHandle.position.set(0, 0.04, 0.28);
    trashLidPivot.add(trashLid, lidHandle);
  }

  trashBinGroup.add(trashLidPivot);
  scene.add(trashBinGroup);

  return {
    beltTexture: tex.beltMap,
    beltBump: tex.beltBump,
    brandSignMat,
    trashLidPivot,
    trashTargetPos: new THREE.Vector3(trashPos.x, 0.66, trashPos.z),
    plateSlots,
    prepBoardMesh,
    steamParticles
  };
}

import * as THREE from 'three';
import {
  createKitchenTextures,
  createFoodTextures,
  createBrandSignTexture,
  createWindowTexture,
  createOvenFrontTexture,
  createClockTexture,
  createTrashLabelTexture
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
    // Two Wavy Crispy Marbled Bacon Strips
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
    // Sunny-Side-Up Fried Egg with Glossy Golden Yolk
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
    // Sautéed Brown Mushroom Slices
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
    // Fresh Creamy Green Sliced Avocado Wedges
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
    // Bright Green Spicy Jalapeño Rings with Pale Center Seeds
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
    // 1. Charred Burnt Meat + Dark Smoke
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
    // 2. Charred Black Burnt Bun Dome + Gray Ash Smoke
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
    // 3. Shriveled Blackened Burnt Sausages + Smoke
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
    // 4. Mushy Bruised Moldy Tomato + Flies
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
    // 5. Slimy Brownish Wilted Lettuce + Flies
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
    // 6. Sickly Blue-Green Moldy Cheese Square + Flies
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
 * Builds a cozy warm-yellow colorful styled restaurant kitchen with a LONGER conveyor belt
 * extending down toward the bottom of the screen, styled oven/espresso/knives/fridge,
 * visible left completed tray, and visible right red trash can.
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
    color: 0x0f766e, // Rich teal-emerald retro cabinetry
    roughness: 0.34,
    metalness: 0.06
  });
  const warmCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.28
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

  // 1. Cozy Warm-Yellow Tiled Kitchen Room
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 9.5), wallMat);
  backWall.position.set(0, 3.2, -4.1);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(13, 9.5), wallMat);
  leftWall.position.set(-4.3, 3.2, 1.2);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(13, 9.5), wallMat);
  rightWall.position.set(4.3, 3.2, 1.2);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(11, 0.45, 0.7), oakMat);
  ceilingBeam.position.set(0, 5.65, -3.75);
  scene.add(ceilingBeam);

  // 2. Back Kitchen Counter, Styled Built-In Oven & Retro Teal Cabinets
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.38, 1.15), forestCabMat);
  backCounterBase.position.set(0, 0.68, -3.52);
  scene.add(backCounterBase);

  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.10, 1.22), warmCreamMat);
  backCounterTop.position.set(0, 1.40, -3.48);
  scene.add(backCounterTop);

  // Glowing Built-in Commercial Oven under Left-Center Back Counter
  const ovenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.12),
    new THREE.MeshStandardMaterial({ map: createOvenFrontTexture(), roughness: 0.3 })
  );
  ovenFace.position.set(-1.95, 0.72, -2.93);
  scene.add(ovenFace);

  // Styled Cabinet Doors & Brass Handles
  [-3.15, 1.55].forEach((cx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.0, 0.05), forestCabMat);
    door.position.set(cx, 0.70, -2.94);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), brassMat);
    knob.position.set(cx + 0.28, 0.90, -2.89);
    scene.add(door, knob);
  });

  // 3. Sunlit Window + Red Checkered Bistro Valance + Magnetic Chef Knife Rack
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.38, 0.12), warmCreamMat);
  winFrame.position.set(-2.3, 3.25, -4.02);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.58, 1.18),
    new THREE.MeshBasicMaterial({ map: createWindowTexture() })
  );
  winGlass.position.set(-2.3, 3.25, -3.95);
  const valance = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.30, 0.20),
    new THREE.MeshStandardMaterial({ map: tex.checkerMap, roughness: 0.72 })
  );
  valance.position.set(-2.3, 3.84, -3.90);
  scene.add(winFrame, winGlass, valance);

  // Magnetic Knife Strip with 3 Chef Knives (between counter and window)
  const knifeBar = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.05), darkSteelMat);
  knifeBar.position.set(-2.25, 2.25, -4.04);
  scene.add(knifeBar);
  [-2.55, -2.25, -1.95].forEach((kx, i) => {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28 - i * 0.03, 0.015), steelMat);
    blade.position.set(kx, 2.22, -4.00);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.15, 0.03), darkSteelMat);
    grip.position.set(kx, 2.02, -4.00);
    scene.add(blade, grip);
  });

  // Retro Wall Clock
  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 0.06, 24),
    new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.25 })
  );
  clockDisc.rotation.x = Math.PI / 2;
  clockDisc.position.set(1.62, 4.35, -4.02);
  scene.add(clockDisc);

  // 4. Center Commercial Range Hood + Warm Diner Sign
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.05, 1.45), steelMat);
  hood.position.set(0, 3.45, -3.35);
  hood.castShadow = true;
  scene.add(hood);

  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.85, 0.8), steelMat);
  hoodChimney.position.set(0, 4.8, -3.65);
  scene.add(hoodChimney);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffc864, emissiveIntensity: 1.8 })
  );
  ledStrip.position.set(0, 2.90, -2.72);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture('BURGER KITCHEN'),
    emissive: 0xd97706,
    emissiveIntensity: 0.20,
    roughness: 0.28
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.58), brandSignMat);
  brandSign.position.set(0, 3.45, -2.61);
  scene.add(brandSign);

  // 5. Three Warm Colorful Enamel Pendant Lamps (Terracotta Red, Mustard Gold, Teal)
  [
    { x: -1.60, col: 0xdc2626 },
    { x: 0.0,   col: 0xeab308 },
    { x: 1.60,  col: 0x0d9488 }
  ].forEach(({ x, col }) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 8), darkSteelMat);
    cord.position.set(x, 5.2, -1.6);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.24, 20, 1, true),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, clearcoat: 0.6, side: THREE.DoubleSide })
    );
    shade.position.set(x, 4.35, -1.6);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    bulb.position.set(x, 4.27, -1.6);
    scene.add(cord, shade, bulb);
  });

  // 6. Styled Back-Counter Appliances: Espresso Machine + Toaster + Copper Pans + Spice Shelf
  // Retro Teal & Chrome Espresso Maker (Left-Center Back Counter)
  const espressoBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.52, 0.36),
    new THREE.MeshPhysicalMaterial({ color: 0x0f766e, roughness: 0.2, clearcoat: 0.8 })
  );
  espressoBody.position.set(-1.68, 1.70, -3.38);
  const espressoTray = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.44), steelMat);
  espressoTray.position.set(-1.68, 1.48, -3.34);
  const coffeeMug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.05, 0.11, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.18, clearcoat: 0.7 })
  );
  coffeeMug.position.set(-1.68, 1.56, -3.22);
  scene.add(espressoBody, espressoTray, coffeeMug);

  // Cherry-Red Toaster with Toast
  const toaster = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.26),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.2, clearcoat: 0.8 })
  );
  toaster.position.set(-2.42, 1.59, -3.38);
  const toast = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xc26919, roughness: 0.8 })
  );
  toast.position.set(-2.42, 1.76, -3.38);
  scene.add(toaster, toast);

  // Hanging Copper & Enamel Pans
  [-1.42, 1.42].forEach((px, idx) => {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.21, 0.06, 20),
      idx === 0 ? copperMat : new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.25, clearcoat: 0.6 })
    );
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.48, -3.55);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.03), darkSteelMat);
    handle.position.set(px, 2.76, -3.55);
    scene.add(pan, handle);
  });

  // Right Spice Shelf + Spice Jars + Potted Herb
  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.52), oakMat);
  rightShelf.position.set(2.2, 2.95, -3.78);
  scene.add(rightShelf);

  [0xdc2626, 0xeab308, 0x16a34a, 0x0284c7].forEach((col, i) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.19, 12),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.8 })
    );
    jar.position.set(1.65 + i * 0.18, 3.08, -3.72);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), oakMat);
    cap.position.set(1.65 + i * 0.18, 3.19, -3.72);
    scene.add(jar, cap);
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.09, 0.18, 14),
    new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 })
  );
  pot.position.set(2.62, 3.08, -3.72);
  const basil = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.18, 1),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 })
  );
  basil.position.set(2.62, 3.26, -3.72);
  scene.add(pot, basil);

  // Retro Cherry-Red Commercial Fridge on Right Wall with Chrome Handles & Magnets
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 2.65, 0.96),
    new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.22, clearcoat: 0.8 })
  );
  fridgeBody.position.set(2.62, 1.35, -3.35);
  const fridgeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 10), steelMat);
  fridgeHandle.position.set(2.12, 1.75, -2.84);
  scene.add(fridgeBody, fridgeHandle);

  [0xfacc15, 0x38bdf8, 0x4ade80].forEach((col, i) => {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.02),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
    );
    note.position.set(2.42 + i * 0.20, 2.20 - (i % 2) * 0.18, -2.86);
    scene.add(note);
  });

  // 7. Extended Butcher-Block Prep Island Counter (Longer to support longer conveyor!)
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(8.0, 1.3, 9.6), oakMat);
  counterBase.position.set(0, -0.65, 0.35);
  counterBase.receiveShadow = true;
  scene.add(counterBase);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(8.04, 0.07, 9.64), steelMat);
  counterTrim.position.set(0, -0.02, 0.35);
  scene.add(counterTrim);

  // 8. Mid-Left Styled Flat-Top Grill with Burner Knobs & Sizzling Patties
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.38), steelMat);
  grillFrame.position.set(-1.62, 0.12, -1.05);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.80, 0.04, 1.20),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-1.62, 0.25, -1.05);
  scene.add(grillFrame, grillPlate);

  // Orange burner control knobs on the grill front
  [-1.85, -1.62, -1.39].forEach((kx) => {
    const knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.3 })
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.13, -0.34);
    scene.add(knob);
  });

  [-1.35, -0.82].forEach((gz) => {
    const gp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0x4e1f0e, roughness: 0.55 })
    );
    gp.position.set(-1.62, 0.29, gz);
    scene.add(gp);
  });

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 0.28 });
  for (let s = 0; s < 7; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -1.62 + (Math.random() - 0.5) * 0.45,
      0.35 + Math.random() * 1.0,
      -1.05 + (Math.random() - 0.5) * 0.65
    );
    puff.userData.speed = 0.36 + Math.random() * 0.22;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // 9. Mid-Right Styled Condiment & Cutting Board Station (Behind Right Trash Can)
  const cutBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.05, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.6 })
  );
  cutBoard.position.set(1.56, 0.03, 0.45);
  scene.add(cutBoard);

  const bottleDefs = [
    { x: 1.42, z: -1.25, col: 0xdc2626 }, // Ketchup
    { x: 1.65, z: -1.15, col: 0xeab308 }, // Mustard
    { x: 1.42, z: -0.92, col: 0xfffbeb }, // Mayo
    { x: 1.65, z: -0.82, col: 0x22c55e }, // Ranch
    { x: 1.54, z: -0.58, col: 0x6b2108 }  // BBQ
  ];
  bottleDefs.forEach(({ x, z, col }) => {
    const bMat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.25, clearcoat: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.28, 14), bMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.10, 12), bMat);
    body.position.set(x, 0.15, z);
    tip.position.set(x, 0.34, z);
    body.castShadow = true;
    scene.add(body, tip);
  });

  // 10. LONGER & WIDER Commercial Conveyor Belt (2.06 wide × 7.35 long!)
  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.14, 7.35),
    new THREE.MeshStandardMaterial({
      map: tex.beltMap,
      bumpMap: tex.beltBump,
      bumpScale: 0.012,
      roughness: 0.50,
      metalness: 0.18
    })
  );
  beltMesh.position.set(0, 0.07, 0.02);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  [-1.08, 1.08].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 7.45), steelMat);
    rail.position.set(x, 0.14, 0.02);
    rail.castShadow = true;
    scene.add(rail);
  });

  // 11. 3 Wide Overhead Stainless Food Chutes
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 1.15, 22), steelMat);
    chute.position.set(laneX, 2.02, -3.28);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.03, 10, 22), darkSteelMat);
    lip.position.set(laneX, 1.48, -3.12);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // 12. Left Serving Pass Tray (Aligned with Front Burger & 100% Visible!)
  const trayBorder = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 2.95), steelMat);
  trayBorder.position.set(-1.54, 0.03, handZ - 0.85);
  const trayParchment = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.07, 2.85),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.5 })
  );
  trayParchment.position.set(-1.54, 0.04, handZ - 0.85);
  trayParchment.receiveShadow = true;
  scene.add(trayBorder, trayParchment);

  // 13. Right Bright-Red Step Trash Can (Aligned with Front Burger & 100% Visible!)
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.set(1.52, 0.0, handZ);

  const customTrash = getCustomModelClone('trashCan');
  const trashLidPivot = new THREE.Group();
  trashLidPivot.position.set(0, 0.78, -0.28);

  if (customTrash) {
    trashBinGroup.add(customTrash);
  } else {
    const trashBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.26, 0.76, 24),
      new THREE.MeshPhysicalMaterial({ map: createTrashLabelTexture(), roughness: 0.26, clearcoat: 0.65 })
    );
    trashBody.rotation.y = -Math.PI / 2;
    trashBody.position.y = 0.38;
    trashBody.castShadow = true;
    trashBinGroup.add(trashBody);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.024, 10, 24), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.76;
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.045, 0.14), darkSteelMat);
    pedal.position.set(0, 0.04, 0.28);
    trashBinGroup.add(rim, pedal);

    const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24), steelMat);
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
    steamParticles
  };
}

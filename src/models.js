import * as THREE from 'three';
import {
  createKitchenTextures,
  createFoodTextures,
  createBrandSignTexture,
  createWindowTexture,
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

  // Shiny sauce droplets around the swirl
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
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.058 + i * 0.01, 8, 8), mat);
    s.position.set(
      (Math.random() - 0.5) * 0.30,
      0.16 + i * 0.12,
      (Math.random() - 0.5) * 0.30
    );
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
 * Loads uploaded .glb from public/models/<type>.glb if present;
 * otherwise builds glossy clearcoat PBR food meshes.
 */
export function createFoodMesh(type) {
  const customGlb = getCustomModelClone(type);
  if (customGlb) {
    if (type === 'burntPatty') addSpoiledAura(customGlb, 0x262626, false);
    if (type === 'spoiledTomato' || type === 'rottenLettuce') addSpoiledAura(customGlb, 0x84cc16, true);
    return customGlb;
  }

  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.10;

  if (type === 'bottomBun') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.34, 0.14, 30),
      new THREE.MeshPhysicalMaterial({
        map: tex.bunMap,
        bumpMap: tex.bunBump,
        bumpScale: 0.009,
        roughness: 0.52,
        clearcoat: 0.15
      })
    );
    mesh.position.y = 0.07;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.14;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshPhysicalMaterial({
        map: tex.bunMap,
        bumpMap: tex.bunBump,
        bumpScale: 0.008,
        roughness: 0.34,
        clearcoat: 0.55,
        clearcoatRoughness: 0.25
      })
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
      new THREE.MeshPhysicalMaterial({
        map: tex.pattyMap,
        bumpMap: tex.pattyBump,
        bumpScale: 0.025,
        roughness: 0.45,
        clearcoat: 0.32,
        clearcoatRoughness: 0.4
      })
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
      new THREE.MeshStandardMaterial({
        map: tex.chickenMap,
        bumpMap: tex.chickenBump,
        bumpScale: 0.036,
        roughness: 0.56
      })
    );
    mesh.position.y = 0.08;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.145;
  } else if (type === 'sausage') {
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.sausageMap,
      roughness: 0.28,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22
    });
    [-0.18, 0, 0.18].forEach((offset, idx) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.38, 8, 16), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (idx - 1) * 0.12;
      link.position.set(0, 0.072, offset);
      link.castShadow = true;
      group.add(link);
    });
    height = 0.125;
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
      new THREE.MeshPhysicalMaterial({
        color: 0xffc300,
        roughness: 0.18,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18
      })
    );
    mesh.position.y = 0.035;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.044;
  } else if (type === 'lettuce') {
    // Lush double-layered ruffled crispy lettuce
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.lettuceMap,
      roughness: 0.30,
      clearcoat: 0.35,
      side: THREE.DoubleSide
    });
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
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: 0x15803d,
      roughness: 0.32,
      clearcoat: 0.25,
      side: THREE.DoubleSide
    });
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
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.pickleMap,
      roughness: 0.20,
      clearcoat: 0.65
    });
    [[-0.15, -0.10], [0.16, -0.07], [-0.04, 0.15], [0.14, 0.14]].forEach(([ox, oz], idx) => {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.036, 20), mat);
      chip.position.set(ox, 0.02 + idx * 0.005, oz);
      chip.castShadow = true;
      group.add(chip);
    });
    height = 0.046;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.34, 0.055, 28),
      new THREE.MeshPhysicalMaterial({
        map: tex.tomatoMap,
        roughness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1
      })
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
    group.add(createSauceSwirl(new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.08, clearcoat: 1.0 })));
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
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.pattyBump, bumpScale: 0.032, roughness: 0.96 })
    );
    mesh.position.y = 0.06;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x262626, false);
    height = 0.12;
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
  }

  group.userData.layerHeight = height;
  return group;
}

/**
 * Builds a bright, colorful, real restaurant kitchen with a wide 2.06 conveyor belt,
 * sunlit window, turquoise cabinets, retro red fridge, appliances, left burger pass & right red trash can.
 */
export function buildKitchenEnvironment(scene, lanes, handZ) {
  const tex = createKitchenTextures();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    bumpMap: tex.steelBump,
    bumpScale: 0.004,
    metalness: 0.80,
    roughness: 0.22
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.32
  });
  const tealCabMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.32,
    metalness: 0.08
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf7,
    roughness: 0.25
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.85,
    roughness: 0.25
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xe07a38,
    metalness: 0.84,
    roughness: 0.22
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.woodMap,
    roughness: 0.48,
    metalness: 0.04
  });
  const wallMat = new THREE.MeshPhysicalMaterial({
    map: tex.tileMap,
    bumpMap: tex.tileBump,
    bumpScale: 0.012,
    roughness: 0.20,
    clearcoat: 0.45
  });

  // 1. Tall Fully-Enclosed Colorful Kitchen Walls (no empty sky gaps on tall phones)
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 8.5), wallMat);
  backWall.position.set(0, 3.0, -4.1);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 8.5), wallMat);
  leftWall.position.set(-4.2, 3.0, 0.5);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 8.5), wallMat);
  rightWall.position.set(4.2, 3.0, 0.5);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  // Warm Wooden Kitchen Ceiling Beam & Crown Molding
  const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.45, 0.7), oakMat);
  ceilingBeam.position.set(0, 5.4, -3.75);
  scene.add(ceilingBeam);

  // 2. Back Kitchen Counter & Turquoise Retro Cabinets (Real Kitchen Depth!)
  const backCounterBase = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.35, 1.1), tealCabMat);
  backCounterBase.position.set(0, 0.65, -3.55);
  scene.add(backCounterBase);

  // White Quartz Back Countertop
  const backCounterTop = new THREE.Mesh(new THREE.BoxGeometry(8.3, 0.10, 1.18), creamMat);
  backCounterTop.position.set(0, 1.36, -3.52);
  scene.add(backCounterTop);

  // Cabinet Doors & Brass Knobs
  [-2.6, -1.6, 1.6, 2.6].forEach((cx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 0.05), tealCabMat);
    door.position.set(cx, 0.65, -2.99);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), brassMat);
    knob.position.set(cx + 0.28, 0.86, -2.94);
    scene.add(door, knob);
  });

  // 3. Sunlit Kitchen Window on Upper-Left Back Wall + Checkered Valance Curtain
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.12), creamMat);
  winFrame.position.set(-2.25, 3.15, -4.02);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 1.16),
    new THREE.MeshBasicMaterial({ map: createWindowTexture() })
  );
  winGlass.position.set(-2.25, 3.15, -3.95);
  const valance = new THREE.Mesh(
    new THREE.BoxGeometry(1.86, 0.30, 0.20),
    new THREE.MeshStandardMaterial({ map: tex.checkerMap, roughness: 0.7 })
  );
  valance.position.set(-2.25, 3.74, -3.90);
  scene.add(winFrame, winGlass, valance);

  // Retro Red Kitchen Wall Clock above Center-Right
  const clockDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24),
    new THREE.MeshStandardMaterial({ map: createClockTexture(), roughness: 0.25 })
  );
  clockDisc.rotation.x = Math.PI / 2;
  clockDisc.position.set(1.58, 4.18, -4.02);
  scene.add(clockDisc);

  // 4. Center Commercial Range Hood + Bright Diner Brand Sign
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.05, 1.45), steelMat);
  hood.position.set(0, 3.35, -3.35);
  hood.castShadow = true;
  scene.add(hood);

  const hoodChimney = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.8), steelMat);
  hoodChimney.position.set(0, 4.7, -3.65);
  scene.add(hoodChimney);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffdf8e, emissiveIntensity: 2.2 })
  );
  ledStrip.position.set(0, 2.80, -2.72);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture('BURGER KITCHEN'),
    emissive: 0xff9f43,
    emissiveIntensity: 0.22,
    roughness: 0.25
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.58), brandSignMat);
  brandSign.position.set(0, 3.35, -2.61);
  scene.add(brandSign);

  // 5. Three Colorful Enamel Pendant Lamps (Red, Sunny Yellow, Turquoise)
  [
    { x: -1.55, col: 0xef4444 },
    { x: 0.0,   col: 0xfacc15 },
    { x: 1.55,  col: 0x14b8a6 }
  ].forEach(({ x, col }) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 8), darkSteelMat);
    cord.position.set(x, 5.05, -1.65);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.24, 20, 1, true),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.22, clearcoat: 0.6, side: THREE.DoubleSide })
    );
    shade.position.set(x, 4.22, -1.65);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff9db })
    );
    bulb.position.set(x, 4.14, -1.65);
    scene.add(cord, shade, bulb);
  });

// 6. Real Back-Counter Kitchen Appliances & Colorful Props
  // Retro Cherry-Red Toaster with Golden Toast on Left Back Counter
  const toaster = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.28, 0.26),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.2, clearcoat: 0.8 })
  );
  toaster.position.set(-2.35, 1.55, -3.35);
  const toast = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.14, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 })
  );
  toast.position.set(-2.35, 1.72, -3.35);
  scene.add(toaster, toast);

  // Yellow Ceramic Fruit Bowl with Red Apples & Green Limes
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.16, 0.14, 18),
    new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.18, clearcoat: 0.7 })
  );
  bowl.position.set(-1.68, 1.48, -3.32);
  scene.add(bowl);
  [[-1.76, 0xef4444], [-1.62, 0xef4444], [-1.68, 0x84cc16]].forEach(([ax, col], i) => {
    const fruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.7 })
    );
    fruit.position.set(ax, 1.59, -3.32 + (i === 2 ? 0.08 : -0.04));
    scene.add(fruit);
  });

  // Hanging Copper & Red Skillets under Hood Wings
  [-1.42, 1.42].forEach((px, idx) => {
    const pan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.21, 0.06, 20),
      idx === 0 ? copperMat : new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.6 })
    );
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.38, -3.55);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.03), darkSteelMat);
    handle.position.set(px, 2.66, -3.55);
    scene.add(pan, handle);
  });

  // Right Back-Wall Open Spice Shelf + Colorful Ceramic Plates + Potted Herb
  const rightShelf = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 0.52), oakMat);
  rightShelf.position.set(2.15, 2.85, -3.78);
  scene.add(rightShelf);

  // Colorful Spice Jars (Paprika, Turmeric, Oregano, Sea Salt)
  [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8].forEach((col, i) => {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.19, 12),
      new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.2, clearcoat: 0.8 })
    );
    jar.position.set(1.62 + i * 0.17, 2.98, -3.72);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 12), oakMat);
    cap.position.set(1.62 + i * 0.17, 3.09, -3.72);
    scene.add(jar, cap);
  });

  // Potted Green Basil on Right Shelf
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.09, 0.18, 14),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.65 })
  );
  pot.position.set(2.58, 2.98, -3.72);
  const basil = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.18, 1),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.42 })
  );
  basil.position.set(2.58, 3.16, -3.72);
  scene.add(pot, basil);

  // Cherry-Red Retro Refrigerator on Right Side with Chrome Handles & Colorful Magnets
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 2.55, 0.95),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.20, clearcoat: 0.85 })
  );
  fridgeBody.position.set(2.55, 1.32, -3.35);
  const fridgeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 10), steelMat);
  fridgeHandle.position.set(2.08, 1.72, -2.84);
  scene.add(fridgeBody, fridgeHandle);

  // Cute Colorful Magnets on the Fridge
  [0xfacc15, 0x38bdf8, 0x4ade80].forEach((col, i) => {
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.16, 0.02),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
    );
    note.position.set(2.38 + i * 0.20, 2.15 - (i % 2) * 0.18, -2.86);
    scene.add(note);
  });

  // 7. Prep Island Countertop (Warm Oak + Turquoise Apron Base)
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.25, 8.2), oakMat);
  counterBase.position.set(0, -0.62, -0.35);
  counterBase.receiveShadow = true;
  scene.add(counterBase);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(7.84, 0.07, 8.24), steelMat);
  counterTrim.position.set(0, -0.02, -0.35);
  scene.add(counterTrim);

  // 8. Mid-Left Sizzling Flat-Top Grill (Behind Left Burger Tray) + Steam
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 1.25), steelMat);
  grillFrame.position.set(-1.62, 0.11, -1.25);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.04, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-1.62, 0.23, -1.25);
  const heatGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.78, 0.04, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  heatGlow.position.set(-1.62, 0.12, -0.62);
  scene.add(grillFrame, grillPlate, heatGlow);

  // Two sizzling patties on the side grill
  [-1.48, -1.02].forEach((gz) => {
    const gp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.20, 0.20, 0.07, 16),
      new THREE.MeshStandardMaterial({ color: 0x5c2815, roughness: 0.55 })
    );
    gp.position.set(-1.62, 0.28, gz);
    scene.add(gp);
  });

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.30 });
  for (let s = 0; s < 7; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -1.62 + (Math.random() - 0.5) * 0.45,
      0.35 + Math.random() * 1.0,
      -1.25 + (Math.random() - 0.5) * 0.65
    );
    puff.userData.speed = 0.36 + Math.random() * 0.22;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // 9. Mid-Right Colorful Squeeze Bottles Station (Behind Right Trash Can)
  const bottleDefs = [
    { x: 1.44, z: -1.45, col: 0xef4444 }, // Ketchup
    { x: 1.66, z: -1.35, col: 0xfacc15 }, // Mustard
    { x: 1.44, z: -1.12, col: 0xfffbeb }, // Mayo
    { x: 1.66, z: -1.02, col: 0x4ade80 }, // Ranch
    { x: 1.55, z: -0.78, col: 0x7c2d12 }  // BBQ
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

    // 10. WIDE Commercial Conveyor Belt (2.06 units wide!) + Brushed Rails
  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.06, 0.14, 6.2),
    new THREE.MeshStandardMaterial({
      map: tex.beltMap,
      bumpMap: tex.beltBump,
      bumpScale: 0.012,
      roughness: 0.48,
      metalness: 0.20
    })
  );
  beltMesh.position.set(0, 0.07, -0.72);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  [-1.08, 1.08].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 6.3), steelMat);
    rail.position.set(x, 0.14, -0.72);
    rail.castShadow = true;
    scene.add(rail);
  });

  // 11. 3 Wide Overhead Stainless Food Chutes
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 1.15, 22), steelMat);
    chute.position.set(laneX, 2.02, -3.15);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.03, 10, 22), darkSteelMat);
    lip.position.set(laneX, 1.48, -2.99);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // 12. Left Serving Pass Tray (100% Visible on Left Side — Keeps Finished Burgers!)
  const trayBorder = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 2.45), steelMat);
  trayBorder.position.set(-1.54, 0.03, handZ - 0.55);
  const trayParchment = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.07, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
  );
  trayParchment.position.set(-1.54, 0.04, handZ - 0.55);
  trayParchment.receiveShadow = true;
  scene.add(trayBorder, trayParchment);

  // 13. Right Bright-Red Step Trash Can (100% Visible on Right Side!)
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
      new THREE.MeshPhysicalMaterial({
        map: createTrashLabelTexture(),
        roughness: 0.24,
        clearcoat: 0.65
      })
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
  

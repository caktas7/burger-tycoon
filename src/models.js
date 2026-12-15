import * as THREE from 'three';
import {
  createKitchenTextures,
  createFoodTextures,
  createBrandSignTexture,
  createMenuBoardTexture,
  createTrashLabelTexture
} from './textures.js';
import { getCustomModelClone } from './modelLoader.js';

let foodTexCache = null;

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

function createSauceSwirl(material) {
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 5.2;
    const r = 0.04 + t * 0.22;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.022 + Math.sin(t * Math.PI) * 0.012, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(curve, 44, 0.028, 8, false);
  const mesh = new THREE.Mesh(tube, material);
  mesh.castShadow = true;
  return mesh;
}

function addSpoiledAura(group, colorHex) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.055 + i * 0.01, 8, 8), mat);
    s.position.set(
      (Math.random() - 0.5) * 0.28,
      0.16 + i * 0.11,
      (Math.random() - 0.5) * 0.28
    );
    group.add(s);
    puffs.push(s);
  }
  group.userData.spoiledPuffs = puffs;
}

/**
 * Uses a real uploaded .glb model from public/models/<type>.glb if present;
 * otherwise builds the sculpted PBR procedural mesh.
 */
export function createFoodMesh(type) {
  const customGlb = getCustomModelClone(type);
  if (customGlb) {
    if (type === 'burntPatty') addSpoiledAura(customGlb, 0x262626);
    if (type === 'spoiledTomato' || type === 'rottenLettuce') addSpoiledAura(customGlb, 0x84cc16);
    return customGlb;
  }

  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.10;

  if (type === 'bottomBun') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.30, 0.13, 28),
      new THREE.MeshStandardMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.009, roughness: 0.6 })
    );
    mesh.position.y = 0.065;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.13;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.008, roughness: 0.32, metalness: 0.04 })
    );
    dome.scale.y = 0.68;
    dome.castShadow = dome.receiveShadow = true;
    group.add(dome);

    const seedGeo = new THREE.SphereGeometry(0.015, 6, 6);
    seedGeo.scale(1.6, 0.5, 0.9);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
    for (let i = 0; i < 28; i++) {
      const phi = 0.16 + Math.random() * 0.62;
      const theta = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
      const r = 0.352;
      const seed = new THREE.Mesh(seedGeo, seedMat);
      seed.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.68, r * Math.sin(phi) * Math.sin(theta));
      seed.lookAt(0, 0, 0);
      group.add(seed);
    }
    height = 0.19;
  } else if (type === 'patty') {
    const geo = new THREE.CylinderGeometry(0.36, 0.35, 0.125, 32, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const n = 1 + 0.045 * Math.sin(a * 7 + y * 10) + 0.025 * Math.cos(a * 13);
      pos.setXYZ(i, x * n, y, z * n);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex.pattyMap, bumpMap: tex.pattyBump, bumpScale: 0.022, roughness: 0.46, metalness: 0.06 })
    );
    mesh.position.y = 0.062;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.125;
  } else if (type === 'chicken') {
    const geo = new THREE.SphereGeometry(0.35, 26, 16);
    geo.scale(1.08, 0.28, 0.92);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const crunch = 1 + 0.06 * Math.sin(x * 24 + z * 20) * Math.cos(z * 18);
      pos.setXYZ(i, x * crunch, y * crunch, z * crunch);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex.chickenMap, bumpMap: tex.chickenBump, bumpScale: 0.032, roughness: 0.58 })
    );
    mesh.position.y = 0.072;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.13;
  } else if (type === 'sausage') {
    const mat = new THREE.MeshStandardMaterial({ map: tex.sausageMap, roughness: 0.26, metalness: 0.08 });
    [-0.16, 0, 0.16].forEach((offset, idx) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.34, 8, 16), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (idx - 1) * 0.12;
      link.position.set(0, 0.065, offset);
      link.castShadow = true;
      group.add(link);
    });
    height = 0.11;
  } else if (type === 'cheese') {
    const geo = new THREE.BoxGeometry(0.56, 0.025, 0.56, 12, 1, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const droop = dist > 0.22 ? Math.pow(dist - 0.22, 1.55) * 0.45 : 0;
      pos.setY(i, y - droop);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.16, metalness: 0.05 })
    );
    mesh.position.y = 0.032;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.04;
  } else if (type === 'lettuce') {
    const geo = new THREE.RingGeometry(0.05, 0.40, 36, 3);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z), a = Math.atan2(z, x);
      pos.setY(i, 0.035 + Math.sin(a * 11) * 0.032 * (r / 0.4) + Math.cos(a * 5) * 0.014);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex.lettuceMap, roughness: 0.32, side: THREE.DoubleSide })
    );
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.06;
  } else if (type === 'arugula') {
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.34, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.13, 7), leafMat);
      leaf.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.25;
      leaf.scale.set(1.5, 0.65, 1);
      leaf.position.set(Math.cos(a) * 0.18, 0.035 + (i % 2) * 0.015, Math.sin(a) * 0.18);
      leaf.rotation.z = a;
      leaf.castShadow = true;
      group.add(leaf);
    }
    height = 0.055;
  } else if (type === 'pickles') {
    const mat = new THREE.MeshStandardMaterial({ map: tex.pickleMap, roughness: 0.2 });
    [[-0.13, -0.09], [0.14, -0.06], [0.0, 0.13]].forEach(([ox, oz]) => {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 20), mat);
      chip.position.set(ox, 0.02, oz);
      chip.castShadow = true;
      group.add(chip);
    });
    height = 0.04;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.30, 0.048, 28),
      new THREE.MeshStandardMaterial({ map: tex.tomatoMap, roughness: 0.12, metalness: 0.04 })
    );
    mesh.position.y = 0.026;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.05;
  } else if (type === 'onion') {
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.2 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ff, roughness: 0.25 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 12, 28), purpleMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.set(-0.02, 0.034, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 12, 24), whiteMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.set(0.05, 0.04, -0.03);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    height = 0.052;
  } else if (type === 'mayo') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.12 })));
    height = 0.036;
  } else if (type === 'ketchup') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.10 })));
    height = 0.036;
  } else if (type === 'ranch') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ map: tex.ranchMap, roughness: 0.14 })));
    height = 0.036;
  } else if (type === 'bbq') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: 0x5c1d06, roughness: 0.10 })));
    height = 0.036;
  } else if (type === 'burntPatty') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.32, 0.11, 20),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.pattyBump, bumpScale: 0.03, roughness: 0.96 })
    );
    mesh.position.y = 0.055;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x222222);
    height = 0.11;
  } else if (type === 'spoiledTomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.30, 0.05, 18),
      new THREE.MeshStandardMaterial({ map: tex.spoiledTomatoMap, roughness: 0.85 })
    );
    mesh.position.y = 0.028;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16);
    height = 0.05;
  } else if (type === 'rottenLettuce') {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b5320, roughness: 0.92 })
    );
    mesh.scale.set(1.3, 0.35, 1.2);
    mesh.position.y = 0.05;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16);
    height = 0.06;
  }

  group.userData.layerHeight = height;
  return group;
}

/**
 * Builds a bright, colorful commercial diner kitchen framed cleanly for 9:16 & 9:20 mobile screens.
 */
export function buildKitchenEnvironment(scene, lanes, handZ, brandName) {
  const tex = createKitchenTextures();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    bumpMap: tex.steelBump,
    bumpScale: 0.004,
    metalness: 0.82,
    roughness: 0.22
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.32
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xe07a38,
    metalness: 0.84,
    roughness: 0.22
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.woodMap,
    roughness: 0.50,
    metalness: 0.04
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.tileMap,
    bumpMap: tex.tileBump,
    bumpScale: 0.012,
    roughness: 0.16,
    metalness: 0.02
  });

  // 1. Bright Colorful Diner Tile Walls
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), wallMat);
  backWall.position.set(0, 2.3, -4.0);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), wallMat);
  leftWall.position.set(-3.4, 2.3, 0.4);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(10, 7), wallMat);
  rightWall.position.set(3.4, 2.3, 0.4);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  // 2. Center Commercial Range Hood + Bright Red/Gold Backlit Brand Sign
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 1.4), steelMat);
  hood.position.set(0, 3.05, -3.35);
  hood.castShadow = true;
  scene.add(hood);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffdf8e, emissiveIntensity: 2.2 })
  );
  ledStrip.position.set(0, 2.53, -2.75);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture(brandName),
    emissive: 0xff9f43,
    emissiveIntensity: 0.25,
    roughness: 0.25
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.56), brandSignMat);
  brandSign.position.set(0, 3.05, -2.64);
  scene.add(brandSign);

  // 3. Colorful Hanging Enamel Pendant Lamps (Visible in upper portrait frame!)
  [-1.35, 1.35].forEach((lx, idx) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 8), darkSteelMat);
    cord.position.set(lx, 4.1, -1.65);
    const shadeColor = idx === 0 ? 0xef4444 : 0xf59e0b;
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.22, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: shadeColor, roughness: 0.25, side: THREE.DoubleSide })
    );
    shade.position.set(lx, 3.45, -1.65);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff7cc })
    );
    bulb.position.set(lx, 3.38, -1.65);
    scene.add(cord, shade, bulb);
  });

  // 4. Left Wall: Colorful Menu Board + Wooden Shelf + Plates + Potted Basil Herb
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.92, 0.08),
    new THREE.MeshStandardMaterial({ map: createMenuBoardTexture(), roughness: 0.35 })
  );
  menuBoard.position.set(-2.12, 2.85, -3.92);
  scene.add(menuBoard);

  const leftShelf = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.55), oakMat);
  leftShelf.position.set(-2.12, 1.92, -3.68);
  scene.add(leftShelf);

  // Bright Ceramic Plates + Potted Green Basil
  const plateColors = [0xffffff, 0xfef08a, 0xffffff, 0x99f6e4];
  plateColors.forEach((col, p) => {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.16, 0.03, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.15 })
    );
    plate.position.set(-2.42, 1.98 + p * 0.032, -3.65);
    scene.add(plate);
  });

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.10, 0.20, 14),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 })
  );
  pot.position.set(-1.68, 2.06, -3.65);
  const basil = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.18, 1),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45 })
  );
  basil.position.set(-1.68, 2.24, -3.65);
  scene.add(pot, basil);

  // 5. Right Background: Retro Cherry-Red Commercial Fridge + Copper Pan Rack
  const fridgeBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 2.75, 0.95),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.22, metalness: 0.18 })
  );
  fridgeBody.position.set(2.15, 1.38, -3.45);
  const fridgeDoorLine = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.04, 0.04), darkSteelMat);
  fridgeDoorLine.position.set(2.15, 1.75, -2.97);
  const fridgeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 10), steelMat);
  fridgeHandle.position.set(1.72, 1.25, -2.92);
  scene.add(fridgeBody, fridgeDoorLine, fridgeHandle);

  // Hanging Copper Pans right under the hood wings
  [-1.32, 1.32].forEach((px) => {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.06, 20), copperMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 2.22, -3.4);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.03), darkSteelMat);
    handle.position.set(px, 2.48, -3.4);
    scene.add(pan, handle);
  });

  // 6. Colorful Countertop Squeeze Bottles (Ketchup, Mustard, Mayo, Ranch) right by the prep line
  const bottleDefs = [
    { x: 1.22, z: -1.65, col: 0xef4444 }, // Ketchup
    { x: 1.40, z: -1.50, col: 0xfacc15 }, // Mustard
    { x: 1.22, z: -1.32, col: 0xfffbeb }, // Mayo
    { x: 1.40, z: -1.16, col: 0x4ade80 }  // Ranch
  ];
  bottleDefs.forEach(({ x, z, col }) => {
    const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.28 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.26, 14), bMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 12), bMat);
    body.position.set(x, 0.14, z);
    tip.position.set(x, 0.31, z);
    body.castShadow = true;
    scene.add(body, tip);
  });

  // 7. Mid-Left Sizzling Flat-Top Grill (Visible in Portrait View!) + Rising Steam
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 1.25), steelMat);
  grillFrame.position.set(-1.38, 0.11, -1.15);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.04, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-1.38, 0.23, -1.15);
  const heatGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.04, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  heatGlow.position.set(-1.38, 0.12, -0.52);
  scene.add(grillFrame, grillPlate, heatGlow);

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.075, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 });
  for (let s = 0; s < 7; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -1.38 + (Math.random() - 0.5) * 0.45,
      0.32 + Math.random() * 0.95,
      -1.15 + (Math.random() - 0.5) * 0.65
    );
    puff.userData.speed = 0.35 + Math.random() * 0.22;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // 8. Warm Butcher-Block Oak Prep Counter
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.2, 8.8), oakMat);
  counterBase.position.set(0, -0.6, -0.4);
  counterBase.receiveShadow = true;
  scene.add(counterBase);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(7.04, 0.07, 8.84), steelMat);
  counterTrim.position.set(0, -0.02, -0.4);
  scene.add(counterTrim);

  // 9. Sleek Portrait-Proportioned Conveyor Belt + Rails
  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.14, 6.4),
    new THREE.MeshStandardMaterial({
      map: tex.beltMap,
      bumpMap: tex.beltBump,
      bumpScale: 0.012,
      roughness: 0.48,
      metalness: 0.22
    })
  );
  beltMesh.position.set(0, 0.07, -0.8);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  [-0.83, 0.83].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 6.5), steelMat);
    rail.position.set(x, 0.14, -0.8);
    rail.castShadow = true;
    scene.add(rail);
  });

  // 10. 3 Overhead Stainless Food Chutes
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.27, 1.15, 22), steelMat);
    chute.position.set(laneX, 1.85, -3.25);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.028, 10, 22), darkSteelMat);
    lip.position.set(laneX, 1.32, -3.09);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // 11. Left Serving Pass / Completed Burgers Tray (Guaranteed ON-SCREEN in 9:20 portrait!)
  const completedTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.07, 2.35),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 })
  );
  completedTray.position.set(-1.26, 0.05, handZ - 0.45);
  completedTray.receiveShadow = true;
  const trayBorder = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.05, 2.39), steelMat);
  trayBorder.position.set(-1.26, 0.03, handZ - 0.45);
  scene.add(trayBorder, completedTray);

  // 12. Right Side: Bright Red & Chrome Step Trash Can (Guaranteed ON-SCREEN!)
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.set(1.26, 0.0, handZ);

  const customTrash = getCustomModelClone('trashCan');
  const trashLidPivot = new THREE.Group();
  trashLidPivot.position.set(0, 0.74, -0.26);

  if (customTrash) {
    trashBinGroup.add(customTrash);
  } else {
    const trashBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.72, 24),
      new THREE.MeshStandardMaterial({
        map: createTrashLabelTexture(),
        roughness: 0.28,
        metalness: 0.15
      })
    );
    // Rotate so "TRASH" label faces the player camera cleanly
    trashBody.rotation.y = -Math.PI / 2;
    trashBody.position.y = 0.36;
    trashBody.castShadow = true;
    trashBinGroup.add(trashBody);

    // Chrome base rim & foot pedal
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 10, 24), steelMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.72;
    const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.14), darkSteelMat);
    pedal.position.set(0, 0.04, 0.26);
    trashBinGroup.add(rim, pedal);

    // Hinged chrome dome lid
    const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.06, 24), steelMat);
    trashLid.position.set(0, 0, 0.26);
    const lidHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.04), darkSteelMat);
    lidHandle.position.set(0, 0.04, 0.26);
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

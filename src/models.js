import * as THREE from 'three';
import { createKitchenTextures, createFoodTextures, createBrandSignTexture } from './textures.js';

let foodTexCache = null;

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

/**
 * Helper: Builds a glossy 3D wavy sauce drizzle ribbon.
 */
function createSauceSwirl(material) {
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const angle = t * Math.PI * 5.2;
    const r = 0.04 + t * 0.24;
    pts.push(new THREE.Vector3(Math.cos(angle) * r, 0.022 + Math.sin(t * Math.PI) * 0.012, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(curve, 44, 0.028, 8, false);
  const mesh = new THREE.Mesh(tube, material);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Helper: Adds rising smoke or green stink bubbles to spoiled food items.
 */
function addSpoiledAura(group, colorHex) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65 });
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.055 + i * 0.01, 8, 8), mat);
    s.position.set(
      (Math.random() - 0.5) * 0.32,
      0.16 + i * 0.11,
      (Math.random() - 0.5) * 0.32
    );
    group.add(s);
    puffs.push(s);
  }
  group.userData.spoiledPuffs = puffs;
}

/**
 * Builds sculpted 3D food items (proteins, greens, sauces, and spoiled hazards).
 */
export function createFoodMesh(type) {
  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.10;

  if (type === 'bottomBun') {
    const geo = new THREE.CylinderGeometry(0.36, 0.32, 0.13, 28);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.009, roughness: 0.65 })
    );
    mesh.position.y = 0.065;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.13;
  } else if (type === 'topBun') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ map: tex.bunMap, bumpMap: tex.bunBump, bumpScale: 0.008, roughness: 0.36, metalness: 0.04 })
    );
    dome.scale.y = 0.68;
    dome.castShadow = dome.receiveShadow = true;
    group.add(dome);

    const seedGeo = new THREE.SphereGeometry(0.015, 6, 6);
    seedGeo.scale(1.6, 0.5, 0.9);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    for (let i = 0; i < 28; i++) {
      const phi = 0.16 + Math.random() * 0.62;
      const theta = (i / 28) * Math.PI * 2 + Math.random() * 0.2;
      const r = 0.372;
      const seed = new THREE.Mesh(seedGeo, seedMat);
      seed.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi) * 0.68, r * Math.sin(phi) * Math.sin(theta));
      seed.lookAt(0, 0, 0);
      group.add(seed);
    }
    height = 0.20;
  } else if (type === 'patty') {
    const geo = new THREE.CylinderGeometry(0.38, 0.37, 0.125, 32, 3);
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
      new THREE.MeshStandardMaterial({ map: tex.pattyMap, bumpMap: tex.pattyBump, bumpScale: 0.022, roughness: 0.48, metalness: 0.06 })
    );
    mesh.position.y = 0.062;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.125;
  } else if (type === 'chicken') {
    // Crispy Breaded Golden Chicken Fillet (Organic Oval)
    const geo = new THREE.SphereGeometry(0.37, 26, 16);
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
      new THREE.MeshStandardMaterial({ map: tex.chickenMap, bumpMap: tex.chickenBump, bumpScale: 0.032, roughness: 0.62 })
    );
    mesh.position.y = 0.075;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.135;
  } else if (type === 'sausage') {
    // 3 Grilled Browned Sausage Links
    const mat = new THREE.MeshStandardMaterial({ map: tex.sausageMap, roughness: 0.28, metalness: 0.08 });
    [-0.17, 0, 0.17].forEach((offset, idx) => {
      const link = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.36, 8, 16), mat);
      link.rotation.z = Math.PI / 2;
      link.rotation.y = (idx - 1) * 0.12;
      link.position.set(0, 0.068, offset);
      link.castShadow = true;
      group.add(link);
    });
    height = 0.115;
  } else if (type === 'cheese') {
    const geo = new THREE.BoxGeometry(0.60, 0.026, 0.60, 12, 1, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const droop = dist > 0.24 ? Math.pow(dist - 0.24, 1.55) * 0.48 : 0;
      pos.setY(i, y - droop);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.16, metalness: 0.05 })
    );
    mesh.position.y = 0.032;
    mesh.rotation.y = Math.PI / 4;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.04;
  } else if (type === 'lettuce') {
    const geo = new THREE.RingGeometry(0.05, 0.42, 36, 3);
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
      new THREE.MeshStandardMaterial({ map: tex.lettuceMap, roughness: 0.34, side: THREE.DoubleSide })
    );
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.062;
  } else if (type === 'arugula') {
    // Cluster of Dark-Green Peppery Arugula / Rocket Leaves
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.38, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.14, 7), leafMat);
      leaf.rotation.x = -Math.PI / 2 + (Math.random() - 0.5) * 0.25;
      leaf.scale.set(1.5, 0.65, 1);
      leaf.position.set(Math.cos(a) * 0.19, 0.035 + (i % 2) * 0.015, Math.sin(a) * 0.19);
      leaf.rotation.z = a;
      leaf.castShadow = true;
      group.add(leaf);
    }
    height = 0.055;
  } else if (type === 'pickles') {
    // 3 Crisp Dill Pickle Chips
    const mat = new THREE.MeshStandardMaterial({ map: tex.pickleMap, roughness: 0.22 });
    const offsets = [[-0.14, -0.09], [0.15, -0.06], [0.0, 0.14]];
    offsets.forEach(([ox, oz]) => {
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 20), mat);
      chip.position.set(ox, 0.02, oz);
      chip.castShadow = true;
      group.add(chip);
    });
    height = 0.04;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.048, 28),
      new THREE.MeshStandardMaterial({ map: tex.tomatoMap, roughness: 0.12, metalness: 0.04 })
    );
    mesh.position.y = 0.026;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.052;
  } else if (type === 'onion') {
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.22 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ff, roughness: 0.25 });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 12, 28), purpleMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.set(-0.02, 0.034, 0.02);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.026, 12, 24), whiteMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.set(0.05, 0.04, -0.03);
    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2);
    height = 0.055;
  } else if (type === 'mayo') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.12, metalness: 0.02 })));
    height = 0.038;
  } else if (type === 'ketchup') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.10, metalness: 0.05 })));
    height = 0.038;
  } else if (type === 'ranch') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ map: tex.ranchMap, roughness: 0.16 })));
    height = 0.038;
  } else if (type === 'bbq') {
    group.add(createSauceSwirl(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.10, metalness: 0.08 })));
    height = 0.038;
  } else if (type === 'burntPatty') {
    // Ruined Hazard: Overcooked Charcoal Meat + Dark Smoke
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.34, 0.11, 20),
      new THREE.MeshStandardMaterial({ map: tex.burntMap, bumpMap: tex.pattyBump, bumpScale: 0.03, roughness: 0.96 })
    );
    mesh.position.y = 0.055;
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x333333);
    height = 0.11;
  } else if (type === 'spoiledTomato') {
    // Ruined Hazard: Moldy Mushy Tomato + Green Stink Bubbles
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.30, 0.32, 0.05, 18),
      new THREE.MeshStandardMaterial({ map: tex.spoiledTomatoMap, roughness: 0.85 })
    );
    mesh.position.y = 0.028;
    mesh.scale.set(1.06, 0.9, 0.92);
    mesh.castShadow = true;
    group.add(mesh);
    addSpoiledAura(group, 0x84cc16);
    height = 0.05;
  } else if (type === 'rottenLettuce') {
    // Ruined Hazard: Brownish Wilted Lettuce + Green Stink Bubbles
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 1),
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
 * Builds an immersive commercial restaurant kitchen environment.
 */
export function buildKitchenEnvironment(scene, lanes, handZ, brandName) {
  const tex = createKitchenTextures();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd1d8e0,
    bumpMap: tex.steelBump,
    bumpScale: 0.004,
    metalness: 0.88,
    roughness: 0.20
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2a3340,
    metalness: 0.82,
    roughness: 0.30
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc87533,
    metalness: 0.86,
    roughness: 0.24
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.woodMap,
    roughness: 0.56,
    metalness: 0.04
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.tileMap,
    bumpMap: tex.tileBump,
    bumpScale: 0.015,
    roughness: 0.16,
    metalness: 0.04
  });

  // Fully Enclosed Tiled Kitchen Walls
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(13, 7.5), wallMat);
  backWall.position.set(0, 2.5, -4.35);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7.5), wallMat);
  leftWall.position.set(-4.3, 2.5, 0.4);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7.5), wallMat);
  rightWall.position.set(4.3, 2.5, 0.4);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  // Commercial Stainless Range Hood + Warm Under-Hood LED Bar
  const hood = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.2, 1.7), steelMat);
  hood.position.set(0, 3.05, -3.55);
  hood.castShadow = true;
  scene.add(hood);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffd07a, emissiveIntensity: 2.2 })
  );
  ledStrip.position.set(0, 2.44, -2.88);
  scene.add(ledStrip);

  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture(brandName),
    emissive: 0xffb347,
    emissiveIntensity: 0.38,
    roughness: 0.25
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), brandSignMat);
  brandSign.position.set(0, 3.05, -2.69);
  scene.add(brandSign);

  // Overhead Hanging Pot & Pan Rack (Left & Right above counter)
  const panBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 7.8, 12), darkSteelMat);
  panBar.rotation.z = Math.PI / 2;
  panBar.position.set(0, 3.75, -1.6);
  scene.add(panBar);

  [-2.5, -1.9, 1.9, 2.5].forEach((px, idx) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 8), darkSteelMat);
    rod.position.set(px, 3.48, -1.6);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.07, 20), idx % 2 === 0 ? copperMat : steelMat);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(px, 3.05, -1.6);
    scene.add(rod, pan);
  });

  // Commercial Stainless Double-Door Fridge (Right Background)
  const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.2, 1.15), steelMat);
  fridge.position.set(3.25, 1.35, -3.7);
  const fridgeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.08), darkSteelMat);
  fridgeHandle.position.set(2.7, 1.65, -3.08);
  scene.add(fridge, fridgeHandle);

  // Left Wall Wooden Spice & Condiment Shelf + Plates + Squeeze Bottles
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.6), oakMat);
  shelf.position.set(-2.95, 1.95, -4.0);
  scene.add(shelf);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14 });
  for (let p = 0; p < 6; p++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.025, 22), plateMat);
    plate.position.set(-3.35, 2.02 + p * 0.027, -3.96);
    scene.add(plate);
  }

  // Ketchup, Mustard, Mayo, Ranch Squeeze Bottles on Shelf
  [0xdc2626, 0xfacc15, 0xfffbeb, 0x86efac].forEach((col, bIdx) => {
    const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), bMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 12), bMat);
    const bx = -2.85 + bIdx * 0.17;
    body.position.set(bx, 2.13, -3.96);
    tip.position.set(bx, 2.29, -3.96);
    scene.add(body, tip);
  });

  // Left Side: Sizzling Flat-Top Griddle + Rising Steam
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 1.55), steelMat);
  grillFrame.position.set(-1.85, 0.12, -1.65);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.04, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 })
  );
  grillPlate.position.set(-1.85, 0.25, -1.65);
  scene.add(grillFrame, grillPlate);

  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2 });
  for (let s = 0; s < 8; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -1.85 + (Math.random() - 0.5) * 0.65,
      0.35 + Math.random() * 1.1,
      -1.65 + (Math.random() - 0.5) * 0.8
    );
    puff.userData.speed = 0.35 + Math.random() * 0.25;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // Main Butcher-Block Oak & Stainless Prep Counter
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.2, 8.8), oakMat);
  counterBase.position.set(0, -0.6, -0.4);
  counterBase.receiveShadow = true;
  scene.add(counterBase);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(7.64, 0.07, 8.84), steelMat);
  counterTrim.position.set(0, -0.02, -0.4);
  scene.add(counterTrim);

  // Conveyor Belt & Brushed Steel Side Rails
  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.14, 7.0),
    new THREE.MeshStandardMaterial({
      map: tex.beltMap,
      bumpMap: tex.beltBump,
      bumpScale: 0.012,
      roughness: 0.50,
      metalness: 0.22
    })
  );
  beltMesh.position.set(0, 0.07, -0.85);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  [-1.12, 1.12].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 7.1), steelMat);
    rail.position.set(x, 0.14, -0.85);
    rail.castShadow = true;
    scene.add(rail);
  });

  // 3 Overhead Stainless Food Chutes
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 1.25, 24), steelMat);
    chute.position.set(laneX, 1.88, -3.45);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 24), darkSteelMat);
    lip.position.set(laneX, 1.32, -3.28);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);
  });

  // Extended Left Serving Pass / Completed Burgers Tray (Keeps Finished Burgers Visible!)
  const completedTray = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 2.75), steelMat);
  completedTray.position.set(-1.76, 0.05, handZ - 0.55);
  completedTray.receiveShadow = true;
  scene.add(completedTray);

  // Right Side: Stainless Trash Bin with Hinged Lid (for Ruined/Spoiled Burgers)
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.set(1.66, 0.0, handZ);
  const trashBody = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.29, 0.68, 24), darkSteelMat);
  trashBody.position.y = 0.34;
  trashBody.castShadow = true;
  trashBinGroup.add(trashBody);

  const trashLidPivot = new THREE.Group();
  trashLidPivot.position.set(0, 0.69, -0.32);
  const trashLid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.05, 24), steelMat);
  trashLid.position.set(0, 0, 0.32);
  trashLidPivot.add(trashLid);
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

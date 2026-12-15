import * as THREE from 'three';
import { createKitchenTextures, createFoodTextures, createBrandSignTexture } from './textures.js';

let foodTexCache = null;

function getFoodTex() {
  if (!foodTexCache) foodTexCache = createFoodTextures();
  return foodTexCache;
}

/**
 * Builds sculpted, PBR-lit 3D food items and kitchen hazards.
 */
export function createFoodMesh(type) {
  const tex = getFoodTex();
  const group = new THREE.Group();
  let height = 0.11;

  if (type === 'bottomBun') {
    const geo = new THREE.CylinderGeometry(0.35, 0.31, 0.13, 28, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const wobble = 1 + 0.03 * Math.sin(Math.atan2(z, x) * 5);
      pos.setXYZ(i, x * wobble, y, z * wobble);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.bunMap,
        bumpMap: tex.bunBump,
        bumpScale: 0.008,
        roughness: 0.68
      })
    );
    mesh.position.y = 0.065;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.13;
  } else if (type === 'topBun') {
    const domeGeo = new THREE.SphereGeometry(0.36, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const dome = new THREE.Mesh(
      domeGeo,
      new THREE.MeshStandardMaterial({
        map: tex.bunMap,
        bumpMap: tex.bunBump,
        bumpScale: 0.008,
        roughness: 0.42, // Egg-wash brioche sheen
        metalness: 0.04
      })
    );
    dome.scale.y = 0.66;
    dome.castShadow = true;
    dome.receiveShadow = true;
    group.add(dome);

    // 3D Sesame Seeds studded across the crown
    const seedGeo = new THREE.SphereGeometry(0.014, 6, 6);
    seedGeo.scale(1.6, 0.5, 0.9);
    const seedMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    for (let i = 0; i < 26; i++) {
      const phi = 0.18 + Math.random() * 0.62;
      const theta = (i / 26) * Math.PI * 2 + Math.random() * 0.25;
      const r = 0.362;
      const seed = new THREE.Mesh(seedGeo, seedMat);
      seed.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.66,
        r * Math.sin(phi) * Math.sin(theta)
      );
      seed.lookAt(0, 0, 0);
      group.add(seed);
    }
    height = 0.19;
  } else if (type === 'patty') {
    // Organic irregular seared patty
    const geo = new THREE.CylinderGeometry(0.37, 0.36, 0.125, 32, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const r = Math.hypot(x, z);
      const noise = 1 + 0.045 * Math.sin(angle * 7 + y * 10) + 0.025 * Math.cos(angle * 13);
      const yBump = r > 0.1 ? Math.sin(angle * 9) * 0.006 : 0;
      pos.setXYZ(i, x * noise, y + yBump, z * noise);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.pattyMap,
        bumpMap: tex.pattyBump,
        bumpScale: 0.018,
        roughness: 0.52, // Juicy seared fat sheen
        metalness: 0.06
      })
    );
    mesh.position.y = 0.062;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    height = 0.125;
  } else if (type === 'cheese') {
    // Melted draped cheddar slice with drooping corners
    const geo = new THREE.BoxGeometry(0.58, 0.026, 0.58, 12, 1, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      const droop = dist > 0.24 ? Math.pow(dist - 0.24, 1.6) * 0.45 : 0;
      pos.setY(i, y - droop);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: 0xffb703,
        roughness: 0.18, // Melted glossy cheese
        metalness: 0.05
      })
    );
    mesh.position.y = 0.032;
    mesh.rotation.y = Math.PI / 4 + (Math.random() - 0.5) * 0.3;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.042;
  } else if (type === 'lettuce') {
    // Ruffled multi-frill organic lettuce crown
    const geo = new THREE.RingGeometry(0.05, 0.41, 36, 3);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const a = Math.atan2(z, x);
      const ruffle = Math.sin(a * 11) * 0.032 * (r / 0.4) + Math.cos(a * 5) * 0.015;
      pos.setY(i, 0.035 + ruffle);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        map: tex.lettuceMap,
        roughness: 0.36,
        side: THREE.DoubleSide
      })
    );
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.065;
  } else if (type === 'tomato') {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.048, 28),
      new THREE.MeshStandardMaterial({
        map: tex.tomatoMap,
        roughness: 0.14, // Wet glossy slice
        metalness: 0.04
      })
    );
    mesh.position.y = 0.026;
    mesh.castShadow = true;
    group.add(mesh);
    height = 0.052;
  } else if (type === 'onion') {
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.24 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf5ff, roughness: 0.28 });

    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 12, 28), purpleMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.set(-0.03, 0.035, 0.02);

    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 12, 24), whiteMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.set(0.05, 0.042, -0.03);

    const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20), purpleMat);
    r3.rotation.x = Math.PI / 2;
    r3.position.set(-0.04, 0.048, -0.02);

    r1.castShadow = r2.castShadow = true;
    group.add(r1, r2, r3);
    height = 0.058;
  } else if (type === 'spatula') {
    // Detailed Slotted Stainless Turner + Ergonomic Handle + Danger Glow Ring
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.9,
      roughness: 0.2
    });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 });

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.42), gripMat);
    handle.position.set(0, 0.09, -0.22);

    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.015, 0.16), steelMat);
    neck.position.set(0, 0.075, 0.02);
    neck.rotation.x = 0.18;

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.34), steelMat);
    blade.position.set(0, 0.055, 0.22);

    // Dark grease slots on spatula blade
    const slotMat = new THREE.MeshBasicMaterial({ color: 0x1f2937 });
    [-0.08, 0, 0.08].forEach((sx) => {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.018, 0.2), slotMat);
      slot.position.set(sx, 0.055, 0.22);
      group.add(slot);
    });

    const dangerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.032, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xff2222,
        emissive: 0xff1111,
        emissiveIntensity: 1.5
      })
    );
    dangerRing.rotation.x = Math.PI / 2;
    dangerRing.position.y = 0.04;

    group.add(handle, neck, blade, dangerRing);
    height = 0.14;
  }

  group.userData.layerHeight = height;
  return group;
}

/**
 * Builds the full 3D commercial restaurant kitchen around the conveyor line.
 */
export function buildKitchenEnvironment(scene, lanes, handZ, brandName) {
  const tex = createKitchenTextures();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    bumpMap: tex.steelBump,
    bumpScale: 0.004,
    metalness: 0.88,
    roughness: 0.22
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.8,
    roughness: 0.32
  });
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.woodMap,
    roughness: 0.58,
    metalness: 0.05
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.tileMap,
    bumpMap: tex.tileBump,
    bumpScale: 0.012,
    roughness: 0.18,
    metalness: 0.04
  });

  // Back & Side Subway-Tile Walls (encloses camera view so no empty void is visible)
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 7), wallMat);
  backWall.position.set(0, 2.3, -4.4);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), wallMat);
  leftWall.position.set(-4.6, 2.3, 0.5);
  leftWall.rotation.y = Math.PI / 2;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(11, 7), wallMat);
  rightWall.position.set(4.6, 2.3, 0.5);
  rightWall.rotation.y = -Math.PI / 2;
  scene.add(rightWall);

  // Commercial Stainless Range Hood + Baffle Filters + Under-Hood LED Strip
  const hood = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 1.65), steelMat);
  hood.position.set(0, 3.05, -3.65);
  hood.castShadow = true;
  scene.add(hood);

  const ledStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: 0xffd27d, emissiveIntensity: 2.0 })
  );
  ledStrip.position.set(0, 2.46, -3.0);
  scene.add(ledStrip);

  // Backlit Brand Sign mounted on the Range Hood
  const brandSignMat = new THREE.MeshStandardMaterial({
    map: createBrandSignTexture(brandName),
    emissive: 0xffb347,
    emissiveIntensity: 0.35,
    roughness: 0.25
  });
  const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), brandSignMat);
  brandSign.position.set(0, 3.05, -2.81);
  scene.add(brandSign);

  // Wall Prep Shelves + Stacked Ceramic Plates + Squeeze Bottles
  [-3.1, 3.1].forEach((sx, idx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.55), steelMat);
    shelf.position.set(sx, 2.05, -4.1);
    scene.add(shelf);

    // Stacked white ceramic plates
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.15 });
    for (let p = 0; p < 5; p++) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.025, 20), plateMat);
      plate.position.set(sx - 0.35, 2.1 + p * 0.026, -4.08);
      scene.add(plate);
    }

    // Ketchup & Mustard squeeze bottles
    const bottleColors = idx === 0 ? [0xdc2626, 0xfacc15] : [0xfacc15, 0x16a34a];
    bottleColors.forEach((col, bIdx) => {
      const bMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 14), bMat);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 12), bMat);
      body.position.set(sx + 0.18 + bIdx * 0.2, 2.2, -4.08);
      tip.position.set(sx + 0.18 + bIdx * 0.2, 2.36, -4.08);
      scene.add(body, tip);
    });
  });

  // Side Sizzling Flat-Top Griddle (Left Counter Prop)
  const grillFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.5), steelMat);
  grillFrame.position.set(-1.82, 0.12, -1.3);
  const grillPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.04, 1.3),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.38 })
  );
  grillPlate.position.set(-1.82, 0.25, -1.3);
  scene.add(grillFrame, grillPlate);

  // Sizzling test patties & steam puffs on the side grill
  const steamParticles = [];
  const steamGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 });
  for (let s = 0; s < 8; s++) {
    const puff = new THREE.Mesh(steamGeo, steamMat.clone());
    puff.position.set(
      -1.82 + (Math.random() - 0.5) * 0.6,
      0.35 + Math.random() * 1.1,
      -1.3 + (Math.random() - 0.5) * 0.8
    );
    puff.userData.speed = 0.35 + Math.random() * 0.25;
    scene.add(puff);
    steamParticles.push(puff);
  }

  // Main Oak & Stainless Prep Counter
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.2, 8.8), oakMat);
  counterBase.position.set(0, -0.6, -0.5);
  counterBase.receiveShadow = true;
  scene.add(counterBase);

  const counterTrim = new THREE.Mesh(new THREE.BoxGeometry(7.24, 0.08, 8.84), steelMat);
  counterTrim.position.set(0, -0.02, -0.5);
  scene.add(counterTrim);

  // Conveyor Belt & Stainless Side Rails
  const beltMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.14, 7.1),
    new THREE.MeshStandardMaterial({
      map: tex.beltMap,
      bumpMap: tex.beltBump,
      bumpScale: 0.01,
      roughness: 0.52,
      metalness: 0.22
    })
  );
  beltMesh.position.set(0, 0.07, -0.8);
  beltMesh.receiveShadow = true;
  scene.add(beltMesh);

  [-1.12, 1.12].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 7.2), steelMat);
    rail.position.set(x, 0.14, -0.8);
    rail.castShadow = true;
    scene.add(rail);
  });

  // 3 Overhead Flared Stainless Chutes with Red Hazard Rings
  const chuteWarningMats = [];
  lanes.forEach((laneX) => {
    const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.34, 1.25, 24), steelMat);
    chute.position.set(laneX, 1.88, -3.55);
    chute.rotation.x = 0.28;
    chute.castShadow = true;
    scene.add(chute);

    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 10, 24), darkSteelMat);
    lip.position.set(laneX, 1.32, -3.38);
    lip.rotation.x = Math.PI / 2 + 0.28;
    scene.add(lip);

    const warnMat = new THREE.MeshStandardMaterial({
      color: 0x333333,
      emissive: 0xff1111,
      emissiveIntensity: 0
    });
    chuteWarningMats.push(warnMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 10, 24), warnMat);
    ring.position.set(laneX, 1.34, -3.38);
    ring.rotation.x = Math.PI / 2 + 0.28;
    scene.add(ring);
  });

  // Left Side: Completed Burger Serving Tray
  const completedTray = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.07, 1.1), steelMat);
  completedTray.position.set(-1.62, 0.05, handZ);
  completedTray.receiveShadow = true;
  scene.add(completedTray);

  // Right Side: Brushed Stainless Trash Bin with Hinged Lid
  const trashBinGroup = new THREE.Group();
  trashBinGroup.position.set(1.62, 0.0, handZ);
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
    chuteWarningMats,
    trashLidPivot,
    steamParticles
  };
    }

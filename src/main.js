import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  INGREDIENTS,
  EDIBLE_POOL,
  SPOILED_KEYS,
  generateCustomerOrder,
  evaluateCompletedBurger
} from './economy.js';
import { soundEngine } from './audio.js';
import { preloadCustomModels } from './modelLoader.js';
import { createFoodMesh, buildKitchenEnvironment } from './models.js';

// --- Longer Conveyor & Bottom-Anchored Burger Constants ---
const LANES = [-0.66, 0, 0.66];
const HAND_Z = 3.25;
const BELT_Y = 0.14;
const CATCH_RADIUS = 0.48;
const HAND_CLAMP_X = 0.74;

let isPlaying = false;
let spawnTimer = 0.55;
let handX = 0;
let targetHandX = 0;

let currentOrder = generateCustomerOrder();
let currentBurgerInOrder = 0;
let currentBurgerLayers = [];
let completedBurgersTotal = 0;

let activeFallingItems = [];
let magnetAnimations = [];
let flyingAnimations = [];
let completedTrayBurgers = [];
let trashLidBounce = 0;
let bubbleTimeout = null;

// --- DOM References ---
const canvas = document.getElementById('game-canvas');
const startOverlay = document.getElementById('start-overlay');
const hudEl = document.getElementById('hud');
const doneCounterVal = document.getElementById('done-counter-val');
const orderTitleEl = document.getElementById('order-title');
const orderNoteEl = document.getElementById('order-note');
const customerBubble = document.getElementById('customer-bubble');
const floatingLayer = document.getElementById('floating-layer');

// --- Balanced Warm Bistro PBR Renderer (No Washed-Out Glare) ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xebd29a);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.48;

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 40);

/**
 * Analytical portrait camera math:
 * - Places the burger plate (HAND_Z = 3.25) near the bottom of the phone screen (NDC y = -0.60),
 *   sitting cleanly right above the bottom-center Order Card with zero wasted empty space.
 * - Keeps the WIDE 2.06 belt, Left Completed Tray, and Right Red Trash Can 100% on-screen.
 */
function updateCameraForAspect() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.fov = 54;

  const tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const frontNdcY = 0.60; // 20% above bottom edge (just above the front Order Card)
  const alphaBelow = Math.atan(frontNdcY * tanHalfV);
  const pitchFront = THREE.MathUtils.degToRad(40);
  const camPitch = pitchFront - alphaBelow;

  const desiredHalfWidth = 2.02;
  const effectiveAspect = Math.min(aspect, 0.72);
  const zCam = desiredHalfWidth / (tanHalfV * effectiveAspect);
  const distFront = zCam / Math.cos(alphaBelow);

  const camY = 0.20 + distFront * Math.sin(pitchFront);
  const camZ = HAND_Z + distFront * Math.cos(pitchFront);

  camera.position.set(0, camY, camZ);
  camera.lookAt(
    0,
    camY - 12 * Math.sin(camPitch),
    camZ - 12 * Math.cos(camPitch)
  );
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
updateCameraForAspect();

// --- Cozy Warm Yellowish Bistro Lighting ---
scene.add(new THREE.HemisphereLight(0xffe9b8, 0x6b4b32, 0.72));

const sunLight = new THREE.DirectionalLight(0xffe7b8, 1.15);
sunLight.position.set(-2.6, 7.5, 4.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 22;
sunLight.shadow.camera.left = -4.5;
sunLight.shadow.camera.right = 4.5;
sunLight.shadow.camera.top = 6.5;
sunLight.shadow.camera.bottom = -6.5;
scene.add(sunLight);

const warmPendantLight = new THREE.PointLight(0xffbe5c, 1.35, 11);
warmPendantLight.position.set(0, 3.8, -1.2);
scene.add(warmPendantLight);

// --- Kitchen & Chef Hand ---
let kitchen = null;

const chefHandGroup = new THREE.Group();
chefHandGroup.position.set(0, 0.16, HAND_Z);
scene.add(chefHandGroup);

const handBase = new THREE.Mesh(
  new THREE.CylinderGeometry(0.46, 0.39, 0.08, 30),
  new THREE.MeshPhysicalMaterial({ color: 0xfefce8, roughness: 0.14, clearcoat: 0.8 })
);
handBase.castShadow = true;
chefHandGroup.add(handBase);

const burgerGrabHitbox = new THREE.Mesh(
  new THREE.CylinderGeometry(0.68, 0.68, 1.45, 14),
  new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
);
burgerGrabHitbox.position.y = 0.60;
chefHandGroup.add(burgerGrabHitbox);

let activeStackGroup = new THREE.Group();
let activeStackHeight = 0.04;
chefHandGroup.add(activeStackGroup);

// --- Burger Stack Helpers ---
function resetHandWithBottomBun() {
  chefHandGroup.remove(activeStackGroup);
  activeStackGroup = new THREE.Group();
  activeStackHeight = 0.04;
  chefHandGroup.add(activeStackGroup);

  const bun = createFoodMesh('bottomBun');
  bun.position.y = activeStackHeight;
  activeStackGroup.add(bun);
  activeStackHeight += bun.userData.layerHeight;

  currentBurgerLayers = ['bottomBun'];
  updateOrderUI();
}

function getNextLeftTraySlot() {
  // Neat 2-column × 6-row rack on the visible left serving pass
  const slotIdx = completedTrayBurgers.length % 12;
  const col = slotIdx % 2;
  const row = Math.floor(slotIdx / 2);
  const x = -1.36 - col * 0.36;
  const z = HAND_Z + 0.35 - row * 0.45;
  return new THREE.Vector3(x, 0.08, z);
}

function flingStackTo(targetPos, isTrash) {
  const detached = activeStackGroup;
  const worldStart = new THREE.Vector3();
  detached.getWorldPosition(worldStart);
  chefHandGroup.remove(detached);
  detached.position.copy(worldStart);
  scene.add(detached);

  flyingAnimations.push({
    mesh: detached,
    start: worldStart.clone(),
    end: targetPos.clone(),
    t: 0,
    duration: isTrash ? 0.42 : 0.38,
    isTrash
  });

  if (isTrash) trashLidBounce = 1.0;
}

// --- Feedback UI ---
function spawnFloatText(text, style = 'good') {
  const el = document.createElement('div');
  el.className = `float-msg ${style}`;
  el.textContent = text;
  floatingLayer.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

function showCustomerBubble(quote, mood = 'good') {
  customerBubble.textContent = `"${quote}"`;
  customerBubble.className = mood;
  customerBubble.classList.remove('hidden');
  if (bubbleTimeout) clearTimeout(bubbleTimeout);
  bubbleTimeout = setTimeout(() => customerBubble.classList.add('hidden'), 2600);
}

function updateOrderUI() {
  const remaining = currentOrder.count - currentBurgerInOrder;
  orderTitleEl.textContent = `${remaining}× ${currentOrder.title}`;
  orderNoteEl.textContent = currentOrder.note;
  doneCounterVal.textContent = String(completedBurgersTotal);
}

// --- Lively Conveyor Spawner (More Ingredients + 6 Distinct Spoiled Varieties) ---
const hitSphereGeo = new THREE.SphereGeometry(0.56, 8, 8);
const hitSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

function spawnNextConveyorItem() {
  const laneIdx = Math.floor(Math.random() * LANES.length);
  const hasMainProtein = currentBurgerLayers.includes(currentOrder.proteinKey);
  const fillingCount = currentBurgerLayers.length - 1;

  const roll = Math.random();
  let type;

  if (!hasMainProtein && roll < 0.30) {
    type = currentOrder.proteinKey;
  } else if (hasMainProtein && fillingCount >= 2 && roll < 0.25) {
    type = 'topBun';
  } else if (currentOrder.wantKey && !currentBurgerLayers.includes(currentOrder.wantKey) && roll < 0.44) {
    type = currentOrder.wantKey;
  } else if (roll < 0.62) {
    type = SPOILED_KEYS[Math.floor(Math.random() * SPOILED_KEYS.length)];
  } else {
    type = EDIBLE_POOL[Math.floor(Math.random() * EDIBLE_POOL.length)];
  }

  const mesh = createFoodMesh(type);
  mesh.position.set(LANES[laneIdx], 1.28, -3.15);

  const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
  hitMesh.position.y = 0.08;
  mesh.add(hitMesh);

  scene.add(mesh);

  const itemObj = {
    type,
    mesh,
    hitMesh,
    laneIdx,
    speed: 2.30,
    vy: 0
  };
  hitMesh.userData.itemRef = itemObj;
  activeFallingItems.push(itemObj);
}

function pullItemDirectlyToBurger(item) {
  const idx = activeFallingItems.indexOf(item);
  if (idx !== -1) activeFallingItems.splice(idx, 1);

  soundEngine.playCatch();
  magnetAnimations.push({
    item,
    start: item.mesh.position.clone(),
    t: 0,
    duration: 0.20
  });
}

function handleCatch(item) {
  const ing = INGREDIENTS[item.type];

  if (ing.category === 'spoiled') {
    soundEngine.playTrash();
    spawnFloatText(`${ing.name.toUpperCase()}! TRASHED!`, 'bad');
    showCustomerBubble(`Yuck! ${ing.name} ruined that burger!`, 'bad');
    flingStackTo(new THREE.Vector3(1.52, 0.62, HAND_Z), true);
    resetHandWithBottomBun();
    return;
  }

  currentBurgerLayers.push(item.type);

  const placed = createFoodMesh(item.type);
  placed.position.y = activeStackHeight;
  activeStackGroup.add(placed);
  activeStackHeight += placed.userData.layerHeight;

  if (item.type === 'topBun') {
    completeCurrentBurger();
    return;
  }

  if (currentOrder.avoidKey === item.type) {
    soundEngine.playError();
    spawnFloatText(`UNWANTED ${ing.name.toUpperCase()}!`, 'bad');
  } else {
    soundEngine.playCatch();
    spawnFloatText(`+${ing.name}`, 'good');
  }
}

function completeCurrentBurger() {
  const result = evaluateCompletedBurger(currentOrder, currentBurgerLayers);

  flingStackTo(getNextLeftTraySlot(), false);
  completedBurgersTotal += 1;

  if (result.mood === 'bad') soundEngine.playError();
  else if (result.mood === 'gold') soundEngine.playGenerous();
  else soundEngine.playDing();

  showCustomerBubble(result.quote, result.mood);

  currentBurgerInOrder += 1;
  if (currentBurgerInOrder >= currentOrder.count) {
    currentOrder = generateCustomerOrder();
    currentBurgerInOrder = 0;
  }

  resetHandWithBottomBun();
}

function resetKitchenSession() {
  activeFallingItems.forEach((it) => scene.remove(it.mesh));
  activeFallingItems = [];
  magnetAnimations.forEach((m) => scene.remove(m.item.mesh));
  magnetAnimations = [];
  completedTrayBurgers.forEach((m) => scene.remove(m));
  completedTrayBurgers = [];

  currentOrder = generateCustomerOrder();
  currentBurgerInOrder = 0;
  completedBurgersTotal = 0;
  handX = 0;
  targetHandX = 0;
  spawnTimer = 0.45;
  customerBubble.classList.add('hidden');
  resetHandWithBottomBun();
}


// --- Controls: Grab Burger Directly to Slide OR Tap Ingredient to Add ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const counterDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16);
const dragIntersectPoint = new THREE.Vector3();

let isDraggingBurger = false;
let dragGrabOffsetX = 0;

function setRayFromClient(clientX, clientY) {
  pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
}

window.addEventListener('pointerdown', (e) => {
  if (!isPlaying) return;
  if (e.target.closest('button')) return;
  soundEngine.init();

  setRayFromClient(e.clientX, e.clientY);

  const burgerHits = raycaster.intersectObject(burgerGrabHitbox, false);
  if (burgerHits.length > 0) {
    isDraggingBurger = true;
    if (raycaster.ray.intersectPlane(counterDragPlane, dragIntersectPoint)) {
      dragGrabOffsetX = targetHandX - dragIntersectPoint.x;
    } else {
      dragGrabOffsetX = 0;
    }
    return;
  }

  const itemTargets = activeFallingItems.map((it) => it.hitMesh);
  const itemHits = raycaster.intersectObjects(itemTargets, false);
  if (itemHits.length > 0) {
    const hitItem = itemHits[0].object.userData.itemRef;
    if (hitItem && activeFallingItems.includes(hitItem)) {
      pullItemDirectlyToBurger(hitItem);
    }
  }
});

window.addEventListener('pointermove', (e) => {
  if (!isPlaying || !isDraggingBurger) return;
  setRayFromClient(e.clientX, e.clientY);
  if (raycaster.ray.intersectPlane(counterDragPlane, dragIntersectPoint)) {
    targetHandX = Math.max(-HAND_CLAMP_X, Math.min(HAND_CLAMP_X, dragIntersectPoint.x + dragGrabOffsetX));
  }
});

window.addEventListener('pointerup', () => { isDraggingBurger = false; });
window.addEventListener('pointercancel', () => { isDraggingBurger = false; });

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

document.getElementById('btn-play').onclick = () => {
  soundEngine.init();
  startOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  resetKitchenSession();
  isPlaying = true;
};

document.getElementById('btn-clear').onclick = () => {
  resetKitchenSession();
};

document.getElementById('btn-mute').onclick = (e) => {
  const muted = soundEngine.toggleMute();
  e.target.textContent = muted ? '🔇' : '🔊';
};

window.addEventListener('resize', updateCameraForAspect);

// --- 60 FPS Loop ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (kitchen) {
    const beltStep = dt * (isPlaying ? 0.68 : 0.16);
    kitchen.beltTexture.offset.y -= beltStep;
    kitchen.beltBump.offset.y -= beltStep;

    kitchen.steamParticles.forEach((puff) => {
      puff.position.y += puff.userData.speed * dt;
      if (puff.position.y > 1.6) puff.position.y = 0.34;
      puff.material.opacity = Math.max(0, 0.28 * (1 - (puff.position.y - 0.34) / 1.26));
    });

    if (trashLidBounce > 0) {
      trashLidBounce = Math.max(0, trashLidBounce - dt * 2.2);
      kitchen.trashLidPivot.rotation.x = -Math.sin(trashLidBounce * Math.PI) * 1.15;
    }
  }

  for (let i = magnetAnimations.length - 1; i >= 0; i--) {
    const mag = magnetAnimations[i];
    mag.t += dt / mag.duration;
    const p = Math.min(1, mag.t);
    const ease = 1 - Math.pow(1 - p, 2);

    const dest = new THREE.Vector3(handX, 0.16 + activeStackHeight, HAND_Z);
    mag.item.mesh.position.lerpVectors(mag.start, dest, ease);
    mag.item.mesh.position.y += Math.sin(p * Math.PI) * 0.55;
    mag.item.mesh.rotation.y += dt * 9;

    if (p >= 1) {
      scene.remove(mag.item.mesh);
      magnetAnimations.splice(i, 1);
      handleCatch(mag.item);
    }
  }

  for (let i = flyingAnimations.length - 1; i >= 0; i--) {
    const anim = flyingAnimations[i];
    anim.t += dt / anim.duration;
    const p = Math.min(1, anim.t);
    anim.mesh.position.lerpVectors(anim.start, anim.end, p);
    anim.mesh.position.y += Math.sin(p * Math.PI) * (anim.isTrash ? 1.25 : 0.52);
    if (anim.isTrash) {
      anim.mesh.rotation.z += dt * 7;
    } else {
      const s = 1 - 0.40 * p;
      anim.mesh.scale.set(s, s, s);
    }

    if (p >= 1) {
      if (anim.isTrash) {
        scene.remove(anim.mesh);
      } else {
        if (completedTrayBurgers.length >= 12) {
          const oldest = completedTrayBurgers.shift();
          scene.remove(oldest);
        }
        completedTrayBurgers.push(anim.mesh);
      }
      flyingAnimations.splice(i, 1);
    }
  }

  if (isPlaying) {
    if (keys['arrowleft'] || keys['a']) targetHandX = Math.max(-HAND_CLAMP_X, targetHandX - dt * 2.4);
    if (keys['arrowright'] || keys['d']) targetHandX = Math.min(HAND_CLAMP_X, targetHandX + dt * 2.4);

    handX += (targetHandX - handX) * Math.min(1, dt * 22);
    chefHandGroup.position.x = handX;

    // Faster lively stream of ingredients on the longer belt
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnNextConveyorItem();
      spawnTimer = 0.78;
    }

    for (let i = activeFallingItems.length - 1; i >= 0; i--) {
      const item = activeFallingItems[i];
      const pos = item.mesh.position;

      if (pos.y > BELT_Y && pos.z < HAND_Z + 0.35) {
        item.vy -= 14 * dt;
        pos.y = Math.max(BELT_Y, pos.y + item.vy * dt);
      }

      pos.z += item.speed * dt;

      if (item.mesh.userData.spoiledPuffs) {
        item.mesh.userData.spoiledPuffs.forEach((puff, idx) => {
          puff.position.y += dt * (0.35 + idx * 0.06);
          if (puff.position.y > 0.65) puff.position.y = 0.14;
        });
      }
      if (item.mesh.userData.flies) {
        item.mesh.userData.flies.forEach((fly) => {
          const ph = fly.userData.phase + elapsed * 7;
          fly.position.set(Math.cos(ph) * 0.24, 0.26 + Math.sin(ph * 1.6) * 0.09, Math.sin(ph) * 0.24);
        });
      }

      if (pos.z >= HAND_Z - 0.34 && pos.z <= HAND_Z + 0.24) {
        if (Math.abs(pos.x - handX) <= CATCH_RADIUS) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
          handleCatch(item);
          continue;
        }
      }

      if (pos.z > HAND_Z + 0.45) {
        pos.y -= 6 * dt;
        if (pos.y < -1.2) {
          scene.remove(item.mesh);
          activeFallingItems.splice(i, 1);
        }
      }
    }
  }

  renderer.render(scene, camera);
}

preloadCustomModels().then(() => {
  kitchen = buildKitchenEnvironment(scene, LANES, HAND_Z);
  resetHandWithBottomBun();
  animate();
});

import * as THREE from "three";

const mount = document.getElementById("gameCanvas");

const ui = {
  score: document.getElementById("score"),
  cash: document.getElementById("cash"),
  best: document.getElementById("best"),
  speed: document.getElementById("speed"),
  gear: document.getElementById("gear"),
  status: document.getElementById("status"),
  healthFill: document.getElementById("healthFill"),
  startPanel: document.getElementById("startPanel"),
  messagePanel: document.getElementById("messagePanel"),
  messageTitle: document.getElementById("messageTitle"),
  messageText: document.getElementById("messageText"),
  startButton: document.getElementById("startButton"),
  restartButton: document.getElementById("restartButton"),
  modeButtons: Array.from(document.querySelectorAll(".mode-button")),
  touchButtons: Array.from(document.querySelectorAll(".control-button")),
  startGarageButton: document.getElementById("startGarageButton"),
  messageGarageButton: document.getElementById("messageGarageButton"),
  garagePanel: document.getElementById("garagePanel"),
  totalCashDisplay: document.getElementById("totalCashDisplay"),
  speedLevelLabel: document.getElementById("speedLevelLabel"),
  speedDescLabel: document.getElementById("speedDescLabel"),
  upgradeSpeedBtn: document.getElementById("upgradeSpeedBtn"),
  healthLevelLabel: document.getElementById("healthLevelLabel"),
  healthDescLabel: document.getElementById("healthDescLabel"),
  upgradeHealthBtn: document.getElementById("upgradeHealthBtn"),
  garageBackButton: document.getElementById("garageBackButton"),
};

const keys = {
  left: false,
  right: false,
  gas: false,
  brake: false,
};

const laneCount = 4;
const laneWidth = 3.2;
const roadWidth = laneCount * laneWidth;
const segmentLength = 42;
const segmentCount = 18;
const worldLength = segmentLength * segmentCount;
const trafficPalette = [0xef476f, 0xffd166, 0x06d6a0, 0x51b7ff, 0xf78c6b, 0xb86bff];

const state = {
  running: false,
  ended: false,
  mode: "traffic",
  score: 0,
  cash: 0,
  totalCash: Number(localStorage.getItem("cityRush3dCash") || 0),
  best: Number(localStorage.getItem("cityRush3dBest") || 0),
  timeLeft: 75,
  distance: 0,
  shake: 0,
  spawnTimer: 0,
  coinTimer: 0,
  timeOfDay: 0,
  streetLights: [],
  upgrades: {
    speed: Number(localStorage.getItem("cityRush3dSpeedLvl") || 0),
    health: Number(localStorage.getItem("cityRush3dHealthLvl") || 0),
  },
  player: {
    x: -laneWidth * 0.5,
    speed: 0,
    maxSpeed: 250,
    health: 100,
    invincible: 0,
    nitroTimer: 0,
    steerLean: 0,
  },
  traffic: [],
  coins: [],
  skidMarks: [],
  particles: [],
};

const colors = {
  dayBg: new THREE.Color(0x8cb9c8),
  nightBg: new THREE.Color(0x060913),
  dayFog: new THREE.Color(0x8cb9c8),
  nightFog: new THREE.Color(0x03050a),
  hemiDaySky: new THREE.Color(0xdff7ff),
  hemiNightSky: new THREE.Color(0x161e38),
  hemiDayGround: new THREE.Color(0x314031),
  hemiNightGround: new THREE.Color(0x05070a),
  sunDay: new THREE.Color(0xfff4cf),
  sunNight: new THREE.Color(0x4b5d8a),
};

const scene = new THREE.Scene();
scene.background = colors.dayBg.clone();
scene.fog = new THREE.Fog(colors.dayFog.clone(), 38, 210);

const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 500);
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
mount.appendChild(renderer.domElement);

const hemiLight = new THREE.HemisphereLight(0xdff7ff, 0x314031, 1.8);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff4cf, 2.2);
sun.position.set(-18, 36, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -42;
sun.shadow.camera.right = 42;
sun.shadow.camera.top = 64;
sun.shadow.camera.bottom = -64;
scene.add(sun);

const world = new THREE.Group();
const trafficGroup = new THREE.Group();
const coinGroup = new THREE.Group();
const skidGroup = new THREE.Group();
const particleGroup = new THREE.Group();
scene.add(world, trafficGroup, coinGroup, skidGroup, particleGroup);

const materials = {
  asphalt: new THREE.MeshStandardMaterial({ color: 0x25282a, roughness: 0.85 }),
  shoulder: new THREE.MeshStandardMaterial({ color: 0x111417, roughness: 0.92 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: 0x737b7d, roughness: 0.74 }),
  lane: new THREE.MeshBasicMaterial({ color: 0xf6f0cf }),
  centerLine: new THREE.MeshBasicMaterial({ color: 0xffdc67 }),
  grass: new THREE.MeshStandardMaterial({ color: 0x315f36, roughness: 0.95 }),
  treeTop: new THREE.MeshStandardMaterial({ color: 0x2f8a48, roughness: 0.88 }),
  treeTrunk: new THREE.MeshStandardMaterial({ color: 0x7a4d2b, roughness: 0.8 }),
  coin: new THREE.MeshStandardMaterial({ color: 0xffd44a, metalness: 0.6, roughness: 0.22, emissive: 0x4c2c00 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9bd8ff, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.72 }),
  window: new THREE.MeshBasicMaterial({ color: 0xffdd86 }),
  powerWrench: new THREE.MeshStandardMaterial({ color: 0x47e0a0, metalness: 0.2, roughness: 0.4, emissive: 0x1a5c40 }),
  powerShield: new THREE.MeshStandardMaterial({ color: 0x51b7ff, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.7, emissive: 0x1b4c73 }),
  powerNitro: new THREE.MeshStandardMaterial({ color: 0xff5d5d, metalness: 0.5, roughness: 0.2, emissive: 0x661a1a }),
};

const playerCar = createCar(0x24d37b, true);
playerCar.position.set(state.player.x, 0.45, 6);
scene.add(playerCar);

const roadPlane = createBox(roadWidth, 0.08, worldLength + 90, materials.asphalt);
roadPlane.position.set(0, -0.04, -worldLength / 2 + 28);
roadPlane.receiveShadow = true;
world.add(roadPlane);

const leftShoulder = createBox(3.4, 0.1, worldLength + 90, materials.shoulder);
const rightShoulder = leftShoulder.clone();
leftShoulder.position.set(-roadWidth / 2 - 1.7, 0, -worldLength / 2 + 28);
rightShoulder.position.set(roadWidth / 2 + 1.7, 0, -worldLength / 2 + 28);
leftShoulder.receiveShadow = true;
rightShoulder.receiveShadow = true;
world.add(leftShoulder, rightShoulder);

const leftWalk = createBox(8, 0.16, worldLength + 90, materials.sidewalk);
const rightWalk = leftWalk.clone();
leftWalk.position.set(-roadWidth / 2 - 7.4, 0.04, -worldLength / 2 + 28);
rightWalk.position.set(roadWidth / 2 + 7.4, 0.04, -worldLength / 2 + 28);
leftWalk.receiveShadow = true;
rightWalk.receiveShadow = true;
world.add(leftWalk, rightWalk);

const laneMarkers = [];
for (let lane = 1; lane < laneCount; lane += 1) {
  const x = -roadWidth / 2 + lane * laneWidth;
  for (let i = 0; i < segmentCount * 2; i += 1) {
    const dash = createBox(0.12, 0.03, 4.7, materials.lane);
    dash.position.set(x, 0.04, 12 - i * 11);
    laneMarkers.push(dash);
    world.add(dash);
  }
}

for (const x of [-roadWidth / 2 + 0.14, roadWidth / 2 - 0.14]) {
  for (let i = 0; i < segmentCount; i += 1) {
    const stripe = createBox(0.14, 0.035, 8, materials.centerLine);
    stripe.position.set(x, 0.045, 16 - i * 16);
    laneMarkers.push(stripe);
    world.add(stripe);
  }
}

const cityPieces = [];
buildCity();

let lastTime = 0;

function buildCity() {
  const buildingColors = [0x44515a, 0x59646a, 0x384750, 0x6b5f71, 0x4a5f66, 0x575c4d];

  for (let i = 0; i < segmentCount; i += 1) {
    const z = -i * segmentLength - 8;
    const leftPark = i % 5 === 2;
    const rightPark = i % 6 === 4;
    addCityLot(-1, z, leftPark, buildingColors[i % buildingColors.length], i);
    addCityLot(1, z - 8, rightPark, buildingColors[(i + 2) % buildingColors.length], i + 7);
    addStreetLights(z);
    addParkedCars(z, i);
  }
}

function addCityLot(side, z, park, color, seed) {
  const baseX = side * (roadWidth / 2 + 14);
  if (park) {
    const grass = createBox(15, 0.12, 28, materials.grass);
    grass.position.set(baseX, 0.08, z);
    grass.receiveShadow = true;
    world.add(grass);
    cityPieces.push(grass);
    for (let i = 0; i < 7; i += 1) {
      const tree = createTree();
      tree.position.set(baseX + randomSeed(seed, i) * 10 - 5, 0, z + randomSeed(seed + 4, i) * 20 - 10);
      world.add(tree);
      cityPieces.push(tree);
    }
    return;
  }

  const width = 7 + randomSeed(seed, 1) * 5;
  const depth = 12 + randomSeed(seed, 2) * 10;
  const height = 9 + randomSeed(seed, 3) * 28;
  const building = createBuilding(width, height, depth, color, seed);
  building.position.set(baseX + side * randomSeed(seed, 4) * 3, height / 2, z);
  world.add(building);
  cityPieces.push(building);
}

function addStreetLights(z) {
  for (const side of [-1, 1]) {
    const light = new THREE.Group();
    const pole = createBox(0.12, 4.8, 0.12, new THREE.MeshStandardMaterial({ color: 0x2c3030, metalness: 0.5, roughness: 0.42 }));
    const arm = createBox(1.5, 0.1, 0.1, pole.material);
    const lamp = new THREE.PointLight(0xffdf9b, 0.8, 18, 1.8);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe6a4 }));
    pole.position.y = 2.4;
    arm.position.set(-side * 0.62, 4.55, 0);
    lamp.position.set(-side * 1.18, 4.35, 0);
    bulb.position.copy(lamp.position);
    light.add(pole, arm, lamp, bulb);
    light.position.set(side * (roadWidth / 2 + 4.25), 0, z + 11);
    world.add(light);
    cityPieces.push(light);
    state.streetLights.push({ lamp, bulbMat: bulb.material });
  }
}

function addParkedCars(z, seed) {
  for (const side of [-1, 1]) {
    if (seed % 3 === (side > 0 ? 0 : 1)) continue;
    const car = createCar(trafficPalette[(seed + (side > 0 ? 2 : 4)) % trafficPalette.length], false);
    car.scale.setScalar(0.86);
    car.rotation.y = side > 0 ? Math.PI : 0;
    car.position.set(side * (roadWidth / 2 + 2.6), 0.36, z - 4 - randomSeed(seed, side + 3) * 18);
    world.add(car);
    cityPieces.push(car);
  }
}

function createBuilding(width, height, depth, color, seed) {
  const group = new THREE.Group();
  const body = createBox(width, height, depth, new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08 }));
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const rows = Math.max(2, Math.floor(height / 3.2));
  const cols = Math.max(2, Math.floor(width / 1.8));
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (randomSeed(seed + r, c) < 0.22) continue;
      const windowMesh = createBox(0.62, 0.72, 0.05, materials.window);
      windowMesh.position.set(-width / 2 + 1 + c * 1.55, -height / 2 + 1.9 + r * 2.25, depth / 2 + 0.03);
      group.add(windowMesh);
    }
  }

  const sign = createBox(width * 0.62, 0.62, 0.08, new THREE.MeshBasicMaterial({ color: seed % 2 ? 0x47e0a0 : 0x51b7ff }));
  sign.position.set(0, -height / 2 + 0.85, depth / 2 + 0.07);
  group.add(sign);
  return group;
}

function createTree() {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.6, 8), materials.treeTrunk);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.5, 10), materials.treeTop);
  trunk.position.y = 0.8;
  top.position.y = 2.5;
  trunk.castShadow = true;
  top.castShadow = true;
  group.add(trunk, top);
  return group;
}

function createCar(color, isPlayer) {
  const group = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.18 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0c1012, roughness: 0.72 });
  const light = new THREE.MeshBasicMaterial({ color: isPlayer ? 0xfff5a8 : 0xffefe0 });
  const tail = new THREE.MeshBasicMaterial({ color: 0xff3333 });

  const body = createBox(1.75, 0.62, 3.35, paint);
  const cabin = createBox(1.25, 0.58, 1.5, materials.glass);
  const nose = createBox(1.5, 0.32, 0.78, paint);
  cabin.position.set(0, 0.56, -0.2);
  nose.position.set(0, 0.08, -1.55);
  body.castShadow = true;
  cabin.castShadow = true;
  nose.castShadow = true;
  group.add(body, cabin, nose);

  for (const x of [-0.98, 0.98]) {
    for (const z of [-1.05, 1.05]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16), dark);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, -0.22, z);
      wheel.castShadow = true;
      group.add(wheel);
    }
  }

  for (const x of [-0.48, 0.48]) {
    const head = createBox(0.36, 0.12, 0.08, light);
    const rear = createBox(0.32, 0.12, 0.08, tail);
    head.position.set(x, 0.04, -1.76);
    rear.position.set(x, 0.05, 1.72);
    group.add(head, rear);
  }

  if (isPlayer) {
    const glow = new THREE.PointLight(0x51b7ff, 1.2, 11, 2);
    glow.position.set(0, 0.4, -2.1);
    group.add(glow);

    const leftLight = new THREE.SpotLight(0xfff5a8, 0, 40, Math.PI / 6, 0.5, 1);
    leftLight.position.set(-0.48, 0.4, -1.8);
    leftLight.target.position.set(-0.48, 0, -20);
    leftLight.castShadow = true;
    
    const rightLight = new THREE.SpotLight(0xfff5a8, 0, 40, Math.PI / 6, 0.5, 1);
    rightLight.position.set(0.48, 0.4, -1.8);
    rightLight.target.position.set(0.48, 0, -20);
    rightLight.castShadow = true;

    group.add(leftLight, leftLight.target, rightLight, rightLight.target);
    group.userData.headlights = [leftLight, rightLight];
  }

  return group;
}

function createBox(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function resizeRenderer() {
  const rect = mount.getBoundingClientRect();
  renderer.setSize(rect.width, rect.height, false);
  camera.aspect = rect.width / rect.height || 1;
  camera.updateProjectionMatrix();
}

let audioCtx = null;
let engineOsc = null;
let engineGain = null;

function initAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  
  engineOsc = audioCtx.createOscillator();
  engineOsc.type = "sawtooth";
  engineOsc.frequency.value = 50;
  
  engineGain = audioCtx.createGain();
  engineGain.gain.value = 0;
  
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 400;

  engineOsc.connect(filter);
  filter.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  
  engineOsc.start();
}

function playCoinSound() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(1760, audioCtx.currentTime + 0.1);
  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.3);
}

function playCrashSound() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(120, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.3);
  gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.3);
}

function updateEngineAudio(speed, isRunning) {
  if (!audioCtx || !engineGain) return;
  if (!isRunning) {
    engineGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.1);
    return;
  }
  const targetFreq = 50 + (speed / 300) * 100;
  engineOsc.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.1);
  engineGain.gain.setTargetAtTime(0.2, audioCtx.currentTime, 0.1);
}

function resetGame() {
  clearDynamicObjects();
  initAudio();
  state.running = true;
  state.ended = false;
  state.score = 0;
  state.cash = 0;
  state.timeLeft = state.mode === "time" ? 75 : 0;
  state.distance = 0;
  state.shake = 0;
  state.spawnTimer = 0.5;
  state.coinTimer = 0.9;
  state.timeOfDay = 0;
  state.player.x = -laneWidth * 0.5;
  state.player.speed = 60;
  state.player.maxSpeed = 250 + state.upgrades.speed * 15;
  state.player.health = 100 + state.upgrades.health * 20;
  state.player.invincible = 0;
  state.player.nitroTimer = 0;
  state.player.steerLean = 0;
  ui.startPanel.classList.add("hidden");
  ui.messagePanel.classList.add("hidden");
  ui.garagePanel.classList.add("hidden");
  ui.status.textContent = "Drive";
  updateHud();
}

function clearDynamicObjects() {
  for (const item of [...state.traffic, ...state.coins, ...state.skidMarks, ...state.particles]) {
    item.mesh.removeFromParent();
  }
  state.traffic = [];
  state.coins = [];
  state.skidMarks = [];
  state.particles = [];
}

function endGame(title, reason) {
  if (state.ended) return;
  state.running = false;
  state.ended = true;
  state.best = Math.max(state.best, Math.floor(state.score));
  state.totalCash += state.cash;
  localStorage.setItem("cityRush3dCash", String(state.totalCash));
  localStorage.setItem("cityRush3dBest", String(state.best));
  ui.messageTitle.textContent = title;
  ui.messageText.textContent = `${reason} Score ${Math.floor(state.score)}. Cash earned $${state.cash}.`;
  ui.messagePanel.classList.remove("hidden");
  updateHud();
}

function update(dt) {
  const player = state.player;

  if (!state.running) {
    state.distance += 34 * dt;
    player.steerLean = Math.sin(performance.now() / 520) * 0.18;
    player.speed = Math.max(18, player.speed * 0.985);
    moveWorld(dt, 34);
    updateCamera(dt);
    updateEngineAudio(player.speed, false);
    return;
  }

  const baseMaxSpeed = 250 + state.upgrades.speed * 15;
  player.maxSpeed = player.nitroTimer > 0 ? baseMaxSpeed + 150 : baseMaxSpeed;

  const accel = keys.gas ? (player.nitroTimer > 0 ? 300 : 100) : 44;
  const braking = keys.brake ? 180 : 0;
  const drag = keys.gas ? 10 : 30;
  player.speed += accel * dt;
  player.speed -= braking * dt;
  player.speed -= drag * dt;
  player.speed = clamp(player.speed, 0, player.maxSpeed);

  const steer = Number(keys.right) - Number(keys.left);
  const steerSpeed = 5.2 + player.speed * 0.018;
  player.x += steer * steerSpeed * dt;
  player.steerLean = lerp(player.steerLean, steer * Math.min(0.48, player.speed / 390), 0.14);

  const minX = -roadWidth / 2 + 0.98;
  const maxX = roadWidth / 2 - 0.98;
  if (player.x < minX || player.x > maxX) {
    player.health -= 18 * dt;
    player.speed *= 0.992;
    state.shake = Math.max(state.shake, 0.22);
  }
  player.x = clamp(player.x, minX - 0.55, maxX + 0.55);
  player.invincible = Math.max(0, player.invincible - dt);
  player.nitroTimer = Math.max(0, player.nitroTimer - dt);
  state.shake = Math.max(0, state.shake - dt * 1.5);

  const worldSpeed = player.speed * 0.21 + 18;
  state.distance += worldSpeed * dt;
  moveWorld(dt, worldSpeed);
  updateTraffic(dt, worldSpeed);
  updateItems(dt, worldSpeed);
  updateSkids(dt, worldSpeed);
  updateParticles(dt, worldSpeed);

  if (state.player.speed > 20 && Math.random() < (state.player.speed / 300)) {
    const smoke = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0x999999, transparent: true, opacity: 0.4 }));
    const z = playerCar.position.z + 1.8;
    const side = Math.random() > 0.5 ? 0.35 : -0.35;
    smoke.position.set(state.player.x + side, 0.15, z);
    smoke.rotation.set(random(0, Math.PI), random(0, Math.PI), random(0, Math.PI));
    particleGroup.add(smoke);
    state.particles.push({ mesh: smoke, life: 1.0, scale: 1.0, z });
  }

  state.spawnTimer -= dt;
  state.coinTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnTraffic();
    state.spawnTimer = random(0.62, 1.12) * Math.max(0.45, 1.16 - player.speed / 300);
  }
  if (state.coinTimer <= 0) {
    spawnItem();
    state.coinTimer = random(1.2, 2.15);
  }

  state.score += player.speed * dt * 0.18;
  if (state.mode === "time") {
    state.timeLeft -= dt;
    ui.status.textContent = `${Math.max(0, Math.ceil(state.timeLeft))}s`;
    if (state.timeLeft <= 0) endGame("Time Up", "Downtown survived you.");
  } else {
    if (player.nitroTimer > 0) ui.status.textContent = "NITRO!";
    else if (player.invincible > 2.0) ui.status.textContent = "SHIELD!";
    else ui.status.textContent = player.health < 35 ? "Damage" : "City Run";
  }

  if (player.health <= 0) endGame("Car Totaled", "The city took its tax.");

  state.timeOfDay += dt * 0.05;
  const darkness = (Math.sin(state.timeOfDay - Math.PI / 2) + 1) / 2;

  scene.background.lerpColors(colors.dayBg, colors.nightBg, darkness);
  scene.fog.color.lerpColors(colors.dayFog, colors.nightFog, darkness);
  
  hemiLight.color.lerpColors(colors.hemiDaySky, colors.hemiNightSky, darkness);
  hemiLight.groundColor.lerpColors(colors.hemiDayGround, colors.hemiNightGround, darkness);
  hemiLight.intensity = lerp(1.8, 0.4, darkness);
  
  sun.color.lerpColors(colors.sunDay, colors.sunNight, darkness);
  sun.intensity = lerp(2.2, 0.2, darkness);
  
  const lightsOn = darkness > 0.5;
  const targetIntensity = lightsOn ? 0.8 : 0;
  for (const sl of state.streetLights) {
    sl.lamp.intensity = lerp(sl.lamp.intensity, targetIntensity, dt * 2);
    sl.bulbMat.color.setHex(lightsOn ? 0xffe6a4 : 0x555555);
  }
  
  const headLightIntensity = lightsOn ? 2.5 : 0;
  for (const hl of playerCar.userData.headlights) {
    hl.intensity = lerp(hl.intensity, headLightIntensity, dt * 2);
  }

  updateCamera(dt);
  updateHud();
  updateEngineAudio(player.speed, true);
}

function moveWorld(dt, worldSpeed) {
  const dz = worldSpeed * dt;
  for (const marker of laneMarkers) recycleForward(marker, dz, 22, -worldLength + 20);
  for (const piece of cityPieces) recycleForward(piece, dz, 34, -worldLength + 2);
}

function recycleForward(object, dz, frontZ, backZ) {
  object.position.z += dz;
  if (object.position.z > frontZ) {
    object.position.z -= worldLength;
  } else if (object.position.z < backZ) {
    object.position.z += worldLength;
  }
}

function spawnTraffic() {
  const blocked = state.traffic.filter((car) => car.z < -32).map((car) => car.lane);
  let lane = Math.floor(random(0, laneCount));
  for (let i = 0; i < 8 && blocked.includes(lane); i += 1) {
    lane = Math.floor(random(0, laneCount));
  }

  const mesh = createCar(trafficPalette[Math.floor(random(0, trafficPalette.length))], false);
  const x = laneToX(lane) + random(-0.34, 0.34);
  const z = -105 - random(0, 80);
  mesh.position.set(x, 0.45, z);
  mesh.rotation.y = 0;
  trafficGroup.add(mesh);
  state.traffic.push({
    mesh,
    lane,
    x,
    z,
    speed: random(10, 34),
    passed: false,
    width: 1.85,
    length: 3.55,
  });
}

function spawnItem() {
  const lane = Math.floor(random(0, laneCount));
  const mesh = new THREE.Group();
  
  const roll = Math.random();
  let type = "coin";
  if (roll < 0.05) type = "wrench";
  else if (roll < 0.10) type = "shield";
  else if (roll < 0.15) type = "nitro";

  let mainMesh;
  if (type === "coin") {
    mainMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.16, 28), materials.coin);
    mainMesh.rotation.x = Math.PI / 2;
    const halo = new THREE.PointLight(0xffd44a, 1.4, 8, 2);
    halo.position.y = 0.2;
    mesh.add(halo);
  } else if (type === "wrench") {
    const v = createBox(0.2, 0.8, 0.2, materials.powerWrench);
    const h = createBox(0.8, 0.2, 0.2, materials.powerWrench);
    mainMesh = new THREE.Group();
    mainMesh.add(v, h);
    const halo = new THREE.PointLight(0x47e0a0, 1.4, 8, 2);
    mesh.add(halo);
  } else if (type === "shield") {
    mainMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 16), materials.powerShield);
    const halo = new THREE.PointLight(0x51b7ff, 1.4, 8, 2);
    mesh.add(halo);
  } else if (type === "nitro") {
    mainMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.8, 12), materials.powerNitro);
    const halo = new THREE.PointLight(0xff5d5d, 1.4, 8, 2);
    mesh.add(halo);
  }

  mainMesh.castShadow = true;
  mesh.add(mainMesh);
  
  mesh.position.set(laneToX(lane), 1.15, -90 - random(0, 90));
  coinGroup.add(mesh);
  state.coins.push({ mesh, type, lane, z: mesh.position.z, spin: random(0, Math.PI * 2), taken: false });
}

function updateTraffic(dt, worldSpeed) {
  for (const car of state.traffic) {
    car.z += (worldSpeed - car.speed) * dt;
    car.mesh.position.z = car.z;
    car.mesh.position.x = car.x;

    if (!car.passed && car.z > playerCar.position.z + 4.2) {
      car.passed = true;
      state.score += 115;
      state.cash += 8;
    }

    if (state.player.invincible <= 0 && Math.abs(car.z - playerCar.position.z) < 2.8 && Math.abs(car.x - state.player.x) < 1.55) {
      playCrashSound();
      state.player.health -= 25;
      state.player.speed *= 0.52;
      state.player.invincible = 0.85;
      state.shake = 0.48;
      addSkid(state.player.x - 0.48);
      addSkid(state.player.x + 0.48);
    }
  }

  state.traffic = state.traffic.filter((car) => {
    if (car.z > 28) {
      car.mesh.removeFromParent();
      return false;
    }
    return true;
  });
}

function updateItems(dt, worldSpeed) {
  for (const item of state.coins) {
    item.z += worldSpeed * dt;
    item.spin += dt * 5.8;
    item.mesh.position.z = item.z;
    item.mesh.rotation.y = item.spin;
    item.mesh.position.y = 1.15 + Math.sin(item.spin * 1.7) * 0.16;

    if (!item.taken && Math.abs(item.z - playerCar.position.z) < 2.1 && Math.abs(item.mesh.position.x - state.player.x) < 1.45) {
      item.taken = true;
      playCoinSound();
      if (item.type === "coin") {
        state.cash += 15;
        state.score += 190;
        if (state.mode === "time") state.timeLeft += 1.4;
      } else if (item.type === "wrench") {
        state.player.health = Math.min(100 + state.upgrades.health * 20, state.player.health + 35);
      } else if (item.type === "shield") {
        state.player.invincible = 6.0;
      } else if (item.type === "nitro") {
        state.player.nitroTimer = 3.0;
      }
    }
  }

  state.coins = state.coins.filter((item) => {
    if (item.taken || item.z > 24) {
      item.mesh.removeFromParent();
      return false;
    }
    return true;
  });
}

function addSkid(x) {
  const mark = createBox(0.24, 0.018, 4.8, new THREE.MeshBasicMaterial({ color: 0x050607, transparent: true, opacity: 0.72 }));
  mark.position.set(x, 0.055, playerCar.position.z + 1.2);
  skidGroup.add(mark);
  state.skidMarks.push({ mesh: mark, life: 0.9, z: mark.position.z });
}

function updateSkids(dt, worldSpeed) {
  for (const mark of state.skidMarks) {
    mark.life -= dt;
    mark.z += worldSpeed * dt;
    mark.mesh.position.z = mark.z;
    mark.mesh.material.opacity = Math.max(0, mark.life * 0.72);
  }

  state.skidMarks = state.skidMarks.filter((mark) => {
    if (mark.life <= 0 || mark.z > 24) {
      mark.mesh.removeFromParent();
      return false;
    }
    return true;
  });
}

function updateParticles(dt, worldSpeed) {
  for (const p of state.particles) {
    p.life -= dt * 1.5;
    p.scale += dt * 1.8;
    p.z += worldSpeed * dt;
    p.mesh.position.z = p.z;
    p.mesh.position.y += dt * 1.2;
    p.mesh.scale.setScalar(p.scale);
    p.mesh.rotation.y += dt * 2;
    p.mesh.material.opacity = Math.max(0, p.life * 0.4);
  }
  state.particles = state.particles.filter(p => {
    if (p.life <= 0 || p.z > 30) {
      p.mesh.removeFromParent();
      return false;
    }
    return true;
  });
}

function updateCamera(dt) {
  playerCar.position.x = lerp(playerCar.position.x, state.player.x, 0.28);
  playerCar.rotation.z = lerp(playerCar.rotation.z, -state.player.steerLean, 0.18);
  playerCar.rotation.y = lerp(playerCar.rotation.y, state.player.steerLean * 0.55, 0.16);
  playerCar.position.y = 0.45 + Math.sin(performance.now() / 95) * Math.min(0.035, state.player.speed / 9000);

  const shakeX = state.shake ? random(-state.shake, state.shake) : 0;
  const shakeY = state.shake ? random(-state.shake, state.shake) : 0;
  const target = new THREE.Vector3(state.player.x * 0.22 + shakeX, 8.2 + shakeY, 16.5);
  camera.position.lerp(target, 1 - Math.pow(0.001, dt));
  camera.lookAt(state.player.x * 0.18, 1.35, -13);

  const targetFov = 58 + (state.player.speed / 300) * 18;
  camera.fov = lerp(camera.fov, targetFov, 0.1);
  camera.updateProjectionMatrix();
}

function render() {
  renderer.render(scene, camera);
}

function updateHud() {
  ui.score.textContent = String(Math.floor(state.score));
  ui.cash.textContent = `$${state.cash}`;
  ui.best.textContent = String(state.best);
  ui.speed.textContent = String(Math.round(state.player.speed));
  ui.gear.textContent = state.player.speed < 4 ? "N" : keys.brake ? "B" : "D";
  ui.healthFill.style.transform = `scaleX(${clamp(state.player.health / 100, 0, 1)})`;
}

function loop(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000 || 0);
  lastTime = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

function laneToX(lane) {
  return -roadWidth / 2 + laneWidth * (lane + 0.5);
}

function setMode(mode) {
  state.mode = mode;
  ui.modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
}

function bindInput() {
  const mapKey = (key, value) => {
    const k = key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.left = value;
    if (k === "arrowright" || k === "d") keys.right = value;
    if (k === "arrowup" || k === "w") keys.gas = value;
    if (k === "arrowdown" || k === "s" || k === " ") keys.brake = value;
  };

  window.addEventListener("keydown", (event) => {
    mapKey(event.key, true);
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) {
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", (event) => {
    mapKey(event.key, false);
  });

  for (const button of ui.touchButtons) {
    const input = button.dataset.input;
    const set = (value) => {
      keys[input] = value;
      button.classList.toggle("pressed", value);
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      set(true);
    });
    button.addEventListener("pointerup", () => set(false));
    button.addEventListener("pointercancel", () => set(false));
    button.addEventListener("pointerleave", () => set(false));
  }
}

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function randomSeed(seed, n) {
  const value = Math.sin(seed * 91.7 + n * 39.3) * 10000;
  return value - Math.floor(value);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function openGarage() {
  ui.startPanel.classList.add("hidden");
  ui.messagePanel.classList.add("hidden");
  ui.garagePanel.classList.remove("hidden");
  updateGarageUI();
}

function closeGarage() {
  ui.garagePanel.classList.add("hidden");
  if (state.ended) {
    ui.messagePanel.classList.remove("hidden");
  } else {
    ui.startPanel.classList.remove("hidden");
  }
}

function updateGarageUI() {
  ui.totalCashDisplay.textContent = `$${state.totalCash}`;
  
  const speedCost = 50 + state.upgrades.speed * 25;
  ui.speedLevelLabel.textContent = `Lvl ${state.upgrades.speed}`;
  ui.speedDescLabel.innerHTML = `${250 + state.upgrades.speed * 15} km/h &rarr; ${250 + (state.upgrades.speed + 1) * 15} km/h`;
  ui.upgradeSpeedBtn.textContent = `$${speedCost}`;
  ui.upgradeSpeedBtn.disabled = state.totalCash < speedCost;

  const healthCost = 50 + state.upgrades.health * 25;
  ui.healthLevelLabel.textContent = `Lvl ${state.upgrades.health}`;
  ui.healthDescLabel.innerHTML = `${100 + state.upgrades.health * 20} HP &rarr; ${100 + (state.upgrades.health + 1) * 20} HP`;
  ui.upgradeHealthBtn.textContent = `$${healthCost}`;
  ui.upgradeHealthBtn.disabled = state.totalCash < healthCost;
}

function buyUpgrade(type) {
  const cost = 50 + state.upgrades[type] * 25;
  if (state.totalCash >= cost) {
    state.totalCash -= cost;
    state.upgrades[type] += 1;
    localStorage.setItem("cityRush3dCash", String(state.totalCash));
    localStorage.setItem(type === "speed" ? "cityRush3dSpeedLvl" : "cityRush3dHealthLvl", String(state.upgrades[type]));
    updateGarageUI();
  }
}

window.addEventListener("resize", resizeRenderer);
ui.startButton.addEventListener("click", resetGame);
ui.restartButton.addEventListener("click", resetGame);
ui.startGarageButton.addEventListener("click", openGarage);
ui.messageGarageButton.addEventListener("click", openGarage);
ui.garageBackButton.addEventListener("click", closeGarage);
ui.upgradeSpeedBtn.addEventListener("click", () => buyUpgrade("speed"));
ui.upgradeHealthBtn.addEventListener("click", () => buyUpgrade("health"));
ui.modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

bindInput();
resizeRenderer();
updateHud();
updateCamera(1);
requestAnimationFrame(loop);

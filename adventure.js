here
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* =========================================
   NEWTON'S SCIENTIFIC ADVENTURE
   Stage 1: The Orchard
========================================= */

const $ = (id) => document.getElementById(id);

const canvas = $("gameCanvas");
const loadingScreen = $("loadingScreen");
const loadingProgress = $("loadingProgress");

const welcomeScreen = $("welcomeScreen");
const greetingScreen = $("greetingScreen");
const worldScreen = $("worldScreen");
const gameHUD = $("gameHUD");
const pauseScreen = $("pauseScreen");
const missionScreen = $("missionCompleteScreen");

const newAdventureButton = $("newAdventureButton");
const continueButton = $("continueButton");
const greetingContinueButton = $("greetingContinueButton");
const backButton = $("backToWelcomeButton");

const pauseButton = $("pauseButton");
const resumeButton = $("resumeButton");
const worldMenuButton = $("worldMenuButton");

const jumpButton = $("jumpButton");
const interactButton = $("interactButton");
const cameraButton = $("cameraButton");

const missionText = $("missionText");
const interactionMessage = $("interactionMessage");

const WORLD_NAME = "The Orchard";
const SAVE_KEY = "newtonsScientificAdventureSave";

let scene;
let camera;
let renderer;
let clock;

let newton;
let apples = [];
let trees = [];

let running = false;
let paused = false;
let gameStarted = false;
let cameraMode = 0;

let collectedApples = 0;
const APPLES_REQUIRED = 5;

let velocityY = 0;
let isGrounded = true;

const movement = {
  x: 0,
  z: 0
};

const keys = {};

let messageTimeout;
let settingsPanel;

/* =========================================
   AUDIO SYSTEM
========================================= */

// Add your own audio files later in these folders:
//
// assets/audio/music/orchard.mp3
// assets/audio/voice/greeting.mp3
// assets/audio/voice/discovery.mp3
// assets/audio/effects/collect.mp3
// assets/audio/effects/jump.mp3
//
// The game will still work if these files
// have not been added yet.

const audio = {
  music: new Audio("assets/audio/music/orchard.mp3"),
  greeting: new Audio("assets/audio/voice/greeting.mp3"),
  discovery: new Audio("assets/audio/voice/discovery.mp3"),
  collect: new Audio("assets/audio/effects/collect.mp3"),
  jump: new Audio("assets/audio/effects/jump.mp3")
};

audio.music.loop = true;

audio.music.volume = 0.35;
audio.greeting.volume = 1;
audio.discovery.volume = 1;
audio.collect.volume = 0.7;
audio.jump.volume = 0.6;

let audioEnabled = true;

function playAudio(sound) {
  if (!audioEnabled || !audio[sound]) return;

  const item = audio[sound];

  item.currentTime = 0;

  item.play().catch(() => {
    // Audio file may not have been added yet.
  });
}

function startMusic() {
  if (!audioEnabled) return;

  audio.music.play().catch(() => {
    // Music will start when a valid file is available.
  });
}

function stopMusic() {
  audio.music.pause();
}

function setAudioEnabled(enabled) {
  audioEnabled = enabled;

  if (enabled) {
    startMusic();
  } else {
    stopMusic();

    Object.values(audio).forEach(item => {
      if (item !== audio.music) {
        item.pause();
      }
    });
  }
}

/* =========================================
   AUDIO SETTINGS PANEL
========================================= */

function createAudioSettings() {
  const settingsButton = document.createElement("button");

  settingsButton.textContent = "SOUND";
  settingsButton.style.cssText = `
    position:absolute;
    top:18px;
    right:75px;
    z-index:8;
    padding:11px 13px;
    border-radius:10px;
    color:white;
    background:#102c25dd;
    border:1px solid #ffffff45;
    font-size:10px;
    font-weight:bold;
    pointer-events:auto;
  `;

  gameHUD.appendChild(settingsButton);

  settingsPanel = document.createElement("div");

  settingsPanel.style.cssText = `
    position:absolute;
    top:65px;
    right:12px;
    z-index:40;
    width:205px;
    padding:15px;
    border:1px solid #ffffff40;
    border-radius:14px;
    background:#102c25f5;
    color:white;
    display:none;
    pointer-events:auto;
    font-size:12px;
  `;

  settingsPanel.innerHTML = `
    <strong style="color:#ffd477">AUDIO SETTINGS</strong>

    <p style="margin-top:12px">Music volume</p>
    <input id="musicVolume" type="range"
      min="0" max="1" step="0.05" value="0.35">

    <p>Voice volume</p>
    <input id="voiceVolume" type="range"
      min="0" max="1" step="0.05" value="1">

    <p>Effects volume</p>
    <input id="effectsVolume" type="range"
      min="0" max="1" step="0.05" value="0.7">

    <button id="muteButton"
      style="margin-top:12px;padding:9px 13px;
      border-radius:8px;background:#51d995;
      color:#06271b;font-weight:bold">
      MUTE AUDIO
    </button>
  `;

  gameHUD.appendChild(settingsPanel);

  settingsButton.addEventListener("click", () => {
    settingsPanel.style.display =
      settingsPanel.style.display === "none"
        ? "block"
        : "none";
  });

  $("musicVolume").addEventListener("input", (event) => {
    audio.music.volume = Number(event.target.value);
  });

  $("voiceVolume").addEventListener("input", (event) => {
    const volume = Number(event.target.value);

    audio.greeting.volume = volume;
    audio.discovery.volume = volume;
  });

  $("effectsVolume").addEventListener("input", (event) => {
    const volume = Number(event.target.value);

    audio.collect.volume = volume;
    audio.jump.volume = volume;
  });

  $("muteButton").addEventListener("click", () => {
    setAudioEnabled(!audioEnabled);

    $("muteButton").textContent =
      audioEnabled ? "MUTE AUDIO" : "UNMUTE AUDIO";
  });
}

/* =========================================
   SCREEN MANAGEMENT
========================================= */

function showScreen(screen) {
  welcomeScreen.hidden = true;
  greetingScreen.hidden = true;
  worldScreen.hidden = true;
  pauseScreen.hidden = true;
  missionScreen.hidden = true;

  if (screen) {
    screen.hidden = false;
  }
}

function showMessage(message, duration = 2500) {
  interactionMessage.textContent = message;
  interactionMessage.classList.add("visible");

  clearTimeout(messageTimeout);

  messageTimeout = setTimeout(() => {
    interactionMessage.classList.remove("visible");
  }, duration);
}

/* =========================================
   SAVE SYSTEM
========================================= */

function saveGame() {
  const save = {
    collectedApples,
    world: 1
  };

  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch (error) {
    console.warn("Progress could not be saved.", error);
  }
}

function loadGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));

    if (saved && saved.world === 1) {
      collectedApples = Math.min(
        APPLES_REQUIRED,
        Math.max(0, Number(saved.collectedApples) || 0)
      );

      return true;
    }
  } catch (error) {
    console.warn("No saved adventure found.");
  }

  return false;
}

/* =========================================
   THREE.JS INITIALISATION
========================================= */

function initialise3D() {
  scene = new THREE.Scene();

  scene.background = new THREE.Color(0x91c9e8);
  scene.fog = new THREE.Fog(0x91c9e8, 22, 75);

  camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    150
  );

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.75)
  );

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.outputColorSpace = THREE.SRGBColorSpace;

  clock = new THREE.Clock();

  // Lighting

  const sunlight = new THREE.DirectionalLight(
    0xfff0d0,
    2.1
  );

  sunlight.position.set(12, 20, 10);
  sunlight.castShadow = true;

  sunlight.shadow.mapSize.set(1024, 1024);

  scene.add(sunlight);

  const ambient = new THREE.HemisphereLight(
    0xd9efff,
    0x526b3d,
    1.5
  );

  scene.add(ambient);

  createEnvironment();
  createNewton();
  createAppleCollection();

  updateCamera(0);

  window.addEventListener("resize", resizeGame);
}

/* =========================================
   ORCHARD ENVIRONMENT
========================================= */

function createEnvironment() {

  // Grass ground

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({
      color: 0x558b45,
      roughness: 1
    })
  );

  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;

  scene.add(ground);

  // Central walking path

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 85),
    new THREE.MeshStandardMaterial({
      color: 0xb99b70,
      roughness: 1
    })
  );

  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.01, -5);

  scene.add(path);

  // Distant hills

  const hillMaterial = new THREE.MeshStandardMaterial({
    color: 0x648f61,
    roughness: 1
  });

  for (let i = 0; i < 9; i++) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      hillMaterial
    );

    hill.scale.set(
      7 + Math.random() * 5,
      3 + Math.random() * 4,
      5
    );

    hill.position.set(
      (i - 4) * 17,
      -1,
      -42 - Math.random() * 10
    );

    scene.add(hill);
  }

  // Orchard trees

  for (let z = -30; z <= 12; z += 7) {
    createTree(-7, z);
    createTree(7, z);
  }
}

function createTree(x, z) {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.5, 3, 10),
    new THREE.MeshStandardMaterial({
      color: 0x70452b
    })
  );

  trunk.position.y = 1.5;
  trunk.castShadow = true;

  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.SphereGeometry(1.8, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0x328047,
      roughness: 1
    })
  );

  leaves.position.y = 3.8;
  leaves.scale.set(1.25, 1, 1.1);
  leaves.castShadow = true;

  tree.add(leaves);

  tree.position.set(x, 0, z);

  scene.add(tree);
  trees.push(tree);
}

/* =========================================
   NEWTON CHARACTER
========================================= */

function createNewton() {
  newton = new THREE.Group();

  // Body

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.48, 0.85, 5, 10),
    new THREE.MeshStandardMaterial({
      color: 0x354c8b,
      roughness: 0.8
    })
  );

  body.position.y = 1.15;
  body.castShadow = true;

  newton.add(body);

  // Head

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0xe5b58b,
      roughness: 0.8
    })
  );

  head.position.y = 2.25;
  head.castShadow = true;

  newton.add(head);

  // Hair

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.49, 20, 14),
    new THREE.MeshStandardMaterial({
      color: 0xeeeeea
    })
  );

  hair.position.set(0, 2.53, 0);
  hair.scale.set(1.05, 0.7, 1.05);

  newton.add(hair);

  // Face direction

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 10),
    new THREE.MeshStandardMaterial({
      color: 0xe5b58b
    })
  );

  nose.position.set(0, 2.23, 0.46);

  newton.add(nose);

  // Legs

  const legMaterial = new THREE.MeshStandardMaterial({
    color: 0x292c36
  });

  for (const x of [-0.19, 0.19]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 0.7, 10),
      legMaterial
    );

    leg.position.set(x, 0.35, 0);
    leg.castShadow = true;

    newton.add(leg);
  }

  newton.position.set(0, 0, 3);

  scene.add(newton);
}

/* =========================================
   APPLE COLLECTION
========================================= */

function createAppleCollection() {
  const applePositions = [
    [-2, 0.7, -3],
    [2, 0.7, -8],
    [-2, 0.7, -13],
    [2, 0.7, -19],
    [0, 0.7, -25],
    [-3, 0.7, -29],
    [3, 0.7, -33]
  ];

  applePositions.forEach((position, index) => {
    const apple = new THREE.Group();

    const fruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 20, 16),
      new THREE.MeshStandardMaterial({
        color: 0xe53935,
        roughness: 0.55
      })
    );

    fruit.scale.set(1, 1.08, 0.85);
    fruit.castShadow = true;

    apple.add(fruit);

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.045, 0.2, 8),
      new THREE.MeshStandardMaterial({
        color: 0x654321
      })
    );

    stem.position.y = 0.45;

    apple.add(stem);

    apple.position.set(...position);

    apple.userData = {
      collected: false,
      originalY: position[1],
      index
    };

    scene.add(apple);
    apples.push(apple);
  });
}

/* =========================================
   CAMERA SYSTEM
========================================= */

function updateCamera(delta) {
  if (!newton || !camera) return;

  const distance = cameraMode === 0 ? 8 : 5;
  const height = cameraMode === 0 ? 5 : 3;

  const targetPosition = new THREE.Vector3(
    newton.position.x,
    newton.position.y + height,
    newton.position.z + distance
  );

  camera.position.lerp(
    targetPosition,
    Math.min(1, delta * 5)
  );

  const lookTarget = new THREE.Vector3(
    newton.position.x,
    newton.position.y + 1.5,
    newton.position.z - 4
  );

  camera.lookAt(lookTarget);
}

/* =========================================
   PLAYER MOVEMENT
========================================= */

function updateMovement(delta) {
  if (!newton || paused || !running) return;

  let x = movement.x;
  let z = movement.z;

  if (keys["ArrowLeft"] || keys["a"]) x -= 1;
  if (keys["ArrowRight"] || keys["d"]) x += 1;
  if (keys["ArrowUp"] || keys["w"]) z -= 1;
  if (keys["ArrowDown"] || keys["s"]) z += 1;

  const length = Math.hypot(x, z);

  if (length > 1) {
    x /= length;
    z /= length;
  }

  const speed = 6;

  newton.position.x += x * speed * delta;
  newton.position.z += z * speed * delta;

  newton.position.x = THREE.MathUtils.clamp(
    newton.position.x,
    -14,
    14
  );

  newton.position.z = THREE.MathUtils.clamp(
    newton.position.z,
    -38,
    12
  );

  if (length > 0.05) {
    newton.rotation.y = Math.atan2(x, -z);
  }

  // Simple jumping physics

  if (!isGrounded) {
    velocityY -= 18 * delta;
    newton.position.y += velocityY * delta;

    if (newton.position.y <= 0) {
      newton.position.y = 0;
      velocityY = 0;
      isGrounded = true;
    }
  }
}

function jump() {
  if (!running || paused || !isGrounded) return;

  velocityY = 8;
  isGrounded = false;

  playAudio("jump");
}

/* =========================================
   INTERACTION SYSTEM
========================================= */

function interact() {
  if (!running || paused) return;

  let nearestApple = null;
  let nearestDistance = Infinity;

  apples.forEach(apple => {
    if (apple.userData.collected) return;

    const distance = newton.position.distanceTo(
      apple.position
    );

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestApple = apple;
    }
  });

  if (nearestApple && nearestDistance < 2.5) {
    collectApple(nearestApple);
  } else {
    showMessage("Explore the orchard and find an apple!");
  }
}

function collectApple(apple) {
  if (apple.userData.collected) return;

  apple.userData.collected = true;
  apple.visible = false;

  collectedApples++;

  playAudio("collect");

  saveGame();
  updateMission();

  showMessage(
    `Apple discovered! ${collectedApples}/${APPLES_REQUIRED}`
  );

  if (collectedApples === APPLES_REQUIRED) {
    completeMission();
  }
}

function updateMission() {
  missionText.textContent =
    `Find apples: ${collectedApples}/${APPLES_REQUIRED}`;
}

function completeMission() {
  running = false;

  $("missionRewardText").textContent =
    "Wonderful discovery! You have explored the orchard and collected five apples.";

  missionScreen.hidden = false;

  playAudio("discovery");
  saveGame();
}

/* =========================================
   GAME LOOP
========================================= */

function animate() {
  requestAnimationFrame(animate);

  if (!renderer || !scene || !camera) return;

  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Floating apple animation

  apples.forEach(apple => {
    if (!apple.visible) return;

    apple.position.y =
      apple.userData.originalY +
      Math.sin(elapsed * 2 + apple.userData.index) * 0.12;

    apple.rotation.y += delta * 0.8;
  });

  if (running && !paused) {
    updateMovement(delta);
  }

  updateCamera(delta);

  renderer.render(scene, camera);
}

/* =========================================
   JOYSTICK CONTROLS
========================================= */

function setupJoystick() {
  const area = $("joystickArea");
  const base = $("joystickBase");
  const knob = $("joystickKnob");

  let activePointer = null;

  function moveJoystick(event) {
    if (activePointer !== event.pointerId) return;

    const rect = base.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let dx = event.clientX - centerX;
    let dy = event.clientY - centerY;

    const maxDistance = rect.width * 0.31;

    const distance = Math.hypot(dx, dy);

    if (distance > maxDistance) {
      dx = dx / distance * maxDistance;
      dy = dy / distance * maxDistance;
    }

    knob.style.transform =
      `translate(${dx}px, ${dy}px)`;

    movement.x = dx / maxDistance;
    movement.z = dy / maxDistance;
  }

  function resetJoystick() {
    activePointer = null;

    movement.x = 0;
    movement.z = 0;

    knob.style.transform = "translate(0px, 0px)";
  }

  area.addEventListener("pointerdown", event => {
    if (!running || paused) return;

    activePointer = event.pointerId;
    area.setPointerCapture(event.pointerId);

    moveJoystick(event);
  });

  area.addEventListener("pointermove", moveJoystick);

  area.addEventListener("pointerup", resetJoystick);
  area.addEventListener("pointercancel", resetJoystick);
}

/* =========================================
   KEYBOARD CONTROLS
========================================= */

window.addEventListener("keydown", event => {
  keys[event.key] = true;

  if (event.code === "Space") {
    event.preventDefault();
    jump();
  }

  if (event.key.toLowerCase() === "e") {
    interact();
  }
});

window.addEventListener("keyup", event => {
  keys[event.key] = false;
});

/* =========================================
   BUTTON EVENTS
========================================= */

newAdventureButton.addEventListener("click", () => {
  collectedApples = 0;

  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (error) {
    console.warn("Could not reset saved progress.");
  }

  const greeted = localStorage.getItem(
    "newtonsFirstGreeting"
  );

  if (!greeted) {
    showScreen(greetingScreen);
    playAudio("greeting");
  } else {
    showScreen(worldScreen);
  }
});

greetingContinueButton.addEventListener("click", () => {
  try {
    localStorage.setItem("newtonsFirstGreeting", "yes");
  } catch (error) {
    console.warn("Greeting preference could not be saved.");
  }

  showScreen(worldScreen);
});

continueButton.addEventListener("click", () => {
  if (loadGame()) {
    showScreen(worldScreen);
  }
});

backButton.addEventListener("click", () => {
  showScreen(welcomeScreen);
});

document.querySelectorAll(".world-card").forEach(card => {
  card.addEventListener("click", () => {
    if (card.disabled) return;

    const world = Number(card.dataset.world);

    if (world === 1) {
      startOrchard();
    }
  });
});

function startOrchard() {
  showScreen(null);

  gameHUD.hidden = false;
  missionScreen.hidden = true;
  pauseScreen.hidden = true;

  $("currentWorld").textContent = "WORLD 01";
  $("currentWorldName").textContent = WORLD_NAME;

  updateMission();

  running = true;
  paused = false;
  gameStarted = true;

  startMusic();
}

pauseButton.addEventListener("click", () => {
  if (!gameStarted || !running) return;

  paused = true;
  running = false;

  pauseScreen.hidden = false;
  stopMusic();
});

resumeButton.addEventListener("click", () => {
  pauseScreen.hidden = true;

  paused = false;
  running = true;

  startMusic();
});

worldMenuButton.addEventListener("click", () => {
  pauseScreen.hidden = true;
  gameHUD.hidden = true;

  running = false;
  paused = false;

  showScreen(worldScreen);
  stopMusic();
});

jumpButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  jump();
});

interactButton.addEventListener("pointerdown", event => {
  event.preventDefault();
  interact();
});

cameraButton.addEventListener("click", () => {
  cameraMode = cameraMode === 0 ? 1 : 0;

  showMessage(
    cameraMode === 0
      ? "Adventure camera"
      : "Closer camera"
  );
});

$("nextMissionButton").addEventListener("click", () => {
  missionScreen.hidden = true;
  gameHUD.hidden = true;

  running = false;

  showScreen(worldScreen);
});

/* =========================================
   WINDOW RESIZE
========================================= */

function resizeGame() {
  if (!camera || !renderer) return;

  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 1.75)
  );
}

/* =========================================
   STARTUP
========================================= */

function startGameEngine() {
  try {
    loadingProgress.style.width = "30%";

    initialise3D();

    loadingProgress.style.width = "75%";

    setupJoystick();
    createAudioSettings();

    const hasSave = loadGame();

    continueButton.hidden = !hasSave;

    updateMission();

    loadingProgress.style.width = "100%";

    setTimeout(() => {
      loadingScreen.hidden = true;
      welcomeScreen.hidden = false;
    }, 400);

    animate();

  } catch (error) {
    console.error("Game initialisation failed:", error);

    loadingScreen.innerHTML = `
      <h1>Unable to load the adventure</h1>
      <p>Please check your internet connection and reload the page.</p>
      <p style="font-size:12px">The 3D game engine could not initialise.</p>
    `;
  }
}

startGameEngine();

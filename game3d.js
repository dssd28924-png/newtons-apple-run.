here
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

// NEWTON'S APPLE RUN — 3D GAME ENGINE

const canvas = document.getElementById("scene");
const scoreText = document.getElementById("score");
const paceText = document.getElementById("pace");
const message = document.getElementById("message");
const speech = document.getElementById("speech");
const jumpButton = document.getElementById("jump");
const restartButton = document.getElementById("restart");

let scene, camera, renderer, clock;
let newton, apples = [], trees = [];
let running = false;
let score = 0;
let speed = 7;
let jumpVelocity = 0;
let jumpHeight = 0;
let spawnTimer = 0;
let lastFrame = 0;
let animationId = null;
let dialogueBusy = false;
let paused = false;

const PLAYER_X = -2.5;
const GROUND_Y = 0;

// ---------- UI ----------

const uiStyle = document.createElement("style");
uiStyle.textContent = `
#pause {
 position:absolute;top:82px;right:14px;z-index:5;
 display:none;border-radius:20px;padding:10px 16px;
 background:#153d2e;color:white;font-weight:bold;
}
#game-status {
 position:absolute;top:125px;left:0;right:0;
 text-align:center;color:white;font:bold 14px Arial;
 text-shadow:0 2px 5px #000;pointer-events:none;
}
#message {z-index:10;}
#speech {z-index:4;padding:0 18px;}
`;
document.head.appendChild(uiStyle);

const pauseButton = document.createElement("button");
pauseButton.id = "pause";
pauseButton.textContent = "PAUSE";
document.getElementById("game").appendChild(pauseButton);

const statusText = document.createElement("div");
statusText.id = "game-status";
document.getElementById("game").appendChild(statusText);

pauseButton.addEventListener("click", () => {
 if (!running) return;
 paused = !paused;
 pauseButton.textContent = paused ? "RESUME" : "PAUSE";
 statusText.textContent = paused ? "GAME PAUSED" : "";
 if (!paused) {
   clock.getDelta();
   animationId = requestAnimationFrame(loop);
 }
});

// ---------- 3D SCENE ----------

function createScene() {
 scene = new THREE.Scene();
 scene.background = new THREE.Color("#9bd4e4");
 scene.fog = new THREE.Fog("#b8d8bc", 16, 65);

 camera = new THREE.PerspectiveCamera(
   55, canvas.clientWidth / canvas.clientHeight, 0.1, 100
 );
 camera.position.set(0, 5.5, 12);
 camera.lookAt(0, 1.4, 0);

 renderer = new THREE.WebGLRenderer({
   canvas,
   antialias: true,
   powerPreference: "high-performance"
 });
 renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
 renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
 renderer.shadowMap.enabled = true;
 renderer.shadowMap.type = THREE.PCFSoftShadowMap;
 renderer.outputColorSpace = THREE.SRGBColorSpace;

 clock = new THREE.Clock();

 const sunlight = new THREE.DirectionalLight("#fff1cf", 2.3);
 sunlight.position.set(-5, 10, 7);
 sunlight.castShadow = true;
 sunlight.shadow.mapSize.set(1024, 1024);
 scene.add(sunlight);

 scene.add(new THREE.HemisphereLight("#dff5ff", "#53683b", 1.5));

 // Ground
 const ground = new THREE.Mesh(
   new THREE.PlaneGeometry(200, 100),
   new THREE.MeshStandardMaterial({color:"#638d48", roughness:1})
 );
 ground.rotation.x = -Math.PI / 2;
 ground.position.y = -0.08;
 ground.receiveShadow = true;
 scene.add(ground);

 // Running path
 const path = new THREE.Mesh(
   new THREE.PlaneGeometry(200, 5),
   new THREE.MeshStandardMaterial({color:"#b99a69", roughness:1})
 );
 path.rotation.x = -Math.PI / 2;
 path.position.set(0, -0.04, 0);
 path.receiveShadow = true;
 scene.add(path);

 createOrchard();
 createNewton();
 createClouds();
}

// ---------- ORCHARD ----------

function createTree(x, z, size = 1) {
 const group = new THREE.Group();
 group.position.set(x, 0, z);
 group.scale.setScalar(size);

 const trunk = new THREE.Mesh(
   new THREE.CylinderGeometry(.22, .34, 2.2, 9),
   new THREE.MeshStandardMaterial({color:"#70452b"})
 );
 trunk.position.y = 1.1;
 trunk.castShadow = true;
 group.add(trunk);

 for (let i = 0; i < 5; i++) {
   const crown = new THREE.Mesh(
     new THREE.SphereGeometry(1.05 - i * .08, 12, 10),
     new THREE.MeshStandardMaterial({
       color: ["#397a3d","#4b9146","#326c36"][i % 3],
       roughness: 1
     })
   );
   crown.position.set(
     Math.sin(i * 2.1) * .55,
     2.5 + (i % 2) * .48,
     Math.cos(i * 2.1) * .45
   );
   crown.castShadow = true;
   group.add(crown);
 }

 scene.add(group);
 trees.push(group);
}

function createOrchard() {
 for (let i = 0; i < 18; i++) {
   createTree(-12 + i * 3.2, -6, .8 + (i % 3) * .12);
   createTree(-12 + i * 3.2, 6, .9 + (i % 2) * .15);
 }
}

// ---------- CLOUDS ----------

function createClouds() {
 for (let i = 0; i < 7; i++) {
   const cloud = new THREE.Group();
   for (let j = 0; j < 4; j++) {
     const puff = new THREE.Mesh(
       new THREE.SphereGeometry(.55, 10, 8),
       new THREE.MeshStandardMaterial({color:"#ffffff"})
     );
     puff.position.set(j * .65, Math.sin(j) * .15, 0);
     cloud.add(puff);
   }
   cloud.position.set(-15 + i * 5, 7 + (i % 3), -8);
   scene.add(cloud);
 }
}

// ---------- NEWTON CHARACTER ----------

function createNewton() {
 newton = new THREE.Group();

 const coatMat = new THREE.MeshStandardMaterial({color:"#352c40"});
 const shirtMat = new THREE.MeshStandardMaterial({color:"#e7dfc9"});
 const skinMat = new THREE.MeshStandardMaterial({color:"#e9bd98"});
 const hairMat = new THREE.MeshStandardMaterial({color:"#ddd0bd"});

 // Body
 const coat = new THREE.Mesh(
   new THREE.BoxGeometry(.85, 1.2, .48), coatMat
 );
 coat.position.y = 1.05;
 coat.castShadow = true;
 newton.add(coat);

 const shirt = new THREE.Mesh(
   new THREE.BoxGeometry(.25, .9, .5), shirtMat
 );
 shirt.position.set(0, 1.08, .26);
 newton.add(shirt);

 // Head
 const head = new THREE.Mesh(
   new THREE.SphereGeometry(.37, 20, 16), skinMat
 );
 head.position.y = 1.95;
 head.castShadow = true;
 newton.add(head);

 // Historical white hair
 for (let i = 0; i < 8; i++) {
   const curl = new THREE.Mesh(
     new THREE.SphereGeometry(.2, 10, 8), hairMat
   );
   const angle = i * Math.PI / 4;
   curl.position.set(
     Math.cos(angle) * .31,
     2.12 + Math.sin(angle) * .15,
     Math.sin(angle) * .28
   );
   newton.add(curl);
 }

 // Eyes
 const eyeMat = new THREE.MeshStandardMaterial({color:"#241c18"});
 for (let x of [-.13, .13]) {
   const eye = new THREE.Mesh(
     new THREE.SphereGeometry(.035, 8, 8), eyeMat
   );
   eye.position.set(x, 1.98, .33);
   newton.add(eye);
 }

 // Legs and arms
 const limbMat = new THREE.MeshStandardMaterial({color:"#28232c"});
 newton.userData.legs = [];
 newton.userData.arms = [];

 for (let x of [-.23, .23]) {
   const leg = new THREE.Mesh(
     new THREE.BoxGeometry(.2, .65, .23), limbMat
   );
   leg.position.set(x, .32, 0);
   leg.castShadow = true;
   newton.add(leg);
   newton.userData.legs.push(leg);

   const arm = new THREE.Mesh(
     new THREE.BoxGeometry(.19, .75, .2), coatMat
   );
   arm.position.set(x * 2.5, 1.12, 0);
   arm.castShadow = true;
   newton.add(arm);
   newton.userData.arms.push(arm);
 }

 // Shoes
 for (let x of [-.23, .23]) {
   const shoe = new THREE.Mesh(
     new THREE.BoxGeometry(.32, .14, .43),
     new THREE.MeshStandardMaterial({color:"#211d20"})
   );
   shoe.position.set(x, .08, .09);
   newton.add(shoe);
 }

 newton.position.set(PLAYER_X, 0, 0);
 scene.add(newton);
}

// ---------- APPLES ----------

function createApple() {
 const apple = new THREE.Group();

 const fruit = new THREE.Mesh(
   new THREE.SphereGeometry(.34, 20, 16),
   new THREE.MeshStandardMaterial({
     color:"#e32925",
     roughness:.3,
     metalness:.05,
     emissive:"#400500"
   })
 );
 fruit.scale.set(1, 1.08, .9);
 fruit.castShadow = true;
 apple.add(fruit);

 const stem = new THREE.Mesh(
   new THREE.CylinderGeometry(.035, .045, .2, 7),
   new THREE.MeshStandardMaterial({color:"#56391c"})
 );
 stem.position.y = .38;
 apple.add(stem);

 const leaf = new THREE.Mesh(
   new THREE.SphereGeometry(.13, 10, 8),
   new THREE.MeshStandardMaterial({color:"#43a047"})
 );
 leaf.scale.set(1.5, .35, .7);
 leaf.position.set(.12, .43, 0);
 apple.add(leaf);

 const glow = new THREE.PointLight("#ff5b26", 1.2, 2.5);
 glow.position.y = .1;
 apple.add(glow);

 apple.position.set(13, 1.55, 0);
 apple.userData.collected = false;
 scene.add(apple);
 apples.push(apple);
}

// ---------- JUMPING ----------

function jump() {
 if (!running || paused || jumpHeight > 0) return;
 jumpVelocity = 8.5;
}

jumpButton.addEventListener("click", jump);
canvas.addEventListener("pointerdown", jump);

// ---------- NEWTON'S DIALOGUE ----------

function speak(text) {
 if (!("speechSynthesis" in window)) return;

 // Never cancel an unfinished sentence.
 if (dialogueBusy) return;

 dialogueBusy = true;
 speech.textContent = text;

 const utterance = new SpeechSynthesisUtterance(text);
 utterance.rate = 0.88;
 utterance.pitch = 0.95;

 utterance.onend = () => {
   dialogueBusy = false;
 };
 utterance.onerror = () => {
   dialogueBusy = false;
 };

 speechSynthesis.speak(utterance);
}

// ---------- SCORE AND DIFFICULTY ----------

function collectApple(apple) {
 apple.userData.collected = true;
 score++;

 scoreText.textContent = score + " / 50";

 // Dialogue only after every five apples.
 if (score % 5 === 0) {
   speak("For every action, there is an equal and opposite reaction!");
   speed = Math.min(speed + .65, 13);
   paceText.textContent = "Level " + (score / 5 + 1);
 }

 // Remove collected apple.
 scene.remove(apple);
 apples = apples.filter(a => a !== apple);

 if (score >= 50) finishGame(true);
}

// ---------- FINISH ----------

function finishGame(won) {
 running = false;
 paused = false;
 cancelAnimationFrame(animationId);
 jumpButton.style.display = "none";
 pauseButton.style.display = "none";

 if (won) {
   speech.textContent = "Eureka! I have discovered the colours of white light!";
   speak("Eureka! I have discovered the colours of white light!");
   showSpectrum();
   message.innerHTML = `
     <h1>🌈 EUREKA!</h1>
     <p>Newton has discovered the colours hidden in white light!</p>
     <button id="final-restart">PLAY AGAIN</button>
   `;
 } else {
   speech.textContent = "The adventure is over!";
   message.innerHTML = `
     <h1>Adventure Over</h1>
     <p>You collected ${score} apples.</p>
     <button id="final-restart">TRY AGAIN</button>
   `;
 }

 message.hidden = false;
 document.getElementById("final-restart")
   .addEventListener("click", startGame);
}

function showSpectrum() {
 const colors = [
   "#ff0000","#ff8500","#ffff00",
   "#00bb44","#0088ff","#3535cc","#9400d3"
 ];

 const rainbow = new THREE.Group();

 colors.forEach((color, i) => {
   const strip = new THREE.Mesh(
     new THREE.BoxGeometry(.19, 2.5, .12),
     new THREE.MeshStandardMaterial({
       color,
       emissive:color,
       emissiveIntensity:.35
     })
   );
   strip.position.set(-.6 + i * .2, 3, -1);
   strip.rotation.z = -.4;
   rainbow.add(strip);
 });

 const prism = new THREE.Mesh(
   new THREE.ConeGeometry(1.1, 1.5, 3),
   new THREE.MeshPhysicalMaterial({
     color:"#dffaff",
     transparent:true,
     opacity:.65,
     roughness:.08,
     metalness:.1
   })
 );
 prism.position.set(0, 1.4, -1);
 prism.rotation.y = Math.PI / 2;
 scene.add(prism);
 scene.add(rainbow);
}

// ---------- GAME START ----------

function startGame() {
 score = 0;
 speed = 7;
 jumpHeight = 0;
 jumpVelocity = 0;
 spawnTimer = 0;
 apples.forEach(a => scene.remove(a));
 apples = [];
 running = true;
 paused = false;
 dialogueBusy = false;

 if ("speechSynthesis" in window) speechSynthesis.cancel();

 scoreText.textContent = "0 / 50";
 paceText.textContent = "Calm";
 speech.textContent = "Collect the apples!";
 statusText.textContent = "";

 message.hidden = true;
 jumpButton.style.display = "block";
 pauseButton.style.display = "block";
 pauseButton.textContent = "PAUSE";
 restartButton.hidden = true;

 clock.start();
 lastFrame = 0;
 cancelAnimationFrame(animationId);
 animationId = requestAnimationFrame(loop);
}

// ---------- MAIN GAME LOOP ----------

function loop(time) {
 if (!running || paused) return;

 const delta = Math.min((time - (lastFrame || time)) / 1000, .04);
 lastFrame = time;

 const dt = delta || .016;

 // Newton's jump and gravity
 if (jumpHeight > 0 || jumpVelocity > 0) {
   jumpVelocity -= 20 * dt;
   jumpHeight += jumpVelocity * dt;

   if (jumpHeight < 0) {
     jumpHeight = 0;
     jumpVelocity = 0;
   }
 }

 newton.position.y = jumpHeight;

 // Running animation
 const runCycle = time * .012;
 newton.userData.legs.forEach((leg, i) => {
   leg.rotation.x = Math.sin(runCycle + i * Math.PI) * .55;
 });
 newton.userData.arms.forEach((arm, i) => {
   arm.rotation.x = Math.sin(runCycle + i * Math.PI + Math.PI) * .45;
 });

 // Apple spawning
 spawnTimer += dt;
 const spawnInterval = Math.max(.95, 1.65 - score * .008);

 if (spawnTimer >= spawnInterval) {
   createApple();
   spawnTimer = 0;
 }

 // Apple movement and collision
 for (const apple of [...apples]) {
   apple.position.x -= speed * dt;
   apple.rotation.z += dt * 1.4;
   apple.position.y = 1.55 + Math.sin(time * .004 + apple.position.x) * .08;

   const distance = Math.abs(apple.position.x - PLAYER_X);

   if (distance < .72 && jumpHeight > .45) {
     collectApple(apple);
     if (!running) break;
   } else if (apple.position.x < PLAYER_X - .8) {
     finishGame(false);
     break;
   }
 }

 // Slight orchard movement for a sense of running
 trees.forEach(tree => {
   tree.position.x -= speed * dt * .12;
   if (tree.position.x < -18) tree.position.x = 18;
 });

 renderer.render(scene, camera);

 if (running && !paused) {
   animationId = requestAnimationFrame(loop);
 }
}

// ---------- RESIZE ----------

function resizeGame() {
 if (!renderer || !camera) return;

 const width = canvas.clientWidth;
 const height = canvas.clientHeight;

 camera.aspect = width / height;
 camera.updateProjectionMatrix();
 renderer.setSize(width, height, false);
 renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
}

window.addEventListener("resize", resizeGame);

// ---------- INITIALISE ----------

try {
 createScene();
 renderer.render(scene, camera);
 document.getElementById("start").addEventListener("click", startGame);
 restartButton.addEventListener("click", startGame);
} catch (error) {
 console.error("Game setup failed:", error);
 speech.textContent = "The 3D game could not start. Please refresh the page.";
}

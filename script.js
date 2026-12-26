hereconst canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const paceText = document.getElementById("pace");
const message = document.getElementById("message");
const speech = document.getElementById("speech");
const jumpButton = document.getElementById("jump");

let W, H, ground;
let running = false;
let score = 0;
let speed = 3;
let playerY = 0;
let velocity = 0;
let apples = [];
let trees = [];
let lastTime = 0;
let spawnTimer = 0;
let animation;

function resize() {
  const rect = canvas.getBoundingClientRect();
  W = rect.width;
  H = rect.height;
  canvas.width = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  ground = H * 0.79;
  trees = Array.from({length: 8}, (_,i) => ({
    x: i * W / 4,
    height: 90 + Math.random()*70
  }));
}
window.addEventListener("resize", resize);
resize();

function speak(text) {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    speechSynthesis.speak(utterance);
  }
}

function drawTree(x, height) {
  ctx.fillStyle = "#694329";
  ctx.fillRect(x-9, ground-height, 18, height);

  ctx.fillStyle = "#28613b";
  ctx.beginPath();
  ctx.arc(x, ground-height, 43, 0, Math.PI*2);
  ctx.arc(x-27, ground-height+22, 32, 0, Math.PI*2);
  ctx.arc(x+28, ground-height+22, 32, 0, Math.PI*2);
  ctx.fill();
}

function drawNewton(x, y) {
  ctx.save();
  ctx.translate(x, y);

  // Historical-style clothing
  ctx.fillStyle = "#302a39";
  ctx.beginPath();
  ctx.moveTo(-17,-44);
  ctx.lineTo(17,-44);
  ctx.lineTo(25,0);
  ctx.lineTo(-25,0);
  ctx.fill();

  ctx.fillStyle = "#f0c49b";
  ctx.beginPath();
  ctx.arc(0,-55,13,0,Math.PI*2);
  ctx.fill();

  // Hair and coat details
  ctx.fillStyle = "#ddd0bd";
  ctx.beginPath();
  ctx.arc(-11,-64,7,0,Math.PI*2);
  ctx.arc(10,-64,7,0,Math.PI*2);
  ctx.fill();

  ctx.strokeStyle = "#e8d6b2";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0,-43);
  ctx.lineTo(0,-8);
  ctx.stroke();

  ctx.strokeStyle = "#25202a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-13,-5);
  ctx.lineTo(-19,0);
  ctx.moveTo(13,-5);
  ctx.lineTo(19,0);
  ctx.stroke();

  ctx.restore();
}

function drawApple(x,y) {
  ctx.fillStyle = "#b52c24";
  ctx.beginPath();
  ctx.arc(x,y,13,0,Math.PI*2);
  ctx.fill();
  ctx.fillStyle = "#f5bd55";
  ctx.beginPath();
  ctx.arc(x-4,y-4,3,0,Math.PI*2);
  ctx.fill();
  ctx.strokeStyle = "#55401c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x,y-12);
  ctx.lineTo(x+2,y-20);
  ctx.stroke();
  ctx.fillStyle = "#3d853e";
  ctx.beginPath();
  ctx.ellipse(x+7,y-18,6,3,-.4,0,Math.PI*2);
  ctx.fill();
}

function draw() {
  ctx.clearRect(0,0,W,H);

  // Sunlit sky
  const sky = ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,"#83c6bb");
  sky.addColorStop(1,"#e8d79b");
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,W,H);

  // Distant hills
  ctx.fillStyle = "#91ad70";
  ctx.beginPath();
  ctx.moveTo(0,ground);
  ctx.quadraticCurveTo(W*.5,H*.45,W,ground);
  ctx.fill();

  // Orchard trees
  trees.forEach(t => drawTree(t.x, t.height));

  // Grass
  ctx.fillStyle = "#426c36";
  ctx.fillRect(0,ground,W,H-ground);

  ctx.strokeStyle = "#91a951";
  for(let i=0;i<30;i++){
    const x=(i*83)%W;
    ctx.beginPath();
    ctx.moveTo(x,ground+12);
    ctx.lineTo(x-4,ground+4);
    ctx.stroke();
  }

  const px = W*.25;
  drawNewton(px,ground-45+playerY);

  apples.forEach(a => drawApple(a.x,a.y));

  if (score >= 50) {
    ctx.fillStyle = "white";
    ctx.font = "bold 35px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("EUREKA!",W/2,H*.35);
    ctx.font = "20px Arial";
    ctx.fillText("The colours hidden in white light!",W/2,H*.35+35);
    // Spectrum
    ["#e33","#f90","#ee3","#3b5","#39c","#45c","#a4c"]
      .forEach((c,i)=>{
        ctx.fillStyle=c;
        ctx.fillRect(W/2-105+i*30,H*.35+60,30,12);
      });
  }
}

function jump() {
  if (running && playerY === 0) {
    velocity = -13;
  }
}

function startGame() {
  score = 0;
  speed = 3;
  apples = [];
  playerY = 0;
  velocity = 0;
  spawnTimer = 0;
  running = true;
  lastTime = 0;

  scoreText.textContent = "0 / 50";
  paceText.textContent = "Calm";
  speech.textContent = "Catch the apples!";
  message.hidden = true;
  jumpButton.style.display = "block";
  document.getElementById("restart").hidden = true;

  cancelAnimationFrame(animation);
  animation = requestAnimationFrame(loop);
}

function finish() {
  running = false;
  jumpButton.style.display = "none";
  document.getElementById("restart").hidden = false;
  speech.textContent = score >= 50 ? "Eureka! I have discovered the spectrum!" : "The adventure is over!";
  if(score >= 50) speak("Eureka! I have discovered the colours of white light!");
  else speak("The adventure is over.");
}

function loop(time) {
  if (!running) return;

  const dt = Math.min((time-lastTime)/16.67 || 1, 2);
  lastTime = time;

  velocity += 0.65*dt;
  playerY += velocity*dt;

  if(playerY > 0) {
    playerY = 0;
    velocity = 0;
  }

  spawnTimer += dt;
  if(spawnTimer > 105) {
    apples.push({x:W+20,y:ground-105,passed:false});
    spawnTimer = 0;
  }

  const px = W*.25;
  apples.forEach(a => {
    a.x -= speed*dt;

    // Collect an apple while jumping
    if(!a.passed && Math.abs(a.x-px)<25 &&
       playerY < -35) {
      a.passed = true;
      score++;
      scoreText.textContent = score+" / 50";
      speech.textContent =
        "For every action, there is an equal and opposite reaction!";
      speak("For every action, there is an equal and opposite reaction.");

      if(score % 5 === 0) {
        speed += 0.5;
        paceText.textContent = "Faster!";
      }
      if(score >= 50) {
        finish();
      }
    }

    // Missing an apple ends the run
    if(!a.passed && a.x < px-22) {
      finish();
    }
  });

  apples = apples.filter(a=>a.x>-30 && !a.passed);

  trees.forEach(t=>{
    t.x -= speed*.3*dt;
    if(t.x < -80) t.x = W+80;
  });

  draw();
  if(running) animation = requestAnimationFrame(loop);
}

document.getElementById("start").addEventListener("click",startGame);
document.getElementById("restart").addEventListener("click",startGame);
jumpButton.addEventListener("click",jump);
canvas.addEventListener("pointerdown",jump);

draw();

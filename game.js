const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start-button");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const PLATFORM_HEIGHT = 24;
const PLATFORM_Y = HEIGHT - 58;
const SNOW_LEVEL = 150;
const GRAVITY = 1450;

let gifts = [];
let activeGift = null;
let score = 0;
let gameState = "ready";
let lastTime = 0;
let direction = 1;
let moveSpeed = 170;
let nextGiftNumber = 0;
let cameraY = 0;
let cameraTargetY = 0;

const palettes = [
  { box: "#e84a43", ribbon: "#ffe28a" },
  { box: "#2878b8", ribbon: "#e8f5ff" },
  { box: "#35a36f", ribbon: "#ffe28a" },
  { box: "#9a5bb4", ribbon: "#f8e3ff" },
  { box: "#f08a38", ribbon: "#fff0bd" },
];

function randomGift() {
  nextGiftNumber += 1;
  const width = Math.round(78 + Math.random() * 62);
  const height = Math.round(52 + Math.random() * 22);
  const palette = palettes[nextGiftNumber % palettes.length];
  return {
    x: 20,
    y: 68,
    width,
    height,
    vx: moveSpeed * direction,
    vy: 0,
    moving: true,
    palette,
  };
}

function resetGame() {
  gifts = [];
  activeGift = null;
  score = 0;
  direction = 1;
  moveSpeed = 170;
  nextGiftNumber = 0;
  cameraY = 0;
  cameraTargetY = 0;
  scoreElement.textContent = "0";
  gameState = "playing";
  overlay.classList.add("hidden");
  spawnGift();
  lastTime = performance.now();
  requestAnimationFrame(update);
}

function spawnGift() {
  activeGift = randomGift();
  const height = activeGift.height;
  const dropHeight = Math.min(220, 50 + score * 12);
  if (gifts.length > 0) {
    const topGift = gifts.reduce((highest, gift) => (
      gift.y < highest.y ? gift : highest
    ));
    activeGift.y = topGift.y - height - dropHeight;
  } else {
    activeGift.y = PLATFORM_Y - height - dropHeight;
  }
  direction *= -1;
  activeGift.vx = moveSpeed * direction;
  activeGift.x = direction > 0 ? 10 : WIDTH - activeGift.width - 10;
}

function dropGift() {
  if (gameState !== "playing" || !activeGift || !activeGift.moving) return;
  activeGift.moving = false;
  activeGift.vy = 20;
}

function endGame() {
  gameState = "ended";
  overlayKicker.textContent = "Vánoční stavba skončila";
  overlayTitle.textContent = `Dosáhl/a jsi skóre ${score}!`;
  overlayText.textContent =
    score >= 10
      ? "Úžasná věž — Santa Claus by byl pyšný."
      : "Příště cíl na střed a postav ještě vyšší věž.";
  startButton.textContent = "Hrát znovu";
  overlay.classList.remove("hidden");
}

function intersectsGift(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function settleGift() {
  const below = gifts.length
    ? gifts[gifts.length - 1]
    : { x: WIDTH / 2 - 150, y: PLATFORM_Y, width: 300, height: PLATFORM_HEIGHT };

  const overlapLeft = Math.max(activeGift.x, below.x);
  const overlapRight = Math.min(activeGift.x + activeGift.width, below.x + below.width);

  if (overlapRight <= overlapLeft) {
    activeGift.y = below.y - activeGift.height;
    gifts.push(activeGift);
    activeGift = null;
    endGame();
    return;
  }

  activeGift.y = below.y - activeGift.height;
  activeGift.x = overlapLeft;
  activeGift.width = overlapRight - overlapLeft;
  gifts.push(activeGift);
  activeGift = null;
  score += 1;
  scoreElement.textContent = String(score);
  moveSpeed = Math.min(340, 170 + score * 12);

  const topGift = gifts.reduce((highest, gift) => (
    gift.y < highest.y ? gift : highest
  ));
  const cameraUpShift = 210 - topGift.y;
  cameraTargetY = Math.max(cameraTargetY, 0, cameraUpShift);

  spawnGift();
}

function update(time) {
  if (gameState !== "playing") {
    draw();
    return;
  }

  const dt = Math.min((time - lastTime) / 1000, 0.032);
  lastTime = time;
  cameraY += (cameraTargetY - cameraY) * Math.min(1, dt * 5);

  if (activeGift.moving) {
    activeGift.x += activeGift.vx * dt;
    if (activeGift.x <= 10) {
      activeGift.x = 10;
      activeGift.vx = Math.abs(activeGift.vx);
    } else if (activeGift.x + activeGift.width >= WIDTH - 10) {
      activeGift.x = WIDTH - activeGift.width - 10;
      activeGift.vx = -Math.abs(activeGift.vx);
    }
  } else {
    activeGift.vy += GRAVITY * dt;
    activeGift.y += activeGift.vy * dt;

    const below = gifts.length
      ? gifts[gifts.length - 1]
      : { x: WIDTH / 2 - 150, y: PLATFORM_Y, width: 300, height: PLATFORM_HEIGHT };

    if (
      activeGift.y + activeGift.height >= below.y &&
      intersectsGift(activeGift, below)
    ) {
      settleGift();
    } else if (activeGift.y > HEIGHT + 80) {
      activeGift = null;
      endGame();
    }
  }

  draw();
  requestAnimationFrame(update);
}

function drawBackground() {
  const zone = Math.floor(score / 10) % 3;
  if (zone === 0) drawNorthPole();
  if (zone === 1) drawSantaVillage();
  if (zone === 2) drawSpace();
}

function drawNorthPole() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#78bfe5");
  gradient.addColorStop(1, "#dff7ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.quadraticCurveTo(150, 380, 300, 430);
  ctx.quadraticCurveTo(470, 360, 720, 430);
  ctx.lineTo(720, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#eafaff";
  ctx.beginPath();
  ctx.moveTo(48, 415);
  ctx.lineTo(105, 326);
  ctx.lineTo(162, 415);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(555, 400);
  ctx.lineTo(628, 290);
  ctx.lineTo(702, 400);
  ctx.closePath();
  ctx.fill();

  drawPenguin(75, 462, 1);
  drawPenguin(635, 448, 0.9);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText("SEVERNI POL - TUCNACI", 24, 42);
}

function drawPenguin(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#243b4a";
  ctx.beginPath();
  ctx.ellipse(0, 24, 24, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f5fbff";
  ctx.beginPath();
  ctx.ellipse(0, 31, 15, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#243b4a";
  ctx.beginPath();
  ctx.arc(0, 0, 19, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#f4bb45";
  ctx.beginPath();
  ctx.moveTo(-5, 4);
  ctx.lineTo(5, 4);
  ctx.lineTo(0, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSantaVillage() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#27345f");
  gradient.addColorStop(0.72, "#7d8fbd");
  gradient.addColorStop(1, "#d9edf3");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#edf4f7";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.quadraticCurveTo(180, 350, 360, 390);
  ctx.quadraticCurveTo(540, 350, 720, 390);
  ctx.lineTo(720, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();

  for (const [x, y, w, h] of [[65, 330, 110, 90], [230, 350, 95, 70], [510, 315, 125, 105]]) {
    ctx.fillStyle = "#9e4d43";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#f0e7d2";
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + w / 2, y - 55);
    ctx.lineTo(x + w + 10, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd36a";
    ctx.fillRect(x + w * 0.42, y + 28, 18, 26);
  }

  drawSanta(618, 180, 0.75);
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText("VESNICE U SANTY", 24, 42);
}

function drawSanta(x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#e8463f";
  ctx.fillRect(-46, -18, 92, 18);
  ctx.fillRect(-38, 0, 76, 66);
  ctx.fillStyle = "#f1c9a5";
  ctx.beginPath();
  ctx.arc(0, -34, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, 2, 32, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = "#e8463f";
  ctx.beginPath();
  ctx.arc(0, -52, 31, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-31, -54, 62, 12);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(28, -55, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpace() {
  ctx.fillStyle = "#090d24";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 62; i += 1) {
    const x = (i * 137 + 29) % WIDTH;
    const y = (i * 71 + cameraY * 0.08) % HEIGHT;
    ctx.fillStyle = i % 5 === 0 ? "#ffd86a" : "#ffffff";
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 3) * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#4b82a8";
  ctx.beginPath();
  ctx.arc(650, 470 - (cameraY % 90), 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#77b88a";
  ctx.beginPath();
  ctx.arc(626, 446 - (cameraY % 90), 25, 0, Math.PI * 2);
  ctx.arc(674, 500 - (cameraY % 90), 19, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText("VESMIRNY KLUB", 24, 42);
}

function drawGift(gift) {
  ctx.save();
  const screenY = gift.y - cameraY;
  ctx.shadowColor = "rgba(31, 55, 65, 0.22)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 5;

  ctx.fillStyle = gift.palette.box;
  ctx.fillRect(gift.x, screenY, gift.width, gift.height);

  ctx.shadowColor = "transparent";
  ctx.fillStyle = gift.palette.ribbon;
  ctx.fillRect(
    gift.x + gift.width * 0.42,
    screenY,
    Math.max(10, gift.width * 0.16),
    gift.height,
  );
  ctx.fillRect(gift.x, screenY + gift.height * 0.38, gift.width, Math.max(8, gift.height * 0.16));

  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(gift.x + 1, screenY + 1, gift.width - 2, gift.height - 2);

  ctx.restore();
}

function drawPlatform() {
  const screenY = PLATFORM_Y - cameraY;
  ctx.fillStyle = "#9a6b45";
  ctx.fillRect(WIDTH / 2 - 150, screenY, 300, PLATFORM_HEIGHT);
  ctx.fillStyle = "#bb8d61";
  ctx.fillRect(WIDTH / 2 - 150, screenY, 300, 7);
  ctx.fillStyle = "#785135";
  ctx.fillRect(WIDTH / 2 - 120, screenY + PLATFORM_HEIGHT, 28, 34);
  ctx.fillRect(WIDTH / 2 + 92, screenY + PLATFORM_HEIGHT, 28, 34);
}

function draw() {
  drawBackground();
  drawPlatform();

  for (const gift of gifts) {
    drawGift(gift);
  }
  if (activeGift) {
    drawGift(activeGift);
  }

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "700 13px Trebuchet MS";
  ctx.textAlign = "left";
  ctx.fillText("Dárky ve věži: " + score, 20, HEIGHT - 18);
}

startButton.addEventListener("click", (event) => {
  event.stopPropagation();
  resetGame();
});

canvas.addEventListener("pointerdown", dropGift);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (gameState === "playing") dropGift();
  }
});

draw();

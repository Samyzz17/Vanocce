const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlay-kicker");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start-button");
const nameStep = document.getElementById("name-step");
const playerNameInput = document.getElementById("player-name");
const difficultyStep = document.getElementById("difficulty-step");
const difficultyButtons = document.querySelectorAll(".difficulty-button");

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
let playerName = "";
let selectedDifficulty = "mid";
let overlayStep = "name";

const difficulties = {
  easy: { baseSpeed: 120, growth: 8, maxSpeed: 260 },
  mid: { baseSpeed: 170, growth: 11, maxSpeed: 340 },
  hard: { baseSpeed: 240, growth: 14, maxSpeed: 420 },
};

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
    angle: 0,
    angularVelocity: (Math.random() - 0.5) * 0.35,
    squash: 1,
    stretch: 1,
    moving: true,
    palette,
  };
}

function resetGame() {
  gifts = [];
  activeGift = null;
  score = 0;
  direction = 1;
  moveSpeed = difficulties[selectedDifficulty].baseSpeed;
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
  const dropHeight = Math.min(120, 50 + score * 8);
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
  activeGift.angularVelocity += activeGift.vx * 0.0022;
}

function endGame() {
  gameState = "ended";
  overlayKicker.textContent = "Vánoční stavba skončila";
  overlayTitle.textContent = `${playerName}, dosáhl/a jsi skóre ${score}!`;
  overlayText.textContent =
    score >= 10
      ? "Úžasná věž — Santa Claus by byl pyšný."
      : "Příště cíl na střed a postav ještě vyšší věž.";
  nameStep.hidden = true;
  difficultyStep.hidden = true;
  startButton.hidden = false;
  startButton.textContent = "Hrát znovu";
  overlayStep = "restart";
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
  activeGift.angle *= 0.15;
  activeGift.angularVelocity *= 0.12;
  activeGift.squash = 0.82;
  activeGift.stretch = 1.12;
  gifts.push(activeGift);
  activeGift = null;
  score += 1;
  scoreElement.textContent = String(score);
  const difficulty = difficulties[selectedDifficulty];
  moveSpeed = Math.min(difficulty.maxSpeed, difficulty.baseSpeed + score * difficulty.growth);

  const topGift = gifts.reduce((highest, gift) => (
    gift.y < highest.y ? gift : highest
  ));
  cameraTargetY = topGift.y < 210 ? topGift.y - 210 : 0;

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
  for (const gift of gifts) {
    gift.squash = 1 + (gift.squash - 1) * Math.pow(0.88, dt * 60);
    gift.stretch = 1 + (gift.stretch - 1) * Math.pow(0.88, dt * 60);
  }

  if (activeGift.moving) {
    activeGift.x += activeGift.vx * dt;
    activeGift.angle = Math.sin(time * 0.004 + nextGiftNumber) * 0.025;
    if (activeGift.x <= 10) {
      activeGift.x = 10;
      activeGift.vx = Math.abs(activeGift.vx);
      activeGift.angularVelocity = 0.8;
    } else if (activeGift.x + activeGift.width >= WIDTH - 10) {
      activeGift.x = WIDTH - activeGift.width - 10;
      activeGift.vx = -Math.abs(activeGift.vx);
      activeGift.angularVelocity = -0.8;
    }
  } else {
    const wind = Math.sin(time * 0.0012 + score * 0.7) * (8 + score * 0.12);
    activeGift.vx += wind * dt;
    activeGift.vx *= Math.pow(0.992, dt * 60);
    activeGift.x += activeGift.vx * dt;
    activeGift.angle += activeGift.angularVelocity * dt;
    activeGift.angularVelocity *= Math.pow(0.985, dt * 60);
    activeGift.angle = Math.max(-0.22, Math.min(0.22, activeGift.angle));
    activeGift.x = Math.max(5, Math.min(WIDTH - activeGift.width - 5, activeGift.x));
    if (activeGift.x <= 5) {
      activeGift.vx = Math.abs(activeGift.vx) * 0.72;
      activeGift.angularVelocity = 0.65;
    } else if (activeGift.x >= WIDTH - activeGift.width - 5) {
      activeGift.vx = -Math.abs(activeGift.vx) * 0.72;
      activeGift.angularVelocity = -0.65;
    }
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
  const zone = Math.floor(score / 10);
  if (zone === 0) drawNorthPole();
  else if (zone === 1) drawSantaVillage();
  else if (zone === 2) drawSpace();
  else if (zone === 3) drawCandyKingdom();
  else if (zone === 4) drawAuroraMountain();
  else if (zone === 5) drawToyWorkshop();
  else drawDreamWorld(zone);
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

function drawCandyKingdom() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#6a2c70");
  gradient.addColorStop(0.65, "#d96ca4");
  gradient.addColorStop(1, "#ffd6e8");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#fff2a8";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(180, 420, 360, 470);
  ctx.quadraticCurveTo(540, 420, 720, 470);
  ctx.lineTo(720, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 7; i += 1) {
    const x = 40 + i * 106;
    const y = 430 - (i % 3) * 38;
    ctx.fillStyle = i % 2 === 0 ? "#ef5b78" : "#6bc9b9";
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(x - 8, y - 8, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText("KRAJINA SLADKÝCH DÁRKŮ", 24, 42);
}

function drawAuroraMountain() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#07152f");
  gradient.addColorStop(0.55, "#153d62");
  gradient.addColorStop(1, "#8de0d1");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = "#79ffd8";
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(-20, 120);
  ctx.bezierCurveTo(180, 20, 280, 190, 470, 90);
  ctx.bezierCurveTo(570, 38, 650, 110, 740, 35);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#1b4d62";
  ctx.beginPath();
  ctx.moveTo(0, 460);
  ctx.lineTo(170, 260);
  ctx.lineTo(330, 460);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(280, 460);
  ctx.lineTo(510, 220);
  ctx.lineTo(720, 460);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#efffff";
  ctx.beginPath();
  ctx.moveTo(125, 320);
  ctx.lineTo(170, 260);
  ctx.lineTo(214, 320);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(452, 296);
  ctx.lineTo(510, 220);
  ctx.lineTo(568, 296);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText("POLÁRNÍ HORY", 24, 42);
}

function drawToyWorkshop() {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#6d4b8c");
  gradient.addColorStop(1, "#c7a8d8");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = "#f0c98b";
  ctx.fillRect(0, 430, WIDTH, 170);
  ctx.fillStyle = "#9d6d43";
  ctx.fillRect(0, 430, WIDTH, 18);

  const toys = [
    [80, 390, "#e84a43"],
    [230, 365, "#3e9dd8"],
    [390, 385, "#f1c64a"],
    [550, 360, "#58b881"],
  ];
  for (const [x, y, color] of toys) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 38, y - 32, 76, 62);
    ctx.fillStyle = "#fff4ca";
    ctx.fillRect(x - 7, y - 32, 14, 62);
    ctx.fillRect(x - 38, y - 7, 76, 14);
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText("SANTOVA DÍLNA", 24, 42);
}

function drawDreamWorld(zone) {
  const hue = (zone * 47) % 360;
  const hueTwo = (hue + 72) % 360;
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, `hsl(${hue} 58% 18%)`);
  gradient.addColorStop(0.62, `hsl(${hueTwo} 62% 48%)`);
  gradient.addColorStop(1, `hsl(${hue + 32} 70% 78%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = `hsla(${hueTwo} 75% 92% / 0.9)`;
  ctx.beginPath();
  ctx.moveTo(0, 455);
  for (let x = 0; x <= WIDTH; x += 80) {
    const y = 420 + ((x / 80 + zone) % 3) * 22;
    ctx.quadraticCurveTo(x + 40, y - 55, x + 80, y);
  }
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 9; i += 1) {
    const x = 45 + i * 78;
    const y = 340 + ((i * 53 + zone * 19) % 100);
    ctx.fillStyle = `hsl(${(hue + i * 31) % 360} 76% 68%)`;
    ctx.beginPath();
    ctx.arc(x, y, 13 + (i % 3) * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 18px Trebuchet MS";
  ctx.fillText(`SVĚT ČÍSLO ${zone - 5}`, 24, 42);
}

function drawGift(gift) {
  ctx.save();
  const screenY = gift.y - cameraY;
  const centerX = gift.x + gift.width / 2;
  const centerY = screenY + gift.height / 2;
  ctx.translate(centerX, centerY);
  ctx.rotate(gift.angle || 0);
  ctx.scale(gift.stretch || 1, gift.squash || 1);
  ctx.shadowColor = "rgba(31, 55, 65, 0.22)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 5;

  ctx.fillStyle = gift.palette.box;
  ctx.fillRect(-gift.width / 2, -gift.height / 2, gift.width, gift.height);

  ctx.shadowColor = "transparent";
  ctx.fillStyle = gift.palette.ribbon;
  ctx.fillRect(
    -gift.width / 2 + gift.width * 0.42,
    -gift.height / 2,
    Math.max(10, gift.width * 0.16),
    gift.height,
  );
  ctx.fillRect(
    -gift.width / 2,
    -gift.height / 2 + gift.height * 0.38,
    gift.width,
    Math.max(8, gift.height * 0.16),
  );

  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    -gift.width / 2 + 1,
    -gift.height / 2 + 1,
    gift.width - 2,
    gift.height - 2,
  );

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

function showNameSetup() {
  overlayStep = "name";
  overlayKicker.textContent = "Vánoční výzva";
  overlayTitle.textContent = "Jak se jmenuješ?";
  overlayText.textContent = "Zadej své jméno a připrav se stavět nejvyšší dárkovou věž.";
  nameStep.hidden = false;
  difficultyStep.hidden = true;
  startButton.hidden = false;
  startButton.textContent = "Pokračovat";
  window.setTimeout(() => playerNameInput.focus(), 50);
}

function showDifficultySetup() {
  const cleanedName = playerNameInput.value.trim();
  if (!cleanedName) {
    overlayText.textContent = "Nejprve zadej své jméno.";
    playerNameInput.focus();
    return;
  }

  playerName = cleanedName;
  overlayStep = "difficulty";
  overlayKicker.textContent = `Vítej, ${playerName}!`;
  overlayTitle.textContent = "Vyber úroveň hry";
  overlayText.textContent = "Čím vyšší obtížnost, tím rychleji se dárky pohybují.";
  nameStep.hidden = true;
  difficultyStep.hidden = false;
  startButton.hidden = true;
}

startButton.addEventListener("click", (event) => {
  event.stopPropagation();
  if (overlayStep === "name") {
    showDifficultySetup();
  } else if (overlayStep === "restart") {
    resetGame();
  }
});

playerNameInput.addEventListener("keydown", (event) => {
  if (event.code === "Enter") {
    event.preventDefault();
    showDifficultySetup();
  }
});

for (const button of difficultyButtons) {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    selectedDifficulty = button.dataset.difficulty;
    resetGame();
  });
}

canvas.addEventListener("pointerdown", dropGift);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    if (gameState === "playing") dropGift();
  }
});

showNameSetup();
draw();

"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const titleElement = document.getElementById("title");
const messageElement = document.getElementById("message");
const startButton = document.getElementById("start-button");
const scoreValueElement = document.getElementById("score-value");
const healthElement = document.getElementById("health");

const WORLD_WIDTH = 3200;
const GRAVITY = 0.7;
const keys = { left: false, right: false, jump: false };

let state = "ready";
let cameraX = 0;
let score = 0;
let health = 3;
let invulnerable = 0;
let lastTime = 0;

const player = {
  x: 80,
  y: 380,
  width: 34,
  height: 46,
  vx: 0,
  vy: 0,
  speed: 5,
  jumpPower: 13,
  grounded: false
};

const platforms = [
  { x: 0, y: 470, width: 650, height: 70 },
  { x: 720, y: 470, width: 480, height: 70 },
  { x: 1260, y: 470, width: 520, height: 70 },
  { x: 1870, y: 470, width: 430, height: 70 },
  { x: 2390, y: 470, width: 810, height: 70 },
  { x: 380, y: 365, width: 160, height: 22 },
  { x: 760, y: 350, width: 150, height: 22 },
  { x: 1030, y: 300, width: 120, height: 22 },
  { x: 1320, y: 365, width: 170, height: 22 },
  { x: 1580, y: 315, width: 130, height: 22 },
  { x: 1940, y: 350, width: 160, height: 22 },
  { x: 2200, y: 300, width: 140, height: 22 },
  { x: 2520, y: 365, width: 180, height: 22 },
  { x: 2790, y: 315, width: 130, height: 22 }
];

const coins = [
  [430, 320], [520, 320], [810, 305], [1070, 255],
  [1370, 320], [1450, 320], [1620, 270], [1990, 305],
  [2240, 255], [2570, 320], [2650, 320], [2830, 270]
].map(([x, y]) => ({ x, y, radius: 12, collected: false }));

const enemies = [
  { x: 850, y: 434, width: 36, height: 36, minX: 820, maxX: 1120, vx: 0.9 },
  { x: 1420, y: 434, width: 36, height: 36, minX: 1320, maxX: 1650, vx: -0.8 },
  { x: 2050, y: 434, width: 36, height: 36, minX: 1900, maxX: 2200, vx: 1.0 },
  { x: 2680, y: 434, width: 36, height: 36, minX: 2500, maxX: 2980, vx: -1.0 }
];

const goal = { x: 3060, y: 340, width: 36, height: 130 };

function resetGame() {
  state = "playing";
  cameraX = 0;
  score = 0;
  health = 3;
  invulnerable = 0;
  titleElement.classList.remove("game-over-title");
  player.x = 80;
  player.y = 380;
  player.vx = 0;
  player.vy = 0;
  coins.forEach((coin) => { coin.collected = false; });
  enemies[0].x = 850;
  enemies[1].x = 1420;
  enemies[2].x = 2050;
  enemies[3].x = 2680;
  updateHud();
  overlay.classList.add("hidden");
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function updateHud() {
  scoreValueElement.textContent = String(score);
  healthElement.textContent = `LIFE ${health}`;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y;
}

function respawnPlayer() {
  player.x = Math.max(80, cameraX + 80);
  player.y = 380;
  player.vx = 0;
  player.vy = 0;
  invulnerable = 120;
}

function finishGame(won) {
  state = won ? "won" : "lost";
  titleElement.textContent = won ? "クリア!" : "ゲームオーバー";
  titleElement.classList.toggle("game-over-title", !won);
  messageElement.textContent = won
    ? `ゴール! コイン ${score}枚を回収`
    : "ライフがなくなりました";
  startButton.textContent = "もう一度";
  overlay.classList.remove("hidden");
}

function update() {
  if (keys.left) player.vx = -player.speed;
  else if (keys.right) player.vx = player.speed;
  else player.vx *= 0.75;

  if (keys.jump && player.grounded) {
    player.vy = -player.jumpPower;
    player.grounded = false;
  }

  player.vy += GRAVITY;
  player.vy = Math.min(player.vy, 18);
  player.x += player.vx;
  player.x = Math.max(0, Math.min(WORLD_WIDTH - player.width, player.x));

  const previousBottom = player.y + player.height;
  player.y += player.vy;
  player.grounded = false;

  for (const platform of platforms) {
    const horizontalOverlap =
      player.x + player.width > platform.x &&
      player.x < platform.x + platform.width;
    const crossedTop =
      previousBottom <= platform.y &&
      player.y + player.height >= platform.y;

    if (horizontalOverlap && crossedTop && player.vy >= 0) {
      player.y = platform.y - player.height;
      player.vy = 0;
      player.grounded = true;
    }
  }

  for (const enemy of enemies) {
    enemy.x += enemy.vx;
    if (enemy.x <= enemy.minX || enemy.x >= enemy.maxX) {
      enemy.vx *= -1;
    }

    if (invulnerable <= 0 && rectsOverlap(player, enemy)) {
      health -= 1;
      updateHud();
      finishGame(false);
      return;
    }
  }

  for (const coin of coins) {
    if (coin.collected) continue;
    const coinBox = {
      x: coin.x - coin.radius,
      y: coin.y - coin.radius,
      width: coin.radius * 2,
      height: coin.radius * 2
    };
    if (rectsOverlap(player, coinBox)) {
      coin.collected = true;
      score += 1;
      updateHud();
    }
  }

  if (player.y > canvas.height + 100) {
    health -= 1;
    updateHud();
    if (health <= 0) finishGame(false);
    else respawnPlayer();
  }

  if (rectsOverlap(player, goal)) finishGame(true);

  if (invulnerable > 0) invulnerable -= 1;
  cameraX += (player.x - canvas.width * 0.38 - cameraX) * 0.1;
  cameraX = Math.max(0, Math.min(WORLD_WIDTH - canvas.width, cameraX));
}

function drawBackground() {
  ctx.fillStyle = "#282052";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#fff3c4";
  for (let i = 0; i < 48; i += 1) {
    const x = (i * 97 - cameraX * 0.08) % (canvas.width + 100);
    const y = 28 + (i * 53) % 260;
    const size = i % 7 === 0 ? 4 : 2;
    ctx.fillRect(x < 0 ? x + canvas.width + 100 : x, y, size, size);
  }

  const sunX = 790 - (cameraX * 0.04) % 180;
  ctx.fillStyle = "#f5d76e";
  ctx.fillRect(sunX - 40, 82, 80, 80);
  ctx.fillStyle = "#e99563";
  for (let y = 94; y < 158; y += 16) {
    ctx.fillRect(sunX - 40, y, 80, 5);
  }

  ctx.fillStyle = "#45356f";
  ctx.beginPath();
  ctx.moveTo(0, 394);
  for (let i = 0; i <= 12; i += 1) {
    const x = i * 100 - (cameraX * 0.12) % 100;
    const peak = 284 + (i % 3) * 27;
    ctx.lineTo(x - 42, 394);
    ctx.lineTo(x, peak);
    ctx.lineTo(x + 42, 394);
  }
  ctx.lineTo(canvas.width, 430);
  ctx.lineTo(0, 430);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#302653";
  ctx.beginPath();
  ctx.moveTo(0, 435);
  for (let i = 0; i <= 16; i += 1) {
    const x = i * 80 - (cameraX * 0.22) % 80;
    const buildingHeight = 42 + (i % 4) * 18;
    ctx.lineTo(x - 25, 435);
    ctx.lineTo(x - 25, 435 - buildingHeight);
    ctx.lineTo(x - 8, 435 - buildingHeight);
    ctx.lineTo(x - 8, 435 - buildingHeight - (i % 3) * 10);
    ctx.lineTo(x + 10, 435 - buildingHeight - (i % 3) * 10);
    ctx.lineTo(x + 10, 435);
  }
  ctx.lineTo(canvas.width, 540);
  ctx.lineTo(0, 540);
  ctx.fill();

  ctx.fillStyle = "#e99563";
  for (let i = 0; i < 42; i += 1) {
    const x = (i * 71 - cameraX * 0.22) % (canvas.width + 80);
    const y = 365 + (i * 29) % 65;
    ctx.fillRect(x < 0 ? x + canvas.width + 80 : x, y, 4, 6);
  }
}

function drawPlatforms() {
  for (const platform of platforms) {
    const x = platform.x - cameraX;
    if (x + platform.width < 0 || x > canvas.width) continue;

    ctx.fillStyle = "#48366d";
    ctx.fillRect(x, platform.y, platform.width, platform.height);
    ctx.fillStyle = "#79c267";
    ctx.fillRect(x, platform.y, platform.width, 8);
    ctx.fillStyle = "#b3e273";
    ctx.fillRect(x, platform.y, platform.width, 3);
    ctx.fillStyle = "#312653";
    for (let px = x + 8; px < x + platform.width; px += 24) {
      ctx.fillRect(px, platform.y + 17, 12, 4);
      ctx.fillRect(px - 8, platform.y + 33, 12, 4);
    }
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (coin.collected) continue;
    const x = coin.x - cameraX;
    if (x < -20 || x > canvas.width + 20) continue;

    const pixelSize = 4;
    ctx.fillStyle = "#c77d32";
    ctx.fillRect(x - 8, coin.y - 12, 16, 24);
    ctx.fillStyle = "#f5d76e";
    ctx.fillRect(x - 4, coin.y - 12, 8, 24);
    ctx.fillRect(x - 8, coin.y - 8, 16, 16);
    ctx.fillStyle = "#fff3c4";
    ctx.fillRect(x - 4, coin.y - 8, pixelSize, 8);
    ctx.fillStyle = "#c77d32";
    ctx.fillRect(x + 4, coin.y - 4, 4, 8);
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    const x = enemy.x - cameraX;
    if (x + enemy.width < 0 || x > canvas.width) continue;
    ctx.fillStyle = "#5d3b86";
    ctx.fillRect(x + 4, enemy.y + 8, 28, 24);
    ctx.fillRect(x + 8, enemy.y + 4, 20, 32);
    ctx.fillStyle = "#e99563";
    ctx.fillRect(x + 4, enemy.y + 28, 8, 8);
    ctx.fillRect(x + 24, enemy.y + 28, 8, 8);
    ctx.fillStyle = "#fff3c4";
    ctx.fillRect(x + 8, enemy.y + 12, 8, 8);
    ctx.fillRect(x + 20, enemy.y + 12, 8, 8);
    ctx.fillStyle = "#302653";
    ctx.fillRect(x + 12, enemy.y + 16, 4, 4);
    ctx.fillRect(x + 20, enemy.y + 16, 4, 4);
    ctx.fillStyle = "#e94f72";
    ctx.fillRect(x + 12, enemy.y + 26, 12, 4);
  }
}

function drawGoal() {
  const x = goal.x - cameraX;
  ctx.fillStyle = "#fff3c4";
  ctx.fillRect(x, goal.y, 6, goal.height);
  ctx.fillStyle = "#c77d32";
  ctx.fillRect(x - 4, goal.y + goal.height - 4, 14, 6);
  ctx.fillStyle = "#e94f72";
  ctx.beginPath();
  ctx.moveTo(x + 6, goal.y + 4);
  ctx.lineTo(x + 72, goal.y + 4);
  ctx.lineTo(x + 72, goal.y + 44);
  ctx.lineTo(x + 6, goal.y + 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#f5d76e";
  ctx.fillRect(x + 14, goal.y + 12, 8, 8);
  ctx.fillRect(x + 30, goal.y + 12, 8, 8);
  ctx.fillRect(x + 46, goal.y + 12, 8, 8);
  ctx.fillRect(x + 22, goal.y + 28, 24, 5);
}

function drawPlayer() {
  if (invulnerable > 0 && Math.floor(invulnerable / 6) % 2 === 0) return;

  const x = player.x - cameraX;
  ctx.fillStyle = "#302653";
  ctx.fillRect(x + 4, player.y + 16, 26, 24);
  ctx.fillStyle = "#e99563";
  ctx.fillRect(x + 7, player.y + 2, 20, 18);
  ctx.fillStyle = "#47316b";
  ctx.fillRect(x + 4, player.y, 26, 8);
  ctx.fillRect(x, player.y + 5, 8, 6);
  ctx.fillRect(x + 25, player.y + 4, 8, 5);
  ctx.fillStyle = "#fff3c4";
  ctx.fillRect(x + 12, player.y + 8, 4, 4);
  ctx.fillRect(x + 21, player.y + 8, 4, 4);
  ctx.fillStyle = "#e94f72";
  ctx.fillRect(x + 10, player.y + 20, 16, 8);
  ctx.fillStyle = "#79c267";
  ctx.fillRect(x + 12, player.y + 21, 12, 4);
  ctx.fillStyle = "#46316d";
  ctx.fillRect(x + 4, player.y + 28, 26, 12);
  ctx.fillStyle = "#f5d76e";
  ctx.fillRect(x + 2, player.y + 38, 12, 8);
  ctx.fillRect(x + 20, player.y + 38, 12, 8);
  ctx.fillStyle = "#fff3c4";
  ctx.fillRect(x + 6, player.y + 39, 7, 3);
  ctx.fillRect(x + 24, player.y + 39, 7, 3);
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawCoins();
  drawEnemies();
  drawGoal();
  drawPlayer();
}

function gameLoop(time) {
  if (state !== "playing") {
    draw();
    return;
  }

  const elapsed = Math.min(time - lastTime, 32);
  lastTime = time;
  if (elapsed > 0) update();
  draw();

  if (state === "playing") requestAnimationFrame(gameLoop);
}

function setKey(code, pressed) {
  if (code === "ArrowLeft" || code === "KeyA") keys.left = pressed;
  if (code === "ArrowRight" || code === "KeyD") keys.right = pressed;
  if (code === "ArrowUp" || code === "KeyW" || code === "Space") {
    keys.jump = pressed;
  }
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  setKey(event.code, true);
});

window.addEventListener("keyup", (event) => setKey(event.code, false));

function bindButton(id, keyName) {
  const button = document.getElementById(id);
  const press = (event) => {
    event.preventEvent?.();
    event.preventDefault();
    keys[keyName] = true;
  };
  const release = (event) => {
    event.preventDefault();
    keys[keyName] = false;
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

bindButton("left-button", "left");
bindButton("right-button", "right");
bindButton("jump-button", "jump");

startButton.addEventListener("click", resetGame);
draw();

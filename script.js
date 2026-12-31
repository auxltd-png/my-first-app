"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const titleElement = document.getElementById("title");
const messageElement = document.getElementById("message");
const startButton = document.getElementById("start-button");
const scoreElement = document.getElementById("score");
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
  { x: 850, y: 434, width: 36, height: 36, minX: 820, maxX: 1120, vx: 1.4 },
  { x: 1420, y: 434, width: 36, height: 36, minX: 1320, maxX: 1650, vx: -1.3 },
  { x: 2050, y: 434, width: 36, height: 36, minX: 1900, maxX: 2200, vx: 1.5 },
  { x: 2680, y: 434, width: 36, height: 36, minX: 2500, maxX: 2980, vx: -1.6 }
];

const goal = { x: 3060, y: 340, width: 36, height: 130 };

function resetGame() {
  state = "playing";
  cameraX = 0;
  score = 0;
  health = 3;
  invulnerable = 0;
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
  scoreElement.textContent = `COINS ${score}`;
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
      if (health <= 0) {
        finishGame(false);
        return;
      }
      respawnPlayer();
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
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#79c8ef");
  gradient.addColorStop(1, "#dff5ff");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 7; i += 1) {
    const x = 120 + i * 340 - (cameraX * 0.18) % 340;
    const y = 95 + (i % 2) * 55;
    ctx.beginPath();
    ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.arc(x + 38, y + 5, 38, 0, Math.PI * 2);
    ctx.arc(x + 75, y, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#73b84e";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let i = 0; i <= 10; i += 1) {
    const x = i * 180 - (cameraX * 0.35) % 180;
    ctx.lineTo(x - 90, 420);
    ctx.lineTo(x + 40, 470);
  }
  ctx.lineTo(canvas.width, 540);
  ctx.lineTo(0, 540);
  ctx.fill();
}

function drawPlatforms() {
  for (const platform of platforms) {
    const x = platform.x - cameraX;
    if (x + platform.width < 0 || x > canvas.width) continue;

    ctx.fillStyle = "#6f4a2f";
    ctx.fillRect(x, platform.y, platform.width, platform.height);
    ctx.fillStyle = "#83b84b";
    ctx.fillRect(x, platform.y, platform.width, 10);
    ctx.fillStyle = "#a7d66d";
    ctx.fillRect(x, platform.y, platform.width, 4);
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (coin.collected) continue;
    const x = coin.x - cameraX;
    if (x < -20 || x > canvas.width + 20) continue;

    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.ellipse(x, coin.y, coin.radius * 0.7, coin.radius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#b47b00";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    const x = enemy.x - cameraX;
    ctx.fillStyle = "#9d4edd";
    ctx.fillRect(x, enemy.y, enemy.width, enemy.height);
    ctx.fillStyle = "#172033";
    ctx.fillRect(x + 7, enemy.y + 9, 7, 7);
    ctx.fillRect(x + 22, enemy.y + 9, 7, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x + 10, enemy.y + 11, 3, 3);
    ctx.fillRect(x + 25, enemy.y + 11, 3, 3);
  }
}

function drawGoal() {
  const x = goal.x - cameraX;
  ctx.fillStyle = "#edf2f4";
  ctx.fillRect(x, goal.y, 8, goal.height);
  ctx.fillStyle = "#ef476f";
  ctx.beginPath();
  ctx.moveTo(x + 8, goal.y);
  ctx.lineTo(x + 82, goal.y + 30);
  ctx.lineTo(x + 8, goal.y + 60);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer() {
  if (invulnerable > 0 && Math.floor(invulnerable / 6) % 2 === 0) return;

  const x = player.x - cameraX;
  ctx.fillStyle = "#264653";
  ctx.fillRect(x + 5, player.y + 12, player.width - 10, 34);
  ctx.fillStyle = "#ed6a5a";
  ctx.fillRect(x, player.y + 18, player.width, 24);
  ctx.fillStyle = "#ffd6a5";
  ctx.fillRect(x + 7, player.y, 20, 18);
  ctx.fillStyle = "#172033";
  ctx.fillRect(x + 10, player.y + 7, 4, 4);
  ctx.fillRect(x + 21, player.y + 7, 4, 4);
  ctx.fillStyle = "#172033";
  ctx.fillRect(x + 5, player.y + 42, 9, 8);
  ctx.fillRect(x + 20, player.y + 42, 9, 8);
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

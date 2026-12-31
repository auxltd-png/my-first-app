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
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#03051a");
  gradient.addColorStop(0.55, "#11103b");
  gradient.addColorStop(1, "#4b1252");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.shadowColor = "#67f9ff";
  ctx.shadowBlur = 30;
  ctx.fillStyle = "#bffcff";
  ctx.beginPath();
  ctx.arc(790 - (cameraX * 0.04) % 100, 112, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#11103b";
  ctx.beginPath();
  ctx.arc(808 - (cameraX * 0.04) % 100, 98, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "rgba(103,249,255,0.78)";
  for (let i = 0; i < 48; i += 1) {
    const x = (i * 97 - cameraX * 0.08) % (canvas.width + 100);
    const y = 28 + (i * 53) % 260;
    const size = i % 7 === 0 ? 2 : 1;
    ctx.fillRect(x < 0 ? x + canvas.width + 100 : x, y, size, size);
  }

  ctx.fillStyle = "rgba(255,42,180,0.12)";
  ctx.beginPath();
  ctx.ellipse(480, 420, 650, 150, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(7,10,34,0.9)";
  ctx.beginPath();
  ctx.moveTo(0, 430);
  for (let i = 0; i <= 12; i += 1) {
    const x = i * 100 - (cameraX * 0.12) % 100;
    const height = 46 + (i % 3) * 24;
    ctx.lineTo(x - 50, 470 - height);
    ctx.lineTo(x + 50, 430);
  }
  ctx.lineTo(canvas.width, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(5,7,24,0.96)";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let i = 0; i <= 16; i += 1) {
    const x = i * 80 - (cameraX * 0.22) % 80;
    ctx.lineTo(x - 35, 462 - (i % 4) * 5);
    ctx.lineTo(x + 35, 470);
  }
  ctx.lineTo(canvas.width, 540);
  ctx.lineTo(0, 540);
  ctx.fill();

  for (let i = 0; i <= 16; i += 1) {
    const x = i * 70 - (cameraX * 0.22) % 70;
    const buildingHeight = 65 + (i % 5) * 22;
    ctx.fillStyle = i % 3 === 0 ? "rgba(6,16,41,0.95)" : "rgba(8,9,31,0.96)";
    ctx.fillRect(x, 470 - buildingHeight, 48, buildingHeight);
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,42,180,0.58)" : "rgba(103,249,255,0.58)";
    for (let wy = 416 - buildingHeight; wy < 458; wy += 16) {
      ctx.fillRect(x + 9, wy, 4, 2);
      ctx.fillRect(x + 26, wy + 5, 4, 2);
    }
  }

  ctx.strokeStyle = "rgba(103,249,255,0.14)";
  ctx.lineWidth = 1;
  const horizon = 430;
  for (let i = -10; i <= 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 + i * 18, horizon);
    ctx.lineTo(canvas.width / 2 + i * 90, canvas.height);
    ctx.stroke();
  }
  for (let y = horizon; y < canvas.height; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  const time = performance.now();
  ctx.strokeStyle = "rgba(138,224,255,0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 83 - time * 0.08 - cameraX * 0.3) % (canvas.width + 80);
    const y = (i * 47 + time * 0.16) % canvas.height;
    ctx.beginPath();
    ctx.moveTo(x < 0 ? x + canvas.width + 80 : x, y);
    ctx.lineTo(x < 0 ? x + canvas.width + 76 : x - 4, y + 18);
    ctx.stroke();
  }
}

function drawPlatforms() {
  for (const platform of platforms) {
    const x = platform.x - cameraX;
    if (x + platform.width < 0 || x > canvas.width) continue;

    ctx.fillStyle = "#090b20";
    ctx.fillRect(x, platform.y, platform.width, platform.height);
    ctx.fillStyle = "#10182f";
    ctx.fillRect(x + 5, platform.y + 12, platform.width - 10, platform.height - 12);
    ctx.fillStyle = "#67f9ff";
    ctx.shadowColor = "#67f9ff";
    ctx.shadowBlur = 14;
    ctx.fillRect(x, platform.y, platform.width, 5);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ff2ab4";
    ctx.fillRect(x + 12, platform.y + 7, Math.max(12, platform.width - 24), 2);

    ctx.strokeStyle = "rgba(103,249,255,0.25)";
    ctx.lineWidth = 1;
    for (let px = x + 20; px < x + platform.width; px += 36) {
      ctx.beginPath();
      ctx.moveTo(px, platform.y + 16);
      ctx.lineTo(px + 14, platform.y + platform.height);
      ctx.stroke();
    }
  }
}

function drawCoins() {
  for (const coin of coins) {
    if (coin.collected) continue;
    const x = coin.x - cameraX;
    if (x < -20 || x > canvas.width + 20) continue;

    const pulse = 0.72 + Math.sin(performance.now() * 0.006 + coin.x) * 0.12;
    ctx.save();
    ctx.translate(x, coin.y);
    ctx.scale(pulse, 1);
    ctx.shadowColor = "#67f9ff";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#67f9ff";
    ctx.beginPath();
    ctx.ellipse(0, 0, coin.radius * 0.7, coin.radius, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#dffcff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ff2ab4";
    ctx.beginPath();
    ctx.ellipse(-2, -2, 3, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    const x = enemy.x - cameraX;
    if (x + enemy.width < 0 || x > canvas.width) continue;
    ctx.save();
    ctx.translate(x, enemy.y);
    ctx.shadowColor = "#ff2ab4";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#6f174f";
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(34, 10);
    ctx.lineTo(36, 28);
    ctx.lineTo(27, 36);
    ctx.lineTo(9, 36);
    ctx.lineTo(0, 28);
    ctx.lineTo(2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#67f9ff";
    ctx.fillRect(7, 12, 8, 5);
    ctx.fillRect(21, 12, 8, 5);
    ctx.fillStyle = "#050714";
    ctx.fillRect(11, 13, 4, 3);
    ctx.fillRect(21, 13, 4, 3);
    ctx.fillStyle = "#ff2ab4";
    ctx.fillRect(12, 28, 12, 3);
    ctx.strokeStyle = "rgba(255,42,180,0.4)";
    ctx.beginPath();
    ctx.moveTo(18, -5);
    ctx.lineTo(18, -16);
    ctx.stroke();
    ctx.restore();
  }
}

function drawGoal() {
  const x = goal.x - cameraX;
  const pulse = 1 + Math.sin(performance.now() * 0.004) * 0.08;
  ctx.save();
  ctx.translate(x + goal.width / 2, goal.y + goal.height / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-(goal.width / 2), -(goal.height / 2));
  ctx.shadowColor = "#ff2ab4";
  ctx.shadowBlur = 24;
  ctx.strokeStyle = "#ff2ab4";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(goal.width / 2, goal.height / 2, 15, 55, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowColor = "#67f9ff";
  ctx.strokeStyle = "#67f9ff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(goal.width / 2, goal.height / 2, 7, 47, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(103,249,255,0.16)";
  ctx.fillRect(goal.width / 2 - 3, 8, 6, goal.height - 16);
  ctx.restore();
}

function drawPlayer() {
  if (invulnerable > 0 && Math.floor(invulnerable / 6) % 2 === 0) return;

  const x = player.x - cameraX;
  ctx.save();
  if (Math.abs(player.vx) > 1 && player.grounded) {
    ctx.fillStyle = "rgba(103,249,255,0.14)";
    ctx.fillRect(x - player.vx * 5, player.y + 12, 28, 34);
  }
  ctx.shadowColor = "#67f9ff";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#18335e";
  ctx.beginPath();
  ctx.moveTo(x + 6, player.y + 12);
  ctx.lineTo(x + 28, player.y + 12);
  ctx.lineTo(x + 34, player.y + 40);
  ctx.lineTo(x + 28, player.y + 46);
  ctx.lineTo(x + 6, player.y + 46);
  ctx.lineTo(x, player.y + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#67f9ff";
  ctx.fillRect(x + 5, player.y + 19, 24, 5);
  ctx.fillStyle = "#dffcff";
  ctx.beginPath();
  ctx.moveTo(x + 7, player.y);
  ctx.lineTo(x + 27, player.y);
  ctx.lineTo(x + 31, player.y + 15);
  ctx.lineTo(x + 25, player.y + 20);
  ctx.lineTo(x + 9, player.y + 20);
  ctx.lineTo(x + 3, player.y + 15);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#07091b";
  ctx.fillRect(x + 8, player.y + 7, 18, 7);
  ctx.fillStyle = "#67f9ff";
  ctx.fillRect(x + 11, player.y + 9, 4, 3);
  ctx.fillRect(x + 20, player.y + 9, 4, 3);
  ctx.fillStyle = "#ff2ab4";
  ctx.fillRect(x + 5, player.y + 42, 9, 8);
  ctx.fillRect(x + 20, player.y + 42, 9, 8);
  ctx.restore();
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

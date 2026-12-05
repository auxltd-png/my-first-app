const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const message = document.querySelector('#game-message');
const messageTitle = document.querySelector('#message-title');
const messageText = document.querySelector('#message-text');
const startButton = document.querySelector('#start-button');
const distanceLabel = document.querySelector('#distance');

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const WORLD_WIDTH = 2920;
const GRAVITY = 1750;
const MOVE_SPEED = 300;
const JUMP_SPEED = 650;

const platforms = [
    { x: 0, y: 470, width: 520, height: 100 },
    { x: 600, y: 400, width: 180, height: 28 },
    { x: 820, y: 470, width: 420, height: 100 },
    { x: 1320, y: 390, width: 180, height: 28 },
    { x: 1540, y: 470, width: 360, height: 100 },
    { x: 1970, y: 390, width: 170, height: 28 },
    { x: 2190, y: 330, width: 160, height: 28 },
    { x: 2390, y: 470, width: 530, height: 100 },
];

const goal = { x: 2770, y: 365, width: 38, height: 105 };
const player = { x: 80, y: 400, width: 34, height: 46, vx: 0, vy: 0, grounded: false };
const input = { left: false, right: false, jump: false };

let cameraX = 0;
let gameState = 'ready';
let previousTime = 0;

function showMessage(title, text, buttonText) {
    messageTitle.textContent = title;
    messageText.textContent = text;
    startButton.textContent = buttonText;
    message.hidden = false;
}

function startGame() {
    player.x = 80;
    player.y = 400;
    player.vx = 0;
    player.vy = 0;
    cameraX = 0;
    input.left = false;
    input.right = false;
    input.jump = false;
    gameState = 'playing';
    message.hidden = true;
    previousTime = performance.now();
}

function setControl(control, pressed) {
    if (control === 'left' || control === 'right') {
        input[control] = pressed;
        return;
    }

    if (pressed && !input.jump && player.grounded && gameState === 'playing') {
        player.vy = -JUMP_SPEED;
        player.grounded = false;
    }
    input.jump = pressed;
}

function update(delta) {
    if (gameState !== 'playing') return;

    player.vx = Number(input.right) - Number(input.left);
    player.vx *= MOVE_SPEED;
    player.x = Math.max(0, Math.min(WORLD_WIDTH - player.width, player.x + player.vx * delta));

    const previousBottom = player.y + player.height;
    player.vy += GRAVITY * delta;
    player.y += player.vy * delta;
    player.grounded = false;

    if (player.vy >= 0) {
        for (const platform of platforms) {
            const overlaps = player.x + player.width > platform.x
                && player.x < platform.x + platform.width;
            const crossedTop = previousBottom <= platform.y
                && player.y + player.height >= platform.y;
            if (overlaps && crossedTop) {
                player.y = platform.y - player.height;
                player.vy = 0;
                player.grounded = true;
                break;
            }
        }
    }

    if (player.y > HEIGHT + 100) {
        startGame();
        return;
    }

    const reachedGoal = player.x + player.width > goal.x
        && player.x < goal.x + goal.width
        && player.y + player.height > goal.y;
    if (reachedGoal) {
        gameState = 'won';
        showMessage('ゴール！', 'おめでとう！ステージクリアです。', 'もう一度遊ぶ');
    }

    cameraX = Math.max(0, Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH * 0.38));
    distanceLabel.textContent = `${Math.max(0, Math.ceil(goal.x - player.x))} px`;
}

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#8bc8f0');
    sky.addColorStop(1, '#e3f3d9');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 7; i += 1) {
        const x = ((i * 205 - cameraX * 0.18) % (WIDTH + 150) + WIDTH + 150) % (WIDTH + 150) - 70;
        const y = 70 + (i % 3) * 55;
        drawCloud(x, y, 0.75 + (i % 2) * 0.2);
    }

    ctx.fillStyle = '#b7dfcc';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    for (let x = 0; x <= WIDTH; x += 1) {
        const worldX = x + cameraX * 0.32;
        ctx.lineTo(x, 355 + Math.sin(worldX / 130) * 24 + Math.sin(worldX / 65) * 9);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8bc5a8';
    ctx.beginPath();
    ctx.moveTo(0, 465);
    for (let x = 0; x <= WIDTH; x += 1) {
        const worldX = x + cameraX * 0.52;
        ctx.lineTo(x, 410 + Math.sin(worldX / 105) * 20 + Math.cos(worldX / 57) * 8);
    }
    ctx.lineTo(WIDTH, HEIGHT);
    ctx.lineTo(0, HEIGHT);
    ctx.closePath();
    ctx.fill();
}

function drawCloud(x, y, scale) {
    ctx.beginPath();
    ctx.ellipse(x, y, 27 * scale, 14 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 21 * scale, y - 9 * scale, 19 * scale, 17 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42 * scale, y, 26 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlatforms() {
    for (const platform of platforms) {
        const x = platform.x - cameraX;
        if (x + platform.width < 0 || x > WIDTH) continue;

        ctx.fillStyle = '#775441';
        ctx.fillRect(x, platform.y, platform.width, platform.height);
        ctx.fillStyle = '#69ad63';
        ctx.fillRect(x, platform.y, platform.width, 10);
        ctx.fillStyle = '#8bd276';
        ctx.fillRect(x, platform.y, platform.width, 4);

        for (let brickX = x + 12; brickX < x + platform.width; brickX += 38) {
            ctx.fillStyle = 'rgba(55, 39, 43, 0.18)';
            ctx.fillRect(brickX, platform.y + 25, 2, Math.min(20, platform.height - 25));
        }
    }
}

function drawGoal() {
    const x = goal.x - cameraX;
    ctx.fillStyle = '#604d53';
    ctx.fillRect(x, goal.y, 6, goal.height);
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.moveTo(x + 6, goal.y + 5);
    ctx.lineTo(x + 45, goal.y + 18);
    ctx.lineTo(x + 6, goal.y + 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff2bd';
    ctx.beginPath();
    ctx.arc(x + 3, goal.y, 6, 0, Math.PI * 2);
    ctx.fill();
}

function drawPlayer() {
    const x = player.x - cameraX;
    ctx.fillStyle = '#db6555';
    ctx.fillRect(x + 3, player.y + 8, player.width - 6, player.height - 8);
    ctx.fillStyle = '#f28b65';
    ctx.fillRect(x, player.y + 14, player.width, player.height - 17);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x + 2, player.y + 3, player.width - 4, 17);
    ctx.fillStyle = '#4d4260';
    ctx.fillRect(x + 9, player.y + 10, 4, 5);
    ctx.fillRect(x + 23, player.y + 10, 4, 5);
    ctx.fillStyle = '#493f56';
    ctx.fillRect(x + 5, player.y + player.height - 4, 10, 5);
    ctx.fillRect(x + 20, player.y + player.height - 4, 10, 5);
}

function draw() {
    drawBackground();
    drawPlatforms();
    drawGoal();
    drawPlayer();
}

function frame(time) {
    const delta = Math.min((time - previousTime) / 1000, 0.033);
    previousTime = time;
    update(delta);
    draw();
    requestAnimationFrame(frame);
}

const keyMap = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'jump',
    Space: 'jump',
    KeyW: 'jump',
};

window.addEventListener('keydown', (event) => {
    const control = keyMap[event.code];
    if (control) {
        event.preventDefault();
        setControl(control, true);
    }
    if (event.code === 'Enter' && gameState !== 'playing') startGame();
});

window.addEventListener('keyup', (event) => {
    const control = keyMap[event.code];
    if (control) setControl(control, false);
});

window.addEventListener('blur', () => {
    input.left = false;
    input.right = false;
    input.jump = false;
});

document.querySelectorAll('[data-control]').forEach((button) => {
    const control = button.dataset.control;
    button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        setControl(control, true);
    });
    button.addEventListener('pointerup', () => setControl(control, false));
    button.addEventListener('pointercancel', () => setControl(control, false));
});

startButton.addEventListener('click', startGame);
showMessage('冒険に出発しよう', '足場を飛びこえて、旗のあるゴールを目指そう。', 'スタート');
requestAnimationFrame((time) => {
    previousTime = time;
    frame(time);
});

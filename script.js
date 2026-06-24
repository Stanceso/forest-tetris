const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const pauseButton = document.getElementById("pause");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;
const NEXT_BLOCK = 24;

const SHAPES = {
  I: [[1, 1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  T: [[0, 1, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]]
};

const PIECES = [
  { key: "I", color: "#9cc84f", trim: "#d5f07b", texture: "leaf" },
  { key: "J", color: "#7d9f39", trim: "#b7df62", texture: "leaf" },
  { key: "L", color: "#9a6a32", trim: "#d6a260", texture: "wood" },
  { key: "O", color: "#b86b32", trim: "#f0c46b", texture: "mushroom" },
  { key: "S", color: "#6e8f34", trim: "#acd45b", texture: "leaf" },
  { key: "T", color: "#d4c9ab", trim: "#fff1cf", texture: "stone" },
  { key: "Z", color: "#cfc06a", trim: "#fff09a", texture: "flower" }
];

let board;
let current;
let nextPiece;
let score;
let level;
let lines;
let dropCounter;
let dropInterval;
let lastTime;
let running = false;
let paused = false;
let animationId = null;

function resetGame() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  score = 0;
  level = 1;
  lines = 0;
  dropCounter = 0;
  dropInterval = 900;
  nextPiece = randomPiece();
  spawnPiece();
  updateStats();
}

function randomPiece() {
  const source = PIECES[Math.floor(Math.random() * PIECES.length)];
  return {
    ...source,
    matrix: SHAPES[source.key].map((row) => [...row]),
    x: 0,
    y: 0
  };
}

function spawnPiece() {
  current = nextPiece;
  nextPiece = randomPiece();
  current.x = Math.floor((COLS - current.matrix[0].length) / 2);
  current.y = 0;
  drawNext();

  if (collides(current.matrix, current.x, current.y)) {
    endGame();
  }
}

function collides(matrix, offsetX, offsetY) {
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y].length; x++) {
      if (!matrix[y][x]) continue;
      const boardX = x + offsetX;
      const boardY = y + offsetY;

      if (boardX < 0 || boardX >= COLS || boardY >= ROWS) return true;
      if (boardY >= 0 && board[boardY][boardX]) return true;
    }
  }

  return false;
}

function mergePiece() {
  current.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value && current.y + y >= 0) {
        board[current.y + y][current.x + x] = {
          color: current.color,
          trim: current.trim,
          texture: current.texture
        };
      }
    });
  });
}

function clearLines() {
  let cleared = 0;

  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every(Boolean)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(null));
      cleared++;
      y++;
    }
  }

  if (!cleared) return;

  const points = [0, 100, 300, 500, 800][cleared] * level;
  score += points;
  lines += cleared;
  level = Math.floor(lines / 10) + 1;
  dropInterval = Math.max(120, 900 - (level - 1) * 70);
  updateStats();
}

function move(dir) {
  if (!running || paused) return;
  if (!collides(current.matrix, current.x + dir, current.y)) {
    current.x += dir;
    draw();
  }
}

function softDrop() {
  if (!running || paused) return;

  if (!collides(current.matrix, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateStats();
  } else {
    mergePiece();
    clearLines();
    spawnPiece();
  }

  dropCounter = 0;
  draw();
}

function rotatePiece() {
  if (!running || paused || current.key === "O") return;

  const rotated = current.matrix[0].map((_, index) =>
    current.matrix.map((row) => row[index]).reverse()
  );

  const startX = current.x;
  const kicks = [0, -1, 1, -2, 2];

  for (const kick of kicks) {
    if (!collides(rotated, startX + kick, current.y)) {
      current.matrix = rotated;
      current.x = startX + kick;
      draw();
      return;
    }
  }
}

function update(time = 0) {
  if (!running) return;

  const delta = time - lastTime;
  lastTime = time;

  if (!paused) {
    dropCounter += delta;
    if (dropCounter > dropInterval) {
      softDrop();
    }
    draw();
  }

  animationId = requestAnimationFrame(update);
}

function startGame() {
  cancelAnimationFrame(animationId);
  resetGame();
  running = true;
  paused = false;
  lastTime = 0;
  overlay.classList.add("hidden");
  startButton.textContent = "↺";
  pauseButton.textContent = "Ⅱ";
  update();
}

function togglePause() {
  if (!running) {
    startGame();
    return;
  }

  paused = !paused;
  pauseButton.textContent = paused ? "▶" : "Ⅱ";
  overlay.classList.toggle("hidden", !paused);
  overlay.querySelector("h1").textContent = "Пауза";
  overlay.querySelector("p").textContent = "Продолжить: пробел или кнопка";
}

function endGame() {
  running = false;
  paused = false;
  cancelAnimationFrame(animationId);
  overlay.classList.remove("hidden");
  overlay.querySelector("h1").textContent = "Игра окончена";
  overlay.querySelector("p").textContent = "Нажмите старт, чтобы сыграть ещё";
  startButton.textContent = "▶";
}

function updateStats() {
  scoreEl.textContent = score.toLocaleString("ru-RU");
  levelEl.textContent = level;
  linesEl.textContent = lines;
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#071a0f");
  gradient.addColorStop(1, "#102517");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(139, 177, 88, 0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * BLOCK, 0);
    ctx.lineTo(x * BLOCK, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * BLOCK);
    ctx.lineTo(canvas.width, y * BLOCK);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(143, 200, 75, 0.18)";
  for (let i = 0; i < 22; i++) {
    const x = (i * 47) % canvas.width;
    const y = (i * 83) % canvas.height;
    ctx.beginPath();
    ctx.ellipse(x, y, 2, 5, 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBlock(context, x, y, size, piece) {
  const pad = Math.max(2, size * 0.08);
  const radius = Math.max(3, size * 0.15);

  context.save();
  context.translate(x, y);
  context.fillStyle = piece.color;
  roundedRect(context, pad, pad, size - pad * 2, size - pad * 2, radius);
  context.fill();

  const shine = context.createLinearGradient(0, 0, size, size);
  shine.addColorStop(0, "rgba(255,255,255,0.34)");
  shine.addColorStop(0.38, "rgba(255,255,255,0.08)");
  shine.addColorStop(1, "rgba(0,0,0,0.28)");
  context.fillStyle = shine;
  roundedRect(context, pad, pad, size - pad * 2, size - pad * 2, radius);
  context.fill();

  context.strokeStyle = "rgba(20, 35, 14, 0.72)";
  context.lineWidth = Math.max(1, size * 0.07);
  roundedRect(context, pad, pad, size - pad * 2, size - pad * 2, radius);
  context.stroke();

  drawTexture(context, size, piece);
  context.restore();
}

function drawTexture(context, size, piece) {
  context.strokeStyle = piece.trim;
  context.fillStyle = piece.trim;
  context.lineWidth = Math.max(1, size * 0.05);

  if (piece.texture === "leaf") {
    context.beginPath();
    context.moveTo(size * 0.28, size * 0.72);
    context.quadraticCurveTo(size * 0.56, size * 0.32, size * 0.78, size * 0.2);
    context.stroke();
    context.beginPath();
    context.ellipse(size * 0.52, size * 0.47, size * 0.2, size * 0.33, 0.75, 0, Math.PI * 2);
    context.stroke();
  } else if (piece.texture === "wood") {
    for (let i = 0; i < 3; i++) {
      context.beginPath();
      context.moveTo(size * (0.25 + i * 0.18), size * 0.22);
      context.bezierCurveTo(size * (0.1 + i * 0.18), size * 0.42, size * (0.42 + i * 0.14), size * 0.58, size * (0.28 + i * 0.18), size * 0.78);
      context.stroke();
    }
  } else if (piece.texture === "mushroom") {
    context.fillStyle = "#f7e9be";
    context.fillRect(size * 0.42, size * 0.46, size * 0.16, size * 0.28);
    context.fillStyle = "#f4d06b";
    context.beginPath();
    context.arc(size * 0.5, size * 0.42, size * 0.23, Math.PI, 0);
    context.fill();
    context.fillStyle = "#fff6cf";
    context.beginPath();
    context.arc(size * 0.42, size * 0.34, size * 0.04, 0, Math.PI * 2);
    context.arc(size * 0.58, size * 0.36, size * 0.035, 0, Math.PI * 2);
    context.fill();
  } else if (piece.texture === "stone") {
    context.globalAlpha = 0.65;
    context.beginPath();
    context.moveTo(size * 0.28, size * 0.35);
    context.lineTo(size * 0.72, size * 0.35);
    context.moveTo(size * 0.35, size * 0.62);
    context.lineTo(size * 0.66, size * 0.62);
    context.stroke();
  } else {
    for (let i = 0; i < 5; i++) {
      const angle = (Math.PI * 2 * i) / 5;
      context.beginPath();
      context.ellipse(
        size * 0.5 + Math.cos(angle) * size * 0.12,
        size * 0.5 + Math.sin(angle) * size * 0.12,
        size * 0.055,
        size * 0.1,
        angle,
        0,
        Math.PI * 2
      );
      context.fill();
    }
  }
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function drawMatrix(context, matrix, offsetX, offsetY, size, piece) {
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) drawBlock(context, (offsetX + x) * size, (offsetY + y) * size, size, piece);
    });
  });
}

function draw() {
  drawBackground();

  board.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell) drawBlock(ctx, x * BLOCK, y * BLOCK, BLOCK, cell);
    });
  });

  if (current) {
    drawMatrix(ctx, current.matrix, current.x, current.y, BLOCK, current);
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  nextCtx.fillStyle = "#07180e";
  nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

  const matrix = nextPiece.matrix;
  const offsetX = (4 - matrix[0].length) / 2;
  const offsetY = (4 - matrix.length) / 2;
  drawMatrix(nextCtx, matrix, offsetX, offsetY, NEXT_BLOCK, nextPiece);
}

document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === "ArrowRight") move(1);
  if (event.key === "ArrowDown") softDrop();
  if (event.key === "ArrowUp") rotatePiece();
  if (event.code === "Space") {
    event.preventDefault();
    if (running) togglePause();
    else startGame();
  }
});

document.getElementById("left").addEventListener("click", () => move(-1));
document.getElementById("right").addEventListener("click", () => move(1));
document.getElementById("down").addEventListener("click", softDrop);
document.getElementById("rotate").addEventListener("click", rotatePiece);
startButton.addEventListener("click", startGame);
pauseButton.addEventListener("click", togglePause);

resetGame();
draw();

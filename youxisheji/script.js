const SIZE = 33;
const MUTATION_INTERVAL = 15;

const mazeEl = document.getElementById("maze");
const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const endBtn = document.getElementById("endBtn");
const gameStatusEl = document.getElementById("gameStatus");
const gameTimerEl = document.getElementById("gameTimer");
const mutationTimerEl = document.getElementById("mutationTimer");
const stepCountEl = document.getElementById("stepCount");
const messageEl = document.getElementById("message");

const state = {
  maze: [],
  player: { x: 1, y: 1 },
  exit: { x: SIZE - 2, y: SIZE - 2 },
  status: "idle",
  elapsed: 0,
  steps: 0,
  mutationCountdown: MUTATION_INTERVAL,
  gameTick: null,
  mutationTick: null,
  hintedPath: [],
};

function createFilledMaze(size) {
  return Array.from({ length: size }, () => Array(size).fill(1));
}

function shuffle(list) {
  const clone = [...list];
  for (let i = clone.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [clone[i], clone[j]] = [clone[j], clone[i]];
  }
  return clone;
}

function carveMaze(grid, x, y) {
  grid[y][x] = 0;
  const directions = shuffle([
    [0, -2],
    [2, 0],
    [0, 2],
    [-2, 0],
  ]);

  for (const [dx, dy] of directions) {
    const nx = x + dx;
    const ny = y + dy;
    if (ny <= 0 || ny >= SIZE - 1 || nx <= 0 || nx >= SIZE - 1) {
      continue;
    }
    if (grid[ny][nx] === 0) {
      continue;
    }
    grid[y + dy / 2][x + dx / 2] = 0;
    carveMaze(grid, nx, ny);
  }
}

function generateMaze() {
  const grid = createFilledMaze(SIZE);
  carveMaze(grid, 1, 1);

  for (let y = 1; y < SIZE - 1; y += 2) {
    for (let x = 1; x < SIZE - 1; x += 2) {
      if (Math.random() < 0.1) {
        const neighbors = shuffle([
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ]);
        for (const [dx, dy] of neighbors) {
          const wallX = x + dx;
          const wallY = y + dy;
          if (wallX > 0 && wallX < SIZE - 1 && wallY > 0 && wallY < SIZE - 1) {
            grid[wallY][wallX] = 0;
            break;
          }
        }
      }
    }
  }

  // Add several small chambers and side routes to make the maze denser and less predictable.
  for (let room = 0; room < 4; room += 1) {
    const width = Math.random() < 0.82 ? 3 : 5;
    const height = Math.random() < 0.82 ? 3 : 5;
    const startX = 1 + 2 * Math.floor(Math.random() * Math.max(1, Math.floor((SIZE - width - 2) / 2)));
    const startY = 1 + 2 * Math.floor(Math.random() * Math.max(1, Math.floor((SIZE - height - 2) / 2)));

    for (let y = startY; y < Math.min(SIZE - 1, startY + height); y += 1) {
      for (let x = startX; x < Math.min(SIZE - 1, startX + width); x += 1) {
        grid[y][x] = 0;
      }
    }
  }

  for (let i = 0; i < 12; i += 1) {
    const x = 1 + Math.floor(Math.random() * (SIZE - 2));
    const y = 1 + Math.floor(Math.random() * (SIZE - 2));
    grid[y][x] = 0;
  }

  grid[1][1] = 0;
  return grid;
}

function isWalkable(x, y, maze = state.maze) {
  return x >= 0 && x < SIZE && y >= 0 && y < SIZE && maze[y][x] === 0;
}

function getPath(maze, start, end) {
  const queue = [start];
  const visited = new Set([`${start.x},${start.y}`]);
  const parent = new Map();
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  while (queue.length) {
    const current = queue.shift();
    if (current.x === end.x && current.y === end.y) {
      const path = [];
      let cursor = `${end.x},${end.y}`;
      while (cursor) {
        const [x, y] = cursor.split(",").map(Number);
        path.push({ x, y });
        cursor = parent.get(cursor);
      }
      return path.reverse();
    }

    for (const [dx, dy] of dirs) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      const key = `${nx},${ny}`;
      if (!isWalkable(nx, ny, maze) || visited.has(key)) {
        continue;
      }
      visited.add(key);
      parent.set(key, `${current.x},${current.y}`);
      queue.push({ x: nx, y: ny });
    }
  }

  return null;
}

function getReachableCells(maze, start) {
  const queue = [{ x: start.x, y: start.y, distance: 0 }];
  const visited = new Set([`${start.x},${start.y}`]);
  const reachable = [];
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  while (queue.length) {
    const current = queue.shift();
    reachable.push(current);

    for (const [dx, dy] of dirs) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      const key = `${nx},${ny}`;
      if (!isWalkable(nx, ny, maze) || visited.has(key)) {
        continue;
      }
      visited.add(key);
      queue.push({ x: nx, y: ny, distance: current.distance + 1 });
    }
  }

  return reachable;
}

function chooseExitPosition(maze, player) {
  const reachable = getReachableCells(maze, player)
    .filter((cell) => !(cell.x === player.x && cell.y === player.y))
    .filter((cell) => cell.x > 1 && cell.x < SIZE - 2 && cell.y > 1 && cell.y < SIZE - 2);

  const preferred = reachable.filter((cell) => cell.distance >= Math.floor(SIZE * 1.45));
  const pool = preferred.length ? preferred : reachable;

  if (!pool.length) {
    return { x: SIZE - 2, y: SIZE - 2 };
  }

  pool.sort((a, b) => b.distance - a.distance);
  const topSlice = pool.slice(0, Math.min(8, pool.length));
  const choice = topSlice[Math.floor(Math.random() * topSlice.length)];
  return { x: choice.x, y: choice.y };
}

function updateStatusLabel() {
  const labels = {
    idle: "\u672A\u5F00\u59CB",
    running: "\u8FDB\u884C\u4E2D",
    paused: "\u5DF2\u6682\u505C",
    won: "\u5DF2\u901A\u5173",
    ended: "\u5DF2\u7ED3\u675F",
  };
  gameStatusEl.textContent = labels[state.status];
}

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function renderMaze() {
  mazeEl.style.setProperty("--size", SIZE);
  mazeEl.innerHTML = "";
  const pathSet = new Set(state.hintedPath.map((cell) => `${cell.x},${cell.y}`));

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const cell = document.createElement("div");
      const isPlayer = state.player.x === x && state.player.y === y;
      const isExit = state.exit.x === x && state.exit.y === y;
      cell.className = "cell";

      if (state.maze[y][x] === 1) {
        cell.classList.add("wall");
      } else if (isPlayer) {
        cell.classList.add("player");
      } else if (isExit) {
        cell.classList.add("exit");
      } else {
        cell.classList.add("floor");
      }

      if (pathSet.has(`${x},${y}`) && !isPlayer && !isExit) {
        cell.classList.add("path-hint");
      }
      mazeEl.appendChild(cell);
    }
  }
}

function clearTimers() {
  if (state.gameTick) {
    clearInterval(state.gameTick);
    state.gameTick = null;
  }
  if (state.mutationTick) {
    clearInterval(state.mutationTick);
    state.mutationTick = null;
  }
}

function syncHud() {
  updateStatusLabel();
  gameTimerEl.textContent = formatTime(state.elapsed);
  mutationTimerEl.textContent =
    state.status === "running" ? `${state.mutationCountdown} \u79D2\u540E` : "--";
  stepCountEl.textContent = String(state.steps);
  pauseBtn.textContent = state.status === "paused" ? "\u7EE7\u7EED\u6E38\u620F" : "\u6682\u505C\u6E38\u620F";
}

function setMessage(text) {
  messageEl.textContent = text;
}

function refreshHintPath() {
  const path = getPath(state.maze, state.player, state.exit) || [];
  state.hintedPath = path.slice(1, 4);
}

function countChangedCells(before, after) {
  let changed = 0;
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (before[y][x] !== after[y][x]) {
        changed += 1;
      }
    }
  }
  return changed;
}

function carveMutationRoom(maze, centerX, centerY, radiusX, radiusY) {
  for (let y = centerY - radiusY; y <= centerY + radiusY; y += 1) {
    for (let x = centerX - radiusX; x <= centerX + radiusX; x += 1) {
      if (x <= 0 || x >= SIZE - 1 || y <= 0 || y >= SIZE - 1) {
        continue;
      }
      if ((x === state.player.x && y === state.player.y) || (x === state.exit.x && y === state.exit.y)) {
        continue;
      }
      maze[y][x] = 0;
    }
  }
}

function addMutationWalls(maze, centerX, centerY, span) {
  const horizontal = Math.random() < 0.5;
  for (let offset = -span; offset <= span; offset += 1) {
    const x = horizontal ? centerX + offset : centerX;
    const y = horizontal ? centerY : centerY + offset;
    if (x <= 0 || x >= SIZE - 1 || y <= 0 || y >= SIZE - 1) {
      continue;
    }
    if ((x === state.player.x && y === state.player.y) || (x === state.exit.x && y === state.exit.y)) {
      continue;
    }
    if (Math.abs(offset) <= 1) {
      continue;
    }
    maze[y][x] = 1;
  }
}

function startLoop() {
  clearTimers();
  state.gameTick = setInterval(() => {
    state.elapsed += 1;
    gameTimerEl.textContent = formatTime(state.elapsed);
  }, 1000);

  state.mutationTick = setInterval(() => {
    state.mutationCountdown -= 1;
    if (state.mutationCountdown <= 0) {
      mutateMaze();
      state.mutationCountdown = MUTATION_INTERVAL;
    }
    mutationTimerEl.textContent = `${state.mutationCountdown} \u79D2\u540E`;
  }, 1000);
}

function startNewGame() {
  clearTimers();
  state.maze = generateMaze();
  state.player = { x: 1, y: 1 };
  state.exit = chooseExitPosition(state.maze, state.player);
  state.status = "running";
  state.elapsed = 0;
  state.steps = 0;
  state.mutationCountdown = MUTATION_INTERVAL;
  refreshHintPath();
  renderMaze();
  syncHud();
  setMessage("\u8FF7\u5BAB\u5DF2\u751F\u6210\uFF0C\u51FA\u53E3\u4F1A\u968F\u7740\u5730\u56FE\u91CD\u6784\u800C\u66F4\u6362\u4F4D\u7F6E\u3002");
  startLoop();
}

function pauseGame() {
  if (state.status !== "running") {
    return;
  }
  state.status = "paused";
  clearTimers();
  syncHud();
  setMessage("\u6E38\u620F\u5DF2\u6682\u505C\uFF0C\u518D\u6B21\u70B9\u51FB\u201C\u6682\u505C\u6E38\u620F\u201D\u53EF\u7EE7\u7EED\u3002");
}

function resumeGame() {
  if (state.status !== "paused") {
    return;
  }
  state.status = "running";
  syncHud();
  setMessage("\u6E38\u620F\u7EE7\u7EED\uFF0C\u51FA\u53E3\u4ECD\u7136\u53EF\u8FBE\u3002");
  startLoop();
}

function endGame(reason = "\u672C\u5C40\u6E38\u620F\u5DF2\u7ED3\u675F\u3002") {
  clearTimers();
  state.status = "ended";
  state.mutationCountdown = MUTATION_INTERVAL;
  syncHud();
  renderMaze();
  setMessage(reason);
}

function winGame() {
  clearTimers();
  state.status = "won";
  syncHud();
  setMessage(`\u6210\u529F\u9003\u51FA\u8FF7\u5BAB\uFF0C\u5171\u7528\u4E86 ${formatTime(state.elapsed)}\uFF0C\u8D70\u4E86 ${state.steps} \u6B65\u3002`);
}

function tryToggleCell(maze, x, y) {
  if ((x === state.player.x && y === state.player.y) || (x === state.exit.x && y === state.exit.y)) {
    return false;
  }
  if (x <= 0 || x >= SIZE - 1 || y <= 0 || y >= SIZE - 1) {
    return false;
  }
  maze[y][x] = maze[y][x] === 1 ? 0 : 1;
  return true;
}

function mutateMaze() {
  const original = state.maze.map((row) => [...row]);
  const originalExit = { ...state.exit };
  let changed = false;

  for (let attempt = 0; attempt < 28 && !changed; attempt += 1) {
    const draft = original.map((row) => [...row]);
    const centerX = 3 + Math.floor(Math.random() * (SIZE - 6));
    const centerY = 3 + Math.floor(Math.random() * (SIZE - 6));
    const radiusX = 1 + Math.floor(Math.random() * 2);
    const radiusY = 1 + Math.floor(Math.random() * 2);

    carveMutationRoom(draft, centerX, centerY, radiusX, radiusY);
    addMutationWalls(draft, centerX, centerY, 3 + Math.floor(Math.random() * 3));

    for (let i = 0; i < 8; i += 1) {
      const x = centerX - radiusX + Math.floor(Math.random() * (radiusX * 2 + 1));
      const y = centerY - radiusY + Math.floor(Math.random() * (radiusY * 2 + 1));
      tryToggleCell(draft, x, y);
    }

    draft[1][1] = 0;

    const candidateExit = chooseExitPosition(draft, state.player);
    const path = getPath(draft, state.player, candidateExit);
    const changedCells = countChangedCells(original, draft);
    const exitMoved = candidateExit.x !== originalExit.x || candidateExit.y !== originalExit.y;
    if (path && changedCells >= 12 && exitMoved) {
      state.maze = draft;
      state.exit = candidateExit;
      state.hintedPath = path.slice(1, 4);
      changed = true;
    }
  }

  if (!changed) {
    state.maze = original;
    state.exit = originalExit;
    refreshHintPath();
    setMessage("\u8FF7\u5BAB\u5C1D\u8BD5\u53D8\u5316\uFF0C\u4F46\u7CFB\u7EDF\u4FDD\u7559\u4E86\u5F53\u524D\u7ED3\u6784\u4EE5\u4FDD\u8BC1\u53EF\u89E3\u3002");
  } else {
    setMessage("\u8FF7\u5BAB\u53D1\u751F\u4E86\u660E\u663E\u53D8\u5316\uFF0C\u51FA\u53E3\u5DF2\u6362\u5230\u65B0\u4F4D\u7F6E\u4E14\u4ECD\u7136\u53EF\u8FBE\u3002");
  }

  renderMaze();
}

function movePlayer(dx, dy) {
  if (state.status !== "running") {
    return;
  }
  const nextX = state.player.x + dx;
  const nextY = state.player.y + dy;
  if (!isWalkable(nextX, nextY)) {
    return;
  }

  state.player = { x: nextX, y: nextY };
  state.steps += 1;
  refreshHintPath();
  renderMaze();
  syncHud();

  if (nextX === state.exit.x && nextY === state.exit.y) {
    winGame();
  }
}

document.addEventListener("keydown", (event) => {
  const keyMap = {
    ArrowUp: [0, -1],
    ArrowRight: [1, 0],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    w: [0, -1],
    d: [1, 0],
    s: [0, 1],
    a: [-1, 0],
    W: [0, -1],
    D: [1, 0],
    S: [0, 1],
    A: [-1, 0],
  };

  if (event.key === " " && state.status === "running") {
    event.preventDefault();
    pauseGame();
    return;
  }

  if (event.key === " " && state.status === "paused") {
    event.preventDefault();
    resumeGame();
    return;
  }

  const direction = keyMap[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  movePlayer(direction[0], direction[1]);
});

startBtn.addEventListener("click", startNewGame);
pauseBtn.addEventListener("click", () => {
  if (state.status === "paused") {
    resumeGame();
  } else {
    pauseGame();
  }
});
endBtn.addEventListener("click", () => {
  if (state.status === "idle") {
    setMessage("\u5F53\u524D\u8FD8\u6CA1\u6709\u5F00\u59CB\u7684\u6E38\u620F\u3002");
    return;
  }
  endGame("\u6E38\u620F\u5DF2\u624B\u52A8\u7ED3\u675F\uFF0C\u70B9\u51FB\u201C\u5F00\u59CB\u6E38\u620F\u201D\u53EF\u91CD\u65B0\u751F\u6210\u8FF7\u5BAB\u3002");
});

state.maze = createFilledMaze(SIZE);
syncHud();
renderMaze();

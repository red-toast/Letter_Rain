const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// UI Elements
const levelLabel = document.getElementById('level-label');
const deathCountEl = document.getElementById('death-count');
const timerDisplay = document.getElementById('timer-display');
const levelTimerDisplay = document.getElementById('level-timer-display');
const levelModal = document.getElementById('level-modal');
const winModal = document.getElementById('win-modal');
const levelGrid = document.getElementById('level-grid');

// Input Tracking
const keys = {};
const justPressed = {};

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
    e.preventDefault();
  }
  if (!keys[code]) {
    justPressed[code] = true;
  }
  keys[code] = true;

  if (code === 'KeyR') {
    resetLevel(false);
  }
  if (code === 'Escape') {
    toggleLevelModal();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

function isLeft() { return keys['ArrowLeft'] || keys['KeyA']; }
function isRight() { return keys['ArrowRight'] || keys['KeyD']; }
function isUpPressed() { return justPressed['ArrowUp'] || justPressed['KeyW'] || justPressed['Space']; }
function isUpHeld() { return keys['ArrowUp'] || keys['KeyW'] || keys['Space']; }
function isDownPressed() { return justPressed['ArrowDown'] || justPressed['KeyS']; }
function isDownHeld() { return keys['ArrowDown'] || keys['KeyS']; }

// First 8 Levels ("Basics" Section: Start -> Jump & Dive)
const LEVELS = [
  {
    name: "Start",
    hint: "USE ARROW KEYS OR WASD TO MOVE AND JUMP",
    spawn: { x: 80, y: 410 },
    flag: { x: 860, y: 450 },
    platforms: [
      { x: 0, y: 450, w: 960, h: 90, type: 'solid' },
      { x: 340, y: 390, w: 110, h: 60, type: 'solid' },
      { x: 560, y: 340, w: 120, h: 110, type: 'solid' }
    ]
  },
  {
    name: "Hard",
    hint: "JUMP RIGHT AS YOU LAND TO KEEP YOUR SPEED",
    spawn: { x: 70, y: 410 },
    flag: { x: 870, y: 330 },
    platforms: [
      { x: 0, y: 450, w: 240, h: 90, type: 'solid' },
      { x: 310, y: 410, w: 150, h: 130, type: 'solid' },
      { x: 530, y: 360, w: 140, h: 180, type: 'solid' },
      { x: 740, y: 330, w: 220, h: 210, type: 'solid' }
    ]
  },
  {
    name: "Harder",
    hint: "HOLD DOWN WHILE RUNNING TO SLIDE",
    spawn: { x: 70, y: 410 },
    flag: { x: 870, y: 450 },
    platforms: [
      { x: 0, y: 450, w: 960, h: 90, type: 'solid' },
      { x: 260, y: 0, w: 70, h: 422, type: 'solid' },
      { x: 520, y: 0, w: 70, h: 422, type: 'solid' },
      { x: 520, y: 438, w: 70, h: 12, type: 'spike' }
    ]
  },
  {
    name: "Hardest",
    hint: "JUMP WHILE SLIDING TO DIVE",
    spawn: { x: 60, y: 410 },
    flag: { x: 880, y: 410 },
    platforms: [
      { x: 0, y: 450, w: 220, h: 90, type: 'solid' },
      { x: 220, y: 450, w: 130, h: 90, type: 'spike' },
      { x: 350, y: 420, w: 180, h: 120, type: 'solid' },
      { x: 530, y: 420, w: 150, h: 120, type: 'spike' },
      { x: 680, y: 410, w: 280, h: 130, type: 'solid' },
      { x: 760, y: 0, w: 50, h: 382, type: 'solid' }
    ]
  },
  {
    name: "Hellish",
    hint: "PRESS DOWN IN MID-AIR TO SMASH",
    spawn: { x: 80, y: 120 },
    flag: { x: 860, y: 450 },
    platforms: [
      { x: 0, y: 160, w: 240, h: 25, type: 'solid' },
      { x: 240, y: 160, w: 120, h: 25, type: 'breakable' },
      { x: 360, y: 160, w: 600, h: 25, type: 'solid' },
      { x: 0, y: 185, w: 40, h: 355, type: 'solid' },
      { x: 0, y: 310, w: 420, h: 25, type: 'solid' },
      { x: 420, y: 310, w: 130, h: 25, type: 'breakable' },
      { x: 550, y: 310, w: 410, h: 25, type: 'solid' },
      { x: 0, y: 450, w: 960, h: 90, type: 'solid' },
      { x: 630, y: 436, w: 60, h: 14, type: 'spike' }
    ]
  },
  {
    name: "Impossible",
    hint: "SMASH THEN JUMP IMMEDIATELY FOR A SUPER JUMP",
    spawn: { x: 60, y: 410 },
    flag: { x: 880, y: 210 },
    platforms: [
      { x: 0, y: 450, w: 320, h: 90, type: 'solid' },
      { x: 240, y: 438, w: 60, h: 12, type: 'jumper' },
      { x: 380, y: 290, w: 210, h: 25, type: 'solid' },
      { x: 510, y: 278, w: 60, h: 12, type: 'jumper' },
      { x: 670, y: 210, w: 290, h: 330, type: 'solid' },
      { x: 0, y: 520, w: 960, h: 20, type: 'spike' }
    ]
  },
  {
    name: "Godlike",
    hint: "SLIDE ON WALLS AND PRESS JUMP TO WALL JUMP",
    spawn: { x: 80, y: 410 },
    flag: { x: 850, y: 170 },
    platforms: [
      { x: 0, y: 450, w: 260, h: 90, type: 'solid' },
      { x: 260, y: 210, w: 35, h: 330, type: 'solid' },
      { x: 130, y: 130, w: 35, h: 230, type: 'solid' },
      { x: 390, y: 170, w: 150, h: 25, type: 'solid' },
      { x: 620, y: 170, w: 340, h: 370, type: 'solid' },
      { x: 700, y: 0, w: 45, h: 142, type: 'solid' },
      { x: 295, y: 520, w: 325, h: 20, type: 'spike' }
    ]
  },
  {
    name: "Jump & Dive",
    hint: "PUT EVERYTHING TOGETHER TO BEAT BASICS",
    spawn: { x: 60, y: 410 },
    flag: { x: 890, y: 190 },
    platforms: [
      { x: 0, y: 450, w: 250, h: 90, type: 'solid' },
      { x: 160, y: 0, w: 45, h: 422, type: 'solid' },
      { x: 250, y: 520, w: 220, h: 20, type: 'spike' },
      { x: 430, y: 430, w: 160, h: 110, type: 'solid' },
      { x: 520, y: 418, w: 55, h: 12, type: 'jumper' },
      { x: 650, y: 260, w: 90, h: 25, type: 'breakable' },
      { x: 650, y: 380, w: 120, h: 160, type: 'solid' },
      { x: 810, y: 190, w: 150, h: 350, type: 'solid' },
      { x: 770, y: 520, w: 190, h: 20, type: 'spike' }
    ]
  }
];

// Game State
let currentLevelIdx = 0;
let deaths = 0;
let totalTimeMs = 0;
let levelTimeMs = 0;
let lastTimestamp = performance.now();
let isPaused = false;
const bestTimes = Array(LEVELS.length).fill(null);

let activePlatforms = [];
let particles = [];
let runCycle = 0;

// Player Physics & Speedrun State
const player = {
  x: 80,
  y: 410,
  w: 18,
  h: 40,
  vx: 0,
  vy: 0,
  grounded: false,
  sliding: false,
  diving: false,
  smashing: false,
  onWall: 0,
  facing: 1,
  smashLandTimer: 0,
  superJumpCooldown: 0,
  coyoteTimer: 0,
  wallCoyoteTimer: 0,
  lastWallDir: 0
};

function spawnParticles(x, y, color, count = 12, speed = 260) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = (0.3 + Math.random() * 0.7) * speed;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 60,
      size: 3 + Math.random() * 4,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      color
    });
  }
}

function clonePlatforms(idx) {
  return LEVELS[idx].platforms.map(p => ({ ...p, broken: false }));
}

function loadLevel(idx, resetTotalTimer = false) {
  currentLevelIdx = idx;
  if (resetTotalTimer) {
    totalTimeMs = 0;
    deaths = 0;
    deathCountEl.textContent = deaths;
  }
  levelTimeMs = 0;
  activePlatforms = clonePlatforms(idx);
  const sp = LEVELS[idx].spawn;
  Object.assign(player, {
    x: sp.x,
    y: sp.y,
    w: 18,
    h: 40,
    vx: 0,
    vy: 0,
    grounded: false,
    sliding: false,
    diving: false,
    smashing: false,
    onWall: 0,
    facing: 1,
    smashLandTimer: 0,
    superJumpCooldown: 0,
    coyoteTimer: 0,
    wallCoyoteTimer: 0,
    lastWallDir: 0
  });
  levelLabel.textContent = `${idx + 1}. ${LEVELS[idx].name}`;
}

function resetLevel(countDeath = true) {
  if (countDeath) {
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#ffffff', 18, 320);
    deaths++;
    deathCountEl.textContent = deaths;
  }
  loadLevel(currentLevelIdx, false);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w &&
         a.x + a.w > b.x &&
         a.y < b.y + b.h &&
         a.y + a.h > b.y;
}

function canStandUp() {
  const testBox = {
    x: player.x,
    y: player.y - (40 - player.h),
    w: 18,
    h: 40
  };
  for (const p of activePlatforms) {
    if (p.broken || p.type === 'spike' || p.type === 'jumper') continue;
    if (rectsOverlap(testBox, p)) return false;
  }
  return true;
}

function updatePhysics(dt) {
  const MAX_RUN_SPEED = 320;
  const SLIDE_BOOST_SPEED = 510;
  const DIVE_SPEED = 560;
  const SUPER_JUMP_VX = 660;
  const GRAVITY = 1580;
  const SMASH_GRAVITY = 3800;
  const JUMP_VEL = -550;
  const SUPER_JUMP_VY = -640;
  const WALL_SLIDE_MAX = 140;

  if (player.smashLandTimer > 0) player.smashLandTimer -= dt;
  if (player.superJumpCooldown > 0) player.superJumpCooldown -= dt;
  if (player.coyoteTimer > 0) player.coyoteTimer -= dt;
  if (player.wallCoyoteTimer > 0) player.wallCoyoteTimer -= dt;

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 800 * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  const moveDir = (isRight() ? 1 : 0) - (isLeft() ? 1 : 0);
  if (moveDir !== 0) player.facing = moveDir;

  // --- GROUND SMASH / SLIDE / DIVE INPUTS ---
  if (isDownPressed()) {
    if (!player.grounded) {
      player.smashing = true;
      player.diving = false;
      player.vy = Math.max(player.vy, 880);
      if (player.superJumpCooldown > 0) {
        player.vx = player.facing * SUPER_JUMP_VX;
      } else {
        player.vx *= 0.35;
      }
    } else if (!player.sliding) {
      player.sliding = true;
      if (Math.abs(player.vx) < SLIDE_BOOST_SPEED) {
        player.vx = player.facing * SLIDE_BOOST_SPEED;
      }
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#94a3b8', 5, 110);
    }
  }

  if (player.grounded) {
    if (isDownHeld() && Math.abs(player.vx) > 90) {
      player.sliding = true;
    } else if (!isDownHeld() && player.sliding && canStandUp()) {
      player.sliding = false;
    }
  } else {
    if (!player.diving) player.sliding = false;
  }

  // Hitbox morph for Slide / Dive
  const targetH = (player.sliding || player.diving) ? 18 : 40;
  if (player.h !== targetH) {
    player.y += (player.h - targetH);
    player.h = targetH;
  }

  // --- HORIZONTAL VELOCITY ---
  if (player.grounded) {
    if (player.sliding) {
      player.vx *= Math.pow(0.28, dt);
      if (Math.abs(player.vx) < 70 && !isDownHeld() && canStandUp()) {
        player.sliding = false;
      }
    } else {
      if (moveDir !== 0) {
        const target = moveDir * MAX_RUN_SPEED;
        if (Math.sign(player.vx) === moveDir && Math.abs(player.vx) > MAX_RUN_SPEED) {
          player.vx *= Math.pow(0.15, dt);
        } else {
          player.vx += (target - player.vx) * Math.min(1, dt * 18);
        }
      } else {
        player.vx *= Math.pow(0.001, dt);
      }
    }
  } else {
    if (!player.smashing) {
      if (moveDir !== 0) {
        const target = moveDir * MAX_RUN_SPEED;
        if (Math.sign(player.vx) === moveDir && Math.abs(player.vx) > MAX_RUN_SPEED) {
          player.vx *= Math.pow(0.88, dt);
        } else {
          player.vx += (target - player.vx) * Math.min(1, dt * 9);
        }
      } else {
        player.vx *= Math.pow(0.65, dt);
      }
    }
  }

  // --- JUMPING, DIVING, 1FSJ SUPER JUMP & WALL JUMPS ---
  if (isUpPressed()) {
    if (player.grounded && player.smashLandTimer > 0) {
      player.vy = SUPER_JUMP_VY;
      player.vx = player.facing * SUPER_JUMP_VX;
      player.grounded = false;
      player.sliding = false;
      player.diving = true;
      player.smashLandTimer = 0;
      player.superJumpCooldown = 0.25;
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#ffffff', 10, 200);
    } else if (player.grounded && player.sliding) {
      player.vy = JUMP_VEL * 0.86;
      player.vx = player.facing * Math.max(Math.abs(player.vx), DIVE_SPEED);
      player.grounded = false;
      player.sliding = false;
      player.diving = true;
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#cbd5e1', 7, 150);
    } else if (player.grounded || player.coyoteTimer > 0) {
      player.vy = JUMP_VEL;
      player.grounded = false;
      player.coyoteTimer = 0;
      if (Math.abs(player.vx) > MAX_RUN_SPEED * 0.95 && moveDir !== 0) {
        player.vx = moveDir * Math.min(Math.abs(player.vx) * 1.08, DIVE_SPEED);
      }
    } else if (player.onWall !== 0 || player.wallCoyoteTimer > 0) {
      const wallDir = player.onWall !== 0 ? player.onWall : player.lastWallDir;
      player.vy = JUMP_VEL * 0.96;
      const wallKickSpeed = Math.max(360, Math.abs(player.vx));
      player.vx = -wallDir * wallKickSpeed;
      player.facing = -wallDir;
      player.onWall = 0;
      player.wallCoyoteTimer = 0;
      player.diving = false;
      player.smashing = false;
      spawnParticles(player.x + (wallDir > 0 ? player.w : 0), player.y + 20, '#cbd5e1', 6, 130);
    }
  }

  if (!isUpHeld() && player.vy < -220 && !player.diving) {
    player.vy *= Math.pow(0.08, dt);
  }

  // --- GRAVITY ---
  const activeGrav = player.smashing ? SMASH_GRAVITY : GRAVITY;
  player.vy += activeGrav * dt;

  if (player.onWall !== 0 && player.vy > WALL_SLIDE_MAX && !player.smashing) {
    player.vy = WALL_SLIDE_MAX;
  }

  // --- MOVE & RESOLVE X ---
  player.x += player.vx * dt;
  player.onWall = 0;

  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  } else if (player.x + player.w > canvas.width) {
    player.x = canvas.width - player.w;
    player.vx = 0;
  }

  for (const p of activePlatforms) {
    if (p.broken) continue;
    if (!rectsOverlap(player, p)) continue;

    if (p.type === 'spike') {
      resetLevel(true);
      return;
    }

    if (player.vx > 0) {
      player.x = p.x - player.w;
      player.vx = 0;
      if (!player.grounded) {
        player.onWall = 1;
        player.lastWallDir = 1;
        player.wallCoyoteTimer = 0.12;
      }
    } else if (player.vx < 0) {
      player.x = p.x + p.w;
      player.vx = 0;
      if (!player.grounded) {
        player.onWall = -1;
        player.lastWallDir = -1;
        player.wallCoyoteTimer = 0.12;
      }
    }
  }

  // --- MOVE & RESOLVE Y ---
  const wasGrounded = player.grounded;
  player.y += player.vy * dt;
  player.grounded = false;

  for (const p of activePlatforms) {
    if (p.broken) continue;
    if (!rectsOverlap(player, p)) continue;

    if (p.type === 'spike') {
      resetLevel(true);
      return;
    }

    if (p.type === 'jumper' && player.vy >= 0) {
      player.y = p.y - player.h;
      player.vy = -820;
      player.grounded = false;
      player.smashing = false;
      player.diving = false;
      spawnParticles(p.x + p.w / 2, p.y, '#facc15', 8, 160);
      continue;
    }

    if (player.vy > 0) {
      if (p.type === 'breakable' && player.smashing) {
        p.broken = true;
        player.vy = 320;
        spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 14, 240);
        continue;
      }

      player.y = p.y - player.h;
      if (player.smashing) {
        player.smashing = false;
        player.smashLandTimer = 0.16;
        spawnParticles(player.x + player.w / 2, player.y + player.h, '#ffffff', 10, 180);
        if (isDownHeld()) {
          player.sliding = true;
          player.vx = player.facing * SLIDE_BOOST_SPEED;
        }
      }
      player.vy = 0;
      player.grounded = true;
      player.diving = false;
      player.onWall = 0;
    } else if (player.vy < 0) {
      player.y = p.y + p.h;
      player.vy = 0;
    }
  }

  if (wasGrounded && !player.grounded && player.vy >= 0) {
    player.coyoteTimer = 0.09;
  }

  if (player.y > canvas.height + 40) {
    resetLevel(true);
    return;
  }

  if (player.grounded && Math.abs(player.vx) > 20) {
    runCycle += Math.abs(player.vx) * dt * 0.045;
  }

  // Flag collision
  const flag = LEVELS[currentLevelIdx].flag;
  const flagBox = { x: flag.x - 12, y: flag.y - 56, w: 24, h: 56 };
  if (rectsOverlap(player, flagBox)) {
    onLevelWin();
  }
}

function onLevelWin() {
  if (bestTimes[currentLevelIdx] === null || levelTimeMs < bestTimes[currentLevelIdx]) {
    bestTimes[currentLevelIdx] = levelTimeMs;
  }

  if (currentLevelIdx < LEVELS.length - 1) {
    loadLevel(currentLevelIdx + 1, false);
  } else {
    isPaused = true;
    document.getElementById('win-stats').textContent =
      `Final Time: ${formatTime(totalTimeMs)} | Total Deaths: ${deaths}`;
    winModal.classList.remove('hidden');
  }
}

// --- OVO VECTOR-MINIMALIST DARK RENDERING ---
function draw() {
  // Pure dark OvO canvas
  ctx.fillStyle = '#0f1117';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Clean minimalist background typography (OvO style)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.font = '900 110px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(LEVELS[currentLevelIdx].name.toUpperCase(), canvas.width / 2, 230);

  ctx.fillStyle = '#64748b';
  ctx.font = '800 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(LEVELS[currentLevelIdx].hint, canvas.width / 2, 265);
  ctx.restore();

  // Platforms
  for (const p of activePlatforms) {
    if (p.broken) continue;

    if (p.type === 'solid') {
      // Crisp high-contrast OvO solid blocks
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(p.x, p.y, p.w, p.h);
    } else if (p.type === 'breakable') {
      // OvO red smash block with clean diagonal hatch
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#0f1117';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let sx = p.x + 12; sx < p.x + p.w - 4; sx += 18) {
        ctx.moveTo(sx, p.y + 3);
        ctx.lineTo(sx - 8, p.y + p.h - 3);
      }
      ctx.stroke();
    } else if (p.type === 'jumper') {
      // OvO yellow jump pad
      ctx.fillStyle = '#facc15';
      ctx.fillRect(p.x, p.y, p.w, p.h);
    } else if (p.type === 'spike') {
      // Sharp OvO triangle spikes
      ctx.fillStyle = '#ef4444';
      const spikeW = 14;
      const count = Math.max(1, Math.floor(p.w / spikeW));
      const actualW = p.w / count;
      for (let i = 0; i < count; i++) {
        const sx = p.x + i * actualW;
        ctx.beginPath();
        ctx.moveTo(sx, p.y + p.h);
        ctx.lineTo(sx + actualW / 2, p.y);
        ctx.lineTo(sx + actualW, p.y + p.h);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // OvO Checkered Finish Flag
  const flag = LEVELS[currentLevelIdx].flag;
  const poleX = flag.x;
  const poleTop = flag.y - 56;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(poleX - 1.5, poleTop, 3, 56);

  const sq = 6;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#334155';
      ctx.fillRect(poleX + 1.5 + col * sq, poleTop + row * sq, sq, sq);
    }
  }

  // Particles
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Articulated OvO Stickman
  drawOvOStickman();
}

function drawOvOStickman() {
  const cx = player.x + player.w / 2;
  const bottom = player.y + player.h;
  const dir = player.facing;

  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (player.sliding || player.diving) {
    // Sleek horizontal OvO slide/dive silhouette
    const headX = cx + dir * 11;
    const headY = bottom - 9;

    ctx.beginPath();
    ctx.arc(headX, headY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Torso
    ctx.beginPath();
    ctx.moveTo(headX - dir * 4, headY + 1);
    ctx.lineTo(cx - dir * 7, bottom - 6);
    ctx.stroke();

    // Trailing legs
    ctx.beginPath();
    ctx.moveTo(cx - dir * 7, bottom - 6);
    ctx.lineTo(cx - dir * 18, bottom - 4);
    ctx.moveTo(cx - dir * 7, bottom - 6);
    ctx.lineTo(cx - dir * 15, bottom - 10);
    ctx.stroke();

    // Tucked arm
    ctx.beginPath();
    ctx.moveTo(headX - dir * 5, headY + 2);
    ctx.lineTo(cx - dir * 2, bottom - 3);
    ctx.stroke();
  } else if (player.onWall !== 0 && !player.grounded) {
    // Wall-slide pose
    const wDir = player.onWall;
    const headY = player.y + 7;

    ctx.beginPath();
    ctx.arc(cx, headY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, headY + 5);
    ctx.lineTo(cx - wDir * 2, bottom - 14);
    ctx.stroke();

    // Arm braced against wall
    ctx.beginPath();
    ctx.moveTo(cx, headY + 9);
    ctx.lineTo(cx + wDir * 8, headY + 4);
    ctx.moveTo(cx, headY + 9);
    ctx.lineTo(cx - wDir * 6, headY + 16);
    ctx.stroke();

    // Bent legs
    ctx.beginPath();
    ctx.moveTo(cx - wDir * 2, bottom - 14);
    ctx.lineTo(cx + wDir * 5, bottom - 7);
    ctx.lineTo(cx + wDir * 2, bottom);
    ctx.moveTo(cx - wDir * 2, bottom - 14);
    ctx.lineTo(cx - wDir * 6, bottom - 6);
    ctx.lineTo(cx - wDir * 4, bottom + 2);
    ctx.stroke();
  } else {
    // Upright / Running / Airborne OvO stickman
    const lean = Math.max(-4, Math.min(4, player.vx * 0.01));
    const headX = cx + lean;
    const headY = player.y + 7;
    const hipX = cx;
    const hipY = bottom - 15;

    // Head
    ctx.beginPath();
    ctx.arc(headX, headY, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Spine
    ctx.beginPath();
    ctx.moveTo(headX, headY + 5);
    ctx.lineTo(hipX, hipY);
    ctx.stroke();

    const isMoving = Math.abs(player.vx) > 25;
    const phase = player.grounded ? runCycle : (player.vy < 0 ? 0.8 : -0.6);

    // Articulated Legs (hip -> knee -> foot)
    const legA = isMoving || !player.grounded ? Math.sin(phase) * 0.75 : 0.12;
    const legB = isMoving || !player.grounded ? Math.sin(phase + Math.PI) * 0.75 : -0.12;

    drawLimb(hipX, hipY, legA, 8, 8, dir);
    drawLimb(hipX, hipY, legB, 8, 8, dir);

    // Articulated Arms (shoulder -> elbow -> hand)
    const shoulderX = headX - lean * 0.3;
    const shoulderY = headY + 8;
    drawLimb(shoulderX, shoulderY, -legA * 0.85, 6.5, 6.5, dir);
    drawLimb(shoulderX, shoulderY, -legB * 0.85, 6.5, 6.5, dir);
  }

  ctx.restore();
}

function drawLimb(x, y, angle, len1, len2, dir) {
  const kneeX = x + Math.sin(angle) * len1 * dir;
  const kneeY = y + Math.cos(angle) * len1;
  const bend = Math.max(0, angle * 0.6);
  const footX = kneeX + Math.sin(angle - bend) * len2 * dir;
  const footY = kneeY + Math.cos(angle - bend) * len2;

  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();
}

// --- TIMING & UI ---
function formatTime(ms) {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const hundredths = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

function buildLevelGrid() {
  levelGrid.innerHTML = '';
  LEVELS.forEach((lvl, i) => {
    const card = document.createElement('button');
    card.className = 'lvl-card';
    const best = bestTimes[i] !== null ? `${(bestTimes[i] / 1000).toFixed(2)}s` : '--.--s';
    card.innerHTML = `
      <div class="num">Level ${i + 1}</div>
      <div class="name">${lvl.name}</div>
      <div class="best">Best: ${best}</div>
    `;
    card.onclick = () => {
      loadLevel(i, true);
      levelModal.classList.add('hidden');
      isPaused = false;
    };
    levelGrid.appendChild(card);
  });
}

function toggleLevelModal() {
  if (levelModal.classList.contains('hidden')) {
    buildLevelGrid();
    levelModal.classList.remove('hidden');
    isPaused = true;
  } else {
    levelModal.classList.add('hidden');
    isPaused = false;
  }
}

document.getElementById('btn-restart').onclick = () => resetLevel(false);
document.getElementById('btn-levels').onclick = toggleLevelModal;
document.getElementById('btn-close-modal').onclick = toggleLevelModal;

document.getElementById('btn-full-run').onclick = () => {
  loadLevel(0, true);
  levelModal.classList.add('hidden');
  isPaused = false;
};

document.getElementById('btn-play-again').onclick = () => {
  winModal.classList.add('hidden');
  loadLevel(0, true);
  isPaused = false;
};

document.getElementById('btn-win-levels').onclick = () => {
  winModal.classList.add('hidden');
  toggleLevelModal();
};

function loop(now) {
  const dt = Math.min(0.033, (now - lastTimestamp) / 1000);
  lastTimestamp = now;

  if (!isPaused) {
    totalTimeMs += dt * 1000;
    levelTimeMs += dt * 1000;
    timerDisplay.textContent = formatTime(totalTimeMs);
    levelTimerDisplay.textContent = `(${(levelTimeMs / 1000).toFixed(2)}s)`;

    updatePhysics(dt);
    draw();
  }

  for (const k in justPressed) {
    justPressed[k] = false;
  }

  requestAnimationFrame(loop);
}

loadLevel(0, true);
requestAnimationFrame(loop);

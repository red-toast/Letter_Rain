const menuScreen = document.getElementById('menu-screen');
const levelScreen = document.getElementById('level-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const secretRoomScreen = document.getElementById('secret-room-screen');

const playBtn = document.getElementById('play-btn');
const easyBtn = document.getElementById('easy-btn');
const mediumBtn = document.getElementById('medium-btn');
const hardBtn = document.getElementById('hard-btn');
const resetGameBtn = document.getElementById('reset-game-btn');
const restartBtn = document.getElementById('restart-btn');
const gameoverLevelsBtn = document.getElementById('gameover-levels-btn');

const secretCornerHotspot = document.getElementById('secret-corner-hotspot');
const secretDoorBtn = document.getElementById('secret-door-btn');
const secretExitBtn = document.getElementById('secret-exit-btn');
const secretCaveInput = document.getElementById('secret-cave-input');

const gameControls = document.getElementById('game-controls');
const ingameResetBtn = document.getElementById('ingame-reset-btn');
const ingameMenuBtn = document.getElementById('ingame-menu-btn');

const statusMsg = document.getElementById('status-msg');
const finalModeDisplay = document.getElementById('final-mode');
const finalScoreDisplay = document.getElementById('final-score');
const finalLevelDisplay = document.getElementById('final-level');

const easyBestLevelDisplay = document.getElementById('easy-best-level');
const easyTopScoreDisplay = document.getElementById('easy-top-score');
const mediumBestLevelDisplay = document.getElementById('medium-best-level');
const mediumTopScoreDisplay = document.getElementById('medium-top-score');
const hardBestLevelDisplay = document.getElementById('hard-best-level');
const hardTopScoreDisplay = document.getElementById('hard-top-score');

const gameoverBestLevelDisplay = document.getElementById('gameover-best-level');
const gameoverTopScoreDisplay = document.getElementById('gameover-top-score');

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const PX = 2;
function snapPx(val) {
  return Math.round(val / PX) * PX;
}

let modeRecords = {
  EASY: {
    topScore: parseInt(localStorage.getItem('letterDrop_EASY_topScore') || '0', 10),
    bestLevel: parseInt(localStorage.getItem('letterDrop_EASY_bestLevel') || '1', 10)
  },
  MEDIUM: {
    topScore: parseInt(localStorage.getItem('letterDrop_MEDIUM_topScore') || '0', 10),
    bestLevel: parseInt(localStorage.getItem('letterDrop_MEDIUM_bestLevel') || '1', 10)
  },
  HARD: {
    topScore: parseInt(localStorage.getItem('letterDrop_HARD_topScore') || '0', 10),
    bestLevel: parseInt(localStorage.getItem('letterDrop_HARD_bestLevel') || '1', 10)
  }
};
let secretDoorUnlocked = localStorage.getItem('letterDrop_secretDoor') === 'true';
let currentMode = 'EASY';

let activeElmoOrb = null;
let elmoPassphraseReady = false;
let elmoInputBuffer = '';

function syncSecretDoorVisibility() {
  if (secretDoorUnlocked) {
    secretDoorBtn.classList.remove('hidden');
  } else {
    secretDoorBtn.classList.add('hidden');
  }
}

function updateRecordDisplays() {
  easyBestLevelDisplay.textContent = `LV.${modeRecords.EASY.bestLevel}`;
  easyTopScoreDisplay.textContent = `${modeRecords.EASY.topScore}`;

  mediumBestLevelDisplay.textContent = `LV.${modeRecords.MEDIUM.bestLevel}`;
  mediumTopScoreDisplay.textContent = `${modeRecords.MEDIUM.topScore}`;

  hardBestLevelDisplay.textContent = `LV.${modeRecords.HARD.bestLevel}`;
  hardTopScoreDisplay.textContent = `${modeRecords.HARD.topScore}`;

  const activeRec = modeRecords[currentMode] || modeRecords.EASY;
  gameoverBestLevelDisplay.textContent = `LV.${activeRec.bestLevel}`;
  gameoverTopScoreDisplay.textContent = `${activeRec.topScore}`;

  syncSecretDoorVisibility();
}

function saveRecords(currentScore, currentLevel) {
  const rec = modeRecords[currentMode];
  if (!rec) return;

  if (currentScore > rec.topScore) {
    rec.topScore = currentScore;
    localStorage.setItem(`letterDrop_${currentMode}_topScore`, String(rec.topScore));
  }
  if (currentLevel > rec.bestLevel) {
    rec.bestLevel = currentLevel;
    localStorage.setItem(`letterDrop_${currentMode}_bestLevel`, String(rec.bestLevel));
  }
  updateRecordDisplays();
}

function resetAllGameData() {
  ['EASY', 'MEDIUM', 'HARD'].forEach((mode) => {
    modeRecords[mode].topScore = 0;
    modeRecords[mode].bestLevel = 1;
    localStorage.removeItem(`letterDrop_${mode}_topScore`);
    localStorage.removeItem(`letterDrop_${mode}_bestLevel`);
  });

  localStorage.removeItem('letterDrop_topScore');
  localStorage.removeItem('letterDrop_bestLevel');

  secretDoorUnlocked = false;
  localStorage.removeItem('letterDrop_secretDoor');
  activeElmoOrb = null;
  elmoPassphraseReady = false;
  elmoInputBuffer = '';

  updateRecordDisplays();
}

updateRecordDisplays();

let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playClickSound() {
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'square';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.setValueAtTime(780, now + 0.025);

  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.065);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

function playLevelUpSound() {
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const startTime = now + idx * 0.065;
    const endTime = startTime + 0.14;

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.14, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, endTime);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(endTime);
  });
}

function playPowerupSound() {
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const notes = [440, 554.37, 659.25, 880, 1108.73];

  notes.forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const startTime = now + idx * 0.05;
    const endTime = startTime + 0.16;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.22, startTime);
    gain.gain.exponentialRampToValueAtTime(0.01, endTime);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(endTime);
  });
}

function playSecretAlertSound() {
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.linearRampToValueAtTime(95, now + 0.35);

  gain.gain.setValueAtTime(0.26, now);
  gain.gain.exponentialRampToValueAtTime(0.01, now + 0.38);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.38);
}

function playExplosionSound(isDamage = false) {
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const duration = isDamage ? 0.45 : 0.34;

  const bufferSize = Math.floor(audioCtx.sampleRate * duration);
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);

  let currentSample = 0;
  for (let i = 0; i < bufferSize; i++) {
    const progress = i / bufferSize;
    const stepSize = Math.floor((isDamage ? 10 : 6) + progress * 22);
    if (i % stepSize === 0) {
      currentSample = Math.random() * 2 - 1;
    }
    data[i] = currentSample;
  }

  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = noiseBuffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(0.8, now);
  filter.frequency.setValueAtTime(isDamage ? 950 : 1450, now);
  filter.frequency.exponentialRampToValueAtTime(140, now + duration);

  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(isDamage ? 0.42 : 0.34, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + duration);

  noiseSource.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(audioCtx.destination);
  noiseSource.start(now);
  noiseSource.stop(now + duration);

  const osc = audioCtx.createOscillator();
  const oscGain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(isDamage ? 150 : 210, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + duration * 0.8);

  oscGain.gain.setValueAtTime(isDamage ? 0.24 : 0.18, now);
  oscGain.gain.exponentialRampToValueAtTime(0.01, now + duration * 0.8);

  osc.connect(oscGain);
  oscGain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + duration * 0.8);
}
// Character pools per difficulty
const EASY_CHAR_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const MEDIUM_CHAR_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const UNSHIFTED_SYMBOLS = "`-=[]\\;',./";
const HARD_CHAR_POOL = MEDIUM_CHAR_POOL + UNSHIFTED_SYMBOLS;

// All 4 power-ups spelled by their name & difficulty-appropriate variations
const POWERUP_DEFS = {
  1: {
    name: 'FREEZE',
    EASY: ['FREEZE', 'FRZ', 'FREZ', 'FR3Z'],
    MEDIUM: ['Freeze', 'Fr3eze', 'fReez3', 'Frz7', 'Fr3z'],
    HARD: ['[Frz]', 'Fr3ez.', 'Freeze=1', 'Frz-7/', '[Fr3z]']
  },
  2: {
    name: 'RUSHED',
    EASY: ['RUSHED', 'RUSH', 'RSHD', 'RSH'],
    MEDIUM: ['Rushed', 'Rush3d', 'rUshed', 'Rsh9', 'Rush2'],
    HARD: ['[Rush]', 'Rush3d.', 'Rushed=2', 'Rsh-9/', '[Rsh]']
  },
  3: {
    name: 'KABOOM',
    EASY: ['KABOOM', 'BOOM', 'KBM'],
    MEDIUM: ['Kaboom', 'Kab00m', 'kAb0om', 'B00m3', 'Kbm9'],
    HARD: ['[Kaboom]', 'Kab00m.', 'Kaboom=3', 'B00m-7/', '[Kbm]']
  },
  4: {
    name: 'LIVING',
    EASY: ['LIVING', 'LIVE', 'LIFE'],
    MEDIUM: ['Living', 'L1ving', 'lIving', 'Liv4', 'L1fe'],
    HARD: ['[Living]', 'L1ving.', 'Living=4', 'Liv-5/', '[L1v]']
  }
};

// Easter Egg Elmo variants for the Level Select background
const ELMO_VARIANTS = [
  'ELMO', 'elmo', 'elm0', 'e!mo', 'ELM0', '3LMO', 'eLmO', 'Elmo', '3lm0', 'e1mo'
];

let letters = [];
let powerupOrbs = [];
let particles = [];
let shockwaves = [];
let screenFlashAlpha = 0;
let screenFlashColor = '56, 189, 248';

let score = 0;
let lives = 3;
let maxLives = 3;
let speedTier = 1;
let levelUpTimer = 0;
let isPlaying = false;
let isLevelSelectBgActive = false;
let spawnTimer = 0;
let nextSpawnDelay = 0;
let lastTime = 0;

// Power-up scheduling & active timers
let nextPowerupScore = 200;
let freezeTimer = 0;
let spamRushTimer = 0;
let spamRushChar = 'A';
let kaboomQueueActive = false;
let kaboomStepTimer = 0;
let powerupBannerText = '';
let powerupBannerTimer = 0;

// Level Select Background & Secret Cave State
let bgLetterSpawnCount = 0;
let bgPowerupSpawnCount = 0;
let activeElmoOrb = null;
let elmoPassphraseReady = false;
let elmoInputBuffer = '';
let isSecretCaveActive = false;
let lavaChars = [];
let caveEmbers = [];

// Testing Admin Mode state (type "addmin" + Enter to toggle)
let adminMode = false;
let cheatBuffer = '';

// 50% faster base speed profile (normalized to 60 FPS)
const BASE_CONFIG = {
  minSpawnInterval: 730,
  maxSpawnInterval: 1865,
  entrySpeed: 6.45,
  brakeDecel: 0.21,
  slowDriftSpeed: 0.27,
  pauseDuration: 680,
  gravity: 0.1125,
  orbFloatSpeed: 0.525
};

function getPauseStartY() {
  return Math.round(canvas.height * 0.62);
}

function getNextPowerupScoreThreshold(fromScore) {
  const steps = Math.floor(Math.random() * 11);
  const baseGap = 200 + steps * 10;
  const levelReduction = (speedTier - 1) * 15;
  const adjustedGap = Math.max(80, baseGap - levelReduction);
  return fromScore + adjustedGap;
}

function getSpeedMultiplier() {
  if (isLevelSelectBgActive) return 1;
  return 1 + (speedTier - 1) * 0.10;
}

function getCurrentSpawnRange() {
  if (isLevelSelectBgActive) {
    return { min: 1150, max: 2100 };
  }
  if (spamRushTimer > 0) {
    return { min: 230, max: 340 };
  }
  const mult = getSpeedMultiplier();
  return {
    min: Math.max(300, BASE_CONFIG.minSpawnInterval / mult),
    max: Math.max(700, BASE_CONFIG.maxSpawnInterval / mult)
  };
}

function getRandomSpawnDelay() {
  const range = getCurrentSpawnRange();
  return range.min + Math.random() * (range.max - range.min);
}

function getRandomPlayableChar() {
  if (isLevelSelectBgActive) {
    return HARD_CHAR_POOL[Math.floor(Math.random() * HARD_CHAR_POOL.length)];
  }
  let pool = EASY_CHAR_POOL;
  if (currentMode === 'MEDIUM') pool = MEDIUM_CHAR_POOL;
  if (currentMode === 'HARD') pool = HARD_CHAR_POOL;
  return pool[Math.floor(Math.random() * pool.length)];
}

// 9x8 Pixel-art heart sprite map
const HEART_SPRITE = [
  [0, 1, 1, 0, 0, 0, 1, 1, 0],
  [1, 1, 1, 1, 0, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 1, 1, 1, 0, 0],
  [0, 0, 0, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 0, 1, 0, 0, 0, 0]
];

function drawPixelHeart(startX, startY, filled) {
  const pixelSize = 4;
  for (let row = 0; row < HEART_SPRITE.length; row++) {
    for (let col = 0; col < HEART_SPRITE[row].length; col++) {
      if (HEART_SPRITE[row][col] === 1) {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(
          startX + col * pixelSize + 2,
          startY + row * pixelSize + 2,
          pixelSize,
          pixelSize
        );

        ctx.fillStyle = filled ? (adminMode ? '#facc15' : '#ef4444') : '#1e293b';
        ctx.fillRect(
          startX + col * pixelSize,
          startY + row * pixelSize,
          pixelSize,
          pixelSize
        );

        if (filled && row === 1 && (col === 1 || col === 2)) {
          ctx.fillStyle = adminMode ? '#fef9c3' : '#fca5a5';
          ctx.fillRect(
            startX + col * pixelSize,
            startY + row * pixelSize,
            pixelSize,
            pixelSize
          );
        }
      }
    }
  }
}

// Start or resume the Level Select falling-letter background simulation
function startLevelSelectBackground(preserveExisting = false) {
  isPlaying = false;
  isLevelSelectBgActive = true;

  if (!preserveExisting) {
    letters = [];
    powerupOrbs = [];
    particles = [];
    shockwaves = [];
    screenFlashAlpha = 0;

    bgLetterSpawnCount = 0;
    bgPowerupSpawnCount = 0;
    activeElmoOrb = null;
    elmoPassphraseReady = false;
    elmoInputBuffer = '';

    spawnTimer = 0;
    nextSpawnDelay = 700;
    spawnLetter();
  }

  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function stopLevelSelectBackground() {
  isLevelSelectBgActive = false;
  activeElmoOrb = null;
  elmoPassphraseReady = false;
  elmoInputBuffer = '';
}

// Menu & In-Game Button Navigation
playBtn.addEventListener('click', () => {
  playClickSound();
  updateRecordDisplays();
  statusMsg.textContent = '';
  menuScreen.classList.add('hidden');
  levelScreen.classList.remove('hidden');
  startLevelSelectBackground(false);
});

easyBtn.addEventListener('click', () => {
  playClickSound();
  stopLevelSelectBackground();
  levelScreen.classList.add('hidden');
  startGame('EASY');
});

mediumBtn.addEventListener('click', () => {
  playClickSound();
  stopLevelSelectBackground();
  levelScreen.classList.add('hidden');
  startGame('MEDIUM');
});

hardBtn.addEventListener('click', () => {
  playClickSound();
  stopLevelSelectBackground();
  levelScreen.classList.add('hidden');
  startGame('HARD');
});

resetGameBtn.addEventListener('click', () => {
  playClickSound();
  resetGameBtn.blur();
  resetAllGameData();
  statusMsg.textContent = 'ALL SCORES & SECRETS WIPED.';
  setTimeout(() => {
    if (statusMsg.textContent === 'ALL SCORES & SECRETS WIPED.') {
      statusMsg.textContent = '';
    }
  }, 2200);
});

restartBtn.addEventListener('click', () => {
  playClickSound();
  gameoverScreen.classList.add('hidden');
  startGame(currentMode);
});

gameoverLevelsBtn.addEventListener('click', () => {
  playClickSound();
  updateRecordDisplays();
  statusMsg.textContent = '';
  gameoverScreen.classList.add('hidden');
  levelScreen.classList.remove('hidden');
  startLevelSelectBackground(false);
});

ingameResetBtn.addEventListener('click', () => {
  playClickSound();
  ingameResetBtn.blur();
  startGame(currentMode);
});

ingameMenuBtn.addEventListener('click', () => {
  playClickSound();
  ingameMenuBtn.blur();
  saveRecords(score, speedTier);
  isPlaying = false;
  stopLevelSelectBackground();
  letters = [];
  powerupOrbs = [];
  particles = [];
  shockwaves = [];
  gameControls.classList.add('hidden');
  levelScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
});

// Secret Door & Secret Cave Interactions
secretCornerHotspot.addEventListener('click', () => {
  if (!isLevelSelectBgActive) return;

  if (
    activeElmoOrb &&
    powerupOrbs.includes(activeElmoOrb) &&
    elmoPassphraseReady &&
    !secretDoorUnlocked
  ) {
    secretDoorUnlocked = true;
    localStorage.setItem('letterDrop_secretDoor', 'true');
    syncSecretDoorVisibility();
    playLevelUpSound();
    triggerGDExplosion(canvas.width - 48, canvas.height - 60, false, true);
  }
});

secretDoorBtn.addEventListener('click', () => {
  playClickSound();
  levelScreen.classList.add('hidden');
  secretRoomScreen.classList.remove('hidden');
  enterSecretCave();
});

secretExitBtn.addEventListener('click', () => {
  playClickSound();
  isSecretCaveActive = false;
  if (secretCaveInput) secretCaveInput.blur();
  secretRoomScreen.classList.add('hidden');
  updateRecordDisplays();
  levelScreen.classList.remove('hidden');
  startLevelSelectBackground(true);
});

// Click detection on the Level Select screen for clicking any falling ELMO power-up
levelScreen.addEventListener('click', (e) => {
  if (!isLevelSelectBgActive) return;
  if (e.target.closest('button') || e.target === secretCornerHotspot) return;

  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;

  for (let i = 0; i < powerupOrbs.length; i++) {
    const orb = powerupOrbs[i];
    if (!orb.isElmo) continue;

    const withinX = Math.abs(clickX - orb.x) <= 75;
    const withinY = clickY >= orb.y - 60 && clickY <= orb.y + 36;

    if (withinX && withinY) {
      activeElmoOrb = orb;
      elmoPassphraseReady = false;
      elmoInputBuffer = '';

      screenFlashColor = '239, 68, 68';
      screenFlashAlpha = 0.65;
      playSecretAlertSound();
      break;
    }
  }
});
function startGame(mode = 'EASY') {
  currentMode = mode;
  isLevelSelectBgActive = false;
  letters = [];
  powerupOrbs = [];
  particles = [];
  shockwaves = [];
  screenFlashAlpha = 0;

  score = 0;
  lives = 3;
  maxLives = 3;
  speedTier = 1;
  levelUpTimer = 0;
  cheatBuffer = '';

  nextPowerupScore = getNextPowerupScoreThreshold(0);
  freezeTimer = 0;
  spamRushTimer = 0;
  kaboomQueueActive = false;
  kaboomStepTimer = 0;
  powerupBannerTimer = 0;

  spawnTimer = 0;
  nextSpawnDelay = getRandomSpawnDelay();
  isPlaying = true;
  gameControls.classList.remove('hidden');
  spawnLetter();
  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function getEligiblePowerupIds() {
  const pool = [1, 2];

  if ((currentMode === 'MEDIUM' || currentMode === 'HARD') && speedTier >= 5) {
    pool.push(3);
  }

  if (currentMode === 'HARD' && speedTier >= 5 && lives < 5) {
    pool.push(4);
  }

  return pool;
}

function rollPowerupId() {
  const eligible = getEligiblePowerupIds();

  if (eligible.includes(3)) {
    if (Math.random() < 0.10) {
      return 3;
    }
    const others = eligible.filter((id) => id !== 3);
    return others[Math.floor(Math.random() * others.length)];
  }

  return eligible[Math.floor(Math.random() * eligible.length)];
}

function getPowerupWordForMode(powerupId, mode) {
  const def = POWERUP_DEFS[powerupId] || POWERUP_DEFS[1];
  const list = def[mode] || def.EASY;
  return list[Math.floor(Math.random() * list.length)];
}

function spawnLetter() {
  const char =
    !isLevelSelectBgActive && spamRushTimer > 0
      ? spamRushChar
      : getRandomPlayableChar();

  const padding = 72;
  const x = Math.round(padding + Math.random() * (canvas.width - padding * 2));
  const mult = getSpeedMultiplier();

  letters.push({
    char,
    x,
    y: -24,
    vy: BASE_CONFIG.entrySpeed * mult,
    phase: 'entry',
    pauseTimer: 0
  });

  if (isLevelSelectBgActive) {
    bgLetterSpawnCount += 1;
    if (bgLetterSpawnCount % 10 === 0) {
      spawnBackgroundPowerupOrb();
    }
  }
}

function spawnBackgroundPowerupOrb() {
  bgPowerupSpawnCount += 1;
  const isElmo = bgPowerupSpawnCount % 2 === 0;
  const randomId = Math.floor(Math.random() * 4) + 1;
  const word = isElmo
    ? ELMO_VARIANTS[Math.floor(Math.random() * ELMO_VARIANTS.length)]
    : getPowerupWordForMode(randomId, 'EASY');

  const padding = 130;
  const x = Math.round(padding + Math.random() * (canvas.width - padding * 2));

  powerupOrbs.push({
    word,
    powerupId: randomId,
    typedCount: 0,
    x,
    y: -28,
    pulsePhase: 0,
    isElmo
  });
}

function spawnPowerupOrb() {
  const powerupId = rollPowerupId();
  const word = getPowerupWordForMode(powerupId, currentMode);
  const padding = 130;
  const x = Math.round(padding + Math.random() * (canvas.width - padding * 2));

  powerupOrbs.push({
    word,
    powerupId,
    typedCount: 0,
    x,
    y: -28,
    pulsePhase: 0,
    isElmo: false
  });
}

function activatePowerupById(id, orbX = canvas.width / 2, orbY = canvas.height / 2) {
  playPowerupSound();
  triggerGDExplosion(orbX, orbY, false, true);

  if (id === 1) {
    freezeTimer = 5000;
    powerupBannerText = 'FREEZE! (5S)';
    powerupBannerTimer = 1800;
    screenFlashAlpha = 0.28;
    screenFlashColor = '125, 211, 252';
  } else if (id === 2) {
    spamRushChar = getRandomPlayableChar();
    spamRushTimer = 5000;
    spawnTimer = 0;
    nextSpawnDelay = 120;
    powerupBannerText = `RUSHED: [${spamRushChar}] (5S)`;
    powerupBannerTimer = 1800;
    screenFlashAlpha = 0.26;
    screenFlashColor = '250, 204, 21';
  } else if (id === 3) {
    kaboomQueueActive = true;
    kaboomStepTimer = 0;
    powerupBannerText = 'KABOOM! CHAIN CLEAR';
    powerupBannerTimer = 1800;
    screenFlashAlpha = 0.32;
    screenFlashColor = '249, 115, 22';
  } else if (id === 4) {
    maxLives = Math.min(5, Math.max(maxLives, lives + 1));
    lives = Math.min(5, lives + 1);
    powerupBannerText = `LIVING! +1 HEART (${lives}/5)`;
    powerupBannerTimer = 1800;
    screenFlashAlpha = 0.28;
    screenFlashColor = '74, 222, 128';
  }
}

function triggerLevelUp() {
  speedTier += 1;
  levelUpTimer = 1100;
  screenFlashAlpha = 0.28;
  screenFlashColor = '250, 204, 21';

  const newRange = getCurrentSpawnRange();
  if (nextSpawnDelay > newRange.max) {
    nextSpawnDelay = getRandomSpawnDelay();
  }

  const maxNewThreshold = getNextPowerupScoreThreshold(score);
  if (nextPowerupScore > maxNewThreshold) {
    nextPowerupScore = maxNewThreshold;
  }

  saveRecords(score, speedTier);
  playLevelUpSound();
}

function triggerGDExplosion(x, y, isDamage = false, isPowerup = false) {
  if (!isPowerup) {
    playExplosionSound(isDamage);
  }

  if (levelUpTimer <= 0 && powerupBannerTimer <= 0) {
    screenFlashAlpha = 0.22;
    screenFlashColor = isDamage
      ? '239, 68, 68'
      : isPowerup
      ? '250, 204, 21'
      : '56, 189, 248';
  }

  shockwaves.push({
    x: snapPx(x),
    y: snapPx(y - 20),
    size: 16,
    maxSize: isPowerup ? 136 : 108,
    alpha: 1,
    color: isDamage
      ? '239, 68, 68'
      : isPowerup
      ? '250, 204, 21'
      : '56, 189, 248'
  });

  const colors = isDamage
    ? ['#ef4444', '#f87171', '#fca5a5', '#991b1b']
    : isPowerup
    ? ['#facc15', '#fef08a', '#f59e0b', '#ffffff']
    : ['#38bdf8', '#7dd3fc', '#f8fafc', '#2563eb'];
  const shardCount = isPowerup ? 30 : 24;

  for (let i = 0; i < shardCount; i++) {
    const angle = (Math.PI * 2 * i) / shardCount + (Math.random() - 0.5) * 0.35;
    const speed = 2.8 + Math.random() * 7.6;
    particles.push({
      x: snapPx(x),
      y: snapPx(y - 20),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: Math.random() > 0.5 ? 8 : 4,
      alpha: 1,
      decay: 0.025 + Math.random() * 0.02,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

// Typing input for Level Select Elmo passphrase & Gameplay
window.addEventListener('keydown', (e) => {
  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
    return;
  }

  if (isLevelSelectBgActive && !levelScreen.classList.contains('hidden')) {
    if (activeElmoOrb && powerupOrbs.includes(activeElmoOrb) && e.key.length === 1) {
      elmoInputBuffer = (elmoInputBuffer + e.key.toLowerCase()).slice(-20);
      if (elmoInputBuffer.endsWith('opensesame')) {
        elmoPassphraseReady = true;
        playClickSound();
      }
    }
    return;
  }

  if (!isPlaying) return;

  if (e.key === '/' || e.key === "'") {
    e.preventDefault();
  }

  if (e.key === 'Enter') {
    if (cheatBuffer.endsWith('ADDMIN')) {
      adminMode = !adminMode;
      playLevelUpSound();
      powerupBannerText = adminMode ? 'ADMIN TEST MODE: ON' : 'ADMIN TEST MODE: OFF';
      powerupBannerTimer = 1500;
      screenFlashAlpha = 0.25;
      screenFlashColor = '250, 204, 21';
    }
    cheatBuffer = '';
    return;
  }

  if (adminMode && ['1', '2', '3', '4'].includes(e.key)) {
    activatePowerupById(Number(e.key));
    return;
  }

  if (adminMode && (e.key === '+' || e.key === '=')) {
    score = speedTier * 100;
    triggerLevelUp();
    return;
  }

  if (e.key.length !== 1) return;

  if (/^[a-zA-Z]$/.test(e.key)) {
    cheatBuffer = (cheatBuffer + e.key.toUpperCase()).slice(-12);
  }

  let targetChar = e.key;
  if (currentMode === 'EASY') {
    targetChar = e.key.toUpperCase();
    if (!/^[A-Z]$/.test(targetChar)) return;
  } else if (currentMode === 'MEDIUM') {
    if (!/^[A-Za-z0-9]$/.test(targetChar)) return;
  } else if (currentMode === 'HARD') {
    if (!HARD_CHAR_POOL.includes(targetChar)) return;
  }

  let orbIndex = -1;
  let lowestOrbY = -1;

  for (let i = 0; i < powerupOrbs.length; i++) {
    const orb = powerupOrbs[i];
    const expectedChar = orb.word[orb.typedCount];
    if (expectedChar === targetChar && orb.y > lowestOrbY) {
      lowestOrbY = orb.y;
      orbIndex = i;
    }
  }

  if (orbIndex !== -1) {
    const orb = powerupOrbs[orbIndex];
    orb.typedCount += 1;
    playClickSound();

    if (orb.typedCount >= orb.word.length) {
      powerupOrbs.splice(orbIndex, 1);
      activatePowerupById(orb.powerupId, orb.x, orb.y);
    }
    return;
  }

  let targetIndex = -1;
  let lowestY = -1;

  for (let i = 0; i < letters.length; i++) {
    if (letters[i].char === targetChar && letters[i].y > lowestY) {
      lowestY = letters[i].y;
      targetIndex = i;
    }
  }

  if (targetIndex !== -1) {
    const hit = letters[targetIndex];
    triggerGDExplosion(hit.x, hit.y, false, false);
    letters.splice(targetIndex, 1);
    score += 10;

    if (score >= nextPowerupScore) {
      spawnPowerupOrb();
      nextPowerupScore = getNextPowerupScoreThreshold(score);
    }

    const newTier = Math.floor(score / 100) + 1;
    if (newTier > speedTier) {
      triggerLevelUp();
    } else {
      saveRecords(score, speedTier);
    }
  }
});

function triggerGameOver() {
  isPlaying = false;
  saveRecords(score, speedTier);
  gameControls.classList.add('hidden');
  finalModeDisplay.textContent = `MODE: ${currentMode}`;
  finalScoreDisplay.textContent = `SCORE: ${score}`;
  finalLevelDisplay.textContent = `LEVEL REACHED: LV.${speedTier}`;
  gameoverScreen.classList.remove('hidden');
}

function drawPixelBackground() {
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#161d2c';
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.fillRect(x, 0, 2, canvas.height);
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  const floorY = canvas.height - 16;
  ctx.fillStyle = adminMode && !isLevelSelectBgActive ? '#713f12' : '#7f1d1d';
  ctx.fillRect(0, floorY, canvas.width, 16);
  ctx.fillStyle = adminMode && !isLevelSelectBgActive ? '#facc15' : '#ef4444';
  for (let x = 0; x < canvas.width; x += 16) {
    ctx.fillRect(x, floorY, 8, 4);
  }
}

function drawPowerupOrbs(dt) {
  const frameScale = dt / 16.667;

  for (let i = powerupOrbs.length - 1; i >= 0; i--) {
    const orb = powerupOrbs[i];
    orb.y += BASE_CONFIG.orbFloatSpeed * frameScale;
    orb.pulsePhase += dt * 0.008;

    if (orb.y > canvas.height + 32) {
      if (orb === activeElmoOrb) {
        activeElmoOrb = null;
        elmoPassphraseReady = false;
        elmoInputBuffer = '';
      }
      powerupOrbs.splice(i, 1);
      continue;
    }

    const drawX = snapPx(orb.x);
    const drawY = snapPx(orb.y);
    const glowRadius = snapPx(22 + Math.sin(orb.pulsePhase) * 4);
    const isClickedElmo = orb === activeElmoOrb;

    ctx.save();
    ctx.fillStyle = isClickedElmo
      ? 'rgba(239, 68, 68, 0.32)'
      : 'rgba(250, 204, 21, 0.22)';
    ctx.fillRect(
      drawX - glowRadius,
      drawY - glowRadius,
      glowRadius * 2,
      glowRadius * 2
    );

    ctx.fillStyle = isClickedElmo ? '#ef4444' : '#facc15';
    ctx.fillRect(drawX - 12, drawY - 12, 24, 24);
    ctx.fillStyle = isClickedElmo ? '#fecaca' : '#fef9c3';
    ctx.fillRect(drawX - 6, drawY - 6, 12, 12);

    ctx.font = '16px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    const charWidth = 16;
    const totalWidth = orb.word.length * charWidth;
    const startX = Math.round(drawX - totalWidth / 2);
    const textY = drawY - 24;

    for (let c = 0; c < orb.word.length; c++) {
      const ch = orb.word[c];
      const cx = startX + c * charWidth;

      ctx.fillStyle = '#090d16';
      ctx.fillText(ch, cx + 2, textY + 2);

      ctx.fillStyle = c < orb.typedCount ? '#4ade80' : '#fef08a';
      ctx.fillText(ch, cx, textY);
    }
    ctx.restore();
  }
}

function drawActivePowerupStatus() {
  let statusY = 68;
  ctx.font = '13px "Press Start 2P", monospace';
  ctx.textAlign = 'left';

  if (adminMode) {
    ctx.fillStyle = '#facc15';
    ctx.fillText('ADMIN [1-4:PWR  +:LV UP]', 20, statusY);
    statusY += 22;
  }

  if (freezeTimer > 0) {
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(`FREEZE: ${(freezeTimer / 1000).toFixed(1)}S`, 20, statusY);
    statusY += 22;
  }

  if (spamRushTimer > 0) {
    ctx.fillStyle = '#facc15';
    ctx.fillText(
      `RUSHED [${spamRushChar}]: ${(spamRushTimer / 1000).toFixed(1)}S`,
      20,
      statusY
    );
    statusY += 22;
  }

  if (kaboomQueueActive) {
    ctx.fillStyle = '#fb923c';
    ctx.fillText('KABOOM: CLEARING...', 20, statusY);
  }
}

function drawHUD() {
  for (let i = 0; i < maxLives; i++) {
    drawPixelHeart(20 + i * 48, 20, i < lives);
  }

  ctx.font = '13px "Press Start 2P", monospace';
  ctx.textAlign = 'right';
  if (currentMode === 'HARD') {
    ctx.fillStyle = '#f87171';
  } else if (currentMode === 'MEDIUM') {
    ctx.fillStyle = '#fbbf24';
  } else {
    ctx.fillStyle = '#94a3b8';
  }
  ctx.fillText(`${currentMode} LV.${speedTier}`, canvas.width - 20, 34);

  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`SCORE:${score}`, canvas.width - 20, 56);

  drawActivePowerupStatus();
}
function drawBanners(dt) {
  if (levelUpTimer > 0) {
    levelUpTimer = Math.max(0, levelUpTimer - dt);
    const isVisible = Math.floor(levelUpTimer / 110) % 2 === 0;
    if (isVisible) {
      ctx.save();
      ctx.font = '40px "Press Start 2P", monospace';
      ctx.textAlign = 'center';

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2 - 36;

      ctx.fillStyle = '#090d16';
      ctx.fillText('LEVEL UP!', centerX + 5, centerY + 5);
      ctx.fillStyle = '#facc15';
      ctx.fillText('LEVEL UP!', centerX, centerY);

      ctx.font = '15px "Press Start 2P", monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`SPEED +10% (LV.${speedTier})`, centerX, centerY + 34);
      ctx.restore();
    }
  }

  if (powerupBannerTimer > 0) {
    powerupBannerTimer = Math.max(0, powerupBannerTimer - dt);
    ctx.save();
    ctx.font = '18px "Press Start 2P", monospace';
    ctx.textAlign = 'center';

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2 + 44;

    ctx.fillStyle = '#090d16';
    ctx.fillText(powerupBannerText, centerX + 3, centerY + 3);
    ctx.fillStyle = '#4ade80';
    ctx.fillText(powerupBannerText, centerX, centerY);
    ctx.restore();
  }
}

function updateAndDrawEffects(dt) {
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i];
    sw.size += (sw.maxSize - sw.size) * 0.2;
    sw.alpha -= 0.06;

    if (sw.alpha <= 0) {
      shockwaves.splice(i, 1);
      continue;
    }

    const half = snapPx(sw.size / 2);
    ctx.strokeStyle = `rgba(${sw.color}, ${sw.alpha})`;
    ctx.lineWidth = 4;
    ctx.strokeRect(snapPx(sw.x - half), snapPx(sw.y - half), half * 2, half * 2);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.93;
    p.vy *= 0.93;
    p.alpha -= p.decay;

    if (p.alpha <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(snapPx(p.x), snapPx(p.y), p.size, p.size);
    ctx.restore();
  }

  if (screenFlashAlpha > 0) {
    ctx.fillStyle = `rgba(${screenFlashColor}, ${screenFlashAlpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fadeStep = (0.65 / 1000) * dt;
    screenFlashAlpha = Math.max(0, screenFlashAlpha - fadeStep);
  }
}

function getCharacterBaseColor(char) {
  if (!isLevelSelectBgActive && spamRushTimer > 0) return '#facc15';
  if (isLevelSelectBgActive || currentMode === 'MEDIUM' || currentMode === 'HARD') {
    if (UNSHIFTED_SYMBOLS.includes(char)) return '#fb923c';
    if (/^[0-9]$/.test(char)) return '#c084fc';
    if (/^[a-z]$/.test(char)) return '#34d399';
  }
  return '#38bdf8';
}

// Secret Cave Art & Animation
const CAVE_PX = 12;
function snapCave(val) {
  return Math.round(val / CAVE_PX) * CAVE_PX;
}

let caveAnimTimer = 0;
let caveAnimFrame = 0;
let lavaCharSpawnTimer = 0;

const LAVA_WAVE_PATTERN = [
  [0, -1, -2, -1, 0, 1, 2, 1, 0, -1],
  [0, 1, 2, 1, 0, -1, -2, -1, 0, 1]
];

function getLavaSurfaceY(x, frame) {
  const baseY = snapCave(canvas.height * 0.76);
  const tileCol = Math.floor(x / CAVE_PX);
  const pattern = LAVA_WAVE_PATTERN[frame];
  const idx = ((tileCol % pattern.length) + pattern.length) % pattern.length;
  return baseY + pattern[idx] * CAVE_PX;
}

function spawnRisingLavaCharacter(randomHeight = false) {
  const baseY = snapCave(canvas.height * 0.76);
  const char = HARD_CHAR_POOL[Math.floor(Math.random() * HARD_CHAR_POOL.length)];
  const padding = 64;
  const x = snapPx(padding + Math.random() * Math.max(80, canvas.width - padding * 2));

  const startY = randomHeight
    ? snapPx(90 + Math.random() * Math.max(120, baseY - 110))
    : snapPx(baseY + CAVE_PX);

  lavaChars.push({
    char,
    x,
    y: startY,
    vy: 0.7 + Math.random() * 0.8,
    swayPhase: Math.random() * Math.PI * 2,
    swaySpeed: 0.03 + Math.random() * 0.025,
    alpha: 1
  });
}

function enterSecretCave() {
  isSecretCaveActive = true;
  lavaChars = [];
  caveEmbers = [];
  caveAnimTimer = 0;
  caveAnimFrame = 0;
  lavaCharSpawnTimer = 0;

  for (let i = 0; i < 15; i++) {
    spawnRisingLavaCharacter(true);
  }
}

function drawRaggedMossyWallHole(centerX, centerY, frame) {
  const cx = snapCave(centerX);
  const cy = snapCave(centerY);

  const holeRows = [
    [-7, -4, -1],
    [-7, 3, 5],
    [-6, -5, 6],
    [-5, -7, 6],
    [-4, -8, 8],
    [-3, -9, 9],
    [-2, -13, 13],
    [-1, -15, 15],
    [0, -16, 15],
    [1, -16, 14],
    [2, -15, 11],
    [3, -12, 8],
    [4, -6, 6]
  ];

  ctx.fillStyle = '#b5b8bd';
  holeRows.forEach(([rOff, lCol, rCol]) => {
    const ry = cy + rOff * CAVE_PX;
    const lx = cx + lCol * CAVE_PX;
    const rw = (rCol - lCol) * CAVE_PX;
    ctx.fillRect(lx, ry, rw, CAVE_PX);
  });

  ctx.fillStyle = '#8e9299';
  holeRows.forEach(([rOff, lCol, rCol]) => {
    const ry = cy + rOff * CAVE_PX;
    const rx = cx + (rCol - 1) * CAVE_PX;
    ctx.fillRect(rx, ry, CAVE_PX, CAVE_PX);
  });

  const mossBlocks = [
    [-8, -4, 3, 1],
    [-7, -5, 2, 1],
    [-8, 3, 2, 1],
    [-7, 2, 4, 1],
    [-6, 5, 3, 1],
    [-5, -8, 3, 1],
    [-4, -9, 2, 1],
    [-4, 7, 2, 1],
    [-3, -13, 4, 1],
    [-2, -15, 3, 1],
    [-1, -16, 2, 1],
    [-3, 10, 4, 1],
    [-2, 13, 3, 1],
    [-1, 14, 2, 1]
  ];

  mossBlocks.forEach(([rOff, cOff, wCols, hRows]) => {
    const mx = cx + cOff * CAVE_PX;
    const my = cy + rOff * CAVE_PX;
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(mx, my, wCols * CAVE_PX, hRows * CAVE_PX);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(mx, my, Math.max(CAVE_PX, (wCols - 1) * CAVE_PX), Math.round(CAVE_PX * 0.5));
  });

  const fireBlocks = [
    { c: -12, r: 2, h: 3 },
    { c: -11, r: 2, h: 4 },
    { c: -10, r: 3, h: 2 },
    { c: -5, r: 4, h: 2 },
    { c: -4, r: 4, h: 2 },
    { c: -2, r: 4, h: 2 },
    { c: 0, r: 4, h: 2 },
    { c: 2, r: 4, h: 2 },
    { c: 4, r: 4, h: 1 },
    { c: 9, r: 2, h: 2 },
    { c: 11, r: 1, h: 2 },
    { c: 12, r: 1, h: 3 }
  ];

  fireBlocks.forEach((fb, idx) => {
    const fx = cx + fb.c * CAVE_PX;
    const fy = cy + fb.r * CAVE_PX;
    const flickerH = ((idx + frame) % 2 === 0 ? fb.h : Math.max(1, fb.h - 1)) * CAVE_PX;

    ctx.fillStyle = '#ea580c';
    ctx.fillRect(fx, fy, CAVE_PX, flickerH);

    if ((idx + frame) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(fx, fy, CAVE_PX, Math.round(CAVE_PX * 0.5));
    }
  });
}

function drawOrangeLavaPool(frame) {
  for (let x = 0; x < canvas.width + CAVE_PX; x += CAVE_PX) {
    const topY = getLavaSurfaceY(x, frame);
    const fillH = canvas.height - topY;

    ctx.fillStyle = '#facc15';
    ctx.fillRect(x, topY, CAVE_PX, CAVE_PX);

    ctx.fillStyle = '#f97316';
    ctx.fillRect(x, topY + CAVE_PX, CAVE_PX, Math.max(0, fillH - CAVE_PX));
  }
}

function updateAndDrawRisingLavaChars(dt, frameScale) {
  lavaCharSpawnTimer += dt;
  if (lavaCharSpawnTimer >= 440) {
    lavaCharSpawnTimer = 0;
    if (lavaChars.length < 20) {
      spawnRisingLavaCharacter(false);
    }
  }

  ctx.font = '24px "Press Start 2P", monospace';
  ctx.textAlign = 'center';

  for (let i = lavaChars.length - 1; i >= 0; i--) {
    const lc = lavaChars[i];
    lc.y -= lc.vy * frameScale;
    lc.swayPhase += lc.swaySpeed * frameScale;
    const drawX = snapPx(lc.x + Math.sin(lc.swayPhase) * 14);
    const drawY = snapPx(lc.y);

    if (lc.y < 120) {
      lc.alpha = Math.max(0, (lc.y - 45) / 75);
    }

    if (lc.y <= 45 || lc.alpha <= 0) {
      lavaChars.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = lc.alpha;

    ctx.fillStyle = '#18181b';
    ctx.fillText(lc.char, drawX + 3, drawY + 3);

    ctx.fillStyle = '#fef08a';
    ctx.fillText(lc.char, drawX, drawY);
    ctx.restore();
  }
}

function drawSecretCave(dt) {
  const frameScale = dt / 16.667;

  caveAnimTimer += dt;
  if (caveAnimTimer >= 420) {
    caveAnimTimer = 0;
    caveAnimFrame = caveAnimFrame === 0 ? 1 : 0;
  }

  ctx.fillStyle = '#3a3a3d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const stalactiteSpacing = CAVE_PX * 14;
  for (let x = CAVE_PX * 4; x < canvas.width; x += stalactiteSpacing) {
    const hash = Math.abs(Math.sin(x * 0.023));
    const totalH = snapCave(CAVE_PX * 8 + hash * CAVE_PX * 6);

    ctx.fillStyle = '#783f22';
    ctx.fillRect(x, 0, CAVE_PX * 2, Math.round(totalH * 0.45));
    ctx.fillRect(x + 4, Math.round(totalH * 0.45), CAVE_PX, Math.round(totalH * 0.35));
    ctx.fillRect(x + 8, Math.round(totalH * 0.80), Math.round(CAVE_PX * 0.5), Math.round(totalH * 0.20));
  }

  drawRaggedMossyWallHole(canvas.width / 2, canvas.height * 0.44, caveAnimFrame);
  updateAndDrawRisingLavaChars(dt, frameScale);
  drawOrangeLavaPool(caveAnimFrame);
}

// Main Animation Loop
function gameLoop(timestamp) {
  if (!isPlaying && !isLevelSelectBgActive) return;

  const dt = Math.min(timestamp - lastTime, 50);
  lastTime = timestamp;
  const frameScale = dt / 16.667;

  if (isSecretCaveActive) {
    spawnTimer += dt;
    if (spawnTimer >= nextSpawnDelay) {
      spawnLetter();
      spawnTimer = 0;
      nextSpawnDelay = getRandomSpawnDelay();
    }

    const mult = getSpeedMultiplier();
    const currentSlowDrift = BASE_CONFIG.slowDriftSpeed * mult;
    const currentBrakeDecel = BASE_CONFIG.brakeDecel * mult;
    const currentPauseDuration = Math.max(300, BASE_CONFIG.pauseDuration / mult);
    const currentGravity = BASE_CONFIG.gravity * mult;
    const pauseY = getPauseStartY();

    for (let i = letters.length - 1; i >= 0; i--) {
      const item = letters[i];
      if (item.phase === 'entry') {
        item.vy -= currentBrakeDecel * frameScale;
        if (item.vy <= currentSlowDrift) {
          item.vy = currentSlowDrift;
          item.phase = 'drift';
        }
        item.y += item.vy * frameScale;
      } else if (item.phase === 'drift') {
        item.y += currentSlowDrift * frameScale;
        if (item.y >= pauseY) {
          item.phase = 'pause';
          item.pauseTimer = 0;
        }
      } else if (item.phase === 'pause') {
        item.pauseTimer += dt;
        if (item.pauseTimer >= currentPauseDuration) {
          item.phase = 'gravity';
          item.vy = 0.375 * mult;
        }
      } else if (item.phase === 'gravity') {
        item.vy += currentGravity * frameScale;
        item.y += item.vy * frameScale;
      }
      if (item.y >= canvas.height - 20) {
        letters.splice(i, 1);
      }
    }

    for (let i = powerupOrbs.length - 1; i >= 0; i--) {
      const orb = powerupOrbs[i];
      orb.y += BASE_CONFIG.orbFloatSpeed * frameScale;
      if (orb.y > canvas.height + 32) {
        if (orb === activeElmoOrb) {
          activeElmoOrb = null;
          elmoPassphraseReady = false;
          elmoInputBuffer = '';
        }
        powerupOrbs.splice(i, 1);
      }
    }

    drawSecretCave(dt);
    requestAnimationFrame(gameLoop);
    return;
  }

  if (!isLevelSelectBgActive) {
    if (freezeTimer > 0) {
      freezeTimer = Math.max(0, freezeTimer - dt);
    }
    if (spamRushTimer > 0) {
      spamRushTimer = Math.max(0, spamRushTimer - dt);
    }

    if (kaboomQueueActive) {
      if (letters.length === 0) {
        kaboomQueueActive = false;
      } else {
        kaboomStepTimer += dt;
        if (kaboomStepTimer >= 95) {
          kaboomStepTimer = 0;
          let lowestIdx = 0;
          for (let k = 1; k < letters.length; k++) {
            if (letters[k].y > letters[lowestIdx].y) {
              lowestIdx = k;
            }
          }
          const victim = letters[lowestIdx];
          triggerGDExplosion(victim.x, victim.y, false, false);
          letters.splice(lowestIdx, 1);
          score += 10;

          const newTier = Math.floor(score / 100) + 1;
          if (newTier > speedTier) {
            triggerLevelUp();
          } else {
            saveRecords(score, speedTier);
          }
        }
      }
    }
  }

  const isFrozen = !isLevelSelectBgActive && freezeTimer > 0;

  if (!isFrozen && !kaboomQueueActive) {
    spawnTimer += dt;
    if (spawnTimer >= nextSpawnDelay) {
      spawnLetter();
      spawnTimer = 0;
      nextSpawnDelay = getRandomSpawnDelay();
    }
  }

  drawPixelBackground();
  drawPowerupOrbs(dt);

  const mult = getSpeedMultiplier();
  const currentSlowDrift = BASE_CONFIG.slowDriftSpeed * mult;
  const currentBrakeDecel = BASE_CONFIG.brakeDecel * mult;
  const currentPauseDuration = Math.max(300, BASE_CONFIG.pauseDuration / mult);
  const currentGravity = BASE_CONFIG.gravity * mult;
  const pauseY = getPauseStartY();

  ctx.font = '48px "Press Start 2P", monospace';
  ctx.textAlign = 'center';

  for (let i = letters.length - 1; i >= 0; i--) {
    const item = letters[i];

    if (!isFrozen) {
      if (item.phase === 'entry') {
        item.vy -= currentBrakeDecel * frameScale;
        if (item.vy <= currentSlowDrift) {
          item.vy = currentSlowDrift;
          item.phase = 'drift';
        }
        item.y += item.vy * frameScale;
      } else if (item.phase === 'drift') {
        item.y += currentSlowDrift * frameScale;
        if (item.y >= pauseY) {
          item.phase = 'pause';
          item.pauseTimer = 0;
        }
      } else if (item.phase === 'pause') {
        item.pauseTimer += dt;
        if (item.pauseTimer >= currentPauseDuration) {
          item.phase = 'gravity';
          item.vy = 0.375 * mult;
        }
      } else if (item.phase === 'gravity') {
        item.vy += currentGravity * frameScale;
        item.y += item.vy * frameScale;
      }
    }

    let letterColor = isFrozen ? '#bae6fd' : getCharacterBaseColor(item.char);
    if (!isFrozen && item.phase === 'pause') {
      const quarter = currentPauseDuration / 4;
      const flashStep = Math.floor(item.pauseTimer / quarter);
      if (flashStep === 0 || flashStep === 2) {
        letterColor = '#ef4444';
      }
    }

    const drawX = Math.round(item.x);
    const drawY = Math.round(item.y);

    ctx.fillStyle = '#090d16';
    ctx.fillText(item.char, drawX + 4, drawY + 4);

    ctx.fillStyle = letterColor;
    ctx.fillText(item.char, drawX, drawY);

    if (item.y >= canvas.height - 20) {
      letters.splice(i, 1);

      if (isLevelSelectBgActive) {
        shockwaves.push({
          x: snapPx(item.x),
          y: snapPx(canvas.height - 40),
          size: 16,
          maxSize: 90,
          alpha: 0.7,
          color: '239, 68, 68'
        });
      } else if (adminMode) {
        triggerGDExplosion(item.x, canvas.height - 20, false, true);
      } else {
        triggerGDExplosion(item.x, canvas.height - 20, true, false);
        lives -= 1;

        if (lives <= 0) {
          triggerGameOver();
          return;
        }
      }
    }
  }

  updateAndDrawEffects(dt);

  if (!isLevelSelectBgActive) {
    drawBanners(dt);
    drawHUD();
  }

  requestAnimationFrame(gameLoop);
}

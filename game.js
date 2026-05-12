// =============================================
//  KO OLINA CHAOS! — Episode 2
//  Starring Amelia the Owl
// =============================================

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// =============================================
//  ROOMS — 3×2 grid
//
//  [0 Beach Shore] --right-> [1 Resort Pool] --right-> [2 Ko Olina Lobby]
//       |down                      |down                      |down
//  [3 Tidal Pools] --right-> [4 Snack Shack] --right-> [5 Luau Stage]
//
// shade: relative coords for the hide-in-shade zone
// =============================================
const ROOMS = [
  {
    name: '🏖️ Beach Shore',
    bg: '#87CEEB', floor: '#F4D03F', walls: '#1A5276',
    furniture: [
      { x: 0.04, y: 0.08, w: 0.12, h: 0.48, color: '#5D4037', label: '🌴' },
      { x: 0.60, y: 0.12, w: 0.22, h: 0.13, color: '#E74C3C', label: '⛱️' },
      { x: 0.33, y: 0.58, w: 0.24, h: 0.13, color: '#F39C12', label: '🪑' },
    ],
    exits: { right: 1, down: 3 },
    shade: { x: 0.70, y: 0.48, r: 0.08 }
  },
  {
    name: '🏊 Resort Pool',
    bg: '#ADE8F4', floor: '#48CAE4', walls: '#0096C7',
    furniture: [
      { x: 0.08, y: 0.28, w: 0.32, h: 0.20, color: '#0077B6', label: '🏊' },
      { x: 0.62, y: 0.08, w: 0.24, h: 0.16, color: '#FFD166', label: '🛖' },
      { x: 0.18, y: 0.62, w: 0.20, h: 0.12, color: '#F06292', label: '🪑' },
    ],
    exits: { left: 0, right: 2, down: 4 },
    shade: { x: 0.72, y: 0.22, r: 0.08 }
  },
  {
    name: '🏨 Ko Olina Lobby',
    bg: '#EFEBE9', floor: '#D7CCC8', walls: '#5D4037',
    furniture: [
      { x: 0.04, y: 0.18, w: 0.22, h: 0.32, color: '#795548', label: '🛋️' },
      { x: 0.65, y: 0.08, w: 0.14, h: 0.38, color: '#A1887F', label: '🌺' },
      { x: 0.32, y: 0.58, w: 0.24, h: 0.14, color: '#8D6E63', label: '🎋' },
    ],
    exits: { left: 1, down: 5 },
    shade: { x: 0.50, y: 0.35, r: 0.08 }
  },
  {
    name: '🐚 Tidal Pools',
    bg: '#4DB6AC', floor: '#26A69A', walls: '#00695C',
    furniture: [
      { x: 0.04, y: 0.12, w: 0.26, h: 0.26, color: '#37474F', label: '🪨' },
      { x: 0.60, y: 0.38, w: 0.22, h: 0.20, color: '#00838F', label: '🐠' },
      { x: 0.22, y: 0.62, w: 0.20, h: 0.14, color: '#558B2F', label: '🌿' },
    ],
    exits: { up: 0, right: 4 },
    shade: { x: 0.14, y: 0.54, r: 0.08 }
  },
  {
    name: '🍧 Snack Shack',
    bg: '#FFCC80', floor: '#FFA726', walls: '#E65100',
    furniture: [
      { x: 0.04, y: 0.08, w: 0.32, h: 0.22, color: '#BF360C', label: '🍧' },
      { x: 0.60, y: 0.32, w: 0.24, h: 0.24, color: '#795548', label: '🪑' },
      { x: 0.28, y: 0.62, w: 0.22, h: 0.14, color: '#FF7043', label: '🍍' },
    ],
    exits: { left: 3, right: 5, up: 1 },
    shade: { x: 0.18, y: 0.25, r: 0.08 }
  },
  {
    name: '🎭 Luau Stage',
    bg: '#4A148C', floor: '#6A1B9A', walls: '#7B1FA2',
    furniture: [
      { x: 0.04, y: 0.12, w: 0.10, h: 0.44, color: '#F57F17', label: '🔥' },
      { x: 0.82, y: 0.12, w: 0.10, h: 0.44, color: '#F57F17', label: '🔥' },
      { x: 0.28, y: 0.38, w: 0.40, h: 0.22, color: '#4E342E', label: '🎸' },
    ],
    exits: { left: 4, up: 2 },
    shade: { x: 0.50, y: 0.68, r: 0.08 }
  }
];

// =============================================
//  GAME STATE
// =============================================
let state = 'title';
let roomIndex = 0;
let player, mom, dad;
let survivedSeconds = 0;
let survivalTimer = null;
let lives = 4;
let catchCooldown = false;

// Hide mechanic
const HIDE_DURATION = 3200;
const HIDE_COOLDOWN = 9000;
let hideActive = false;
let hideEndTime = 0;
let hideCooldownUntil = 0;
let nearShade = false;  // used for button visibility

// Chaser wander angles (for confused state while hiding)
let momWander = 0;
let dadWander = Math.PI;

const PLAYER_SPEED = 3.5;
const MOM_BASE_SPEED = 1.5;
const DAD_BASE_SPEED = 1.2;

const keys = { up: false, down: false, left: false, right: false };

// =============================================
//  CANVAS SIZING
// =============================================
function resize() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// =============================================
//  ENTITY FACTORIES
// =============================================
function makePlayer() {
  return { x: canvas.width * 0.5, y: canvas.height * 0.5, r: 18 };
}

function makeMom() {
  return { x: 30, y: 30, r: 20,
           speed: MOM_BASE_SPEED + survivedSeconds * 0.012 };
}

function makeDad() {
  return { x: canvas.width - 30, y: canvas.height - 30, r: 20,
           speed: DAD_BASE_SPEED + survivedSeconds * 0.010 };
}

// =============================================
//  COLLISION
// =============================================
function getRoomFurniture() {
  const room = ROOMS[roomIndex];
  const W = canvas.width, H = canvas.height;
  return room.furniture.map(f => ({
    x: f.x * W,
    y: f.y * H + 50,
    w: f.w * W,
    h: f.h * (H - 50),
    label: f.label
  }));
}

function circleRect(cx, cy, cr, rx, ry, rw, rh) {
  const nearX = Math.max(rx, Math.min(cx, rx + rw));
  const nearY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearX, dy = cy - nearY;
  return dx * dx + dy * dy < cr * cr;
}

function clampToRoom(entity, newX, newY) {
  const margin = entity.r;
  const W = canvas.width, H = canvas.height;
  newX = Math.max(margin, Math.min(W - margin, newX));
  newY = Math.max(50 + margin, Math.min(H - margin, newY));

  for (const f of getRoomFurniture()) {
    if (circleRect(newX, newY, entity.r, f.x, f.y, f.w, f.h)) {
      const overlapLeft  = (newX + entity.r) - f.x;
      const overlapRight = (f.x + f.w) - (newX - entity.r);
      const overlapTop   = (newY + entity.r) - f.y;
      const overlapBot   = (f.y + f.h) - (newY - entity.r);
      const minH = Math.min(overlapLeft, overlapRight);
      const minV = Math.min(overlapTop, overlapBot);
      if (minH < minV) {
        newX = overlapLeft < overlapRight
          ? f.x - entity.r
          : f.x + f.w + entity.r;
      } else {
        newY = overlapTop < overlapBot
          ? f.y - entity.r
          : f.y + f.h + entity.r;
      }
    }
  }
  return { x: newX, y: newY };
}

// =============================================
//  ROOM TRANSITION
// =============================================
function checkRoomTransition() {
  const W = canvas.width, H = canvas.height;
  const room = ROOMS[roomIndex];
  const edge = 12;
  let next = null, nx, ny;

  if (player.x < edge && room.exits.left  !== undefined) { next = room.exits.left;  nx = W - 40;       ny = player.y; }
  if (player.x > W - edge && room.exits.right !== undefined) { next = room.exits.right; nx = 40;            ny = player.y; }
  if (player.y < 50 + edge && room.exits.up  !== undefined) { next = room.exits.up;   nx = player.x;     ny = H - 40; }
  if (player.y > H - edge && room.exits.down !== undefined) { next = room.exits.down; nx = player.x;     ny = 50 + 40; }

  if (next !== null) {
    roomIndex = next;
    player.x = nx; player.y = ny;
    SFX.playRoomTransition();
    // Reset hide state on room change
    if (hideActive) {
      hideActive = false;
      SFX.playHideEnd();
    }
    mom = makeMom();
    mom.speed = MOM_BASE_SPEED + survivedSeconds * 0.013;
    dad = makeDad();
    dad.speed = DAD_BASE_SPEED + survivedSeconds * 0.011;
  }
}

// =============================================
//  HIDE MECHANIC
// =============================================
function getShadeCenter() {
  const room = ROOMS[roomIndex];
  const W = canvas.width, H = canvas.height;
  const minDim = Math.min(W, H);
  return {
    x: room.shade.x * W,
    y: room.shade.y * (H - 50) + 50,
    r: room.shade.r * minDim
  };
}

function activateHide() {
  const now = Date.now();
  if (hideActive || now < hideCooldownUntil) return;
  const s = getShadeCenter();
  const dist = Math.hypot(player.x - s.x, player.y - s.y);
  if (dist > s.r * 2.2) return;  // must be near shade zone

  hideActive = true;
  hideEndTime = now + HIDE_DURATION;
  hideCooldownUntil = hideEndTime + HIDE_COOLDOWN;
  SFX.playHide();
}

function tickHide() {
  if (!hideActive) return;
  const now = Date.now();
  if (now >= hideEndTime) {
    hideActive = false;
    SFX.playHideEnd();
  }
}

function updateHideUI() {
  const now = Date.now();
  const hudEl = document.getElementById('hud-hide');
  const btn   = document.getElementById('btn-hide');
  const s     = getShadeCenter();
  const dist  = Math.hypot(player.x - s.x, player.y - s.y);
  nearShade   = dist < s.r * 2.5;

  if (hideActive) {
    const rem = Math.ceil((hideEndTime - now) / 1000);
    hudEl.textContent = `🌴 ${rem}s`;
    hudEl.className = 'hiding';
    btn.textContent = `🌴\n${rem}s`;
    btn.className = 'hide-btn visible hiding';
  } else if (now < hideCooldownUntil) {
    const cd = Math.ceil((hideCooldownUntil - now) / 1000);
    hudEl.textContent = `🌴 ${cd}s`;
    hudEl.className = 'cooldown';
    if (nearShade) {
      btn.textContent = `🌴\n${cd}s`;
      btn.className = 'hide-btn visible cooldown';
    } else {
      btn.className = 'hide-btn';
    }
  } else {
    hudEl.textContent = '🌴 READY';
    hudEl.className = 'ready';
    if (nearShade) {
      btn.textContent = '🌴\nHIDE';
      btn.className = 'hide-btn visible ready';
    } else {
      btn.className = 'hide-btn';
    }
  }
}

// =============================================
//  DRAWING — ROOM
// =============================================
function drawRoom() {
  const room = ROOMS[roomIndex];
  const W = canvas.width, H = canvas.height;

  ctx.fillStyle = room.floor;
  ctx.fillRect(0, 50, W, H - 50);

  ctx.fillStyle = room.walls;
  ctx.fillRect(0, 50, W, 30);

  // Exit indicators
  const exits = room.exits;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  if (exits.left  !== undefined) ctx.fillRect(0, H * 0.35, 10, H * 0.30);
  if (exits.right !== undefined) ctx.fillRect(W - 10, H * 0.35, 10, H * 0.30);
  if (exits.up    !== undefined) ctx.fillRect(W * 0.35, 50, W * 0.30, 10);
  if (exits.down  !== undefined) ctx.fillRect(W * 0.35, H - 10, W * 0.30, 10);

  // Furniture
  const furn = getRoomFurniture();
  furn.forEach((f, i) => {
    const src = room.furniture[i];
    ctx.fillStyle = src.color;
    ctx.beginPath();
    ctx.roundRect(f.x, f.y, f.w, f.h, 8);
    ctx.fill();
    const fs = Math.min(f.w, f.h) * 0.52;
    ctx.font = `${fs}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(src.label, f.x + f.w / 2, f.y + f.h / 2);
  });
}

// =============================================
//  DRAWING — SHADE ZONE
// =============================================
function drawShadeZone() {
  const s = getShadeCenter();
  const now = Date.now();
  const onCooldown = now < hideCooldownUntil && !hideActive;

  ctx.save();
  if (hideActive) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.007);
    ctx.fillStyle   = `rgba(255, 220, 50, ${0.28 + pulse * 0.18})`;
    ctx.strokeStyle = `rgba(255, 220, 50, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth   = 3;
  } else if (onCooldown) {
    ctx.fillStyle   = 'rgba(120,120,120,0.15)';
    ctx.strokeStyle = 'rgba(160,160,160,0.3)';
    ctx.lineWidth   = 1.5;
  } else if (nearShade) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
    ctx.fillStyle   = `rgba(40, 200, 90, ${0.18 + pulse * 0.18})`;
    ctx.strokeStyle = `rgba(40, 200, 90, ${0.55 + pulse * 0.45})`;
    ctx.lineWidth   = 2.5;
  } else {
    ctx.fillStyle   = 'rgba(50,100,50,0.10)';
    ctx.strokeStyle = 'rgba(80,140,80,0.22)';
    ctx.lineWidth   = 1.5;
  }

  ctx.beginPath();
  ctx.ellipse(s.x, s.y, s.r * 1.6, s.r * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Palm-tree shadow lines when not hiding
  if (!hideActive && !onCooldown) {
    ctx.strokeStyle = 'rgba(80,60,20,0.12)';
    ctx.lineWidth   = 4;
    for (let i = 0; i < 4; i++) {
      const angle = -0.5 + i * 0.35;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - s.r * 0.5);
      ctx.lineTo(s.x + Math.cos(angle) * s.r * 1.3,
                 s.y + Math.sin(angle) * s.r * 0.6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// =============================================
//  DRAWING — OWL (Amelia)
// =============================================
function drawOwl(x, y, r, hiding) {
  ctx.save();
  if (hiding) ctx.globalAlpha = 0.38;

  // Body
  ctx.fillStyle = '#c8a96e';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.2, r * 0.85, r, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly
  ctx.fillStyle = '#f0d9a0';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.4, r * 0.5, r * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wings
  ctx.fillStyle = '#a07840';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.85, y + r * 0.2, r * 0.38, r * 0.55, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.85, y + r * 0.2, r * 0.38, r * 0.55, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#c8a96e';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.55, r * 0.7, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ear tufts
  ctx.fillStyle = '#a07840';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.4, y - r * 1.1);
  ctx.lineTo(x - r * 0.55, y - r * 1.45);
  ctx.lineTo(x - r * 0.15, y - r * 1.1);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.15, y - r * 1.1);
  ctx.lineTo(x + r * 0.55, y - r * 1.45);
  ctx.lineTo(x + r * 0.4, y - r * 1.1);
  ctx.fill();

  // Eyes
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.6, r * 0.22, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.28, y - r * 0.6, r * 0.22, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2000';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.6, r * 0.12, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.28, y - r * 0.6, r * 0.12, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'white';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.24, y - r * 0.64, r * 0.04, r * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.32, y - r * 0.64, r * 0.04, r * 0.04, 0, 0, Math.PI * 2);
  ctx.fill();

  // Beak
  ctx.fillStyle = '#e8a020';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.42);
  ctx.lineTo(x - r * 0.1, y - r * 0.28);
  ctx.lineTo(x + r * 0.1, y - r * 0.28);
  ctx.fill();

  // "Hiding" sparkle ring
  if (hiding) {
    ctx.globalAlpha = 0.7;
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.01);
    ctx.strokeStyle = `rgba(255,220,50,${0.6 + pulse * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1.2 + pulse * 0.2), r * (1.2 + pulse * 0.2), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// =============================================
//  DRAWING — MOM
// =============================================
function drawMom(x, y, r, confused) {
  // Body
  ctx.fillStyle = '#e07070';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 0.75, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms
  ctx.strokeStyle = '#c05050';
  ctx.lineWidth = r * 0.25;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.7, y);
  ctx.lineTo(x - r * 1.2, y + r * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.7, y);
  ctx.lineTo(x + r * 1.2, y + r * 0.5);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#f5c5a0';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.65, r * 0.55, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#5c3a1e';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.9, r * 0.55, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.42, y - r * 0.7, r * 0.22, r * 0.4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.42, y - r * 0.7, r * 0.22, r * 0.4, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = '#3a2000';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.2, y - r * 0.65, r * 0.08, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.2, y - r * 0.65, r * 0.08, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#9b4444';
  ctx.lineWidth = r * 0.07;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.15, y - r * 0.44);
  ctx.lineTo(x + r * 0.15, y - r * 0.44);
  ctx.stroke();

  // Sunscreen bottle in hand
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x + r * 1.1, y + r * 0.25, r * 0.16, r * 0.35);
  ctx.fillStyle = '#E74C3C';
  ctx.fillRect(x + r * 1.1, y + r * 0.18, r * 0.16, r * 0.1);

  // Speech bubble
  const bx = x + r * 0.6, by = y - r * 1.6;
  const bw = confused ? 70 : 100, bh = 26;
  ctx.fillStyle = 'white';
  ctx.strokeStyle = '#c05050';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 7);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + 10, by + bh);
  ctx.lineTo(x + r * 0.25, by + bh + 10);
  ctx.lineTo(bx + 22, by + bh);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c05050';
  ctx.font = `bold ${r * 0.42}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(confused ? '🤔 Amelia?' : '🧴 SUNSCREEN!', bx + bw / 2, by + bh / 2);
}

// =============================================
//  DRAWING — DAD (Hawaiian shirt, sunglasses)
// =============================================
function drawDad(x, y, r, confused) {
  // Body — orange Hawaiian shirt
  ctx.fillStyle = '#F4900C';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 0.75, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hawaiian shirt stripes
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 0.75, r * 0.9, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#27AE60';
  ctx.lineWidth = r * 0.12;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * r * 0.4, y - r * 0.4);
    ctx.lineTo(x + i * r * 0.4, y + r * 1.3);
    ctx.stroke();
  }
  ctx.restore();

  // Arms
  ctx.strokeStyle = '#D4AC0D';
  ctx.lineWidth = r * 0.25;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.7, y);
  ctx.lineTo(x - r * 1.2, y + r * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + r * 0.7, y);
  ctx.lineTo(x + r * 1.2, y + r * 0.35);
  ctx.stroke();

  // Sunscreen bottle in right hand
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x + r * 1.1, y + r * 0.22, r * 0.16, r * 0.34);
  ctx.fillStyle = '#3498DB';
  ctx.fillRect(x + r * 1.1, y + r * 0.16, r * 0.16, r * 0.1);

  // Head
  ctx.fillStyle = '#F0C080';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.65, r * 0.55, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // Baseball cap brim
  ctx.fillStyle = '#1A6FA0';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.45, y - r * 0.73, r * 0.42, r * 0.11, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Cap dome
  ctx.fillStyle = '#1E8BC3';
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.9, r * 0.58, r * 0.26, 0, Math.PI, 0);
  ctx.fill();

  // Sunglasses
  ctx.fillStyle = 'rgba(10,10,40,0.7)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.21, y - r * 0.65, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + r * 0.21, y - r * 0.65, r * 0.16, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,60,80,0.9)';
  ctx.lineWidth = r * 0.04;
  ctx.beginPath();
  ctx.moveTo(x - r * 0.05, y - r * 0.65);
  ctx.lineTo(x + r * 0.05, y - r * 0.65);
  ctx.stroke();

  // Speech bubble (left side)
  const bx = x - r * 1.85, by = y - r * 1.6;
  const bw = confused ? 70 : 100, bh = 26;
  ctx.fillStyle = 'white';
  ctx.strokeStyle = '#D4AC0D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 7);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + bw - 10, by + bh);
  ctx.lineTo(x - r * 0.3, by + bh + 10);
  ctx.lineTo(bx + bw - 22, by + bh);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#D4AC0D';
  ctx.font = `bold ${r * 0.4}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(confused ? '🤔 Amelia??' : '🧴 NO RUNNING!', bx + bw / 2, by + bh / 2);
}

// =============================================
//  HUD
// =============================================
function drawHUD() {
  document.getElementById('hud-time').textContent = `⏱ ${survivedSeconds}s`;
  document.getElementById('hud-room').textContent  = ROOMS[roomIndex].name;
  document.getElementById('hud-lives').textContent = '🦉'.repeat(lives);
  updateHideUI();
}

// =============================================
//  GAME LOOP
// =============================================
let lastTime = 0;
function gameLoop(ts) {
  if (state !== 'playing') return;
  const dt = Math.min((ts - lastTime) / 16.67, 3);
  lastTime = ts;

  // Move player
  let dx = 0, dy = 0;
  if (keys.up)    dy -= PLAYER_SPEED * dt;
  if (keys.down)  dy += PLAYER_SPEED * dt;
  if (keys.left)  dx -= PLAYER_SPEED * dt;
  if (keys.right) dx += PLAYER_SPEED * dt;
  if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }
  if (dx !== 0 || dy !== 0) SFX.playFootstep();

  const np = clampToRoom(player, player.x + dx, player.y + dy);
  player.x = np.x; player.y = np.y;

  // Tick hide
  tickHide();

  // Move chasers
  const momSpd = (MOM_BASE_SPEED + survivedSeconds * 0.013) * dt;
  const dadSpd = (DAD_BASE_SPEED + survivedSeconds * 0.011) * dt;

  if (hideActive) {
    // Chasers wander aimlessly
    momWander += (Math.random() - 0.5) * 0.35;
    dadWander += (Math.random() - 0.5) * 0.35;
    const nm = clampToRoom(mom, mom.x + Math.cos(momWander) * momSpd, mom.y + Math.sin(momWander) * momSpd);
    mom.x = nm.x; mom.y = nm.y;
    const nd = clampToRoom(dad, dad.x + Math.cos(dadWander) * dadSpd, dad.y + Math.sin(dadWander) * dadSpd);
    dad.x = nd.x; dad.y = nd.y;
  } else {
    const momAngle = Math.atan2(player.y - mom.y, player.x - mom.x);
    const wobM     = (Math.random() - 0.5) * 0.28;
    const nm = clampToRoom(mom, mom.x + Math.cos(momAngle + wobM) * momSpd, mom.y + Math.sin(momAngle + wobM) * momSpd);
    mom.x = nm.x; mom.y = nm.y;

    const dadAngle = Math.atan2(player.y - dad.y, player.x - dad.x);
    const wobD     = (Math.random() - 0.5) * 0.28;
    const nd = clampToRoom(dad, dad.x + Math.cos(dadAngle + wobD) * dadSpd, dad.y + Math.sin(dadAngle + wobD) * dadSpd);
    dad.x = nd.x; dad.y = nd.y;
  }

  // Check catch (skip if hiding or on cooldown)
  if (!catchCooldown && !hideActive) {
    const distMom = Math.hypot(player.x - mom.x, player.y - mom.y);
    const distDad = Math.hypot(player.x - dad.x, player.y - dad.y);
    if (distMom < player.r + mom.r || distDad < player.r + dad.r) {
      lives--;
      SFX.playCaught();
      if (lives <= 0) {
        startMinigame();
        return;
      }
      catchCooldown = true;
      player.x = canvas.width  * 0.5;
      player.y = canvas.height * 0.5;
      setTimeout(() => { catchCooldown = false; }, 1600);
    }
  }

  checkRoomTransition();

  // Draw everything
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoom();
  drawShadeZone();
  drawOwl(player.x, player.y, player.r, hideActive);
  drawMom(mom.x, mom.y, mom.r, hideActive);
  drawDad(dad.x, dad.y, dad.r, hideActive);
  drawHUD();

  requestAnimationFrame(gameLoop);
}

// =============================================
//  MINIGAME — Dodge the Sunscreen Blobs
// =============================================
let mgTimer = null;
let blobsDodged = 0;
let mgActive = false;

function startMinigame() {
  state = 'minigame';
  showScreen('screen-minigame');
  blobsDodged = 0;
  mgActive = true;
  document.getElementById('blob-count').textContent = '0';
  clearInterval(survivalTimer);

  let timeLeft = 12;
  document.getElementById('mg-timer').textContent = timeLeft;

  const area = document.getElementById('blob-area');
  area.innerHTML = '';

  const EMOJIS = ['🧴', '🌺', '🏖️', '🦉', '🌴', '🐚', '🍧', '🌊'];
  const BLOB_W = 58, BLOB_H = 46;

  function spawnBlob() {
    if (!mgActive) return;
    const b = document.createElement('div');
    b.className = 'blob';
    b.style.width  = BLOB_W + 'px';
    b.style.height = BLOB_H + 'px';
    const areaW = area.clientWidth || 320;
    b.style.left = Math.random() * (areaW - BLOB_W) + 'px';
    b.style.top  = '-60px';
    b.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
    b.addEventListener('pointerdown', () => {
      if (!mgActive) return;
      b.classList.add('splat');
      blobsDodged++;
      SFX.playBlobSplat();
      document.getElementById('blob-count').textContent = blobsDodged;
      setTimeout(() => b.remove(), 260);
    });
    area.appendChild(b);
    setTimeout(() => { if (b.parentNode) b.remove(); }, 2000);
  }

  const spawnInterval = setInterval(() => {
    if (!mgActive) { clearInterval(spawnInterval); return; }
    spawnBlob();
    if (Math.random() < 0.4) setTimeout(spawnBlob, 300);
  }, 480);
  for (let i = 0; i < 3; i++) setTimeout(spawnBlob, i * 130);

  mgTimer = setInterval(() => {
    timeLeft--;
    document.getElementById('mg-timer').textContent = timeLeft;
    if (timeLeft <= 0) {
      mgActive = false;
      clearInterval(mgTimer);
      clearInterval(spawnInterval);
      endGame();
    }
  }, 1000);
}

// =============================================
//  GAME OVER
// =============================================
function endGame() {
  state = 'gameover';
  SFX.stopBgMusic();
  SFX.playGameOver();
  showScreen('screen-gameover');

  const msgs = [
    `You ran free for ${survivedSeconds} seconds! Mom & Dad always win eventually. 🧴`,
    `${survivedSeconds} whole seconds before the sunscreen got you!`,
    `Amelia dodged Mom AND Dad for ${survivedSeconds} seconds! Impressive. 🦉`,
    `${survivedSeconds} seconds of sunscreen-free paradise! Until now. 🌴`,
  ];
  const tips = [
    `You dodged ${blobsDodged} sunscreen blobs in the shower! 🌊`,
    `${blobsDodged} blobs dodged! Amelia stayed mostly dry. 🧴`,
    `Amelia deflected ${blobsDodged} sunscreen blobs! SPF: 0 🦉`,
  ];

  document.getElementById('go-message').textContent = msgs[Math.floor(Math.random() * msgs.length)];
  document.getElementById('go-score').textContent   = tips[Math.floor(Math.random() * tips.length)];
}

// =============================================
//  START GAME
// =============================================
function startGame() {
  state       = 'playing';
  roomIndex   = 0;
  lives       = 4;
  survivedSeconds = 0;
  catchCooldown = false;
  hideActive  = false;
  hideEndTime = 0;
  hideCooldownUntil = 0;
  resize();
  player = makePlayer();
  mom    = makeMom();
  dad    = makeDad();
  showScreen('screen-game');
  canvas.style.display = 'block';
  SFX.stopBgMusic();
  SFX.playStart();
  setTimeout(() => SFX.startBgMusic(), 500);

  clearInterval(survivalTimer);
  survivalTimer = setInterval(() => { survivedSeconds++; }, 1000);

  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

// =============================================
//  INPUT — Keyboard
// =============================================
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp'    || e.key === 'w') keys.up    = true;
  if (e.key === 'ArrowDown'  || e.key === 's') keys.down  = true;
  if (e.key === 'ArrowLeft'  || e.key === 'a') keys.left  = true;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
  if (e.key === ' ' || e.key === 'h') { e.preventDefault(); activateHide(); }
});
document.addEventListener('keyup', e => {
  if (e.key === 'ArrowUp'    || e.key === 'w') keys.up    = false;
  if (e.key === 'ArrowDown'  || e.key === 's') keys.down  = false;
  if (e.key === 'ArrowLeft'  || e.key === 'a') keys.left  = false;
  if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
});

// =============================================
//  INPUT — D-Pad
// =============================================
function bindDpad(id, key) {
  const btn = document.getElementById(id);
  btn.addEventListener('pointerdown', e => { e.preventDefault(); keys[key] = true; });
  btn.addEventListener('pointerup',   e => { e.preventDefault(); keys[key] = false; });
  btn.addEventListener('pointerleave',e => { e.preventDefault(); keys[key] = false; });
}
bindDpad('btn-up',    'up');
bindDpad('btn-down',  'down');
bindDpad('btn-left',  'left');
bindDpad('btn-right', 'right');

document.getElementById('btn-hide').addEventListener('pointerdown', e => {
  e.preventDefault();
  activateHide();
});

// =============================================
//  BUTTON WIRING
// =============================================
document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-retry').addEventListener('click', startGame);

// =============================================
//  INIT
// =============================================
showScreen('screen-title');

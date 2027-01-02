'use strict';

// Game state and rules. Drawing is in draw.js, geometry in layout.js.

/** @type {'menu'|'play'|'win'} */
let state = 'menu';

/** The six places of the room, in the order of ROOMS[n].pieces. */
let spots = [];
/** The toy row at the top: what to find, and what has arrived. */
let row = [];

let roomIndex = 0;
let nextStart = Math.floor(Math.random() * ROOMS.length);
let modeId = 'cozy';
let roomNum = 0;       // rooms completed this run
let roomsTarget = 0;
let sessionFinds = 0;
let sessionToys = [];  // toy ids found this run, each once
let hintTimer = 0;
let hintDelay = HINT_AFTER;
let roomPhase = 0;
let winFlash = 0;
let celebrateT = -1;   // seconds since the last toy was found; -1 when not
let curtainT = 0;      // time left in the curtain opening on a new room

// Where things are. Set by setView().
let view = { scale: 1, px: 1 };
let insets = { top: 0, right: 0, bottom: 0, left: 0 };
let geo = roomLayout(390, 844, 3, 4);

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function currentMode() {
  return MODES[modeId] || MODES.cozy;
}

function currentRoom() {
  return ROOMS[roomIndex % ROOMS.length];
}

/** The seven pictures of a room. */
function roomArt(index) {
  const room = ROOMS[index % ROOMS.length];
  return ['room-' + room.id, ...room.pieces.map(p => room.id + '-' + p)];
}

// ---- Layout ----

function setView(vw, vh, cssInsets, dpr = 1) {
  const v = viewSize(vw, vh);
  W = v.W;
  H = v.H;
  view = { scale: v.scale, px: v.scale * dpr };
  const c = cssInsets || { top: 0, right: 0, bottom: 0, left: 0 };
  insets = { top: c.top / v.scale, right: c.right / v.scale, bottom: c.bottom / v.scale, left: c.left / v.scale };
  layoutScene();
}

/** Put the current room's furniture and toys where the screen has room. */
function layoutScene() {
  const toys = row.length || currentMode().toys;
  geo = roomLayout(W, H, toys, roomsTarget, insets, view.scale);
  const order = cellOrder(geo.cols);
  spots.forEach((s, i) => {
    const toy = s.toy ? s.toy.id : s.spare;
    Object.assign(s, fitSpot(geo.cells[order[i]], s.side, pieceAspect(s.name), toyAspect(toy), s.vary, pieceProfile(s.name)));
  });
}

// ---- Rooms ----

function layoutRoom() {
  const room = currentRoom();
  loadArt([...roomArt(roomIndex), ...roomArt(roomIndex + 1)]);
  const n = Math.min(currentMode().toys | 0, room.pieces.length);
  const toys = shuffle(TOYS).slice(0, n);
  const hiding = shuffle([0, 1, 2, 3, 4, 5]).slice(0, n);
  const between = (a, b) => a + Math.random() * (b - a);

  row = toys.map(toy => ({ toy, done: false }));
  spots = room.pieces.map((piece, i) => {
    const column = i % 3;
    const sides = column === 0 ? ['top', 'right'] : column === 2 ? ['top', 'left'] : ['top', 'left', 'right'];
    const toy = toys[hiding.indexOf(i)] || null;
    return {
      name: room.id + '-' + piece,
      side: shuffle(PIECES[room.id + '-' + piece].sides || sides)[0],
      vary: { k: between(0.9, 1), dx: between(0.2, 0.8), dy: Math.random(), at: between(0.35, 0.65) },
      toy,
      spare: toys[0].id,   // gives an empty place the same touch area
      found: false,
      t: 0,
      wobble: 0,
      spark: 0,
    };
  });
  layoutScene();
  celebrateT = -1;
  hintTimer = 0;
  hintDelay = save.taught ? HINT_AFTER : FIRST_HINT_AFTER;
}

function enterPlay(forceMode) {
  state = 'play';
  modeId = forceMode || save.mode || 'cozy';
  roomsTarget = currentMode().rooms | 0;
  roomNum = 0;
  sessionFinds = 0;
  sessionToys = [];
  winFlash = 0;
  curtainT = 0;
  roomIndex = nextStart;
  nextStart = Math.floor(Math.random() * ROOMS.length);
  clearParticles();
  row = [];
  layoutRoom();
}

function enterMenu() {
  state = 'menu';
  spots = [];
  row = [];
  celebrateT = -1;
  curtainT = 0;
  clearParticles();
}

function enterWin() {
  state = 'win';
  celebrateT = -1;
  winFlash = 1.4;
  sfxWin();
  spawnBurst(W / 2, H * 0.3, 30);
  spawnBurst(W * 0.25, H * 0.5, 18);
  spawnBurst(W * 0.75, H * 0.5, 18);
  recordRoom();
}

function allFound() {
  return row.length > 0 && spots.every(s => !s.toy || s.found);
}

function nextRoomOrWin() {
  recordRoom();
  roomNum++;
  if (currentMode().rooms && roomNum >= roomsTarget) {
    enterWin();
    return;
  }
  sfxFind();
  clearParticles();
  roomIndex = (roomIndex + 1) % ROOMS.length;
  layoutRoom();
  curtainT = save.reducedMotion ? 0 : CURTAIN_TIME;
  if (curtainT > 0) sfxCurtain();
}

// ---- Tapping ----

function busy() {
  return celebrateT >= 0 || curtainT > 0;
}

/** Everything that can be touched for a place: the furniture and the peeking toy. */
function spotBounds(s) {
  const a = s.rect, b = s.box;
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

/** How far a point is outside a box (0 inside). */
function outside(x, y, r) {
  return Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));
}

/** The place a tap means: the nearest one, a little outside still counts. */
function hitSpot(x, y) {
  let best = null;
  let bestD = 18 / view.scale;
  for (const s of spots) {
    const d = outside(x, y, s.toy && !s.found ? spotBounds(s) : s.rect);
    if (d <= bestD) { best = s; bestD = d; }
  }
  return best;
}

function onTap(x, y) {
  if (state !== 'play' || busy()) return;
  const s = hitSpot(x, y);
  if (!s) {
    // Close to a hiding place: a little twinkle there.
    const near = spots.find(h => h.toy && !h.found && outside(x, y, spotBounds(h)) < 70);
    if (near) spawnSparkle(near.box.x + near.box.w / 2, near.box.y + near.box.h / 2);
    sfxMiss();
    return;
  }
  if (!s.toy || s.found) {
    s.wobble = WOBBLE_TIME;
    sfxMiss();
    return;
  }
  s.found = true;
  s.t = 0;
  s.spark = 0;
  sessionFinds++;
  if (!sessionToys.includes(s.toy.id)) sessionToys.push(s.toy.id);
  recordFind();
  markTaught();
  sfxFind();
  spawnBurst(s.box.x + s.box.w / 2, s.box.y + s.box.h / 2, 16);
  hintTimer = 0;
  hintDelay = HINT_AFTER;
  if (save.reducedMotion) arrive(s);
  if (allFound()) celebrateT = 0;
}

/** The toy reaches its slot in the row. */
function arrive(s) {
  const slot = row.findIndex(r => r.toy === s.toy);
  if (slot < 0 || row[slot].done) return;
  row[slot].done = true;
  const at = geo.hud.slots[slot];
  if (at) spawnSparkle(at.x, at.y);
}

// ---- Hint ----

/** After a quiet moment: a place where a toy is hiding. */
function hintTarget() {
  if (hintTimer <= hintDelay || busy()) return null;
  return spots.find(s => s.toy && !s.found) || null;
}

// ---- Time ----

function updatePlay(dt) {
  roomPhase += dt;
  updateParticles(dt);
  for (const s of spots) {
    s.wobble = Math.max(0, s.wobble - dt);
    if (s.found) {
      const before = s.t;
      s.t += dt;
      if (before < FOUND_TIME && s.t >= FOUND_TIME) arrive(s);
    }
  }
  if (curtainT > 0) {
    curtainT = Math.max(0, curtainT - dt);
    return;
  }
  // The finished room waits on the game clock, so leaving to the menu cancels it.
  if (celebrateT >= 0) {
    celebrateT += dt;
    if (celebrateT >= (save.reducedMotion ? CALM_WAIT : FOUND_TIME + DANCE_TIME + CURTAIN_TIME)) nextRoomOrWin();
    return;
  }
  hintTimer += dt;
  const hint = hintTarget();
  if (!hint) return;
  const since = hintTimer - hintDelay;
  if (Math.floor(since * 2) !== Math.floor((since - dt) * 2)) {
    spawnSparkle(hint.box.x + hint.box.w / 2, hint.box.y + hint.box.h / 2);
    if (Math.floor(since * 2) % 6 === 0) sfxHint();
  }
}

function updateWin(dt) {
  roomPhase += dt;
  winFlash = Math.max(0, winFlash - dt);
  updateParticles(dt);
}

'use strict';

// All canvas drawing. Every picture is used when ready, with a drawn version otherwise.

/** Repeatable "random" 0..1. */
function noise(i) {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
}

// ---- Drawn rooms ----

/** The wall and floor of a room, meeting at floorY. */
function paintRoom(ctx, room, w, h, floorY) {
  const id = room.id;
  const outdoor = id === 'playground' || id === 'garden';
  ctx.fillStyle = linear(ctx, 0, floorY, outdoor ? '#7FCBF5' : shade(room.wall, -10), room.wall, outdoor ? '#E4F8FF' : shade(room.wall, 14));
  ctx.fillRect(0, 0, w, floorY);
  ctx.fillStyle = linear(ctx, floorY, h, shade(room.floor, -22), room.floor, shade(room.floor, 14));
  ctx.fillRect(0, floorY, w, h - floorY);

  if (id === 'bedroom') {
    for (let i = 0; i < w * floorY / 4200; i++) {
      poly(ctx, starPoints(noise(i) * w, noise(i + 9) * (floorY - 24), 5 + noise(i + 3) * 4, 2.5), 'rgba(255,255,255,0.55)');
    }
  } else if (id === 'kitchen') {
    for (let x = 0; x < w; x += 34) {
      for (let row = 1; row <= 2; row++) box(ctx, x + 1, floorY - row * 34 + 1, 32, 32, 5, '#FBF7EF');
    }
  } else if (id === 'bathroom') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let x = 0; x < w; x += 46) ctx.fillRect(x, 0, 3, floorY);
    for (let y = floorY - 3; y > 0; y -= 46) ctx.fillRect(0, y, w, 3);
  } else if (id === 'living') {
    const wx = w * 0.5, wy = floorY * 0.52, ww = Math.min(190, w * 0.3), wh = Math.min(150, floorY * 0.4);
    box(ctx, wx - ww / 2 - 8, wy - wh / 2 - 8, ww + 16, wh + 16, 14, '#FFF6E2');
    box(ctx, wx - ww / 2, wy - wh / 2, ww, wh, 8, '#9FDDFF');
    ellipse(ctx, wx + ww * 0.22, wy - wh * 0.16, wh * 0.17, wh * 0.17, '#FFE34D');
    ctx.fillStyle = '#FFF6E2';
    ctx.fillRect(wx - 4, wy - wh / 2, 8, wh);
    ctx.fillRect(wx - ww / 2, wy - 4, ww, 8);
  } else {
    // a fence
    const post = id === 'garden' ? '#FFFFFF' : '#E0A868';
    for (const y of [floorY - 48, floorY - 22]) box(ctx, -4, y, w + 8, 9, 4, post);
    for (let x = 4; x < w; x += 30) {
      box(ctx, x, floorY - 66, 17, 70, 8, post);
    }
    for (let i = 0; i < w * (h - floorY) / 5200; i++) {
      const x = noise(i) * w, y = floorY + 14 + noise(i + 5) * (h - floorY - 20);
      stroke(ctx, 'rgba(40,110,30,0.35)', 3, [[x - 5, y - 8], [x, y], [x + 5, y - 9]]);
    }
  }

  if (outdoor) return;
  if (id === 'kitchen' || id === 'bathroom') {
    // floor tiles
    const size = 48;
    ctx.fillStyle = id === 'kitchen' ? 'rgba(232,130,90,0.22)' : 'rgba(255,255,255,0.35)';
    for (let r = 0, y = floorY; y < h; r++, y += size * 0.7) {
      for (let x = (r % 2) * size; x < w; x += size * 2) ctx.fillRect(x, y, size, size * 0.7);
    }
  } else {
    // planks
    ctx.fillStyle = 'rgba(120,65,20,0.22)';
    for (let r = 0, y = floorY + 30; y < h; r++, y += 30 + r * 2) {
      ctx.fillRect(0, y, w, 2);
      for (let x = noise(r) * 140; x < w; x += 190) ctx.fillRect(x, y - 30, 2, 30);
    }
  }
  box(ctx, -6, floorY - 9, w + 12, 14, 5, '#FFF6E6');
}

let roomCache = null;

/** Clouds only belong to the drawn stand-in, not to a painted picture. */
function drawClouds(ctx, floorY) {
  const t = save.reducedMotion ? 0 : roomPhase;
  for (let i = 0; i < 3; i++) {
    const x = ((i * 0.37 + 0.1) * W + t * (6 + i * 2)) % (W + 160) - 80;
    const y = floorY * (0.3 + noise(i) * 0.3);
    for (const [dx, dy, r] of [[-26, 6, 18], [0, -4, 27], [28, 6, 19]]) ellipse(ctx, x + dx, y + dy, r, r * 0.8, 'rgba(255,255,255,0.8)');
  }
}

function drawBackground(ctx, room, floorY) {
  const name = 'room-' + room.id;
  const img = artImage(name);
  if (img) {
    const r = backgroundRect(W, H, img.naturalWidth, img.naturalHeight, BG_ANCHOR[room.id], floorY);
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
    return;
  }
  if (typeof document !== 'undefined' && document.createElement) {
    const pw = Math.ceil(W * view.px), ph = Math.ceil(H * view.px);
    const key = [room.id, pw, ph, floorY].join();
    if (!roomCache || roomCache.key !== key) {
      const c = document.createElement('canvas');
      c.width = pw;
      c.height = ph;
      const g = c.getContext('2d');
      g.setTransform(view.px, 0, 0, view.px, 0, 0);
      paintRoom(g, room, W, H, floorY);
      roomCache = { key, c };
    }
    ctx.drawImage(roomCache.c, 0, 0, W, H);
  } else {
    paintRoom(ctx, room, W, H, floorY);
  }
  if (room.id === 'playground' || room.id === 'garden') drawClouds(ctx, floorY);
}

// ---- Places ----

/** The pop out: how far along the toy is, and whether its furniture has hopped aside. */
const POP_PART = 0.4;   // of FOUND_TIME; the rest is the flight

function drawHiddenToy(ctx, s) {
  const b = s.box;
  let x = b.x, y = b.y;
  if (!save.reducedMotion) {
    // a tiny peekaboo wiggle
    const k = Math.sin(roomPhase * 2.4 + s.vary.at * 20) * b.w * 0.02;
    if (s.side === 'top') y += k; else x += k;
  }
  drawToy(ctx, s.toy.id, x, y, b.w, b.h);
}

function drawSpot(ctx, s, hinted) {
  const r = s.rect;
  softShadow(ctx, r.x + r.w / 2, r.y + r.h, r.w * 0.56, Math.min(16, r.h * 0.1));
  if (hinted) glow(ctx, s.box, save.reducedMotion ? 0.9 : 0.65 + 0.3 * Math.sin(roomPhase * 6));
  if (s.toy && !s.found) drawHiddenToy(ctx, s);

  let dx = 0, dy = 0, angle = 0;
  if (!save.reducedMotion) {
    if (s.found && s.t < FOUND_TIME) {
      const arc = Math.sin(Math.PI * s.t / FOUND_TIME);
      dx = arc * r.w * 0.13 * (s.side === 'right' ? -1 : 1);
      dy = -arc * r.h * 0.07;
    }
    if (s.wobble > 0) angle = Math.sin(s.wobble * 28) * 0.07 * (s.wobble / WOBBLE_TIME);
  } else if (s.wobble > 0) {
    glow(ctx, r, 0.6);
  }
  ctx.save();
  ctx.translate(r.x + r.w / 2 + dx, r.y + r.h + dy);
  ctx.rotate(angle);
  drawPiece(ctx, s.name, -r.w / 2, -r.h, r.w, r.h, view.px);
  ctx.restore();
}

function softShadow(ctx, x, y, rx, ry) {
  ellipse(ctx, x, y - ry * 0.3, rx, ry, 'rgba(50, 25, 60, 0.13)');
  ellipse(ctx, x, y - ry * 0.4, rx * 0.8, ry * 0.65, 'rgba(50, 25, 60, 0.13)');
}

function glow(ctx, b, alpha) {
  const x = b.x + b.w / 2, y = b.y + b.h / 2, r = Math.max(b.w, b.h) * 0.85;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255, 255, 210, 1)');
  g.addColorStop(0.55, 'rgba(255, 244, 120, 0.85)');
  g.addColorStop(1, 'rgba(255, 244, 120, 0)');
  ellipse(ctx, x, y, r, r, g);
  ctx.restore();
}

/** A found toy on its way out and up to its slot. */
function drawFlyingToy(ctx, s) {
  if (!s.found || s.t >= (save.reducedMotion ? CALM_WAIT : FOUND_TIME)) return;
  const b = s.box;
  const sx = b.x + b.w / 2, sy = b.y + b.h / 2;
  const upY = Math.max(geo.hud.bottom + b.h * 0.7, s.rect.y - b.h * 0.2);
  const popX = s.rect.x + s.rect.w / 2;
  let x = popX, y = upY, k = 1.35;
  if (!save.reducedMotion) {
    const p = s.t / FOUND_TIME;
    if (p < POP_PART) {
      const q = p / POP_PART;
      const e = 1 - (1 - q) * (1 - q);
      x = sx + (popX - sx) * e;
      y = sy + (upY - sy) * e - Math.sin(Math.PI * q) * b.h * 0.3;
      k = 1 + 0.35 * e + Math.sin(Math.PI * q) * 0.15;
    } else {
      const q = (p - POP_PART) / (1 - POP_PART);
      const e = q * q * (3 - 2 * q);
      const slot = geo.hud.slots[row.findIndex(r => r.toy === s.toy)];
      const end = geo.hud.slot * 0.8 / Math.max(b.w, b.h);
      x = popX + (slot.x - popX) * e;
      y = upY + (slot.y - upY) * e;
      k = 1.35 + (end - 1.35) * e;
    }
  }
  drawToy(ctx, s.toy.id, x - b.w * k / 2, y - b.h * k / 2, b.w * k, b.h * k);
}

// ---- Toy row and room houses ----

function toySize(id, max) {
  return contain(toyAspect(id), max, max);
}

const shadowCache = new Map();

/** A soft one-color shadow of the toy, so a child knows what to look for. */
function drawSilhouette(ctx, id, x, y, w, h) {
  if (typeof document === 'undefined' || !document.createElement) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    drawToy(ctx, id, x, y, w, h);
    ctx.restore();
    return;
  }
  const pw = Math.max(1, Math.ceil(w * view.px)), ph = Math.max(1, Math.ceil(h * view.px));
  const key = [id, pw, ph, artReady('toy-' + id)].join();
  let c = shadowCache.get(key);
  if (!c) {
    if (shadowCache.size > 40) shadowCache.clear();
    c = document.createElement('canvas');
    c.width = pw;
    c.height = ph;
    const g = c.getContext('2d');
    drawToy(g, id, 0, 0, pw, ph);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#8C78A8';
    g.fillRect(0, 0, pw, ph);
    // a hint of its markings, or a ball and a cookie would both be a plain circle
    const marks = document.createElement('canvas');
    marks.width = pw;
    marks.height = ph;
    drawToy(marks.getContext('2d'), id, 0, 0, pw, ph);
    g.globalCompositeOperation = 'luminosity';
    g.globalAlpha = 0.5;
    g.drawImage(marks, 0, 0);
    shadowCache.set(key, c);
  }
  ctx.drawImage(c, x, y, w, h);
}

function drawRow(ctx) {
  const { slot, slots } = geo.hud;
  row.forEach((item, i) => {
    const at = slots[i];
    let y = at.y, angle = 0, k = 1;
    // the found toys dance when the room is done
    const dance = celebrateT - (save.reducedMotion ? 0 : FOUND_TIME);
    if (dance > 0 && !save.reducedMotion) {
      angle = Math.sin(dance * 16 + i) * 0.3;
      y += Math.abs(Math.sin(dance * 12 + i * 0.8)) * slot * 0.25;
      k = 1.2;
    }
    ctx.save();
    ctx.translate(at.x, y);
    ellipse(ctx, 0, 0, slot / 2, slot / 2, item.done ? '#FFF2A8' : 'rgba(255, 255, 255, 0.9)');
    ctx.strokeStyle = item.done ? '#FFB020' : '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, slot / 2 - 1.5, 0, TAU);
    ctx.stroke();
    ctx.rotate(angle);
    const d = toySize(item.toy.id, slot * 0.72 * k);
    (item.done ? drawToy : drawSilhouette)(ctx, item.toy.id, -d.w / 2, -d.h / 2, d.w, d.h);
    ctx.restore();
  });
}

/** A small house; filled when its room is done. */
function paintHouse(ctx, x, y, size, done, now) {
  const r = size * 0.42;
  poly(ctx, [[x - r - 3, y + 1], [x, y - r - 3], [x + r + 3, y + 1], [x + r, y + r + 3], [x - r, y + r + 3]], '#FFFFFF');
  const wall = done ? '#FFD24A' : now ? '#FFF0B8' : '#D9D2E4';
  box(ctx, x - r * 0.72, y - r * 0.1, r * 1.44, r * 1.05, 2, wall);
  poly(ctx, [[x - r, y], [x, y - r], [x + r, y]], done ? '#F0506E' : now ? '#FF97B0' : '#AFA3C4');
  box(ctx, x - r * 0.22, y + r * 0.35, r * 0.44, r * 0.6, 2, done ? '#9A5A2C' : '#8F82A8');
}

function drawHouses(ctx) {
  const { house, houses } = geo.hud;
  houses.forEach((h, i) => {
    const done = i < roomNum || (i === roomNum && celebrateT >= FOUND_TIME);
    const now = i === roomNum && !done;
    const k = now && !save.reducedMotion ? 1 + 0.1 * Math.sin(roomPhase * 4) : 1;
    paintHouse(ctx, h.x, h.y, house * k, done, now);
  });
}

/** Two curtains close over the finished room and open on the next one. */
function drawCurtain(ctx) {
  if (save.reducedMotion) return;
  const closing = celebrateT - FOUND_TIME - DANCE_TIME;
  const k = curtainT > 0 ? curtainT / CURTAIN_TIME : closing > 0 ? Math.min(1, closing / CURTAIN_TIME) : 0;
  if (k <= 0) return;
  const color = currentRoom().accent;
  const half = (W / 2 + 14) * k;
  for (const [x, dir] of [[0, 1], [W, -1]]) {
    ctx.fillStyle = color;
    ctx.fillRect(dir > 0 ? x : x - half, 0, half, H);
    for (let i = 0; i * 56 < half; i++) {
      const fx = x + dir * (half - 14 - i * 56);
      ellipse(ctx, fx, H / 2, 14, H * 0.75, i % 2 ? shade(color, 26) : shade(color, -20));
    }
  }
}

// ---- Scenes ----

function drawPlay(ctx) {
  drawBackground(ctx, currentRoom(), geo.floorY);
  const hint = hintTarget();
  const back = spots.slice().sort((a, b) => (a.rect.y + a.rect.h) - (b.rect.y + b.rect.h));
  for (const s of back) drawSpot(ctx, s, s === hint);
  drawRow(ctx);
  drawHouses(ctx);
  for (const s of spots) drawFlyingToy(ctx, s);
  drawParticles(ctx);
  drawCurtain(ctx);
}

function drawMenuBackdrop(ctx) {
  drawBackground(ctx, ROOMS[nextStart % ROOMS.length], H * 0.62);
}

function drawWinScene(ctx) {
  drawBackground(ctx, currentRoom(), geo.floorY);
  drawParticles(ctx);
  if (winFlash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (0.14 * Math.min(1, winFlash)) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

// ---- Menu and win pictures ----

function paintToyAt(ctx, id, x, y, size) {
  const d = toySize(id, size);
  drawToy(ctx, id, x - d.w / 2, y - d.h / 2, d.w, d.h);
}

/** A mode card: its toys, and a loop (free play) or a house for every room. */
function paintModePic(ctx, id, width, height) {
  const mode = MODES[id];
  const sample = ['teddy', 'star', 'duck', 'car', 'ball'];
  const step = Math.min(width / mode.toys, height * 0.54);
  for (let i = 0; i < mode.toys; i++) {
    paintToyAt(ctx, sample[i], width / 2 + (i - (mode.toys - 1) / 2) * step, height * 0.3, step * 0.9);
  }
  const y = height * 0.78;
  if (mode.rooms) {
    const size = Math.min(height * 0.34, width / mode.rooms);
    for (let i = 0; i < mode.rooms; i++) paintHouse(ctx, width / 2 + (i - (mode.rooms - 1) / 2) * size, y, size, true, false);
    return;
  }
  const r = height * 0.14;
  ctx.strokeStyle = '#8E4FC8';
  ctx.lineWidth = r * 0.45;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(width / 2, y, r, -0.1 * Math.PI, 1.6 * Math.PI);
  ctx.stroke();
  const a = 1.6 * Math.PI;
  const ax = width / 2 + Math.cos(a) * r, ay = y + Math.sin(a) * r;
  poly(ctx, [[ax - 2, ay - r * 0.55], [ax + r * 0.8, ay], [ax - 2, ay + r * 0.55]], '#8E4FC8');
}

/** The win card: the toys found on this run. */
function paintWinToys(ctx, ids, width, height) {
  const rows = ids.length > 6 ? 2 : 1;
  const cols = Math.ceil(ids.length / rows) || 1;
  const d = Math.min(width / cols, height / rows);
  ids.forEach((id, i) => {
    const r = Math.floor(i / cols);
    const inRow = Math.min(cols, ids.length - r * cols);
    paintToyAt(ctx, id, width / 2 + (i % cols - (inRow - 1) / 2) * d, height / 2 + (r - (rows - 1) / 2) * d, d * 0.86);
  });
}

/** The puppy detective, in a square of side s. */
function paintMascot(ctx, s) {
  ctx.save();
  ctx.scale(s / 200, s / 200);
  const fur = '#E3A45C', dark = '#9A6234', cream = '#FFEBCB';
  softShadow(ctx, 100, 192, 68, 12);
  ball(ctx, 46, 150, 26, 11, fur, -0.7);        // tail
  ball(ctx, 94, 148, 40, 38, fur);              // body
  ellipse(ctx, 94, 156, 23, 26, cream);
  for (const x of [72, 116]) ball(ctx, x, 184, 18, 11, cream);
  ball(ctx, 94, 88, 48, 43, fur);               // head
  for (const [x, a] of [[46, 0.45], [142, -0.45]]) ball(ctx, x, 92, 16, 32, dark, a);
  ellipse(ctx, 94, 106, 27, 20, cream);
  eyes(ctx, 94, 84, 19, 8);
  ellipse(ctx, 94, 99, 11, 8, '#33211A');
  smile(ctx, 94, 117, 11);
  // checkered hat
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(94, 58, 44, 36, 0, Math.PI, TAU);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#B8743C';
  ctx.fillRect(46, 18, 96, 44);
  ctx.fillStyle = 'rgba(90,40,10,0.35)';
  for (let x = 50; x < 140; x += 22) ctx.fillRect(x, 18, 10, 44);
  for (let y = 26; y < 60; y += 18) ctx.fillRect(46, y, 96, 8);
  ctx.restore();
  box(ctx, 42, 52, 104, 13, 6, '#8E5426');
  ball(ctx, 94, 21, 9, 7, '#8E5426');
  // magnifying glass
  stroke(ctx, '#8E4FC8', 13, [[146, 150], [124, 176]]);
  ellipse(ctx, 164, 128, 27, 27, 'rgba(190, 235, 255, 0.75)');
  ctx.strokeStyle = '#8E4FC8';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(164, 128, 27, 0, TAU);
  ctx.stroke();
  stroke(ctx, '#FFFFFF', 5, [[150, 122], [158, 112]]);
  ball(ctx, 130, 168, 13, 12, fur);             // paw
  ctx.restore();
}

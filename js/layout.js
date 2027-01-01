'use strict';

// Pure geometry: no DOM, so the tests can run it in Node.
// Stage units: the stage is at least 390 wide and 560 tall and fills the window.

const LAYOUT = {
  minW: 390,
  minH: 560,
  margin: 6,
  gap: 6,           // between places
  toyShare: 0.44,   // toy size as a part of the smaller side of a place
  maxToy: 108,
  peek: 0.34,       // how much of a hidden toy shows past its furniture
  maxSlot: 62,
  minSlot: 40,
  maxHouse: 30,
  backDrop: 24,     // how far the back pieces stand below the floor line
};

/**
 * The part of each room picture that matters when it is cropped to fill the
 * screen: x is kept centered, line is where the floor meets the wall.
 */
const BG_ANCHOR = {
  bedroom:    { x: 0.5, line: 0.54 },
  kitchen:    { x: 0.5, line: 0.56 },
  living:     { x: 0.5, line: 0.606 },
  playground: { x: 0.5, line: 0.55 },
  bathroom:   { x: 0.5, line: 0.583 },
  garden:     { x: 0.5, line: 0.38 },
};

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

function viewSize(vw, vh) {
  const scale = Math.min(vw / LAYOUT.minW, vh / LAYOUT.minH);
  return { W: vw / scale, H: vh / scale, scale };
}

/**
 * Where to draw a picture so it covers the stage with its floor line at lineY,
 * or above it: furniture may stand further down the floor, but not on the wall.
 */
function backgroundRect(W, H, imgW, imgH, anchor, lineY) {
  const s = Math.max(W / imgW, H / imgH, (H - lineY) / ((1 - anchor.line) * imgH));
  const w = imgW * s;
  const h = imgH * s;
  const y = Math.min(0, Math.max(H - h, lineY - anchor.line * h));
  return { x: (W - w) * anchor.x, y, w, h };
}

/** The toy row (beside the menu button when it fits) and the room houses. */
function hudLayout(W, toys, rooms, insets, button) {
  const gap = 4;
  const fit = width => Math.min(LAYOUT.maxSlot, (width - gap * (toys - 1)) / Math.max(1, toys));
  const mid = W / 2 + (insets.left - insets.right) / 2;
  let slot = fit(W - insets.left - insets.right - 2 * (button + 18));
  let top = insets.top + 8;
  if (slot < LAYOUT.minSlot) {
    slot = fit(W - insets.left - insets.right - 16);
    top = insets.top + 8 + button + 4;
  }
  const row = (n, size, step, y) => Array.from({ length: n }, (_, i) =>
    ({ x: mid + (i - (n - 1) / 2) * step, y: y + size / 2 }));
  const slots = row(toys, slot, slot + gap, top);
  let bottom = top + slot;
  const house = rooms ? Math.min(LAYOUT.maxHouse, (W - insets.left - insets.right - 16) / rooms) : 0;
  const houses = row(rooms, house, house, bottom + 2);
  if (rooms) bottom += house + 2;
  return { slot, slots, house, houses, bottom: Math.max(bottom, insets.top + 8 + button) + 4 };
}

/**
 * Six places that never overlap. A wide screen has a back row and a front row;
 * a tall one has three rows of two. cells are listed row by row.
 */
function roomLayout(W, H, toys, rooms, insets = NO_INSETS, scale = 1) {
  const hud = hudLayout(W, toys, rooms, insets, MENU_BUTTON_PX / scale);
  const floorY = H * 0.5;
  const g = LAYOUT.gap;
  const x0 = insets.left + LAYOUT.margin;
  const width = W - insets.right - LAYOUT.margin - x0;
  const bottom = H - insets.bottom - LAYOUT.margin;
  const grid = (cols, rows) => rows.flatMap(row => Array.from({ length: cols }, (_, c) => {
    const w = (width - g * (cols - 1)) / cols;
    return { x: x0 + c * (w + g), y: row.y, w, h: row.h };
  }));

  // two rows of three
  const half = (bottom - hud.bottom - g) / 2;
  const wide = grid(3, [{ y: hud.bottom, h: half }, { y: hud.bottom + half + g, h: half }]);

  // three rows of two
  const backBottom = floorY + LAYOUT.backDrop;
  const rowH = (bottom - backBottom - g * 2) / 2;
  const backH = Math.min(backBottom - hud.bottom, rowH * 1.15);
  const tall = grid(2, [
    { y: backBottom - backH, h: backH },
    { y: backBottom + g, h: rowH },
    { y: backBottom + g * 2 + rowH, h: rowH },
  ]);

  const room = cells => Math.min(cells[0].w, ...cells.map(c => c.h));
  const cells = room(tall) > room(wide) ? tall : wide;
  return { hud, floorY, cells, cols: cells === tall ? 2 : 3 };
}

/** Which cell each named place gets: [back L, M, R, front L, M, R]. */
function cellOrder(cols) {
  return cols === 3 ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 4, 5, 3];
}

/** The biggest w x h of a shape (aspect = w / h) inside a box. */
function contain(aspect, maxW, maxH) {
  const w = Math.min(maxW, maxH * aspect);
  return { w, h: w / aspect };
}

/** Average of the outline over a range of it (0..1), skipping empty parts. */
function outline(list, from, to, fallback) {
  if (!list) return fallback;
  const n = list.length;
  let sum = 0, count = 0;
  for (let i = Math.max(0, Math.floor(from * n)); i < Math.min(n, Math.ceil(to * n)); i++) {
    if (list[i] != null) { sum += list[i]; count++; }
  }
  return count ? sum / count : fallback;
}

/**
 * A piece of furniture inside its cell, and the box where a toy peeks out from
 * behind it on its side ('left', 'right' or 'top'). profile is the outline of
 * the furniture (see pieces.js); without one it is treated as a box.
 */
function fitSpot(cell, side, aspect, toyAspect, vary, profile) {
  const P = LAYOUT.peek;
  const t = Math.min(LAYOUT.maxToy, Math.min(cell.w, cell.h) * LAYOUT.toyShare);
  const toy = contain(toyAspect, t, t);
  const maxW = cell.w - 4 - (side === 'top' ? 0 : P * t);
  const maxH = cell.h - 4 - (side === 'top' ? P * t : 0);
  const size = contain(aspect, maxW * vary.k, maxH * vary.k);
  const rect = {
    x: cell.x + 2 + (side === 'left' ? P * t : 0) + (maxW - size.w) * vary.dx,
    y: cell.y + cell.h - 2 - size.h - (maxH - size.h) * 0.25 * vary.dy,
    w: size.w,
    h: size.h,
  };

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let x, y;
  if (side === 'top') {
    const half = Math.min(0.5, toy.w / 2 / rect.w);
    const at = clamp(vary.at, half, 1 - half);
    x = clamp(rect.x + rect.w * at - toy.w / 2, cell.x, cell.x + cell.w - toy.w);
    y = rect.y + rect.h * outline(profile && profile.top, at - half, at + half, 0) - P * toy.h;
  } else {
    const half = Math.min(0.5, toy.h / 2 / rect.h);
    const at = clamp(vary.at, half, 1 - half);
    y = clamp(rect.y + rect.h * at - toy.h / 2, cell.y, cell.y + cell.h - toy.h);
    x = side === 'left'
      ? rect.x + rect.w * outline(profile && profile.left, at - half, at + half, 0) - P * toy.w
      : rect.x + rect.w * outline(profile && profile.right, at - half, at + half, 1) - (1 - P) * toy.w;
  }
  return { rect, box: { x, y, w: toy.w, h: toy.h } };
}

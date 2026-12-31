'use strict';

/**
 * Pictures that exist. Anything not listed (or not loaded) is drawn in code instead.
 * To add a picture: put it in art/game/, list it here and in ASSETS in sw.js.
 *
 * Names to come (.jpg for room-*, .webp for the rest):
 *   room-bedroom, room-kitchen, room-living, room-playground, room-bathroom, room-garden,
 *   bedroom-bed, bedroom-nightstand, bedroom-wardrobe, bedroom-toybox, bedroom-pillows, bedroom-beanbag,
 *   kitchen-fridge, kitchen-oven, kitchen-table, kitchen-cabinet, kitchen-basket, kitchen-chair,
 *   living-sofa, living-armchair, living-bookshelf, living-plant, living-tv, living-ottoman,
 *   playground-slide, playground-tree, playground-sandbox, playground-bench, playground-playhouse, playground-tires,
 *   bathroom-tub, bathroom-sink, bathroom-hamper, bathroom-towels, bathroom-stool, bathroom-shelf,
 *   garden-bush, garden-wheelbarrow, garden-pots, garden-wateringcan, garden-pumpkins, garden-birdhouse,
 *   toy-star, toy-ball, toy-teddy, toy-duck, toy-cookie, toy-car,
 *   toy-balloon, toy-book, toy-apple, toy-bone, toy-fish, toy-sock,
 *   mascot, logo
 */
const ART = {
};

const artImages = {};
const artTrims = {};
const artListeners = [];

function onArtLoad(fn) { artListeners.push(fn); }

/** Start loading the named pictures. Names not in ART are ignored. */
function loadArt(names) {
  if (typeof Image === 'undefined') return;
  for (const name of names) {
    if (!ART[name] || artImages[name]) continue;
    const img = new Image();
    artImages[name] = img;
    img.onload = () => artListeners.forEach(fn => fn(name));
    img.src = ART[name];
  }
}

function artReady(name) {
  const img = artImages[name];
  return !!(img && img.complete && img.naturalWidth > 0);
}

function artImage(name) {
  return artReady(name) ? artImages[name] : null;
}

/**
 * The part of a loaded picture that is not see-through, so that empty space
 * inside the square does not change how big or where the object appears.
 */
function artTrim(name) {
  if (artTrims[name]) return artTrims[name];
  const img = artImage(name);
  if (!img) return null;
  let trim = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight };
  if (typeof document !== 'undefined' && document.createElement) {
    try {
      const n = 128;
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, n, n);
      const b = opaqueBounds(g.getImageData(0, 0, n, n).data, n);
      if (b) {
        const sx = img.naturalWidth / n, sy = img.naturalHeight / n;
        trim = { x: b.x0 * sx, y: b.y0 * sy, w: (b.x1 - b.x0) * sx, h: (b.y1 - b.y0) * sy };
      }
    } catch { /* a page opened from a file cannot read its pixels */ }
  }
  artTrims[name] = trim;
  return trim;
}

function opaqueBounds(data, n) {
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (data[(y * n + x) * 4 + 3] < 40) continue;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1);
    }
  }
  return x1 > x0 ? { x0, y0, x1, y1 } : null;
}

/** Draw the trimmed picture into a box. */
function drawArt(ctx, name, x, y, w, h) {
  const t = artTrim(name);
  ctx.drawImage(artImages[name], t.x, t.y, t.w, t.h, x, y, w, h);
}

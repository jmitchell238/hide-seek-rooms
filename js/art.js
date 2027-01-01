'use strict';

/**
 * Pictures that exist. Anything not listed (or not loaded) is drawn in code instead.
 * To add a picture: put it in art/game/, list it here and in ASSETS in sw.js.
 *
 * Names (.jpg for room-*, .webp for the rest):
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
  'room-bedroom': 'art/game/room-bedroom.jpg',
  'bedroom-bed': 'art/game/bedroom-bed.webp',
  'bedroom-nightstand': 'art/game/bedroom-nightstand.webp',
  'bedroom-wardrobe': 'art/game/bedroom-wardrobe.webp',
  'bedroom-toybox': 'art/game/bedroom-toybox.webp',
  'bedroom-pillows': 'art/game/bedroom-pillows.webp',
  'bedroom-beanbag': 'art/game/bedroom-beanbag.webp',
  'room-kitchen': 'art/game/room-kitchen.jpg',
  'kitchen-fridge': 'art/game/kitchen-fridge.webp',
  'kitchen-oven': 'art/game/kitchen-oven.webp',
  'kitchen-table': 'art/game/kitchen-table.webp',
  'kitchen-cabinet': 'art/game/kitchen-cabinet.webp',
  'kitchen-basket': 'art/game/kitchen-basket.webp',
  'kitchen-chair': 'art/game/kitchen-chair.webp',
  'room-living': 'art/game/room-living.jpg',
  'living-sofa': 'art/game/living-sofa.webp',
  'living-armchair': 'art/game/living-armchair.webp',
  'living-bookshelf': 'art/game/living-bookshelf.webp',
  'living-plant': 'art/game/living-plant.webp',
  'living-tv': 'art/game/living-tv.webp',
  'living-ottoman': 'art/game/living-ottoman.webp',
  'room-playground': 'art/game/room-playground.jpg',
  'playground-slide': 'art/game/playground-slide.webp',
  'playground-tree': 'art/game/playground-tree.webp',
  'playground-sandbox': 'art/game/playground-sandbox.webp',
  'playground-bench': 'art/game/playground-bench.webp',
  'playground-playhouse': 'art/game/playground-playhouse.webp',
  'playground-tires': 'art/game/playground-tires.webp',
  'room-bathroom': 'art/game/room-bathroom.jpg',
  'bathroom-tub': 'art/game/bathroom-tub.webp',
  'bathroom-sink': 'art/game/bathroom-sink.webp',
  'bathroom-hamper': 'art/game/bathroom-hamper.webp',
  'bathroom-towels': 'art/game/bathroom-towels.webp',
  'bathroom-stool': 'art/game/bathroom-stool.webp',
  'bathroom-shelf': 'art/game/bathroom-shelf.webp',
  'room-garden': 'art/game/room-garden.jpg',
  'garden-bush': 'art/game/garden-bush.webp',
  'garden-wheelbarrow': 'art/game/garden-wheelbarrow.webp',
  'garden-pots': 'art/game/garden-pots.webp',
  'garden-wateringcan': 'art/game/garden-wateringcan.webp',
  'garden-pumpkins': 'art/game/garden-pumpkins.webp',
  'garden-birdhouse': 'art/game/garden-birdhouse.webp',
  'toy-star': 'art/game/toy-star.webp',
  'toy-ball': 'art/game/toy-ball.webp',
  'toy-teddy': 'art/game/toy-teddy.webp',
  'toy-duck': 'art/game/toy-duck.webp',
  'toy-cookie': 'art/game/toy-cookie.webp',
  'toy-car': 'art/game/toy-car.webp',
  'toy-balloon': 'art/game/toy-balloon.webp',
  'toy-book': 'art/game/toy-book.webp',
  'toy-apple': 'art/game/toy-apple.webp',
  'toy-bone': 'art/game/toy-bone.webp',
  'toy-fish': 'art/game/toy-fish.webp',
  'toy-sock': 'art/game/toy-sock.webp',
  'mascot': 'art/game/mascot.webp',
  'logo': 'art/game/logo.webp',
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

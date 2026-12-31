'use strict';

// Shared soft-3D drawing helpers, and the twelve drawn toys.

const TAU = Math.PI * 2;

/** Lighter (amt > 0) or darker version of a #rrggbb color. */
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.max(0, Math.min(255, v + amt));
  return '#' + ((1 << 24) + (c(n >> 16) << 16) + (c((n >> 8) & 255) << 8) + c(n & 255)).toString(16).slice(1);
}

function linear(ctx, y0, y1, ...colors) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
  return g;
}

function ellipse(ctx, x, y, rx, ry, fill, angle = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
  ctx.fill();
}

function roundPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** A rounded box lit from above: the base of most stand-ins. */
function box(ctx, x, y, w, h, r, color) {
  roundPath(ctx, x, y, w, h, r);
  ctx.fillStyle = linear(ctx, y, y + h, shade(color, 34), color, color, shade(color, -34));
  ctx.fill();
  if (h > 8 && w > 8) {
    ctx.globalAlpha = 0.35;
    roundPath(ctx, x + w * 0.08, y + Math.min(2, h * 0.06), w * 0.84, Math.min(3, h * 0.12), 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/** A shaded ball with a highlight. */
function ball(ctx, x, y, rx, ry, color, angle = 0) {
  ellipse(ctx, x, y, rx, ry, linear(ctx, y - ry, y + ry, shade(color, 40), color, color, shade(color, -38)), angle);
  ellipse(ctx, x - rx * 0.28, y - ry * 0.45, rx * 0.34, ry * 0.2, 'rgba(255, 255, 255, 0.4)', -0.3);
}

function poly(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function stroke(ctx, color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function eyes(ctx, x, y, apart, r) {
  for (const d of [-1, 1]) {
    ellipse(ctx, x + d * apart, y, r, r * 1.1, '#2A1A12');
    ellipse(ctx, x + d * apart - r * 0.3, y - r * 0.35, r * 0.35, r * 0.35, '#FFFFFF');
  }
}

function smile(ctx, x, y, r) {
  ctx.strokeStyle = '#2A1A12';
  ctx.lineWidth = r * 0.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.4, r, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function starPoints(x, y, outer, inner) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? inner : outer;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
}

/** Each toy is painted inside a box of w x h units, from 0,0. */
const TOY_ART = {
  star: { w: 100, h: 96, paint(g) {
    poly(g, starPoints(50, 53, 52, 27), '#E58A00');
    poly(g, starPoints(50, 51, 48, 24), linear(g, 4, 90, '#FFF27A', '#FFC928', '#FFAA14'));
    eyes(g, 50, 50, 10, 5);
    smile(g, 50, 63, 9);
  } },
  ball: { w: 100, h: 100, paint(g) {
    const c = ['#E8453A', '#FFFFFF', '#2F8BE6', '#FFFFFF', '#FFC928', '#FFFFFF'];
    c.forEach((color, i) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(50, 50);
      g.arc(50, 50, 49, i * TAU / 6 - 0.3, (i + 1) * TAU / 6 - 0.3);
      g.closePath();
      g.fill();
    });
    ellipse(g, 50, 50, 49, 49, linear(g, 0, 100, 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0)', 'rgba(90,20,40,0.3)'));
    ellipse(g, 50, 50, 10, 10, '#FFFFFF');
    ellipse(g, 33, 24, 15, 9, 'rgba(255,255,255,0.7)', -0.5);
  } },
  teddy: { w: 90, h: 100, paint(g) {
    const fur = '#B57A45';
    for (const x of [18, 72]) { ball(g, x, 16, 15, 15, fur); ellipse(g, x, 16, 7, 7, '#EFC8A0'); }
    ball(g, 45, 76, 29, 24, fur);
    for (const x of [18, 72]) { ball(g, x, 70, 11, 16, fur, x < 45 ? 0.5 : -0.5); ball(g, x + (x < 45 ? 8 : -8), 92, 13, 8, fur); }
    ellipse(g, 45, 78, 16, 15, '#EFC8A0');
    ball(g, 45, 36, 31, 28, fur);
    ellipse(g, 45, 47, 15, 11, '#F6DCB8');
    eyes(g, 45, 32, 12, 4.5);
    ellipse(g, 45, 43, 5.5, 4, '#2A1A12');
    smile(g, 45, 52, 6);
  } },
  duck: { w: 100, h: 94, paint(g) {
    const y = '#FFD92E';
    poly(g, [[14, 52], [0, 34], [30, 48]], '#E5AE00');
    ball(g, 48, 68, 43, 25, y);
    ball(g, 38, 68, 20, 12, '#FFC716', -0.2);
    ball(g, 62, 30, 27, 27, y);
    ellipse(g, 88, 37, 13, 7, '#F5820C', 0.1);
    eyes(g, 66, 24, 8, 4.5);
  } },
  cookie: { w: 100, h: 96, paint(g) {
    ball(g, 50, 48, 49, 47, '#D89A50');
    [[28, 30], [60, 22], [70, 52], [44, 56], [26, 66], [58, 76]].forEach(([x, y], i) => ball(g, x, y, 8 + (i % 3), 7, '#6B3B1E'));
  } },
  car: { w: 100, h: 68, paint(g) {
    box(g, 20, 2, 54, 36, 16, '#1E78D8');
    box(g, 29, 9, 17, 18, 5, '#CDEEFF');
    box(g, 50, 9, 17, 18, 5, '#CDEEFF');
    box(g, 2, 26, 96, 30, 14, '#2F94F0');
    ellipse(g, 92, 36, 5, 6, '#FFF27A');
    for (const x of [24, 76]) { ellipse(g, x, 55, 13, 13, '#33303A'); ellipse(g, x, 55, 6, 6, '#D8D8E0'); }
  } },
  balloon: { w: 76, h: 100, paint(g) {
    stroke(g, '#8A5A70', 2.5, [[38, 76], [44, 84], [34, 91], [40, 99]]);
    ball(g, 38, 38, 36, 37, '#F0508E');
    poly(g, [[38, 72], [31, 82], [45, 82]], '#D63B78');
  } },
  book: { w: 80, h: 100, paint(g) {
    box(g, 4, 6, 74, 92, 8, '#FFF3DC');
    box(g, 2, 0, 72, 92, 9, '#3FAE52');
    box(g, 2, 0, 15, 92, 7, '#2A8A3C');
    box(g, 27, 18, 36, 28, 6, '#FFF3DC');
    poly(g, starPoints(45, 32, 12, 6), '#FFC928');
  } },
  apple: { w: 92, h: 100, paint(g) {
    stroke(g, '#6D4020', 7, [[46, 30], [50, 6]]);
    ball(g, 31, 60, 30, 38, '#E8303A');
    ball(g, 61, 60, 30, 38, '#E8303A');
    ellipse(g, 68, 15, 19, 10, linear(g, 6, 24, '#8FE060', '#2F9A30'), -0.45);
    ellipse(g, 24, 45, 8, 13, 'rgba(255,255,255,0.5)', 0.4);
  } },
  bone: { w: 100, h: 56, paint(g) {
    const ends = [[14, 16], [14, 40], [86, 16], [86, 40]];
    for (const [x, y] of ends) ellipse(g, x, y + 1, 14, 15, '#C9B48A');
    box(g, 14, 15, 72, 28, 8, '#C9B48A');
    for (const [x, y] of ends) ball(g, x, y, 12, 13, '#FFF4D6');
    box(g, 16, 18, 68, 20, 6, '#FFF4D6');
  } },
  fish: { w: 100, h: 76, paint(g) {
    poly(g, [[30, 38], [0, 6], [8, 38], [0, 70]], '#1478B8');
    poly(g, [[44, 20], [62, 0], [72, 18]], '#1478B8');
    ball(g, 58, 40, 41, 33, '#2FBCF4');
    ellipse(g, 46, 50, 13, 7, '#1478B8', 0.5);
    ellipse(g, 76, 31, 11, 11, '#FFFFFF');
    eyes(g, 78, 32, 0.1, 6);
    smile(g, 86, 52, 6);
  } },
  sock: { w: 88, h: 100, paint(g) {
    const c = '#9B4FD0';
    box(g, 12, 4, 42, 72, 12, c);
    ball(g, 52, 78, 35, 21, c);
    ball(g, 30, 74, 19, 20, c);
    box(g, 9, 0, 48, 18, 7, '#FFE06A');
    for (const y of [30, 48]) box(g, 12, y, 42, 9, 3, '#FFFFFF');
    ball(g, 74, 77, 13, 17, '#FFE06A');
  } },
};

function toyAspect(id) {
  const t = artTrim('toy-' + id);
  return t ? t.w / t.h : TOY_ART[id].w / TOY_ART[id].h;
}

function drawToy(ctx, id, x, y, w, h) {
  if (artReady('toy-' + id)) { drawArt(ctx, 'toy-' + id, x, y, w, h); return; }
  const art = TOY_ART[id];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / art.w, h / art.h);
  art.paint(ctx);
  ctx.restore();
}

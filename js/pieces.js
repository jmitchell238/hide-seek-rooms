'use strict';

// Drawn furniture, used until a picture is ready. Each piece is painted inside a
// box of w x h units from 0,0 and stands on the bottom edge.

function legs(g, xs, y, h, color = '#8A5A34', w = 8) {
  for (const x of xs) box(g, x - w / 2, y, w, h, 3, color);
}

function knob(g, x, y, r = 3) { ball(g, x, y, r, r, '#FFD45A'); }

function leaves(g, spots, color) {
  for (const [x, y, r] of spots) ball(g, x, y, r, r * 0.95, color);
}

function flower(g, x, y, r, color) {
  for (let i = 0; i < 5; i++) ellipse(g, x + Math.cos(i * TAU / 5) * r, y + Math.sin(i * TAU / 5) * r, r * 0.8, r * 0.8, color);
  ellipse(g, x, y, r * 0.65, r * 0.65, '#FFD02E');
}

/** sides limits where a toy may peek, for shapes that would not hide it otherwise. */
const piece = (w, h, paint, sides) => ({ w, h, paint, sides });

const PIECES = {
  'bedroom-bed': piece(140, 90, g => {
    box(g, 0, 6, 26, 80, 11, '#A9713F');
    legs(g, [12, 130], 78, 12);
    box(g, 14, 48, 124, 32, 10, '#A9713F');
    box(g, 18, 36, 118, 24, 11, '#FFFFFF');
    ball(g, 38, 34, 20, 13, '#FFD0E4');
    box(g, 56, 30, 84, 40, 16, '#9D6BE0');
    box(g, 56, 30, 14, 40, 6, '#C6A4F5');
    for (const [x, y] of [[88, 46], [116, 54], [126, 40]]) poly(g, starPoints(x, y, 7, 3), '#FFE572');
  }),
  'bedroom-nightstand': piece(70, 100, g => {
    legs(g, [12, 58], 86, 14);
    box(g, 2, 46, 66, 46, 8, '#C58B52');
    for (const y of [53, 72]) { box(g, 9, y, 52, 15, 5, '#DDA86C'); knob(g, 35, y + 7.5); }
    box(g, 31, 26, 8, 22, 3, '#E8A23C');
    poly(g, [[22, 0], [48, 0], [60, 30], [10, 30]], linear(g, 0, 30, '#FFF6B8', '#FFD24A'));
  }),
  'bedroom-wardrobe': piece(82, 126, g => {
    legs(g, [12, 70], 112, 14);
    box(g, 2, 6, 78, 112, 10, '#E9E2D2');
    box(g, 0, 0, 82, 14, 6, '#FFFDF6');
    for (const x of [8, 43]) box(g, x, 20, 31, 90, 7, '#FFFDF6');
    knob(g, 34, 66, 4);
    knob(g, 48, 66, 4);
  }),
  'bedroom-toybox': piece(110, 82, g => {
    ball(g, 34, 18, 17, 17, '#2F94F0');
    box(g, 58, 4, 22, 28, 5, '#4FBF55');
    poly(g, starPoints(92, 20, 16, 8), '#FFC928');
    box(g, 3, 26, 104, 56, 10, '#F2604E');
    box(g, 0, 22, 110, 14, 7, '#FFC928');
    poly(g, starPoints(55, 58, 17, 8), '#FFF3C0');
  }),
  'bedroom-pillows': piece(108, 82, g => {
    box(g, 2, 52, 104, 30, 15, '#6FC3F0');
    box(g, 10, 29, 84, 29, 14, '#FF97C0');
    box(g, 20, 6, 70, 28, 14, '#FFDD5C');
    for (const [x, y] of [[54, 67], [52, 43], [55, 20]]) ellipse(g, x, y, 4, 3, 'rgba(0,0,0,0.18)');
  }),
  'bedroom-beanbag': piece(100, 76, g => {
    ball(g, 50, 50, 50, 26, '#3D7FD6');
    ball(g, 50, 34, 37, 33, '#4E97EE');
    stroke(g, 'rgba(20,50,110,0.3)', 3, [[24, 34], [40, 46], [60, 46], [78, 32]]);
  }),

  'kitchen-fridge': piece(70, 126, g => {
    legs(g, [12, 58], 116, 10, '#4C6B62');
    box(g, 0, 0, 70, 120, 16, '#8FDCC0');
    box(g, 2, 44, 66, 4, 2, '#4FA98C');
    for (const [y, h] of [[16, 20], [56, 30]]) box(g, 55, y, 7, h, 3, '#F4FFFB');
    ball(g, 20, 22, 6, 6, '#FF6E6E');
    poly(g, starPoints(28, 70, 9, 4), '#FFD02E');
  }),
  'kitchen-oven': piece(88, 110, g => {
    box(g, 24, 0, 40, 8, 4, '#9AA6B8');
    box(g, 14, 6, 60, 28, 8, '#5B9BE0');
    box(g, 6, 12, 76, 7, 3, '#3E72B8');
    box(g, 0, 32, 88, 78, 10, '#E8504A');
    box(g, 0, 30, 88, 10, 4, '#53545E');
    for (const x of [18, 36, 54, 72]) knob(g, x, 49, 4.5);
    box(g, 12, 60, 64, 40, 8, '#FFE1C8');
    box(g, 18, 70, 52, 24, 6, '#4A3548');
    box(g, 20, 63, 48, 4, 2, '#C9CDD6');
  }),
  'kitchen-table': piece(120, 84, g => {
    legs(g, [26, 94], 66, 18);
    ball(g, 45, 10, 9, 10, '#F0453A');
    ball(g, 62, 11, 9, 9, '#FFB02E');
    box(g, 52, 4, 16, 12, 4, '#FFFFFF');
    g.beginPath();
    g.moveTo(6, 22); g.lineTo(114, 22); g.lineTo(108, 72);
    for (let x = 108; x > 12; x -= 24) g.quadraticCurveTo(x - 12, 84, x - 24, 72);
    g.closePath();
    g.fillStyle = linear(g, 20, 76, '#FFFFFF', '#FFE3EC');
    g.fill();
    for (const x of [30, 60, 90]) box(g, x - 4, 24, 8, 46, 2, '#FF8FB0');
    box(g, 0, 14, 120, 14, 7, '#FFB3CA');
  }),
  'kitchen-cabinet': piece(98, 116, g => {
    legs(g, [12, 86], 104, 12);
    box(g, 6, 0, 86, 58, 7, '#C98E55');
    box(g, 12, 6, 74, 46, 4, '#8A5A34');
    for (const x of [30, 68]) { ball(g, x, 28, 17, 17, '#FFFFFF'); ball(g, x, 28, 9, 9, '#8FD0F0'); }
    box(g, 8, 48, 82, 5, 2, '#E3AE72');
    box(g, 2, 54, 94, 56, 8, '#C98E55');
    box(g, 0, 52, 98, 9, 4, '#E3AE72');
    for (const x of [8, 51]) box(g, x, 66, 39, 38, 6, '#DDA567');
    knob(g, 41, 85);
    knob(g, 57, 85);
  }),
  'kitchen-basket': piece(100, 80, g => {
    ball(g, 30, 28, 14, 24, '#E8A54A', -0.5);
    ball(g, 70, 28, 14, 24, '#D99038', 0.5);
    ball(g, 50, 24, 22, 20, '#F0B860');
    poly(g, [[4, 36], [96, 36], [82, 80], [18, 80]], linear(g, 36, 80, '#C99250', '#9C6730'));
    for (const y of [48, 60, 71]) stroke(g, '#E2B476', 4, [[14, y], [86, y]]);
    for (const x of [28, 50, 72]) stroke(g, '#8A5A28', 3, [[x, 40], [x, 76]]);
    box(g, 0, 30, 100, 12, 6, '#D9A460');
  }),
  'kitchen-chair': piece(70, 110, g => {
    legs(g, [11, 59], 74, 36, '#E0A41C', 10);
    box(g, 6, 0, 58, 66, 16, '#FFC928');
    for (const x of [21, 37]) box(g, x, 14, 11, 40, 5, '#E8AC10');
    box(g, 0, 62, 70, 18, 8, '#FFD650');
  }),

  'living-sofa': piece(146, 88, g => {
    legs(g, [16, 130], 76, 12);
    box(g, 10, 0, 126, 62, 22, '#F58A3C');
    box(g, 16, 44, 114, 36, 10, '#E8772A');
    for (const x of [24, 74]) box(g, x, 38, 48, 22, 10, '#FFA252');
    for (const x of [0, 118]) box(g, x, 30, 28, 52, 13, '#FA9446');
    ball(g, 42, 30, 14, 13, '#FFE07A', -0.3);
  }),
  'living-armchair': piece(100, 92, g => {
    legs(g, [18, 82], 80, 12);
    box(g, 12, 0, 76, 68, 32, '#54B85C');
    box(g, 16, 50, 68, 34, 10, '#48A651');
    box(g, 22, 46, 56, 20, 10, '#6FD075');
    for (const x of [0, 76]) box(g, x, 36, 24, 50, 12, '#5FC266');
  }),
  'living-bookshelf': piece(84, 122, g => {
    box(g, 0, 0, 84, 122, 9, '#B9773F');
    const colors = ['#E8453A', '#2F94F0', '#FFC928', '#4FBF55', '#9B4FD0', '#FF8A3C'];
    for (let row = 0; row < 3; row++) {
      const y = 8 + row * 37;
      box(g, 7, y, 70, 32, 4, '#7E4C26');
      for (let i = 0, x = 10; i < 6; i++) {
        const w = 8 + (i + row) % 3 * 2;
        if (x + w > 75) break;
        const h = 22 + (i * 5 + row * 3) % 9;
        box(g, x, y + 31 - h, w, h, 2, colors[(i + row * 2) % 6]);
        x += w + 1.5;
      }
    }
  }),
  'living-plant': piece(84, 110, g => {
    stroke(g, '#3F8A3A', 6, [[42, 82], [42, 40]]);
    for (const [x, y, a] of [[20, 46, 0.6], [64, 44, -0.6], [24, 66, 0.2], [60, 66, -0.2], [42, 24, 1.57], [30, 27, 1], [55, 28, -1]]) {
      ball(g, x, y, 22, 12, '#43B04A', a);
      stroke(g, 'rgba(255,255,255,0.35)', 2, [[x, y], [42, 66]]);
    }
    poly(g, [[18, 80], [66, 80], [58, 110], [26, 110]], linear(g, 80, 110, '#F08A55', '#C25A2C'));
    box(g, 14, 74, 56, 12, 5, '#F59A66');
  }),
  'living-tv': piece(100, 104, g => {
    stroke(g, '#8A8F9C', 3, [[34, 2], [50, 20], [68, 0]]);
    legs(g, [16, 84], 90, 14);
    box(g, 4, 74, 92, 24, 7, '#B9773F');
    knob(g, 50, 86);
    box(g, 8, 18, 84, 60, 16, '#4FB6C4');
    box(g, 17, 26, 52, 42, 11, '#CFF3FF');
    stroke(g, '#FFFFFF', 4, [[26, 44], [38, 33]]);
    knob(g, 80, 36, 5);
    knob(g, 80, 54, 5);
  }),
  'living-ottoman': piece(96, 66, g => {
    legs(g, [16, 80], 52, 14);
    box(g, 2, 12, 92, 44, 16, '#E8574F');
    for (const x of [18, 42, 66]) box(g, x, 14, 12, 40, 4, '#FFF0D8');
    box(g, 0, 4, 96, 20, 10, '#F4736A');
  }),

  'playground-slide': piece(120, 112, g => {
    box(g, 8, 34, 33, 76, 6, '#5AA8F0');
    for (const x of [8, 34]) box(g, x, 34, 7, 78, 3, '#E8453A');
    for (const y of [52, 68, 84, 100]) box(g, 10, y, 30, 6, 3, '#FFC928');
    g.beginPath();
    g.moveTo(28, 30); g.lineTo(54, 30);
    g.bezierCurveTo(76, 56, 82, 92, 120, 94); g.lineTo(120, 110);
    g.bezierCurveTo(68, 112, 60, 62, 28, 48);
    g.closePath();
    g.fillStyle = linear(g, 30, 110, '#FFD94A', '#F5A712');
    g.fill();
    box(g, 4, 28, 50, 14, 5, '#E8453A');
    stroke(g, '#E8453A', 6, [[8, 30], [8, 6], [42, 6], [42, 30]]);
  }, ['left']),
  'playground-tree': piece(108, 122, g => {
    box(g, 43, 66, 22, 56, 8, '#9A6234');
    leaves(g, [[28, 56, 28], [80, 56, 28], [54, 62, 30], [34, 32, 28], [74, 32, 28], [54, 24, 24]], '#4DB548');
    for (const [x, y] of [[32, 48], [70, 28], [78, 62]]) ball(g, x, y, 6, 6, '#F0453A');
  }),
  'playground-sandbox': piece(132, 64, g => {
    ball(g, 46, 30, 34, 20, '#FFE29A');
    ball(g, 88, 34, 28, 15, '#FFDA85');
    poly(g, [[88, 4], [112, 4], [108, 28], [92, 28]], '#E8453A');
    stroke(g, '#C9302A', 3, [[88, 6], [100, -1], [112, 6]]);
    stroke(g, '#2F94F0', 6, [[26, 6], [38, 30]]);
    box(g, 0, 30, 132, 34, 8, '#C98E55');
    box(g, 0, 28, 132, 11, 5, '#E3AE72');
    for (const x of [44, 88]) stroke(g, 'rgba(110,60,20,0.35)', 2, [[x, 42], [x, 62]]);
  }, ['top']),
  'playground-bench': piece(128, 80, g => {
    for (const x of [16, 112]) box(g, x - 5, 14, 10, 66, 4, '#4A5570');
    box(g, 10, 10, 108, 62, 8, '#2C6CC0');
    for (const y of [4, 24]) box(g, 2, y, 124, 17, 8, '#3D8FE8');
    box(g, 0, 46, 128, 16, 8, '#57A6F5');
    for (const x of [2, 114]) box(g, x, 34, 12, 14, 5, '#4A5570');
  }),
  'playground-playhouse': piece(104, 112, g => {
    box(g, 74, 8, 12, 30, 3, '#C25A2C');
    box(g, 12, 42, 80, 70, 6, '#FFD98A');
    poly(g, [[0, 48], [52, 2], [104, 48]], linear(g, 2, 48, '#FF6E5E', '#D93C38'));
    box(g, 0, 42, 104, 9, 4, '#FF8A75');
    box(g, 22, 66, 30, 46, 14, '#9A6234');
    knob(g, 45, 90);
    box(g, 62, 62, 22, 22, 5, '#FFFFFF');
    box(g, 65, 65, 16, 16, 3, '#8FD6F5');
  }),
  'playground-tires': piece(100, 84, g => {
    for (const [x, y, c] of [[50, 68, '#E8453A'], [53, 43, '#2F94F0'], [48, 18, '#FFC928']]) {
      box(g, x - 46, y - 14, 92, 30, 15, c);
      ellipse(g, x, y - 6, 25, 6.5, shade(c, -70));
      for (const d of [-28, 0, 28]) stroke(g, 'rgba(255,255,255,0.4)', 4, [[x + d - 3, y + 4], [x + d + 3, y + 11]]);
    }
  }),

  'bathroom-tub': piece(138, 84, g => {
    legs(g, [26, 112], 68, 16, '#E0A41C', 12);
    for (const [x, y, r] of [[34, 24, 15], [56, 18, 18], [82, 22, 15], [102, 26, 12], [46, 30, 13]]) ball(g, x, y, r, r, '#E4F6FF');
    g.beginPath();
    g.moveTo(4, 34); g.lineTo(134, 34);
    g.bezierCurveTo(132, 66, 120, 74, 100, 74); g.lineTo(38, 74);
    g.bezierCurveTo(18, 74, 6, 66, 4, 34);
    g.fillStyle = linear(g, 34, 76, '#FFFFFF', '#C3D5E6');
    g.fill();
    box(g, 0, 28, 138, 13, 6, '#FFFFFF');
    ball(g, 112, 20, 9, 7, '#FFD92E');
  }),
  'bathroom-sink': piece(88, 108, g => {
    stroke(g, '#A8B8C8', 7, [[44, 30], [44, 8], [60, 8], [60, 16]]);
    for (const x of [26, 62]) knob(g, x, 24, 5);
    box(g, 8, 44, 72, 58, 8, '#4FB6C4');
    legs(g, [16, 72], 98, 10, '#2F7F8C');
    for (const x of [14, 46]) box(g, x, 54, 28, 40, 6, '#74CEDA');
    knob(g, 37, 72);
    knob(g, 51, 72);
    box(g, 0, 28, 88, 22, 10, '#FFFFFF');
  }),
  'bathroom-hamper': piece(78, 100, g => {
    ball(g, 30, 18, 20, 12, '#FF97C0');
    ball(g, 52, 16, 18, 13, '#8FD0F0');
    poly(g, [[5, 22], [73, 22], [66, 100], [12, 100]], linear(g, 22, 100, '#DDB176', '#AD7A40'));
    for (const y of [40, 56, 72, 88]) stroke(g, '#F0CF98', 4, [[13, y], [65, y]]);
    for (const x of [24, 39, 54]) stroke(g, '#946330', 3, [[x, 28], [x, 96]]);
    box(g, 0, 16, 78, 13, 6, '#C89458');
  }),
  'bathroom-towels': piece(96, 84, g => {
    ['#6FC3F0', '#FF97C0', '#FFDD5C', '#8FDCC0'].forEach((c, i) => {
      const y = 62 - i * 20;
      const x = i % 2 ? 7 : 2;
      box(g, x, y, 88, 22, 11, c);
      box(g, x + 62, y + 1, 12, 20, 3, '#FFFFFF');
      stroke(g, 'rgba(0,0,0,0.18)', 2, [[x + 8, y + 11], [x + 40, y + 11]]);
    });
  }),
  'bathroom-stool': piece(84, 62, g => {
    for (const s of [-1, 1]) poly(g, [[42 + s * 34, 12], [42 + s * 42, 62], [42 + s * 26, 62], [42 + s * 20, 14]], '#E8AC10');
    box(g, 12, 10, 60, 46, 8, '#F2BC1C');
    box(g, 12, 34, 60, 11, 5, '#FFC928');
    box(g, 0, 2, 84, 17, 8, '#FFD650');
    ellipse(g, 42, 10, 12, 4, '#E8AC10');
  }),
  'bathroom-shelf': piece(90, 116, g => {
    box(g, 6, 10, 78, 102, 8, '#F3D3A6');
    for (const x of [2, 80]) box(g, x, 6, 9, 110, 4, '#B9773F');
    for (const y of [40, 76, 106]) box(g, 0, y, 90, 9, 4, '#D99E62');
    const bottle = (x, y, h, c) => {
      box(g, x, y - h, 18, h, 7, c);
      box(g, x + 5, y - h - 7, 8, 9, 3, '#FFFFFF');
    };
    bottle(14, 40, 26, '#FF7AA8'); bottle(36, 40, 20, '#4FBF55'); bottle(58, 40, 28, '#2F94F0');
    bottle(18, 76, 22, '#FFC928'); bottle(52, 76, 24, '#9B4FD0');
    box(g, 14, 84, 62, 22, 9, '#8FD0F0');
  }),

  'garden-bush': piece(108, 82, g => {
    leaves(g, [[24, 56, 24], [84, 56, 24], [54, 58, 26], [34, 34, 24], [74, 34, 24], [54, 26, 24]], '#43A846');
    for (const [x, y, c] of [[30, 38, '#FF7AA8'], [60, 22, '#FFFFFF'], [80, 46, '#FF7AA8'], [48, 56, '#FFFFFF'], [20, 62, '#FFD02E']]) flower(g, x, y, 5.5, c);
  }),
  'garden-wheelbarrow': piece(124, 86, g => {
    stroke(g, '#8A5A34', 8, [[30, 56], [3, 36]]);
    legs(g, [34], 56, 30, '#8A5A34');
    for (const [x, y, c] of [[40, 24, '#FFD02E'], [60, 14, '#FF7AA8'], [82, 22, '#9B4FD0'], [100, 26, '#FFFFFF']]) {
      ball(g, x, y + 8, 15, 12, '#43A846');
      flower(g, x, y, 7, c);
    }
    poly(g, [[14, 30], [122, 30], [100, 66], [36, 66]], linear(g, 30, 66, '#FF6E5E', '#C9302A'));
    box(g, 10, 28, 114, 9, 4, '#FF8A75');
    ellipse(g, 92, 70, 16, 16, '#3A3440');
    ellipse(g, 92, 70, 7, 7, '#D8D8E0');
  }),
  'garden-pots': piece(80, 112, g => {
    ball(g, 40, 22, 22, 12, '#43A846');
    flower(g, 30, 14, 7, '#FF7AA8');
    flower(g, 50, 12, 7, '#FFFFFF');
    [[76, 34, 66], [48, 32, 60], [22, 30, 52]].forEach(([y, h, w]) => {
      poly(g, [[40 - w / 2, y + 8], [40 + w / 2, y + 8], [40 + w * 0.36, y + h], [40 - w * 0.36, y + h]], linear(g, y, y + h, '#F08A55', '#B9542A'));
      box(g, 40 - w / 2 - 4, y, w + 8, 11, 4, '#F59A66');
    });
  }),
  'garden-wateringcan': piece(116, 86, g => {
    stroke(g, '#2872C4', 9, [[40, 30], [44, 6], [72, 6], [78, 30]]);
    stroke(g, '#2872C4', 8, [[28, 36], [8, 42], [12, 66], [30, 72]]);
    poly(g, [[82, 52], [106, 20], [114, 28], [86, 68]], '#2F85DE');
    ball(g, 108, 22, 8, 12, '#57A6F5', 0.75);
    box(g, 26, 26, 64, 60, 16, '#3D94F0');
    box(g, 24, 24, 68, 10, 5, '#6FB4FF');
    flower(g, 58, 56, 8, '#FFFFFF');
  }),
  'garden-pumpkins': piece(118, 82, g => {
    const pumpkin = (x, y, rx, ry, c) => {
      box(g, x - 4, y - ry - 7, 8, 12, 3, '#4E8A2E');
      ball(g, x - rx * 0.5, y, rx * 0.55, ry * 0.95, c);
      ball(g, x + rx * 0.5, y, rx * 0.55, ry * 0.95, c);
      ball(g, x, y, rx * 0.6, ry, c);
    };
    pumpkin(60, 30, 30, 22, '#FFB02E');
    pumpkin(32, 58, 32, 24, '#F58320');
    pumpkin(88, 60, 30, 22, '#F9952A');
  }),
  'garden-birdhouse': piece(118, 100, g => {
    // the sheet's wide wooden dog house
    box(g, 12, 42, 94, 58, 6, '#D99E62');
    for (const y of [58, 74, 88]) stroke(g, 'rgba(120,70,25,0.35)', 2, [[14, y], [104, y]]);
    poly(g, [[0, 48], [22, 6], [96, 6], [118, 48]], linear(g, 6, 48, '#FF6E5E', '#C9302A'));
    box(g, 0, 43, 118, 8, 4, '#FF8A75');
    box(g, 40, 58, 38, 42, 19, '#5A3418');
    box(g, 44, 26, 30, 12, 6, '#FFF3DC');
    ellipse(g, 59, 32, 7, 3.5, '#C9A46A');
  }),
};

const pieceSprites = new Map();
const pieceProfiles = new Map();

function pieceAspect(name) {
  const t = artTrim(name);
  return t ? t.w / t.h : PIECES[name].w / PIECES[name].h;
}

function paintPiece(ctx, name, x, y, w, h) {
  if (artReady(name)) { drawArt(ctx, name, x, y, w, h); return; }
  const p = PIECES[name];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / p.w, h / p.h);
  p.paint(ctx);
  ctx.restore();
}

/** Drawn pieces are painted once per size and reused. */
function drawPiece(ctx, name, x, y, w, h, px = 1) {
  if (artReady(name) || typeof document === 'undefined' || !document.createElement) {
    paintPiece(ctx, name, x, y, w, h);
    return;
  }
  const pad = w * 0.04;   // room for rounded edges that reach past the box
  const cw = Math.ceil((w + pad * 2) * px), ch = Math.ceil((h + pad * 2) * px);
  const key = name + '|' + cw + 'x' + ch;
  let c = pieceSprites.get(key);
  if (!c) {
    if (pieceSprites.size > 24) pieceSprites.clear();
    c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    g.scale(px, px);
    paintPiece(g, name, pad, pad, w, h);
    pieceSprites.set(key, c);
  }
  ctx.drawImage(c, x - pad, y - pad, cw / px, ch / px);
}

/**
 * The outline of a piece, so a toy peeks from its real edge: for each column the
 * top (0..1), for each row the left and right. null means nothing is there.
 */
function pieceProfile(name) {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const key = name + (artReady(name) ? '|art' : '');
  if (pieceProfiles.has(key)) return pieceProfiles.get(key);
  let profile = null;
  try {
    const n = 48;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    paintPiece(g, name, 0, 0, n, n);
    const data = g.getImageData(0, 0, n, n).data;
    const solid = (x, y) => data[(y * n + x) * 4 + 3] > 120;
    const at = [...Array(n).keys()];
    profile = {
      top: at.map(x => { const y = at.find(y => solid(x, y)); return y === undefined ? null : y / n; }),
      left: at.map(y => { const x = at.find(x => solid(x, y)); return x === undefined ? null : x / n; }),
      right: at.map(y => { for (let x = n - 1; x >= 0; x--) if (solid(x, y)) return (x + 1) / n; return null; }),
    };
  } catch { /* a page opened from a file cannot read its pixels */ }
  pieceProfiles.set(key, profile);
  return profile;
}

'use strict';

// Little stars and dots. No words: players may not read.

const particles = [];

function spawn(x, y, speed, up, life, r, color) {
  const a = Math.random() * Math.PI * 2;
  const sp = speed * (0.4 + Math.random() * 0.6);
  const l = life * (0.7 + Math.random() * 0.5);
  particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - up, life: l, max: l, r: r * (0.6 + Math.random() * 0.7), color });
}

function spawnBurst(x, y, count = 16) {
  if (save.reducedMotion) return;
  const colors = ['#FFE14D', '#FF7FB4', '#7DE0FF', '#9BF07A', '#FFFFFF'];
  for (let i = 0; i < count; i++) spawn(x, y, 220, 60, 0.6, 9, colors[i % colors.length]);
}

/** A few twinkles. In calm motion they stay where they are. */
function spawnSparkle(x, y) {
  const calm = save.reducedMotion;
  for (let i = 0; i < (calm ? 3 : 7); i++) {
    spawn(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30, calm ? 0 : 40, calm ? 0 : 30, 0.6, 8, i % 2 ? '#FFF15C' : '#FFFFFF');
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    if (!save.reducedMotion) p.vy += 160 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max * 1.5));
    ctx.translate(p.x, p.y);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const r = i % 2 ? p.r * 0.32 : p.r;
      if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.moveTo(r, 0);
    }
    ctx.closePath();
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(190, 120, 0, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }
}

function clearParticles() {
  particles.length = 0;
}

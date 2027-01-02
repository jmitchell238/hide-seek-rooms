'use strict';

// Recorded effects (js/clips.js) with the made-up beeps below as stand-ins, and the music.

let audioCtx = null;

function ensureAudio() {
  if (!save.soundOn) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone({ freq = 440, dur = 0.12, type = 'sine', gain = 0.05, slide = 0, delay = 0 } = {}) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.linearRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function synthClick() { tone({ freq: 520, dur: 0.05, type: 'square', gain: 0.02 }); }
function synthFind() {
  tone({ freq: 523, dur: 0.1, type: 'sine', gain: 0.045, slide: 80 });
  tone({ freq: 659, dur: 0.12, type: 'triangle', gain: 0.04, delay: 0.06 });
  tone({ freq: 784, dur: 0.14, type: 'sine', gain: 0.03, delay: 0.12 });
}
function synthMiss() {
  tone({ freq: 280, dur: 0.08, type: 'sine', gain: 0.02, slide: -30 });
}
function synthHint() {
  tone({ freq: 880, dur: 0.06, type: 'sine', gain: 0.02, slide: 40 });
}
function synthWin() {
  tone({ freq: 523, dur: 0.1, type: 'sine', gain: 0.04 });
  tone({ freq: 659, dur: 0.1, type: 'sine', gain: 0.04, delay: 0.09 });
  tone({ freq: 784, dur: 0.12, type: 'triangle', gain: 0.045, delay: 0.18 });
  tone({ freq: 1046, dur: 0.18, type: 'sine', gain: 0.035, delay: 0.28 });
}

const sfx = createSfx({ clips: SFX_CLIPS, context: ensureAudio });
const music = createMusic({ game: 'hide-seek-rooms', tracks: MUSIC_TRACKS, enabled: () => save.musicOn });

function sfxClick() { sfx.play('click', synthClick); }
function sfxFind() { sfx.play('find', synthFind); }
function sfxMiss() { sfx.play('miss', synthMiss); }
function sfxHint() { sfx.play('hint', synthHint); }
function sfxWin() { sfx.play('win', synthWin); }
/** The curtain between one room and the next. */
function sfxCurtain() { sfx.play('curtain'); }

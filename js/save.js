'use strict';

const defaultSave = () => ({
  muted: false,        // both switches off (kept for saves from before this version)
  musicOn: true,
  soundOn: true,
  reducedMotion: false,
  finds: 0,
  roomsDone: 0,
  mode: 'cozy',
  unlocked: 1, // how many room indices unlocked (progress)
  taught: false,     // has ever found a toy (the first room hints sooner)
});

/** The device's own motion setting, used only when there is no save yet. */
function prefersLessMotion() {
  return !!(typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function newSave() {
  return Object.assign(defaultSave(), { reducedMotion: prefersLessMotion() });
}

let save = defaultSave();

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) { save = newSave(); return save; }
    const stored = JSON.parse(raw);
    save = Object.assign(defaultSave(), stored);
    // An old muted save stays quiet: both switches start off.
    if (stored.musicOn === undefined) save.musicOn = !stored.muted;
    if (stored.soundOn === undefined) save.soundOn = !stored.muted;
    if (stored.taught === undefined) save.taught = (stored.finds | 0) > 0 || (stored.roomsDone | 0) > 0;
    if (!MODE_ORDER.includes(save.mode)) save.mode = 'cozy';
    save.unlocked = Math.max(1, Math.min(ROOMS.length, save.unlocked | 0));
  } catch { save = newSave(); }
  return save;
}

function persistSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* */ }
}

function recordFind() {
  save.finds = (save.finds | 0) + 1;
  persistSave();
}

function recordRoom() {
  save.roomsDone = (save.roomsDone | 0) + 1;
  if ((save.unlocked | 0) < ROOMS.length) {
    save.unlocked = (save.unlocked | 0) + 1;
  }
  persistSave();
}

function markTaught() {
  if (save.taught) return;
  save.taught = true;
  persistSave();
}

function setAudio(which, on) {
  save[which] = !!on;
  save.muted = !save.musicOn && !save.soundOn;
  persistSave();
}
function setMusic(v) { setAudio('musicOn', v); }
function setSound(v) { setAudio('soundOn', v); }
function setReducedMotion(v) { save.reducedMotion = !!v; persistSave(); }
function setMode(id) {
  if (MODE_ORDER.includes(id)) { save.mode = id; persistSave(); }
}

loadSave();

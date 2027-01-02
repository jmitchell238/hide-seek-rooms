'use strict';

const cv = document.getElementById('cv');
let ctx = null;
let last = performance.now();
let activePointerId = null;

/** Screen-edge space taken by notches and home bars, in screen pixels. */
function safeInsets() {
  const probe = document.getElementById('safeProbe');
  if (!probe) return undefined;
  const s = getComputedStyle(probe);
  return {
    top: parseFloat(s.paddingTop) || 0,
    right: parseFloat(s.paddingRight) || 0,
    bottom: parseFloat(s.paddingBottom) || 0,
    left: parseFloat(s.paddingLeft) || 0,
  };
}

let sizeKey = '';

function resizeCanvas() {
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const key = vw + 'x' + vh + '@' + dpr;
  if (key !== sizeKey) {
    sizeKey = key;
    clearParticles();   // their positions belong to the old screen shape
    pieceSprites.clear();
    shadowCache.clear();
    roomCache = null;
  }
  setView(vw, vh, safeInsets(), dpr);
  cv.style.width = vw + 'px';
  cv.style.height = vh + 'px';
  cv.width = Math.round(vw * dpr);
  cv.height = Math.round(vh * dpr);
  ctx = cv.getContext('2d');
  ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, 0, 0);
}

function eventToStage(e) {
  const rect = cv.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

function setScreen(name) {
  document.body.dataset.screen = name;
  document.querySelectorAll('.screen').forEach(el => {
    el.classList.toggle('hidden', el.dataset.screen !== name);
  });
  document.querySelectorAll('.play-chrome').forEach(el => {
    el.classList.toggle('hidden', name !== 'play');
  });
}

/** Swap drawn stand-ins for pictures that have loaded. */
function applyDomArt() {
  document.querySelectorAll('img[data-art]').forEach(img => {
    const name = img.dataset.art;
    if (!artReady(name)) return;
    img.src = ART[name];
    img.classList.remove('hidden');
    img.parentElement.querySelector('.art-fallback')?.classList.add('hidden');
  });
}

/** The mode cards and the puppy, drawn until their pictures arrive. */
function paintDomPictures() {
  document.querySelectorAll('.mode-chip').forEach(btn => {
    const c = btn.querySelector('canvas');
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    paintModePic(g, btn.dataset.mode, c.width, c.height);
  });
  document.querySelectorAll('canvas.mascot').forEach(c => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    paintMascot(g, c.width);
  });
}

function updateMenu() {
  for (const [id, on, yes, no] of [
    ['musicBtn', save.musicOn, '🎵 Music on', '🎵 Music off'],
    ['soundBtn', save.soundOn, '🔊 Sounds on', '🔇 Sounds off'],
  ]) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.textContent = on ? yes : no;
    el.setAttribute?.('aria-pressed', String(on));
  }
  const motionBtn = document.getElementById('motionBtn');
  if (motionBtn) motionBtn.textContent = save.reducedMotion ? '🐢 Calm motion' : '✨ Full motion';
  document.body.classList.toggle('calm', !!save.reducedMotion);
  document.querySelectorAll('.mode-chip').forEach(btn => {
    const on = btn.dataset.mode === save.mode;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function openSheet(open) {
  showCredits(false);
  document.getElementById('sheet').classList.toggle('hidden', !open);
  document.getElementById(open ? 'btnClose' : 'btnGear').focus({ preventScroll: true });
}

/** The credits take the settings' place in the card. */
function showCredits(on) {
  document.getElementById('creditsPanel').classList.toggle('hidden', !on);
  document.getElementById('settingsRows').classList.toggle('hidden', on);
  document.getElementById('btnCredits').textContent = on ? '← Back' : 'Credits';
  document.getElementById('btnCredits').setAttribute?.('aria-expanded', String(on));
}

function reloadIfPending() {
  if (window.__pendingReload) {
    window.__pendingReload = false;
    window.__reloaded = true;
    location.reload();
  }
}

function showMenu() {
  enterMenu();
  updateMenu();
  setScreen('menu');
  reloadIfPending();
}

function showPlay() {
  setScreen('play');
  enterPlay(save.mode);
}

function paintWin() {
  const c = document.getElementById('winToys');
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  paintWinToys(g, sessionToys, c.width, c.height);
}

function showWin() {
  setScreen('win');
  paintWin();
  document.getElementById('btnAgain').focus({ preventScroll: true });
  reloadIfPending();
}

const _enterWin = enterWin;
enterWin = function () {
  _enterWin();
  showWin();
};

function frame(now) {
  const dt = Math.max(0, Math.min(0.033, (now - last) / 1000));
  last = now;
  // Some phones report the new size late after turning.
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!ctx || sizeKey !== window.innerWidth + 'x' + window.innerHeight + '@' + dpr) resizeCanvas();

  if (state === 'play') updatePlay(dt);
  else if (state === 'win') updateWin(dt);
  else {
    roomPhase += dt;
    updateParticles(dt);
  }

  ctx.clearRect(0, 0, W, H);
  if (state === 'play') drawPlay(ctx);
  else if (state === 'win') drawWinScene(ctx);
  else drawMenuBackdrop(ctx);

  requestAnimationFrame(frame);
}

function onPointerDown(e) {
  if (state !== 'play') return;
  if (activePointerId != null) return;
  activePointerId = e.pointerId;
  const { x, y } = eventToStage(e);
  onTap(x, y);
  e.preventDefault();
}

function onPointerUp(e) {
  if (e.pointerId !== activePointerId) return;
  activePointerId = null;
  e.preventDefault();
}

function wireUi() {
  const on = (id, fn) => document.getElementById(id)?.addEventListener('click', fn);
  const play = () => {
    ensureAudio();
    sfxClick();
    showPlay();
  };
  on('btnPlay', play);
  on('btnAgain', play);
  on('btnGear', () => { sfxClick(); openSheet(true); });
  on('btnClose', () => { sfxClick(); openSheet(false); });
  on('sheet', e => { if (e.target.id === 'sheet') openSheet(false); });
  on('btnHow', () => {
    const hidden = document.getElementById('howPanel').classList.toggle('hidden');
    document.getElementById('btnHow').setAttribute('aria-expanded', String(!hidden));
    sfxClick();
  });
  on('musicBtn', () => { setMusic(!save.musicOn); music.refresh(); sfxClick(); updateMenu(); });
  on('soundBtn', () => { setSound(!save.soundOn); sfxClick(); updateMenu(); });
  on('btnCredits', () => { showCredits(document.getElementById('creditsPanel').classList.contains('hidden')); sfxClick(); });
  on('motionBtn', () => {
    setReducedMotion(!save.reducedMotion);
    sfxClick();
    updateMenu();
  });
  document.querySelectorAll('.mode-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      setMode(btn.dataset.mode);
      sfxClick();
      updateMenu();
    });
  });
  on('btnMenu', () => { sfxClick(); showMenu(); });
  on('btnMenuWin', () => { sfxClick(); showMenu(); });
  on('btnHub', () => {
    window.location.href = 'https://jmitchell238.github.io/arcade-hub/';
  });

  cv.addEventListener('pointerdown', onPointerDown, { passive: false });
  window.addEventListener('pointerup', onPointerUp, { passive: false });
  window.addEventListener('pointercancel', onPointerUp, { passive: false });
  cv.addEventListener('touchstart', e => {
    if (state === 'play') e.preventDefault();
  }, { passive: false });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) activePointerId = null;
  });

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('sheet').classList.contains('hidden')) openSheet(false);
    else if (state === 'play' || state === 'win') showMenu();
  });
}

function setVersionTags() {
  const label = GAME_NAME + ' ' + GAME_VERSION_LABEL;
  document.querySelectorAll('#versionTag, #versionMenu').forEach(el => {
    if (el) el.textContent = label;
  });
}

/** Reload when idle; defer mid-play so a round isn't interrupted. */
function safeReloadForUpdate() {
  if (window.__reloaded) return;
  if (state === 'play') {
    window.__pendingReload = true;
    return;
  }
  window.__reloaded = true;
  location.reload();
}

function activateWaitingWorker(reg) {
  if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
}

function watchInstallingWorker(reg) {
  const worker = reg.installing;
  if (!worker) return;
  worker.addEventListener('statechange', () => {
    if (worker.state === 'installed' && navigator.serviceWorker.controller) {
      worker.postMessage({ type: 'SKIP_WAITING' });
    }
  });
}

function registerSw() {
  if (!('serviceWorker' in navigator)) return;
  if (!(location.protocol === 'https:' || location.hostname === 'localhost' ||
        location.hostname === '127.0.0.1')) return;

  navigator.serviceWorker.register('./sw.js').then(reg => {
    activateWaitingWorker(reg);
    if (reg.installing) watchInstallingWorker(reg);
    reg.addEventListener('updatefound', () => watchInstallingWorker(reg));

    const checkForUpdate = () => { reg.update().catch(() => {}); };
    checkForUpdate();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) checkForUpdate();
    });
    window.addEventListener('focus', checkForUpdate);
    setInterval(checkForUpdate, 60 * 1000);

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      safeReloadForUpdate();
    });
  }).catch(err => console.warn('[sw] register failed', err));

  // Extra safety: if config.js on the network is newer than this page, reload.
  function checkRemoteVersion() {
    if (state === 'play') return;
    fetch('js/config.js', { cache: 'no-store' })
      .then(r => r.ok ? r.text() : '')
      .then(text => {
        const m = text.match(/GAME_VERSION\s*=\s*['"]([^'"]+)['"]/);
        if (m && m[1] && m[1] !== GAME_VERSION) safeReloadForUpdate();
      })
      .catch(() => {});
  }
  checkRemoteVersion();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkRemoteVersion();
  });
  setInterval(checkRemoteVersion, 2 * 60 * 1000);
}

wireUi();
setVersionTags();
document.getElementById('creditsPanel').innerHTML = creditsHtml(MUSIC_TRACKS, SFX_CREDITS);
music.listen();
sfx.preload();
// A picture that arrives later replaces its stand-in; one that fails is never missed.
onArtLoad(() => {
  shadowCache.clear();
  layoutScene();
  applyDomArt();
  paintDomPictures();
  if (state === 'win') paintWin();
});
// What is seen first loads first; the other rooms follow.
loadArt(['mascot', 'logo', ...TOYS.map(t => 'toy-' + t.id), ...roomArt(nextStart), ...roomArt(nextStart + 1)]);
setTimeout(() => loadArt(Object.keys(ART)), 2500);
resizeCanvas();
paintDomPictures();
showMenu();
requestAnimationFrame(frame);
registerSw();

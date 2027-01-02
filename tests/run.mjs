#!/usr/bin/env node
/**
 * Hide & Seek Rooms tests (no browser, no dependencies).
 * Run: node tests/run.mjs
 */
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { soundTests } from './sound.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
let failed = 0;
const ok = (c, m) => { if (c) passed++; else { console.error('  ✗', m); failed++; } };
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const exists = f => fs.existsSync(path.join(root, f));
/** A failing block reports one failure and lets the rest run. */
const group = (name, fn) => {
  console.log('• ' + name);
  try { fn(); } catch (e) { ok(false, `${name}: ${e.message}`); }
};

const SCRIPTS = ['config', 'save', 'tracks', 'clips', 'music', 'sfx', 'audio', 'layout', 'art', 'particles', 'toys', 'pieces', 'game', 'draw', 'main'];
const SIZES = [[320, 568], [390, 844], [844, 390], [1024, 768], [1440, 900], [568, 320], [768, 1024]];
const MODE_IDS = ['free', 'cozy', 'seek', 'pro'];
const ITEMS = {
  bedroom: ['bed', 'nightstand', 'wardrobe', 'toybox', 'pillows', 'beanbag'],
  kitchen: ['fridge', 'oven', 'table', 'cabinet', 'basket', 'chair'],
  living: ['sofa', 'armchair', 'bookshelf', 'plant', 'tv', 'ottoman'],
  playground: ['slide', 'tree', 'sandbox', 'bench', 'playhouse', 'tires'],
  bathroom: ['tub', 'sink', 'hamper', 'towels', 'stool', 'shelf'],
  garden: ['bush', 'wheelbarrow', 'pots', 'wateringcan', 'pumpkins', 'birdhouse'],
};
const TOY_IDS = ['star', 'ball', 'teddy', 'duck', 'cookie', 'car', 'balloon', 'book', 'apple', 'bone', 'fish', 'sock'];
const PIECE_NAMES = Object.entries(ITEMS).flatMap(([r, list]) => list.map(i => `${r}-${i}`));
const ART_NAMES = [...Object.keys(ITEMS).map(r => `room-${r}`), ...PIECE_NAMES, ...TOY_IDS.map(t => `toy-${t}`), 'mascot', 'logo'];
const KEY = 'hide-seek-rooms-save-v1';

function fakeCtx(log, words) {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad;
      if (k === 'drawImage') return img => { log.push(img && img.src); };
      if (k === 'fillText' || k === 'strokeText') return t => { words.push(t); };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
}

function makeGame({ stored, reduce = false, images = false } = {}) {
  const store = {};
  if (stored !== undefined) store[KEY] = JSON.stringify(stored);
  const sandbox = {
    console,
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
    },
    window: { matchMedia: () => ({ matches: reduce }) },
  };
  if (images) {
    sandbox.Image = class {
      set src(v) { this._src = v; this.complete = true; this.naturalWidth = 1024; this.naturalHeight = 1024; this.onload && this.onload(); }
      get src() { return this._src; }
    };
  }
  const context = vm.createContext(sandbox);
  for (const s of SCRIPTS.filter(s => s !== 'main')) {
    vm.runInContext(read(`js/${s}.js`), context, { filename: `${s}.js` });
  }
  const run = code => vm.runInContext(code, context);
  const json = code => JSON.parse(run(`JSON.stringify(${code})`));
  run(`
    var hidden = () => spots.filter(s => s.toy && !s.found);
    var empties = () => spots.filter(s => !s.toy);
    var tapPiece = s => onTap(s.rect.x + s.rect.w / 2, s.rect.y + s.rect.h / 2);
    var findAll = () => { for (const s of hidden()) tapPiece(s); };
    var board = () => JSON.stringify([roomIndex, roomNum, spots.map(s => [s.name, s.side, s.toy && s.toy.id, s.found]), row.map(r => r.toy.id)]);
  `);
  return { run, json, store, context };
}

const advance = (g, seconds) => g.run(`for (let i = 0; i < ${Math.round(seconds * 100)}; i++) { if (state === 'play') updatePlay(0.01); }`);
const start = (g, mode, vw = 390, vh = 844) => g.run(`setView(${vw}, ${vh}); enterPlay('${mode}');`);

group('files and version', () => {
  const req = ['index.html', 'css/style.css', ...SCRIPTS.map(s => `js/${s}.js`), 'manifest.webmanifest', 'sw.js',
    'icons/icon-192.png', 'icons/icon-512.png', 'apple-touch-icon.png', 'art/cover.jpg'];
  for (const f of req) ok(exists(f), `exists ${f}`);
  const sw = read('sw.js');
  ok(/GAME_VERSION = '1\.2\.000'/.test(read('js/config.js')), 'GAME_VERSION is 1.2.000');
  ok(sw.includes("'hide-seek-rooms-1.2.000'"), 'SW cache matches');
  for (const s of SCRIPTS) ok(sw.includes(`'./js/${s}.js'`), `sw.js caches js/${s}.js`);
  const man = JSON.parse(read('manifest.webmanifest'));
  ok(man.display === 'standalone' && man.orientation === 'any', 'installed app may be turned sideways');
});

group('page', () => {
  const html = read('index.html');
  let last = -1;
  for (const s of SCRIPTS) {
    const i = html.indexOf(`js/${s}.js`);
    ok(i > last, `order ${s}.js`);
    last = i;
  }
  for (const id of ['btnPlay', 'btnHub', 'musicBtn', 'soundBtn', 'btnCredits', 'motionBtn', 'btnGear', 'btnMenu', 'btnAgain', 'btnMenuWin', 'btnHow']) {
    ok(new RegExp(`<button[^>]*id="${id}"`).test(html), `button ${id}`);
  }
  ok(read('js/main.js').includes('https://jmitchell238.github.io/arcade-hub/'), 'hub address');
  for (const m of MODE_IDS) ok(new RegExp(`data-mode="${m}"[^>]*aria-label=`).test(html), `mode card ${m} has a label`);
  ok(html.includes('data-art="logo"') && (html.match(/data-art="mascot"/g) || []).length === 2, 'logo, and mascot by Play and on the win screen');
  ok(!/Tap the hidden toys|statFinds/.test(html), 'no counters or instructions on the menu');
  const css = read('css/style.css');
  ok(css.includes(':focus-visible') && css.includes('safe-area-inset'), 'focus and safe areas');
});

group('pictures', () => {
  const g = makeGame();
  const sw = read('sw.js');
  for (const [name, file] of Object.entries(g.json('ART'))) {
    ok(ART_NAMES.includes(name), `ART ${name} is a manifest name`);
    ok(exists(file), `ART ${name} exists`);
    ok(sw.includes(`'./${file}'`), `ART ${name} is in sw.js`);
  }
  const names = g.json('ROOMS.flatMap(r => r.pieces.map(p => r.id + "-" + p))');
  ok(JSON.stringify([...names].sort()) === JSON.stringify([...PIECE_NAMES].sort()), 'every furniture picture name is placed in its room');
  ok(g.run(`${JSON.stringify(PIECE_NAMES)}.every(n => PIECES[n])`), 'every piece has a drawn stand-in');
  ok(g.run(`${JSON.stringify(TOY_IDS)}.every(n => TOY_ART[n])`), 'every toy has a drawn stand-in');
  ok(g.run(`roomArt(0).length === 7 && roomArt(0)[0] === 'room-' + ROOMS[0].id`), 'a room knows its seven pictures');
});

group('screen geometry', () => {
  const g = makeGame();
  const smallest = {};
  for (const [vw, vh] of SIZES) {
    for (const m of MODE_IDS) {
      for (let room = 0; room < 6; room++) {
        start(g, m, vw, vh);
        g.run(`roomIndex = ${room}; layoutRoom();`);
        const at = `${m} room ${room} ${vw}x${vh}`;
        const r = g.json(`({ W, H, scale: view.scale, hud: geo.hud, btn: MENU_BUTTON_PX / view.scale, floorY: geo.floorY,
          spots: spots.map(s => ({ rect: s.rect, toy: s.toy && s.toy.id, box: s.box, side: s.side, b: spotBounds(s) })) })`);
        ok(Math.abs(r.W * r.scale - vw) < 1e-6 && Math.abs(r.H * r.scale - vh) < 1e-6, `${at}: fills the window`);
        ok(r.spots.length === 6, `${at}: six pieces`);
        ok(r.spots.every(s => s.b.x >= 0 && s.b.x + s.b.w <= r.W + 1e-6 && s.b.y >= r.hud.bottom - 1e-6 && s.b.y + s.b.h <= r.H + 1e-6), `${at}: all on screen, under the toy row`);
        ok(r.spots.every((a, i) => r.spots.every((c, j) => i === j ||
          a.b.x + a.b.w <= c.b.x + 1e-6 || c.b.x + c.b.w <= a.b.x + 1e-6 || a.b.y + a.b.h <= c.b.y + 1e-6 || c.b.y + c.b.h <= a.b.y + 1e-6)), `${at}: no two places overlap`);
        const d = Math.min(...r.spots.map(s => Math.min(s.b.w, s.b.h) * r.scale));
        ok(d >= 44, `${at}: smallest target ${d.toFixed(0)} px`);
        smallest[m] = Math.min(smallest[m] ?? 1e9, d);
        for (const s of r.spots.filter(s => s.toy)) {
          const R = s.rect, B = s.box;
          const shown = s.side === 'top' ? (R.y - B.y) / B.h : s.side === 'left' ? (R.x - B.x) / B.w : (B.x + B.w - R.x - R.w) / B.w;
          ok(shown >= 0.25 && shown <= 0.4, `${at}: toy peeks ${(shown * 100).toFixed(0)}% from the ${s.side}`);
        }
        const s = r.hud.slot / 2;
        ok(r.hud.slots.length === g.run('row.length') && r.hud.slots.every(p => p.x - s >= 0 && p.x + s <= r.W && p.y - s >= 0 && (p.x - s >= 8 + r.btn || p.y - s >= 8 + r.btn)),
          `${at}: toy row on screen and clear of the menu button`);
        ok(r.hud.houses.length === g.run('roomsTarget') && r.hud.houses.every(p => p.x > 0 && p.x < r.W), `${at}: one house per room`);
      }
    }
  }
  console.log('  smallest target px per mode:', Object.entries(smallest).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
  g.run(`setView(844, 390, { top: 0, right: 47, bottom: 21, left: 47 }); enterPlay('pro');`);
  ok(g.run('spots.map(spotBounds).every(b => b.x >= insets.left && b.x + b.w <= W - insets.right && b.y + b.h <= H - insets.bottom)'), 'notches are kept clear');
  start(g, 'pro', 390, 844);
  ok(g.run('spots.every(s => Math.max(s.rect.w, s.rect.h) * view.scale >= 100)'), 'furniture is big on a phone');
});

group('rules', () => {
  const g = makeGame();
  for (const [m, n, rooms] of [['free', 3, 0], ['cozy', 3, 4], ['seek', 4, 6], ['pro', 5, 8]]) {
    start(g, m);
    ok(g.run('hidden().length') === n && g.run('row.length') === n && g.run('roomsTarget') === rooms, `${m}: ${n} toys, ${rooms} rooms`);
    ok(g.run('new Set(row.map(r => r.toy.id)).size === row.length'), `${m}: all toys differ`);
  }
  start(g, 'cozy');
  g.run('tapPiece(empties()[0])');
  ok(g.run('empties()[0].wobble > 0 && hidden().length === 3 && save.finds === 0'), 'an empty piece wobbles, nothing lost');
  g.run('var s = hidden()[0]; tapPiece(s)');
  ok(g.run('s.found && save.finds === 1 && sessionFinds === 1'), 'tapping the furniture finds the toy');
  g.run('var t = hidden()[0]; var b = t.box; onTap(t.side === "right" ? b.x + b.w - 2 : b.x + 2, t.side === "top" ? b.y + 2 : b.y + b.h / 2)');
  ok(g.run('t.found'), 'tapping the peeking tip finds it');
  g.run('var u = hidden()[0]; var ub = spotBounds(u); onTap(ub.x + ub.w / 2, ub.y + ub.h + 10 / view.scale)');
  ok(g.run('u.found'), 'a near miss counts');
  start(g, 'cozy');
  g.run('onTap(3, geo.hud.bottom + 1)');
  ok(g.run('hidden().length === 3'), 'a far tap finds nothing');
  start(g, 'cozy');
  g.run('var s = hidden()[0]; tapPiece(s)');
  ok(g.run('!row.find(r => r.toy === s.toy).done'), 'the slot waits for the toy to arrive');
  advance(g, 0.8);
  ok(g.run('row.find(r => r.toy === s.toy).done'), 'then fills');
  g.run('var n = save.finds; tapPiece(s)');
  ok(g.run('save.finds === n'), 'a found place counts once');
});

group('turning the device', () => {
  const g = makeGame();
  start(g, 'pro');
  g.run('tapPiece(hidden()[0]); tapPiece(hidden()[0]);');
  const before = g.run('board()');
  g.run('setView(844, 390)');
  ok(g.run('board()') === before, 'sideways keeps the room and the finds');
  advance(g, 0.3);
  g.run('setView(390, 844)');
  advance(g, 1);
  ok(g.run('board()') === before && g.run('row.filter(r => r.done).length === 2'), 'and back, mid-flight');
  g.run('findAll(); setView(844, 390);');
  advance(g, 1.7);
  ok(g.run('roomNum === 1 && hidden().length === 5'), 'turning during the celebration still reaches the next room');
});

group('finishing a room', () => {
  const g = makeGame();
  start(g, 'cozy');
  const first = g.run('roomIndex');
  g.run('findAll()');
  advance(g, 1.0);
  ok(g.run('roomNum === 0'), 'the toys are seen first');
  g.run('tapPiece(empties()[0])');
  ok(g.run('empties()[0].wobble === 0'), 'no touching while the room ends');
  advance(g, 0.6);
  ok(g.run('roomNum === 1 && hidden().length === 3') && g.run('roomIndex') === (first + 1) % 6, 'next room within 1.6 s');
  ok(g.run('save.roomsDone === 1 && save.unlocked === 2'), 'room is recorded');

  g.run('findAll()');
  advance(g, 0.5);
  g.run('enterMenu(); enterPlay("cozy");');
  advance(g, 3);
  ok(g.run('roomNum === 0 && hidden().length === 3 && celebrateT < 0 && curtainT === 0'), 'menu then Play: no stale next room');

  start(g, 'cozy');
  for (let i = 0; i < 4; i++) { g.run('findAll()'); advance(g, 1.8); }
  ok(g.run(`state === 'win' && sessionFinds === 12 && sessionToys.length >= 3`), 'four rooms reach the win screen');
  start(g, 'free');
  for (let i = 0; i < 10; i++) { g.run('findAll()'); advance(g, 1.8); }
  ok(g.run(`state === 'play' && roomsTarget === 0`), 'Free Play never ends');

  const calm = makeGame({ reduce: true });
  start(calm, 'cozy');
  calm.run('var s = hidden()[0]; tapPiece(s)');
  ok(calm.run('row.find(r => r.toy === s.toy).done'), 'calm motion: no flight');
  calm.run('findAll()');
  advance(calm, 1.6);
  ok(calm.run('roomNum === 1 && curtainT === 0'), 'calm motion: no curtain');
});

group('saves and hint', () => {
  const old = { muted: true, reducedMotion: false, finds: 37, roomsDone: 6, mode: 'pro', unlocked: 4 };
  const g = makeGame({ stored: old, reduce: true });
  const s = g.json('save');
  ok(Object.keys(old).every(k => s[k] === old[k]), 'an old save keeps its values');
  ok(s.taught === true, 'a player with finds is not new');
  start(g, 'pro');
  ok(g.run('hintDelay') === 7 && g.run('hintTarget()') === null, 'old player: hint after 7 s');
  advance(g, 7.1);
  ok(g.run('!!hintTarget().toy && !hintTarget().found'), 'the hint points at a hiding place');
  const fresh = makeGame();
  ok(fresh.run('save.taught === false && save.reducedMotion === false && save.mode === "cozy"'), 'new save');
  start(fresh, 'cozy');
  ok(fresh.run('hintDelay') === 1.5, 'first room ever: hint after 1.5 s');
  fresh.run('tapPiece(hidden()[0])');
  ok(fresh.run('hintDelay === 7 && save.taught === true'), 'after the first find the hint waits');
  ok(JSON.parse(fresh.store[KEY]).taught === true, 'and that is saved');
});

group('drawing, with and without pictures', () => {
  const drawAll = (g, log, words) => {
    g.context.testCtx = fakeCtx(log, words);
    for (const [vw, vh] of [[390, 844], [1440, 900]]) {
      start(g, 'pro', vw, vh);
      for (let room = 0; room < 6; room++) {
        g.run(`roomIndex = ${room}; layoutRoom(); drawMenuBackdrop(testCtx); drawPlay(testCtx); tapPiece(empties()[0]); tapPiece(hidden()[0]);`);
        for (let i = 0; i < 4; i++) { advance(g, 0.15); g.run('drawPlay(testCtx)'); }
        advance(g, 8); g.run('drawPlay(testCtx)');
        g.run('findAll()');
        for (let i = 0; i < 9; i++) { advance(g, 0.18); g.run('drawPlay(testCtx)'); }
      }
      g.run('enterWin(); drawWinScene(testCtx); paintWinToys(testCtx, sessionToys, 600, 300); paintModePic(testCtx, "free", 360, 200); paintModePic(testCtx, "pro", 360, 200); paintMascot(testCtx, 300);');
    }
  };
  const words = [];
  drawAll(makeGame(), [], words);
  drawAll(makeGame({ reduce: true }), [], []);
  ok(words.length === 0, 'no words on the canvas');
  const g = makeGame({ images: true });
  g.run(`for (const n of ${JSON.stringify(ART_NAMES)}) ART[n] = 'art/game/' + n + '.webp'; loadArt(${JSON.stringify(ART_NAMES)});`);
  const log = [];
  drawAll(g, log, []);
  for (const n of ART_NAMES.filter(n => n !== 'mascot' && n !== 'logo' && !n.startsWith('toy-'))) ok(log.includes(`art/game/${n}.webp`), `canvas uses ${n} when listed`);
  ok(TOY_IDS.filter(t => log.includes(`art/game/toy-${t}.webp`)).length >= 8, 'canvas uses toy pictures');
});

group('a first frame stamped earlier than page load', () => {
  const any = () => new Proxy(function () {}, {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any()),
    apply: () => any(),
    set: () => true,
  });
  let draws = 0;
  const ctx = new Proxy({}, {
    get: (_, k) => () => { if (k === 'fillRect' || k === 'fill') draws++; return any(); },
    set: () => true,
  });
  const el = () => ({
    style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, getContext: () => ctx, querySelector: () => el(), setAttribute() {}, focus() {},
  });
  const queued = [];
  const sandbox = {
    console,
    performance: { now: () => 1000 },
    requestAnimationFrame: fn => { queued.push(fn); },
    setTimeout: () => {},
    getComputedStyle: () => ({}),
    document: { body: el(), getElementById: el, querySelectorAll: () => [], addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: {},
    location: { protocol: 'file:', hostname: '' },
  };
  sandbox.window = { innerWidth: 390, innerHeight: 700, addEventListener() {} };
  vm.createContext(sandbox);
  for (const s of SCRIPTS) vm.runInContext(read(`js/${s}.js`), sandbox, { filename: `${s}.js` });
  const step = now => {
    const before = draws;
    queued.shift()(now);
    return draws > before && queued.length === 1;
  };
  ok(step(990), 'it still draws and queues the next');
  ok(vm.runInContext('roomPhase >= 0', sandbox), 'the early frame does not move time back');
  ok(step(1006), 'the frame after it draws too');
  ok(vm.runInContext('roomPhase >= 0', sandbox), 'time never runs backwards');
});

group('service worker keeps other games', () => {
  const src = read('sw.js');
  const current = src.match(/const CACHE = '([^']+)'/)[1];
  const kept = [current, 'arcade-hub-0.0.001', 'blockbound-1.9.164', 'bottle-sort-0.0.001', 'hide-seek-rooms-extra-1.0.000', 'someone-else'];
  const names = new Set(['hide-seek-rooms-0.0.001', ...kept]);
  const handlers = {};
  vm.runInNewContext(src, {
    self: { addEventListener: (t, fn) => { handlers[t] = fn; }, clients: { claim: () => Promise.resolve() } },
    caches: { keys: () => Promise.resolve([...names]), delete: k => Promise.resolve(names.delete(k)) },
  });
  let done;
  handlers.activate({ waitUntil: p => { done = p; } });
  globalThis.swDone = done.then(() => {
    ok(!names.has('hide-seek-rooms-0.0.001'), 'activate deletes an older cache of this game');
    for (const k of kept) ok(names.has(k), `activate keeps ${k}`);
  });
});

await globalThis.swDone;
// ---- Music and Sounds switches ----
{
  console.log('• music and sounds switches');
  const open = stored => {
    const store = {};
    let key = '';
    const context = vm.createContext({
      window: {}, console,
      localStorage: { getItem: k => { key = k; return store[k] ?? (stored ? JSON.stringify(stored) : null); }, setItem: (k, v) => { store[k] = String(v); } },
    });
    vm.runInContext(fs.readFileSync(path.join(root, 'js/config.js'), 'utf8') + fs.readFileSync(path.join(root, 'js/save.js'), 'utf8'), context);
    return { run: c => vm.runInContext(c, context), kept: () => JSON.parse(store[key]) };
  };
  ok(open({ muted: true }).run('!save.musicOn && !save.soundOn'), 'an old muted save starts with both switches off');
  ok(open({ muted: false }).run('save.musicOn && save.soundOn'), 'an old unmuted save has both on');
  const g = open();
  g.run("setAudio('musicOn', false)");
  ok(g.run('!save.musicOn && save.soundOn && !save.muted'), 'Music alone can be off');
  ok(open(g.kept()).run('!save.musicOn && save.soundOn'), 'the switches are remembered');
  g.run("setAudio('soundOn', false)");
  ok(g.run('save.muted'), 'both off is a muted save');
}
await soundTests(root, 'hide-seek-rooms', ok);
console.log(`\nPassed: ${passed}  Failed: ${failed}`);
process.exit(failed ? 1 : 0);

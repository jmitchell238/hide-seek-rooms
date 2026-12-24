import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const ok = (c, m) => { if (c) console.log('  ✓', m); else { console.error('  ✗', m); failed++; } };

console.log('Hide & Seek Rooms tests\n');
const req = [
  'index.html', 'css/style.css', 'js/config.js', 'js/save.js', 'js/audio.js',
  'js/particles.js', 'js/game.js', 'js/main.js', 'manifest.webmanifest', 'sw.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'apple-touch-icon.png', 'art/cover.jpg',
];
for (const f of req) ok(fs.existsSync(path.join(root, f)), `exists ${f}`);

const config = fs.readFileSync(path.join(root, 'js/config.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const ver = config.match(/GAME_VERSION\s*=\s*['"]([^'"]+)['"]/);
ok(!!ver, 'GAME_VERSION');
if (ver) ok(sw.includes(`hide-seek-rooms-${ver[1]}`), 'SW CACHE sync');
ok(config.includes('ROOMS') && config.includes('TOYS') && config.includes('MODES'), 'config data');

const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
ok(man.display === 'standalone', 'manifest');

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let last = -1;
for (const s of ['config.js', 'save.js', 'audio.js', 'particles.js', 'game.js', 'main.js']) {
  const i = html.indexOf(s);
  ok(i > last, `order ${s}`);
  last = i;
}

const game = fs.readFileSync(path.join(root, 'js/game.js'), 'utf8');
ok(game.includes('onTap') && game.includes('layoutRoom'), 'tap + layout API');
ok(game.includes('hintTimer') || game.includes('HINT_AFTER'), 'idle hint');
ok(game.includes('drawRoomBg'), 'room drawing');

// SW activate only removes older caches of this game
{
  const src = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const current = src.match(/const CACHE = '([^']+)'/)[1];
  const kept = [current, 'arcade-hub-0.0.001', 'blockbound-1.9.164', 'bottle-sort-0.0.001', 'hide-seek-rooms-extra-1.0.000', 'someone-else'];
  const names = new Set(['hide-seek-rooms-0.0.001', ...kept]);
  const handlers = {};
  vm.runInNewContext(src, {
    self: {
      addEventListener: (type, fn) => { handlers[type] = fn; },
      clients: { claim: () => Promise.resolve() },
    },
    caches: {
      keys: () => Promise.resolve([...names]),
      delete: (k) => Promise.resolve(names.delete(k)),
    },
  });
  let done;
  handlers.activate({ waitUntil: (p) => { done = p; } });
  await done;
  ok(!names.has('hide-seek-rooms-0.0.001'), 'activate deletes an older cache of this game');
  for (const k of kept) ok(names.has(k), `activate keeps ${k}`);
}

// A first frame stamped earlier than page load still draws, and the loop goes on
{
  const any = () => new Proxy(function () {}, {
    get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : any()),
    apply: () => any(),
    set: () => true,
  });
  let draws = 0;
  const ctx = new Proxy({}, {
    get: (_, k) => (...args) => { if (k === 'fillRect' || k === 'fill') draws++; return any(); },
    set: () => true,
  });
  const el = () => ({
    style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, getContext: () => ctx,
  });
  const queued = [];
  const sandbox = {
    console,
    performance: { now: () => 1000 },
    requestAnimationFrame: (fn) => { queued.push(fn); },
    document: { getElementById: el, querySelectorAll: () => [], addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: {},
    location: { protocol: 'file:', hostname: '' },
  };
  sandbox.window = { innerWidth: 390, innerHeight: 700, addEventListener() {} };
  vm.createContext(sandbox);
  for (const s of ['config.js', 'save.js', 'audio.js', 'particles.js', 'game.js', 'main.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', s), 'utf8'), sandbox, { filename: s });
  }
  const step = (now) => {
    const before = draws;
    try { queued.shift()(now); } catch { return false; }
    return draws > before && queued.length === 1;
  };
  ok(step(990), 'first frame earlier than load still draws and queues the next');
  ok(step(1006), 'the frame after it draws too');
  ok(vm.runInContext('roomPhase >= 0', sandbox), 'time never runs backwards');
  ok(vm.runInContext(
    '[-100, -0.01, 0, 1e9, NaN].every(p => { roomPhase = p; try { drawMenuBackdrop(document.getElementById("cv").getContext("2d")); return true; } catch { return false; } })',
    sandbox), 'menu backdrop draws for any room phase');
}

console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);

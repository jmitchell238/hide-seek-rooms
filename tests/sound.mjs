// Music and effects tests, the same file in every game. tests/run.mjs calls soundTests().
import fs from 'fs';
import path from 'path';
import vm from 'vm';

// `opts` for games laid out differently: `list` the name of the install list in sw.js,
// `old` the cache name of an earlier version.
export async function soundTests(root, game, ok, opts = {}) {
  const listName = 'const ' + (opts.list || 'ASSETS');
  const oldCache = opts.old || `${game}-0.0.001`;
  // Export lines are dropped so the files can run as plain scripts (ES module games have them).
  const read = f => fs.readFileSync(path.join(root, f), 'utf8').replace(/^export \{[^}]*\};/gm, '').replace(/^export /gm, '');
  const list = d => fs.readdirSync(path.join(root, d)).sort();

  /** music.js with a pretend browser; timers and network are run by hand. */
  function player({ store = {}, cached = [], online = true, on = true } = {}) {
    const timers = new Map();
    let nextTimer = 1;
    const listeners = {};
    const docListeners = {};
    const cache = new Map(cached.map(k => [k, { blob: async () => ({ url: k }) }]));
    const blobs = [];
    const state = { on, online, fetched: [] };
    class FakeAudio {
      constructor() { this.handlers = {}; this.paused = true; this.volume = 1; this.currentTime = 0; this.plays = []; }
      addEventListener(t, fn) { this.handlers[t] = fn; }
      play() { this.paused = false; this.plays.push(this.src); return Promise.resolve(); }
      pause() { this.paused = true; }
      end() { this.paused = true; this.handlers.ended(); }
    }
    const document = { hidden: false, addEventListener: (t, fn) => { docListeners[t] = fn; } };
    const context = vm.createContext({
      console, document, Audio: FakeAudio,
      window: { addEventListener: (t, fn) => { listeners[t] = fn; } },
      localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
      setTimeout: (fn, ms) => { timers.set(nextTimer, { fn, ms }); return nextTimer++; },
      clearTimeout: id => timers.delete(id),
      setInterval: () => 0, clearInterval: () => {},
      Blob: class { constructor(parts) { this.parts = parts; } },
      URL: { createObjectURL: b => { blobs.push(b); return 'blob:' + (b.url || 'silence'); }, revokeObjectURL: () => {} },
      caches: { open: async () => ({
        match: async k => cache.get(k),
        put: async (k, v) => { cache.set(k, v); },
        keys: async () => [...cache.keys()].map(url => ({ url })),
        delete: async r => cache.delete(r.url || r),
      }) },
      fetch: async url => {
        if (!state.online) throw new Error('offline');
        state.fetched.push(url);
        const res = { ok: true, status: 200, blob: async () => ({ url }) };
        res.clone = () => res;
        return res;
      },
      state,
    });
    vm.runInContext(read('js/tracks.js') + '\n' + read('js/music.js'), context);
    vm.runInContext(`var music = createMusic({ game: '${game}', tracks: MUSIC_TRACKS, enabled: () => state.on });`, context);
    const music = vm.runInContext('music', context);
    const tracks = JSON.parse(vm.runInContext('JSON.stringify(MUSIC_TRACKS)', context));
    const settle = async () => { for (let i = 0; i < 300; i++) await null; await new Promise(r => setImmediate(r)); };
    music.listen();
    return {
      music, tracks, timers, cache, state, store, settle,
      tap: async () => { listeners.click(); await settle(); },
      hide: async h => { document.hidden = h; docListeners.visibilitychange(); await settle(); },
      fire: async () => { const [id, t] = [...timers][0]; timers.delete(id); t.fn(); await settle(); return t.ms; },
    };
  }

  console.log('• sound: shuffle');
  {
    const ctx = vm.createContext({});
    vm.runInContext(read('js/music.js'), ctx);
    const createShuffle = vm.runInContext('createShuffle', ctx);
    const ids = ['a', 'b', 'c', 'd', 'e'];
    let s = createShuffle(ids);
    const played = [];
    for (let i = 0; i < 2000; i++) {
      if (i % 3 === 0) s = createShuffle(ids, JSON.parse(JSON.stringify(s.state())));   // a new visit
      const id = s.pick();
      s.take(id);
      played.push(id);
    }
    ok(played.every((id, i) => i === 0 || id !== played[i - 1]), 'never the same song twice in a row, across visits too');
    let rounds = true;
    for (let i = 0; i + 5 <= played.length; i += 5) rounds = rounds && new Set(played.slice(i, i + 5)).size === 5;
    ok(rounds, 'every song plays before any repeats, across visits too');
    for (let r = 0; r < 50; r++) {
      const few = createShuffle(ids);
      few.take('a');
      ok(few.pick(['a', 'c']) === 'c', 'offline: another cached song, not the last one');
    }
    const one = createShuffle(ids);
    one.take('b');
    ok(one.pick(['b']) === 'b' && one.pick([]) === null, 'one cached song repeats; none means silence');
    ok(createShuffle(ids, { bag: ['zzz'], last: 'gone' }).pick() !== null, 'a saved order with old songs is still usable');
  }

  console.log('• sound: player');
  {
    const p = player();
    await p.settle();
    ok(p.music.element() === null && p.state.fetched.length === 0, 'nothing is played or fetched before the first tap');
    await p.tap();
    const first = p.music.status().current;
    ok(first && !p.music.status().paused, 'the first tap starts a song');
    ok(p.state.fetched.length === p.tracks.length && p.cache.size === p.tracks.length, 'the other songs are cached, each fetched once');
    p.music.element().end();
    await p.settle();
    ok(p.music.status().current === null && p.music.status().waiting, 'a song that ends is followed by quiet');
    const ms = await p.fire();
    ok(ms >= 10000 && ms <= 40000, 'the quiet lasts 10 to 40 seconds');
    const second = p.music.status().current;
    ok(second && second !== first, 'then a different song');
    await p.hide(true);
    ok(p.music.status().paused, 'a hidden page is silent');
    await p.hide(false);
    ok(!p.music.status().paused && p.music.status().current === second, 'and carries on');
    p.state.on = false;
    p.music.refresh();
    ok(p.music.status().paused && p.music.status().current === null && p.timers.size === 0, 'the Music switch stops it');
    p.state.on = true;
    p.music.refresh();
    await p.settle();
    ok(!!p.music.status().current, 'and starts it again');

    const muted = player({ on: false });
    await muted.tap();
    ok(muted.music.element() === null && muted.state.fetched.length === 0, 'Music off: nothing is fetched');

    const none = player({ online: false });
    await none.tap();
    ok(none.music.status().current === null && none.music.status().waiting, 'offline with nothing cached: silence, no error');

    const some = player({ online: false });
    const kept = some.tracks[2];
    some.cache.set(kept.file, { blob: async () => ({ url: kept.file }) });
    await some.tap();
    ok(some.music.status().current === kept.id, 'offline: plays what is cached');

    const old = player();
    old.cache.set('assets/music/dropped.mp3', {});
    await old.tap();
    ok(!old.cache.has('assets/music/dropped.mp3'), 'a song that left the game is removed from the cache');
  }

  console.log('• sound: files, install list and credits');
  {
    const ctx = vm.createContext({});
    vm.runInContext(read('js/tracks.js') + read('js/clips.js') + read('js/music.js'), ctx);
    const json = c => JSON.parse(vm.runInContext(`JSON.stringify(${c})`, ctx));
    const tracks = json('MUSIC_TRACKS');
    const clips = Object.values(json('SFX_CLIPS')).flatMap(c => c.files);
    const sw = read('sw.js');
    const assets = sw.slice(sw.indexOf(listName), sw.indexOf('];', sw.indexOf(listName)));
    for (const f of clips) {
      ok(fs.existsSync(path.join(root, f)) && fs.statSync(path.join(root, f)).size < 40000, `effect ${f} exists and is small`);
      ok(assets.includes(`'./${f}'`), `effect ${f} is in the install list`);
    }
    ok(clips.map(f => path.basename(f)).sort().join() === list('assets/sfx').join(), 'no effect file is left unused');
    for (const f of ['tracks', 'clips', 'music', 'sfx']) ok(assets.includes(`'./js/${f}.js'`), `js/${f}.js is in the install list`);
    ok(!assets.includes('assets/music'), 'songs are not in the install list');
    ok(tracks.map(t => path.basename(t.file)).sort().join() === list('assets/music').join(), 'every shipped song is listed, and no other');
    ok(tracks.length >= 3, 'at least three songs');
    const md = read('CREDITS.md');
    const html = vm.runInContext('creditsHtml(MUSIC_TRACKS)', ctx);
    for (const t of tracks) {
      ok(t.title && t.author && t.changes && /^https:/.test(t.source) && /creativecommons\.org/.test(t.licenseUrl), `${t.id} has a full credit`);
      ok(md.includes(`"${t.title}"`) && md.includes(t.source), `${t.id} is in CREDITS.md`);
      ok(html.includes(t.title) && html.includes(t.source.replace(/&/g, '&amp;')) && html.includes(t.licenseUrl), `${t.id} is on the Credits screen`);
    }

    // Games with free recorded effects: every one credited on screen and in CREDITS.md.
    const recorded = vm.runInContext("typeof SFX_CREDITS === 'undefined' ? '[]' : JSON.stringify(SFX_CREDITS)", ctx);
    const effects = JSON.parse(recorded);
    const shown = vm.runInContext(`creditsHtml(MUSIC_TRACKS, ${recorded})`, ctx);
    for (const e of effects) {
      ok(e.title && e.author && /^(CC0|CC BY [34]\.0|Public domain)$/.test(e.license) && /^https:/.test(e.source) && /creativecommons\.org/.test(e.licenseUrl), `${e.title} has a full, allowed credit`);
      ok(md.includes(e.source) && shown.includes(e.source) && shown.includes(e.licenseUrl), `${e.title} is credited on screen and in CREDITS.md`);
    }

    // An update of the game must leave the downloaded songs; songs are never put in the game cache.
    const handlers = {};
    const names = new Set([oldCache, `${game}-music-v1`]);
    vm.runInNewContext(sw, {
      URL,
      clients: { claim: () => Promise.resolve() },
      self: { addEventListener: (t, fn) => { handlers[t] = fn; }, location: { origin: 'https://x.test' }, clients: { claim: () => Promise.resolve() } },
      caches: { keys: () => Promise.resolve([...names]), delete: k => Promise.resolve(names.delete(k)) },
    });
    let done;
    handlers.activate({ waitUntil: p => { done = p; } });
    await done;
    ok(names.has(`${game}-music-v1`) && !names.has(oldCache), 'the music cache survives an update');
    let answered = false;
    handlers.fetch({
      request: { method: 'GET', mode: 'cors', url: 'https://x.test/g/' + tracks[0].file },
      respondWith: () => { answered = true; },
    });
    ok(!answered, 'the service worker leaves song requests alone');
  }

  console.log('• sound: effects');
  {
    let started = [];
    const context = vm.createContext({
      console,
      fetch: async f => ({ ok: !f.includes('gone'), arrayBuffer: async () => Object.assign(new ArrayBuffer(4), { f }) }),
    });
    vm.runInContext(read('js/sfx.js'), context);
    const audio = {
      currentTime: 0, destination: {},
      decodeAudioData: async data => ({ data }),
      createGain: () => ({ gain: {}, connect() {} }),
      createBufferSource() {
        const s = { playbackRate: {}, connect() {}, start() { started.push(s.buffer); } };
        return s;
      },
    };
    let time = 0;
    context.Date = { now: () => (time += 100) };
    const sfx = context.createSfx({
      clips: { tap: { files: ['a', 'b', 'c'], gain: 1, bend: 0.04 }, lost: { files: ['gone'], gain: 1, bend: 0 } },
      context: () => audio,
    });
    const settle = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
    let stood = 0;
    const seen = [];
    for (let i = 0; i < 60; i++) {
      const before = started.length;
      sfx.play('tap', () => stood++);
      await settle();
      if (started.length > before) seen.push(started[started.length - 1]);
    }
    ok(seen.length === 60 && stood === 0, 'a recorded sound plays, not the beep');
    ok(seen.every((b, i) => i === 0 || b !== seen[i - 1]) && new Set(seen).size === 3, 'takes vary and never repeat back to back');
    sfx.play('lost', () => stood++);
    await settle();
    sfx.play('lost', () => stood++);
    sfx.play('unknown', () => stood++);
    ok(stood === 3, 'a missing file falls back to the beep');
  }
}

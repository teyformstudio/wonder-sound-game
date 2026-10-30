import { build } from "esbuild";
import vm from "node:vm";
import assert from "node:assert/strict";
async function bundle(file, define = {}) {
  return (
    await build({
      entryPoints: [file],
      bundle: true,
      format: "cjs",
      platform: "node",
      write: false,
      define,
      logLevel: "silent",
    })
  ).outputFiles[0].text;
}
const src = await bundle("src/platform.ts", {
    "import.meta.env.VITE_PLATFORM": '"crazygames"',
  }),
  checks = [];
async function sdkCase({
  delay = 0,
  fail = false,
  query = "",
  disabled = false,
} = {}) {
  let now = 0,
    next = 0;
  const timers = new Map(),
    events = [],
    storage = new Map();
  let listener;
  let localWrites = 0;
  const window = {
    setTimeout(fn, ms) {
      const id = ++next;
      timers.set(id, { fn, at: now + ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };
  window.CrazyGames = {
    SDK: {
      init: () =>
        fail
          ? Promise.reject(Error("network"))
          : new Promise((resolve) => window.setTimeout(resolve, delay)),
      environment: disabled ? "disabled" : "crazygames",
      game: {
        settings: { muteAudio: true },
        loadingStart: () => events.push("loadingStart"),
        loadingStop: () => events.push("loadingStop"),
        gameplayStart: () => events.push("start"),
        gameplayStop: () => events.push("stop"),
        happytime() {},
        addSettingsChangeListener(fn) {
          listener = fn;
        },
        removeSettingsChangeListener() {},
      },
      user: { systemInfo: { locale: "es-ES" } },
      data: {
        getItem: (k) => storage.get(k) ?? null,
        setItem: (k, v) => storage.set(k, v),
      },
    },
  };
  const module = { exports: {} };
  vm.runInNewContext(src, {
    module,
    exports: module.exports,
    window,
    location: { hostname: "test.game-files.crazygames.com", search: query },
    navigator: { language: "en-US" },
    localStorage: {
      getItem() {
        return null;
      },
      setItem() {
        localWrites++;
      },
    },
    URLSearchParams,
  });
  const p = module.exports.platform,
    ready = p.initialize();
  assert.equal(p.initialize(), ready);
  const flush = async () => {
    for (let i = 0; i < 12; i++) await Promise.resolve();
  };
  await flush();
  if (!fail) {
    now = delay;
    for (const [id, t] of [...timers].sort((a,b)=>a[1].at-b[1].at))
      if (t.at <= now) {
        timers.delete(id);
        t.fn();
      }
    await flush();
  }
  await ready;
  if (fail || disabled || delay > 15000) {
    assert.equal(p.sdkReady, false);
    assert.equal(p.requiresSDK, true);
    assert.equal(p.write("x", 1), false);
    assert.equal(localWrites, 0);
    return;
  }
  assert.equal(p.sdkReady, true);
  assert.equal(p.muted, true);
  assert.equal(p.locale, "es-ES");
  p.loaded();
  p.loaded();
  p.playing(true);
  p.playing(true);
  p.playing(false);
  p.playing(false);
  assert.deepEqual(events, ["loadingStart", "loadingStop", "start", "stop"]);
  listener({ muteAudio: false });
  assert.equal(p.muted, query === "?muteAudio=true");
  assert.equal(p.write("mix", { ok: true }), true);
  assert.equal(p.read("mix", null).ok, true);
  assert.equal(localWrites, 0);
}
for (const test of [
  { delay: 0 },
  { delay: 5000 },
  { delay: 16000 },
  { fail: true },
  { disabled: true },
  { delay: 0, query: "?muteAudio=true" },
]) {
  await sdkCase(test);
  checks.push({ name: "SDK " + JSON.stringify(test), passed: true });
}
const pure = await build({
  stdin: {
    contents: `export {scheduleTransport} from './src/transport';export {freshMix} from './src/session';export {emptyTimed} from './src/effects';`,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  format: "cjs",
  platform: "node",
  write: false,
  logLevel: "silent",
});
const mod = { exports: {} };
vm.runInNewContext(pure.outputFiles[0].text, {
  module: mod,
  exports: mod.exports,
  console,
});
const { scheduleTransport, freshMix, emptyTimed } = mod.exports;
const mix = freshMix();
mix.active.drums = true;
const cursor = { step: 0, time: 0, fx: "" },
  steps = [],
  rendered = [];
let fx = 0;
const audio = {
  ctx: { currentTime: 0 },
  setEffects() {
    fx++;
  },
};
scheduleTransport(
  audio,
  mix,
  emptyTimed(),
  cursor,
  (s) => steps.push(s),
  (e, id, ...args) => {
    rendered.push(id);
    return 0.8;
  },
);
assert.equal(steps.length, 1);
assert.equal(fx, 1);
assert.deepEqual(rendered, ["drums"]);
audio.ctx.currentTime = 0.2;
scheduleTransport(
  audio,
  mix,
  emptyTimed(),
  cursor,
  (s) => steps.push(s),
  () => 0.8,
);
assert.equal(fx, 1);
assert.ok(steps.length >= 2);
audio.ctx.currentTime = 40;
scheduleTransport(
  audio,
  mix,
  emptyTimed(),
  cursor,
  (s) => steps.push(s),
  () => 0.8,
);
assert.ok(cursor.time > 40);
assert.ok(steps.length < 8);
checks.push({
  name: "Transport look-ahead, catch-up and effect deduplication",
  passed: true,
});
const takeCode = await bundle("src/recording.ts");
let takeCount = 0,
  errorCount = 0;
class RecorderMock {
  static isTypeSupported() {
    return true;
  }
  constructor() {
    this.mimeType = "audio/webm";
  }
  stop() {
    this.onstop?.();
  }
}
const takeModule = { exports: {} };
vm.runInNewContext(takeCode, {
  module: takeModule,
  exports: takeModule.exports,
  MediaRecorder: RecorderMock,
  Blob,
  URL,
});
let recorder = takeModule.exports.createInternalRecorder(
  {},
  () => takeCount++,
  () => errorCount++,
);
recorder.ondataavailable({ data: new Blob(["test"]) });
recorder.stop();
assert.equal(takeCount, 1);
recorder = takeModule.exports.createInternalRecorder(
  {},
  () => takeCount++,
  () => errorCount++,
);
recorder.onerror();
recorder.onerror();
recorder.stop();
assert.equal(errorCount, 1);
assert.equal(takeCount, 1);
await assert.rejects(() =>
  takeModule.exports.decodeRecording({}, new Blob([])),
);
checks.push({
  name: "Recording: successful take, error deduplication, empty take rejection",
  passed: true,
});
console.log(JSON.stringify({ passed: true, checks }, null, 2));

import type { Engine, AudioClock } from "./audio";
import { normalizeDrumKit, type SampleKitId } from "./drum-catalog";
import manifest from "./drum-manifest.json";
import strikeLevels from "./drum-levels.json";
export type DrumPart =
  | "kick"
  | "snare"
  | "clap"
  | "hat"
  | "open"
  | "crash"
  | "tom";
type Zone = { soft: string[]; hard: string[] };
const KIT_LIFT: Record<string, number> = {
  acoustic: 1.28,
  rock: 1.28,
  punchy: 1.25,
  techTrance: 1.3,
};
const DUBSTEP_PART_LIFT: Partial<Record<DrumPart, number>> = {
  snare: 1.41, hat: 1.5, open: 1.41,
};
const bank = manifest as Record<SampleKitId, Record<DrumPart, Zone>>;
const urls = import.meta.glob("./assets/drums/**/*.wav", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
type HatVoice = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  at: number;
  end: number;
};
type BankState = {
  buffers: Map<string, AudioBuffer>;
  round: Map<string, number>;
  hats: Set<HatVoice>;
  ready: Promise<void>;
};
const states = new WeakMap<AudioClock, BankState>();
const rawLoads = new Map<string, Promise<ArrayBuffer>>();
function sampleBytes(url: string): Promise<ArrayBuffer> {
  const existing = rawLoads.get(url);
  if (existing) return existing;
  const pending = fetch(url)
    .then((response) => {
      if (!response.ok) throw Error("Drum sample unavailable");
      return response.arrayBuffer();
    })
    .catch((error) => {
      rawLoads.delete(url);
      throw error;
    });
  rawLoads.set(url, pending);
  return pending;
}
// Fetch before the first gesture; decode only in the gesture-created audio context.
const drumBytesReady = Promise.all(Object.values(urls).map(sampleBytes)).then(() => undefined);
void drumBytesReady.catch(() => undefined);
export function preloadDrumBytes(){return drumBytesReady;}

export function loadDrumSamples(ctx: AudioClock): Promise<void> {
  const existing = states.get(ctx);
  if (existing) return existing.ready;
  const state: BankState = {
    buffers: new Map(),
    round: new Map(),
    hats: new Set(),
    ready: Promise.resolve(),
  };
  states.set(ctx, state);
  const decoded = new Map<string, Promise<AudioBuffer>>();
  state.ready = Promise.all(
    Object.entries(urls).map(async ([key, url]) => {
      let pending = decoded.get(url);
      if (!pending) {
        pending = sampleBytes(url).then((bytes) =>
          ctx.decodeAudioData(bytes.slice(0)),
        );
        decoded.set(url, pending);
      }
      const buffer = await pending;
      state.buffers.set(key.replace("./assets/drums/", ""), buffer);
    }),
  )
    .then(() => {
      for (const kit of Object.values(bank))
        for (const zone of Object.values(kit)) {
          if (!zone.hard.length) throw Error("Empty drum sample pool");
          for (const file of [...zone.soft, ...zone.hard])
            if (!state.buffers.has(file))
              throw Error("Incomplete drum bank: " + file);
        }
    })
    .catch((error) => {
      states.delete(ctx);
      throw error;
    });
  return state.ready;
}
export function playSampleDrum(
  e: Engine,
  part: DrumPart,
  at: number,
  velocity: number,
  kit: string,
  step = 0,
) {
  const state = states.get(e.ctx);
  if (!state) throw Error("Drum bank was not loaded");
  const id = normalizeDrumKit(kit),
    zone = bank[id][part],
    pool = velocity < 0.7 && zone.soft.length ? zone.soft : zone.hard;
  const key = id + ":" + part + ":" + (pool === zone.soft ? "soft" : "hard"),
    count = state.round.get(key) ?? 0;
  state.round.set(key, count + 1);
  const file = pool[count % pool.length],
    buffer = state.buffers.get(file);
  if (!buffer) throw Error("Drum sample missing: " + file);
  const t = Math.max(at, e.ctx.currentTime);
  if (part === "hat")
    for (const voice of [...state.hats])
      if (voice.at <= t && voice.end > t) {
        voice.gain.gain.cancelAndHoldAtTime(t);
        voice.gain.gain.linearRampToValueAtTime(0, t + 0.009);
        try {
          voice.source.stop(t + 0.015);
        } catch {
          /* Already ended. */
        }
        state.hats.delete(voice);
      }
  const source = e.ctx.createBufferSource(),
    gain = e.ctx.createGain();
  source.buffer = buffer;
  const rate = part === "tom" ? Math.pow(2, ((1 - (step % 4)) * 2) / 12) : 1;
  source.playbackRate.value = rate;
  const level = Math.pow(Math.max(0, Math.min(1.25, velocity)), 1.12);
  gain.gain.setValueAtTime(
    level *
      ((strikeLevels as Record<string, number>)[file] ?? 1) *
      (KIT_LIFT[id] ?? 1) *
      ((id === "dubstepA" || id === "dubstepB") ? (DUBSTEP_PART_LIFT[part] ?? 1) : 1),
    t,
  );
  source.connect(gain);
  gain.connect(e.drumBus);
  const end = t + buffer.duration / rate;
  const hatVoice = { source, gain, at: t, end };
  if (part === "open") state.hats.add(hatVoice);
  e.sources.add(source);
  source.addEventListener(
    "ended",
    () => {
      e.sources.delete(source);
      state.hats.delete(hatVoice);
      source.disconnect();
      gain.disconnect();
    },
    { once: true },
  );
  source.start(t);
  source.stop(end + 0.005);
}

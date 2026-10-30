import type { Engine } from "./audio";

export type StringBassKind = "finger" | "pick";
const cache = new Map<string, Float32Array>();

/** Modal plucked string: pickup/playing position, stiff-string dispersion and frequency-dependent loss.
 * Authored implementation; references: Julius O. Smith, Physical Audio Signal Processing,
 * The Ideal Plucked String / The Stiff String. No sampled recordings or third-party code.
 */
export function renderStringBass(
  rate: number,
  midi: number,
  kind: StringBassKind,
  velocity: number,
) {
  const zone = velocity < 0.65 ? 0 : 1;
  const key = `${rate}:${midi}:${kind}:${zone}`;
  const existing = cache.get(key);
  if (existing) return existing;
  const pick = kind === "pick",
    duration = pick ? 2.1 : 2.5;
  const data = new Float32Array(Math.ceil(rate * duration));
  const fundamental = 440 * 2 ** ((midi - 69) / 12);
  const position = pick ? 0.12 : 0.25,
    pickup = pick ? 0.18 : 0.31;
  const stiffness = pick ? 0.000045 : 0.000025;
  for (let n = 1; n <= 36; n++) {
    const frequency =
      fundamental * n * Math.sqrt((1 + stiffness * n * n) / (1 + stiffness));
    if (frequency >= rate * 0.42) break;
    const amplitude =
      ((Math.sin(Math.PI * n * position) * Math.sin(Math.PI * n * pickup)) /
        n ** (pick ? 1.12 : 1.45)) *
      Math.exp(-n / (zone ? 23 : 13));
    const seconds = (pick ? 1.5 : 1.9) / (1 + 0.075 * n ** 1.45);
    const loss = Math.exp(-1 / (rate * seconds));
    const angle = (Math.PI * 2 * frequency) / rate;
    const c = Math.cos(angle) * loss,
      s = Math.sin(angle) * loss;
    let x = 1,
      y = 0;
    for (let i = 0; i < data.length; i++) {
      data[i] += y * amplitude;
      const next = x * c - y * s;
      y = y * c + x * s;
      x = next;
    }
  }
  // A quiet, deterministic string/fret transient, not a sustained noise layer.
  let seed = (midi * 127 + (pick ? 911 : 37) + zone) >>> 0,
    previous = 0;
  const attack = pick ? 0.0015 : 0.0045;
  let peak = 0.001;
  for (let i = 0; i < data.length; i++) {
    const time = i / rate;
    if (time < 0.025) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      data[i] +=
        (noise - previous) * (pick ? 0.018 : 0.004) * Math.exp(-time / 0.004);
      previous = noise;
    }
    data[i] *= Math.min(1, time / attack);
    data[i] *= Math.min(1, (duration - time) / 0.04);
    peak = Math.max(peak, Math.abs(data[i]));
  }
  for (let i = 0; i < data.length; i++) data[i] *= 0.72 / peak;
  if (cache.size >= 48) cache.delete(cache.keys().next().value!);
  cache.set(key, data);
  return data;
}

export function playStringBass(
  e: Engine,
  midi: number,
  at: number,
  length: number,
  velocity: number,
  kind: StringBassKind,
  bus: AudioNode = e.bassBus,
) {
  const { ctx } = e,
    t = Math.max(at, ctx.currentTime);
  const data = renderStringBass(ctx.sampleRate, midi, kind, velocity);
  const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
  buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0);
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    cabinet = ctx.createBiquadFilter();
  source.buffer = buffer;
  cabinet.type = "lowpass";
  cabinet.Q.value = 0.62;
  cabinet.frequency.value = kind === "pick" ? 5200 : 3300;
  const gate = Math.max(0.035, length),
    release = kind === "pick" ? 0.055 : 0.085;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(
    0.42 * Math.max(0.05, Math.min(1.2, velocity)) ** 1.15,
    t + 0.003,
  );
  gain.gain.setValueAtTime(
    0.42 * Math.max(0.05, Math.min(1.2, velocity)) ** 1.15,
    t + gate,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, t + gate + release);
  source.connect(cabinet);
  cabinet.connect(gain);
  gain.connect(bus);
  e.sources.add(source);
  source.addEventListener(
    "ended",
    () => {
      e.sources.delete(source);
      source.disconnect();
      cabinet.disconnect();
      gain.disconnect();
    },
    { once: true },
  );
  source.start(t);
  source.stop(Math.min(t + buffer.duration, t + gate + release + 0.01));
}

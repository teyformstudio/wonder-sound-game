const driveCurves = new Map<string, Float32Array<ArrayBuffer>>();
function driveCurve(drive: number, mode: string) {
  const key = mode + ":" + drive;
  const cached = driveCurves.get(key);
  if (cached) return cached;
  const curve = new Float32Array(2048);
  for (let i = 0; i < curve.length; i++) {
    const x = ((i / (curve.length - 1)) * 2 - 1) * drive;
    curve[i] =
      mode === "soft"
        ? Math.tanh(x) / Math.tanh(drive)
        : mode === "tube"
          ? (Math.tanh(x + 0.18) - Math.tanh(0.18)) / 1.18
          : Math.max(-0.85, Math.min(0.85, x));
  }
  driveCurves.set(key, curve);
  return curve;
}
import type { AudioClock, Engine } from "./audio";
import type { VoiceProgram } from "./synthesis";
const mtof = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const voices = new WeakMap<BaseAudioContext, Set<AudioScheduledSourceNode>>();
function register<T extends AudioScheduledSourceNode>(source: T): T {
  const set = voices.get(source.context);
  set?.add(source);
  source.addEventListener("ended", () => set?.delete(source), { once: true });
  return source;
}

export function registerVoiceContext(
  ctx: BaseAudioContext,
  sources: Set<AudioScheduledSourceNode>,
) {
  voices.set(ctx, sources);
}
/* ---------- helpers ---------- */

export function finish(source: AudioScheduledSourceNode, nodes: AudioNode[]) {
  source.addEventListener(
    "ended",
    () => nodes.forEach((node) => node.disconnect()),
    { once: true },
  );
}

function route(
  e: Engine,
  node: AudioNode,
  to: AudioNode,
  panValue: number,
): AudioNode[] {
  if (Math.abs(panValue) < 0.03) {
    node.connect(to);
    return [];
  }
  const panner = e.ctx.createStereoPanner();
  panner.pan.value = panValue;
  node.connect(panner);
  panner.connect(to);
  return [panner];
}

export function osc(
  ctx: AudioClock,
  type: OscillatorType,
  frequency: number,
  time: number,
  detune = 0,
): OscillatorNode {
  const node = register(ctx.createOscillator());
  node.type = type;
  node.frequency.setValueAtTime(Math.max(20, frequency), time);
  if (detune) node.detune.setValueAtTime(detune, time);
  return node;
}

function level(ctx: AudioClock, value: number): GainNode {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

function adsr(
  ctx: AudioClock,
  t: number,
  peak: number,
  a: number,
  d: number,
  s: number,
  releaseAt: number,
  r: number,
): { g: GainNode; end: number } {
  const g = ctx.createGain();
  const top = Math.max(0.0005, peak);
  const sustain = Math.max(0.0003, top * s);
  const release = Math.max(releaseAt, t + a + d + 0.005);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(top, t + a);
  g.gain.exponentialRampToValueAtTime(sustain, t + a + d);
  g.gain.setValueAtTime(sustain, release);
  g.gain.exponentialRampToValueAtTime(0.0001, release + r);
  return { g, end: release + r };
}

function decay(
  ctx: AudioClock,
  t: number,
  peak: number,
  attack: number,
  duration: number,
): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  return g;
}

function burst(
  e: Engine,
  t: number,
  duration: number,
  peak: number,
  frequency: number,
  type: BiquadFilterType,
  q: number,
  panValue: number,
  to: AudioNode,
) {
  const source = register(e.ctx.createBufferSource());
  source.buffer = e.noise;
  source.loop = true;
  const filter = e.ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(Math.max(40, frequency), t);
  filter.Q.value = q;
  const g = e.ctx.createGain();
  g.gain.setValueAtTime(Math.max(0.0003, peak), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  source.connect(filter);
  filter.connect(g);
  const extra = route(e, g, to, panValue);
  source.start(t, Math.random() * 1.5);
  source.stop(t + duration + 0.02);
  finish(source, [source, filter, g, ...extra]);
}

function vibrato(
  ctx: AudioClock,
  t: number,
  targets: AudioParam[],
  rate: number,
  cents: number,
  after: number,
): OscillatorNode {
  const lfo = osc(ctx, "sine", rate, t);
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(cents, t + after + 0.25);
  lfo.connect(depth);
  targets.forEach((target) => depth.connect(target));
  lfo.addEventListener("ended", () => depth.disconnect(), { once: true });
  lfo.start(t);
  return lfo;
}

/** Band-limited oscillators, velocity-sensitive spectra, soft envelopes and exact cleanup. */
export function playProgram(
  e: Engine,
  midi: number,
  t: number,
  len: number,
  vel: number,
  v: VoiceProgram,
  bus: AudioNode,
  pan: number,
) {
  const { ctx } = e;
  const f = mtof(midi) * (v.octave ?? 1);
  const gate = v.pluck ? Math.min(len, Math.max(0.06, v.decay)) : len;
  const { g, end } = adsr(
    ctx,
    t,
    v.level * vel,
    Math.min(v.attack, gate * 0.4),
    v.decay,
    v.sustain,
    t + gate,
    v.release,
  );
  const filter = ctx.createBiquadFilter();
  filter.type = v.filterType ?? "lowpass";
  filter.Q.value = v.resonance ?? 0.6;
  const top = Math.min(ctx.sampleRate * 0.42, v.cutoff * (0.65 + vel * 0.35));
  filter.frequency.setValueAtTime(
    v.filterAttack ? Math.min(top, v.sweep ?? top * 0.18) : top,
    t,
  );
  if (v.filterAttack)
    filter.frequency.exponentialRampToValueAtTime(top, t + v.filterAttack);
  if (v.sweep)
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(100, v.sweep),
      t + Math.max(v.decay, (v.filterAttack ?? 0) + 0.005),
    );
  const sources: OscillatorNode[] = [];
  const nodes: AudioNode[] = [filter, g];
  let filterOutput: AudioNode = filter;
  if (v.filterSlope === 24) {
    const second = ctx.createBiquadFilter();
    second.type = v.filterType ?? "lowpass";
    second.Q.value = 0.55;
    second.frequency.setValueAtTime(top, t);
    if (v.sweep)
      second.frequency.exponentialRampToValueAtTime(
        Math.max(100, v.sweep),
        t + v.decay,
      );
    filter.connect(second);
    filterOutput = second;
    nodes.push(second);
  }
  if (v.formants?.length) {
    const sum = level(ctx, 0.9),
      direct = level(ctx, 0.35);
    filterOutput.connect(direct);
    direct.connect(sum);
    nodes.push(sum, direct);
    for (const hz of v.formants) {
      const band = ctx.createBiquadFilter(),
        weight = level(ctx, 0.65);
      band.type = "bandpass";
      band.frequency.setValueAtTime(hz, t);
      band.frequency.exponentialRampToValueAtTime(
        hz * 0.88,
        t + Math.max(0.1, v.decay),
      );
      band.Q.value = 2.4;
      filterOutput.connect(band);
      band.connect(weight);
      weight.connect(sum);
      nodes.push(band, weight);
    }
    filterOutput = sum;
  }
  const spread = v.detune ?? [0];
  const harmonics = v.harmonics ?? [1];
  const partials = v.partials ?? harmonics.map((a, i) => [i + 1, a] as const);
  spread.forEach((cents, oscillatorIndex) =>
    partials.forEach(([ratio, amplitude]) => {
      if (!amplitude || f * ratio > ctx.sampleRate * 0.42) return;
      const tone = osc(ctx, v.wave, f * ratio, t, cents);
      if (v.glideFrom && v.glideTime) {
        tone.frequency.setValueAtTime(v.glideFrom * (v.octave ?? 1) * ratio, t);
        tone.frequency.exponentialRampToValueAtTime(
          f * ratio,
          t + Math.min(v.glideTime, gate * 0.7),
        );
      } else if (v.pitchStart) {
        tone.frequency.setValueAtTime(f * ratio * v.pitchStart, t);
        tone.frequency.exponentialRampToValueAtTime(f * ratio, t + 0.045);
      }
      const gain = level(
        ctx,
        amplitude /
          Math.sqrt(spread.length) /
          Math.max(1, harmonics.reduce((a, b) => a + b, 0) * 0.8),
      );
      if (v.partialDecay && ratio > 1.01) {
        const initial = gain.gain.value;
        gain.gain.setValueAtTime(initial, t);
        gain.gain.exponentialRampToValueAtTime(
          Math.max(0.0001, initial * 0.12),
          t + Math.max(0.035, v.decay / Math.pow(ratio, v.partialDecay * 0.5)),
        );
      }
      tone.connect(gain);
      if (v.stereoSpread && spread.length > 1) {
        const wide = ctx.createStereoPanner(),
          split = ctx.createBiquadFilter();
        split.type = "highpass";
        split.frequency.value = v.lowSplit ?? 100;
        split.Q.value = 0.7;
        wide.pan.value =
          ((oscillatorIndex / (spread.length - 1)) * 2 - 1) * v.stereoSpread;
        gain.connect(split);
        split.connect(wide);
        wide.connect(filter);
        nodes.push(split, wide);
      } else gain.connect(filter);
      sources.push(tone);
      nodes.push(tone, gain);
    }),
  );
  if (v.bodyLevel) {
    const body = osc(ctx, "triangle", f, t),
      bodyGain = level(ctx, v.bodyLevel);
    if (v.glideFrom && v.glideTime) {
      body.frequency.setValueAtTime(v.glideFrom * (v.octave ?? 1), t);
      body.frequency.exponentialRampToValueAtTime(
        f,
        t + Math.min(v.glideTime, gate * 0.7),
      );
    }
    body.connect(bodyGain);
    bodyGain.connect(filter);
    sources.push(body);
    nodes.push(body, bodyGain);
  }
  if (v.fm && sources[0]) {
    const mod = osc(ctx, "sine", f * (v.ratio ?? 2), t);
    const depth = decay(
      ctx,
      t,
      f * v.fm * vel,
      0.003,
      Math.max(0.1, len + v.release),
    );
    mod.connect(depth);
    depth.connect(sources[0].frequency);
    sources.push(mod);
    nodes.push(mod, depth);
  }
  if (v.drive) {
    const shape = ctx.createWaveShaper();
    shape.curve = driveCurve(v.drive, v.driveMode ?? "hard");
    shape.oversample = "4x";
    const makeup = level(ctx, 1 / Math.sqrt(v.drive));
    filterOutput.connect(shape);
    shape.connect(makeup);
    makeup.connect(g);
    nodes.push(shape, makeup);
  } else filterOutput.connect(g);
  if (v.filterLfo) {
    const lfo = osc(ctx, "sine", v.filterLfo, t),
      depth = level(ctx, (v.filterLfoDepth ?? 0.5) * 1200);
    lfo.connect(depth);
    depth.connect(filter.detune);
    lfo.start(t);
    lfo.stop(end + 0.02);
    nodes.push(lfo, depth);
  }
  if (v.subLevel) {
    const sub = osc(ctx, "sine", f, t),
      subGain = level(ctx, v.subLevel);
    sub.connect(subGain);
    subGain.connect(g);
    sources.push(sub);
    nodes.push(sub, subGain);
  }
  if (v.transient)
    burst(
      e,
      t,
      0.025,
      v.transient * vel,
      Math.min(7500, f * 5),
      "bandpass",
      0.8,
      pan,
      bus,
    );
  if (v.vibrato) {
    const lfo = vibrato(
      ctx,
      t,
      sources.map((o) => o.detune),
      5.1,
      12,
      v.vibrato,
    );
    lfo.stop(end + 0.02);
    nodes.push(lfo);
  }
  if (v.tremolo) {
    const trem = osc(ctx, "sine", 4.7, t),
      depth = level(ctx, v.level * vel * v.tremolo * 0.2);
    trem.connect(depth);
    depth.connect(g.gain);
    trem.start(t);
    trem.stop(end + 0.02);
    nodes.push(trem, depth);
  }
  nodes.push(...route(e, g, bus, pan));
  sources.forEach((o) => {
    o.start(t);
    o.stop(end + 0.02);
  });
  if (sources[0]) finish(sources[0], nodes);
}

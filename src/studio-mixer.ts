import drumStyleLevels from "./drum-style-levels.json";
import { createTimedFx, type TimedFxUnit } from "./timed-fx";
import type { Engine, AudioClock } from "./audio";
import type { InstrumentId, Feel } from "./music";
import type { EffectState } from "./effects";
const IDS: InstrumentId[] = ["drums", "bass", "synth", "keys"];
const AMOUNTS = {
  drums: {
    drive: 0.42,
    echo: 0.035,
    room: 0.14,
    pump: 0,
    tape: 0.25,
  },
  bass: {
    drive: 0.82,
    echo: 0.015,
    room: 0.035,
    pump: 0.82,
    tape: 0.16,
  },
  synth: {
    drive: 0,
    echo: 0.4,
    room: 0.48,
    pump: 0.45,
    tape: 0.6,
  },
  keys: {
    drive: 0,
    echo: 0.22,
    room: 0.6,
    pump: 0.87,
    tape: 0.72,
  },
};
const STYLE_GAIN: Record<string, number> = {
  bossa: 1.55,
  waltz: 1.3,
  chill: 1.12,
  chiptune: 1.15,
  trap: 0.76,
  house: 0.9,
  space: 0.84,
  phonk: 0.86,
  techno: 0.88,
  dubstep: 0.85,
  neuro: 0.84,
};
const DRUM_STYLE_GAIN: Record<string, number> = drumStyleLevels;
const PUMP_RECOVERY = { drums: 1, bass: 1.32, synth: 1.18, keys: 1.38 };
function curve(fn: (v: number) => number) {
  const a = new Float32Array(4096);
  for (let i = 0; i < a.length; i++) a[i] = fn((i / (a.length - 1)) * 2 - 1);
  return a;
}
// Smooth two-stage asymmetric saturation: richer even/odd harmonics, no hard corners.
const DIRTY = curve((x) => {
  const a = Math.tanh(x * 2.7);
  return Math.tanh(a * 1.65 + a * a * .38) * .9;
});
const SAFE = curve((x) => Math.max(-0.86, Math.min(0.86, x)));
export function createMixer(context?: AudioClock): Engine {
  const ctx = context ?? new AudioContext({ latencyHint: "interactive" });
  const gain = (v: number) => {
    const n = ctx.createGain();
    n.gain.value = v;
    return n;
  };
  const filter = (type: BiquadFilterType, f: number, q = 0.7) => {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    return n;
  };
  const ramp = (p: AudioParam, v: number, t = ctx.currentTime, c = 0.018) => {
    p.cancelScheduledValues(t);
    p.setTargetAtTime(v, Math.max(t, ctx.currentTime), c);
  };
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const sources = new Set<AudioScheduledSourceNode>();
  const sum = gain(0.82),
    roomIn = gain(1),
    echoIn = gain(1),
    tapeIn = gain(1);
  const channels = Object.fromEntries(
    IDS.map((id) => {
      const input = gain(1),
        balance = gain(id === "drums" ? 0.66 * 1.12 : 1),
        high = filter(
          "highpass",
          id === "bass" ? 26 : id === "drums" ? 28 : id === "keys" ? 140 : 170,
        ),
        tone = filter("lowpass", id === "bass" ? 6500 : 14500);
      const dry = gain(1),
        pre = gain(id === "bass" ? 8 : 6),
        shape = ctx.createWaveShaper(),
        post = filter(
          "lowpass",
          id === "bass" ? 3800 : id === "drums" ? 7600 : 7300,
        ),
        wet = gain(0),
        mix = gain(1),
        duck = gain(1),
        sweep = filter("lowpass", 16000),
        rise = filter("highpass", 10);
      shape.curve = DIRTY;
      shape.oversample = "4x";
      input.connect(balance);
      balance.connect(high);
      high.connect(tone);
      tone.connect(dry);
      dry.connect(mix);
      // Keep deep sub frequencies out of the high-gain branch.
      const driveHP = filter(
        "highpass",
        id === "bass" ? 140 : id === "drums" ? 110 : 140,
      );
      tone.connect(driveHP);
      driveHP.connect(pre);
      pre.connect(shape);
      const driveDC = filter("highpass", 28);
      shape.connect(driveDC);
      driveDC.connect(post);
      post.connect(wet);
      wet.connect(mix);
      mix.connect(sweep);
      sweep.connect(rise);
      rise.connect(duck);
      duck.connect(sum);
      const sends = {
        room: gain(0),
        echo: gain(0),
        tape: gain(0),
      };
      for (const [name, target] of Object.entries({
        room: roomIn,
        echo: echoIn,
        tape: tapeIn,
      })) {
        duck.connect(sends[name as keyof typeof sends]);
        sends[name as keyof typeof sends].connect(target);
      }
      return [
        id,
        {
          input,
          balance,
          tone,
          dry,
          post,
          wet,
          mix,
          duck,
          sweep,
          rise,
          sends,
          matched: null as AudioWorkletNode | null,
          timed: null as TimedFxUnit | null,
        },
      ];
    }),
  ) as Record<
    InstrumentId,
    {
      input: GainNode;
      balance: GainNode;
      tone: BiquadFilterNode;
      dry: GainNode;
      post: BiquadFilterNode;
      wet: GainNode;
      mix: GainNode;
      duck: GainNode;
      sweep: BiquadFilterNode;
      rise: BiquadFilterNode;
      sends: Record<"room" | "echo" | "tape", GainNode>;
      matched: AudioWorkletNode | null;
      timed: TimedFxUnit | null;
    }
  >;
  // Diffuse, filtered stereo room. Dry bass stays centered.
  const impulse = ctx.createBuffer(
    2,
    Math.floor(ctx.sampleRate * 3.4),
    ctx.sampleRate,
  );
  for (let c = 0; c < 2; c++) {
    const d = impulse.getChannelData(c);
    let sm = 0;
    for (let i = 0; i < d.length; i++) {
      const noise = Math.random() * 2 - 1;
      sm += (noise - sm) * 0.22;
      d[i] =
        (sm * Math.exp(-i / (ctx.sampleRate * 0.72)) +
          (noise - sm) * 0.16 * Math.exp(-i / (ctx.sampleRate * 0.3))) *
        Math.min(1, i / (ctx.sampleRate * 0.018)) *
        Math.min(1, (d.length - i) / (ctx.sampleRate * 0.08));
    }
    [0.028, 0.046, 0.073, 0.112, 0.169].forEach((t, j) => {
      d[
        Math.floor((t + c * 0.011 + (j % 2 ? c * 0.004 : 0)) * ctx.sampleRate)
      ] += 0.32 / (j + 1);
    });
  }
  const room = ctx.createConvolver();
  room.buffer = impulse;
  const roomDelay = ctx.createDelay(0.1);
  roomDelay.delayTime.value = 0.042;
  const roomHP = filter("highpass", 220),
    roomLP = filter("lowpass", 8200),
    roomOut = gain(1.05);
  roomIn.connect(roomDelay);
  roomDelay.connect(roomHP);
  roomHP.connect(roomLP);
  roomLP.connect(room);
  room.connect(roomOut);
  roomOut.connect(sum);
  const echoHP = filter("highpass", 310),
    echoLP = filter("lowpass", 4300),
    d1 = ctx.createDelay(2),
    d2 = ctx.createDelay(2),
    fb1 = gain(0.32),
    fb2 = gain(0.32),
    pan1 = ctx.createStereoPanner(),
    pan2 = ctx.createStereoPanner(),
    echoOut = gain(0.78);
  pan1.pan.value = -0.66;
  pan2.pan.value = 0.66;
  echoIn.connect(echoHP);
  echoHP.connect(d1);
  d1.connect(pan1);
  pan1.connect(echoOut);
  d1.connect(fb1);
  fb1.connect(echoLP);
  echoLP.connect(d2);
  d2.connect(pan2);
  pan2.connect(echoOut);
  d2.connect(fb2);
  fb2.connect(d1);
  echoOut.connect(sum);
  const tape = ctx.createDelay(0.15),
    tapeLP = filter("lowpass", 3800),
    tapeOut = gain(0),
    wow = ctx.createOscillator(),
    wowDepth = gain(0.0038);
  tape.delayTime.value = 0.018;
  wow.frequency.value = 0.7;
  wow.connect(wowDepth);
  wowDepth.connect(tape.delayTime);
  tapeIn.connect(tape);
  tape.connect(tapeLP);
  tapeLP.connect(tapeOut);
  tapeOut.connect(sum);
  wow.start();
  // Gentle mix glue before a linked stereo look-ahead limiter, with a peak-safe fallback.
  const dc = filter("highpass", 27),
    trim = gain(1),
    glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -13;
  glue.ratio.value = 2.2;
  glue.knee.value = 16;
  glue.attack.value = 0.012;
  glue.release.value = 0.16;
  const fallback = ctx.createWaveShaper();
  fallback.curve = SAFE;
  fallback.oversample = "2x";
  const tapeDelay = ctx.createDelay(4);
  let tapeStopping = false;
  const gate = gain(1),
    monitor = gain(0.72),
    analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  sum.connect(dc);
  dc.connect(trim);
  trim.connect(glue);
  glue.connect(fallback);
  fallback.connect(tapeDelay);
  tapeDelay.connect(gate);
  gate.connect(analyser);
  analyser.connect(monitor);
  monitor.connect(ctx.destination);
  const recordTarget =
    "createMediaStreamDestination" in ctx
      ? ctx.createMediaStreamDestination()
      : null;
  if (recordTarget) gate.connect(recordTarget);
  let fx: EffectState = {
    crunch: false,
    sidechain: false,
    echo: false,
    reverb: false,
    filter: false,
    roll: false,
    sweep: false,
    freeze: false,
    tape: false,
  };
  let style = "";
  let beat = 0.5;
  let limiterMode = "fallback";
  const ready = (async () => {
    const attachTimed = (worklet: boolean) => {
      for (const id of IDS) {
        const ch = channels[id],
          unit = createTimedFx(ctx, id, worklet);
        ch.mix.disconnect(ch.sweep);
        ch.mix.connect(unit.node);
        unit.node.connect(ch.sweep);
        ch.timed = unit;
      }
    };
    if (!ctx.audioWorklet) {
      attachTimed(false);
      return;
    }
    let limiter: AudioWorkletNode | undefined;
    const matched: AudioWorkletNode[] = [];
    try {
      await ctx.audioWorklet.addModule(
        new URL("./studio-dsp.js", import.meta.url),
      );
      // Construct the complete graph before disconnecting the working fallback.
      limiter = new AudioWorkletNode(ctx, "studio-limiter", {
        outputChannelCount: [2],
      });
      for (const id of IDS) {
        const ch = channels[id],
          node = new AudioWorkletNode(ctx, "matched-drive", {
            numberOfInputs: 2,
            outputChannelCount: [2],
          });
        matched.push(node);
        ch.tone.connect(node, 0, 0);
        ch.post.connect(node, 0, 1);
      }
      limiter.connect(tapeDelay);
      glue.disconnect();
      glue.connect(limiter);
      fallback.disconnect();
      IDS.forEach((id, i) => {
        const ch = channels[id];
        ch.dry.disconnect();
        ch.wet.disconnect();
        matched[i].connect(ch.mix);
        ch.matched = matched[i];
      });
      limiterMode = "lookahead";
      attachTimed(true);
    } catch {
      limiter?.disconnect();
      matched.forEach((node) => node.disconnect());
      glue.disconnect();
      fallback.disconnect();
      glue.connect(fallback);
      fallback.connect(tapeDelay);
      for (const id of IDS) {
        const ch = channels[id];
        ch.dry.disconnect();
        ch.wet.disconnect();
        ch.dry.connect(ch.mix);
        ch.wet.connect(ch.mix);
        ch.matched = null;
      }
      for (const id of IDS) {
        const ch = channels[id];
        if (ch.timed) {
          ch.mix.disconnect();
          ch.timed.close();
          ch.timed = null;
          ch.mix.connect(ch.sweep);
        }
      }
      attachTimed(false);
      limiterMode = "fallback";
    }
  })();
  const engine: Engine = {
    ctx,
    drumBus: channels.drums.input,
    bassBus: channels.bass.input,
    leadBus: channels.synth.input,
    keysBus: channels.keys.input,
    noise,
    recordTarget,
    analyser,
    sources,
    ready,
    get limiterMode() {
      return limiterMode;
    },
    voicing: { key: "", notes: null },
    bpm: 120,
    lastLead: null,
    lastBass: null,
    setVolume(v, m) {
      ramp(monitor.gain, m ? 0 : Math.max(0, Math.min(1, v)));
    },
    setTrackLevel(id, v) {
      ramp(
        channels[id].input.gain,
        Math.max(0, Math.min(1, v)) *
          { drums: 0.95, bass: 0.69, synth: 1.74, keys: 1.27 }[id],
      );
    },
    configureStyle(f: Feel) {
      engine.bpm = f.bpm;
      beat = 60 / f.bpm;
      ramp(channels.drums.balance.gain, DRUM_STYLE_GAIN[f.id] ?? 0.72);
      if (style !== f.id) {
        style = f.id;
        ramp(trim.gain, STYLE_GAIN[style] ?? 1);
      }
    },
    duck(at, strength) {
      if (!fx.sidechain) return;
      for (const id of IDS) {
        const amount = AMOUNTS[id].pump;
        if (!amount) continue;
        const p = channels[id].duck.gain;
        const t = Math.max(at, ctx.currentTime);
        p.cancelAndHoldAtTime(t);
        p.linearRampToValueAtTime(
          Math.max(0.1, 1 - amount * strength),
          t + 0.0045,
        );
        p.setValueAtTime(Math.max(0.1, 1 - amount * strength), t + 0.045);
        p.exponentialRampToValueAtTime(
          PUMP_RECOVERY[id],
          t + Math.min(0.38, beat * 0.82),
        );
      }
    },
    tapeStop(seconds = 2, at = ctx.currentTime) {
      if (tapeStopping) return;
      tapeStopping = true;
      const duration = Math.max(0.5, Math.min(3, seconds)),
        t = Math.max(at, ctx.currentTime);
      // Increasing delay with a quadratic curve continuously reduces read speed
      // from 1 to 0: both pitch and timing slow down, without a fake volume-only stop.
      const curve = new Float32Array(257);
      for (let i = 0; i < curve.length; i++) {
        const x = i / (curve.length - 1);
        curve[i] = duration * 0.5 * x * x;
      }
      tapeDelay.delayTime.cancelAndHoldAtTime(t);
      tapeDelay.delayTime.setValueCurveAtTime(curve, t, duration);
      gate.gain.cancelAndHoldAtTime(t);
      gate.gain.setValueAtTime(1, t + duration - 0.18);
      gate.gain.linearRampToValueAtTime(0, t + duration);
    },
    silence() {
      engine.lastLead = null;
      const t = ctx.currentTime;
      tapeStopping = false;
      tapeDelay.delayTime.cancelAndHoldAtTime(t);
      tapeDelay.delayTime.setValueAtTime(0, t + 0.045);
      ramp(gate.gain, 0, t, 0.006);
      for (const source of sources) {
        try {
          source.stop(t + 0.035);
        } catch {
          /* ended */
        }
      }
      sources.clear();
      ramp(roomOut.gain, 0);
      ramp(echoOut.gain, 0);
      ramp(tapeOut.gain, 0);
      for (const id of IDS) channels[id].timed?.reset(ctx.currentTime);
    },
    activate() {
      if (tapeStopping) return;
      ramp(gate.gain, 1, ctx.currentTime + 0.045, 0.012);
      ramp(roomOut.gain, 1.05, ctx.currentTime + 0.6, 0.08);
      ramp(echoOut.gain, 0.78, ctx.currentTime + 0.6, 0.08);
    },
    setEffects(next, bpm, at = ctx.currentTime, barDur = (60 / bpm) * 4) {
      const pumpChanged = next.sidechain !== fx.sidechain;
      fx = { ...next };
      beat = 60 / bpm;
      const t = Math.max(at, ctx.currentTime);
      for (const id of IDS) {
        const ch = channels[id],
          a = AMOUNTS[id];
        const wet =
          next.crunch && (id === "drums" || id === "bass") ? a.drive : 0;
        if (ch.matched) ramp(ch.matched.parameters.get("mix")!, wet, t, 0.025);
        else {
          ramp(ch.dry.gain, 1 - wet, t);
          ramp(ch.wet.gain, wet * 0.16, t);
        }
        ramp(ch.sends.echo.gain, next.echo ? a.echo : 0, t);
        ramp(ch.sends.room.gain, next.reverb ? a.room : 0, t);
        ramp(ch.sends.tape.gain, next.tape ? a.tape : 0, t);
        if (pumpChanged)
          ramp(ch.duck.gain, next.sidechain ? PUMP_RECOVERY[id] : 1, t);
        ch.timed?.apply(next, bpm, t, barDur);
      }
      ramp(d1.delayTime, beat * 0.75, t, 0.04);
      ramp(d2.delayTime, beat * 0.75, t, 0.04);
      ramp(tapeOut.gain, next.tape ? 0.75 : 0, t, 0.04);
      ramp(wow.frequency, 1 / (beat * 2), t);
    },
    close() {
      wow.stop();
      for (const id of IDS) channels[id].timed?.close();
      if ("close" in ctx && ctx.state !== "closed") void ctx.close();
    },
  };
  return engine;
}

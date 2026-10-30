import {playProgram,osc,finish,registerVoiceContext} from "./voice-renderer";
import { leadProgram } from "./lead-programs";
import { backingPatchBus } from "./backing-patch-fx";
import { leadPatchBus } from "./lead-patch-fx";
import { normalizeLeadVoice, normalizeBackingVoice } from "./melodic-catalog";
import { normalizeBassVoice } from "./bass-catalog";
import { loadDrumSamples, playSampleDrum } from "./drum-sampler";
import { createMixer } from "./studio-mixer";
import { playStringBass } from "./string-bass";
import { bassProgram } from "./bass-programs";
import { STUDIO_KEYS } from "./studio-bank";
import { type VoiceProgram } from "./synthesis";
export type AudioClock = AudioContext | OfflineAudioContext;
import {
  barOf,
  chordAt,
  chordTones,
  degreeToMidi,
  fitMidi,
  type BassVoice,
  type Chord,
  type DrumHit,
  type Feel,
  type Harmony,
  type InstrumentId,
  type KeyHit,
  type KeysVoice,
  type KitId,
  type LeadVoice,
  type SongPatterns,
  type VoiceChoices,
  voicesFor,
} from "./music";

import { type EffectState } from "./effects";
export type { EffectState } from "./effects";

export type Engine = {
  ctx: AudioClock;
  sources: Set<AudioScheduledSourceNode>;
  ready: Promise<void>;
  readonly limiterMode: string;
  configureStyle: (feel: Feel) => void;
  duck: (at: number, strength: number) => void;
  drumBus: GainNode;
  bassBus: GainNode;
  keysBus: GainNode;
  leadBus: GainNode;
  recordTarget: MediaStreamAudioDestinationNode | null;
  analyser: AnalyserNode;
  setVolume: (volume: number, muted: boolean) => void;
  setTrackLevel: (id: InstrumentId, level: number) => void;
  silence: () => void;
  tapeStop: (seconds?: number, at?: number) => void;
  activate: () => void;
  noise: AudioBuffer;
  voicing: { key: string; notes: number[] | null };
  bpm: number;
  lastLead: { freq: number; time: number; end: number; voice: string } | null;
  lastBass: { freq: number; time: number } | null;
  setEffects: (
    fx: EffectState,
    bpm: number,
    at?: number,
    barDur?: number,
  ) => void;
  close: () => void;
};

const mtof = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

export function createEngine(context?: AudioClock): Engine {
  const e = createMixer(context);
  registerVoiceContext(e.ctx, e.sources);
  e.ready = Promise.all([e.ready, loadDrumSamples(e.ctx)]).then(
    () => undefined,
  );
  return e;
}

/* ---------- Sampled drum kits, seven pieces in every kit ---------- */
export function playDrums(
  e: Engine,
  hit: DrumHit,
  t: number,
  feel: Feel,
  step: number,
  kit: KitId = feel.kit,
): number {
  let strength = 0;
  for (const part of [
    "kick",
    "snare",
    "clap",
    "hat",
    "open",
    "crash",
    "tom",
  ] as const) {
    const velocity = hit[part] ?? 0;
    if (velocity <= 0.05) continue;
    if (part === "hat" && (hit.open ?? 0) > 0.05) continue;
    if (part === "kick") e.duck(t, velocity);
    playSampleDrum(e, part, t, velocity, kit, step);
    if (part === "hat" && hit.hatRepeat) {
      const count = Math.max(1, Math.min(4, Math.round(hit.hatRepeat)));
      for (let r = 1; r < count; r++)
        playSampleDrum(
          e,
          part,
          t + ((60 / feel.bpm / 4) * r) / count,
          velocity * 0.88 ** r,
          kit,
          step,
        );
    }
    strength = Math.max(
      strength,
      velocity * (part === "hat" ? 0.3 : part === "open" ? 0.55 : 1),
    );
  }
  return strength;
}

/* ---------- Curated bass bank: two strings and six clean synthesizers ---------- */
export function playBass(
  e: Engine,
  midi: number,
  t: number,
  len: number,
  vel: number,
  voice: BassVoice,
) {
  voice = normalizeBassVoice(voice);
  if (voice === "round" || voice === "picked") {
    playStringBass(e, midi, t, len, vel, voice === "round" ? "finger" : "pick");
    return;
  }
  if (["sub808", "slapHouse", "overdrive808", "reeseDeep", "reeseWide"].includes(voice))
    midi = fitMidi(midi - 12, 24, 43);
  const program = bassProgram(voice);
  if (!program) return;
  const gate = program.pluck
    ? Math.min(len, Math.max(0.06, program.decay))
    : len;
  playProgram(
    e,
    midi,
    t,
    len,
    vel,
    {
      ...program,
      decay: Math.min(
        program.decay,
        Math.max(0.015, gate - program.attack - 0.008),
      ),
    },
    e.bassBus,
    0,
  );
}

/* ---------- lead ---------- */

export function playLead(
  e: Engine,
  midi: number,
  t: number,
  len: number,
  vel: number,
  voice: LeadVoice,
  slot = 0,
  glide = 0,
) {
  voice = normalizeLeadVoice(voice);
  const patchBus = leadPatchBus(e, voice);
  vel *= slot === 1 ? 0.56 : 1;
  if (voice === "electricGuitar" || voice === "nylonLead") {
    playStringBass(
      e,
      midi,
      t,
      len,
      vel * 0.72,
      voice === "electricGuitar" ? "pick" : "finger",
      patchBus,
    );
    return;
  }
  const program = leadProgram(voice);
  const previous = e.lastLead, frequency = mtof(midi);
  const canSlide = ["brightSaw","pulseLead","acidLead","hyperLead","vowelLead","chiptunePulse","whisperLead","violinLead"].includes(voice);
  if (slot === 0 && glide > 0 && canSlide && previous?.voice === voice &&
      t >= previous.time && t <= previous.end + .16 &&
      Math.abs(12*Math.log2(frequency/previous.freq)) <= 9) {
    program.glideFrom = previous.freq;
    program.glideTime = Math.min(.15, Math.max(.035, glide));
  }
  if (slot === 0) e.lastLead = {freq:frequency,time:t,end:t+len,voice};
  program.resonance = Math.min(program.resonance ?? 0.7, 2.6);
  if (voice === "vowelLead") {
    program.formants = [700, 1150, 2500];
    program.wave = "sawtooth";
  }
  playProgram(
    e,
    midi,
    t,
    len,
    vel,
    program,
    patchBus,
    Math.max(-0.28, Math.min(0.28, (midi - 72) / 60)) +
      (slot === 1 ? -0.22 : 0),
  );
}

/* ---------- keys ---------- */

export function playKey(
  e: Engine,
  midi: number,
  t: number,
  len: number,
  vel: number,
  voice: KeysVoice,
  style: KeyHit["style"],
  panValue: number,
) {
  voice = normalizeBackingVoice(voice);
  const program: VoiceProgram = {
    ...STUDIO_KEYS[voice].program,
    drive: undefined,
  };
  const gate = style === "stab" ? Math.min(len, 0.23) : len;
  playProgram(e, midi, t, gate, vel, program, backingPatchBus(e, voice), panValue);
}

function voiceChord(e: Engine, h: Harmony, chord: Chord): number[] {
  const key = JSON.stringify([h.semitone, h.scale, chord]);
  if (e.voicing.key === key && e.voicing.notes) return e.voicing.notes;
  const base = chordTones(chord)
    .slice(0, 3)
    .map((degree) => degreeToMidi(h, degree, 4, chord));
  const candidates: number[][] = [];
  for (let inversion = 0; inversion < 3; inversion += 1) {
    const voiced = base.map(
      (note, index) => note + (index < inversion ? 12 : 0),
    );
    candidates.push(
      voiced,
      voiced.map((n) => n - 12),
      voiced.map((n) => n + 12),
    );
  }
  const playable = candidates
    .map((notes) => [...notes].sort((a, b) => a - b))
    .filter((notes) => notes.every((n) => n >= 55 && n <= 79));
  const pool = playable.length ? playable : [[...base].sort((a, b) => a - b)];
  const previous = e.voicing.notes;
  let best = pool[0];
  if (previous) {
    let bestScore = Number.POSITIVE_INFINITY;
    pool.forEach((candidate) => {
      const score = candidate.reduce(
        (sum, note, index) => sum + Math.abs(note - (previous[index] ?? note)),
        0,
      );
      if (score < bestScore) {
        best = candidate;
        bestScore = score;
      }
    });
  }
  e.voicing = { key, notes: best };
  return best;
}

export function playChord(
  e: Engine,
  h: Harmony,
  chord: Chord,
  t: number,
  len: number,
  vel: number,
  style: KeyHit["style"],
  voice: KeysVoice,
) {
  const notes = [...voiceChord(e, h, chord)];
  if (chord.seventh)
    notes.push(fitMidi(degreeToMidi(h, chord.root + 6, 4, chord), 58, 78));
  const pans = [-0.24, 0.02, 0.26, -0.1];
  const spread = style === "arp" ? 0.04 : style === "pad" ? 0.012 : 0.006;
  notes.forEach((note, index) => {
    playKey(
      e,
      note,
      t + index * spread,
      len,
      vel * (index === 3 ? 0.55 : 1),
      voice,
      style,
      pans[index] ?? 0,
    );
  });
}

/* ---------- sequencing ---------- */

export function playStep(
  e: Engine,
  id: InstrumentId,
  patterns: SongPatterns,
  h: Harmony,
  feel: Feel,
  bar: number,
  step: number,
  t: number,
  voices?: VoiceChoices,
): number {
  e.configureStyle(feel);
  const chord = chordAt(h, bar);
  const sounds = voices ?? voicesFor(feel);
  const stepDur = 60 / feel.bpm / 4;

  if (id === "drums") {
    const hit = barOf(patterns.drums, bar)[step];
    let strength = hit ? playDrums(e, hit, t, feel, step, sounds.drums) : 0;
    if (step === 0 && bar % 8 === 0) {
      if (!(hit?.crash ?? 0))
        playSampleDrum(
          e,
          "crash",
          t,
          bar === 0 ? 0.5 : 0.85,
          sounds.drums,
          step,
        );
      strength = 1;
    }
    return strength;
  }

  if (id === "bass") {
    const hit = barOf(patterns.bass, bar)[step];
    if (!hit) return 0;
    let midi: number;
    if (hit.approach) {
      const next = chordAt(h, bar + 1);
      midi = fitMidi(degreeToMidi(h, next.root - 1, 2, next), 36, 55);
    } else {
      midi = fitMidi(degreeToMidi(h, chord.root + hit.rel, 2, chord), 36, 55);
    }
    playBass(
      e,
      midi,
      t,
      Math.max(0.09, hit.len * stepDur * 0.9),
      hit.vel,
      sounds.bass,
    );
    return hit.vel;
  }

  if (id === "synth") {
    const hit = barOf(patterns.synth, bar)[step];
    if (!hit) return 0;
    const dur = Math.max(0.08, hit.len * stepDur * 0.92);
    if (hit.grace !== undefined) {
      const graceAt = Math.max(e.ctx.currentTime + 0.004, t - stepDur * 0.32);
      playLead(
        e,
        degreeToMidi(h, hit.rel + hit.grace, 3, chord),
        graceAt,
        Math.max(0.035, stepDur * 0.24),
        hit.vel * 0.5,
        sounds.synth,
      );
    }
    playLead(
      e,
      degreeToMidi(h, hit.rel, 3, chord),
      t,
      dur,
      hit.vel,
      sounds.synth,
      0,
      (hit.glide ?? 0) * stepDur,
    );
    if (hit.harmony) {
      const candidates = chordTones(chord)
        .flatMap((n) => [n, n + 7, n + 14, n + 21])
        .filter((n) => n < hit.rel && hit.rel - n <= 6)
        .sort(
          (a, b) => Math.abs(a - (hit.rel - 2)) - Math.abs(b - (hit.rel - 2)),
        );
      const harmonyDegree = candidates[0] ?? hit.rel - 7;
      playLead(
        e,
        degreeToMidi(h, harmonyDegree, 3, chord),
        t + 0.014,
        dur,
        hit.vel * 0.86,
        sounds.synth,
        1,
      );
    }
    return hit.vel;
  }

  const hit = barOf(patterns.keys, bar)[step];
  if (!hit) return 0;
  if (hit.style === "arp") {
    const notes = voiceChord(e, h, chord);
    const note =
      notes[hit.tone % notes.length] + (hit.tone >= notes.length ? 12 : 0);
    playKey(
      e,
      note,
      t,
      Math.max(0.1, hit.len * stepDur),
      hit.vel,
      sounds.keys,
      "arp",
      hit.tone % 2 ? 0.2 : -0.2,
    );
    return hit.vel * 0.8;
  }
  playChord(
    e,
    h,
    chord,
    t,
    hit.style === "stab" ? 0.14 : Math.max(0.2, hit.len * stepDur),
    hit.vel,
    hit.style,
    sounds.keys,
  );
  return hit.vel;
}

export function playTick(e: Engine, t: number, accent: boolean) {
  const o = osc(e.ctx, "sine", accent ? 920 : 640, t);
  const g = e.ctx.createGain();
  g.gain.setValueAtTime(accent ? 0.07 : 0.04, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
  o.connect(g);
  g.connect(e.drumBus);
  o.start(t);
  o.stop(t + 0.05);
  finish(o, [o, g]);
}

export function previewInstrument(
  e: Engine,
  id: InstrumentId,
  patterns: SongPatterns,
  h: Harmony,
  feel: Feel,
  voices?: VoiceChoices,
) {
  e.activate();
  const t = e.ctx.currentTime + 0.075;
  const stepDur = 60 / feel.bpm / 4;
  const count =
    id === "keys" && feel.keysVoice !== "musicbox" ? 1 : feel.steps / 2;
  for (let step = 0; step < count; step += 1)
    playStep(e, id, patterns, h, feel, 0, step, t + step * stepDur, voices);
}

export function previewHarmony(
  e: Engine,
  h: Harmony,
  feel: Feel,
  voices?: VoiceChoices,
) {
  const start = e.ctx.currentTime + 0.02;
  [h.A[0], h.A[1]].forEach((chord, index) => {
    const t = start + index * 0.5;
    playBass(
      e,
      fitMidi(degreeToMidi(h, chord.root, 2, chord), 36, 55),
      t,
      0.42,
      0.6,
      voices?.bass ?? feel.bassVoice,
    );
    playChord(
      e,
      h,
      chord,
      t,
      0.42,
      0.55,
      "pad",
      voices?.keys ?? feel.keysVoice,
    );
  });
}

export function previewFeel(
  e: Engine,
  patterns: SongPatterns,
  h: Harmony,
  feel: Feel,
  voices?: VoiceChoices,
) {
  const sounds = voices ?? voicesFor(feel);
  const t = e.ctx.currentTime + 0.02;
  const stepDur = 60 / feel.bpm / 4;
  for (let step = 0; step < Math.min(8, feel.steps); step += 1) {
    playStep(
      e,
      "drums",
      patterns,
      h,
      feel,
      0,
      step,
      t + step * stepDur,
      sounds,
    );
    playStep(e, "bass", patterns, h, feel, 0, step, t + step * stepDur, sounds);
  }
}

/* ---------- export ---------- */

export async function audioBufferToMp3(
  audioBuffer: AudioBuffer,
): Promise<Blob> {
  const worker = new Worker(new URL("./mp3.worker.ts", import.meta.url), {
    type: "module",
  });
  const channels = Array.from(
    { length: Math.min(2, audioBuffer.numberOfChannels) },
    (_, i) => audioBuffer.getChannelData(i).slice(),
  );
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("Encoding timeout"));
    }, 30000);
    const done = () => {
      window.clearTimeout(timeout);
      worker.terminate();
    };
    worker.onmessage = (event) => {
      done();
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(new Blob(event.data.parts, { type: "audio/mpeg" }));
    };
    worker.onerror = (event) => {
      done();
      reject(new Error(event.message));
    };
    worker.postMessage(
      { channels, sampleRate: audioBuffer.sampleRate },
      channels.map((c) => c.buffer),
    );
  });
}
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels);
  const data = new ArrayBuffer(44 + buffer.length * channels * 2);
  const view = new DataView(data);
  const word = (s: string, o: number) =>
    [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  word("RIFF", 0);
  view.setUint32(4, data.byteLength - 8, true);
  word("WAVEfmt ", 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  word("data", 36);
  view.setUint32(40, buffer.length * channels * 2, true);
  for (let i = 0; i < buffer.length; i++)
    for (let c = 0; c < channels; c++)
      view.setInt16(
        44 + (i * channels + c) * 2,
        Math.max(-1, Math.min(1, buffer.getChannelData(c)[i])) * 32767,
        true,
      );
  return new Blob([data], { type: "audio/wav" });
}

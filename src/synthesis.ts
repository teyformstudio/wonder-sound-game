/** Authored extra voices. Each program has its own spectrum, envelope and articulation. */
export type VoiceProgram = {
  wave: OscillatorType;
  level: number;
  cutoff: number;
  resonance?: number;
  attack: number;
  decay: number;
  sustain: number;
  release: number;
  detune?: readonly number[];
  harmonics?: readonly number[];
  partials?: readonly (readonly [number,number])[];
  drive?: number;
  transient?: number;
  vibrato?: number;
  tremolo?: number;
  fm?: number;
  ratio?: number;
  pluck?: boolean;
  octave?: number;
  sweep?: number;
  filterType?: BiquadFilterType;
  filterSlope?: 12 | 24;
  filterAttack?: number;
  filterLfo?: number;
  filterLfoDepth?: number;
  driveMode?: "soft" | "tube" | "hard";
  subLevel?: number;
  bodyLevel?: number;
  partialDecay?: number;
  pitchStart?: number;
  glideFrom?: number;
  glideTime?: number;
  stereoSpread?: number;
  lowSplit?: number;
  formants?: readonly number[];
};
export const EXTRA_BASS: Record<string, VoiceProgram> = {
  sinepluck: {
    wave: "sine",
    level: 0.42,
    cutoff: 1400,
    attack: 0.004,
    decay: 0.13,
    sustain: 0.18,
    release: 0.08,
    harmonics: [1, 0.24, 0.08],
    pluck: true,
  },
  slap: {
    wave: "triangle",
    level: 0.31,
    cutoff: 3200,
    attack: 0.002,
    decay: 0.08,
    sustain: 0.3,
    release: 0.055,
    harmonics: [1, 0.4, 0.18, 0.08],
    sweep: 400,
  },
  picked: {
    wave: "triangle",
    level: 0.35,
    cutoff: 2400,
    attack: 0.003,
    decay: 0.1,
    sustain: 0.62,
    release: 0.07,
    harmonics: [1, 0.38, 0.14],
    sweep: 600,
  },
  moog: {
    wave: "sawtooth",
    level: 0.24,
    cutoff: 1700,
    resonance: 2.2,
    attack: 0.006,
    decay: 0.18,
    sustain: 0.55,
    release: 0.1,
    detune: [-4, 4],
    sweep: 280,
  },
  wobble: {
    wave: "sawtooth",
    level: 0.23,
    cutoff: 1200,
    resonance: 3,
    attack: 0.01,
    decay: 0.15,
    sustain: 0.7,
    release: 0.12,
    detune: [-9, 9],
    fm: 0.15,
    ratio: 0.5,
    sweep: 400,
  },
  digital: {
    wave: "sine",
    level: 0.38,
    cutoff: 2000,
    attack: 0.006,
    decay: 0.16,
    sustain: 0.65,
    release: 0.14,
    fm: 1.3,
    ratio: 2,
  },
  chip: {
    wave: "square",
    level: 0.2,
    cutoff: 1700,
    attack: 0.004,
    decay: 0.06,
    sustain: 0.68,
    release: 0.035,
  },
  cello: {
    wave: "sawtooth",
    level: 0.22,
    cutoff: 1500,
    attack: 0.07,
    decay: 0.15,
    sustain: 0.72,
    release: 0.19,
    detune: [-3, 3],
    harmonics: [1, 0.15],
    sweep: 950,
  },
};
export const EXTRA_LEAD: Record<string, VoiceProgram> = {
  sine: {
    wave: "sine",
    level: 0.25,
    cutoff: 5000,
    attack: 0.018,
    decay: 0.12,
    sustain: 0.75,
    release: 0.17,
    harmonics: [1, 0.12],
  },
  fmlead: {
    wave: "sine",
    level: 0.2,
    cutoff: 6000,
    attack: 0.004,
    decay: 0.2,
    sustain: 0.2,
    release: 0.2,
    fm: 1.9,
    ratio: 2.01,
    pluck: true,
  },
  square: {
    wave: "square",
    level: 0.13,
    cutoff: 3400,
    attack: 0.005,
    decay: 0.08,
    sustain: 0.6,
    release: 0.06,
  },
  supersaw: {
    wave: "sawtooth",
    level: 0.14,
    cutoff: 4000,
    attack: 0.02,
    decay: 0.16,
    sustain: 0.64,
    release: 0.2,
    detune: [-16, -5, 5, 16],
    sweep: 1800,
  },
  pizzicato: {
    wave: "triangle",
    level: 0.25,
    cutoff: 4300,
    attack: 0.003,
    decay: 0.13,
    sustain: 0.08,
    release: 0.12,
    harmonics: [1, 0.35, 0.16, 0.08],
    pluck: true,
  },
  whistle: {
    wave: "sine",
    level: 0.23,
    cutoff: 4200,
    attack: 0.04,
    decay: 0.08,
    sustain: 0.88,
    release: 0.1,
    harmonics: [1, 0.04],
  },
  mutedguitar: {
    wave: "triangle",
    level: 0.27,
    cutoff: 3000,
    attack: 0.002,
    decay: 0.1,
    sustain: 0.08,
    release: 0.06,
    harmonics: [1, 0.5, 0.22, 0.1],
    pluck: true,
    sweep: 550,
  },
  koto: {
    wave: "sine",
    level: 0.22,
    cutoff: 5400,
    attack: 0.003,
    decay: 0.24,
    sustain: 0.04,
    release: 0.22,
    harmonics: [1, 0.45, 0.22, 0.08],
    pluck: true,
  },
  vocal: {
    wave: "sawtooth",
    level: 0.16,
    cutoff: 1900,
    resonance: 2.3,
    attack: 0.035,
    decay: 0.15,
    sustain: 0.64,
    release: 0.19,
    detune: [-4, 4],
    fm: 0.12,
    ratio: 3,
    sweep: 1000,
  },
  ocarina: {
    wave: "sine",
    level: 0.27,
    cutoff: 1800,
    attack: 0.045,
    decay: 0.12,
    sustain: 0.8,
    release: 0.15,
    harmonics: [1, 0.21, 0.06],
  },
};
export const EXTRA_KEYS: Record<string, VoiceProgram> = {
  piano: {
    wave: "sine",
    level: 0.18,
    cutoff: 5600,
    attack: 0.003,
    decay: 0.45,
    sustain: 0.12,
    release: 0.25,
    harmonics: [1, 0.5, 0.24, 0.13, 0.06, 0.025],
    sweep: 1600,
  },
  rhodes: {
    wave: "sine",
    level: 0.17,
    cutoff: 4600,
    attack: 0.006,
    decay: 0.3,
    sustain: 0.35,
    release: 0.28,
    fm: 0.7,
    ratio: 1,
  },
  warmPad: {
    wave: "sawtooth",
    level: 0.09,
    cutoff: 1600,
    attack: 0.16,
    decay: 0.2,
    sustain: 0.8,
    release: 0.4,
    detune: [-8, 8],
    sweep: 900,
  },
  shimmer: {
    wave: "sine",
    level: 0.14,
    cutoff: 6000,
    attack: 0.1,
    decay: 0.2,
    sustain: 0.6,
    release: 0.5,
    harmonics: [1, 0.32, 0.16, 0.08],
    detune: [-3, 3],
  },
  steelpan: {
    wave: "sine",
    level: 0.2,
    cutoff: 6800,
    attack: 0.003,
    decay: 0.25,
    sustain: 0.05,
    release: 0.2,
    fm: 1.6,
    ratio: 2,
    pluck: true,
  },
  vibes: {
    wave: "sine",
    level: 0.18,
    cutoff: 6000,
    attack: 0.005,
    decay: 0.45,
    sustain: 0.12,
    release: 0.35,
    harmonics: [1, 0.03, 0.26, 0.02],
    pluck: true,
  },
  guitar: {
    wave: "triangle",
    level: 0.17,
    cutoff: 3800,
    attack: 0.004,
    decay: 0.25,
    sustain: 0.12,
    release: 0.18,
    harmonics: [1, 0.42, 0.2, 0.08],
    sweep: 800,
  },
  synthbrass: {
    wave: "sawtooth",
    level: 0.12,
    cutoff: 3300,
    attack: 0.035,
    decay: 0.1,
    sustain: 0.65,
    release: 0.12,
    detune: [-5, 5],
    sweep: 1500,
  },
  sinekeys: {
    wave: "sine",
    level: 0.22,
    cutoff: 4200,
    attack: 0.006,
    decay: 0.14,
    sustain: 0.3,
    release: 0.14,
    harmonics: [1, 0.2],
  },
  accordion: {
    wave: "square",
    level: 0.105,
    cutoff: 2900,
    attack: 0.025,
    decay: 0.12,
    sustain: 0.8,
    release: 0.12,
    detune: [-6, 6],
    harmonics: [1, 0.15],
  },
};

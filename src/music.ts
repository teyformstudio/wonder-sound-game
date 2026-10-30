import {
  LEAD_IDS,
  BACKING_IDS,
  normalizeLeadVoice,
  normalizeBackingVoice,
} from "./melodic-catalog";
import {
  composeMelody,
  composeBass,
  composeDrums,
  composeBacking,
  arrangedVoices,
} from "./style-arrangements";
import { BASS_IDS, BASS_LABELS, normalizeBassVoice } from "./bass-catalog";
import { DRUM_KIT_IDS, DRUM_LABELS, normalizeDrumKit } from "./drum-catalog";
import {
  SCALES,
  progressionFor,
  makeChord,
  type ScaleId,
} from "./harmony-library";
import {
  STUDIO_LEAD,
  STUDIO_KEYS,
  type StudioDrumId,
  type StudioBassId,
  type StudioLeadId,
  type StudioKeysId,
} from "./studio-bank";
import { MODERN_STYLES, type ModernStyleId } from "./modern-styles";
export type InstrumentId = "drums" | "bass" | "synth" | "keys";
export type FeelId =
  | "lullaby"
  | "bounce"
  | "waltz"
  | "reggae"
  | "disco"
  | "parade"
  | "bossa"
  | "funk"
  | "dream"
  | "space"
  | "trap"
  | "house"
  | "retro"
  | "chill"
  | "dnb"
  | "garage"
  | "hiphop"
  | "afro"
  | "latin"
  | "chiptune"
  | "ambient"
  | "rock"
  | "kpop"
  | "future"
  | ModernStyleId;
export type Mode = "major" | "minor";
export type Section = "A" | "B";
export type KitId =
  | "soft"
  | "punchy"
  | "dub"
  | "march"
  | "bossa"
  | "lofi"
  | "space"
  | "toy"
  | "tribal"
  | "jungle"
  | "trap"
  | "house"
  | "retro"
  | "dnb"
  | "garage"
  | "hiphop"
  | "afro"
  | "latin"
  | "electro"
  | "acoustic"
  | "bitcrush"
  | "dubstepA"
  | "dubstepB"
  | "rock"
  | "techno"
  | "techTrance"
  | "hardstyle1"
  | StudioDrumId;
export type BassVoice =
  | "soft"
  | "round"
  | "disco"
  | "tuba"
  | "wood"
  | "fm"
  | "sub"
  | "acid"
  | "growl"
  | "slapHouse"
  | "overdrive808"
  | "reeseDeep"
  | "reeseWide"
  | "sub808"
  | "reese"
  | "pluck"
  | "sinepluck"
  | "slap"
  | "picked"
  | "moog"
  | "wobble"
  | "digital"
  | "chip"
  | "cello"
  | StudioBassId;
export type LeadVoice =
  | "flute"
  | "pluck"
  | "saw"
  | "bell"
  | "brass"
  | "reed"
  | "marimba"
  | "glass"
  | "glock"
  | "strings"
  | "kalimba"
  | "sine"
  | "fmlead"
  | "square"
  | "supersaw"
  | "pizzicato"
  | "whistle"
  | "mutedguitar"
  | "koto"
  | "vocal"
  | "ocarina"
  | StudioLeadId;
export type KeysVoice =
  | "musicbox"
  | "ep"
  | "organ"
  | "pad"
  | "celesta"
  | "clav"
  | "harp"
  | "choir"
  | "piano"
  | "rhodes"
  | "warmPad"
  | "shimmer"
  | "steelpan"
  | "vibes"
  | "guitar"
  | "synthbrass"
  | "sinekeys"
  | "accordion"
  | StudioKeysId;
export type VoiceChoices = {
  drums: KitId;
  bass: BassVoice;
  synth: LeadVoice;
  keys: KeysVoice;
};

export type SoundOptions = {
  [K in InstrumentId]: { id: VoiceChoices[K]; name: string }[];
};

export const SOUND_BANK: SoundOptions = {
  drums: DRUM_KIT_IDS.map((id) => ({ id, name: DRUM_LABELS[id].ru })),
  bass: BASS_IDS.map((id) => ({ id, name: BASS_LABELS[id].ru })),
  synth: LEAD_IDS.map((id) => ({ id, name: STUDIO_LEAD[id].names.ru })),
  keys: BACKING_IDS.map((id) => ({ id, name: STUDIO_KEYS[id].names.ru })),
};

export function voicesFor(feel: Feel, variation = 0): VoiceChoices {
  const arranged = arrangedVoices(feel.id, variation);
  if (arranged) return arranged;
  return {
    drums: normalizeDrumKit(feel.kit),
    bass: normalizeBassVoice(feel.bassVoice),
    synth: normalizeLeadVoice(feel.leadVoice),
    keys: normalizeBackingVoice(feel.keysVoice),
  };
}

const voiceBags = new Map<InstrumentId, string[]>();
export function rollVoice(
  id: InstrumentId,
  voices: VoiceChoices,
): VoiceChoices {
  let bag = voiceBags.get(id);
  if (!bag?.length) {
    bag = SOUND_BANK[id].map((v) => v.id).filter((v) => v !== voices[id]);
    // Fisher-Yates gives every sound one turn before repeats.
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    voiceBags.set(id, bag);
  }
  let next = bag.pop()!;
  if (next === voices[id] && bag.length) {
    const other = bag.pop()!;
    bag.unshift(next);
    next = other;
  }
  return { ...voices, [id]: next } as VoiceChoices;
}

export function soundLabel(id: InstrumentId, voices: VoiceChoices): string {
  return (
    SOUND_BANK[id].find((voice) => voice.id === voices[id])?.name ?? "звук"
  );
}

export function pickFeel(avoid: number, count = FEELS.length): number {
  const step = 1 + Math.floor(random() * (count - 1));
  return (avoid + step) % count;
}

export type Feel = {
  id: FeelId;
  name: string;
  line: string;
  bpm: number;
  swing: number;
  steps: 12 | 16;
  beats: 3 | 4;
  kit: KitId;
  bassVoice: BassVoice;
  leadVoice: LeadVoice;
  keysVoice: KeysVoice;
};

export type Chord = {
  alterations?: Record<number, number>;
  tones?: number[];
  quality?: string;
  root: number;
  numeral: string;
  seventh: boolean;
  raiseThird: boolean;
};
export type Harmony = {
  scaleId?: ScaleId;
  progressionId?: string;
  tonicName: string;
  semitone: number;
  mode: Mode;
  modeLabel: string;
  scale: number[];
  A: Chord[];
  B: Chord[];
  title: string;
};

export type DrumHit = {
  hatRepeat?: number;
  crash?: number;
  kick: number;
  snare: number;
  hat: number;
  open: number;
  clap: number;
  tom: number;
};
export type NoteHit = {
  rel: number;
  len: number;
  vel: number;
  approach?: boolean;
  grace?: number;
  glide?: number;
  harmony?: boolean;
};
export type KeyHit = {
  style: "pad" | "stab" | "arp";
  tone: number;
  len: number;
  vel: number;
};
export type Bar<T> = Array<T | null>;
export type SectionBars<T> = Record<Section, Bar<T>[]>;
export type SongPatterns = {
  drums: SectionBars<DrumHit>;
  bass: SectionBars<NoteHit>;
  synth: SectionBars<NoteHit>;
  keys: SectionBars<KeyHit>;
};
export type Variants = Record<InstrumentId, number>;

export const FEELS: Feel[] = [
  {
    id: "lullaby",
    name: "Колыбельная",
    line: "тихо и тепло",
    bpm: 76,
    swing: 0.04,
    steps: 16,
    beats: 4,
    kit: "soft",
    bassVoice: "soft",
    leadVoice: "flute",
    keysVoice: "musicbox",
  },
  {
    id: "bounce",
    name: "Прыг-скок",
    line: "весёлые скачки",
    bpm: 104,
    swing: 0.24,
    steps: 16,
    beats: 4,
    kit: "punchy",
    bassVoice: "round",
    leadVoice: "pluck",
    keysVoice: "ep",
  },
  {
    id: "waltz",
    name: "Вальс",
    line: "раз-два-три",
    bpm: 112,
    swing: 0,
    steps: 12,
    beats: 3,
    kit: "soft",
    bassVoice: "round",
    leadVoice: "bell",
    keysVoice: "harp",
  },
  {
    id: "reggae",
    name: "Качка",
    line: "волны качают",
    bpm: 88,
    swing: 0.1,
    steps: 16,
    beats: 4,
    kit: "tribal",
    bassVoice: "round",
    leadVoice: "reed",
    keysVoice: "ep",
  },
  {
    id: "disco",
    name: "Диско",
    line: "зеркальный шар",
    bpm: 120,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "punchy",
    bassVoice: "disco",
    leadVoice: "saw",
    keysVoice: "ep",
  },
  {
    id: "parade",
    name: "Парад",
    line: "праздничный марш",
    bpm: 126,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "march",
    bassVoice: "tuba",
    leadVoice: "brass",
    keysVoice: "organ",
  },
  {
    id: "bossa",
    name: "Босса-нова",
    line: "солнце на клавишах",
    bpm: 98,
    swing: 0.14,
    steps: 16,
    beats: 4,
    kit: "bossa",
    bassVoice: "wood",
    leadVoice: "kalimba",
    keysVoice: "clav",
  },
  {
    id: "funk",
    name: "Фанк",
    line: "раскачиваем поляну",
    bpm: 114,
    swing: 0.18,
    steps: 16,
    beats: 4,
    kit: "jungle",
    bassVoice: "growl",
    leadVoice: "reed",
    keysVoice: "clav",
  },
  {
    id: "dream",
    name: "Сад фей",
    line: "мягкие тайные тропы",
    bpm: 84,
    swing: 0.08,
    steps: 16,
    beats: 4,
    kit: "soft",
    bassVoice: "soft",
    leadVoice: "strings",
    keysVoice: "choir",
  },
  {
    id: "space",
    name: "Галактика",
    line: "полет сквозь звёзды",
    bpm: 132,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "space",
    bassVoice: "fm",
    leadVoice: "glass",
    keysVoice: "pad",
  },
  {
    id: "trap",
    name: "Трэп",
    line: "808 и быстрые хэты",
    bpm: 140,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "trap",
    bassVoice: "sub808",
    leadVoice: "bell",
    keysVoice: "pad",
  },
  {
    id: "house",
    name: "Хаус",
    line: "танцпол и хлопки",
    bpm: 124,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "house",
    bassVoice: "pluck",
    leadVoice: "saw",
    keysVoice: "organ",
  },
  {
    id: "retro",
    name: "Синтвейв",
    line: "неон восьмидесятых",
    bpm: 108,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "retro",
    bassVoice: "reese",
    leadVoice: "saw",
    keysVoice: "pad",
  },
  {
    id: "chill",
    name: "Чилл",
    line: "кассетный вечер",
    bpm: 86,
    swing: 0.2,
    steps: 16,
    beats: 4,
    kit: "lofi",
    bassVoice: "round",
    leadVoice: "kalimba",
    keysVoice: "ep",
  },
  {
    id: "dnb",
    name: "Драм-н-бейс",
    line: "ломаный бит и упругий бас",
    bpm: 170,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "dnb",
    bassVoice: "reese",
    leadVoice: "fmlead",
    keysVoice: "shimmer",
  },
  {
    id: "garage",
    name: "Гараж",
    line: "пружинящий двухшаговый ритм",
    bpm: 132,
    swing: 0.28,
    steps: 16,
    beats: 4,
    kit: "garage",
    bassVoice: "sinepluck",
    leadVoice: "mutedguitar",
    keysVoice: "rhodes",
  },
  {
    id: "hiphop",
    name: "Хип-хоп",
    line: "плотный грув и тёплые клавиши",
    bpm: 92,
    swing: 0.18,
    steps: 16,
    beats: 4,
    kit: "hiphop",
    bassVoice: "picked",
    leadVoice: "fmlead",
    keysVoice: "piano",
  },
  {
    id: "afro",
    name: "Афро-поп",
    line: "переплетение солнечных ритмов",
    bpm: 110,
    swing: 0.12,
    steps: 16,
    beats: 4,
    kit: "afro",
    bassVoice: "moog",
    leadVoice: "marimba",
    keysVoice: "guitar",
  },
  {
    id: "latin",
    name: "Латин-поп",
    line: "танцевальный ритм и перкуссия",
    bpm: 102,
    swing: 0.05,
    steps: 16,
    beats: 4,
    kit: "latin",
    bassVoice: "round",
    leadVoice: "brass",
    keysVoice: "piano",
  },
  {
    id: "chiptune",
    name: "8-бит",
    line: "мелодии маленькой аркады",
    bpm: 138,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "bitcrush",
    bassVoice: "chip",
    leadVoice: "square",
    keysVoice: "sinekeys",
  },
  {
    id: "ambient",
    name: "Эмбиент",
    line: "медленное звуковое путешествие",
    bpm: 68,
    swing: 0,
    steps: 16,
    beats: 4,
    kit: "soft",
    bassVoice: "soft",
    leadVoice: "ocarina",
    keysVoice: "shimmer",
  },
  {
    id: "rock",
    name: "Поп-рок",
    line: "живые барабаны и гитары",
    bpm: 128,
    swing: 0.02,
    steps: 16,
    beats: 4,
    kit: "acoustic",
    bassVoice: "picked",
    leadVoice: "mutedguitar",
    keysVoice: "organ",
  },
  {
    id: "kpop",
    name: "Кей-поп",
    line: "яркий припев и упругий бит",
    bpm: 118,
    swing: 0.04,
    steps: 16,
    beats: 4,
    kit: "electro",
    bassVoice: "slap",
    leadVoice: "supersaw",
    keysVoice: "synthbrass",
  },
  {
    id: "future",
    name: "Фьючер-бейс",
    line: "парящие аккорды и саб",
    bpm: 150,
    swing: 0.06,
    steps: 16,
    beats: 4,
    kit: "electro",
    bassVoice: "digital",
    leadVoice: "vocal",
    keysVoice: "warmPad",
  },
  ...MODERN_STYLES.map((s) => ({
    id: s.id,
    name: s.ru,
    line: s.line[1],
    bpm: s.bpm,
    swing: s.swing,
    steps: 16 as const,
    beats: 4 as const,
    kit: s.kit,
    bassVoice: s.bassVoice,
    leadVoice: s.leadVoice,
    keysVoice: s.keysVoice,
  })),
];

const FLAT_NAMES = [
  "До",
  "Ре♭",
  "Ре",
  "Ми♭",
  "Ми",
  "Фа",
  "Соль♭",
  "Соль",
  "Ля♭",
  "Ля",
  "Си♭",
  "Си",
];
const SHARP_NAMES = [
  "До",
  "До♯",
  "Ре",
  "Ре♯",
  "Ми",
  "Фа",
  "Фа♯",
  "Соль",
  "Соль♯",
  "Ля",
  "Ля♯",
  "Си",
];
const SHARP_MAJORS = [7, 2, 9, 4, 11, 6];
const SHARP_MINORS = [4, 11, 6, 1, 8];
const TONICS: Array<[string, number, number]> = [
  ["До", 0, 4],
  ["Ре", 2, 2],
  ["Ми", 4, 1],
  ["Фа", 5, 3],
  ["Соль", 7, 4],
  ["Ля", 9, 2],
  ["Си♭", 10, 1],
];

const FORM: Section[] = ["A", "A", "B", "B"];
let random = () => Math.random();
function seeded<T>(seed: number, fn: () => T): T {
  const prior = random;
  let state = seed | 0;
  random = () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try {
    return fn();
  } finally {
    random = prior;
  }
}
const pick = <T>(items: T[]): T => items[Math.floor(random() * items.length)];

export function placeOf(bar: number): { section: Section; index: number } {
  const b = ((bar % 16) + 16) % 16;
  return { section: FORM[Math.floor(b / 4)], index: b % 8 };
}

export function chordAt(h: Harmony, bar: number): Chord {
  const p = placeOf(bar);
  return h[p.section][p.index % 4];
}

export function barOf<T>(bars: SectionBars<T>, bar: number): Bar<T> {
  const p = placeOf(bar);
  return bars[p.section][p.index % bars[p.section].length];
}

function weightedTonic(): [string, number, number] {
  const total = TONICS.reduce((sum, t) => sum + t[2], 0);
  let ticket = random() * total;
  for (const tonic of TONICS) {
    ticket -= tonic[2];
    if (ticket <= 0) return tonic;
  }
  return TONICS[0];
}

export function createHarmony(
  feel: Feel,
  previous?: Harmony,
  variation?: number,
): Harmony {
  const version = variation ?? Math.floor(random() * 40);
  const page = progressionFor(
    feel.id,
    version,
    variation === undefined ? previous?.progressionId : undefined,
  );
  let tonic = weightedTonic();
  if (previous && tonic[1] === previous.semitone)
    tonic = pick(TONICS.filter((t) => t[1] !== previous.semitone));
  const scale = [...SCALES[page.scale]];
  const mode: Mode = scale[2] === 3 ? "minor" : "major";
  return {
    tonicName: tonic[0],
    semitone: tonic[1],
    mode,
    modeLabel: page.scale,
    scale,
    scaleId: page.scale,
    progressionId: page.id,
    A: page.A.split(" ").map((t) => makeChord(t, scale)),
    B: page.B.split(" ").map((t) => makeChord(t, scale)),
    title: `${tonic[0]} ${page.scale}`,
  };
}

export function degreeToMidi(
  h: Harmony,
  degree: number,
  octave: number,
  chord?: Chord,
): number {
  const wrapped = ((degree % 7) + 7) % 7;
  const shift = Math.floor(degree / 7);
  let interval = h.scale[wrapped] + (chord?.alterations?.[wrapped] ?? 0);
  if (chord?.raiseThird && wrapped === (chord.root + 2) % 7) interval += 1;
  return 12 * (octave + shift + 1) + h.semitone + interval;
}

export function fitMidi(midi: number, low: number, high: number): number {
  let note = midi;
  while (note > high) note -= 12;
  while (note < low) note += 12;
  return note;
}

export function chordTones(chord: Chord): number[] {
  return (chord.tones ?? [0, 2, 4, ...(chord.seventh ? [6] : [])]).map(
    (i) => chord.root + i,
  );
}

export function chordLabel(h: Harmony, chord: Chord): string {
  const sharps = (h.mode === "major" ? SHARP_MAJORS : SHARP_MINORS).includes(
    h.semitone,
  );
  const root = (sharps ? SHARP_NAMES : FLAT_NAMES)[
    ((degreeToMidi(h, chord.root, 4, chord) % 12) + 12) % 12
  ];
  const minor = chord.numeral === chord.numeral.toLowerCase();
  return `${root}${minor ? "m" : ""}${chord.seventh ? "7" : ""}`;
}

/* ---------- Authored genre arrangements ---------- */
export function makeSynth(
  feel: Feel,
  harmony: Harmony,
  variant: number,
): SectionBars<NoteHit> {
  return composeMelody(feel, harmony, variant);
}
export function makeBass(feel: Feel, variant: number): SectionBars<NoteHit> {
  return composeBass(feel, variant);
}
export function makeDrums(feel: Feel, variant: number): SectionBars<DrumHit> {
  return composeDrums(feel, variant);
}
export function makeKeys(feel: Feel, variant: number): SectionBars<KeyHit> {
  return composeBacking(feel, variant);
}

/* ---------- songs ---------- */

export function pickVariant(avoid = -1): number {
  let variant = Math.floor(random() * 16);
  if (variant === avoid) variant = (variant + 1) % 16;
  return variant;
}

export function phrasePair<T>(
  id: InstrumentId,
  part: SectionBars<T>,
): SectionBars<T> {
  const expand = (bars: Bar<T>[]): Bar<T>[] => {
    if (bars.length === 8) return bars;
    const first: Bar<T>[] = bars.map((b) =>
      b.map((h) => (h ? { ...h } : null)),
    );
    const n = first[3].length;
    const at = n - 4;
    if (id === "drums") {
      first[3] = bars[2].map((h) => (h ? { ...h } : null));
    } else {
      const end = bars[3][n - 1] as unknown as NoteHit | KeyHit | null;
      first[3] = first[3].map((hit, step) => (step >= at ? null : hit));
      if (end)
        first[3][at] = {
          ...end,
          len: 4,
          vel: 0.55,
          approach: false,
          harmony: false,
        } as unknown as T;
    }
    const second = bars.map((b, index) =>
      b.map((h) =>
        h
          ? {
              ...h,
              ...(id !== "drums" && index < 3
                ? { vel: (h as unknown as NoteHit).vel * 0.97 }
                : {}),
            }
          : null,
      ),
    );
    return [...first, ...second];
  };
  return { A: expand(part.A), B: expand(part.B) };
}
export function freshSong(
  feel: Feel,
  harmony: Harmony,
  songVersion = Math.floor(random() * 5),
): { patterns: SongPatterns; variants: Variants; songVersion: number } {
  const v = ((songVersion % 5) + 5) % 5;
  const variants: Variants = {
    drums: v,
    bass: v,
    synth: v,
    keys: v,
  };
  let seed = 2166136261;
  for (const c of `${feel.id}:${harmony.semitone}:${harmony.progressionId}:${v}`)
    seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return seeded(seed, () => ({
    songVersion: v,
    variants,
    patterns: {
      drums: phrasePair("drums", makeDrums(feel, variants.drums)),
      bass: phrasePair("bass", makeBass(feel, variants.bass)),
      synth: phrasePair("synth", makeSynth(feel, harmony, variants.synth)),
      keys: phrasePair("keys", makeKeys(feel, variants.keys)),
    },
  }));
}
export function regenerate(
  id: InstrumentId,
  feel: Feel,
  harmony: Harmony,
  variant: number,
  patterns: SongPatterns,
): SongPatterns {
  if (id === "drums")
    return { ...patterns, drums: phrasePair(id, makeDrums(feel, variant)) };
  if (id === "bass")
    return { ...patterns, bass: phrasePair(id, makeBass(feel, variant)) };
  if (id === "synth")
    return {
      ...patterns,
      synth: phrasePair(id, makeSynth(feel, harmony, variant)),
    };
  return { ...patterns, keys: phrasePair(id, makeKeys(feel, variant)) };
}
export function makeSoundChoices(
  feel: Feel,
  _previous?: VoiceChoices,
): VoiceChoices {
  return voicesFor(feel);
}

export function meterGroups(feel: Feel): number {
  return feel.steps === 12 ? 6 : 8;
}

export function groupActive(
  id: InstrumentId,
  patterns: SongPatterns,
  group: number,
  groups: number,
): boolean {
  const bar = patterns[id].A[0] as Bar<DrumHit | NoteHit | KeyHit>;
  const size = bar.length / groups;
  for (
    let i = Math.floor(group * size);
    i < Math.min(bar.length, Math.floor((group + 1) * size));
    i += 1
  ) {
    const hit = bar[i];
    if (!hit) continue;
    if (id !== "drums") return true;
    const d = hit as DrumHit;
    if (d.kick || d.snare || d.hat || d.open || d.clap || d.tom) return true;
  }
  return false;
}

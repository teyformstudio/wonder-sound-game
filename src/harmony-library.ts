import type { Chord } from "./music";
export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
} as const;
export type ScaleId = keyof typeof SCALES;
type Family = "pop" | "club" | "soul" | "dark" | "soft";
type Page = {
  id: string;
  scale: ScaleId;
  family: Family;
  A: string;
  B: string;
};
export const HARMONY_LIBRARY: Page[] = [
  {
    id: "open-road",
    scale: "major",
    family: "pop",
    A: "I V vi IV",
    B: "IV I V vi",
  },
  {
    id: "bright-circle",
    scale: "major",
    family: "pop",
    A: "I vi IV V",
    B: "IV V iii vi",
  },
  { id: "lift", scale: "major", family: "pop", A: "vi IV I V", B: "IV V I I" },
  {
    id: "sunrise",
    scale: "major",
    family: "pop",
    A: "I iii IV V",
    B: "vi IV ii V",
  },
  {
    id: "back-home",
    scale: "major",
    family: "pop",
    A: "I IV vi V",
    B: "IV I ii V",
  },
  {
    id: "borrowed-color",
    scale: "major",
    family: "pop",
    A: "I V iv I",
    B: "bVI bVII I V",
  },
  {
    id: "secondary-sun",
    scale: "major",
    family: "pop",
    A: "I VI7 ii V7",
    B: "IV II7 V7 I",
  },
  {
    id: "suspended-pop",
    scale: "major",
    family: "pop",
    A: "Isus2 V vi IVmaj7",
    B: "IV Vsus4 I I",
  },
  {
    id: "midnight-loop",
    scale: "minor",
    family: "club",
    A: "i VI III VII",
    B: "VI VII i i",
  },
  {
    id: "club-return",
    scale: "minor",
    family: "club",
    A: "i VII VI VII",
    B: "iv VI VII i",
  },
  {
    id: "lift-off",
    scale: "minor",
    family: "club",
    A: "VI III VII i",
    B: "iv VI i VII",
  },
  {
    id: "neon-dorian",
    scale: "dorian",
    family: "club",
    A: "i IV i VII",
    B: "III VII IV i",
  },
  {
    id: "pulse-sus",
    scale: "minor",
    family: "club",
    A: "isus2 VI VII i",
    B: "VI VII iv V",
  },
  {
    id: "late-heat",
    scale: "mixolydian",
    family: "club",
    A: "I VII IV I",
    B: "IV I VII IV",
  },
  {
    id: "chromatic-club",
    scale: "minor",
    family: "club",
    A: "i bII VII i",
    B: "VI iv V7 i",
  },
  {
    id: "open-fifths",
    scale: "dorian",
    family: "club",
    A: "i7 IV7 IIImaj7 VII",
    B: "iv7 VII i7 IV7",
  },
  {
    id: "soul-circle",
    scale: "major",
    family: "soul",
    A: "Imaj7 vi7 ii7 V7",
    B: "IVmaj7 iii7 ii7 V7",
  },
  {
    id: "jazz-home",
    scale: "major",
    family: "soul",
    A: "ii7 V7 Imaj7 VI7",
    B: "ii7 V7 iii7 vi7",
  },
  {
    id: "minor-soul",
    scale: "minor",
    family: "soul",
    A: "i7 VImaj7 IIImaj7 VII7",
    B: "iv7 VII7 IIImaj7 V7",
  },
  {
    id: "dorian-pocket",
    scale: "dorian",
    family: "soul",
    A: "i7 IV7 i7 VIImaj7",
    B: "IV7 IIImaj7 ii7 i7",
  },
  {
    id: "chromatic-soul",
    scale: "major",
    family: "soul",
    A: "Imaj7 III7 vi7 II7",
    B: "ii7 V7 Imaj7 VI7",
  },
  {
    id: "minor-turn",
    scale: "harmonicMinor",
    family: "soul",
    A: "i7 iv7 iiDim7 V7",
    B: "VImaj7 iv7 V7 i",
  },
  {
    id: "borrowed-minor",
    scale: "major",
    family: "soul",
    A: "IVmaj7 iv7 Imaj7 VI7",
    B: "ii7 V7 iii7 vi7",
  },
  {
    id: "lydian-soul",
    scale: "lydian",
    family: "soul",
    A: "Imaj7 II7 iii7 Imaj7",
    B: "vi7 II7 Vmaj7 Imaj7",
  },
  {
    id: "memphis",
    scale: "minor",
    family: "dark",
    A: "i VI VII i",
    B: "iv VI V i",
  },
  {
    id: "phrygian-street",
    scale: "phrygian",
    family: "dark",
    A: "i II VII i",
    B: "VI II iv i",
  },
  {
    id: "andalusian",
    scale: "harmonicMinor",
    family: "dark",
    A: "i VII VI V",
    B: "iv VI V i",
  },
  {
    id: "night-drive",
    scale: "minor",
    family: "dark",
    A: "i III VI V",
    B: "VI iv VII i",
  },
  {
    id: "dorian-shadow",
    scale: "dorian",
    family: "dark",
    A: "i VII IV i",
    B: "III IV VII i",
  },
  {
    id: "neapolitan",
    scale: "minor",
    family: "dark",
    A: "i bII V i",
    B: "iv bII V7 i",
  },
  {
    id: "augmented-turn",
    scale: "harmonicMinor",
    family: "dark",
    A: "i VI IIIaug V7",
    B: "iv iiDim7 V7 i",
  },
  {
    id: "suspended-night",
    scale: "minor",
    family: "dark",
    A: "isus2 VII VI Vsus4",
    B: "iv VI V i",
  },
  {
    id: "floating",
    scale: "major",
    family: "soft",
    A: "Imaj7 IVmaj7 vi7 IVmaj7",
    B: "ii7 V7 Imaj7 Imaj7",
  },
  {
    id: "lydian-sky",
    scale: "lydian",
    family: "soft",
    A: "Imaj7 II iii7 Imaj7",
    B: "vi7 II Vmaj7 Imaj7",
  },
  {
    id: "gentle-waltz",
    scale: "major",
    family: "soft",
    A: "I IV V I",
    B: "vi ii V I",
  },
  {
    id: "moon-garden",
    scale: "minor",
    family: "soft",
    A: "i VI iv VII",
    B: "III VI V i",
  },
  {
    id: "dorian-mist",
    scale: "dorian",
    family: "soft",
    A: "i7 IV7 IIImaj7 i7",
    B: "VII IV7 i7 i7",
  },
  {
    id: "suspended-air",
    scale: "major",
    family: "soft",
    A: "Isus2 IVmaj7 vi7 Vsus4",
    B: "IVmaj7 Imaj7 ii7 V7",
  },
  {
    id: "modal-sunset",
    scale: "mixolydian",
    family: "soft",
    A: "I VII IV I",
    B: "vi IV VII I",
  },
  {
    id: "minor-daydream",
    scale: "harmonicMinor",
    family: "soft",
    A: "i iv VI V",
    B: "IIIaug VI iv V7",
  },
];
const families: Record<string, Family> = {
  lullaby: "soft",
  waltz: "soft",
  dream: "soft",
  ambient: "soft",
  chill: "soul",
  hiphop: "soul",
  bossa: "soul",
  funk: "soul",
  garage: "soul",
  deepHouse: "soul",
  nuDisco: "soul",
  amapiano: "soul",
  liquid: "soul",
  futureGarage: "soft",
  phonk: "dark",
  trap: "dark",
  drill: "dark",
  neuro: "dark",
  dubstep: "dark",
  techno: "club",
  house: "club",
  dnb: "club",
  future: "club",
  retro: "club",
  breakbeat: "club",
  space: "club",
  jersey: "club",
};
export function progressionFor(
  style: string,
  variation: number,
  avoid?: string,
): Page {
  const family = families[style] ?? "pop";
  const pool = HARMONY_LIBRARY.filter((p) => p.family === family);
  let index = ((variation % pool.length) + pool.length) % pool.length;
  if (pool[index].id === avoid) index = (index + 1) % pool.length;
  return pool[index];
}
export function makeChord(token: string, scale: readonly number[]): Chord {
  const m = token.match(/^([b#]?)([IViv]+)(.*)$/)!;
  const degree = (
    { I: 0, II: 1, III: 2, IV: 3, V: 4, VI: 5, VII: 6 } as Record<
      string,
      number
    >
  )[m[2].toUpperCase()];
  const suffix = m[3];
  const minor = m[2] === m[2].toLowerCase();
  const offsets = suffix.includes("sus2")
    ? [0, 1, 4]
    : suffix.includes("sus4")
      ? [0, 3, 4]
      : [0, 2, 4];
  const quality = suffix.includes("Dim")
    ? "dim"
    : suffix.includes("aug")
      ? "aug"
      : suffix.includes("sus")
        ? "sus"
        : minor
          ? "minor"
          : "major";
  const intervals =
    quality === "dim"
      ? [0, 3, 6]
      : quality === "aug"
        ? [0, 4, 8]
        : suffix.includes("sus2")
          ? [0, 2, 7]
          : suffix.includes("sus4")
            ? [0, 5, 7]
            : minor
              ? [0, 3, 7]
              : [0, 4, 7];
  const seventh = suffix.includes("7");
  if (seventh) {
    offsets.push(6);
    intervals.push(
      suffix.includes("maj7") ? 11 : suffix.includes("Dim7") ? 9 : 10,
    );
  }
  const rootPitch = scale[degree] + (m[1] === "b" ? -1 : m[1] === "#" ? 1 : 0);
  const alterations: Record<number, number> = {};
  offsets.forEach((offset, i) => {
    const absolute = degree + offset;
    const natural = scale[absolute % 7] + 12 * Math.floor(absolute / 7);
    alterations[absolute % 7] = rootPitch + intervals[i] - natural;
  });
  return {
    root: degree,
    numeral: token,
    seventh,
    raiseThird: false,
    alterations,
    tones: offsets,
    quality:
      quality === "sus" ? (suffix.includes("sus2") ? "sus2" : "sus4") : quality,
  };
}

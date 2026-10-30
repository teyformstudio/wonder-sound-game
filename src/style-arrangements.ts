import type {
  Bar,
  Chord,
  DrumHit,
  Feel,
  Harmony,
  InstrumentId,
  KeyHit,
  NoteHit,
  Section,
  SectionBars,
} from "./music";
type Family =
  | "pop"
  | "dance"
  | "break"
  | "half"
  | "funk"
  | "latin"
  | "reggae"
  | "ambient"
  | "march"
  | "waltz";
type Backing =
  | "stabs"
  | "offbeat"
  | "pad"
  | "arp"
  | "montuno"
  | "guitar"
  | "oompah";
type Profile = {
  family: Family;
  kick: number[];
  snare: number[];
  backing: Backing;
  motifs: string[];
  neighbors: string[];
  keySteps?: number[];
  ghost?: boolean;
  quiet?: boolean;
  clap?: boolean;
};
const numbers = (s: string) => (s.trim() ? s.split(" ").map(Number) : []);
const p = (
  family: Family,
  kick: string,
  snare: string,
  backing: Backing,
  motifs: string,
  neighbors: string,
  extra: Partial<Profile> = {},
): Profile => ({
  family,
  kick: numbers(kick),
  snare: numbers(snare),
  backing,
  motifs: motifs.split("|"),
  neighbors: neighbors.split(" "),
  ...extra,
});
/** Each style owns five composed contours, groove anchors, backing role and a bounded donor list. */
export const STYLE_PROFILES: Record<string, Profile> = {
  lullaby: p(
    "ambient",
    "0 8",
    "",
    "arp",
    "02423210|20123200|43210200|02104210|02464320",
    "dream waltz ambient",
    { quiet: true, keySteps: [0, 2, 4, 6, 8, 10, 12, 14] },
  ),
  bounce: p(
    "pop",
    "0 6 8 11",
    "4 12",
    "stabs",
    "02423204|20245420|42024320|04320210|02464230",
    "kpop synthpop nuDisco",
    { clap: true, keySteps: [0, 6, 8, 14] },
  ),
  waltz: p(
    "waltz",
    "0",
    "4 8",
    "oompah",
    "024321|204210|432420|024642|420210",
    "lullaby dream bossa",
    { quiet: true },
  ),
  reggae: p(
    "reggae",
    "8",
    "8",
    "offbeat",
    "02404210|42020420|20432010|02464320|40202410",
    "funk tropical bossa",
    { keySteps: [2, 6, 10, 14] },
  ),
  disco: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "stabs",
    "02454204|20245420|42024640|04324210|02464042",
    "nuDisco funk synthpop",
    { clap: true, keySteps: [0, 6, 8, 14] },
  ),
  parade: p(
    "march",
    "0 8",
    "0 2 4 6 8 10 12 14",
    "stabs",
    "02402420|42042010|02464204|20402420|43202410",
    "rock bounce",
    { keySteps: [0, 4, 8, 12] },
  ),
  bossa: p(
    "latin",
    "0 6 8 14",
    "3 6 10 14",
    "guitar",
    "02453210|23425420|42024310|02465432|20432102",
    "latin tropical reggae",
    { quiet: true, keySteps: [0, 3, 6, 10, 14] },
  ),
  funk: p(
    "funk",
    "0 3 6 8 10 15",
    "4 12",
    "stabs",
    "00424020|24020420|42004240|02404210|04062420",
    "nuDisco disco reggae",
    { ghost: true, keySteps: [1, 3, 6, 9, 11, 14] },
  ),
  dream: p(
    "ambient",
    "0",
    "",
    "pad",
    "02464320|42020410|20454200|04202460|24043210",
    "ambient lullaby liquid",
    { quiet: true },
  ),
  space: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "arp",
    "02462420|04264240|20462402|64240240|02404620",
    "chiptune synthpop techno",
    { keySteps: [0, 2, 4, 6, 8, 10, 12, 14] },
  ),
  trap: p(
    "half",
    "0 3 10",
    "8",
    "pad",
    "00420310|42002040|02404320|20464200|04023120",
    "drill phonk hiphop",
    { keySteps: [0, 8] },
  ),
  house: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "offbeat",
    "02404240|20424204|42024520|02464042|04202420",
    "deepHouse nuDisco garage",
    { clap: true, keySteps: [2, 6, 10, 14] },
  ),
  retro: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "pad",
    "02464204|42024210|20454204|02434620|64202420",
    "synthpop disco space",
  ),
  chill: p(
    "pop",
    "0 7 10",
    "4 12",
    "stabs",
    "02432010|20421024|42024320|02454210|04202430",
    "hiphop bossa liquid",
    { quiet: true, ghost: true, keySteps: [0, 7, 10] },
  ),
  dnb: p(
    "break",
    "0 6 10",
    "4 12",
    "pad",
    "02464320|20424520|42024640|04206420|24643210",
    "liquid futureGarage ambient",
    { ghost: true },
  ),
  garage: p(
    "funk",
    "0 7 10",
    "4 12",
    "stabs",
    "02404210|24020420|42024302|04202450|20464210",
    "futureGarage deepHouse house",
    { ghost: true, keySteps: [2, 5, 10, 14] },
  ),
  hiphop: p(
    "half",
    "0 6 10",
    "4 12",
    "stabs",
    "00423210|42020420|02404320|20464200|04023120",
    "chill trap funk",
    { ghost: true, keySteps: [0, 6, 10] },
  ),
  afro: p(
    "latin",
    "0 7 10 14",
    "4 12",
    "guitar",
    "02404230|20454204|42024320|02464042|04202430",
    "amapiano tropical latin",
    { keySteps: [0, 3, 6, 10, 14] },
  ),
  latin: p(
    "latin",
    "0 6 10 14",
    "4 12",
    "montuno",
    "02453240|23425420|42024310|02465432|20432142",
    "bossa tropical reggaeton",
    { keySteps: [0, 3, 6, 8, 11, 14] },
  ),
  chiptune: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "arp",
    "02464204|04206420|20462402|64202420|02434642",
    "space hyperpop synthpop",
    { keySteps: [0, 2, 4, 6, 8, 10, 12, 14] },
  ),
  ambient: p(
    "ambient",
    "",
    "",
    "pad",
    "02464320|42020410|20454200|04202460|24043210",
    "dream liquid futureGarage",
    { quiet: true },
  ),
  rock: p(
    "pop",
    "0 6 8 10",
    "4 12",
    "stabs",
    "02404210|42024204|00424320|20464210|04202430",
    "funk synthpop bounce",
    { ghost: true, keySteps: [0, 4, 8, 12] },
  ),
  kpop: p(
    "pop",
    "0 3 8 11",
    "4 12",
    "stabs",
    "02454240|20424620|42024304|04206420|24642030",
    "bounce hyperpop future",
    { clap: true, keySteps: [0, 6, 8, 14] },
  ),
  future: p(
    "half",
    "0 6 11",
    "8",
    "pad",
    "02464240|42024620|20454204|04206420|24643210",
    "hyperpop kpop futureGarage",
  ),
  phonk: p(
    "half",
    "0 6 10",
    "4 12",
    "stabs",
    "00402031|02043020|42002040|00464320|04023120",
    "trap drill hiphop",
    { keySteps: [0, 8] },
  ),
  techno: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "stabs",
    "00040020|04000400|00204010|00402040|04020010",
    "house breakbeat space",
    { clap: true, keySteps: [2, 6, 10, 14] },
  ),
  dubstep: p(
    "half",
    "0 3 10",
    "8",
    "stabs",
    "00424020|42004020|02400430|04062420|20404210",
    "trap neuro future",
    { keySteps: [0, 6, 10] },
  ),
  amapiano: p(
    "latin",
    "0 6 8 11",
    "4 12",
    "stabs",
    "02404240|20454204|42024320|02464042|04202430",
    "afro deepHouse tropical",
    { ghost: true, keySteps: [0, 3, 6, 10, 14] },
  ),
  jersey: p(
    "half",
    "0 3 6 8 11 14",
    "4 12",
    "stabs",
    "00202420|20420420|42002402|02464204|04024210",
    "kpop hyperpop future",
    { clap: true, keySteps: [0, 3, 6, 8, 11, 14] },
  ),
  hyperpop: p(
    "pop",
    "0 3 8 10",
    "4 12",
    "stabs",
    "02464240|64202420|20462402|04206420|24642030",
    "future kpop chiptune",
    { clap: true, keySteps: [0, 6, 8, 14] },
  ),
  synthpop: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "stabs",
    "02464204|42024210|20454204|02434620|64202420",
    "retro disco bounce",
    { clap: true, keySteps: [0, 6, 8, 14] },
  ),
  reggaeton: p(
    "latin",
    "0 6 8 11",
    "4 7 12 15",
    "guitar",
    "02404210|20454204|42024320|02464042|04202430",
    "latin afro tropical",
    { clap: true, keySteps: [0, 3, 8, 11] },
  ),
  liquid: p(
    "break",
    "0 6 10",
    "4 12",
    "pad",
    "02464320|42024640|20454204|04206420|24643210",
    "dnb ambient futureGarage",
    { ghost: true, quiet: true },
  ),
  neuro: p(
    "break",
    "0 6 11",
    "4 12",
    "stabs",
    "00424020|42004020|02400430|04062420|20404210",
    "dnb dubstep breakbeat",
    { ghost: true, keySteps: [0, 6, 10] },
  ),
  deepHouse: p(
    "dance",
    "0 4 8 12",
    "4 12",
    "stabs",
    "02454210|20424320|42024640|02464042|04202420",
    "house garage nuDisco",
    { clap: true, keySteps: [0, 6, 10, 14] },
  ),
  tropical: p(
    "latin",
    "0 4 8 12",
    "4 12",
    "guitar",
    "02454204|20424620|42024304|04206420|24642030",
    "afro latin bossa",
    { quiet: true, keySteps: [0, 3, 6, 10, 14] },
  ),
  futureGarage: p(
    "funk",
    "0 7 10",
    "4 12",
    "pad",
    "02464320|42020410|20454200|04202460|24043210",
    "garage liquid dream",
    { ghost: true, quiet: true },
  ),
  drill: p(
    "half",
    "0 7 10",
    "8",
    "arp",
    "00420310|42002040|02404320|20464200|04023120",
    "trap phonk hiphop",
    { keySteps: [0, 6, 10, 14] },
  ),
  breakbeat: p(
    "break",
    "0 6 8 11",
    "4 12",
    "stabs",
    "00424020|24020420|42004240|02404210|04062420",
    "funk garage techno",
    { ghost: true, keySteps: [0, 3, 6, 10, 14] },
  ),
  nuDisco: p(
    "funk",
    "0 4 8 12",
    "4 12",
    "stabs",
    "02454204|20245420|42024640|04324210|02464042",
    "disco funk deepHouse",
    { ghost: true, clap: true, keySteps: [2, 6, 10, 14] },
  ),
};
const RHYTHMS: Record<Family, number[][]> = {
  pop: [
    [0, 3, 6, 8, 10, 14],
    [0, 2, 5, 8, 11, 14],
    [2, 4, 6, 9, 12, 15],
    [0, 4, 7, 8, 12, 14],
    [0, 1, 4, 8, 10, 13, 15],
  ],
  dance: [
    [0, 2, 6, 8, 10, 14],
    [2, 3, 6, 10, 11, 14],
    [0, 4, 6, 8, 12, 14],
    [0, 2, 4, 7, 10, 12, 15],
    [2, 6, 8, 11, 14, 15],
  ],
  break: [
    [0, 6, 10],
    [0, 4, 7, 10, 14],
    [2, 6, 8, 12],
    [0, 7, 10, 13],
    [0, 3, 6, 10, 12, 15],
  ],
  half: [
    [0, 6, 10, 14],
    [0, 3, 7, 10],
    [2, 6, 8, 11, 14],
    [0, 4, 10, 12],
    [0, 3, 6, 9, 12, 15],
  ],
  funk: [
    [0, 3, 6, 8, 11, 14],
    [1, 3, 6, 9, 11, 14],
    [0, 2, 5, 8, 10, 15],
    [0, 4, 7, 10, 12, 14],
    [1, 4, 6, 8, 11, 15],
  ],
  latin: [
    [0, 3, 6, 10, 14],
    [0, 2, 5, 8, 11, 14],
    [2, 6, 9, 12, 15],
    [0, 3, 5, 8, 10, 13],
    [0, 2, 6, 9, 11, 14],
  ],
  reggae: [
    [0, 6, 10],
    [2, 6, 8, 14],
    [0, 4, 7, 10, 14],
    [2, 5, 8, 11],
    [0, 3, 6, 10, 13],
  ],
  ambient: [
    [0, 8],
    [0, 6, 12],
    [2, 10],
    [0, 10, 14],
    [0, 4, 12],
  ],
  march: [
    [0, 2, 4, 6, 8, 10],
    [0, 4, 6, 8, 12, 14],
    [0, 3, 6, 8, 10, 14],
    [0, 2, 4, 8, 12],
    [0, 4, 7, 8, 12, 14],
  ],
  waltz: [
    [0, 4, 8],
    [0, 2, 6, 8],
    [2, 4, 8, 10],
    [0, 3, 6, 9],
    [0, 4, 6, 8, 11],
  ],
};
const BASS_RHYTHMS: Record<Family, number[][]> = {
  pop: [
    [0, 3, 6, 8, 11, 14],
    [0, 6, 8, 10, 14],
    [0, 2, 7, 8, 12, 15],
    [0, 6, 10],
    [0, 3, 6, 10, 13, 15],
  ],
  dance: [
    [2, 6, 10, 14],
    [2, 5, 10, 13],
    [2, 6, 9, 14],
    [2, 6, 10],
    [2, 7, 10, 15],
  ],
  break: [
    [0, 6, 10],
    [0, 7, 10, 14],
    [0, 6, 11],
    [0, 10],
    [0, 3, 6, 10, 15],
  ],
  half: [
    [0, 6, 11],
    [0, 7, 10, 14],
    [0, 3, 8, 11],
    [0, 10],
    [0, 5, 7, 10, 15],
  ],
  funk: [
    [0, 3, 6, 8, 11, 14],
    [0, 2, 5, 8, 10, 15],
    [0, 3, 7, 8, 12, 14],
    [0, 6, 8, 14],
    [0, 3, 6, 10, 13, 15],
  ],
  latin: [
    [0, 6, 10, 14],
    [0, 3, 6, 11, 14],
    [0, 6, 8, 14],
    [0, 6, 14],
    [0, 3, 6, 10, 14, 15],
  ],
  reggae: [
    [0, 6, 8, 12],
    [0, 3, 6, 10, 14],
    [0, 4, 7, 10],
    [0, 8],
    [0, 3, 6, 8, 11, 14],
  ],
  ambient: [[0], [0, 8], [0, 10], [0], [0, 12]],
  march: [
    [0, 8],
    [0, 4, 8, 12],
    [0, 6, 8, 14],
    [0, 8],
    [0, 4, 8, 12, 14],
  ],
  waltz: [[0, 8], [0, 4, 8], [0, 6, 8], [0], [0, 4, 8, 10]],
};
const clone = <T>(bars: Bar<T>[]) =>
  bars.map((b) => b.map((h) => (h ? { ...h } : null)));
function profile(feel: Feel) {
  return STYLE_PROFILES[feel.id] ?? STYLE_PROFILES.bounce;
}
function numberVariant(v: number) {
  return ((v % 5) + 5) % 5;
}
// Saved seeds reproduce composed phrases exactly after reload.
function phraseRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function generatedContour(seed: number, original: string) {
  const random = phraseRandom(seed);
  let degree = Number(original[0]);
  return Array.from({ length: 12 }, (_, i) => {
    if (i % 4 === 0) degree = [0, 2, 4, 7][Math.floor(random() * 4)];
    else
      degree = Math.max(
        0,
        Math.min(9, degree + [-3, -2, -1, 1, 2, 3][Math.floor(random() * 6)]),
      );
    return String(degree);
  }).join("");
}
function paired<T>(bars: Bar<T>[], ending: (bar: Bar<T>) => void) {
  const first = clone(bars),
    second = clone(bars);
  ending(second[3]);
  return [...first, ...second];
}
function empty<T>(n: number): Bar<T> {
  return Array.from({ length: n }, () => null);
}
function near(degree: number, reference: number, low = 7, high = 21) {
  const options = [
    degree - 14,
    degree - 7,
    degree,
    degree + 7,
    degree + 14,
  ].filter((x) => x >= low && x <= high);
  return (
    options.sort(
      (a, b) => Math.abs(a - reference) - Math.abs(b - reference),
    )[0] ?? Math.max(low, Math.min(high, degree))
  );
}
function chordNote(chord: Chord, reference: number) {
  const tones = [0, 2, 4, ...(chord.seventh ? [6] : [])].flatMap((d) => [
    chord.root + d + 7,
    chord.root + d + 14,
  ]);
  return (
    tones
      .filter((n) => n >= 7 && n <= 21)
      .sort((a, b) => Math.abs(a - reference) - Math.abs(b - reference))[0] ?? 7
  );
}
export function melodicSource(feel: Feel, variant: number) {
  const target = profile(feel);
  const donor =
    variant >= 5
      ? target.neighbors[(variant - 5) % target.neighbors.length]
      : feel.id;
  return {
    target,
    donor: STYLE_PROFILES[donor] ?? target,
    sourceId: donor,
    index: numberVariant(variant),
  };
}
export function composeMelody(
  feel: Feel,
  h: Harmony,
  variant: number,
): SectionBars<NoteHit> {
  const { target, donor, index: v } = melodicSource(feel, variant),
    n = feel.steps;
  const make = (section: Section) => {
    const chorus = section === "B",
      rhythm = RHYTHMS[target.family][variant >= 5 ? (v + 1) % 5 : v].filter(
        (s) => s < n,
      ),
      motif =
        variant >= 16
          ? generatedContour(variant, donor.motifs[v])
          : donor.motifs[v],
      turn = variant >= 5 ? 2 + (variant % 3) : 0,
      contour = motif.slice(turn) + motif.slice(0, turn);
    let last = chorus ? 12 : 9;
    const phrase = Array.from({ length: 4 }, (_, b) => {
      const bar = empty<NoteHit>(n),
        chord = h[section][b];
      const response = b % 2 === 1;
      let seed = variant + b * 1439 + (chorus ? 8317 : 0);
      for (const c of feel.id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
      const random = phraseRandom(seed);
      const positions = [...rhythm];
      const ornaments: Record<Family, number[]> = {
        pop: [3,7,11,14,5,9,15], dance: [3,7,11,15,5,9,13],
        break: [3,7,9,14,15,5,11], half: [3,7,10,14,15,5,9],
        funk: [1,5,7,9,13,15], latin: [3,7,9,11,14,15],
        reggae: [3,7,10,14,15], ambient: [6,10,14],
        march: [3,7,11,14,15], waltz: [3,6,9,10,11],
      };
      const density = target.family === "ambient" ? (chorus ? 3 : 2)
        : target.family === "waltz" ? (chorus ? 5 : 4)
        : ["dance","reggae"].includes(target.family) ? (chorus ? 7 : 5)
        : (chorus ? 8 : 6);
      const extras = ornaments[target.family];
      const rotate = (v + b + (seed >>> 0) % 3) % extras.length;
      for (let j=0; j<extras.length && positions.length<density+(b===3?1:0);j++) {
        const at=extras[(j+rotate)%extras.length];
        if(at<n&&!positions.includes(at)) positions.push(at);
      }
      // A reply leaves a breath, then answers later. Chorus carries a wider hook.
      if (response && target.family !== "ambient" && positions.length > 5 && random()<.65) {
        const early=positions.findIndex(at=>at>0&&at<4);
        if(early>=0)positions.splice(early,1);
      }
      if (variant >= 16 && target.family !== "ambient") {
        for (let j=1;j<positions.length;j++)
          if(positions[j]%4&&random()<.35) positions[j]=Math.max(1,Math.min(n-1,positions[j]+(random()<.5?-1:1)));
      }
      const unique = [...new Set(positions)];
      positions.splice(0, positions.length, ...unique);
      positions.sort((a, b) => a - b);
      positions.forEach((s, i) => {
        const hook = Number(contour[(i + (response ? 2 : 0)) % contour.length]);
        const pivot = Number(contour[0]);
        const token = b === 1 ? pivot * 2 - hook + 2
          : b === 2 ? hook + (chorus ? 3 : 2)
          : b === 3 ? hook - (i % 3) : hook;
        const desired = chord.root + token + 7 + (chorus && (i === 0 || b === 2) ? 7 : 0);
        let degree = near(desired, last);
        if (i === 0 || (s % 8 === 0 && i % 2 === 0) || i === positions.length - 1)
          degree = chordNote(chord, degree);
        if (b === 3 && i === positions.length - 1)
          degree = chordNote(chord, chorus ? 14 : 9);
        const space = (positions[i + 1] ?? n) - s;
        const legato =
          target.family === "ambient"
            ? 1.15
            : target.family === "break"
              ? 0.9
              : target.family === "half"
                ? 0.72
                : 0.78;
        bar[s] = {
          rel: degree,
          len: Math.max(0.55, space * legato * (i % 3 === 1 ? .72 : 1)),
          vel:
            (target.quiet ? 0.57 : 0.67) *
            (s % 4 === 0 ? 1 : 0.88) *
            (chorus ? 1.08 : 1) * (i % 3 === 1 ? .9 : 1),
          ...(i > 0 && space >= 2 && (i+b+v)%5===0 && ["pop","latin","funk","reggae","waltz"].includes(target.family) ? {grace: response ? 1 : -1} : {}),
          ...(i > 0 && (i+b+v)%3===1 && ["house","deepHouse","trap","drill","phonk","techno","hyperpop","synthpop","retro","dnb","neuro","future","dubstep","kpop"].includes(feel.id) ? {glide: .32 + (chorus ? .18 : 0)} : {}),
          harmony: chorus && (i === 0 || (b===2 && i===2)) && ["pop","dance","march","waltz"].includes(target.family),
        };
        last = degree;
      });
      return bar;
    });
    return paired(phrase, (bar) => {
      const chord = h[section][3],
        at = n - 4;
      for (let i = at; i < n; i++) bar[i] = null;
      const notes = target.family === "ambient" ? [at, at + 2] : [at, at+1, at + 2, at + 3];
      notes.forEach((s, i) => {
        bar[s] = {
          rel: i === notes.length - 1 ? chordNote(chord, chorus ? 14 : 9) : near(chord.root + 7 + [4,3,1][i%3] + (chorus ? 7 : 0), chorus ? 15 : 12),
          len: target.family === "ambient" ? 1.8 : .8,
          vel: 0.58 - i * 0.035,
        };
      });
    });
  };
  return { A: make("A"), B: make("B") };
}
export function composeBass(feel: Feel, variant: number): SectionBars<NoteHit> {
  const g = profile(feel),
    v = numberVariant(variant),
    n = feel.steps;
  const make = (chorus: boolean) => {
    const positions = BASS_RHYTHMS[g.family][v].filter((s) => s < n);
    const phrase = Array.from({ length: 4 }, (_, b) => {
      const bar = empty<NoteHit>(n);
      positions.forEach((s, i) => {
        const interval = (positions[i + 1] ?? n) - s;
        const rel =
          i === 0
            ? 0
            : (i + b + v) % 4 === 3
              ? 4
              : chorus && (i + v) % 3 === 0
                ? 7
                : 0;
        const tight =
          g.family === "dance" || g.family === "funk" || g.family === "latin";
        bar[s] = {
          rel,
          len: Math.max(0.6, interval * (tight ? 0.62 : 0.94)),
          vel: i === 0 ? 0.84 : s % 4 === 0 ? 0.76 : 0.67,
        };
      });
      return bar;
    });
    return paired(phrase, (bar) => {
      const at = n - 4;
      for (let s = at; s < n; s++) bar[s] = null;
      bar[at] = { rel: 0, len: 2, vel: 0.72 };
      if (g.family !== "ambient") {
        bar[n - 2] = { rel: 4, len: 1, vel: 0.61 };
        bar[n - 1] = { rel: 0, len: 0.75, vel: 0.55, approach: true };
      }
    });
  };
  return { A: make(false), B: make(true) };
}
export function composeDrums(
  feel: Feel,
  variant: number,
): SectionBars<DrumHit> {
  const p = profile(feel),
    v = numberVariant(variant),
    n = feel.steps;
  const make = (chorus: boolean) => {
    const phrase = Array.from({ length: 4 }, (_, b) => {
      const bar: Bar<DrumHit> = Array.from({ length: n }, () => ({
        kick: 0,
        snare: 0,
        clap: 0,
        hat: 0,
        open: 0,
        crash: 0,
        tom: 0,
      }));
      const hit = (s: number, part: keyof DrumHit, vel: number) => {
        if (s >= 0 && s < n) {
          const h = bar[s]!;
          h[part] = Math.max(h[part] ?? 0, vel * (p.quiet ? 0.66 : 1));
        }
      };
      p.kick.forEach((s, i) => hit(s, "kick", i === 0 ? 0.92 : 0.79));
      p.snare.forEach((s, i) => {
        hit(
          s,
          "snare",
          p.family === "march"
            ? s % 4 === 0
              ? 0.73
              : 0.35
            : 0.77 * (i % 2 ? 0.95 : 1),
        );
        if (p.clap && s % 4 === 0) hit(s, "clap", 0.43);
      });
      const hatGap = p.family === "ambient" ? 8 : p.family === "funk" ? 1 : 2;
      const shuffled = feel.id === "garage" || feel.id === "futureGarage";
      const hatSteps = shuffled
        ? [0, 3, 6, 8, 11, 14]
        : Array.from({ length: Math.ceil(n / hatGap) }, (_, i) => i * hatGap);
      for (const s of hatSteps)
        hit(s, "hat", s % 4 === 0 ? 0.37 : s % 2 === 0 ? 0.25 : 0.16);
      if (shuffled) [6, 14].forEach((s) => hit(s, "open", 0.27));
      if (p.family === "dance") {
        [2, 6, 10, 14].forEach((s) => hit(s, "open", chorus ? 0.43 : 0.31));
      }
      if (p.family === "break" || p.ghost) {
        [3, 7, 11, 15].forEach((s, i) => {
          if ((i + b + v) % 2 === 0) hit(s, "snare", 0.18);
        });
      }
      if (chorus && p.family !== "ambient")
        for (let s = 1; s < n; s += 4) hit(s, "hat", 0.18);
      if (v % 2 && b % 2 && p.family !== "ambient") {
        const s = [7, 11, 15, 3, 10][v];
        if (!p.kick.includes(s)) hit(s, "kick", 0.46);
      }
      if ((feel.id === "trap" || feel.id === "drill") && b % 2) {
        [14, 15].forEach((s) => {
          hit(s, "hat", 0.28);
          bar[s]!.hatRepeat = s === 14 && v % 2 ? 3 : 2;
        });
      }
      if (feel.id === "amapiano" || feel.id === "afro") {
        [3, 6, 11, 15].forEach((s) => hit(s, "tom", 0.22 + (s % 3) * 0.04));
      }
      if (b === 0 && p.family !== "ambient")
        hit(0, "crash", chorus ? 0.47 : 0.32);
      return bar;
    });
    return paired(phrase, (bar) => {
      const at = n - 4;
      if (p.family === "ambient") {
        bar[n - 2]!.open = 0.19;
        return;
      }
      for (let s = at; s < n; s++) {
        bar[s]!.hat = Math.max(bar[s]!.hat, 0.18);
        if ((s + v) % 2 === 0)
          bar[s]!.snare = Math.max(bar[s]!.snare, 0.34 + (s - at) * 0.12);
        else bar[s]!.tom = Math.max(bar[s]!.tom, 0.39 + (s - at) * 0.05);
      }
      bar[n - 1]!.open = 0.27;
    });
  };
  return { A: make(false), B: make(true) };
}
export function composeBacking(
  feel: Feel,
  variant: number,
): SectionBars<KeyHit> {
  const p = profile(feel),
    v = numberVariant(variant),
    n = feel.steps;
  const make = (chorus: boolean) => {
    const phrase = Array.from({ length: 4 }, (_, b) => {
      const bar = empty<KeyHit>(n);
      let positions =
        p.keySteps ??
        (p.backing === "pad"
          ? [0]
          : p.backing === "oompah"
            ? [4, 8]
            : p.backing === "offbeat"
              ? [2, 6, 10, 14]
              : [0, 6, 10, 14]);
      positions = positions.filter((s) => s < n);
      if (p.backing === "pad") {
        positions = v === 1 ? [0, n / 2] : v === 3 ? [2, n / 2] : [0];
      } else if (p.backing !== "oompah") {
        if (v === 1)
          positions = positions.map((s, i) => (i % 2 && s < n - 1 ? s + 1 : s));
        if (v === 2) positions = positions.filter((_, i) => i % 2 === 0);
        if (v === 3 && !positions.includes(n - 2))
          positions = [...positions, n - 2];
        if (v === 4) positions = [...positions.slice(0, -1), n - 3];
        positions = [...new Set(positions)].sort((a, b) => a - b);
      }
      positions.forEach((s, i) => {
        const arp = p.backing === "arp" || p.backing === "montuno";
        const pad = p.backing === "pad";
        const next = positions[i + 1] ?? n;
        bar[s] = {
          style: pad ? "pad" : arp ? "arp" : "stab",
          tone: arp ? [0, 2, 1, 3, 2, 4, 1, 2][(i + b + v) % 8] : (b + v) % 3,
          len: pad
            ? next - s
            : arp
              ? Math.max(1, (next - s) * 0.9)
              : p.backing === "guitar"
                ? 1.8
                : 1.25,
          vel: (pad ? 0.42 : arp ? 0.48 : 0.51) * (chorus ? 1.08 : 1),
        };
      });
      if (chorus && p.backing === "pad" && v === 4) {
        bar[0]!.len = n / 2;
        bar[n / 2] = { style: "pad", tone: 1, len: n / 2, vel: 0.42 };
      }
      return bar;
    });
    return paired(phrase, (bar) => {
      if (bar[0]?.style === "pad") bar[0].len = n - 4;
      for (let s = n - 4; s < n; s++) bar[s] = null;
      bar[n - 4] = { style: "arp", tone: 2, len: 2, vel: 0.43 };
      bar[n - 2] = { style: "arp", tone: 1, len: 1, vel: 0.41 };
      bar[n - 1] = { style: "arp", tone: 0, len: 1, vel: 0.48 };
    });
  };
  return { A: make(false), B: make(true) };
}
export function composePart(
  id: InstrumentId,
  feel: Feel,
  h: Harmony,
  variant: number,
) {
  return id === "synth"
    ? composeMelody(feel, h, variant)
    : id === "drums"
      ? composeDrums(feel, variant)
      : id === "bass"
        ? composeBass(feel, variant)
        : composeBacking(feel, variant);
}

const VOICINGS: Record<string, [string, string, string, string]> = {
  lullaby: ["acoustic", "moog", "softMallet", "dreamBells"],
  bounce: ["punchy", "round", "glassPluck", "suitcaseEP"],
  waltz: ["acoustic", "round", "digitalBell", "pizzStrings"],
  reggae: ["acoustic", "round", "ney", "organPluck"],
  disco: ["house", "picked", "brassStab", "slowStrings"],
  parade: ["acoustic", "moog", "brassStab", "softOrgan"],
  bossa: ["acoustic", "round", "orientalPluck", "nylonChords"],
  funk: ["rock", "round", "brassStab", "organPluck"],
  dream: ["acoustic", "moog", "airyFlute", "choirPad"],
  space: ["techTrance", "fm", "digitalBell", "shimmerPad"],
  trap: ["trap", "sub808", "digitalBell", "cloudPad"],
  house: ["house", "slapHouse", "brightSaw", "organPluck"],
  retro: ["punchy", "reese", "brightSaw", "retroPoly"],
  chill: ["acoustic", "round", "softMallet", "suitcaseEP"],
  dnb: ["dnb", "reeseDeep", "airyFlute", "slowStrings"],
  garage: ["house", "fm", "nylonLead", "suitcaseEP"],
  hiphop: ["punchy", "sub808", "fmSpark", "grandPiano"],
  afro: ["house", "moog", "softMallet", "nylonChords"],
  latin: ["acoustic", "round", "brassStab", "grandPiano"],
  chiptune: ["punchy", "tranceBass", "chiptunePulse", "dxPiano"],
  ambient: ["acoustic", "sub808", "whisperLead", "airPad"],
  rock: ["rock", "picked", "electricGuitar", "softOrgan"],
  kpop: ["house", "slapHouse", "hyperLead", "futureChords"],
  future: ["dubstepA", "reese", "vowelLead", "chorusPad"],
  phonk: ["trap", "overdrive808", "cowbell", "retroPoly"],
  techno: ["techno", "moog", "acidLead", "analogPad"],
  dubstep: ["dubstepB", "reeseWide", "vowelLead", "cloudPad"],
  amapiano: ["house", "fm", "softMallet", "suitcaseEP"],
  jersey: ["dubstepA", "slapHouse", "vowelLead", "futureChords"],
  hyperpop: ["trap", "fm", "hyperLead", "dxPiano"],
  synthpop: ["punchy", "moog", "brightSaw", "retroPoly"],
  reggaeton: ["house", "sub808", "nylonLead", "nylonChords"],
  liquid: ["dnb", "sub808", "glassPluck", "suitcaseEP"],
  neuro: ["dnb", "reeseWide", "fmSpark", "chorusPad"],
  deepHouse: ["house", "moog", "nylonLead", "wurli"],
  tropical: ["house", "moog", "softMallet", "steelGuitar"],
  futureGarage: ["house", "reeseDeep", "whisperLead", "airPad"],
  drill: ["trap", "overdrive808", "pluckedStrings", "feltPiano"],
  breakbeat: ["dubstepA", "acid", "pulseLead", "futureChords"],
  nuDisco: ["house", "picked", "brassStab", "slowStrings"],
};
// Compatible alternatives are part of the style arrangement, not dead picker entries.
const VOICE_GROUPS = [
  {
    styles: ["lullaby", "waltz", "dream", "ambient", "chill"],
    bass: ["round", "sub808", "moog"],
    synth: ["softMallet", "airyFlute", "whisperLead", "violinLead"],
    keys: ["cloudPad", "airPad", "choirPad", "feltPiano"],
    drums: ["acoustic", "punchy"],
  },
  {
    styles: ["reggae", "bossa", "latin", "tropical"],
    bass: ["round", "picked", "moog"],
    synth: ["ney", "orientalPluck", "nylonLead", "softMallet"],
    keys: ["nylonChords", "steelGuitar", "grandPiano", "wurli"],
    drums: ["acoustic", "house"],
  },
  {
    styles: ["disco", "funk", "nuDisco", "parade", "rock"],
    bass: ["round", "picked", "fm"],
    synth: ["brassStab", "electricGuitar", "violinLead", "pluckedStrings"],
    keys: ["softOrgan", "organPluck", "pizzStrings", "slowStrings"],
    drums: ["rock", "acoustic", "house"],
  },
  {
    styles: ["house", "deepHouse", "garage", "amapiano", "afro"],
    bass: ["slapHouse", "moog", "fm", "tranceBass"],
    synth: ["glassPluck", "nylonLead", "pulseLead", "softMallet"],
    keys: ["suitcaseEP", "wurli", "organPluck", "grandPiano"],
    drums: ["house", "punchy", "techno"],
  },
  {
    styles: ["trap", "drill", "hiphop", "reggaeton", "bounce"],
    bass: ["sub808", "overdrive808", "round", "fm"],
    synth: ["digitalBell", "fmSpark", "pluckedStrings", "nylonLead"],
    keys: ["feltPiano", "grandPiano", "cloudPad", "dreamBells"],
    drums: ["trap", "punchy", "dubstepA"],
  },
  {
    styles: ["techno", "hyperpop", "phonk"],
    bass: ["acid", "tranceBass", "overdrive808", "reese"],
    synth: ["acidLead", "hyperLead", "cowbell", "pulseLead"],
    keys: ["analogPad", "retroPoly", "dxPiano", "futureChords"],
    drums: ["techno", "hardstyle1", "techTrance"],
  },
  {
    styles: ["dnb", "liquid", "neuro", "breakbeat", "futureGarage"],
    bass: ["reeseDeep", "reeseWide", "reese", "sub808"],
    synth: ["airyFlute", "fmSpark", "glassPluck", "pulseLead"],
    keys: ["slowStrings", "chorusPad", "suitcaseEP", "airPad"],
    drums: ["dnb", "dubstepA", "dubstepB", "punchy"],
  },
  {
    styles: ["future", "dubstep", "jersey", "kpop"],
    bass: ["reeseWide", "reeseDeep", "slapHouse", "fm"],
    synth: ["vowelLead", "hyperLead", "glassPluck", "digitalBell"],
    keys: ["futureChords", "chorusPad", "cloudPad", "shimmerPad"],
    drums: ["dubstepA", "dubstepB", "trap", "house"],
  },
  {
    styles: ["retro", "space", "synthpop", "chiptune"],
    bass: ["tranceBass", "moog", "reese", "fm"],
    synth: ["chiptunePulse", "brightSaw", "digitalBell", "pulseLead"],
    keys: ["retroPoly", "dxPiano", "shimmerPad", "analogPad"],
    drums: ["techTrance", "punchy", "techno"],
  },
];
export function arrangedVoices(
  id: string,
  variation = 0,
): import("./music").VoiceChoices | null {
  const base = VOICINGS[id];
  if (!base) return null;
  const group = VOICE_GROUPS.find((g) => g.styles.includes(id));
  return Object.fromEntries(
    (["drums", "bass", "synth", "keys"] as const).map((role, i) => {
      const pool = [...new Set([base[i], ...(group?.[role] ?? [])])];
      return [
        role,
        pool[((variation % pool.length) + pool.length) % pool.length],
      ];
    }),
  ) as import("./music").VoiceChoices;
}

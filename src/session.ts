import {
  LEGACY_LEAD_IDS,
  LEGACY_BACKING_IDS,
  normalizeLeadVoice,
  normalizeBackingVoice,
} from "./melodic-catalog";
import { LEGACY_BASS_IDS, normalizeBassVoice } from "./bass-catalog";
import { LEGACY_DRUM_IDS, normalizeDrumKit } from "./drum-catalog";
import {
  createHarmony,
  FEELS,
  freshSong,
  phrasePair,
  SOUND_BANK,
  voicesFor,
  type InstrumentId,
  type Harmony,
  type SongPatterns,
  type VoiceChoices,
  type Variants,
} from "./music";
import { emptyPermanent, type PermanentState } from "./effects";
export const IDS: InstrumentId[] = ["drums", "bass", "synth", "keys"];
export const ALL_ON = { drums: true, bass: true, synth: true, keys: true };
export const LEVELS = { drums: 0.86, bass: 0.8, synth: 0.8, keys: 0.76 };
export type Mix = {
  version: 1;
  arrangement?: 2 | 3;
  songVersion?: number;
  style: number;
  tempo: number;
  harmony: Harmony;
  patterns: SongPatterns;
  voices: VoiceChoices;
  variants: Variants;
  active: Record<InstrumentId, boolean>;
  levels: Record<InstrumentId, number>;
  effects: PermanentState;
};
export type SavedMix = { id: string; name: string; mix: Mix };
export type Progress = {
  band: boolean;
  sounds: string[];
  styles: string[];
  patterns: number;
  effects: string[];
  saved: boolean;
  recorded: boolean;
  fullSong: boolean;
};
export const EMPTY_PROGRESS: Progress = {
  band: false,
  sounds: [],
  styles: [],
  patterns: 0,
  effects: [],
  saved: false,
  recorded: false,
  fullSong: false,
};
export function missionStates(p: Progress): boolean[] {
  return [
    p.band,
    p.sounds.length >= 3,
    p.styles.length >= 3,
    p.patterns >= 4,
    p.effects.length >= 3,
    p.saved,
    p.recorded,
    p.fullSong,
  ];
}
export function freshMix(): Mix {
  const feel = FEELS[1],
    harmony = createHarmony(feel);
  return {
    version: 1,
    arrangement: 3,
    style: 1,
    tempo: 1,
    harmony,
    ...freshSong(feel, harmony),
    voices: voicesFor(feel),
    active: { drums: false, bass: false, synth: false, keys: false },
    levels: { ...LEVELS },
    effects: emptyPermanent(),
  };
}
const finite = (n: unknown, min: number, max: number) =>
  typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
export function validMix(value: unknown): value is Mix {
  try {
    const m = value as Mix;
    if (
      !m ||
      m.version !== 1 ||
      !Number.isInteger(m.style) ||
      !FEELS[m.style] ||
      !finite(m.tempo, 0, 2) ||
      !Number.isInteger(m.tempo)
    )
      return false;
    const h = m.harmony;
    if (
      !h ||
      typeof h.title !== "string" ||
      h.title.length > 60 ||
      typeof h.tonicName !== "string" ||
      !Number.isInteger(h.semitone) ||
      !finite(h.semitone, 0, 11) ||
      !["major", "minor"].includes(h.mode) ||
      !Array.isArray(h.scale) ||
      h.scale.length !== 7 ||
      !h.scale.every((n) => finite(n, 0, 11))
    )
      return false;
    for (const section of ["A", "B"] as const) {
      if (
        !Array.isArray(h[section]) ||
        h[section].length !== 4 ||
        !h[section].every(
          (c) =>
            c &&
            finite(c.root, -7, 14) &&
            typeof c.numeral === "string" &&
            c.numeral.length < 16 &&
            typeof c.raiseThird === "boolean" &&
            typeof c.seventh === "boolean",
        )
      )
        return false;
    }
    for (const id of IDS) {
      if (
        !(
          SOUND_BANK[id].some((v) => v.id === m.voices[id]) ||
          (id === "drums" && LEGACY_DRUM_IDS.includes(m.voices.drums)) ||
          (id === "bass" && LEGACY_BASS_IDS.includes(m.voices.bass)) ||
          (id === "synth" && LEGACY_LEAD_IDS.includes(m.voices.synth)) ||
          (id === "keys" && LEGACY_BACKING_IDS.includes(m.voices.keys))
        ) ||
        typeof m.active[id] !== "boolean" ||
        !finite(m.levels[id], 0, 1) ||
        !finite(m.variants[id], 0, id === "synth" ? 1000000015 : 15)
      )
        return false;
      for (const section of ["A", "B"] as const) {
        const bars = m.patterns[id][section];
        if (!Array.isArray(bars) || ![4, 8].includes(bars.length)) return false;
        for (const bar of bars) {
          if (!Array.isArray(bar) || bar.length !== FEELS[m.style].steps)
            return false;
          for (const hit of bar) {
            if (hit === null) continue;
            if (!hit || typeof hit !== "object") return false;
            const event = hit as unknown as Record<string, unknown>;
            if (id === "drums") {
              if (
                !["kick", "snare", "hat", "open", "clap", "tom"].every((k) =>
                  finite(event[k], 0, 1.5),
                )
              )
                return false;
              if (event.crash !== undefined && !finite(event.crash, 0, 1.5))
                return false;
              if (
                event.hatRepeat !== undefined &&
                (!finite(event.hatRepeat, 1, 4) ||
                  !Number.isInteger(event.hatRepeat))
              )
                return false;
            } else {
              if (!finite(event.len, 0.05, 32) || !finite(event.vel, 0, 1.5))
                return false;
              if (id === "keys") {
                if (
                  !["pad", "stab", "arp"].includes(event.style as string) ||
                  !finite(event.tone, 0, 8)
                )
                  return false;
              } else if (!finite(event.rel, -24, 40)) return false;
            }

            for (const [key, n] of Object.entries(hit)) {
              if (typeof n === "number" && !finite(n, -24, 48)) return false;
              if (typeof n === "string" && !["pad", "stab", "arp"].includes(n))
                return false;
              if (!["number", "boolean", "string"].includes(typeof n))
                return false;
              if (key === "vel" && !finite(n, 0, 1.5)) return false;
            }
          }
        }
      }
    }
    return ["crunch", "echo", "reverb"].every(
      (k) => typeof m.effects[k as keyof PermanentState] === "boolean",
    );
  } catch {
    return false;
  }
}
export function validProgress(value: unknown): Progress {
  const v = value as Partial<Progress>;
  if (!v || typeof v !== "object") return { ...EMPTY_PROGRESS };
  const strings = (x: unknown) =>
    Array.isArray(x)
      ? x
          .filter((a): a is string => typeof a === "string" && a.length < 40)
          .slice(0, 100)
      : [];
  return {
    band: v.band === true,
    sounds: strings(v.sounds),
    styles: strings(v.styles),
    patterns: finite(v.patterns, 0, 10000) ? v.patterns! : 0,
    effects: strings(v.effects),
    saved: v.saved === true,
    recorded: v.recorded === true,
    fullSong: v.fullSong === true,
  };
}

/** Keep a player's song and add only the new phrase-ending pickups to older saves. */
export function upgradeArrangement(mix: Mix): Mix {
  const effects = {
    crunch: mix.effects.crunch,
    echo: mix.effects.echo,
    reverb: mix.effects.reverb,
    sidechain: mix.effects.sidechain === true,
  };
  const voices = {
    ...mix.voices,
    drums: normalizeDrumKit(mix.voices.drums),
    bass: normalizeBassVoice(mix.voices.bass),
    synth: normalizeLeadVoice(mix.voices.synth),
    keys: normalizeBackingVoice(mix.voices.keys),
  };
  if (mix.arrangement === 3) return { ...mix, effects, voices };
  let patterns = mix.patterns;
  for (const id of IDS)
    patterns = { ...patterns, [id]: phrasePair(id, patterns[id] as never) };
  return {
    ...mix,
    effects,
    voices,
    arrangement: 3,
    patterns,
    songVersion: mix.songVersion ?? 0,
  };
}

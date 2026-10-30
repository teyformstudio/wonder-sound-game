export type PermanentId = "crunch" | "echo" | "reverb" | "sidechain";
export type TimedId = "filter" | "roll" | "sweep" | "freeze" | "tape";
export type EffectId = PermanentId | TimedId;
export type GlyphKind =
  | "pump"
  | "spark"
  | "wave"
  | "echo"
  | "cloud"
  | "roll"
  | "sweep"
  | "freeze"
  | "reverse"
  | "tape";
export type EffectState = Record<EffectId, boolean>;
export type PermanentState = Record<PermanentId, boolean>;
export type BarWindow = { start: number; end: number };
export type TimedWindows = Record<TimedId, BarWindow | null>;

export const TIMED_BARS = 1;
export function timedBars(id: TimedId): number {
  return id === "filter" ? 2 : TIMED_BARS;
}

export const PERMANENT_EFFECTS: Array<{
  id: PermanentId;
  title: string;
  titleEn: string;
  hint: string;
  hintEn: string;
  kind: GlyphKind;
}> = [
  {
    id: "crunch",
    title: "Хрум",
    titleEn: "Crunch",
    hint: "консольный перегруз",
    hintEn: "console drive",
    kind: "spark",
  },
  {
    id: "echo",
    title: "Эхо",
    titleEn: "Echo",
    hint: "стерео-повторы",
    hintEn: "stereo repeats",
    kind: "echo",
  },
  {
    id: "reverb",
    title: "Туман",
    titleEn: "Mist",
    hint: "концертный hall",
    hintEn: "concert hall",
    kind: "cloud",
  },
  {
    id: "sidechain",
    title: "Пульс",
    titleEn: "Pump",
    hint: "пульсация от бочки",
    hintEn: "kick-driven pumping",
    kind: "pump",
  },
];

export const TIMED_EFFECTS: Array<{
  id: TimedId;
  title: string;
  titleEn: string;
  hint: string;
  hintEn: string;
  kind: GlyphKind;
}> = [
  {
    id: "filter",
    title: "Волна",
    titleEn: "Wave",
    hint: "плавный BP-фильтр вниз и вверх на два такта",
    hintEn: "smooth band-pass down and up for two bars",
    kind: "wave",
  },
  {
    id: "roll",
    title: "Ролл",
    titleEn: "Roll",
    hint: "захват и ускоряющиеся повторы",
    hintEn: "capture and accelerate the beat",
    kind: "roll",
  },
  {
    id: "sweep",
    title: "Винил",
    titleEn: "Vinyl",
    hint: "плавное замедление и возврат в темп",
    hintEn: "smooth slowdown and return to the beat",
    kind: "sweep",
  },
  {
    id: "freeze",
    title: "Реверс",
    titleEn: "Reverse",
    hint: "фрагменты задом наперёд в ритм музыке",
    hintEn: "rhythmic backwards slices",
    kind: "reverse",
  },
];

export const EFFECTS = [...PERMANENT_EFFECTS, ...TIMED_EFFECTS];

export function emptyPermanent(): PermanentState {
  return { crunch: false, echo: false, reverb: false, sidechain: false };
}

export function emptyTimed(): TimedWindows {
  return { filter: null, roll: null, sweep: null, freeze: null, tape: null };
}

/** Длительность такта в секундах — база для всех диджей-автоматизаций. */
export function barDuration(steps: number, bpm: number): number {
  return (steps * 60) / bpm / 4;
}

/**
 * Первый такт, который транспорт ещё не успел запланировать.
 * Гарантирует, что временный эффект всегда стартует ровно на границе такта,
 * а не в середине — поэтому темп и фразировка не ломаются.
 */
export function nextBarStart(nextStep: number, steps: number): number {
  const bar = Math.floor(nextStep / steps);
  return nextStep % steps === 0 ? bar : bar + 1;
}

export function effectWindow(start: number, id: TimedId = "roll"): BarWindow {
  return { start, end: start + timedBars(id) };
}

export function isWindowActive(window: BarWindow | null, bar: number): boolean {
  return Boolean(window && bar >= window.start && bar < window.end);
}

export function remainingBars(window: BarWindow | null, bar: number): number {
  if (!window) return 0;
  return Math.max(0, window.end - Math.max(window.start, bar));
}

export function activeEffects(
  permanent: PermanentState,
  windows: TimedWindows,
  bar: number,
): EffectState {
  return {
    ...permanent,
    filter: isWindowActive(windows.filter, bar),
    roll: isWindowActive(windows.roll, bar),
    sweep: isWindowActive(windows.sweep, bar),
    freeze: isWindowActive(windows.freeze, bar),
    tape: isWindowActive(windows.tape, bar),
  };
}

/** Keeps the remaining musical bars when a new song restarts at bar 0. */
export function rebaseWindows(
  windows: TimedWindows,
  fromBar: number,
): TimedWindows {
  const next = emptyTimed();
  for (const effect of TIMED_EFFECTS) {
    const window = windows[effect.id];
    if (window && window.end > fromBar)
      next[effect.id] = {
        start: Math.max(0, window.start - fromBar),
        end: window.end - fromBar,
      };
  }
  return next;
}

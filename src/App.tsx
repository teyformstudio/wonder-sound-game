import {animateInstrument} from "./scene-motion";
import {HarmonyLine} from "./HarmonyLine";
import { tapeOutputTime } from "./tape-motion";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";

import {
  Character,
  Cloud,
  DiceIcon,
  EffectGlyph,
  TimedAura,
  LogoMark,
  SparkleIcon,
  VoiceRandomIcon,
  PatternRandomIcon,
} from "./art";
import { Icon } from "./icons";
import { Dialog } from "./Dialog";
import {
  createEngine,
  playStep,
  previewInstrument,
  audioBufferToMp3,
  audioBufferToWav,
  type Engine,
} from "./audio";
import {
  activeEffects,
  barDuration,
  effectWindow,
  emptyTimed,
  nextBarStart,
  PERMANENT_EFFECTS,
  TIMED_EFFECTS,
  remainingBars,
  timedBars,
  type EffectId,
  type PermanentId,
  type TimedId,
  type TimedWindows,
} from "./effects";
import {
  createHarmony,
  barOf,
  FEELS,
  freshSong,
  pickFeel,
  pickVariant,
  regenerate,
  rollVoice,
  voicesFor,
  SOUND_BANK,
  groupActive,
  meterGroups,
  type InstrumentId,
  type VoiceChoices,
  type Feel,
} from "./music";
import {
  UI,
  TRACK_META,
  STYLE_META,
  FX_LABELS,
  detectLang,
  styleLabel,
  voiceLabel,
  harmonyLabel,
  progressionLabel,
  type Lang,
} from "./i18n";
import { platform } from "./platform";
import {
  IDS,
  ALL_ON,
  freshMix,
  upgradeArrangement,
  validMix,
  validProgress,
  missionStates,
  type Mix,
  type SavedMix,
  type Progress,
} from "./session";

type Panel =
  | { type: "sounds"; id: InstrumentId }
  | {
      type:
        | "styles"
        | "settings"
        | "language"
        | "library"
        | "help"
        | "sparks"
        | "record"
        | "save";
    }
  | null;
const RECORD_LIMIT = 90;
const TEMPOS = [0.85, 1, 1.18];
const clock = (n: number) =>
  `${Math.floor(n / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(n % 60)
    .toString()
    .padStart(2, "0")}`;
const feelFor = (m: Mix): Feel => ({
  ...FEELS[m.style],
  bpm: Math.round(FEELS[m.style].bpm * TEMPOS[m.tempo]),
});
const snapshot = () => {
  const m = platform.read<unknown>("ws.mix.v1", null);
  return validMix(m) ? upgradeArrangement(m) : freshMix();
};
type Recording = {
  url: string;
  wav: Blob;
  buffer: AudioBuffer;
  mp3: Blob | null;
  mp3Url: string | null;
};

export default function App() {
  const [mix, setMix] = useState<Mix>(snapshot);
  const mixRef = useRef(mix);
  mixRef.current = mix;
  const [lang, setLang] = useState<Lang>(() => {
    const v = platform.read<string>("ws.lang", "");
    return ["en", "ru", "es"].includes(v)
      ? (v as Lang)
      : detectLang(platform.locale);
  });
  const t = UI[lang];
  const tRef = useRef(t);
  tRef.current = t;
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const [head, setHead] = useState({ step: -1, bar: 0 });
  const [windows, setWindows] = useState<TimedWindows>(emptyTimed);
  const windowsRef = useRef(windows);
  windowsRef.current = windows;
  const [panel, setPanel] = useState<Panel>(null);
  const [effectsVisible, setEffectsVisible] = useState(true);
  const [filter, setFilter] = useState("all");
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    platform.read<string>("ws.theme", "light") === "dark" ? "dark" : "light",
  );
  const [volume, setVolume] = useState(() => {
    const v = platform.read<number>("ws.volume", 0.72);
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.72;
  });
  const [muted, setMuted] = useState(
    () => platform.read<boolean>("ws.muted", false) === true,
  );
  const [platformMuted, setPlatformMuted] = useState(platform.muted);
  const [motion] = useState(
    () => platform.read<boolean>("ws.motion", true) !== false,
  );
  const motionRef = useRef(motion);
  motionRef.current = motion;
  const [progress, setProgress] = useState<Progress>(() =>
    validProgress(platform.read("ws.progress", {})),
  );
  const [library, setLibrary] = useState<SavedMix[]>(() => {
    const entries = platform.read<unknown>("ws.library", []);
    return Array.isArray(entries)
      ? entries
          .filter(
            (s): s is SavedMix =>
              !!s &&
              typeof s.name === "string" &&
              s.name.length <= 40 &&
              typeof s.id === "string" &&
              validMix(s.mix),
          )
          .slice(0, 8)
      : [];
  });
  const [saveName, setSaveName] = useState("");
  const [notice, setNotice] = useState("");
  const [burst, setBurst] = useState(0);
  const [, setHistory] = useState<Mix[]>([]);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [encoding, setEncoding] = useState(false);
  const [result, setResult] = useState<Recording | null>(null);
  const resultRef = useRef(result);
  resultRef.current = result;
  const [, setStorageOk] = useState(true);
  const engineRef = useRef<Engine | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const voicePresses = useRef(
    new Map<
      number,
      {
        id: InstrumentId;
        timer: number;
        held: boolean;
        cancelled: boolean;
        x: number;
        y: number;
      }
    >(),
  );
  const actionPointers = useRef(
    new Map<
      number,
      { key: string; x: number; y: number; cancelled: boolean }
    >(),
  );
  const ignoredClicks = useRef(new Map<string, number>());
  const limitRef = useRef<number | undefined>(undefined);
  const tapeStopTimer = useRef<number | undefined>(undefined);
  const [stopping, setStopping] = useState(false);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const visualBrake = useRef<{ at: number; duration: number } | null>(null);
  const brakeFrame = useRef<number | undefined>(undefined);
  const animationRates = useRef(new Map<Animation, number>());

  const mounted = useRef(true);
  const noticeTimer = useRef<number | undefined>(undefined);
  const burstTimer = useRef<number | undefined>(undefined);
  const timers = useRef(new Set<number>());
  const transport = useRef({ step: 0, time: 0, fx: "" });
  const heroes = useRef<Partial<Record<InstrumentId, HTMLElement | null>>>({});
  const expressionAt = useRef<Partial<Record<InstrumentId, number>>>({});
  const playingBeforePanel = useRef(false);
  const focusPaused = useRef(false);
  const heardBars = useRef(new Set<number>());
  const feel = useMemo(() => feelFor(mix), [mix.style, mix.tempo]);
  const style = styleLabel(feel.id, lang);
  const missions = missionStates(progress);
  const stars = missions.filter(Boolean).length;
  const groups = meterGroups(feel);
  const completedRef = useRef(stars);
  const trackName = (id: InstrumentId) => TRACK_META[id].names[lang];

  function announce(message: string) {
    setNotice(message);
    window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3000);
  }
  function celebrate() {
    if (!motionRef.current) return;
    setBurst((n) => n + 1);
    window.clearTimeout(burstTimer.current);
    burstTimer.current = window.setTimeout(() => setBurst(0), 2000);
  }
  function clearVisualTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current.clear();
  }
  function restoreMotionRates() {
    if (brakeFrame.current !== undefined)
      cancelAnimationFrame(brakeFrame.current);
    brakeFrame.current = undefined;
    for (const [animation, rate] of animationRates.current) {
      try {
        animation.updatePlaybackRate(rate);
      } catch {
        /* Detached/finished animation. */
      }
    }
    animationRates.current.clear();
  }
  function beginMotionBrake(at: number, duration: number) {
    restoreMotionRates();
    visualBrake.current = { at, duration };
    const tick = () => {
      const brake = visualBrake.current,
        ctx = engineRef.current?.ctx,
        world = worldRef.current;
      if (!brake || !ctx || !world) return;
      const progress = Math.max(
        0,
        Math.min(1, (ctx.currentTime - brake.at) / brake.duration),
      );
      for (const animation of world.getAnimations({ subtree: true })) {
        // Transitions already have the exact two-second envelope; clouds keep travelling.
        if (
          "transitionProperty" in animation ||
          ("animationName" in animation &&
            animation.animationName === "cloud-cruise")
        )
          continue;
        if (animation.playState !== "running") continue;
        if (!animationRates.current.has(animation))
          animationRates.current.set(animation, animation.playbackRate);
        animation.updatePlaybackRate(
          Math.max(0.001, 1 - progress) *
            (animationRates.current.get(animation) ?? 1),
        );
      }
      if (progress < 1) brakeFrame.current = requestAnimationFrame(tick);
    };
    brakeFrame.current = requestAnimationFrame(tick);
  }
  function scheduleVisual(at: number, callback: () => void) {
    const mapped = tapeOutputTime(at, visualBrake.current);
    if (!Number.isFinite(mapped)) return;
    const now = engineRef.current?.ctx.currentTime ?? at;
    const timer = window.setTimeout(
      () => {
        timers.current.delete(timer);
        const target = tapeOutputTime(at, visualBrake.current);
        if (!Number.isFinite(target) || !playingRef.current) return;
        if (target > (engineRef.current?.ctx.currentTime ?? target) + 0.004) {
          scheduleVisual(at, callback);
          return;
        }
        callback();
      },
      Math.max(0, (mapped - now) * 1000),
    );
    timers.current.add(timer);
  }
  function commit(next: Mix, undo = false) {
    if (undo) setHistory((h) => [...h.slice(-11), mixRef.current]);
    mixRef.current = next;
    setMix(next);
  }
  function updateProgress(
    update: Partial<Progress> | ((p: Progress) => Partial<Progress>),
  ) {
    setProgress((p) => ({
      ...p,
      ...(typeof update === "function" ? update(p) : update),
    }));
  }
  function countStyle(id: string) {
    updateProgress((p) => ({ styles: [...new Set([...p.styles, id])] }));
  }
  function resetTransport() {
    clearVisualTimers();
    transport.current = {
      step: 0,
      time: (engineRef.current?.ctx.currentTime ?? 0) + 0.085,
      fx: "",
    };
    setHead({ step: -1, bar: 0 });
    heardBars.current.clear();
  }
  function stop(fromFocus = false) {
    window.clearTimeout(tapeStopTimer.current);
    tapeStopTimer.current = undefined;
    setStopping(false);
    visualBrake.current = null;
    restoreMotionRates();
    worldRef.current?.querySelectorAll(".notes i").forEach((e) => e.remove());
    playingRef.current = false;
    setPlaying(false);
    focusPaused.current = fromFocus;
    if (!fromFocus) platform.playing(false);
    clearVisualTimers();
    expressionAt.current = {};
    for (const hero of Object.values(heroes.current))
      hero
        ?.querySelectorAll(".mouth,.mouth-open,.mouth-tongue")
        .forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
    engineRef.current?.silence();
    setWindows(emptyTimed());
    windowsRef.current = emptyTimed();
    setHead({ step: -1, bar: 0 });
    if (recorderRef.current?.state === "recording") finishRecording();
  }
  async function getAudio(): Promise<Engine | null> {
    try {
      let audio = engineRef.current;
      if (!audio || audio.ctx.state === "closed") {
        audio = createEngine();
        engineRef.current = audio;
        audio.ctx.addEventListener("statechange", () => {
          if (
            audio!.ctx.state === "suspended" ||
            String(audio!.ctx.state) === "interrupted"
          ) {
            if (playingRef.current) stop(true);
          }
        });
      }
      if (audio.ctx.state !== "running") await audio.ctx.resume();
      await audio.ready;
      audio.setVolume(volume, muted || platform.muted || document.hidden);
      for (const id of IDS)
        audio.setTrackLevel(
          id,
          mixRef.current.active[id] ? mixRef.current.levels[id] : 0,
        );
      audio.activate();
      return audio;
    } catch {
      engineRef.current?.close();
      engineRef.current = null;
      announce(tRef.current.audioError);
      return null;
    }
  }
  async function start() {
    window.clearTimeout(tapeStopTimer.current);
    tapeStopTimer.current = undefined;
    visualBrake.current = null;
    restoreMotionRates();
    setStopping(false);
    if (!Object.values(mixRef.current.active).some(Boolean))
      commit({ ...mixRef.current, active: { ...ALL_ON } });
    const audio = await getAudio();
    if (!audio) return;
    resetTransport();
    playingRef.current = true;
    focusPaused.current = false;
    setPlaying(true);
    platform.playing(true);
    const current = mixRef.current;
    countStyle(FEELS[current.style].id);
    if (IDS.every((id) => current.active[id])) updateProgress({ band: true });
  }
  async function togglePlay() {
    if (playingRef.current) {
      if (tapeStopTimer.current !== undefined) {
        stop();
        await start();
        return;
      }
      setStopping(true);
      const brakeAt = engineRef.current?.ctx.currentTime ?? 0;
      beginMotionBrake(brakeAt, 2);
      engineRef.current?.tapeStop(2, brakeAt);
      tapeStopTimer.current = window.setTimeout(() => stop(), 2000);
    } else await start();
  }
  function openPanel(next: NonNullable<Panel>) {
    setFilter("all");
    if (
      ["settings", "library", "help", "sparks", "save", "record"].includes(
        next.type,
      )
    ) {
      if (!panel) playingBeforePanel.current = playingRef.current;
      if (playingRef.current) stop();
    }
    setPanel(next);
  }
  function closePanel() {
    const resume = playingBeforePanel.current;
    playingBeforePanel.current = false;
    setPanel(null);

    if (resume && !playingRef.current) void start();
  }
  async function audition(id: InstrumentId, next = mixRef.current) {
    const audio = await getAudio();
    if (!audio) return;
    if (!playingRef.current) {
      audio.setEffects(
        activeEffects(next.effects, emptyTimed(), 0),
        feelFor(next).bpm,
      );
      previewInstrument(
        audio,
        id,
        next.patterns,
        next.harmony,
        feelFor(next),
        next.voices,
      );
    }
    pulse(id, 0.85, 0);
  }
  async function toggleTrack(id: InstrumentId) {
    const current = mixRef.current;
    const next = {
      ...current,
      active: { ...current.active, [id]: !current.active[id] },
    };
    commit(next);
    if (!next.active[id]) {
      delete expressionAt.current[id];
      heroes.current[id]?.querySelectorAll(".mouth,.mouth-open,.mouth-tongue")
        .forEach(el => el.getAnimations().forEach(animation => animation.cancel()));
    }
    const audio = await getAudio();
    if (!audio) return;
    const live = mixRef.current;
    if (live.active[id]) {
      if (!playingRef.current) await audition(id, live);
      else pulse(id, 0.8, 0);
    }
    if (!Object.values(live.active).some(Boolean) && playingRef.current) stop();
    if (IDS.every((key) => live.active[key])) updateProgress({ band: true });
  }
  function touchAction(key: string, action: () => void) {
    return {
      onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.pointerType === "mouse") return;
        if ([...actionPointers.current.values()].some((p) => p.key === key))
          return;
        actionPointers.current.set(event.pointerId, {
          key,
          x: event.clientX,
          y: event.clientY,
          cancelled: false,
        });
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* cancelled */
        }
      },
      onPointerMove: (event: React.PointerEvent<HTMLButtonElement>) => {
        const p = actionPointers.current.get(event.pointerId);
        if (p && Math.hypot(event.clientX - p.x, event.clientY - p.y) > 14)
          p.cancelled = true;
      },
      onPointerCancel: (event: React.PointerEvent<HTMLButtonElement>) => {
        actionPointers.current.delete(event.pointerId);
      },
      onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => {
        const p = actionPointers.current.get(event.pointerId);
        actionPointers.current.delete(event.pointerId);
        if (p && p.key === key) {
          ignoredClicks.current.set(key, performance.now() + 700);
          if (!p.cancelled) action();
        }
      },
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        if (
          event.detail === 0 ||
          performance.now() > (ignoredClicks.current.get(key) ?? 0)
        )
          action();
      },
    };
  }
  function cancelVoicePress(pointerId: number) {
    const p = voicePresses.current.get(pointerId);
    if (p) {
      clearTimeout(p.timer);
      voicePresses.current.delete(pointerId);
    }
  }
  function beginVoicePress(
    id: InstrumentId,
    event: React.PointerEvent<HTMLButtonElement>,
  ) {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer may already have been cancelled. */
    }
    const pointerId = event.pointerId;
    const press = {
      id,
      timer: 0,
      held: false,
      cancelled: false,
      x: event.clientX,
      y: event.clientY,
    };
    press.timer = window.setTimeout(() => {
      if (!press.cancelled) {
        press.held = true;
        ignoredClicks.current.set(`voice-${id}`, performance.now() + 1000);
        setPanel({ type: "sounds", id });
        navigator.vibrate?.(12);
      }
    }, 500);
    voicePresses.current.set(pointerId, press);
  }
  function finishVoicePress(
    id: InstrumentId,
    event: React.PointerEvent<HTMLButtonElement>,
  ) {
    const press = voicePresses.current.get(event.pointerId);
    if (!press) return;
    ignoredClicks.current.set(`voice-${id}`, performance.now() + 700);
    cancelVoicePress(event.pointerId);
    if (!press.held && !press.cancelled) tapVoice(id);
  }
  function tapVoice(id: InstrumentId) {
    const next = rollVoice(id, mixRef.current.voices);
    void chooseSound(id, next[id]);
  }
  async function chooseSound(
    id: InstrumentId,
    voice: VoiceChoices[InstrumentId],
  ) {
    const current = mixRef.current;
    if (current.voices[id] === voice) {
      await audition(id);
      return;
    }
    const next = {
      ...current,
      voices: { ...current.voices, [id]: voice },
      active: { ...current.active, [id]: true },
    } as Mix;
    commit(next, true);
    updateProgress((p) => ({
      sounds: [...new Set([...p.sounds, `${id}.${voice}`])],
    }));
    await audition(id, next);
  }
  async function shufflePattern(id: InstrumentId) {
    const current = mixRef.current;
    const nextVariant = () =>
      id === "synth"
        ? 16 + Math.floor(Math.random() * 1000000000)
        : pickVariant(current.variants[id]);
    let variant = nextVariant();
    let patterns = current.patterns;
    for (let tries = 0; tries < 16; tries++) {
      patterns = regenerate(
        id,
        feelFor(current),
        current.harmony,
        variant,
        current.patterns,
      );
      if (id === "synth") {
        const before = current.patterns.synth.A.slice(0, 4).flat();
        const after = patterns.synth.A.slice(0, 4).flat();
        const changed = after.filter(
          (hit, i) =>
            hit?.rel !== before[i]?.rel || Boolean(hit) !== Boolean(before[i]),
        ).length;
        if (changed >= Math.max(3, after.filter(Boolean).length * 0.4)) break;
      } else if (
        JSON.stringify(patterns[id]) !== JSON.stringify(current.patterns[id])
      )
        break;
      variant = nextVariant();
    }
    const next = {
      ...current,
      patterns,
      variants: { ...current.variants, [id]: variant },
      active: { ...current.active, [id]: true },
    };
    commit(next, true);
    updateProgress((p) => ({ patterns: p.patterns + 1 }));
    await audition(id, next);
    announce(`${t.newPattern} · ${trackName(id)}`);
  }
  async function changeStyle(index: number) {
    const current = mixRef.current;
    const nextFeel = {
      ...FEELS[index],
      bpm: Math.round(FEELS[index].bpm * TEMPOS[current.tempo]),
    };
    const version = ((current.songVersion ?? -1) + 1) % 5;
    const harmony = createHarmony(nextFeel, current.harmony, version);
    const song = freshSong(nextFeel, harmony, version);
    const next = {
      ...current,
      style: index,
      harmony,
      ...song,
      voices: {
        ...voicesFor(nextFeel, version),
      },
    };
    commit(next, true);
    setWindows(emptyTimed());
    windowsRef.current = emptyTimed();
    engineRef.current?.silence();
    resetTransport();
    const audio = await getAudio();
    if (audio) {
      audio.setEffects(
        activeEffects(next.effects, emptyTimed(), 0),
        nextFeel.bpm,
      );
      if (!playingRef.current && !playingBeforePanel.current)
        await audition("synth", next);
    }
    countStyle(nextFeel.id);
    closePanel();
    announce(`${t.newStyle} · ${styleLabel(nextFeel.id, lang).name}`);
  }
  async function remix() {
    const current = mixRef.current;
    const index = pickFeel(current.style);
    const f = {
      ...FEELS[index],
      bpm: Math.round(FEELS[index].bpm * TEMPOS[current.tempo]),
    };
    const version = Math.floor(Math.random() * 5);
    const harmony = createHarmony(f, current.harmony, version);
    commit(
      {
        ...current,
        style: index,
        harmony,
        ...freshSong(f, harmony, version),
        voices: {
          ...voicesFor(f, version),
        },
        active: { ...ALL_ON },
      },
      true,
    );
    engineRef.current?.silence();
    windowsRef.current = emptyTimed();
    setWindows(emptyTimed());
    resetTransport();
    await start();
    celebrate();
  }
  function changeTempo(level: number) {
    commit({ ...mixRef.current, tempo: level }, true);
    transport.current.fx = "";
  }
  async function changeKey() {
    const current = mixRef.current;
    const harmony = createHarmony(feelFor(current), current.harmony);
    const next = {
      ...current,
      harmony,
      patterns: regenerate(
        "synth",
        feelFor(current),
        harmony,
        current.variants.synth,
        current.patterns,
      ),
    };
    commit(next, true);
    engineRef.current?.silence();
    engineRef.current?.activate();
    resetTransport();
    await audition("keys", next);
    announce(`${t.newKey} · ${harmonyLabel(harmony, lang)}`);
  }
  async function effect(id: EffectId) {
    const audio = await getAudio();
    if (!audio) return;
    const timed = TIMED_EFFECTS.some((e) => e.id === id);
    updateProgress((p) => ({ effects: [...new Set([...p.effects, id])] }));
    if (timed) {
      if (!playingRef.current) await start();
      const startBar = nextBarStart(
        transport.current.step,
        feelFor(mixRef.current).steps,
      );
      const timedId = id as TimedId;
      const old = windowsRef.current[timedId];
      const next = {
        ...windowsRef.current,
        [id]:
          old && old.end > head.bar ? null : effectWindow(startBar, timedId),
      };
      windowsRef.current = next;
      setWindows(next);
    } else {
      const current = mixRef.current;
      const key = id as PermanentId;
      const next = {
        ...current,
        effects: { ...current.effects, [key]: !current.effects[key] },
      };
      commit(next, true);
      audio.setEffects(
        activeEffects(next.effects, windowsRef.current, Math.max(0, head.bar)),
        feel.bpm,
        undefined,
        barDuration(feel.steps, feel.bpm),
      );
      if (!playingRef.current) await audition("keys", next);
    }
    transport.current.fx = "";
  }
  function pulse(id: InstrumentId, strength: number, step: number, note?: {position:number;length:number;strike:number}) {
    const hero = heroes.current[id];
    if (!hero || !motionRef.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    animateInstrument({hero,id,strength,step,note,lit:playingRef.current && mixRef.current.active[id],bpm:feel.bpm,theme:worldRef.current?.dataset.theme ?? "dark",crunch:mixRef.current.effects.crunch,braking:Boolean(visualBrake.current),expressionAt:expressionAt.current});
  }
  function finishRecording() {
    window.clearTimeout(limitRef.current);
    if (recorderRef.current?.state === "recording") {
      setRecording(false);
      setEncoding(true);
      recorderRef.current.stop();
    }
  }
  async function record() {
    if (recording) {
      finishRecording();
      return;
    }
    if (encoding) return;
    if (tapeStopTimer.current !== undefined) stop();
    if (typeof MediaRecorder === "undefined") {
      announce(t.recordUnsupported);
      return;
    }
    const audio = await getAudio();
    if (!audio?.recordTarget) return;
    if (!playingRef.current) await start();
    try {
      const mime = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = new MediaRecorder(
        audio.recordTarget.stream,
        mime ? { mimeType: mime } : undefined,
      );
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        window.clearTimeout(limitRef.current);
        setRecording(false);
        setEncoding(false);
        announce(tRef.current.recordError);
      };
      recorder.onstop = async () => {
        if (!mounted.current) return;
        try {
          const raw = new Blob(chunks, { type: recorder.mimeType });
          if (!raw.size) throw new Error("empty");
          const buffer = await audio.ctx.decodeAudioData(
            await raw.arrayBuffer(),
          );
          const wav = audioBufferToWav(buffer);
          const previous = resultRef.current;
          if (previous) {
            URL.revokeObjectURL(previous.url);
            if (previous.mp3Url) URL.revokeObjectURL(previous.mp3Url);
          }
          const rec: Recording = {
            url: URL.createObjectURL(wav),
            buffer,
            wav,
            mp3: null,
            mp3Url: null,
          };
          if (!mounted.current) {
            URL.revokeObjectURL(rec.url);
            return;
          }
          resultRef.current = rec;
          setResult(rec);
          setPanel({ type: "record" });
          stop();
          updateProgress({ recorded: true });
          celebrate();
          try {
            const mp3 = await audioBufferToMp3(buffer);
            if (mounted.current) {
              const ready = { ...rec, mp3, mp3Url: URL.createObjectURL(mp3) };
              resultRef.current = ready;
              setResult(ready);
            }
          } catch {
            if (mounted.current) announce(tRef.current.exportError);
          }
        } catch {
          if (mounted.current) announce(tRef.current.recordError);
        } finally {
          if (mounted.current) {
            setEncoding(false);
            setSeconds(0);
            recorderRef.current = null;
          }
        }
      };
      recorder.start(200);
      recorderRef.current = recorder;
      setSeconds(0);
      setRecording(true);
      limitRef.current = window.setTimeout(
        finishRecording,
        RECORD_LIMIT * 1000,
      );
    } catch {
      announce(t.recordError);
    }
  }
  function saveMix() {
    if (library.length >= 8) {
      announce(t.libraryFull);
      return;
    }
    const entry: SavedMix = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name:
        saveName.trim().slice(0, 40) || `${style.name} ${library.length + 1}`,
      mix: mixRef.current,
    };
    const next = [...library, entry];
    if (!platform.write("ws.library", next)) {
      announce(t.saveError);
      return;
    }
    setLibrary(next);
    updateProgress({ saved: true });
    celebrate();
    closePanel();
    announce(t.saved);
  }
  async function loadMix(entry: SavedMix) {
    commit(upgradeArrangement(entry.mix), true);
    engineRef.current?.silence();
    setWindows(emptyTimed());
    windowsRef.current = emptyTimed();
    playingBeforePanel.current = false;
    setPanel(null);
    resetTransport();
    await start();
    announce(t.mixLoaded);
  }

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === "en"
        ? "Wonder Sound — Music playground"
        : `${t.title} · Wonder Sound`;
    platform.write("ws.lang", lang);
  }, [lang, t.title]);
  useEffect(() => {
    const timer = window.setTimeout(
      () => setStorageOk(platform.write("ws.mix.v1", mix)),
      650,
    );
    return () => window.clearTimeout(timer);
  }, [mix]);
  useEffect(() => {
    platform.write("ws.progress", progress);
  }, [progress]);
  useEffect(() => {
    platform.write("ws.volume", volume);
    platform.write("ws.muted", muted);
    engineRef.current?.setVolume(
      volume,
      muted || platformMuted || document.hidden,
    );
  }, [volume, muted, platformMuted]);
  useEffect(() => {
    platform.write("ws.motion", motion);
  }, [motion]);
  useEffect(() => {
    platform.write("ws.theme", theme);
    document.documentElement.dataset.theme = theme;
    document
      .querySelector("meta[name=theme-color]")
      ?.setAttribute("content", theme === "dark" ? "#162e37" : "#e7f4ec");
  }, [theme]);
  useEffect(() => {
    if (resultAudio.current) resultAudio.current.volume = volume;
  }, [result, volume]);
  useEffect(() => platform.onMute(setPlatformMuted), []);
  useEffect(() => {
    if (stars > completedRef.current) {
      if (panel?.type === "sparks") {
        celebrate();
        announce(`${t.sparks} · ${stars}/8`);
      }
      if (stars === 1 || stars === 8) platform.happy();
    }
    completedRef.current = stars;
  }, [stars]);
  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);
  useEffect(() => {
    if (!playing) return;
    const audio = engineRef.current;
    if (!audio) return;
    const tick = () => {
      if (
        !playingRef.current ||
        audio.ctx.state !== "running" ||
        document.hidden
      )
        return;
      const current = mixRef.current;
      const f = feelFor(current);
      const tr = transport.current;
      const duration = 60 / f.bpm / 4;
      if (tr.time < audio.ctx.currentTime - 0.2)
        tr.time = audio.ctx.currentTime + 0.03;
      while (tr.time < audio.ctx.currentTime + 0.11) {
        const step = tr.step % f.steps;
        const bar = Math.floor(tr.step / f.steps);
        const at = tr.time + (step % 2 ? duration * f.swing : 0);
        const fx = activeEffects(current.effects, windowsRef.current, bar);
        const signature = JSON.stringify([fx, f.bpm, f.steps]);
        if (signature !== tr.fx) {
          audio.setEffects(fx, f.bpm, at, barDuration(f.steps, f.bpm));
          tr.fx = signature;
        }
        const strengths: Partial<Record<InstrumentId, number>> = {};
        for (const id of IDS)
          if (current.active[id])
            strengths[id] = playStep(
              audio,
              id,
              current.patterns,
              current.harmony,
              f,
              bar,
              step,
              at,
              current.voices,
            );
        scheduleVisual(at, () => {
          if (!playingRef.current) return;
          setHead({ step, bar });
          if (
            fx.sidechain &&
            current.active.drums &&
            (barOf(current.patterns.drums, bar)[step]?.kick ?? 0) > 0.05 &&
            motionRef.current &&
            !matchMedia("(prefers-reduced-motion: reduce)").matches
          ) {
            for (const id of ["bass", "synth", "keys"] as InstrumentId[]) {
              if (!current.active[id]) continue;
              heroes.current[id]
                ?.querySelector<HTMLElement>(".pump-shell")
                ?.animate(
                  [
                    { transform: "scaleY(1)" },
                    {
                      transform: `scaleY(${id === "synth" ? 0.95 : 0.85})`,
                      offset: 0.12,
                    },
                    { transform: "scaleY(1)" },
                  ],
                  {
                    duration: Math.min(360, (60 / f.bpm) * 720),
                    easing: "ease-out",
                  },
                );
            }
          }
          for (const id of IDS)
            if ((strengths[id] ?? 0) > 0) {
              const hit = barOf<unknown>(current.patterns[id], bar)[step];
              const event = (hit ?? {}) as unknown as Record<string, number>;
              const chord = current.harmony[bar % 16 >= 8 ? "B" : "A"][bar % 4];
              pulse(id, strengths[id]!, step, {
                position: (event.rel ?? event.tone ?? 0) + chord.root,
                length: ((event.len ?? 1) * 60) / f.bpm / 4,
                strike: Math.max(
                  event.snare ?? 0,
                  event.tom ?? 0,
                  event.clap ?? 0,
                  (event.hat ?? 0) * 0.45,
                  (event.open ?? 0) * 0.5,
                ),
              });
            }
          if (step === 0 && Object.values(current.active).some(Boolean)) {
            heardBars.current.add(bar);
            if (heardBars.current.size >= 16)
              updateProgress({ fullSong: true });
          }
        });
        tr.time += duration;
        tr.step++;
      }
    };
    tick();
    const interval = window.setInterval(tick, 25);
    return () => {
      window.clearInterval(interval);
      clearVisualTimers();
    };
  }, [playing]);
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        voicePresses.current.forEach((p) => clearTimeout(p.timer));
        voicePresses.current.clear();
        actionPointers.current.clear();
        if (playingRef.current) stop(true);
        engineRef.current?.setVolume(volume, true);
        resultAudio.current?.pause();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [volume]);
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest("input,select,textarea,audio,dialog") ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
      )
        return;
      if (e.code === "Space" && target.tagName !== "BUTTON") {
        e.preventDefault();
        void togglePlay();
      } else if (["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        void toggleTrack(IDS[Number(e.key) - 1]);
      } else if (e.key.toLowerCase() === "m") setMuted((v) => !v);
      else if (e.key.toLowerCase() === "r") void remix();
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  useEffect(() => {
    mounted.current = true;
    platform.loaded();
    return () => {
      mounted.current = false;
      visualBrake.current = null;
      restoreMotionRates();
      window.clearTimeout(tapeStopTimer.current);
      window.clearTimeout(limitRef.current);
      voicePresses.current.forEach((p) => clearTimeout(p.timer));
      voicePresses.current.clear();
      window.clearTimeout(noticeTimer.current);
      window.clearTimeout(burstTimer.current);
      clearVisualTimers();
      const r = recorderRef.current;
      if (r?.state === "recording") {
        r.onstop = null;
        r.stop();
      }
      engineRef.current?.close();
      const res = resultRef.current;
      if (res) {
        URL.revokeObjectURL(res.url);
        if (res.mp3Url) URL.revokeObjectURL(res.mp3Url);
      }
      platform.playing(false);
    };
  }, []);
  const resultAudio = useRef<HTMLAudioElement | null>(null);
  const title =
    panel?.type === "language"
      ? t.language
      : panel?.type === "sounds"
        ? `${t.sounds} · ${trackName(panel.id)}`
        : panel?.type === "styles"
          ? t.styles
          : panel?.type === "record"
            ? t.exportReady
            : panel?.type === "save"
              ? t.save
              : panel?.type === "sparks"
                ? t.sparks
                : panel?.type === "help"
                  ? t.help
                  : panel?.type === "library"
                    ? t.library
                    : t.settings;
  const visibleFx = activeEffects(mix.effects, windows, Math.max(0, head.bar));

  return (
    <div
      className="world"
      ref={worldRef}
      data-stopping={stopping}
      data-theme={theme}
      data-fx-panel={effectsVisible}
      data-playing={playing}
      data-motion={motion}
      data-style={feel.id}
      data-scene={STYLE_META[feel.id].group}
      data-recording={recording}
      data-sdk={platform.environment}
      data-fx-sidechain={visibleFx.sidechain}
      data-fx-crunch={visibleFx.crunch}
      data-fx-filter={visibleFx.filter}
      data-fx-echo={visibleFx.echo}
      data-fx-reverb={visibleFx.reverb}
      data-fx-roll={visibleFx.roll}
      data-fx-sweep={visibleFx.sweep}
      data-fx-freeze={visibleFx.freeze}
      data-fx-tape={visibleFx.tape}
      style={{ "--beat": `${60 / feel.bpm}s` } as CSSProperties}
    >
      <div className="scenery" aria-hidden="true">
        <div className="sky-lines" />
        <div className="cloud cloud-one">
          <Cloud id="cloud-one" face tone="peach" />
        </div>
        <div className="cloud cloud-two">
          <Cloud id="cloud-two" face tone="mint" />
        </div>
        {Array.from({ length: 2 }, (_, i) => (
          <div
            key={i}
            className={`cloud cloud-extra cloud-extra-${i}`}
            style={{ "--cloud-index": i } as CSSProperties}
          >
            <Cloud
              id={`cloud-extra-${i}`}
              face
              tone={i === 0 ? "lilac" : "blue"}
            />
          </div>
        ))}
        <div className="star-sky">
          {Array.from({ length: 128 }, (_, i) => {
            const rnd = (seed: number) => {
              const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
              return v - Math.floor(v);
            };
            return (
              <i
                key={i}
                className={i % 11 === 0 ? "sky-spark" : ""}
                style={
                  {
                    left: `${rnd(i + 1) * 100}%`,
                    top: `${rnd(i + 701) * 100}%`,
                    "--star-size": `${i % 11 === 0 ? 9 + rnd(i + 44) * 12 : 1 + rnd(i + 65) * 3}px`,
                    "--star-duration": `${4 + rnd(i + 90) * 8}s`,
                    "--star-delay": `${-rnd(i + 220) * 12}s`,
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
        <div className="disco-shimmers">
          {Array.from({ length: 7 }, (_, i) => {
            const rnd = (seed: number) => {
              const v = Math.sin(seed * 83.17 + 91.8) * 31781.53;
              return v - Math.floor(v);
            };
            return (
              <i
                className="disco-glow"
                key={i}
                style={
                  {
                    "--x": `${rnd(i + 44) * 95}%`,
                    "--y": `${rnd(i + 119) * 95}%`,
                    "--n": i,
                    "--tone": ["#ffb84f", "#f283d0", "#65cbe6", "#a28aec"][
                      i % 4
                    ],
                  } as CSSProperties
                }
              />
            );
          })}
        </div>
        <div className="far-hill" />
        <div className="near-hill" />
        <div className="music-doodle doodle-a">♪</div>
        <div className="music-doodle doodle-b">♫</div>
      </div>
      <main className="playground" id="playground">
        <header className="header desktop-header">
          <div className="brand">
            <span className="brand-mark">
              <LogoMark />
            </span>
            <h1>{t.title}</h1>
          </div>
          <div className="header-tools">
            <button
              className="icon-button mute-toggle"
              aria-label={muted ? t.unmute : t.mute}
              aria-pressed={muted || platformMuted}
              title={platformMuted ? t.platformMute : muted ? t.unmute : t.mute}
              onClick={() => {
                if (platformMuted) {
                  announce(t.platformMute);
                  return;
                }
                if (muted && volume < 0.01) setVolume(0.72);
                setMuted((v) => !v);
              }}
            >
              <Icon name={muted || platformMuted ? "muted" : "volume"} />
            </button>
            <button
              className="icon-button theme-toggle"
              aria-label={`${t.theme}: ${theme === "dark" ? t.lightTheme : t.darkTheme}`}
              title={theme === "dark" ? t.lightTheme : t.darkTheme}
              onClick={() => setTheme((v) => (v === "dark" ? "light" : "dark"))}
            >
              <svg
                className="icon"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {theme === "dark" ? (
                  <>
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" />
                  </>
                ) : (
                  <path d="M20.6 14.2A8.8 8.8 0 0 1 9.8 3.4 8.9 8.9 0 1 0 20.6 14.2Z" />
                )}
              </svg>
            </button>
            <button
              className="icon-button language-toggle"
              onClick={() => openPanel({ type: "language" })}
              aria-label={`${t.language}: ${lang.toUpperCase()}`}
              title={t.language}
            >
              <svg
                className="icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <ellipse cx="12" cy="12" rx="4" ry="9" />
                <path d="M3 12h18M5 6.5h14M5 17.5h14" />
              </svg>
            </button>
            <button
              className="icon-button help-toggle"
              onClick={() => openPanel({ type: "help" })}
              aria-label={t.help}
              title={t.help}
            >
              <Icon name="help" />
            </button>
            <button
              className="icon-button menu-toggle"
              onClick={() => openPanel({ type: "settings" })}
              aria-label={t.settings}
              title={t.settings}
            >
              <span className="desktop-menu-icon">
                <Icon name="settings" />
              </span>
              <svg
                className="mobile-burger-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M5 6h14M5 12h14M5 18h14" />
              </svg>
            </button>
          </div>
        </header>
        <section className="band" aria-label={t.musicians}>
          <div className="mobile-scene-header">
            <div className="brand" aria-label={t.title}>
              <span className="brand-mark">
                <LogoMark />
              </span>
            </div>
            <div className="header-tools">
              <button
                className="icon-button menu-toggle"
                onClick={() => openPanel({ type: "settings" })}
                aria-label={t.settings}
                title={t.settings}
              >
                <svg
                  className="mobile-burger-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M5 6h14M5 12h14M5 18h14" />
                </svg>
              </button>
            </div>
          </div>
          <div className="stage-floor" aria-hidden="true" />
          <div className="effect-atmosphere" aria-hidden="true">
            <div className="wave-background">
              <i />
              <i />
              <i />
            </div>

            <div className="freeze-field" />
          </div>
          {IDS.map((id, index) => {
            const meta = TRACK_META[id],
              on = mix.active[id];
            const currentGroup =
              head.step < 0
                ? -1
                : Math.floor(head.step / (feel.steps / groups));
            return (
              <article
                key={id}
                ref={(e) => {
                  heroes.current[id] = e;
                }}
                className={`hero hero-${id}${on ? " is-on" : ""}${on && playing ? " is-live" : ""}`}
                style={
                  { "--track": meta.color, "--index": index } as CSSProperties
                }
              >
                <span className="track-role">
                  <span>{meta.roles[lang]}</span>
                  <kbd>{index + 1}</kbd>
                </span>
                <button
                  className="hero-hit"
                  {...touchAction(`track-${id}`, () => void toggleTrack(id))}
                  aria-pressed={on}
                  aria-label={`${trackName(id)} · ${on ? t.off : t.on}`}
                >
                  <span className="projector-mask" aria-hidden="true">
                    <span className="spotlight" />
                  </span>
                  <span className="footlight" aria-hidden="true" />
                  <span className="halo" aria-hidden="true" />
                  <span className="pump-shell">
                    <span className="reverb-float">
                      <span className="air-sway">
                        <span className="notes" aria-hidden="true" />
                        <TimedAura />
                        <span className="figure">
                          <Character id={id} />
                        </span>
                        {visibleFx.echo && on && (
                          <>
                            <span
                              className="echo-copy echo-one"
                              aria-hidden="true"
                            >
                              <Character id={id} />
                            </span>
                            <span
                              className="echo-copy echo-two"
                              aria-hidden="true"
                            >
                              <Character id={id} />
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                  </span>
                  <span className="platform" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="hero-name" aria-hidden="true">
                    {trackName(id)}
                  </span>
                  <span className="hero-status" aria-hidden="true">
                    <Icon name={on ? "check" : "play"} />
                  </span>
                </button>
                <div className="hero-caption">
                  <h2>{trackName(id)}</h2>
                  <span className="track-meter" aria-hidden="true">
                    {Array.from({ length: groups }, (_, n) => (
                      <i
                        key={n}
                        className={`${groupActive(id, mix.patterns, n, groups) ? "has" : ""}${on && playing && n === currentGroup ? " lit" : ""}`}
                      />
                    ))}
                  </span>
                </div>
                <div className="hero-tools">
                  <button
                    className="die die-sound"
                    type="button"
                    onClick={(event) => {
                      if (
                        event.detail === 0 ||
                        performance.now() >
                          (ignoredClicks.current.get(`voice-${id}`) ?? 0)
                      )
                        tapVoice(id);
                    }}
                    onPointerDown={(event) => beginVoicePress(id, event)}
                    onPointerUp={(event) => finishVoicePress(id, event)}
                    onPointerCancel={(event) =>
                      cancelVoicePress(event.pointerId)
                    }
                    onPointerMove={(event) => {
                      const p = voicePresses.current.get(event.pointerId);
                      if (
                        p &&
                        Math.hypot(event.clientX - p.x, event.clientY - p.y) >
                          14
                      ) {
                        clearTimeout(p.timer);
                        p.cancelled = true;
                      }
                    }}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      ignoredClicks.current.set(
                        `voice-${id}`,
                        performance.now() + 700,
                      );
                      setPanel({ type: "sounds", id });
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setPanel({ type: "sounds", id });
                      }
                    }}
                    aria-haspopup="dialog"
                    aria-expanded={panel?.type === "sounds" && panel.id === id}
                    aria-label={`${t.sound} · ${trackName(id)}. ${t.holdSound}`}
                    title={t.holdSound}
                  >
                    <span>
                      <VoiceRandomIcon />
                    </span>
                  </button>
                  <button
                    className="die die-pattern"
                    {...touchAction(
                      `pattern-${id}`,
                      () => void shufflePattern(id),
                    )}
                    aria-label={`${id === "drums" ? t.beat : t.pattern} · ${trackName(id)}`}
                    title={id === "drums" ? t.beat : t.pattern}
                  >
                    <span>
                      <PatternRandomIcon />
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
        <div className="control-deck">
          <section className="transport" aria-label={t.space}>
            <div className="transport-context context-left">
              <button
                className={`icon-button fx-toggle effects-toggle${effectsVisible ? " selected" : ""}`}
                onClick={() => setEffectsVisible((v) => !v)}
                aria-label={t.effects}
                aria-expanded={effectsVisible}
                title={t.effects}
              >
                <Icon name="chevron" />
              </button>
              <button
                className="context-button style-context"
                onClick={() => openPanel({ type: "styles" })}
                aria-label={`${t.style}: ${style.name}`}
              >
                <small>{t.style}</small>
                <strong>{style.name}</strong>
              </button>
            </div>
            <div className="primary-pair">
              <button className="surprise-button" onClick={() => void remix()}>
                <SparkleIcon />
                <span>{t.remix}</span>
              </button>
              <button
                className={`play-button${playing && !stopping ? " is-playing" : ""}`}
                onClick={() => void togglePlay()}
                aria-label={playing && !stopping ? t.stop : t.start}
                aria-pressed={playing && !stopping}
              >
                <svg
                  className="transport-symbol"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  {playing && !stopping ? (
                    <rect x="9" y="9" width="14" height="14" rx="2.5" />
                  ) : (
                    <path d="M11 7L25 16L11 25Z" />
                  )}
                </svg>
                <span>{playing && !stopping ? t.stop : t.resume}</span>
              </button>
              <button
                className={`record-button${recording ? " is-recording" : ""}`}
                onClick={() => void record()}
                aria-label={recording ? t.recording : t.record}
                aria-pressed={recording}
                title={recording ? t.recording : t.record}
                disabled={encoding}
              >
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  {recording ? (
                    <rect x="9" y="9" width="14" height="14" rx="3" />
                  ) : (
                    <circle cx="16" cy="16" r="8" />
                  )}
                </svg>
              </button>
            </div>
            <div className="transport-context context-right">
              <button
                className="context-button"
                onClick={() => changeTempo((mixRef.current.tempo + 1) % 3)}
                aria-label={`${t.tempo}: ${feel.bpm} BPM`}
              >
                <small>{t.tempo}</small>
                <strong>
                  {feel.bpm}
                  <em>BPM</em>
                </strong>
              </button>
              <button
                className="context-button key-context"
                onClick={() => void changeKey()}
                aria-label={`${t.key}: ${progressionLabel(mix.harmony, head.bar % 16 >= 8 ? "B" : "A")}. ${harmonyLabel(mix.harmony, lang)}`}
              >
                <small>{t.key}</small>
                <HarmonyLine
                  text={progressionLabel(
                    mix.harmony,
                    head.bar % 16 >= 8 ? "B" : "A",
                  )}
                />
              </button>
            </div>
          </section>
          <div className="effects-shell" data-open={effectsVisible}>
            <section
              className="effects"
              aria-label={t.effects}
              hidden={!effectsVisible}
            >
              {[
                { items: PERMANENT_EFFECTS, label: t.always, timed: false },
                { items: TIMED_EFFECTS, label: t.magic, timed: true },
              ].map((section, i) => (
                <div
                  key={i}
                  className={`effect-group${section.timed ? " timed-group" : ""}`}
                  role="group"
                  aria-label={section.label}
                >
                  <div className="effect-group-title">
                    {section.label}
                    <span>{section.timed ? t.oneBar : "∞"}</span>
                  </div>
                  <div className="effect-pads">
                    {section.items.map((fx) => {
                      const win = section.timed
                        ? windows[fx.id as TimedId]
                        : null;
                      const on = section.timed
                        ? remainingBars(win, head.bar) > 0
                        : mix.effects[fx.id as PermanentId];
                      const pending = Boolean(
                        on && win && win.start > head.bar,
                      );
                      return (
                        <button
                          key={fx.id}
                          className={`effect-pad fx-${fx.id}${on ? " is-on" : ""}${pending ? " pending" : ""}`}
                          {...touchAction(
                            `effect-${fx.id}`,
                            () => void effect(fx.id),
                          )}
                          aria-pressed={on}
                          aria-label={`${FX_LABELS[lang][fx.id][0]} · ${FX_LABELS[lang][fx.id][1]}`}
                          title={FX_LABELS[lang][fx.id][1]}
                          style={
                            section.timed
                              ? ({
                                  "--fx-duration": `${barDuration(feel.steps, feel.bpm) * timedBars(fx.id as TimedId)}s`,
                                } as CSSProperties)
                              : undefined
                          }
                        >
                          {section.timed && (
                            <svg
                              className="timed-countdown"
                              viewBox="0 0 40 40"
                              aria-hidden="true"
                            >
                              <path
                                className="timer-track"
                                d="M5 37h30"
                                pathLength="1"
                              />
                              <path
                                className="timer-progress"
                                d="M5 37h30"
                                pathLength="1"
                              />
                            </svg>
                          )}
                          <span className="effect-glyph">
                            <EffectGlyph kind={fx.kind} />
                          </span>
                          <span>{FX_LABELS[lang][fx.id][0]}</span>
                          <i className="effect-led" aria-hidden="true" />
                          {pending && (
                            <span className="queued-label">{t.queued}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>
      </main>
      <div
        className={`toast${notice ? " visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {notice}
      </div>
      {burst > 0 && (
        <div key={burst} className="confetti" aria-hidden="true">
          {Array.from({ length: 22 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  "--x": `${(i * 37) % 100}%`,
                  "--delay": `${(i % 6) * 0.07}s`,
                  "--color": TRACK_META[IDS[i % 4]].color,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
      {recording && (
        <div className="recording-strip" role="status">
          <i />
          {t.record} · {clock(seconds)}
          <span>{t.recordingHint}</span>
          <button onClick={finishRecording}>{t.recording}</button>
        </div>
      )}
      {encoding && panel?.type !== "record" && (
        <div className="encoding-status" role="status">
          {t.encoding}
        </div>
      )}
      {panel && (
        <Dialog
          title={title}
          closeLabel={t.close}
          onClose={closePanel}
          wide={panel.type === "styles"}
        >
          {panel.type === "language" && (
            <div className="language-options">
              {(
                [
                  ["en", "English"],
                  ["ru", "Русский"],
                  ["es", "Español"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={lang === value}
                  onClick={() => {
                    setLang(value);
                    closePanel();
                  }}
                >
                  {label}
                  {lang === value && <Icon name="check" />}
                </button>
              ))}
            </div>
          )}
          {panel.type === "sounds" && (
            <>
              <div className="sound-intro">
                <div
                  className="mini-character"
                  style={
                    { "--track": TRACK_META[panel.id].color } as CSSProperties
                  }
                >
                  <Character id={panel.id} />
                </div>
                <div>
                  <p className="panel-eyebrow">
                    {TRACK_META[panel.id].roles[lang]} ·{" "}
                    {SOUND_BANK[panel.id].length} {t.sounds.toLowerCase()}
                  </p>
                  <h3>{voiceLabel(panel.id, mix.voices[panel.id], lang)}</h3>
                  <button
                    className="text-button"
                    onClick={() => {
                      const next = rollVoice(panel.id, mixRef.current.voices);
                      void chooseSound(panel.id, next[panel.id]);
                    }}
                  >
                    <DiceIcon />
                    {t.random}
                  </button>
                </div>
              </div>
              <div className="voice-grid">
                {SOUND_BANK[panel.id].map((v) => (
                  <button
                    className={`voice-option${mix.voices[panel.id] === v.id ? " selected" : ""}`}
                    key={v.id}
                    onClick={() => void chooseSound(panel.id, v.id)}
                    aria-pressed={mix.voices[panel.id] === v.id}
                  >
                    <Icon
                      name={mix.voices[panel.id] === v.id ? "check" : "music"}
                    />
                    <span>{voiceLabel(panel.id, v.id, lang)}</span>
                  </button>
                ))}
              </div>
              <details className="keyboard-help source-credits">
                <summary>{t.credits}</summary>
                <p>{t.encoderCredit}</p>
                <p>React · MIT. Nunito / Fredoka · SIL OFL 1.1.</p>
                <p>
                  <a href="./legal/THIRD_PARTY_NOTICES.txt" download>
                    {t.licenses}
                  </a>{" "}
                  ·{" "}
                  <a href="./legal/mp3-encoder-source.zip" download>
                    {t.sourceCode}
                  </a>
                </p>
              </details>
              <button className="primary sheet-done" onClick={closePanel}>
                {t.done}
                <Icon name="check" />
              </button>
            </>
          )}
          {panel.type === "styles" && (
            <>
              <div className="filter-tabs" role="group" aria-label={t.styles}>
                {["all", "dance", "groove", "dream", "world", "arcade"].map(
                  (g) => (
                    <button
                      key={g}
                      aria-pressed={filter === g}
                      onClick={() => setFilter(g)}
                    >
                      {t[g as keyof typeof t]}
                    </button>
                  ),
                )}
              </div>
              <div className="style-grid">
                {FEELS.map((f, index) => {
                  const meta = STYLE_META[f.id],
                    label = styleLabel(f.id, lang);
                  return filter !== "all" && filter !== meta.group ? null : (
                    <button
                      key={f.id}
                      className={`style-option style-${meta.group}${mix.style === index ? " selected" : ""}`}
                      onClick={() => void changeStyle(index)}
                      aria-pressed={mix.style === index}
                    >
                      <span className="style-mini-art" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                        <i />
                        <i />
                      </span>
                      <strong>{label.name}</strong>
                      <span>{label.line}</span>
                      <small>
                        {f.bpm} BPM {f.beats === 3 ? "· 3/4" : ""}
                      </small>
                      {mix.style === index && <Icon name="check" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {panel.type === "settings" && (
            <div className="settings-content">
              <div className="mobile-quick-controls">
                <button
                  aria-pressed={muted || platformMuted}
                  onClick={() => {
                    if (platformMuted) {
                      announce(t.platformMute);
                      return;
                    }
                    if (muted && volume < 0.01) setVolume(0.72);
                    setMuted((v) => !v);
                  }}
                >
                  <Icon name={muted || platformMuted ? "muted" : "volume"} />
                  <span>{muted ? t.unmute : t.mute}</span>
                </button>
                <button
                  onClick={() =>
                    setTheme((v) => (v === "dark" ? "light" : "dark"))
                  }
                >
                  <span className="theme-switch-symbol" aria-hidden="true">
                    {theme === "dark" ? "☀" : "☾"}
                  </span>
                  <span>{theme === "dark" ? t.lightTheme : t.darkTheme}</span>
                </button>
                <button onClick={() => setPanel({ type: "language" })}>
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <ellipse cx="12" cy="12" rx="4" ry="9" />
                    <path d="M3 12h18" />
                  </svg>
                  <span>{t.language}</span>
                </button>
                <button onClick={() => setPanel({ type: "help" })}>
                  <Icon name="help" />
                  <span>{t.help}</span>
                </button>
              </div>
              <div className="menu-actions">
                <button
                  onClick={() => {
                    setSaveName(`${style.name} ${library.length + 1}`);
                    setPanel({ type: "save" });
                  }}
                >
                  <Icon name="save" />
                  {t.save}
                </button>
                <button onClick={() => setPanel({ type: "library" })}>
                  <Icon name="folder" />
                  {t.library}
                </button>
                <button onClick={() => setPanel({ type: "sparks" })}>
                  <Icon name="star" />
                  {t.sparks} {stars}/8
                </button>
              </div>
            </div>
          )}
          {panel.type === "help" && (
            <>
              <div className="help-intro">
                <span className="help-logo">
                  <LogoMark />
                </span>
                <h3>{t.introTitle}</h3>
              </div>
              {import.meta.env.VITE_PLATFORM === "standalone" && <p><a href="./about/" target="_blank" rel="noopener noreferrer">{lang === "ru" ? "Об игре и сохранениях" : lang === "es" ? "Acerca del juego" : "About the game and saved mixes"}</a></p>}
              <ol className="help-steps">
                {[1, 2, 3, 4].map((n) => (
                  <li key={n}>
                    <span>{n}</span>
                    <div>
                      <h3>{t[`help${n}Title` as keyof typeof t]}</h3>
                      <p>{t[`help${n}` as keyof typeof t]}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <details className="keyboard-help">
                <summary>{t.shortcuts}</summary>
                <dl>
                  <dt>
                    <kbd>Space</kbd>
                  </dt>
                  <dd>{t.space}</dd>
                  <dt>
                    <kbd>1–4</kbd>
                  </dt>
                  <dd>{t.numbers}</dd>
                  <dt>
                    <kbd>M</kbd>
                  </dt>
                  <dd>{t.m}</dd>
                  <dt>
                    <kbd>R</kbd>
                  </dt>
                  <dd>{t.r}</dd>
                  <dt>
                    <kbd>Esc</kbd>
                  </dt>
                  <dd>{t.escape}</dd>
                </dl>
              </details>
              <button className="primary sheet-done" onClick={closePanel}>
                {t.done}
                <Icon name="arrow" />
              </button>
            </>
          )}
          {panel.type === "sparks" && (
            <>
              <div className="sparks-summary">
                <Icon name="star" />
                <strong>
                  {stars}
                  <small>/8</small>
                </strong>
                <p>{t.sparkHint}</p>
              </div>
              <div className="mission-list">
                {missions.map((done, n) => (
                  <div className={done ? "complete" : ""} key={n}>
                    <span>
                      <Icon name={done ? "check" : "star"} />
                    </span>
                    <p>{t[`mission${n}` as keyof typeof t]}</p>
                    {done && <small>{t.complete}</small>}
                  </div>
                ))}
              </div>
            </>
          )}
          {panel.type === "library" && (
            <>
              {library.length ? (
                <>
                  <p className="field-hint">
                    {library.length}/8 · {t.slots}
                  </p>
                  <div className="mix-list">
                    {library.map((entry) => (
                      <div className="saved-mix" key={entry.id}>
                        <button
                          onClick={() => void loadMix(entry)}
                          aria-label={`${t.playMix} · ${entry.name}`}
                        >
                          <span className="mix-art">
                            <Icon name="music" />
                          </span>
                          <span>
                            <strong>{entry.name}</strong>
                            <small>
                              {styleLabel(FEELS[entry.mix.style].id, lang).name}{" "}
                              · {feelFor(entry.mix).bpm} BPM
                            </small>
                          </span>
                          <Icon name="play" />
                        </button>
                        <button
                          className="text-button remove-mix"
                          onClick={() => {
                            const next = library.filter(
                              (e) => e.id !== entry.id,
                            );
                            if (platform.write("ws.library", next))
                              setLibrary(next);
                            else announce(t.saveError);
                          }}
                          aria-label={`${t.removeHint} · ${entry.name}`}
                        >
                          {t.delete}
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty-library">
                  <Icon name="folder" />
                  <h3>{t.emptyLibrary}</h3>
                  <p>{t.emptyLibraryHint}</p>
                  <button
                    className="primary"
                    onClick={() => {
                      setSaveName(`${style.name} 1`);
                      setPanel({ type: "save" });
                    }}
                  >
                    {t.save}
                    <Icon name="save" />
                  </button>
                </div>
              )}
              <p className="field-hint">{t.localOnly}</p>
            </>
          )}
          {panel.type === "save" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveMix();
              }}
              className="save-form"
            >
              <span className="save-art">
                <Icon name="music" />
              </span>
              <p>
                {style.name} · {feel.bpm} BPM ·{" "}
                {harmonyLabel(mix.harmony, lang)}
              </p>
              <label htmlFor="mix-name">{t.name}</label>
              <input
                id="mix-name"
                maxLength={40}
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
              />
              <button className="primary" type="submit">
                {t.saveAs}
                <Icon name="save" />
              </button>
            </form>
          )}
          {panel.type === "record" && result && (
            <div className="record-result">
              <span className="vinyl">
                <i />
                <Icon name="music" />
              </span>
              <h3>{t.welcome}</h3>
              <p>{t.exportHint}</p>
              <audio
                ref={resultAudio}
                muted={muted || platformMuted}
                controls
                src={result.url}
                preload="metadata"
              />
              <div className="download-buttons">
                {result.mp3Url ? (
                  <a
                    className="primary"
                    href={result.mp3Url}
                    download="wonder-sound.mp3"
                  >
                    <Icon name="download" />
                    {t.mp3}
                  </a>
                ) : (
                  <span className="encoding-label">
                    {encoding ? t.encoding : t.exportError}
                  </span>
                )}
                <a
                  className="secondary"
                  href={result.url}
                  download="wonder-sound.wav"
                >
                  <Icon name="download" />
                  {t.wav}
                </a>
              </div>
            </div>
          )}
        </Dialog>
      )}
    </div>
  );
}

import type { Engine, playStep } from "./audio";
import {
  activeEffects,
  barDuration,
  type EffectState,
  type TimedWindows,
} from "./effects";
import { IDS, type Mix } from "./session";
import type { InstrumentId, Feel } from "./music";
import { feelFor } from "./song-settings";
export type TransportCursor = { step: number; time: number; fx: string };
export type ScheduledStep = {
  current: Mix;
  f: Feel;
  step: number;
  bar: number;
  at: number;
  fx: EffectState;
  strengths: Partial<Record<InstrumentId, number>>;
};
export function scheduleTransport(
  audio: Engine,
  current: Mix,
  windows: TimedWindows,
  tr: TransportCursor,
  emit: (step: ScheduledStep) => void,
  render: typeof playStep,
) {
  const f = feelFor(current),
    duration = 60 / f.bpm / 4;
  if (tr.time < audio.ctx.currentTime - 0.2)
    tr.time = audio.ctx.currentTime + 0.03;
  while (tr.time < audio.ctx.currentTime + 0.11) {
    const step = tr.step % f.steps,
      bar = Math.floor(tr.step / f.steps),
      at = tr.time + (step % 2 ? duration * f.swing : 0);
    const fx = activeEffects(current.effects, windows, bar),
      signature = JSON.stringify([fx, f.bpm, f.steps]);
    if (signature !== tr.fx) {
      audio.setEffects(fx, f.bpm, at, barDuration(f.steps, f.bpm));
      tr.fx = signature;
    }
    const strengths: Partial<Record<InstrumentId, number>> = {};
    for (const id of IDS)
      if (current.active[id])
        strengths[id] = render(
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
    emit({ current, f, step, bar, at, fx, strengths });
    tr.time += duration;
    tr.step++;
  }
}

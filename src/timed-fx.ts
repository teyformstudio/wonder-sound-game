import { TimedFxCore } from "./studio-dsp.js";
import type { EffectState, TimedId } from "./effects";
import { timedBars } from "./effects";
import type { AudioClock } from "./audio";
import type { InstrumentId } from "./music";
const IDS = ["filter", "roll", "sweep", "freeze"] as const;
export type TimedFxUnit = {
  node: AudioNode;
  mode: "worklet" | "fallback";
  apply(next: EffectState, bpm: number, at: number, duration: number): void;
  reset(at: number): void;
  close(): void;
};
export function createTimedFx(
  ctx: AudioClock,
  lane: InstrumentId,
  worklet: boolean,
): TimedFxUnit {
  const flags: Partial<Record<TimedId, boolean>> = {};
  let send: (m: {
    effect?: string;
    enabled?: boolean;
    frame: number;
    duration?: number;
    bpm?: number;
    reset?: boolean;
  }) => void;
  let node: AudioWorkletNode | ScriptProcessorNode;
  if (worklet) {
    const n = new AudioWorkletNode(ctx, "playful-timed-fx", {
      outputChannelCount: [2],
      processorOptions: { lane },
    });
    node = n;
    send = (m) => n.port.postMessage(m);
  } else {
    const core = new TimedFxCore(ctx.sampleRate, lane),
      n = ctx.createScriptProcessor(1024, 2, 2);
    n.onaudioprocess = (e) =>
      core.process(
        [e.inputBuffer.getChannelData(0), e.inputBuffer.getChannelData(1)],
        [e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1)],
        Math.round(e.playbackTime * ctx.sampleRate),
      );
    node = n;
    send = (m) =>
      m.reset
        ? core.reset(m.frame)
        : core.schedule(m.effect!, m.enabled!, m.frame, m.duration!, m.bpm!);
  }
  return {
    node,
    mode: worklet ? "worklet" : "fallback",
    apply(next, bpm, at, duration) {
      for (const id of IDS)
        if (flags[id] !== next[id]) {
          flags[id] = next[id];
          send({
            effect: id,
            enabled: next[id],
            frame: Math.round(at * ctx.sampleRate),
            duration: Math.round(duration * timedBars(id) * ctx.sampleRate),
            bpm,
          });
        }
    },
    reset(at) {
      for (const id of IDS) flags[id] = false;
      send({ reset: true, frame: Math.round(at * ctx.sampleRate) });
    },
    close() {
      node.disconnect();
      if ("port" in node) node.port.close();
      else node.onaudioprocess = null;
    },
  };
}

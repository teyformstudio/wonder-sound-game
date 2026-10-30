import type { Engine } from "./audio";
const ROOM: Record<string, number> = {
  grandPiano: .19, feltPiano: .24, suitcaseEP: .17, wurli: .15, dxPiano: .2,
  softOrgan: .16, cloudPad: .3, airPad: .32, chorusPad: .26, futureChords: .21,
  nylonChords: .16, steelGuitar: .19, dreamBells: .27, retroPoly: .2,
  slowStrings: .3, pizzStrings: .2, choirPad: .32, analogPad: .27,
  shimmerPad: .32, organPluck: .17,
};
const states = new WeakMap<Engine, {room: GainNode; voices: Map<string, GainNode>}>();
export function backingPatchBus(e: Engine, voice: string): GainNode {
  const ctx = e.ctx;
  let state = states.get(e);
  if (!state) {
    const room = ctx.createGain(), high = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), pre = ctx.createDelay(.1), hall = ctx.createConvolver();
    high.type = "highpass"; high.frequency.value = 240;
    low.type = "lowpass"; low.frequency.value = 6500;
    pre.delayTime.value = .022;
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.2), ctx.sampleRate);
    let seed = 49157;
    for (let c = 0; c < 2; c++) {
      const data = ir.getChannelData(c); let smoothed = 0;
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        smoothed += (seed / 2147483648 - 1 - smoothed) * .24;
        data[i] = smoothed * Math.exp(-i / (ctx.sampleRate * .43)) * Math.min(1, i / (ctx.sampleRate * .014));
      }
      [.034,.061,.093].forEach((t,j)=>{ data[Math.floor((t+c*.009)*ctx.sampleRate)] += .16/(j+1); });
    }
    hall.buffer = ir;
    room.connect(high); high.connect(low); low.connect(pre); pre.connect(hall); hall.connect(e.keysBus);
    state = {room, voices: new Map()}; states.set(e, state);
  }
  const cached = state.voices.get(voice); if (cached) return cached;
  const input = ctx.createGain(), send = ctx.createGain();
  send.gain.value = ROOM[voice] ?? .22;
  input.connect(e.keysBus); input.connect(send); send.connect(state.room);
  state.voices.set(voice, input); return input;
}

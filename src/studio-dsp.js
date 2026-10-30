/** Authored beat-synchronous performance DSP. No feedback loops or render-time buffer allocation. */
export class TimedFxCore {
  constructor(rate, lane = "keys") {
    this.rate = rate;
    this.size = Math.ceil(rate * 2);
    this.head = 0;
    this.history = 0;
    this.ring = [new Float32Array(this.size), new Float32Array(this.size)];
    this.roll = [new Float32Array(rate), new Float32Array(rate)];
    this.reverse = [
      new Float32Array(Math.ceil(rate * 0.45)),
      new Float32Array(Math.ceil(rate * 0.45)),
    ];
    this.rollLen = 1;
    this.reverseLen = 1;
    this.rollReady = false;
    this.reverseReady = false;
    this.rollPos = 0;
    this.reversePos = 0;
    this.vinylLag = 0;
    this.waveState = new Float64Array(4);
    this.names = ["filter", "roll", "sweep", "freeze"];
    this.states = {};
    this.events = [];
    this.wet = { filter: 0, roll: 0, sweep: 0, freeze: 0 };
    this.depth =
      lane === "drums"
        ? [0.92, 1, 0.98, 0.84]
        : lane === "bass"
          ? [0.78, 0.72, 0.94, 0.64]
          : lane === "synth"
            ? [0.97, 0.82, 0.98, 0.88]
            : [0.97, 0.8, 0.98, 0.9];
    this.g = 0.1;
    this.k = 1;
    this.a1 = 1;
  }
  schedule(effect, enabled, frame, duration, bpm) {
    this.events = this.events.filter(
      (e) => e.effect !== effect || e.frame < frame,
    );
    this.events.push({
      effect,
      enabled,
      frame,
      end: frame + Math.max(32, duration),
      beat: (this.rate * 60) / bpm,
    });
    this.events.sort((a, b) => a.frame - b.frame);
  }
  reset(frame) {
    this.events = [{ effect: "reset", frame, enabled: false }];
  }
  read(data, pos, length) {
    pos = ((pos % length) + length) % length;
    const i = Math.floor(pos),
      f = pos - i;
    return data[i] * (1 - f) + data[(i + 1) % length] * f;
  }
  capture(effect, beat) {
    const target = effect === "roll" ? this.roll : this.reverse;
    const length = Math.min(
      target[0].length,
      Math.max(64, Math.round(beat * (effect === "roll" ? 1 : 0.5))),
    );
    let power = 0;
    for (let c = 0; c < 2; c++) {
      for (let i = 0; i < length; i++) {
        let x =
          this.ring[c][
            (((this.head - length + i) % this.size) + this.size) % this.size
          ];
        target[c][i] = x;
        power += x * x;
      }
    }
    if (effect === "roll") {
      this.rollLen = length;
      this.rollPos = 0;
      this.rollReady = power > 1e-8;
    } else {
      this.reverseLen = length;
      this.reversePos = 0;
      this.reverseReady = power > 1e-8;
    }
  }
  process(input, output, firstFrame) {
    const n = output[0].length,
      left = input[0],
      right = input[1] || left;
    for (let i = 0; i < n; i++) {
      const frame = firstFrame + i;
      while (this.events.length && this.events[0].frame <= frame) {
        const e = this.events.shift();
        if (e.effect === "reset") {
          this.states = {};
          this.history = 0;
          this.rollReady = false;
          this.reverseReady = false;
          this.ring[0].fill(0);
          this.ring[1].fill(0);
          this.waveState.fill(0);
          this.vinylLag = 0;
        } else if (e.enabled) {
          this.states[e.effect] = e;
          if (e.effect === "roll" || e.effect === "freeze")
            this.capture(e.effect, e.beat);
          if (e.effect === "sweep") this.vinylLag = 0;
        } else delete this.states[e.effect];
      }
      const busy =
        this.states.filter?.end > frame ||
        this.states.roll?.end > frame ||
        this.states.sweep?.end > frame ||
        this.states.freeze?.end > frame ||
        this.wet.filter + this.wet.roll + this.wet.sweep + this.wet.freeze >
          0.0001;
      if (!busy) {
        for (let c = 0; c < 2; c++) {
          const value = (c === 0 ? left?.[i] : right?.[i]) || 0;
          const x = Number.isFinite(value) ? value : 0;
          this.ring[c][this.head] = x;
          output[c][i] = x;
        }
        this.head = (this.head + 1) % this.size;
        this.history++;
        continue;
      }
      let pf = 0,
        pr = 0,
        ps = 0,
        beat = this.rate * 0.5;
      for (const name of this.names) {
        const e = this.states[name],
          active = e && frame < e.end;
        const phase = active
          ? Math.max(0, (frame - e.frame) / (e.end - e.frame))
          : 0;
        const target = active
          ? Math.min(1, phase / 0.012, (1 - phase) / 0.025)
          : 0;
        this.wet[name] += (Math.max(0, target) - this.wet[name]) * 0.0045;
        if (e) {
          beat = e.beat;
          if (name === "filter") pf = phase;
          if (name === "roll") pr = phase;
          if (name === "sweep") ps = phase;
        }
      }
      if (
        (frame & 127) === 0 &&
        Math.abs(left?.[i] || 0) + Math.abs(right?.[i] || 0) > 0.0001
      ) {
        if (this.wet.roll > 0.01 && !this.rollReady && this.history >= beat)
          this.capture("roll", beat);
        if (
          this.wet.freeze > 0.01 &&
          !this.reverseReady &&
          this.history >= beat * 0.5
        )
          this.capture("freeze", beat);
      }
      if ((frame & 15) === 0) {
        const travel = 0.5 - 0.5 * Math.cos(pf * Math.PI * 2);
        const cutoff = 240 * 2 ** (4.8 * (1 - travel));
        this.g = Math.tan(
          (Math.PI * Math.min(this.rate * 0.38, cutoff)) / this.rate,
        );
        this.k = 1 / 1.6;
        this.a1 = 1 / (1 + this.g * (this.g + this.k));
      }
      const rollDivision =
        pr > 0.88 ? 0.0625 : pr > 0.63 ? 0.125 : pr > 0.32 ? 0.25 : 0.5;
      const loopLen = Math.max(
        32,
        Math.min(this.rollLen, Math.round(beat * rollDivision)),
      );
      const pos = this.rollPos % loopLen;
      const seam = Math.min(
        1,
        pos / (this.rate * 0.0035),
        (loopLen - pos) / (this.rate * 0.0035),
      );
      if (
        this.wet.freeze > 0.001 &&
        this.reverseReady &&
        this.reversePos >= this.reverseLen
      )
        this.capture("freeze", beat);
      const reverseSeam = Math.min(
        1,
        this.reversePos / (this.rate * 0.006),
        (this.reverseLen - this.reversePos) / (this.rate * 0.006),
      );
      for (let c = 0; c < 2; c++) {
        const raw = c === 0 ? left?.[i] || 0 : right?.[i] || 0;
        const dry = Number.isFinite(raw) ? raw : 0;
        this.ring[c][this.head] = dry;
        let x = dry;
        if (this.wet.roll > 0.0001 && this.rollReady) {
          const loop =
            this.read(this.roll[c], pos, loopLen) * Math.max(0, seam);
          const amount = this.wet.roll * this.depth[1];
          x = x * (1 - amount) + loop * amount;
        }
        if (this.wet.freeze > 0.0001 && this.reverseReady) {
          // The legacy "freeze" control now plays fresh half-beat slices backwards.
          const held =
            this.read(
              this.reverse[c],
              this.reverseLen - 1 - this.reversePos,
              this.reverseLen,
            ) * Math.max(0, reverseSeam);
          const amount = this.wet.freeze * this.depth[3];
          x = x * (1 - amount) + held * amount;
        }
        const q = c * 2,
          v1 =
            this.a1 *
            (this.waveState[q] + this.g * (x - this.waveState[q + 1]));
        const v2 = this.waveState[q + 1] + this.g * v1;
        this.waveState[q] = 2 * v1 - this.waveState[q];
        this.waveState[q + 1] = 2 * v2 - this.waveState[q + 1];
        const wave = v1 * this.k * 1.25,
          wa = this.wet.filter * this.depth[0];
        x = x * (1 - wa) + wave * wa;
        if (this.wet.sweep > 0.0001) {
          // A continuous moving read head slows audio like a finger on vinyl.
          // The final quarter gently crossfades back to the live beat.
          const envelope = Math.min(1, ps / .08, (1 - ps) / .24);
          const amount = this.wet.sweep * this.depth[2] * Math.max(0, envelope);
          const delayed = this.read(this.ring[c], this.head - this.vinylLag, this.size);
          x = x * (1 - amount) + delayed * amount;
        }
        output[c][i] = Number.isFinite(x) ? x : 0;
      }
      if (this.states.sweep?.end > frame)
        this.vinylLag = Math.min(this.size - 4, this.vinylLag + .68 * Math.sin(Math.PI * ps) ** 2);
      this.head = (this.head + 1) % this.size;
      this.history++;
      this.rollPos++;
      this.reversePos++;
    }
  }
}

if (typeof AudioWorkletProcessor !== "undefined") {
  /* Original audio processors. No network dependencies or dynamic allocation in process(). */
  class StudioLimiter extends AudioWorkletProcessor {
    constructor() {
      super();
      this.size = 2048;
      this.mask = 2047;
      this.delay = Math.min(1024, Math.round(sampleRate * 0.005));
      this.left = new Float32Array(this.size);
      this.right = new Float32Array(this.size);
      this.peaks = new Float32Array(this.size);
      this.times = new Float64Array(this.size);
      this.head = 0;
      this.tail = 0;
      this.index = 0;
      this.gain = 1;
      this.release = 1 - Math.exp(-1 / (sampleRate * 0.09));
      this.ceiling = 0.87;
    }
    process(inputs, outputs) {
      const input = inputs[0],
        out = outputs[0];
      if (!input?.length) return true;
      const l = input[0],
        r = input[1] || l;
      for (let i = 0; i < out[0].length; i++) {
        const index = this.index++,
          slot = index & this.mask;
        let a = Number.isFinite(l[i]) ? l[i] : 0,
          b = Number.isFinite(r[i]) ? r[i] : 0;
        this.left[slot] = a;
        this.right[slot] = b;
        const peak = Math.max(Math.abs(a), Math.abs(b));
        while (
          this.tail > this.head &&
          this.peaks[(this.tail - 1) & this.mask] <= peak
        )
          this.tail--;
        this.peaks[this.tail & this.mask] = peak;
        this.times[this.tail & this.mask] = index;
        this.tail++;
        while (
          this.head < this.tail &&
          this.times[this.head & this.mask] < index - this.delay
        )
          this.head++;
        const max = this.peaks[this.head & this.mask] || 0,
          target = Math.min(1, this.ceiling / Math.max(max, 1e-8));
        this.gain =
          target < this.gain
            ? target
            : this.gain + (target - this.gain) * this.release;
        const read = (index - this.delay) & this.mask;
        out[0][i] = this.left[read] * this.gain;
        if (out[1]) out[1][i] = this.right[read] * this.gain;
      }
      return true;
    }
  }
  class MatchedDrive extends AudioWorkletProcessor {
    static get parameterDescriptors() {
      return [
        {
          name: "mix",
          defaultValue: 0,
          minValue: 0,
          maxValue: 1,
          automationRate: "k-rate",
        },
      ];
    }
    constructor() {
      super();
      this.dryPower = 1e-5;
      this.wetPower = 1e-5;
      this.comp = 0.2;
      this.alpha = 1 - Math.exp(-1 / (sampleRate * 0.035));
      this.smooth = 1 - Math.exp(-1 / (sampleRate * 0.02));
      this.attack = 1 - Math.exp(-1 / (sampleRate * 0.001));
    }
    process(inputs, outputs, parameters) {
      const dry = inputs[0],
        wet = inputs[1],
        out = outputs[0],
        mix = parameters.mix[0];
      if (!dry?.length) return true;
      for (let i = 0; i < out[0].length; i++) {
        let dp = 0,
          wp = 0;
        for (let c = 0; c < out.length; c++) {
          const d = (dry[c] || dry[0])[i] || 0,
            w = (wet[c] || wet[0] || [])[i] || 0;
          dp += d * d;
          wp += w * w;
        }
        this.dryPower += (dp / out.length - this.dryPower) * this.alpha;
        this.wetPower += (wp / out.length - this.wetPower) * this.alpha;
        const target = Math.max(
          0.025,
          Math.min(
            3,
            Math.sqrt((this.dryPower + 1e-9) / (this.wetPower + 1e-9)),
          ),
        );
        if (dp > 1e-10)
          this.comp +=
            (target - this.comp) *
            (target < this.comp ? this.attack : this.smooth);
        for (let c = 0; c < out.length; c++) {
          const d = (dry[c] || dry[0])[i] || 0,
            w = (wet[c] || wet[0] || [])[i] || 0;
          out[c][i] = d * (1 - mix) + w * this.comp * mix * 1.14;
        }
      }
      return true;
    }
  }
  registerProcessor("studio-limiter", StudioLimiter);
  registerProcessor("matched-drive", MatchedDrive);

  class PlayfulTimedFx extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.core = new TimedFxCore(sampleRate, options.processorOptions?.lane);
      this.port.onmessage = ({ data: m }) =>
        m.reset
          ? this.core.reset(m.frame)
          : this.core.schedule(m.effect, m.enabled, m.frame, m.duration, m.bpm);
    }
    process(inputs, outputs) {
      this.core.process(inputs[0] || [], outputs[0], currentFrame);
      return true;
    }
  }
  registerProcessor("playful-timed-fx", PlayfulTimedFx);
}

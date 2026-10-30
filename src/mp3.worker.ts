import { Mp3Encoder } from "@breezystack/lamejs";
self.onmessage = (
  event: MessageEvent<{ channels: Float32Array[]; sampleRate: number }>,
) => {
  try {
    const { channels, sampleRate } = event.data;
    const rate = 44100;
    const length = Math.floor((channels[0].length * rate) / sampleRate);
    const pcm = channels.map((source) => {
      const result = new Int16Array(length);
      for (let i = 0; i < length; i++) {
        const at = (i * sampleRate) / rate;
        const n = Math.floor(at),
          fraction = at - n;
        const value =
          source[n] * (1 - fraction) +
          source[Math.min(n + 1, source.length - 1)] * fraction;
        result[i] = Math.round(Math.max(-1, Math.min(1, value)) * 32767);
      }
      // Tiny end fades protect cuts made mid-note.
      const fade = Math.min(Math.floor(rate * 0.008), length / 2);
      for (let i = 0; i < fade; i++) {
        result[i] *= i / fade;
        result[length - i - 1] *= i / fade;
      }
      return result;
    });
    const encoder = new Mp3Encoder(pcm.length, rate, 192);
    const parts: ArrayBuffer[] = [];
    for (let at = 0; at < length; at += 1152) {
      const data =
        pcm.length === 2
          ? encoder.encodeBuffer(
              pcm[0].subarray(at, at + 1152),
              pcm[1].subarray(at, at + 1152),
            )
          : encoder.encodeBuffer(pcm[0].subarray(at, at + 1152));
      if (data.length) parts.push(data.slice().buffer as ArrayBuffer);
    }
    const tail = encoder.flush();
    if (tail.length) parts.push(tail.slice().buffer as ArrayBuffer);
    self.postMessage({ parts });
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};

/* ---------- export ---------- */

export async function audioBufferToMp3(
  audioBuffer: AudioBuffer,
): Promise<Blob> {
  const worker = new Worker(new URL("./mp3.worker.ts", import.meta.url), {
    type: "module",
  });
  const channels = Array.from(
    { length: Math.min(2, audioBuffer.numberOfChannels) },
    (_, i) => audioBuffer.getChannelData(i).slice(),
  );
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      worker.terminate();
      reject(new Error("Encoding timeout"));
    }, 30000);
    const done = () => {
      window.clearTimeout(timeout);
      worker.terminate();
    };
    worker.onmessage = (event) => {
      done();
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(new Blob(event.data.parts, { type: "audio/mpeg" }));
    };
    worker.onerror = (event) => {
      done();
      reject(new Error(event.message));
    };
    worker.postMessage(
      { channels, sampleRate: audioBuffer.sampleRate },
      channels.map((c) => c.buffer),
    );
  });
}
export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels);
  const data = new ArrayBuffer(44 + buffer.length * channels * 2);
  const view = new DataView(data);
  const word = (s: string, o: number) =>
    [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  word("RIFF", 0);
  view.setUint32(4, data.byteLength - 8, true);
  word("WAVEfmt ", 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  word("data", 36);
  view.setUint32(40, buffer.length * channels * 2, true);
  const planes = Array.from({ length: channels }, (_, c) =>
    buffer.getChannelData(c),
  );
  for (let i = 0; i < buffer.length; i++)
    for (let c = 0; c < channels; c++)
      view.setInt16(
        44 + (i * channels + c) * 2,
        Math.max(-1, Math.min(1, planes[c][i])) * 32767,
        true,
      );
  return new Blob([data], { type: "audio/wav" });
}

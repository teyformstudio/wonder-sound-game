import { audioBufferToWav } from "./audio-encoding";
import type { AudioClock } from "./audio";
export type Recording = {
  url: string;
  wav: Blob;
  buffer: AudioBuffer;
  mp3: Blob | null;
  mp3Url: string | null;
};
export function releaseRecording(take: Recording | null) {
  if (!take) return;
  URL.revokeObjectURL(take.url);
  if (take.mp3Url) URL.revokeObjectURL(take.mp3Url);
}
export async function decodeRecording(
  ctx: AudioClock,
  raw: Blob,
): Promise<Recording> {
  if (!raw.size) throw Error("Empty recording");
  const buffer = await ctx.decodeAudioData(await raw.arrayBuffer()),
    wav = audioBufferToWav(buffer);
  return {
    url: URL.createObjectURL(wav),
    buffer,
    wav,
    mp3: null,
    mp3Url: null,
  };
}
export function createInternalRecorder(
  stream: MediaStream,
  onTake: (raw: Blob) => void,
  onError: () => void,
) {
  const mime = [
    "audio/webm;codecs=opus",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ].find((m) => MediaRecorder.isTypeSupported(m));
  const recorder = new MediaRecorder(
      stream,
      mime ? { mimeType: mime } : undefined,
    ),
    chunks: Blob[] = [];
  let failed = false;
  recorder.ondataavailable = (e) => {
    if (e.data.size && !failed) chunks.push(e.data);
  };
  recorder.onerror = () => {
    if (failed) return;
    failed = true;
    chunks.length = 0;
    try {
      if (recorder.state !== "inactive") recorder.stop();
    } catch {}
    onError();
  };
  recorder.onstop = () => {
    if (!failed) onTake(new Blob(chunks, { type: recorder.mimeType }));
    chunks.length = 0;
  };
  return recorder;
}

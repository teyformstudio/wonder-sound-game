export class TimedFxCore {
  constructor(rate: number, lane?: string);
  schedule(
    effect: string,
    enabled: boolean,
    frame: number,
    duration: number,
    bpm: number,
  ): void;
  reset(frame: number): void;
  process(
    input: Float32Array[],
    output: Float32Array[],
    firstFrame: number,
  ): void;
}

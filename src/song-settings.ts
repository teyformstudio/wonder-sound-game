import { FEELS, type Feel } from "./music";
import type { Mix } from "./session";
export const TEMPOS = [0.85, 1, 1.18];
export const feelFor = (m: Mix): Feel => ({
  ...FEELS[m.style],
  bpm: Math.round(FEELS[m.style].bpm * TEMPOS[m.tempo]),
});

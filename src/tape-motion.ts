/** Convert an input-note time to the time it is heard through the tape brake.
 * The audio delay uses delay(t)=t²/(2D), so read(t)=t-t²/(2D).
 */
export function tapeOutputTime(
  sourceTime: number,
  stop: { at: number; duration: number } | null,
): number {
  if (!stop || sourceTime <= stop.at) return sourceTime;
  const delta = sourceTime - stop.at;
  if (delta > stop.duration / 2) return Infinity;
  return (
    stop.at +
    stop.duration *
      (1 - Math.sqrt(Math.max(0, 1 - (2 * delta) / stop.duration)))
  );
}

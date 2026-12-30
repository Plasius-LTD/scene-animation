/** Resolve a uniform discrete clip in caller-supplied time units. No interpolation. */
export function resolveDiscreteSample(
  elapsed: number,
  duration: number,
  count: number,
  mode: "loop" | "hold" = "loop",
): number {
  if (
    !Number.isFinite(elapsed) ||
    elapsed < 0 ||
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 65536 ||
    (mode !== "loop" && mode !== "hold")
  ) {
    throw new RangeError("Invalid discrete animation clock or sample range");
  }
  if (mode === "hold" && elapsed >= duration) return count - 1;
  const local = elapsed % duration;
  if (local === 0) return 0;
  const scaled = local * count;
  const position = Number.isFinite(scaled)
    ? scaled / duration
    : (local / duration) * count;
  return Math.min(count - 1, Math.floor(position));
}

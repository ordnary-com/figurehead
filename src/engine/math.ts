// Small sums the engine shares.

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Keeps a number from 0 to 1. */
export const clamp01 = (value: number) => clamp(value, 0, 1);
/** The number `t` of the way from `a` to `b`. */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Slow in and slow out, for `t` from 0 to 1. */
export const ease = (t: number) => t * t * (3 - 2 * t);
/** GLSL's smoothstep: 0 up to `from`, 1 past `to`, eased between. */
export const smoothstep = (from: number, to: number, value: number) => ease(clamp01((value - from) / (to - from)));

/** One step of a damped spring. A damping of 1 settles without running past, less than 1 rings. Returns the new value and speed. */
export function springStep(value: number, speed: number, target: number, hz: number, damping: number, dt: number) {
  const w = 2 * Math.PI * hz;
  const next = speed + (w * w * (target - value) - 2 * damping * w * speed) * dt;
  return [value + next * dt, next] as const;
}

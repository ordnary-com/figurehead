// How one feeling becomes another. The figure never jumps between them. Every
// number eases to the chosen feeling's, so two feelings in a row pass through
// shapes in between.
import { turned, type Feeling } from "./presets.ts";

/** A copy that can be eased towards other feelings. */
export function copyFeeling(from: Feeling): Feeling {
  return { ...from, ramp: [...from.ramp], body: [...from.body] };
}

/** Writes every number and colour of `from` into `out`. */
export function copyInto(from: Feeling, out: Feeling): Feeling {
  for (const key of Object.keys(from) as (keyof Feeling)[]) {
    const value = from[key];
    if (typeof value === "number") (out[key] as number) = value;
    else {
      const list = out[key] as number[];
      for (let i = 0; i < value.length; i++) list[i] = value[i];
    }
  }
  return out;
}

/**
 * The shapes of the head, shoulders and eyes. In an eased change the head's and
 * shoulders' run a little past the new shape and settle back, as something
 * poured does. The rest ease without running past.
 */
const LOOSE: (keyof Feeling)[] = ["headWide", "headTall", "shoulders", "chin", "sag", "lift", "nod", "roll", "lean", "eyeWide", "eyeTall", "eyeTilt", "eyeSize", "uneven", "lidTop", "lidTopLean", "lidBottom", "lidBottomLean"];
/** Each feeling and each activity layer has its own spring velocities. */
type Fields = Partial<Omit<Feeling, "ramp" | "body">>;
const SPEEDS = new WeakMap<Fields, Fields>();

/** The feeling's numbers that are colours. */
const COLOURS = ["ramp", "body"] as const;

/** The eyes' numbers. In an eased change they set off first. */
const EYES: ReadonlySet<keyof Feeling> = new Set(["eyeWide", "eyeTall", "eyeTilt", "eyeSize", "uneven", "lidTop", "lidTopLean", "lidBottom", "lidBottomLean", "gazeX", "gazeY"]);
/** How fast each colour is moving in an eased change. */
const COLOUR_SPEEDS = new WeakMap<Feeling, Record<(typeof COLOURS)[number], number[]>>();
/**
 * An eased change of feeling. Every number starts from rest, speeds up and slows into its place: slow in and slow out
 * (Thomas and Johnston). The parts overlap. The eyes go first and are there in two thirds of the time, the shapes of the
 * head and shoulders follow and run a little past, and the colours come last and take a quarter longer.
 */
export const EASED = {
  /** A spring that does not run past is within a twentieth of its place this many of its own time units after it sets off. */
  settle: 4.74,
  /** How many times as fast the eyes, the shapes and the colours go as the rest. */
  eyes: 1.5,
  shapes: 1.15,
  colours: 0.8,
  /** Under 1. The shapes run past by about a twentieth and come back. */
  shapeDamping: 0.7,
  /** The seconds a change takes when the call does not say, and the shortest and longest a call may ask for. */
  over: 0.7,
  least: 0.2,
  most: 2,
} as const;

/** Moves a number on a spring for `dt` seconds in `steps` equal steps. Returns its place and speed. */
function sprung(value: number, speed: number, target: number, w: number, damping: number, dt: number, steps: number) {
  const step = dt / steps;
  for (let i = 0; i < steps; i++) {
    // The damping is taken at the end of the step. Taken at the start, a fast spring shakes.
    speed = (speed + w * w * (target - value) * step) / (1 + 2 * damping * w * step);
    value += speed * step;
  }
  return [value, speed] as const;
}

/** Move a set of fields from its current position and velocity. */
export function easeNumbers(now: Fields, to: Fields, dt: number, over: number) {
  if (dt <= 0) return;
  const base = EASED.settle / Math.max(0.05, over);
  let speeds = SPEEDS.get(now);
  if (!speeds) SPEEDS.set(now, (speeds = {}));
  const steps = Math.max(1, Math.ceil(dt * 240));
  for (const key of Object.keys(to) as (keyof Fields)[]) {
    const target = to[key];
    const current = now[key];
    if (typeof target !== "number" || current === undefined || (current === target && !speeds[key])) continue;
    const shape = LOOSE.includes(key) && !EYES.has(key);
    const w = base * (EYES.has(key) ? EASED.eyes : shape ? EASED.shapes : 1);
    const [value, speed] = sprung(current, speeds[key] ?? 0, target, w, shape ? EASED.shapeDamping : 1, dt, steps);
    now[key] = value;
    speeds[key] = speed;
  }
}

/** Moves every number and colour towards the new feeling, starting at the current velocity. */
export function feelEased(now: Feeling, to: Feeling, dt: number, over: number) {
  if (dt <= 0) return;
  easeNumbers(now, to, dt, over);
  const base = EASED.settle / Math.max(0.05, over);
  const steps = Math.max(1, Math.ceil(dt * 240));
  let colours = COLOUR_SPEEDS.get(now);
  if (!colours) COLOUR_SPEEDS.set(now, (colours = { ramp: [], body: [] }));
  for (const key of COLOURS) {
    const list = now[key];
    const target = to[key];
    for (let i = 0; i < target.length; i++) {
      const [value, speed] = sprung(list[i], colours[key][i] ?? 0, target[i], base * EASED.colours, 1, dt, steps);
      list[i] = value;
      colours[key][i] = speed;
    }
  }
}

/** A still goes straight to the target and leaves no motion for the next frame. */
export function settleFeeling(now: Feeling, to: Feeling) {
  copyInto(to, now);
  SPEEDS.delete(now);
  COLOUR_SPEEDS.delete(now);
}

export function settleNumbers(now: Fields, to: Fields) {
  Object.assign(now, to);
  SPEEDS.delete(now);
}

/**
 * The colours as they are at this moment. A held feeling's gradient is never
 * still: each colour swings a little way round the colour wheel at its own beat.
 * `turn` is degrees every colour is turned by as well.
 */
export function drifting(colours: number[], clock: number, swing: number, out: number[], turn = 0) {
  for (let i = 0; i < colours.length; i += 3) {
    const n = i / 3;
    const angle = turn + swing * (Math.sin(clock * 0.47 + n * 1.3) + 0.6 * Math.sin(clock * 0.83 + n * 2.9));
    const [r, g, b] = turned([colours[i], colours[i + 1], colours[i + 2]], angle);
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
  }
  return out;
}

// The bodies. A body is data: 512 half-widths from its base to its top, the
// heights they run between, and the width of its neck. No React, no DOM.
import { curve } from "./curve.ts";
import { SAMPLES } from "./heads.ts";

export type Body = {
  name: string;
  /** Half-widths at 512 even heights from the base to the top, in units. */
  widths: readonly number[];
  /** The heights the widths run between, in units from the body's own top. */
  top: number;
  base: number;
  /** Half-width of the neck. The body starts this wide at its top, and the neck carries on up into the head at this width. */
  neck: number;
  /** The widest half-width. */
  widest: number;
};

/** How far below its top a body's widths run, in units. The bust has faded out well above this. */
const SPAN = 0.7;

/**
 * A body from a few points: depth below its top, then half-width there. The first point is the neck.
 * `set` changes it from its points: a neck of another width, and the shoulders' width as a share of the drawn one.
 */
function body(name: string, points: readonly (readonly [number, number])[], set: { neck?: number; shoulders?: number } = {}): Body {
  const at = curve(points);
  const widths: number[] = [];
  for (let i = 0; i < SAMPLES; i++) widths.push(at(SPAN * (1 - i / (SAMPLES - 1))));
  // The curve is pulled towards its points and passes near them. Its own width at the top is not the first point's.
  const drawn = widths[SAMPLES - 1];
  const drawnWidest = Math.max(...widths);
  const neck = set.neck ?? points[0][1];
  for (let i = 0; i < SAMPLES; i++) {
    // The neck takes its new width and the shoulders keep theirs. What lies between moves by its share.
    const moved = widths[i] + (neck - drawn) * (1 - Math.min(1, Math.max(0, (widths[i] - drawn) / (drawnWidest - drawn))));
    // The shoulders widen or narrow from the neck outwards, as a feeling's shoulders do.
    widths[i] = neck + (moved - neck) * (set.shoulders ?? 1);
  }
  return { name, widths, top: 0, base: -SPAN, neck, widest: Math.max(...widths) };
}

// Each body starts with a narrow neck and widens below it. A neck has to be narrow to end inside the head.
// Mountain's shoulders are 0.9 of the width its points draw. Column's neck is 0.045 where its points draw 0.06, and Square's is 0.047 where they draw 0.05.
export const BODIES = {
  mountain: body("Mountain", [[0, 0.058], [0.025, 0.066], [0.07, 0.24], [0.14, 0.335], [0.3, 0.385], [0.7, 0.4]], { shoulders: 0.9 }),
  column: body("Column", [[0, 0.06], [0.03, 0.13], [0.08, 0.165], [0.2, 0.175], [0.7, 0.18]], { neck: 0.045 }),
  square: body("Square", [[0, 0.05], [0.03, 0.05], [0.05, 0.085], [0.085, 0.29], [0.125, 0.338], [0.3, 0.35], [0.7, 0.35]], { neck: 0.047 }),
  longneck: body("Long neck", [[0, 0.03], [0.1, 0.032], [0.16, 0.06], [0.26, 0.16], [0.45, 0.22], [0.7, 0.25]]),
  slight: body("Slight", [[0, 0.04], [0.04, 0.1], [0.12, 0.15], [0.6, 0.19]]),
  shrug: body("Shrug", [[0, 0.055], [0.02, 0.062], [0.05, 0.2], [0.09, 0.238], [0.16, 0.25], [0.7, 0.26]]),
  taper: body("Taper", [[0, 0.035], [0.05, 0.045], [0.1, 0.11], [0.2, 0.14], [0.45, 0.17], [0.7, 0.2]]),
  cloak: body("Cloak", [[0, 0.045], [0.05, 0.07], [0.12, 0.15], [0.25, 0.25], [0.45, 0.35], [0.7, 0.42]]),
  barrel: body("Barrel", [[0, 0.05], [0.025, 0.1], [0.07, 0.21], [0.15, 0.27], [0.24, 0.26], [0.36, 0.19], [0.7, 0.12]], { neck: 0.045 }),
  vase: body("Vase", [[0, 0.045], [0.03, 0.12], [0.07, 0.21], [0.12, 0.21], [0.2, 0.11], [0.28, 0.1], [0.4, 0.17], [0.7, 0.24]], { neck: 0.042 }),
  peg: body("Peg", [[0, 0.045], [0.02, 0.07], [0.05, 0.105], [0.1, 0.112], [0.7, 0.112]], { neck: 0.042 }),
  collar: body("Collar", [[0, 0.045], [0.015, 0.1], [0.035, 0.16], [0.055, 0.15], [0.08, 0.075], [0.12, 0.11], [0.18, 0.21], [0.35, 0.25], [0.7, 0.26]], { neck: 0.042 }),
  boulder: body("Boulder", [[0, 0.05], [0.02, 0.09], [0.05, 0.23], [0.1, 0.33], [0.2, 0.38], [0.32, 0.36], [0.7, 0.28]], { neck: 0.045 }),
} as const satisfies Record<string, Body>;

export type BodyName = keyof typeof BODIES;
export const BODY_NAMES = Object.keys(BODIES) as BodyName[];

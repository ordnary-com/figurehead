import type { Figure } from "../character/figures.ts";
import { SPROUT_HEAD, SPROUTS_FULL } from "../config.ts";
import type { Feeling } from "../feelings/presets.ts";
import { smoothstep } from "../math.ts";
import type { Size } from "../types.ts";

type Portrait = {
  amount: number;
  radius: number;
  feel: Feeling;
  spikiness: number;
};

/** CSS pixels per figure unit and the head's height above the centre in figure units. */
export function faceFrame(size: Size, figure: Figure, { amount, radius, feel, spikiness }: Portrait) {
  // Keep a fixed scale through turns. Only change it as the head rounds into the ball.
  const half = Math.max(figure.wide, figure.half);
  const shape = smoothstep(0.48, 0.9, amount);
  const reach = half / 0.73;
  const frame = reach + (radius / 0.66 - reach) * shape;
  // Frame the tallest flicker throughout a feeling. A wide row needs more room on a turn.
  const length = feel.sproutTall * Math.sqrt(figure.wide * figure.half) / SPROUT_HEAD;
  const crown = figure.half * feel.headTall + 2 * length + (0.2 + 0.12 * feel.sproutUp) * half;
  const out = smoothstep(0.2, 0.8, feel.sprout) * Math.min(1, spikiness / SPROUTS_FULL) * (1 - smoothstep(0, 0.3, amount));
  const extra = Math.max(0, crown - reach) * out;
  return { unit: Math.min(size.width, size.height) / (2 * (frame + 0.6 * extra)), lift: -0.4 * extra };
}

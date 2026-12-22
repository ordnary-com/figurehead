// Checks what an app passes in. Every wrong value throws an error that says what is wrong.
import { BODIES, type BodyName } from "../character/bodies.ts";
import { allowed, FIGURES, type FigureName, type Pair } from "../character/figures.ts";
import { HEADS, type HeadName } from "../character/heads.ts";
import { PAD_POINTS } from "../feelings/affect-space.ts";
import type { FeelingName } from "../feelings/presets.ts";
import { ACCENT_NAMES, type AccentAsk, type AccentName } from "../motion/accent-library.ts";
import type { Pad } from "../types.ts";
import { ACTIVITY_NAMES } from "./activities.ts";
import type { AccentSettings, Form, Preset } from "./types.ts";

/** The head and body a character asks for. A part left out comes from the figure, then from `now`. Throws when a part is missing, a name is unknown or the pair is not allowed. */
export function pairFor(asked: { figure?: FigureName; head?: HeadName; body?: BodyName }, now?: Pair): Pair {
  if (asked.figure !== undefined && !(asked.figure in FIGURES)) throw new Error(`figurehead: no figure named "${asked.figure}"`);
  const named = asked.figure === undefined ? undefined : FIGURES[asked.figure];
  const head = asked.head ?? named?.head ?? now?.head;
  const body = asked.body ?? named?.body ?? now?.body;
  if (head === undefined || body === undefined) throw new Error("figurehead: createFigurehead needs a figure, or a head and a body");
  if (!(head in HEADS)) throw new Error(`figurehead: no head named "${head}"`);
  if (!(body in BODIES)) throw new Error(`figurehead: no body named "${body}"`);
  if (!allowed(head, body)) throw new Error(`figurehead: ${clash(head, body)}`);
  return { head, body };
}

const clash = (head: string, body: string) => `the ${head} head cannot sit on the ${body} body: its neck is too wide to end inside that head`;
export const own = (table: object, name: unknown): boolean => typeof name === "string" && Object.prototype.hasOwnProperty.call(table, name);
export const shown = (value: unknown) => (typeof value === "string" ? `"${value}"` : String(value));

/** What `load` takes as an object: a preset's parts, and the parts only a whole state has. */
export type Loadable = Omit<Preset, "feeling"> & { feeling?: FeelingName | Pad | (Pad & { until: number | null }) | null; restingMood?: FeelingName | Pad; form?: Form };
const PARTS = ["feeling", "hold", "activity", "spikiness", "figure", "head", "body", "restingMood", "form"];

/** Throws when a preset or a state cannot be loaded. `where` names it in the error. A head or a body given alone is checked against the other part when it is loaded. */
export function check(asked: unknown, where: string): asserts asked is Loadable {
  if (asked === null || typeof asked !== "object" || Array.isArray(asked)) throw new Error(`figurehead: ${where} must be an object`);
  const wrong = (problem: string) => new Error(`figurehead: in ${where}, ${problem}`);
  const given = asked as Record<string, unknown>;
  for (const part of Object.keys(given)) if (!PARTS.includes(part)) throw wrong(`there is no part named "${part}"`);
  const feeling = (part: string, value: unknown) => {
    if (typeof value === "string") {
      if (!own(PAD_POINTS, value)) throw wrong(`no feeling named "${value}"`);
      return;
    }
    const point = value as Record<string, unknown> | null;
    const numbers = point !== null && typeof point === "object" && [point.pleasure, point.arousal, point.dominance].every((axis) => typeof axis === "number" && Number.isFinite(axis));
    if (!numbers) throw wrong(`${part} must be a feeling's name or a point in pleasure, arousal and dominance`);
    if (point.until !== undefined && point.until !== null && !(typeof point.until === "number" && Number.isFinite(point.until))) throw wrong(`${part}.until is ${shown(point.until)}. It must be a time in milliseconds or null`);
  };
  if (given.feeling !== undefined && given.feeling !== null) feeling("feeling", given.feeling);
  if (given.restingMood !== undefined) feeling("restingMood", given.restingMood);
  const { hold, activity, spikiness, form, figure, head, body } = given;
  if (hold !== undefined) {
    if (!(typeof hold === "number" && Number.isFinite(hold) && hold >= 0)) throw wrong(`hold is ${shown(hold)}. It must be a number of seconds, 0 or more`);
    if (given.feeling === undefined || given.feeling === null) throw wrong("hold needs a feeling to hold");
  }
  if (activity !== undefined && !(ACTIVITY_NAMES as readonly unknown[]).includes(activity)) throw wrong(`no activity named ${shown(activity)}`);
  if (spikiness !== undefined && !(typeof spikiness === "number" && Number.isFinite(spikiness))) throw wrong(`spikiness is ${shown(spikiness)}. It must be a number`);
  if (form !== undefined && form !== "figure" && form !== "ball") throw wrong(`no form named ${shown(form)}`);
  if (figure !== undefined && !own(FIGURES, figure)) throw wrong(`no figure named ${shown(figure)}`);
  if (head !== undefined && !own(HEADS, head)) throw wrong(`no head named ${shown(head)}`);
  if (body !== undefined && !own(BODIES, body)) throw wrong(`no body named ${shown(body)}`);
  const named = figure === undefined ? undefined : FIGURES[figure as FigureName];
  const pair = { head: (head ?? named?.head) as HeadName | undefined, body: (body ?? named?.body) as BodyName | undefined };
  if (pair.head !== undefined && pair.body !== undefined && !allowed(pair.head, pair.body)) throw wrong(clash(pair.head, pair.body));
}

/** The largest an accent's `size` may be. */
const SIZE_MOST = 3;
/** The longest an accent's `lead` may be, in seconds. */
const LEAD_MOST = 2;
const SETTINGS = ["size", "speed", "side", "lead"];

/** What a call to `accent` asks for. Throws for an unknown accent or a wrong setting. */
export function accentAskFrom(kind?: AccentName, settings?: AccentSettings): AccentAsk {
  if (kind !== undefined && !(ACCENT_NAMES as readonly unknown[]).includes(kind)) throw new Error(`figurehead: no accent named ${shown(kind)}. The accents are ${ACCENT_NAMES.join(", ")}`);
  const wrong = (problem: string) => new Error(`figurehead: in accent(), ${problem}`);
  if (settings !== undefined && (settings === null || typeof settings !== "object" || Array.isArray(settings))) throw wrong("the settings must be an object with any of size, speed, side and lead");
  const given = (settings ?? {}) as Record<string, unknown>;
  for (const part of Object.keys(given)) if (!SETTINGS.includes(part)) throw wrong(`there is no setting named "${part}". The settings are size, speed, side and lead`);
  const { size, speed, side, lead } = given;
  if (size !== undefined && !(typeof size === "number" && Number.isFinite(size) && size >= 0)) throw wrong(`size is ${shown(size)}. It must be a number, 0 or more`);
  if (speed !== undefined && !(typeof speed === "number" && Number.isFinite(speed) && speed > 0)) throw wrong(`speed is ${shown(speed)}. It must be a number above 0`);
  if (side !== undefined && side !== "left" && side !== "right") throw wrong(`side is ${shown(side)}. It must be "left" or "right"`);
  if (lead !== undefined && !(typeof lead === "number" && Number.isFinite(lead) && lead >= 0)) throw wrong(`lead is ${shown(lead)}. It must be a number of seconds, 0 or more`);
  const ask: AccentAsk = { which: kind ?? "any", options: {} };
  if (size !== undefined) ask.options.size = Math.min(SIZE_MOST, size);
  if (speed !== undefined) ask.options.speed = speed;
  if (side !== undefined) ask.options.side = side === "left" ? -1 : 1;
  if (lead !== undefined) ask.lead = Math.min(LEAD_MOST, lead);
  return ask;
}

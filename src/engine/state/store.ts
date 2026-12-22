// Makes a figurehead: its state as one plain JSON object, and the calls that change it.
// Three channels. The resting mood holds. A feeling plays over it and can
// return to it. Activity is what it is doing, apart from how it feels.
// An accent, the voice's loudness and the length of a change of feeling are
// kept beside the state. They last one move or change many times a second.
import { SPIKINESS, WORK_WAIT } from "../config.ts";
import { padFor } from "../feelings/affect-space.ts";
import { EASED } from "../feelings/easing.ts";
import { feelingsWith } from "../feelings/palette.ts";
import type { Feeling, FeelingName } from "../feelings/presets.ts";
import { clamp01 } from "../math.ts";
import { canAccent, type AccentAsk } from "../motion/accent-library.ts";
import type { Pad } from "../types.ts";
import type { Activity } from "./activities.ts";
import type { FigureheadOptions, FigureheadState, FigureheadStore } from "./types.ts";
import { accentAskFrom, check, own, pairFor, shown, type Loadable } from "./validation.ts";

/**
 * What the render loop reads about a figurehead that is not in its state. `live` is what lasts one move or changes many times
 * a second: the voice's loudness or null, the seconds the change of feeling under way takes, and who is told of each accent asked for.
 */
export type Made = {
  followPointer: boolean;
  feelings: Record<FeelingName, Feeling>;
  live: {
    voice: number | null;
    over: number;
    settleAt: number | null;
    turn: number;
    asked: Set<(ask: AccentAsk) => void>;
  };
};
const MADE = new WeakMap<object, Made>();
/** How a figurehead was made. Undefined for a plain object with a state. */
export const madeOf = (figurehead: object): Made | undefined => MADE.get(figurehead);

/** The resting mood as a point. Neutral when it is left out. */
function restingFor(mood: FeelingName | Pad | undefined): Pad {
  return padFor(mood ?? "neutral");
}

export function createFigurehead<Name extends string = never>(options: FigureheadOptions<Name>): FigureheadStore<Name> {
  // A call from plain JavaScript can leave the options out.
  const pair = pairFor(options ?? {});
  const balls = options.ballWhileWorking ?? true;
  const feelings = feelingsWith(options.colours);
  const presets: Record<string, Loadable> = {};
  if (options.presets !== undefined) {
    if (options.presets === null || typeof options.presets !== "object" || Array.isArray(options.presets)) throw new Error("figurehead: presets must be an object of presets by name");
    for (const [name, preset] of Object.entries(options.presets)) {
      check(preset, `preset "${name}"`);
      presets[name] = { ...preset };
    }
  }
  let state: FigureheadState = {
    head: pair.head,
    body: pair.body,
    restingMood: restingFor(options?.restingMood),
    feeling: null,
    activity: "idle",
    form: "figure",
    spikiness: clamp01(options.spikiness ?? SPIKINESS),
  };
  const listeners = new Set<() => void>();
  let returning: ReturnType<typeof setTimeout> | null = null;
  const live: Made["live"] = { voice: null, over: EASED.over, settleAt: null, turn: 0, asked: new Set() };

  /** Makes a change. `over` is the seconds a change of feeling takes from here on. */
  const change = (next: Partial<FigureheadState>, over: number = EASED.over, settleMotion = false) => {
    // Track even a brief interruption between frames. Each canvas discards the previous turn's accents.
    if (next.activity !== undefined && next.activity !== state.activity) {
      live.voice = null;
      live.turn++;
    }
    // A resting mood only changes the visible feeling when nothing is playing over it.
    if (next.feeling !== undefined || (next.restingMood !== undefined && state.feeling === null)) {
      live.over = over;
      // A second view mounted later joins the same part of the gesture.
      live.settleAt = settleMotion && next.feeling ? Date.now() + over * 1000 : null;
    }
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };
  let gathering: ReturnType<typeof setTimeout> | null = null;
  /** The change that sets an activity. It books the ball for working, and leaving working brings the figure back. */
  const acting = (activity: Activity): Partial<FigureheadState> => {
    if (gathering) clearTimeout(gathering);
    gathering = null;
    if (!balls) return { activity };
    if (activity === "working") {
      // The ball comes after a wait. A quick tool call would begin the melt and reverse it.
      if (state.form !== "ball") {
        gathering = setTimeout(() => {
          gathering = null;
          change({ form: "ball" });
        }, WORK_WAIT * 1000);
      }
      return { activity };
    }
    return { activity, form: state.activity === "working" ? "figure" : state.form };
  };
  const act = (activity: Activity) => {
    // A call that changes nothing is dropped. A stream can call `speak()` on every word, and the wait before the ball keeps running.
    if (activity !== state.activity) change(acting(activity));
  };
  /** The change that plays a feeling until a time, or for good when `until` is null. It books the return to the resting mood. A null feeling returns at once. */
  const playing = (feeling: FeelingName | Pad | null, until: number | null): Partial<FigureheadState> => {
    if (returning) clearTimeout(returning);
    returning = null;
    if (feeling === null) return { feeling: null };
    if (until !== null) {
      returning = setTimeout(() => {
        returning = null;
        change({ feeling: null });
      }, Math.max(0, until - Date.now()));
    }
    return { feeling: { ...padFor(feeling), until } };
  };

  const figurehead: FigureheadStore<Name> = {
    get state() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    feel(feeling, held) {
      const { hold, over, settleMotion } = held ?? {};
      if (over !== undefined && !(typeof over === "number" && Number.isFinite(over))) throw new Error(`figurehead: in feel(), over is ${shown(over)}. It must be a number of seconds`);
      if (settleMotion !== undefined && typeof settleMotion !== "boolean") throw new Error("figurehead: in feel(), settleMotion must be true or false");
      const duration = over === undefined ? EASED.over : Math.min(EASED.most, Math.max(EASED.least, over));
      change(playing(feeling, hold === undefined ? null : Date.now() + hold * 1000), duration, settleMotion);
    },
    setRestingMood(mood) {
      change({ restingMood: padFor(mood) });
    },
    idle: () => act("idle"),
    listen: () => act("listening"),
    think: () => act("thinking"),
    speak: () => act("speaking"),
    work: () => act("working"),
    accent(kind, settings) {
      const ask = accentAskFrom(kind, settings);
      if (state.form !== "figure" || !canAccent(state.activity, kind)) return;
      for (const told of live.asked) told(ask);
    },
    voice(level) {
      if (level !== null && !(typeof level === "number" && Number.isFinite(level))) throw new Error(`figurehead: voice() was given ${shown(level)}. It takes a number from 0 to 1, or null`);
      live.voice = level === null ? null : clamp01(level);
    },
    form(form) {
      if (gathering) clearTimeout(gathering);
      gathering = null;
      change({ form });
    },
    character(character) {
      const { head, body } = pairFor(character, state);
      change({ head, body });
    },
    setSpikiness(spikiness) {
      change({ spikiness: clamp01(spikiness) });
    },
    load(preset) {
      let asked: Loadable;
      if (typeof preset === "string") {
        if (!own(presets, preset)) throw new Error(`figurehead: no preset named "${preset}"`);
        asked = presets[preset];
      } else {
        check(preset, "load()");
        asked = preset;
      }
      // A pair that is not allowed throws here, before anything changes.
      const next: Partial<FigureheadState> = pairFor(asked, state);
      if (asked.restingMood !== undefined) next.restingMood = padFor(asked.restingMood);
      if (asked.spikiness !== undefined) next.spikiness = clamp01(asked.spikiness);
      if (asked.feeling !== undefined) {
        const saved = asked.feeling !== null && typeof asked.feeling === "object" && "until" in asked.feeling ? (asked.feeling.until ?? null) : null;
        const until = asked.hold !== undefined ? Date.now() + asked.hold * 1000 : saved;
        // A saved feeling whose time has passed has returned to the resting mood.
        Object.assign(next, playing(until !== null && until <= Date.now() && asked.hold === undefined ? null : asked.feeling, until));
      }
      if (asked.form !== undefined) {
        // A form given is set as it is, as `form()` sets it, and no ball is booked.
        if (gathering) clearTimeout(gathering);
        gathering = null;
        next.form = asked.form;
        if (asked.activity !== undefined) next.activity = asked.activity;
      } else if (asked.activity !== undefined && asked.activity !== state.activity) Object.assign(next, acting(asked.activity));
      change(next);
    },
  };
  MADE.set(figurehead, { followPointer: options.followPointer ?? true, feelings, live });
  return figurehead;
}

// The shapes of a figurehead: its state, its options and its calls.
import type { BodyName } from "../character/bodies.ts";
import type { Character, FigureName } from "../character/figures.ts";
import type { HeadName } from "../character/heads.ts";
import type { Colours } from "../feelings/palette.ts";
import type { FeelingName } from "../feelings/presets.ts";
import type { AccentName } from "../motion/accent-library.ts";
import type { Pad } from "../types.ts";
import type { Activity } from "./activities.ts";

export type Form = "figure" | "ball";

/** Everything about a figurehead, as JSON. It can cross a websocket or sit in a database. */
export type FigureheadState = {
  head: HeadName;
  body: BodyName;
  /** The feeling it rests in and returns to after a held feeling. */
  restingMood: Pad;
  /** The feeling playing over the resting mood, or null. `until` is when it returns to the resting mood, in milliseconds since 1970, or null to stay. */
  feeling: (Pad & { until: number | null }) | null;
  activity: Activity;
  form: Form;
  /** How tall the spikes stand on the figure and on the ball, 0 to 1. */
  spikiness: number;
};

/** A set of changes made as one. A part left out stays as it is. */
export type Preset = {
  /** The feeling to play over the resting mood: a name or a point. */
  feeling?: FeelingName | Pad;
  /** Seconds the feeling plays before it returns to the resting mood. It needs a feeling. */
  hold?: number;
  activity?: Activity;
  /** How tall the spikes stand, 0 to 1. */
  spikiness?: number;
  figure?: FigureName;
  head?: HeadName;
  body?: BodyName;
};

/** A figure, a head and a body, or a figure with `head` or `body` replacing that part of it. `Name` is the names of its presets. */
export type FigureheadOptions<Name extends string = never> = Character & {
  /** The feeling it rests in and returns to after a held feeling: a name or a point. Neutral when left out. */
  restingMood?: FeelingName | Pad;
  /** Working gathers the figure into the ball, once it has gone on for a moment. On when left out. */
  ballWhileWorking?: boolean;
  /** How tall the spikes stand, 0 to 1. */
  spikiness?: number;
  /** The head and eyes follow the pointer. On when left out. Off, they rest facing front. */
  followPointer?: boolean;
  /** Changes to the feelings' colours. A feeling's own colours come first, then the turn, then the tint. */
  colours?: Colours;
  /** Presets by name, for `load`. Each is checked when the figurehead is made. */
  presets?: Record<Name, Preset>;
};

export type FigureheadStore<Name extends string = never> = {
  /** The state as it is now. A new object after every change. */
  readonly state: FigureheadState;
  /** Calls `listener` after every change. Returns the call that stops it. */
  subscribe: (listener: () => void) => () => void;
  /**
   * Play a named feeling or a point. Pass null to return to the resting mood.
   */
  feel: (feeling: FeelingName | Pad | null, options?: {
    /** Seconds from this call until the return to the resting mood begins. */
    hold?: number;
    /** Seconds to ease into the feeling, from 0.2 to 2. Defaults to 0.7. */
    over?: number;
    /** Gradually quiet repeated bouncing, trembling and eye darts after the transition. Off by default. */
    settleMotion?: boolean;
  }) => void;
  /** Changes the feeling it rests in. */
  setRestingMood: (mood: FeelingName | Pad) => void;
  /** Each sets the activity. A call that sets the activity it already has is dropped. */
  idle: () => void;
  listen: () => void;
  think: () => void;
  speak: () => void;
  /** Running a tool or searching. The ball shows once it has lasted `WORK_WAIT` seconds. */
  work: () => void;
  /**
   * While speaking, ask for any accent or leave out the kind to let Figurehead pick.
   * While listening, ask for `soft-nod`, `double-nod`, `tilt`, `shake` or `glance` by name.
   * While idle, ask for one of those, `look-away`, or an act such as `look-around`, `bow` or `hop` by name.
   * Accents only show on the figure. Changing activity cancels pending accents.
   * Throws for an unknown kind or a wrong setting.
   */
  accent: (kind?: AccentName, settings?: AccentSettings) => void;
  /**
   * Says how loud the voice is just now, from 0 to 1. The app measures it and calls this as the sound plays. The figure moves with it on every word while speaking.
   * Null hands the voice back to the figure, which moves to a rhythm of its own while speaking. Every change of activity does the same.
   * It is not part of `state` and calls no listener.
   */
  voice: (level: number | null) => void;
  /** Switches between the figure and the ball by hand. */
  form: (form: Form) => void;
  /** Changes the character: a figure, a head, a body, or a figure with one part replaced. Parts left out stay. The feeling stays. Throws when the pair is not allowed. */
  character: (character: { figure?: FigureName; head?: HeadName; body?: BodyName }) => void;
  /** Changes how tall the spikes stand, 0 to 1. */
  setSpikiness: (spikiness: number) => void;
  /** Makes a set of changes as one change: a preset's name, an object of the same shape, or a whole state read from `state`. Throws for an unknown name or a wrong part. */
  load: (preset: Name | Preset | FigureheadState) => void;
};

/** What a call to `accent` may set for that one accent. `size` and `speed` multiply the accent's own, on top of the feeling's. At speed 2 it lasts half as long. `side` is the way a sideways move goes, from the viewer. Left out, each one goes the other way from the last. */
export type AccentSettings = {
  /** From 0 to 3. At 0 nothing shows. */
  size?: number;
  /** From 0.25 to 4. */
  speed?: number;
  side?: "left" | "right";
  /**
   * Seconds until the main movement starts, up to 2. The accent uses that time for its wind-up.
   * Leave it out to start the main movement at once.
   */
  lead?: number;
};

// The accents: small movements while speaking, listening or idle. Each accent lists
// the moments when a number gets a new place to go to. Every number is an
// offset from the figure as it stands and rests at 0. Each kind names its
// source in `why`. accents.ts plays them.
import type { Activity } from "../state/activities.ts";

export const ACCENT_NAMES = ["up-nod", "hard-nod", "soft-nod", "small-beat", "eye-lead", "body-lift", "reverse", "gap", "hold", "take", "shake", "tilt", "look-away", "glance", "lean-in", "look-around", "look-up", "look-down", "double-take", "double-nod", "bow", "wiggle", "hop", "sigh", "doze"] as const;
export type AccentName = (typeof ACCENT_NAMES)[number];
export const LISTENING_ACCENTS: readonly AccentName[] = ["soft-nod", "tilt", "shake", "glance", "double-nod"];
export const IDLE_ACCENTS: readonly AccentName[] = ["soft-nod", "tilt", "shake", "glance", "look-away", "look-around", "look-up", "look-down", "double-take", "double-nod", "bow", "wiggle", "hop", "sigh", "doze"];

/** The gestures an app can ask for by name during an activity. */
export function accentsFor(activity: Activity): readonly AccentName[] {
  if (activity === "speaking") return ACCENT_NAMES;
  return activity === "listening" ? LISTENING_ACCENTS : activity === "idle" ? IDLE_ACCENTS : [];
}

/** Outside speech, the app must ask for a gesture by name. */
export function canAccent(activity: Activity, kind?: AccentName) {
  return activity === "speaking" || (kind !== undefined && accentsFor(activity).includes(kind));
}

/** What a call asks for: one kind, or whichever the weights pick. */
export type AccentCall = AccentName | "any";
/**
 * What a call may set for one firing. `size` and `speed` multiply the accent's own, on top of the feeling's. At speed 2 it lasts half as long. `side` is the
 * way its sideways moves go: 1 to the viewer's right, -1 to the left. Left out, each firing goes the other way from the last.
 */
export type AccentOptions = { size?: number; speed?: number; side?: 1 | -1 };
/** An accent waiting to fire. `lead` is the time in seconds until the main movement starts. */
export type AccentAsk = { which: AccentCall; options: AccentOptions; lead?: number };

/** The numbers an accent moves. */
export const CHANNELS = ["nod", "lift", "roll", "turn", "gazeX", "gazeY", "wide", "squint", "sag", "lean", "sway", "pause", "push"] as const;
export type Channel = (typeof CHANNELS)[number];
/** The part of the figure each number belongs to. The parts of one accent set off on different frames. */
type Part = "head" | "eyes" | "body";
/** The numbers that move the figure sideways. They go the way of the firing's side. */
export const SIDEWAYS: ReadonlySet<Channel> = new Set(["roll", "turn", "gazeX", "sway"]);
export const PART: Record<Channel, Part | null> = { nod: "head", lift: "head", roll: "head", turn: "head", gazeX: "eyes", gazeY: "eyes", wide: "eyes", squint: "eyes", sag: "body", lean: "body", sway: "body", pause: null, push: null };

/** What each number is at size 1. */
export const ACCENT_FULL: Record<Channel, number> = {
  /** Radians the head tips forward. */
  nod: 0.065,
  /** Units the head rises. */
  lift: 0.01,
  /** Radians the head rolls to its left. */
  roll: 0.05,
  /** How far the head turns to the side, as a share of its full turn towards the pointer. */
  turn: 0.3,
  /** How far the eyes slide across and up, as a share of their reach. */
  gazeX: 1,
  gazeY: 1,
  /** How wide the eyes open. 1 is the take's wide eyes. */
  wide: 1,
  /** How far the eyes widen with a stroke up, or narrow with a stroke down when it is below 0. */
  squint: 1,
  /** Units the shoulders drop. Below 0 they rise. */
  sag: 0.014,
  /** How far the figure comes forward, as extra size. */
  lean: 0.012,
  /** Units the shoulders shift sideways. */
  sway: 0.012,
  /** The share of its own motion the figure stops. */
  pause: 1,
  /** The push on the colours' flow. */
  push: 1,
};

export const ACCENT = {
  /** The frames a second the moments are written in. */
  fps: 24,
  /** How fast a number goes to its place where a moment does not say, in cycles a second. It arrives without running past. */
  hz: 4.5,
  /** How fast a number goes back to rest. */
  settle: 2.2,
  /** The fastest any number goes, once the feeling has sped it up. */
  fastest: 20,
  /** Size by feeling: the share added at arousal 1, and the share added at arousal -1 with pleasure -1. See `accentFeel`. */
  sizeHigh: 0.8,
  sizeSad: 0.4,
  /** Speed by feeling: the share added at arousal 1, and the share the accent's length grows by at arousal -1. */
  fasterHigh: 1,
  slowerLow: 0.4,
  /** A firing's size and its length each vary by up to this share either way. */
  sizeSpread: 0.12,
  lengthSpread: 0.1,
  /** Wide eyes at 1: the shares added to the eyes' size and height, and how far both lids draw back, in eye radii. */
  wideSize: 0.2,
  wideTall: 0.08,
  wideLids: 0.5,
  /**
   * The eyes' part in a stroke: a slight widening on the way up and a slight narrowing on the way down. `squint` is how far they
   * go for a stroke of full size. At 1 they are `squintTall` taller and `squintSize` larger. They set off `squintAhead` seconds
   * before the head's stroke. A change of expression in the middle of a move goes unseen (Johnston note 8, Lasseter 1987), and a
   * brow raise leads an accent by 60 ms (Flecha-Garcia 2010). They go back `squintHold` frames after the main beat.
   */
  squint: 0.5,
  squintTall: 0.12,
  squintSize: 0.06,
  squintAhead: 0.06,
  squintHold: 2,
  squintHz: 5,
  /** Above 1. The eyes creep on towards their place until they are sent back, and are at their most after the head's low point. */
  squintDamping: 1.25,
  squintBack: 3,
  /** A blink that follows an accent comes this many frames after its main beat, as the head settles. */
  blinkAfter: 6,
  /** How many times its speed is added to the colours' flow at the top of a push, how fast the push comes and how fast it eases back. */
  flowPush: 3,
  pushHz: 7,
  pushBack: 1.8,
  /** How many frames a push lasts before it eases back. */
  pushFrames: 3,
  /**
   * The most an accent adds to the eyes, however large its size and the feeling make it: how far they slide, as a share of their reach,
   * and how wide they open. Up to the first number of each pair nothing is taken off. Past it the rest is eased in under the second.
   */
  gazeMost: [1.2, 2],
  wideMost: [1, 1.6],
  squintMost: [1, 1.5],
  /** The most an accent turns the head, as a share of its full turn. */
  turnMost: [0.6, 1],
  /** With nothing left to do and closer to rest than this share of its full size, a number is put at rest. */
  rest: 1e-4,
  /** The springs are stepped this many seconds at a time. */
  step: 1 / 240,
} as const;

/**
 * The follow-through: the loose parts of the figure trail the head's and body's own accent movement and settle after it.
 * One spring chases how far the head and body have travelled. Everything loose reads that spring. It lags the head,
 * goes further for a bigger accent and is at 0 when no accent is.
 */
export const FOLLOW = {
  /** The trailing spring: how fast it rings and how soon it settles. Under 1 it runs past rest and comes back. */
  hz: 2.0,
  damping: 0.5,
  /** The travel down is these shares of the nod, the lift (upwards) and the shoulders' drop, each as a share of its full size. */
  nod: 0.5,
  lift: 0.5,
  sag: 0.25,
  /** The travel across is these shares of the roll, the turn and the shoulders' shift. */
  roll: 0.5,
  turn: 0.5,
  sway: 0.5,
  /** Colours: how far the colour field slides at a trail of 1, in the units the colours' travel is counted in, and the share of that the swirl turns by. */
  colour: 0.12,
  swirl: 0.6,
  /** The most the colour field slides. Nothing is taken off below the first number. In the shaders 0.5 is 1.5 radians of a ripple of colour. */
  colourMost: [0.25, 0.5],
  /** Spikes: the share taller they stand at a swell of 1. The swell is a second spring that chases how far the head is from rest, whichever way. */
  fur: 0.2,
  /** The most the spikes grow, and the most they shrink when the swell runs past rest. Twice as tall at most, half as tall at least. */
  furMost: [0.5, 1],
  furLeast: [0.25, 0.5],
  /** Spikes: how far the waves' fronts slide at a trail of 1, in ball radii. The spikes that are up move with them. */
  front: 0.08,
  frontMost: [0.2, 0.35],
  /** With the head at rest and the trail closer to rest than this, the trail is put at rest. */
  rest: 1e-4,
} as const;

/**
 * The voice: what the figure does on every word while it speaks, with the accents on top. One number drives it, how loud
 * the voice is just now, 0 to 1. The app measures it and passes it in (`figurehead.voice()`). With none passed the figure
 * makes a voice with no words (`babble`). Four springs follow it at three paces.
 * - Each syllable: the fine spikes stand taller and the colours flow faster. The figure has no mouth, and this is what shows it speaking. An inference.
 * - Each word: the head dips a little with the loudness. Head motion follows the voice's pitch and loudness, and speech
 *   with the head held still was understood less well (Munhall 2004, one speaker).
 * - Each phrase: the head and shoulders rise, the figure comes forward and the head tips to one side. A phrase ends at
 *   half a second with no sound, and the next one tips the other way. In a longer silence all of it goes back. A phrase
 *   needs one overall movement with a beginning and an end, and the accents sit inside it (Larson, Dialogue).
 * Every size is multiplied by the feeling's size (`accentFeel`).
 * The springs follow the loudness times that size, so a change of feeling in mid-phrase is eased in.
 */
export const VOICE = {
  /** How fast the spikes and colours follow the loudness, the head follows it, and the phrase's pose comes and goes, in cycles a second. */
  hz: 6,
  headHz: 2.2,
  /** Under 1. The head runs a little past its place as a word ends and comes back. */
  headDamping: 0.6,
  phraseHz: 0.9,
  /** With no sound for this many seconds a phrase has ended, and the next one tips the other way. */
  breath: 0.5,
  /** Each syllable at full loudness: the share taller the fine spikes stand, and how many times its speed is added to the colours' flow. */
  fur: 0.14,
  push: 0.7,
  /** Each word at full loudness: radians the head dips and units it drops. */
  nod: 0.012,
  drop: 0.0015,
  /** Each phrase: units the head rises and the shoulders rise, the extra size the figure comes forward by, and radians the head tips. */
  rise: 0.004,
  shoulders: 0.004,
  lean: 0.006,
  roll: 0.02,
  /** A voice with no words: syllables a second, and the seconds each phrase lasts and the seconds of breath after it, in turn. For speaking with no loudness passed in. */
  babble: { syllables: 4.6, phrases: [2.3, 1.4, 3.1], breaths: [0.6, 0.55, 0.8] },
} as const;

/** `at` frames after its part sets off, a number is given `to` to go to, as a share of its full size. `hz` is how fast it goes. A `damping` below 1 lets it run past and come back. */
type Moment = { at: number; to: number; hz?: number; damping?: number };

export type Accent = {
  /** What it is for: what it evokes, the source for that, and where in a line it belongs. */
  evokes: string;
  why: string;
  when: string;
  /** Frames each part waits after the accent fires. No two parts of one accent wait the same. */
  lag: { head: number; eyes: number; body: number };
  moves: Partial<Record<Exclude<Channel, "push" | "squint">, Moment[]>>;
  /**
   * The head's stroke, its main move: the frame it starts on after the head sets off, and the way it goes.
   * 1 is down, -1 is up and 0 is sideways. Null when the head makes none.
   */
  stroke: { at: number; way: 1 | 0 | -1 } | null;
  /**
   * The main beat: frames after the head sets off at which the head is at its low or turning point, at neutral.
   * Measured by scripts/accents-test.mjs. The colours get their push on it. Null for none.
   */
  beat: number | null;
  /** Each firing goes the other way from the last. */
  turns?: boolean;
  /** How likely a call that names no kind is to pick it, against the others. At 0 it only comes by name. */
  weight: number;
  /** How many other accents fire before it may be picked again. */
  rest: number;
  /** How often a blink follows as the head settles, 0 to 1. The larger kinds have one. */
  blink?: number;
};

/** How fast a nod's head comes back from its low point. It is nine tenths back 240 ms after the return starts, at neutral. */
const BACK = 2.6;
const SOFT = ACCENT.settle;

// The nods follow the timing of spoken nods: about 165 ms of preparation, a stroke of 170 to 220 ms that ends
// inside the stressed syllable, and 230 to 250 ms of return (Esteve-Gibert 2017, Hömke 2018). Four frames are 167 ms.
export const ACCENTS: Record<AccentName, Accent> = {
  // The eyes go up. The head dips a little for four frames, then rises, and the shoulders follow it.
  "up-nod": {
    evokes: "Lift, openness, a bright or asking tone.",
    why: "Richard Williams's up accent. Graf 2002 found a small dip then a rise at the start of most sentences (one speaker). The asking tone is an inference.",
    when: "The first stress of a sentence. Questions.",
    lag: { eyes: 0, head: 2, body: 4 },
    stroke: { at: 4, way: -1 },
    beat: 8.5,
    weight: 2,
    rest: 1,
    moves: {
      gazeY: [{ at: 0, to: 0.5 }, { at: 11, to: 0 }],
      nod: [{ at: 0, to: 0.35, hz: 3 }, { at: 4, to: -1 }, { at: 8.5, to: 0, hz: BACK }],
      lift: [{ at: 0, to: -0.3, hz: 3 }, { at: 4, to: 1 }, { at: 8.5, to: 0, hz: BACK }],
      // The head tips to one side as it rises.
      roll: [{ at: 4, to: 0.35 }, { at: 8.5, to: 0, hz: BACK }],
      sag: [{ at: 4, to: -0.4 }, { at: 8.5, to: 0, hz: SOFT }],
    },
  },
  // The head lifts a little for four frames, drops past its place and comes back. The only accent that runs past.
  "hard-nod": {
    evokes: "Force and certainty.",
    why: "Williams's hard accent. Kelly: the biggest move of a line lands on its operative word.",
    when: "Once a line at most, on the word that matters most. High-arousal lines.",
    lag: { eyes: 0, head: 2, body: 3 },
    stroke: { at: 4, way: 1 },
    beat: 8,
    weight: 1.5,
    rest: 1,
    blink: 0.5,
    moves: {
      gazeY: [{ at: 0, to: -0.5 }, { at: 10, to: 0 }],
      nod: [{ at: 0, to: -0.15, hz: 3 }, { at: 4, to: 1, hz: 3.4, damping: 0.5 }, { at: 9, to: 0, hz: 3 }],
      lift: [{ at: 0, to: 0.15, hz: 3 }, { at: 4, to: -0.8, hz: 3.4, damping: 0.5 }, { at: 9, to: 0, hz: 3 }],
      sag: [{ at: 4, to: 0.5 }, { at: 9, to: 0, hz: SOFT }],
    },
  },
  // The head eases down at the slow end of a nod's timing and carries on back. The next one eases up.
  "soft-nod": {
    evokes: "Gentleness, agreement, thought.",
    why: "Williams's soft accent. Thomas and Johnston: the same head move played slowly reads as thoughtful.",
    when: "Mid-phrase, where the line keeps flowing. Calm, warm and deflated lines.",
    lag: { eyes: 0, head: 3, body: 5 },
    stroke: { at: 4, way: 1 },
    beat: 9.15,
    turns: true,
    weight: 2,
    rest: 1,
    moves: {
      gazeY: [{ at: 0, to: -0.3, hz: 3 }, { at: 12, to: 0, hz: 1.5 }],
      nod: [{ at: 0, to: -0.1, hz: 2.5 }, { at: 4, to: 0.7, hz: 3.2 }, { at: 9.1, to: 0, hz: 2.5 }],
      lift: [{ at: 0, to: 0.1, hz: 2.5 }, { at: 4, to: -0.5, hz: 3.2 }, { at: 9.1, to: 0, hz: 2.5 }],
      // It tips and turns a little to one side with the nod.
      roll: [{ at: 4, to: 0.4, hz: 3.2 }, { at: 9.1, to: 0, hz: 2.5 }],
      turn: [{ at: 4, to: 0.25, hz: 3.2 }, { at: 9.1, to: 0, hz: 2.5 }],
      sag: [{ at: 4, to: 0.3, hz: 2 }, { at: 9.1, to: 0, hz: 1.6 }],
    },
  },
  // A nod at two fifths of full size with no preparation, over in about 300 ms. The head alone.
  "small-beat": {
    evokes: "Rhythm, keeping time, no emphasis.",
    why: "Kelly: lesser stresses get a small head move. Graf 2002: about 40% of accents carry a clear nod.",
    when: "The other stressed words in a line.",
    lag: { eyes: 0, head: 1.5, body: 3 },
    stroke: { at: 0, way: 1 },
    beat: 3,
    weight: 3,
    rest: 1,
    moves: {
      nod: [{ at: 0, to: 0.4, hz: 5 }, { at: 3, to: 0, hz: 3.6 }],
      lift: [{ at: 0, to: -0.3, hz: 5 }, { at: 3, to: 0, hz: 3.6 }],
      // Each beat goes a little to the other side from the last.
      turn: [{ at: 0, to: 0.3, hz: 5 }, { at: 3, to: 0, hz: 3.6 }],
    },
  },
  // The eyes drop three frames before the head nods after them. The eyes' move is the nod's preparation.
  "eye-lead": {
    evokes: "Thought. It decided before it moved.",
    why: "Lasseter 1994: lead with the eyes. The Disney gaze robot.",
    when: "The start of a line or a change of thought.",
    lag: { eyes: 0, head: 3, body: 5 },
    stroke: { at: 0, way: 1 },
    beat: 4.5,
    weight: 1.5,
    rest: 1,
    moves: {
      gazeY: [{ at: 0, to: -1 }, { at: 9, to: 0, hz: 3 }],
      // The eyes go down and to one side, and the head turns after them.
      gazeX: [{ at: 0, to: 0.5 }, { at: 9, to: 0, hz: 3 }],
      turn: [{ at: 0, to: 0.45 }, { at: 4.5, to: 0, hz: BACK }],
      nod: [{ at: 0, to: 0.7 }, { at: 4.5, to: 0, hz: BACK }],
      lift: [{ at: 0, to: -0.5 }, { at: 4.5, to: 0, hz: BACK }],
      sag: [{ at: 0, to: 0.3 }, { at: 4.5, to: 0, hz: SOFT }],
    },
  },
  // The shoulders rise and the figure comes forward four frames before the head lifts.
  "body-lift": {
    evokes: "A breath in, energy gathering.",
    why: "Johnston note 7: the body lifts four frames before the word. Takayama 2011: showing forethought raised readability and appeal.",
    when: "Just before the main word of an excited line.",
    lag: { body: 0, eyes: 2, head: 4 },
    stroke: { at: 0, way: -1 },
    beat: 5,
    weight: 1.5,
    rest: 1,
    moves: {
      sag: [{ at: 0, to: -1 }, { at: 9, to: 0, hz: SOFT }],
      lean: [{ at: 0, to: 1 }, { at: 9, to: 0, hz: SOFT }],
      gazeY: [{ at: 0, to: 0.4 }, { at: 7, to: 0 }],
      nod: [{ at: 0, to: -0.6 }, { at: 5, to: 0, hz: SOFT }],
      lift: [{ at: 0, to: 0.8 }, { at: 5, to: 0, hz: SOFT }],
    },
  },
  // The shoulders and the head lean a little one way, flip to the other and ease back. The next one starts from the other side.
  reverse: {
    evokes: "A change of mind or attitude.",
    why: "Larson and Kelly: the strongest tool for a big emotional turn.",
    when: "The turn in a line. Once in a passage.",
    lag: { body: 0, eyes: 1, head: 3 },
    stroke: { at: 5, way: 0 },
    beat: 8.5,
    weight: 0.7,
    rest: 3,
    blink: 0.4,
    moves: {
      sway: [{ at: 0, to: -0.5 }, { at: 5, to: 1 }, { at: 24, to: 0, hz: 1 }],
      gazeX: [{ at: 0, to: -0.3 }, { at: 5, to: 0.6 }, { at: 14, to: 0, hz: 2 }],
      roll: [{ at: 0, to: -0.5 }, { at: 5, to: 1 }, { at: 24, to: 0, hz: 1 }],
      turn: [{ at: 0, to: -0.4 }, { at: 5, to: 0.8 }, { at: 24, to: 0, hz: 1 }],
    },
  },
  // The figure's own motion stops for a quarter of a second. On the release the eyes, the head and the shoulders lift a little, one after another.
  gap: {
    evokes: "Suspense, weight on the next word.",
    why: "Kelly: a pause just before the climax.",
    when: "Right before the single most important word.",
    lag: { eyes: 5, head: 7, body: 9 },
    stroke: { at: 0, way: -1 },
    beat: 4,
    weight: 1,
    rest: 2,
    moves: {
      pause: [{ at: 0, to: 1, hz: 8 }, { at: 6, to: 0, hz: 5 }],
      gazeY: [{ at: 0, to: 0.3 }, { at: 5, to: 0 }],
      nod: [{ at: 0, to: -0.35 }, { at: 4, to: 0, hz: SOFT }],
      lift: [{ at: 0, to: 0.4 }, { at: 4, to: 0, hz: SOFT }],
      sag: [{ at: 0, to: -0.25 }, { at: 4, to: 0, hz: SOFT }],
    },
  },
  // Accents stop for a beat. Most of the figure's own motion stops with them and a slow drift is left.
  hold: {
    evokes: "Sincerity. It lets the line land.",
    why: "Kelly on pause. Lasseter 1994: a full stop looks dead, so one part keeps drifting.",
    when: "After the line that matters most.",
    lag: { eyes: 0, head: 0, body: 0 },
    stroke: null,
    beat: null,
    weight: 0.6,
    rest: 3,
    moves: {
      pause: [{ at: 0, to: 0.85, hz: 3 }, { at: 20, to: 0, hz: 1.5 }],
    },
  },
  // A dip, a snap up to wide eyes held for about two frames, then a settle.
  take: {
    evokes: "Surprise.",
    why: "A. Williams 2020: dip, snap to a wide extreme for two frames, settle.",
    when: "A reaction to something unexpected. Rare.",
    lag: { eyes: 0, head: 2, body: 4 },
    stroke: { at: 4, way: -1 },
    beat: 8,
    weight: 0.4,
    rest: 3,
    blink: 0.6,
    moves: {
      gazeY: [{ at: 0, to: -0.5 }, { at: 5, to: 0.4 }, { at: 10, to: 0 }],
      wide: [{ at: 7, to: 1, hz: 8 }, { at: 11, to: 0, hz: 2.5 }],
      nod: [{ at: 0, to: 0.8 }, { at: 4, to: -1, hz: 8 }, { at: 8, to: 0, hz: 2 }],
      lift: [{ at: 0, to: -0.7 }, { at: 4, to: 1.2, hz: 8 }, { at: 8, to: 0, hz: 2 }],
      sag: [{ at: 0, to: 0.6 }, { at: 3, to: -0.8, hz: 8 }, { at: 7, to: 0, hz: SOFT }],
    },
  },
  // The gestures: moves with a meaning of their own, mostly sideways. A developer, or the model writing the line, asks for one by name.
  // The head turns one way, the other, part of the way back and home. The eyes stay on the viewer.
  shake: {
    evokes: "No. Also very, or not sure.",
    why: "McClave 2000: speakers' head movements carry meaning, with patterns for intensification and for uncertain statements (abstract read). Kendon 2002 on the head shake, not read.",
    when: "On the word that refuses or denies. On an intensifier.",
    lag: { eyes: 0, head: 0, body: 2 },
    stroke: { at: 0, way: 0 },
    beat: 2.5,
    weight: 0.8,
    rest: 2,
    moves: {
      turn: [{ at: 0, to: 0.7, hz: 6 }, { at: 2.5, to: -0.7, hz: 6 }, { at: 5.5, to: 0.4, hz: 6 }, { at: 8.5, to: 0, hz: 3 }],
      gazeX: [{ at: 0, to: -0.25, hz: 6 }, { at: 2.5, to: 0.25, hz: 6 }, { at: 5.5, to: -0.15, hz: 6 }, { at: 8.5, to: 0, hz: 3 }],
      sway: [{ at: 0, to: -0.2, hz: 4 }, { at: 2.5, to: 0.2, hz: 4 }, { at: 8.5, to: 0, hz: SOFT }],
    },
  },
  // The head tips to one side and lifts a little, stays there for about a third of a second and eases back. The shoulders shift the other way.
  tilt: {
    evokes: "A question, doubt, or fondness.",
    why: "Head tilts are reported to convey interest, uncertainty and questioning (a 2025 review of conversational head gestures, arXiv 2512.03636, snippet read). McClave 2000 links head movement to uncertain statements.",
    when: "A question. A line it is not sure of. A fond line.",
    lag: { eyes: 0, head: 1, body: 3 },
    stroke: { at: 0, way: 0 },
    beat: 6,
    weight: 1,
    rest: 2,
    moves: {
      roll: [{ at: 0, to: 1, hz: 3 }, { at: 14, to: 0, hz: 1.6 }],
      lift: [{ at: 0, to: 0.3, hz: 3 }, { at: 14, to: 0, hz: 1.6 }],
      gazeY: [{ at: 0, to: 0.2 }, { at: 12, to: 0 }],
      sway: [{ at: 0, to: -0.35, hz: 2.5 }, { at: 14, to: 0, hz: 1.4 }],
    },
  },
  // The eyes go up and to one side, the head turns after them three frames later, and the eyes come back before the head does.
  "look-away": {
    evokes: "Thinking. Searching for the word.",
    why: "Andrist 2013: speakers look away while they think, for about 3.5 seconds, starting before they speak. Lasseter 1994: the eyes lead the head.",
    when: "Just before an answer. Mid-line, at a word it has to find.",
    lag: { eyes: 0, head: 3, body: 6 },
    stroke: { at: 0, way: 0 },
    beat: 6,
    weight: 0.8,
    rest: 3,
    moves: {
      gazeX: [{ at: 0, to: 1 }, { at: 16, to: 0, hz: 3 }],
      gazeY: [{ at: 0, to: 0.6 }, { at: 16, to: 0, hz: 3 }],
      turn: [{ at: 0, to: 0.8, hz: 2.6 }, { at: 16, to: 0, hz: 2.2 }],
      nod: [{ at: 0, to: -0.3, hz: 2.6 }, { at: 16, to: 0, hz: 2.2 }],
      roll: [{ at: 0, to: 0.3, hz: 2.6 }, { at: 16, to: 0, hz: 2 }],
    },
  },
  // The eyes dart to one side, the head turns and dips after them and the shoulders shift that way. Each one goes to the other side from the last.
  glance: {
    evokes: "This one. That one. A place for each thing it names.",
    why: "McClave, Kim, Tamer and Mileff 2007: the head takes a new position for each item of a list, in four languages (abstract read). McClave 2000: the head points to what is talked about.",
    when: "Each item of a list. Each of two alternatives. A thing on the screen.",
    lag: { eyes: 0, head: 2, body: 4 },
    stroke: { at: 0, way: 0 },
    beat: 4.5,
    weight: 1,
    rest: 0,
    moves: {
      gazeX: [{ at: 0, to: 0.8 }, { at: 9, to: 0, hz: 3 }],
      turn: [{ at: 0, to: 0.7 }, { at: 10, to: 0, hz: 2.4 }],
      nod: [{ at: 0, to: 0.25 }, { at: 4.5, to: 0, hz: BACK }],
      sway: [{ at: 0, to: 0.4, hz: 3 }, { at: 10, to: 0, hz: 1.8 }],
    },
  },
  // The chin drops a little, and two frames later the figure comes forward and its shoulders rise. It stays close for about half a second and eases back.
  "lean-in": {
    evokes: "Interest, closeness, this matters.",
    why: "Mehrabian's work on immediacy lists a forward lean as a cue of liking and interest (not read). Larson: the body commits before the word.",
    when: "The word that matters in a warm or earnest line.",
    lag: { head: 0, eyes: 1, body: 2 },
    stroke: { at: 0, way: 1 },
    beat: 6,
    weight: 0.8,
    rest: 2,
    moves: {
      // The eyes open a little wider while it is close.
      wide: [{ at: 0, to: 0.25, hz: 4 }, { at: 15, to: 0, hz: 1.6 }],
      lean: [{ at: 0, to: 1, hz: 4 }, { at: 16, to: 0, hz: 1.5 }],
      sag: [{ at: 0, to: -0.3, hz: 4 }, { at: 16, to: 0, hz: 1.5 }],
      nod: [{ at: 0, to: 0.35, hz: 4 }, { at: 16, to: 0, hz: 1.6 }],
      lift: [{ at: 0, to: -0.2, hz: 4 }, { at: 16, to: 0, hz: 1.6 }],
    },
  },
  // The acts: longer moves that stand on their own, for a figure that is waiting or greeting. They have no word to land on,
  // so they have no stroke or beat, their preparation is always played, and a call that names no kind never picks one.
  // Their shapes and timings are set by eye.
  // The eyes go to one side and the head follows. It rests there, sweeps over to the other side, rests again and comes home.
  "look-around": {
    evokes: "Taking in the room. Waiting, with nothing to do.",
    why: "Lasseter 1994: the eyes lead the head. The rests between the turns are what make it look at something.",
    when: "Now and then while idle. On arriving somewhere new.",
    lag: { eyes: 0, head: 3, body: 6 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeX: [{ at: 0, to: 0.7 }, { at: 34, to: -0.7, hz: 3.5 }, { at: 76, to: 0, hz: 3 }],
      gazeY: [{ at: 0, to: 0.15 }, { at: 34, to: 0.35, hz: 3 }, { at: 76, to: 0, hz: 3 }],
      turn: [{ at: 0, to: 1.5, hz: 1.5 }, { at: 34, to: -1.5, hz: 1.2 }, { at: 76, to: 0, hz: 1.4 }],
      nod: [{ at: 0, to: -0.2, hz: 1.5 }, { at: 36, to: 0.4, hz: 2 }, { at: 46, to: -0.3, hz: 1.5 }, { at: 76, to: 0, hz: 1.4 }],
      roll: [{ at: 0, to: 0.5, hz: 1.3 }, { at: 34, to: -0.6, hz: 1.1 }, { at: 76, to: 0, hz: 1.3 }],
      sway: [{ at: 0, to: 0.6, hz: 1 }, { at: 34, to: -0.6, hz: 0.9 }, { at: 76, to: 0, hz: 1.1 }],
    },
  },
  // The eyes go up, the head tips back after them and rises, and it stays there for about a second.
  "look-up": {
    evokes: "Something above it caught its eye.",
    why: "Lasseter 1994: the eyes lead the head.",
    when: "Pointing the user to something above it: a menu, a notice.",
    lag: { eyes: 0, head: 3, body: 6 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeY: [{ at: 0, to: 1.4 }, { at: 30, to: 0, hz: 3 }],
      wide: [{ at: 2, to: 0.3, hz: 3 }, { at: 28, to: 0, hz: 2 }],
      nod: [{ at: 0, to: -2.4, hz: 1.8 }, { at: 30, to: 0, hz: 1.6 }],
      lift: [{ at: 0, to: 1, hz: 1.8 }, { at: 30, to: 0, hz: 1.6 }],
      sag: [{ at: 0, to: -0.4, hz: 1.6 }, { at: 30, to: 0, hz: 1.4 }],
    },
  },
  // The eyes drop, the head tips down after them and the shoulders follow, and it stays there for about a second.
  "look-down": {
    evokes: "Something below it caught its eye.",
    why: "Lasseter 1994: the eyes lead the head.",
    when: "Pointing the user to something below it: a field to type in, a button.",
    lag: { eyes: 0, head: 3, body: 6 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeY: [{ at: 0, to: -1.3 }, { at: 30, to: 0, hz: 3 }],
      nod: [{ at: 0, to: 2.4, hz: 1.8 }, { at: 30, to: 0, hz: 1.6 }],
      lift: [{ at: 0, to: -0.8, hz: 1.8 }, { at: 30, to: 0, hz: 1.6 }],
      lean: [{ at: 0, to: 1, hz: 1.6 }, { at: 30, to: 0, hz: 1.4 }],
    },
  },
  // A passing look to one side, home for a moment, then a snap back to the same side with wide eyes.
  "double-take": {
    evokes: "Wait, what was that?",
    why: "The stage double take: the first look sees nothing, and the second one does.",
    when: "Something unexpected turns up. Rare.",
    lag: { eyes: 0, head: 2, body: 4 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeX: [{ at: 0, to: 0.8 }, { at: 11, to: 0 }, { at: 19, to: 0.8, hz: 8 }, { at: 46, to: 0, hz: 3 }],
      wide: [{ at: 22, to: 1, hz: 8 }, { at: 40, to: 0, hz: 2 }],
      turn: [{ at: 0, to: 1.3, hz: 3 }, { at: 11, to: 0, hz: 3 }, { at: 21, to: 1.5, hz: 5 }, { at: 46, to: 0, hz: 1.6 }],
      nod: [{ at: 18, to: 0.5, hz: 5 }, { at: 21, to: -0.7, hz: 6 }, { at: 46, to: 0, hz: 1.6 }],
      lift: [{ at: 18, to: -0.5, hz: 5 }, { at: 21, to: 1, hz: 6 }, { at: 40, to: 0, hz: 1.6 }],
      sag: [{ at: 21, to: -0.8, hz: 5 }, { at: 40, to: 0, hz: 1.6 }],
    },
  },
  // Two nods in a row, the second one smaller.
  "double-nod": {
    evokes: "Yes. Got it.",
    why: "McClave 2000: head movements carry meaning of their own. The counterpart of the shake.",
    when: "Confirming what the user asked for. While listening, to say go on.",
    lag: { eyes: 0, head: 1, body: 3 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeY: [{ at: 0, to: -0.3 }, { at: 16, to: 0, hz: 3 }],
      nod: [{ at: 0, to: 1.5, hz: 4 }, { at: 5, to: -0.2, hz: 4 }, { at: 10, to: 1, hz: 4 }, { at: 15, to: 0, hz: 2.6 }],
      lift: [{ at: 0, to: -0.9, hz: 4 }, { at: 5, to: 0.1, hz: 4 }, { at: 10, to: -0.6, hz: 4 }, { at: 15, to: 0, hz: 2.6 }],
      sag: [{ at: 0, to: 0.4, hz: 3 }, { at: 15, to: 0, hz: SOFT }],
    },
  },
  // It draws up a little, bends deep with its eyes down, waits there and comes up slowly.
  bow: {
    evokes: "Hello. Thank you. Goodbye.",
    why: "A bow greets and thanks. The small rise first is anticipation, as in Johnston note 7.",
    when: "Greeting the user, thanking them or taking leave.",
    lag: { eyes: 0, head: 2, body: 4 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeY: [{ at: 0, to: 0.2 }, { at: 6, to: -0.9, hz: 3 }, { at: 26, to: 0, hz: 2 }],
      nod: [{ at: 0, to: -0.6, hz: 3 }, { at: 6, to: 4, hz: 2 }, { at: 24, to: 0, hz: 1.3 }],
      lift: [{ at: 0, to: 0.5, hz: 3 }, { at: 6, to: -2.6, hz: 2 }, { at: 24, to: 0, hz: 1.3 }],
      sag: [{ at: 0, to: -0.4, hz: 3 }, { at: 6, to: 1.6, hz: 1.8 }, { at: 25, to: 0, hz: 1.2 }],
    },
  },
  // The shoulders swing from side to side, the head tips against them and it bobs on every swing.
  wiggle: {
    evokes: "Joy. A little dance.",
    why: "Thomas and Johnston: overlapping action. The head goes against the shoulders and never arrives with them.",
    when: "Good news. Something the user finished.",
    lag: { body: 0, head: 2, eyes: 4 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      sway: [{ at: 0, to: 2, hz: 3 }, { at: 8, to: -2, hz: 3 }, { at: 16, to: 2, hz: 3 }, { at: 24, to: -1.6, hz: 3 }, { at: 32, to: 0, hz: 2 }],
      roll: [{ at: 0, to: -2, hz: 3 }, { at: 8, to: 2, hz: 3 }, { at: 16, to: -2, hz: 3 }, { at: 24, to: 1.6, hz: 3 }, { at: 32, to: 0, hz: 2 }],
      lift: [{ at: 0, to: 0.9, hz: 4 }, { at: 4, to: -0.4, hz: 4 }, { at: 8, to: 0.9, hz: 4 }, { at: 12, to: -0.4, hz: 4 }, { at: 16, to: 0.9, hz: 4 }, { at: 20, to: -0.4, hz: 4 }, { at: 24, to: 0.9, hz: 4 }, { at: 32, to: 0, hz: 2.5 }],
      gazeY: [{ at: 0, to: 0.2, hz: 3 }, { at: 28, to: 0, hz: 2 }],
    },
  },
  // It ducks, springs up head and shoulders together, lands a little too deep and comes to rest.
  hop: {
    evokes: "Excitement. Here I am.",
    why: "Thomas and Johnston: anticipation, then squash on the landing.",
    when: "Appearing on the page. A success. Asking for attention.",
    lag: { body: 0, head: 1, eyes: 2 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      sag: [{ at: 0, to: 1.6, hz: 4 }, { at: 6, to: -3, hz: 5 }, { at: 11, to: 1, hz: 4.5 }, { at: 16, to: 0, hz: 2.4, damping: 0.6 }],
      lift: [{ at: 0, to: -2, hz: 4 }, { at: 6, to: 2.6, hz: 5 }, { at: 11, to: -1.6, hz: 4.5 }, { at: 16, to: 0, hz: 2.4, damping: 0.6 }],
      nod: [{ at: 0, to: 0.8, hz: 4 }, { at: 6, to: -0.8, hz: 5 }, { at: 11, to: 0.5, hz: 4 }, { at: 16, to: 0, hz: 2.4 }],
      wide: [{ at: 5, to: 0.4, hz: 6 }, { at: 13, to: 0, hz: 2.5 }],
    },
  },
  // A slow breath in that lifts it, then head and shoulders sink past their place, stay low and come back.
  sigh: {
    evokes: "Relief, or a small disappointment.",
    why: "A long breath out lowers the shoulders. Slow and low reads as low arousal (Saerbeck and Bartneck 2010).",
    when: "Something failed. A long job is over.",
    lag: { body: 0, head: 3, eyes: 5 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      sag: [{ at: 0, to: -1.4, hz: 1.2 }, { at: 18, to: 3, hz: 1.4 }, { at: 42, to: 0, hz: 0.9 }],
      lift: [{ at: 0, to: 1, hz: 1.2 }, { at: 18, to: -3.2, hz: 1.4 }, { at: 42, to: 0, hz: 0.9 }],
      nod: [{ at: 0, to: -0.8, hz: 1.2 }, { at: 18, to: 2.8, hz: 1.4 }, { at: 42, to: 0, hz: 0.9 }],
      gazeY: [{ at: 0, to: 0.2, hz: 1.5 }, { at: 18, to: -0.7, hz: 1.6 }, { at: 42, to: 0, hz: 1.4 }],
    },
  },
  // The head sinks in two steps with the eyes growing heavy, then jerks up wide awake and settles.
  doze: {
    evokes: "Nodding off, and catching itself.",
    why: "A drowsy head drops in steps and snaps back up.",
    when: "A long time with nothing to do.",
    lag: { eyes: 0, head: 3, body: 5 },
    stroke: null,
    beat: null,
    weight: 0,
    rest: 0,
    moves: {
      gazeY: [{ at: 0, to: -0.5, hz: 1 }, { at: 66, to: 0.2, hz: 7 }, { at: 80, to: 0, hz: 2.5 }],
      wide: [{ at: 0, to: -1, hz: 0.6 }, { at: 30, to: -2.2, hz: 0.7 }, { at: 65, to: 0.9, hz: 8 }, { at: 78, to: 0, hz: 1.8 }],
      nod: [{ at: 0, to: 1.4, hz: 0.6 }, { at: 24, to: 0.9, hz: 1 }, { at: 34, to: 3.4, hz: 0.7 }, { at: 65, to: -0.9, hz: 5 }, { at: 76, to: 0, hz: 1.8 }],
      lift: [{ at: 0, to: -0.8, hz: 0.6 }, { at: 34, to: -2, hz: 0.7 }, { at: 65, to: 0.9, hz: 5 }, { at: 76, to: 0, hz: 1.8 }],
      roll: [{ at: 0, to: 0.6, hz: 0.6 }, { at: 34, to: 1.4, hz: 0.7 }, { at: 65, to: 0, hz: 5 }],
      sag: [{ at: 0, to: 0.8, hz: 0.6 }, { at: 65, to: -0.7, hz: 5 }, { at: 76, to: 0, hz: 1.6 }],
    },
  },
};

// Plays the accents. Each number moves on a spring of its own. A second accent
// fired during the first takes over from where each number is. The voice is
// here too: what the figure does on every word while it speaks.
import { copyInto } from "../feelings/easing.ts";
import type { Feeling } from "../feelings/presets.ts";
import { ACCENT, ACCENT_FULL, ACCENT_NAMES, ACCENTS, CHANNELS, FOLLOW, PART, SIDEWAYS, VOICE, type Accent, type AccentName, type AccentOptions, type Channel } from "./accent-library.ts";

/** A place a number has yet to be sent to: seconds after firing, the place, and the spring it goes on. */
type Due = { time: number; to: number; hz: number; damping: number };
type Spring = { value: number; speed: number; to: number; hz: number; damping: number; due: Due[] };

export type Accents = {
  /** Seconds since the last accent fired. */
  since: number;
  springs: Record<Channel, Spring>;
  /** Which way each accent that turns went last. */
  way: Partial<Record<AccentName, number>>;
  /** The side the last firing's sideways moves went to: 1 for the viewer's right, -1 for the left. */
  side: number;
  /** How many more accents fire before each may be picked again. */
  waits: Record<AccentName, number>;
  /** The trailing spring: where it is across and down, and how fast it is going. */
  trail: { x: number; y: number; vx: number; vy: number };
  /** The spikes' swell: a spring that chases how far the head and body are from rest. */
  swell: { value: number; speed: number };
  /**
   * The wave the accent in flight has yet to send across the figure: the seconds after firing its head's stroke starts and its
   * beat lands, the way it runs (up 1 from the base, -1 from the crown, or across 1 or -1) and the accent's speed. Null for none.
   */
  ripple: { from: number; at: number; up: number; across: number; speed: number } | null;
  /** Seconds after firing at which a blink follows the accent in flight. Null for none. */
  blink: number | null;
  /** The voice: how loud it is asked to be, or null for a voice with no words, how many times its full size it is shown at, and the springs that follow the loudness times that size. */
  voice: { level: number | null; amount: number; clock: number; quiet: number; side: number; quick: Follower; head: Follower; phrase: Follower; tilt: Follower };
};
type Follower = { value: number; speed: number };
const follower = (): Follower => ({ value: 0, speed: 0 });

export function newAccents(): Accents {
  const springs = {} as Record<Channel, Spring>;
  for (const channel of CHANNELS) springs[channel] = { value: 0, speed: 0, to: 0, hz: ACCENT.settle, damping: 1, due: [] };
  const waits = {} as Record<AccentName, number>;
  for (const name of ACCENT_NAMES) waits[name] = 0;
  return {
    since: 0,
    springs,
    way: {},
    side: -1,
    waits,
    trail: { x: 0, y: 0, vx: 0, vy: 0 },
    swell: { value: 0, speed: 0 },
    ripple: null,
    blink: null,
    voice: { level: 0, amount: 0, clock: 0, quiet: VOICE.breath, side: -1, quick: follower(), head: follower(), phrase: follower(), tilt: follower() },
  };
}

/**
 * Picks an accent for a call that names no kind: at random among the kinds written
 * here, by their weights, leaving out any that fired too lately. The same kind
 * never comes twice in a row. `among` keeps the pick to those kinds. At least
 * one of them must be free.
 */
export function pickAccent(state: Accents, random = Math.random, among: readonly AccentName[] = ACCENT_NAMES): AccentName {
  const free = among.filter((name) => ACCENTS[name].weight > 0 && state.waits[name] === 0);
  let roll = random() * free.reduce((sum, name) => sum + ACCENTS[name].weight, 0);
  for (const name of free) {
    roll -= ACCENTS[name].weight;
    if (roll < 0) return name;
  }
  return free[free.length - 1];
}

/** The part of a feeling an accent reads: its place on the pad, each -1 to 1. */
export type AccentFeeling = { pleasure: number; arousal: number };

/**
 * How large and how fast an accent is under a feeling, as multiples of neutral's.
 * High arousal makes it 1.8 times the size and twice as fast. Low arousal with
 * low pleasure makes it 1.4 times the size. Low arousal makes it slower, down
 * to 0.71 times the speed. The sizes are Busso 2007's head ranges for happy,
 * angry and sad speech against neutral (one actress). Speed follows arousal
 * alone: Saerbeck and Bartneck 2010 found that acceleration reads as arousal.
 * A whole accent is played at the speed: its moments come sooner and its springs
 * are stiffer by the same number.
 */
export function accentFeel({ pleasure, arousal }: AccentFeeling) {
  const clamp = (value: number) => Math.min(1, Math.max(-1, value));
  const high = Math.max(0, clamp(arousal));
  const low = Math.max(0, -clamp(arousal));
  const sad = low * Math.max(0, -clamp(pleasure));
  return { size: 1 + ACCENT.sizeHigh * high + ACCENT.sizeSad * sad, speed: (1 + ACCENT.fasterHigh * high) / (1 + ACCENT.slowerLow * low) };
}

/** Seconds after firing at which an accent's main beat lands, when it is played `length` times as long. Null for an accent with none. */
const accentBeat = (accent: Accent, length: number) => (accent.beat === null ? null : (accent.lag.head + accent.beat * length) / ACCENT.fps);

/** How fast a firing is played under a feeling when its call asks for `speed` times its own. A call's speed is kept between a quarter and four. */
const played = (feel: AccentFeeling, speed = 1) => accentFeel(feel).speed * Math.min(4, Math.max(0.25, speed));

/** Seconds of preparation under a feeling: from the head's set-off to the start of its stroke. `speed` is the call's own. */
export function accentPrepare(name: AccentName, feel: AccentFeeling, speed = 1) {
  const accent = ACCENTS[name];
  return accent.stroke ? accent.stroke.at / played(feel, speed) / ACCENT.fps : 0;
}

/** Seconds from the start of the head's stroke to the main beat under a feeling. 0 for an accent with no beat. */
export function accentStroke(name: AccentName, feel: AccentFeeling, speed = 1) {
  const accent = ACCENTS[name];
  return accent.beat === null ? 0 : (accent.beat - (accent.stroke?.at ?? 0)) / played(feel, speed) / ACCENT.fps;
}

/** Seconds from firing an accent to the start of its head's stroke when its preparation is played: the head's wait, then the preparation. `speed` is the call's own. */
export function accentWindUp(name: AccentName, feel: AccentFeeling, speed = 1) {
  return ACCENTS[name].lag.head / ACCENT.fps + accentPrepare(name, feel, speed);
}

/** Seconds between firing an accent and its main beat under a feeling. A firing's own variation of up to a tenth of its length either way is not known ahead. */
export function accentLead(name: AccentName, feel: AccentFeeling, speed = 1) {
  return accentBeat(ACCENTS[name], 1 / played(feel, speed)) ?? 0;
}

/**
 * Fires an accent. `feel` is the feeling's place on the pad. It sets the
 * accent's size and speed (`accentFeel`). Each firing varies its size and length a
 * little. `random` as null leaves that out, for frames that must repeat.
 * `grand` makes the whole accent grander: the head and the body move that many
 * times as far, and the eyes by its square root. The library fires every accent at 1.
 * At 0 nothing fires and the answer is false.
 * Every number keeps its place and speed and is given new places to go to.
 * `skip` leaves out that many seconds of the accent's start. Each part still
 * waits its own frames, and what it would have done in the skipped time after
 * that is left out: each number goes straight to the place it had been sent to by then.
 * As "preparation" it leaves out exactly this firing's preparation, whatever length the firing has, and the
 * head goes into its stroke as soon as its own wait is over. The library fires every accent that way.
 * `options` is what the call sets for this firing: its size, its speed and its side.
 */
export function fireAccent(state: Accents, name: AccentName, feel: AccentFeeling, random: (() => number) | null = Math.random, grand = 1, skip: number | "preparation" = 0, options: AccentOptions = {}) {
  const asked = Math.max(0, options.size ?? 1);
  if (!(grand > 0) || !(asked > 0)) return false;
  const accent = ACCENTS[name];
  const vary = (spread: number) => (random ? 1 + spread * (2 * random() - 1) : 1);
  const felt = accentFeel(feel);
  const size = felt.size * asked * vary(ACCENT.sizeSpread);
  const length = vary(ACCENT.lengthSpread) / played(feel, options.speed);
  const left = skip === "preparation" ? ((accent.stroke?.at ?? 0) * length) / ACCENT.fps : skip;
  // An accent with a sideways move goes to the side asked for, or to the other side from the last one.
  let side = 1;
  if (Object.keys(accent.moves).some((channel) => SIDEWAYS.has(channel as Channel))) side = state.side = options.side ?? -state.side;
  let way = 1;
  if (accent.turns) {
    way = -(state.way[name] ?? -1);
    state.way[name] = way;
  }
  state.since = 0;
  /** Seconds after firing for a moment `frames` after a part that waits `lag` frames sets off, with the skipped time taken off after the wait. */
  const after = (lag: number, frames: number) => lag / ACCENT.fps + Math.max(0, (frames * length) / ACCENT.fps - left);
  // On its beat the accent sends a wave across the figure from the side the head moved from: from the crown down for a
  // stroke down, from the base up for a stroke up. An accent that takes over replaces the wave of the one before.
  const beat = accent.beat === null ? null : after(accent.lag.head, accent.beat);
  state.ripple =
    beat === null || !accent.stroke
      ? null
      : {
          from: after(accent.lag.head, accent.stroke.at),
          at: beat,
          up: -accent.stroke.way * way,
          across: accent.stroke.way === 0 ? side : 0,
          speed: 1 / length,
        };
  // The larger kinds are followed by a blink some of the time. A firing with no variation has none.
  state.blink = beat !== null && accent.blink && random && random() < accent.blink ? beat + (ACCENT.blinkAfter * length) / ACCENT.fps : null;
  for (const channel of CHANNELS) {
    const spring = state.springs[channel];
    if (channel === "squint") {
      // The eyes widen for a stroke up and narrow for a stroke down, by the share of full size the head's stroke goes.
      // A kind with wide eyes of its own, a kind that leans sideways and a kind with no stroke leave them alone.
      const stroke = accent.stroke;
      const reach = stroke ? Math.abs(accent.moves.nod?.find((moment) => moment.at === stroke.at)?.to ?? 0) : 0;
      if (!stroke || beat === null || stroke.way === 0 || accent.moves.wide || reach === 0) {
        spring.due = [{ time: 0, to: 0, hz: ACCENT.settle, damping: 1 }];
        continue;
      }
      spring.due = [
        { time: Math.max(0, after(accent.lag.head, stroke.at) - ACCENT.squintAhead), to: -stroke.way * way * reach * ACCENT.squint * size * Math.sqrt(grand), hz: ACCENT.squintHz / length, damping: ACCENT.squintDamping },
        { time: after(accent.lag.head, (accent.beat ?? 0) + ACCENT.squintHold), to: 0, hz: ACCENT.squintBack / length, damping: 1 },
      ];
      continue;
    }
    if (channel === "push") {
      // The colours get a short push on the accent's main frame.
      const at = beat;
      spring.due = at === null ? [{ time: 0, to: 0, hz: ACCENT.pushBack, damping: 1 }] : [{ time: at, to: size, hz: ACCENT.pushHz, damping: 1 }, { time: at + (ACCENT.pushFrames * length) / ACCENT.fps, to: 0, hz: ACCENT.pushBack, damping: 1 }];
      continue;
    }
    const moments = accent.moves[channel];
    // A number this accent does not move goes back to rest.
    if (!moments) {
      spring.due = [{ time: 0, to: 0, hz: ACCENT.settle, damping: 1 }];
      continue;
    }
    const part = PART[channel];
    const lag = part ? accent.lag[part] : 0;
    // The pause is a share and keeps its size. Everything else takes the firing's size.
    const more = part === "eyes" ? Math.sqrt(grand) : grand;
    const scale = ACCENT_FULL[channel] * (channel === "pause" ? 1 : size * (SIDEWAYS.has(channel) ? side : way) * more);
    // What was skipped is not played. The last place skipped is where the number goes as its part sets off.
    const played = moments.filter((moment, index) => index === moments.length - 1 || (moments[index + 1].at * length) / ACCENT.fps > left);
    spring.due = played.map((moment) => ({
      time: after(lag, moment.at),
      to: moment.to * scale,
      hz: Math.min(ACCENT.fastest, (moment.hz ?? ACCENT.hz) / length),
      damping: moment.damping ?? 1,
    }));
  }
  for (const other of ACCENT_NAMES) state.waits[other] = Math.max(0, state.waits[other] - 1);
  state.waits[name] = accent.rest;
  return true;
}

/** Accents asked for ahead of their word that have yet to fire: each with the seconds left until it does. */
export type Waiting = { name: AccentName; options: AccentOptions; wait: number }[];

/**
 * Takes an accent asked for `lead` seconds ahead of its word, so that the head's stroke starts as the word does.
 * With room for the whole preparation it waits in `waiting` and fires later with all of it. With less room it fires
 * now and leaves out the part of the preparation that does not fit. With no lead, or one shorter than the head's own
 * wait, it fires now with no preparation.
 */
export function askAccent(state: Accents, waiting: Waiting, name: AccentName, feel: AccentFeeling, lead: number | undefined, options: AccentOptions = {}, random: (() => number) | null = Math.random) {
  if (!lead || !(lead > 0)) return void fireAccent(state, name, feel, random, 1, "preparation", options);
  const whole = accentWindUp(name, feel, options.speed);
  if (lead >= whole) return void waiting.push({ name, options, wait: lead - whole });
  fireAccent(state, name, feel, random, 1, Math.min(accentPrepare(name, feel, options.speed), whole - lead), options);
}

/** Moves the waiting accents on by `dt` seconds and fires the ones that are due. A frame's own lateness comes off the start of the accent. */
export function dueAccents(state: Accents, waiting: Waiting, feel: AccentFeeling, dt: number, random: (() => number) | null = Math.random) {
  for (let i = 0; i < waiting.length; i++) {
    const next = waiting[i];
    next.wait -= dt;
    if (next.wait > 0) continue;
    waiting.splice(i--, 1);
    fireAccent(state, next.name, feel, random, 1, -next.wait, next.options);
  }
}

/** The wave the accent in flight has yet to send: seconds until its beat, and whether the head's stroke has begun. Null for none. */
export function accentRipple(state: Accents) {
  const ripple = state.ripple;
  return ripple ? { wait: ripple.at - state.since, begun: state.since >= ripple.from, up: ripple.up, across: ripple.across, speed: ripple.speed } : null;
}
/** The wave has set off, or been given up. */
export function rippleDone(state: Accents) {
  state.ripple = null;
}

/** True once, when the blink that follows the accent in flight is due. */
export function accentBlink(state: Accents) {
  if (state.blink === null || state.since < state.blink) return false;
  state.blink = null;
  return true;
}

/**
 * Says how loud the voice is just now, 0 to 1, or null for a voice with no words. `amount` is how many times its full
 * size the voice's movement is shown at: the feeling's size, in the library. Call it each frame while
 * the figure speaks, and with 0 when it does not.
 */
export function voicing(state: Accents, level: number | null, amount: number) {
  state.voice.level = level === null ? null : Math.min(1, Math.max(0, level));
  state.voice.amount = Math.max(0, amount);
}

/** How loud a voice with no words is, `clock` seconds in: a bump for each syllable, in phrases with a breath between. */
export function babble(clock: number) {
  const { syllables, phrases, breaths } = VOICE.babble;
  let into = clock % (phrases.reduce((sum, phrase) => sum + phrase, 0) + breaths.reduce((sum, breath) => sum + breath, 0));
  let turn = 0;
  while (into >= phrases[turn] + breaths[turn]) into -= phrases[turn] + breaths[turn++];
  if (into >= phrases[turn]) return 0;
  const bump = 0.5 - 0.5 * Math.cos(2 * Math.PI * syllables * into);
  return (0.75 + 0.25 * Math.sin(1.7 * clock)) * (0.4 + 0.6 * bump);
}

/** Moves a follower towards `to` for `step` seconds. */
function follow(spring: Follower, to: number, hz: number, damping: number, step: number) {
  const w = 2 * Math.PI * hz;
  spring.speed = (spring.speed + w * w * (to - spring.value) * step) / (1 + 2 * damping * w * step);
  spring.value += spring.speed * step;
}

/** What the voice adds to the head just now: radians it dips and tips, and units it rises. */
function voiceHead(state: Accents) {
  const { head, phrase, tilt } = state.voice;
  return { nod: VOICE.nod * head.value, lift: VOICE.rise * phrase.value - VOICE.drop * head.value, roll: VOICE.roll * tilt.value };
}

/** Sends every number back to rest from where it is when the activity changes. */
export function calmAccents(state: Accents) {
  state.ripple = null;
  state.blink = null;
  state.voice.level = 0;
  for (const channel of CHANNELS) {
    const spring = state.springs[channel];
    if (!spring.due.length && spring.to === 0) continue;
    spring.due = [];
    spring.to = 0;
    spring.hz = ACCENT.settle;
    spring.damping = 1;
  }
}

/** Puts every number at rest at once. For a still. */
export function restAccents(state: Accents) {
  calmAccents(state);
  for (const channel of CHANNELS) state.springs[channel].value = state.springs[channel].speed = 0;
  state.trail.x = state.trail.y = state.trail.vx = state.trail.vy = 0;
  state.swell.value = state.swell.speed = 0;
  const voice = state.voice;
  for (const spring of [voice.quick, voice.head, voice.phrase, voice.tilt]) spring.value = spring.speed = 0;
  voice.quiet = VOICE.breath;
}

/** How far the head and body have travelled under the accent and the voice, down and across. A full-size move is about 1. */
export function accentTravel(state: Accents) {
  const now = state.springs;
  const voice = voiceHead(state);
  return {
    down: (FOLLOW.nod * (now.nod.value + voice.nod)) / ACCENT_FULL.nod - (FOLLOW.lift * (now.lift.value + voice.lift)) / ACCENT_FULL.lift + (FOLLOW.sag * now.sag.value) / ACCENT_FULL.sag,
    across: (FOLLOW.roll * (now.roll.value + voice.roll)) / ACCENT_FULL.roll + (FOLLOW.turn * now.turn.value) / ACCENT_FULL.turn + (FOLLOW.sway * now.sway.value) / ACCENT_FULL.sway,
  };
}

/** Moves every number on by `dt` seconds, in small equal steps. */
export function accenting(state: Accents, dt: number) {
  if (dt <= 0) return;
  const steps = Math.ceil(dt / ACCENT.step);
  const step = dt / steps;
  for (let i = 0; i < steps; i++) {
    state.since += step;
    for (const channel of CHANNELS) {
      const spring = state.springs[channel];
      while (spring.due.length && spring.due[0].time <= state.since) {
        const next = spring.due.shift() as Due;
        spring.to = next.to;
        spring.hz = next.hz;
        spring.damping = next.damping;
      }
      const w = 2 * Math.PI * spring.hz;
      // The damping is taken at the end of the step. Taken at the start, a fast spring shakes.
      spring.speed = (spring.speed + w * w * (spring.to - spring.value) * step) / (1 + 2 * spring.damping * w * step);
      spring.value += spring.speed * step;
    }
    // The voice. Its springs follow how loud it is, and a phrase that starts after a breath tips the head the other way.
    const voice = state.voice;
    voice.clock += step;
    const loud = voice.level === null ? babble(voice.clock) : voice.level;
    if (loud > 0) {
      if (voice.quiet >= VOICE.breath) voice.side = -voice.side;
      voice.quiet = 0;
    } else voice.quiet += step;
    const talking = voice.quiet < VOICE.breath ? voice.amount : 0;
    follow(voice.quick, loud * voice.amount, VOICE.hz, 1, step);
    follow(voice.head, loud * voice.amount, VOICE.headHz, VOICE.headDamping, step);
    follow(voice.phrase, talking, VOICE.phraseHz, 1, step);
    follow(voice.tilt, talking * voice.side, VOICE.phraseHz, 1, step);
    // The trail chases where the head and body have got to.
    const { down, across } = accentTravel(state);
    const trail = state.trail;
    const w = 2 * Math.PI * FOLLOW.hz;
    trail.vx = (trail.vx + w * w * (across - trail.x) * step) / (1 + 2 * FOLLOW.damping * w * step);
    trail.vy = (trail.vy + w * w * (down - trail.y) * step) / (1 + 2 * FOLLOW.damping * w * step);
    trail.x += trail.vx * step;
    trail.y += trail.vy * step;
    // The swell chases how far that is, whichever way.
    const swell = state.swell;
    swell.speed = (swell.speed + w * w * (Math.sqrt(down * down + across * across) - swell.value) * step) / (1 + 2 * FOLLOW.damping * w * step);
    swell.value += swell.speed * step;
  }
  // A spring only ever approaches rest. Close enough is put exactly there.
  for (const channel of CHANNELS) {
    const spring = state.springs[channel];
    const near = ACCENT.rest * ACCENT_FULL[channel];
    if (!spring.due.length && spring.to === 0 && Math.abs(spring.value) < near && Math.abs(spring.speed) < 10 * near) spring.value = spring.speed = 0;
  }
  // The voice too, once it is silent.
  const voice = state.voice;
  if (voice.level === 0 && voice.quiet >= VOICE.breath)
    for (const spring of [voice.quick, voice.head, voice.phrase, voice.tilt]) if (Math.abs(spring.value) < ACCENT.rest && Math.abs(spring.speed) < 10 * ACCENT.rest) spring.value = spring.speed = 0;
  // The trail too, once the head and body are at rest.
  const { down, across } = accentTravel(state);
  const trail = state.trail;
  if (down === 0 && across === 0 && Math.max(Math.abs(trail.x), Math.abs(trail.y)) < FOLLOW.rest && Math.max(Math.abs(trail.vx), Math.abs(trail.vy)) < 10 * FOLLOW.rest) trail.x = trail.y = trail.vx = trail.vy = 0;
  const swell = state.swell;
  if (down === 0 && across === 0 && Math.abs(swell.value) < FOLLOW.rest && Math.abs(swell.speed) < 10 * FOLLOW.rest) swell.value = swell.speed = 0;
}

/** What the trail does to the loose parts just now. With the trail at rest every number is 0. */
export type Layers = {
  /** Added to how far the colours have travelled across, up and round. */
  flowX: number;
  flowY: number;
  swirl: number;
  /** What the fine spikes' height is multiplied by. 1 at rest. */
  fur: number;
  /** How far the spikes that are up slide across and up, in ball radii. */
  slideX: number;
  slideY: number;
};
export const newLayers = (): Layers => ({ flowX: 0, flowY: 0, swirl: 0, fur: 1, slideX: 0, slideY: 0 });

/**
 * Writes the follow-through into `out`. The colour field slides the way the head went, late, and comes back:
 * the slide is an offset on the colours' travel and is never added into it.
 * The fine spikes stand taller while the head is away from rest and dip a little under their height as it settles,
 * and the ones the waves have raised slide the way the head went, as the colours do.
 */
export function accentLayers(state: Accents, out: Layers): Layers {
  const { x, y } = state.trail;
  // The most is kept by how far the trail is from rest, across and down together. One way alone, it is that way's own.
  const far = Math.hypot(x, y);
  const kept = (each: number, most: readonly [number, number]) => (far > 0 ? held(each * far, most) / far : each);
  const colour = kept(FOLLOW.colour, FOLLOW.colourMost);
  const front = kept(FOLLOW.front, FOLLOW.frontMost);
  // More travel up moves the colours up, and the trail counts down as positive.
  out.flowX = colour * x;
  out.flowY = -colour * y;
  out.swirl = FOLLOW.swirl * out.flowY;
  const swell = FOLLOW.fur * state.swell.value;
  // The voice stands them taller on each syllable.
  out.fur = (1 + held(swell, swell < 0 ? FOLLOW.furLeast : FOLLOW.furMost)) * (1 + VOICE.fur * Math.max(0, state.voice.quick.value));
  out.slideX = front * x;
  out.slideY = -front * y;
  return out;
}

/** The share of its own motion the figure has stopped, 0 to 1. */
export const accentPause = (state: Accents) => Math.min(1, Math.max(0, state.springs.pause.value));
/** How many times its speed is added to the colours' flow just now. */
export const accentPush = (state: Accents) => ACCENT.flowPush * Math.max(0, state.springs.push.value) + VOICE.push * Math.max(0, state.voice.quick.value);
/**
 * The head's turn to the side with the accent's on top, as a share of its full turn towards the pointer. `own` is the turn it has
 * from the pointer. The two together go no further than a fifth of a turn past a full one, or past `own` when that is further. With no accent it is `own` exactly.
 */
export function accentTurn(state: Accents, own: number) {
  const free = Math.max(1, Math.abs(own));
  return held(own + held(state.springs.turn.value, ACCENT.turnMost), [free, free + 0.2]);
}
/** How far the shoulders have shifted sideways, in units. */
export const accentSway = (state: Accents) => state.springs.sway.value;

/**
 * Keeps a number under `most`, either side of 0. Up to `free` it is returned as it is.
 * Past that the rest is eased in: the number never reaches `most` and never turns a corner. 0 gives 0.
 */
export function held(value: number, [free, most]: readonly [number, number]) {
  const size = Math.abs(value);
  return size <= free ? value : Math.sign(value) * (free + (most - free) * Math.tanh((size - free) / (most - free)));
}

/** Writes a feeling with the accent's offsets on top into `out`. At rest `out` is the feeling exactly. */
export function accented(feeling: Feeling, state: Accents, out: Feeling): Feeling {
  copyInto(feeling, out);
  const now = state.springs;
  const wide = held(now.wide.value, ACCENT.wideMost);
  const squint = held(now.squint.value, ACCENT.squintMost);
  const voice = voiceHead(state);
  out.nod += now.nod.value + voice.nod;
  out.lift += now.lift.value + voice.lift;
  out.roll += now.roll.value + voice.roll;
  out.gazeX += held(now.gazeX.value, ACCENT.gazeMost);
  out.gazeY += held(now.gazeY.value, ACCENT.gazeMost);
  out.eyeSize *= (1 + ACCENT.wideSize * wide) * (1 + ACCENT.squintSize * squint);
  out.eyeTall *= (1 + ACCENT.wideTall * wide) * (1 + ACCENT.squintTall * squint);
  out.lidTop += ACCENT.wideLids * wide;
  out.lidBottom += ACCENT.wideLids * wide;
  out.sag += now.sag.value - VOICE.shoulders * state.voice.phrase.value;
  out.lean += now.lean.value + VOICE.lean * state.voice.phrase.value;
  return out;
}

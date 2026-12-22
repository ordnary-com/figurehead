# Reference

Everything Figurehead can do. For an introduction, see the [README](../README.md).

## Usage

The examples on this page use React. The figurehead and its methods are the same in every framework. [Other frameworks](#other-frameworks) lists what differs.

`@ordnary/figurehead` needs React 18 or 19 and a browser with WebGL.

```sh
npm install @ordnary/figurehead
```

```tsx
'use client'

import { useState } from 'react'
import { Figurehead, createFigurehead } from '@ordnary/figurehead'

export function Face() {
  const [figurehead] = useState(() => createFigurehead({ figure: 'visitor' }))

  function acknowledge() {
    figurehead.listen()
    figurehead.feel('warm', { hold: 2 })
    figurehead.accent('soft-nod')
  }

  return (
    <>
      <div style={{ width: 320, height: 320 }}>
        <Figurehead figurehead={figurehead} />
      </div>
      <button type="button" onClick={acknowledge}>Say hello</button>
    </>
  )
}
```

Create the store once with `createFigurehead`. Call its methods from the events your app already receives.

`<Figurehead>` renders the avatar on a canvas that fills its parent element. The canvas background is transparent.

On the server, `<Figurehead>` renders an empty canvas. Drawing starts in the browser once the component mounts. In the Next.js App Router, create the figurehead in a client component.

[Feelings](#feelings) · [Activities](#activities) · [Gaze](#gaze) · [Framing](#framing) · [Characters](#characters) · [Listening](#listening) · [Waiting](#waiting) · [Speech](#speech) · [Agent tool](#using-figurehead-with-an-agent) · [API reference](#api-reference)

## Feelings

Figurehead has eleven feelings. The picture shows each one on the `visitor` figure. The pictures on this page use [custom colours](#colours). The [live demo](https://figurehead.ordnary.com) shows the colours Figurehead comes with.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/feelings-still.webp">
    <img src="../.github/readme/feelings.webp" width="880" alt="The visitor figure in all eleven feelings: calm, warm, curious, unsure, delighted, startled, angry, deflated, docile, disdainful and neutral">
  </picture>
</p>

Their names are `calm`, `warm`, `curious`, `unsure`, `delighted`, `startled`, `angry`, `deflated`, `docile`, `disdainful` and `neutral`.

```ts
figurehead.feel('curious')                 // stays until the next feel call
figurehead.feel('delighted', { hold: 2 })  // returns to the resting mood after 2 seconds
figurehead.feel('startled', { over: 0.3 }) // the transition takes 0.3 seconds
figurehead.feel(null)                      // ends the feeling and returns to the resting mood

figurehead.setRestingMood('warm')
```

The resting mood is the feeling the avatar returns to when another feeling ends. The default is `neutral`. You can set it with the `restingMood` option or change it later with `setRestingMood`.

You can also give a point between feelings. Each coordinate runs from −1 to 1.

```ts
figurehead.feel('delighted', { over: 0.4, hold: 5, settleMotion: true })
figurehead.feel({ pleasure: 0.7, arousal: 0.6, dominance: 0.3 }, { settleMotion: true })
```

| Option | Effect | Default |
|---|---|---|
| `over` | Seconds to ease into the feeling, from 0.2 to 2. Changing activity leaves this timing alone. | 0.7 |
| `hold` | Seconds from the call until the return to the resting mood begins. The transition counts towards this time. | Stay until changed |
| `settleMotion` | After the transition, let repeated bouncing, trembling and eye darts quieten. The expression, colours and spikes stay. | `false` |

These options apply to one call. Both a name and a point accept the same options.

## Activities

```ts
figurehead.idle()
figurehead.listen()
figurehead.think()
figurehead.speak()
figurehead.work()
```

An activity is what your agent is doing right now. Activities are set separately from feelings. A figurehead can be thinking and curious at the same time.

Each method sets one activity. In `figurehead.state` and in presets, the five activities are named `idle`, `listening`, `thinking`, `speaking` and `working`.

While the activity is `working`, the avatar gathers into a ball. This happens once the work has lasted 0.6 seconds. Work that ends sooner never shows the ball. Pass `ballWhileWorking: false` to keep the avatar in its usual form. You can also switch forms yourself with `figurehead.form('ball')` and `figurehead.form('figure')`.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/activities-still.webp">
    <img src="../.github/readme/activities.webp" width="880" alt="One character idle, listening, thinking and speaking, and gathered into a ball while working">
  </picture>
</p>

## Gaze

Pass a React ref to `target` when your agent refers to something on screen. The eyes move first. The head and shoulders follow. The app chooses the element and decides when to release it.

```tsx
'use client'

import { useRef, useState } from 'react'
import { Figurehead, type FigureheadStore } from '@ordnary/figurehead'

export function Departure({ figurehead }: { figurehead: FigureheadStore }) {
  const train = useRef<HTMLButtonElement>(null)
  const [selected, select] = useState(false)

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <Figurehead figurehead={figurehead} target={selected ? train : null} style={{ width: 160, height: 160 }} />
      <button ref={train} type="button" aria-pressed={selected} onClick={() => select(!selected)}>
        09:40 to Brighton
      </button>
    </div>
  )
}
```

The avatar follows the element as the page moves. Clear the target or unmount the element to resume pointer following. With `followPointer: false` the avatar faces forward until you give it a target.

For an exact turn, pass coordinates. Both axes run from −1 to 1. Positive `x` faces the viewer's right and positive `y` looks up.

```tsx
<Figurehead figurehead={figurehead} target={{ x: -0.5, y: 0 }} />
```

Upgrading from 0.1.x? Rename the `pose` prop to `target`. Your coordinates stay the same.

The picture shows nine values of `x` from -1 to 1. `y` is 0 in each.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/turns-still.webp">
    <img src="../.github/readme/turns.webp" width="880" alt="The visitor figure with its head turned in nine steps from the viewer's left to the viewer's right, each labelled with its x value">
  </picture>
</p>

## Framing

Use `framing="face"` for an avatar beside a message. The default is `"bust"` at every size. Each view of a store can have its own framing and target.

```tsx
<Figurehead figurehead={figurehead} framing="face" style={{ width: 32, height: 32 }} />
```

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/framing-still.webp">
    <img src="../.github/readme/framing.webp" width="880" alt="Three characters, each shown as a bust and as a close crop of the face">
  </picture>
</p>

## Characters

A character is a head on a body. Figurehead comes with seven named characters, called figures.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/figures-still.webp">
    <img src="../.github/readme/figures.webp" width="880" alt="The seven figures: keeper, visitor, sprout, sentinel, lantern, flame and warden">
  </picture>
</p>

| Figure | Head | Body |
| --- | --- | --- |
| `keeper` | `small` | `mountain` |
| `visitor` | `capsule` | `slight` |
| `sprout` | `big` | `slight` |
| `sentinel` | `block` | `square` |
| `lantern` | `pebble` | `column` |
| `flame` | `drop` | `taper` |
| `warden` | `dome` | `square` |

```ts
createFigurehead({ figure: 'flame' })
createFigurehead({ figure: 'flame', body: 'column' }) // the flame figure's head on the column body
createFigurehead({ head: 'loaf', body: 'taper' })

figurehead.character({ figure: 'sentinel' })
figurehead.character({ head: 'dome' })
```

`createFigurehead` needs a `figure`, or a `head` and a `body`. If you pass a `figure` with a `head` or a `body`, that part replaces the figure's own. `figurehead.character` changes the character later and keeps any part you leave out.

There are eighteen heads. The picture shows each one on the `slight` body.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/heads-still.webp">
    <img src="../.github/readme/heads.webp" width="880" alt="The eighteen heads: small, capsule, big, block, pebble, drop, dome, loaf, orb, egg, cube, tower, shield, gem, bell, cap, cup and bean">
  </picture>
</p>

Their names are `small`, `capsule`, `big`, `block`, `pebble`, `drop`, `dome`, `loaf`, `orb`, `egg`, `cube`, `tower`, `shield`, `gem`, `bell`, `cap`, `cup` and `bean`.

There are thirteen bodies. The picture shows each one with the `capsule` head.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/bodies-still.webp">
    <img src="../.github/readme/bodies.webp" width="880" alt="The thirteen bodies: mountain, column, square, longneck, slight, shrug, taper, cloak, barrel, vase, peg, collar and boulder">
  </picture>
</p>

Their names are `mountain`, `column`, `square`, `longneck`, `slight`, `shrug`, `taper`, `cloak`, `barrel`, `vase`, `peg`, `collar` and `boulder`.

Any head can be combined with any body. That makes 234 characters. The grid shows all of them. The bodies run across the top and the heads down the side.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="../.github/readme/cast-still.webp">
    <img src="../.github/readme/cast.webp" width="880" alt="A grid of all 234 characters, with the thirteen bodies across the top and the eighteen heads down the side">
  </picture>
</p>

## Colours

```ts
createFigurehead({
  figure: 'visitor',
  colours: {
    // Rotates every colour around the colour wheel, in degrees.
    turn: 40,
    // Tints every colour towards this one.
    tint: '#3b6cff',
    // Replaces a feeling's colours. List them from the top of the head to the bottom of the body.
    feelings: {
      calm: ['#9fd8ff', '#3b6cff', '#1b2a6b'],
    },
  },
})
```

`turn`, `tint` and `feelings` are all optional. When you use more than one, Figurehead applies a feeling's replacement colours first, then `turn`, then `tint`.

## Presets and state

```ts
const figurehead = createFigurehead({
  figure: 'visitor',
  presets: {
    greeting: { feeling: 'delighted', hold: 2 },
    searching: { activity: 'working', spikiness: 0.6 },
  },
})

figurehead.load('greeting')
figurehead.load({ feeling: 'curious', activity: 'listening' })
```

`figurehead.load` applies several changes in one update. It takes the name of a preset or a preset object. A preset can set `feeling`, `hold`, `activity`, `spikiness`, `figure`, `head` and `body`.

You can still set any feeling or activity after loading a preset. Save `figurehead.state` as JSON and pass it to `load` to restore the character. View props, live voice levels, accents and transition settings stay outside this snapshot.

```json
{
  "head": "capsule",
  "body": "slight",
  "restingMood": { "pleasure": 0, "arousal": 0, "dominance": 0 },
  "feeling": null,
  "activity": "idle",
  "form": "figure",
  "spikiness": 0.3
}
```

`feeling` is `null` while the avatar is in its resting mood. Otherwise it is a point with one extra field, `until`. `until` is a Unix timestamp in milliseconds for when the feeling ends, or `null` if the feeling has no end.

`figurehead.subscribe(listener)` calls `listener` after every change and returns an unsubscribe function. In React, `useFigurehead(figurehead)` returns the current state and re-renders your component when it changes.

## Listening

```ts
figurehead.listen()
figurehead.accent('soft-nod')
```

While listening, you can ask for `soft-nod`, `double-nod`, `shake`, `tilt` or `glance`. Call `accent` when you want the gesture. Calling it without a name has no effect while listening.

Use `glance` for a quick sideways look. Use [`target`](#gaze) to look at a specific element.

## Waiting

While idle, the avatar can look around, greet the user or react to something on the page. Ask for a gesture by name:

```ts
figurehead.idle()
figurehead.accent('look-around')
```

| Gesture | What it does | When to use it |
|---|---|---|
| `look-around` | Looks to one side, then the other | Now and then during a long wait |
| `look-up`, `look-down` | Looks at something above or below | To point at a menu, a field or a button |
| `double-take` | Looks, looks back, then stares | Something unexpected |
| `double-nod` | Two nods | Yes, or got it |
| `bow` | A bow | Hello, thank you or goodbye |
| `wiggle` | A little dance | Good news |
| `hop` | A small jump | Appearing on the page, or a success |
| `sigh` | A deep breath out | A failure, or relief |
| `doze` | Nods off and wakes with a start | A very long wait |

`soft-nod`, `shake`, `tilt`, `glance` and `look-away` work while idle too. All of these also work during speech. Figurehead never plays one by itself, so your app decides when. A feeling with high arousal, such as `delighted`, makes them larger and faster. Pass `speed` and `size` to adjust that.

## Speech

Call `speak()` when your agent starts talking. While the audio plays, pass its volume to `voice` and mark stressed words with `accent`.

```ts
figurehead.speak()

// Call this as the audio plays, with the current volume from 0 to 1.
figurehead.voice(level)

// Call this when a stressed word starts. The avatar makes one small, quick movement.
figurehead.accent('hard-nod')
figurehead.accent('glance', { side: 'left' })
figurehead.accent('shake', { size: 1.5, speed: 0.8 })

// Call this ahead of the word. The avatar winds up first and the main movement starts 0.3 seconds later.
figurehead.accent('hard-nod', { lead: 0.3 })
```

When you call `voice`, the avatar moves with the volume of each word. If you never call it, the avatar moves to a rhythm of its own while speaking.

While speaking, all [twenty-five accents](#names) are available. Call `figurehead.accent()` to let Figurehead choose one of the fifteen made for stressed words. Changing activity cancels pending gestures. Accents only play once the figure has returned from the ball.

The settings and their ranges are listed under [Accent settings](#accent-settings).

## Using Figurehead with an agent

`expressTool` creates a tool that a language model can call to show a feeling. It returns a name, a description, a JSON Schema and a `run` function.

The model passes the feeling as three numbers from -1 to 1, named `pleasure`, `arousal` and `dominance`. The description tells the model where each of the eleven named feelings sits on those three axes. The model can also ask for a gesture such as `tilt` or `shake`.

The tool does not set the activity. Your app calls `listen()`, `think()`, `speak()`, `work()` and `idle()` as the conversation moves along.

```ts
import { expressTool } from '@ordnary/figurehead'

const express = expressTool(figurehead)
```

Pass `express.name`, `express.description` and `express.schema` to your model provider in the format it expects. When the model calls the tool, pass its input to `express.run`. `run` never throws. It returns a string that you send back to the model as the tool result.

```ts
// When the model calls the tool. Its input looks like { pleasure: 0.8, arousal: 0.6, dominance: -0.4 }.
const result = express.run(input)
// "Showing pleasure 0.8, arousal 0.6, dominance -0.4, nearest to curious."

// As the conversation moves along.
figurehead.listen()  // the user is talking
figurehead.think()   // the request has been sent
figurehead.speak()   // audio playback starts
figurehead.work()    // another tool is running
figurehead.idle()    // the reply has finished
```

Run the tool when its input is complete. The feeling applies immediately. Gestures follow the same rules as `accent()`. If the agent is thinking, a gesture is skipped. For a gesture timed to a spoken word, call `accent()` from the playback event.

## What Figurehead handles

- Figurehead draws the avatar and animates changes to its feeling and activity. It handles gaze and plays gestures while idle, listening or speaking.
- A feeling can be given as three numbers, pleasure, arousal and dominance. Figurehead turns them into a look by blending the named feelings near that point.
- For agents there is one tool, created by `expressTool`. A model calls it to set those three numbers, and it can ask for a gesture in the same call.

## What you handle

- What the agent feels is decided outside Figurehead. With `expressTool`, the model picks the numbers. How well it picks depends on the model, its prompt and its settings.
- Figurehead does not record or play audio. Your app measures the volume and passes it to `voice`. It also calls `accent` when a stressed word starts.
- Timing comes from your app. A feeling, an activity or an accent starts when you call its method.
- The fine-tuning is up to you. To make the avatar work well in a product, you choose the character and the resting mood. You also decide how often the feeling changes and how large the accents are.

One test with a realtime voice model compared two settings of the model's thinking effort. At high effort, the feelings the model chose were more accurate and more expressive than at low effort.

## API reference

`@ordnary/figurehead` exports ten values and sixteen types.

### Exports

| Export | Description |
|---|---|
| `Figurehead` | The component that renders a figurehead |
| `useFigurehead(figurehead)` | A hook that returns the current state and re-renders when it changes |
| `createFigurehead(options)` | Creates a figurehead and returns an object with its state and its methods |
| `expressTool(figurehead)` | Creates the tool a language model calls to show a feeling |
| `FEELING_NAMES` | The names of the eleven feelings, as an array |
| `ACTIVITY_NAMES` | The names of the five activities, as an array |
| `ACCENT_NAMES` | The names of the twenty-five accents, as an array |
| `FIGURE_NAMES` | The names of the seven figures, as an array |
| `HEAD_NAMES` | The names of the eighteen heads, as an array |
| `BODY_NAMES` | The names of the thirteen bodies, as an array |

### Types

| Type | Description |
|---|---|
| `FigureheadOptions` | The options `createFigurehead` takes |
| `FigureheadStore` | The object `createFigurehead` returns |
| `FigureheadState` | The type of `figurehead.state` |
| `Preset` | A set of changes for `load` |
| `Form` | `'figure' \| 'ball'` |
| `AccentSettings` | The settings `accent` takes |
| `Colours` | The type of the `colours` option |
| `ExpressTool` | The object `expressTool` returns |
| `Pad` | A point, `{ pleasure, arousal, dominance }` |
| `Vec` | A pair, `{ x, y }`, for an exact `target`. |
| `FeelingName`, `Activity`, `AccentName`, `FigureName`, `HeadName`, `BodyName` | A string union of the names in each list |

### Options

`createFigurehead(options)` takes these options.

| Option | Description | Default |
|---|---|---|
| `figure`, or `head` and `body` | The character | Required |
| `restingMood` | The feeling the avatar rests in, as a name or a point | `neutral` |
| `spikiness` | How tall the spikes stand, from 0 to 1 | 0.3 |
| `ballWhileWorking` | Whether the avatar gathers into a ball while working | `true` |
| `followPointer` | Whether the head and eyes follow the pointer | `true` |
| `colours` | Changes to the feelings' colours | The built-in colours |
| `presets` | Named sets of changes, for `load` | None |

`createFigurehead` throws if the character is missing or if a name is unknown. The error message names the option.

### Methods

`createFigurehead` returns a figurehead. It has a `state` property and these methods.

| Method | Description |
|---|---|
| `figurehead.state` | The current state. It is a new object after every change. |
| `figurehead.subscribe(listener)` | Calls `listener` after every change. Returns an unsubscribe function. |
| `figurehead.feel(feeling, { hold, over, settleMotion })` | Set a feeling by name or point. Pass `null` to begin returning to the resting mood. See [feeling options](#feelings). |
| `figurehead.setRestingMood(mood)` | Changes the resting mood. `mood` is a name or a point. |
| `figurehead.idle()` | Sets the activity to `idle` |
| `figurehead.listen()` | Sets the activity to `listening` |
| `figurehead.think()` | Sets the activity to `thinking` |
| `figurehead.speak()` | Sets the activity to `speaking` |
| `figurehead.work()` | Sets the activity to `working`. The ball appears once the work has lasted 0.6 seconds. |
| `figurehead.accent(kind, settings)` | Plays a gesture. All of them are available during speech. [Listening](#listening) and [waiting](#waiting) accept some of them by name. See [Accent settings](#accent-settings). Throws for an unknown kind or an invalid setting. |
| `figurehead.voice(level)` | Sets the current volume of the voice, from 0 to 1. `null` returns the avatar to its own speaking rhythm. Any change of activity does the same. The level is not part of the state, and setting it does not call listeners. |
| `figurehead.form(form)` | Switches the form to `'figure'` or `'ball'` manually |
| `figurehead.character({ figure, head, body })` | Changes the character. Any part you leave out stays the same. The feeling stays the same too. Throws for an unknown name. |
| `figurehead.setSpikiness(spikiness)` | Changes how tall the spikes stand, from 0 to 1 |
| `figurehead.load(preset)` | Applies a set of changes in one update. `preset` is a preset's name, a preset object, or a whole state object read from `figurehead.state`. Throws for an unknown name or an invalid field. |

Calling an activity method when that activity is already set does nothing.

### Accent settings

| Setting | Description | Range |
|---|---|---|
| `size` | How large the movement is, as a multiple of its normal size | 0 to 3 |
| `speed` | How fast it plays. At 2 it takes half as long. | 0.25 to 4 |
| `side` | Which way a sideways movement goes, as the viewer sees it | `'left'` or `'right'` |
| `lead` | Seconds from the call until the main movement starts | 0 to 2 |

Without `side`, each sideways movement goes the opposite way from the previous one.

### State

| Field | Description |
|---|---|
| `head` | The name of the head |
| `body` | The name of the body |
| `restingMood` | The resting mood, as a point |
| `feeling` | The feeling currently showing, as a point with `until`, or `null` |
| `activity` | The name of the activity |
| `form` | `'figure'` or `'ball'` |
| `spikiness` | How tall the spikes stand, from 0 to 1 |

### Props

`<Figurehead>` takes these props.

| Prop | Description |
|---|---|
| `figurehead` | The figurehead to render |
| `target` | A React ref to a DOM element or a fixed `{ x, y }` turn. Clear with `null` or omit to use the pointer setting. |
| `framing` | `"bust"` (default) or `"face"` for a close crop. |
| `still` | Renders still frames. The avatar does not animate, blink or follow the pointer. |
| `className`, `style` | Passed to the canvas element |
| `label` | The accessible label a screen reader reads for the canvas |

The default `label` is "A figure with two glowing eyes".

When the user's system asks for reduced motion, the component renders still frames.

### Other frameworks

| Import from | Component | Versions |
|---|---|---|
| `@ordnary/figurehead` | `<Figurehead>` | React 18 and 19, Next.js |
| `@ordnary/figurehead/angular` | `<ordnary-figurehead>`, exported as `Figurehead` | Angular 20 and later |
| `@ordnary/figurehead/vue` | `<Figurehead>` | Vue 3.3 and later |
| `@ordnary/figurehead/engine` | None. Use `mountFigurehead`. | No framework |

The Angular and Vue components take `figurehead`, `target`, `framing`, `still` and `label`, as in [Props](#props). Set `class` and `style` on the component itself. `target` also takes a DOM element. In Angular, pass a template variable such as `#button`, or the `nativeElement` of an `ElementRef`. In Vue, pass the value of a template ref.

These three entry points export everything `@ordnary/figurehead` does, except `useFigurehead`. Use `figurehead.subscribe` to follow the state. They also export `mountFigurehead`.

`mountFigurehead(canvas, figurehead, options)` draws on a canvas you made yourself. `options` can hold `target`, `framing` and `still`. It returns an object with two methods: `update(options)` replaces the options, and `destroy()` stops drawing. It renders still frames when the user's system asks for reduced motion. In Svelte:

```svelte
<script>
  import { onMount } from 'svelte'
  import { createFigurehead, mountFigurehead } from '@ordnary/figurehead/engine'

  const figurehead = createFigurehead({ figure: 'visitor' })
  let canvas

  onMount(() => {
    const view = mountFigurehead(canvas, figurehead)
    return () => view.destroy()
  })
</script>

<canvas bind:this={canvas} role="img" aria-label="Assistant" style="width: 160px; height: 160px"></canvas>
```

### The agent tool

`expressTool(figurehead)` returns an object with these properties.

| Property | Description |
|---|---|
| `name` | The tool's name, `express` |
| `description` | Text that tells the model what the tool does and when to call it |
| `schema` | The tool's input, as JSON Schema |
| `run(input)` | Shows what the model sent and returns a string for the model. `input` is an object or a JSON string. It never throws. |

The model sends these fields.

| Field | Description | Range |
|---|---|---|
| `pleasure` | How pleasant the feeling is | -1 to 1 |
| `arousal` | How alert or excited it is | -1 to 1 |
| `dominance` | How in control it is | -1 to 1 |
| `hold` | Seconds the feeling shows before the avatar returns to its resting mood. Without it, the feeling stays until the next call. | 0.3 to 60 |
| `gesture` | One accent when the tool runs. Listening accepts `soft-nod`, `double-nod`, `shake`, `tilt` or `glance`. Idle accepts the gestures under [Waiting](#waiting). Speaking accepts all of them. | A name in `ACCENT_NAMES` |

The three numbers are required. A number outside its range is clamped to the nearest end.

### Names

| Export | Names |
|---|---|
| `FEELING_NAMES` | `calm`, `warm`, `curious`, `unsure`, `delighted`, `startled`, `angry`, `deflated`, `docile`, `disdainful`, `neutral` |
| `ACTIVITY_NAMES` | `idle`, `listening`, `thinking`, `speaking`, `working` |
| `ACCENT_NAMES` | `up-nod`, `hard-nod`, `soft-nod`, `small-beat`, `eye-lead`, `body-lift`, `reverse`, `gap`, `hold`, `take`, `shake`, `tilt`, `look-away`, `glance`, `lean-in`, `look-around`, `look-up`, `look-down`, `double-take`, `double-nod`, `bow`, `wiggle`, `hop`, `sigh`, `doze` |
| `FIGURE_NAMES` | `keeper`, `visitor`, `sprout`, `sentinel`, `lantern`, `flame`, `warden` |
| `HEAD_NAMES` | `small`, `capsule`, `big`, `block`, `pebble`, `drop`, `dome`, `loaf`, `orb`, `egg`, `cube`, `tower`, `shield`, `gem`, `bell`, `cap`, `cup`, `bean` |
| `BODY_NAMES` | `mountain`, `column`, `square`, `longneck`, `slight`, `shrug`, `taper`, `cloak`, `barrel`, `vase`, `peg`, `collar`, `boulder` |

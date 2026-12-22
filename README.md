<img src=".github/assets/icon.png" alt="Ordnary" width="72">

<a href="package.json"><img src="https://img.shields.io/badge/npm-v0.2.0-CB3837?logo=npm&logoColor=white" alt="npm version"></a>
<a href="https://discord.ordnary.com"><img src="https://img.shields.io/badge/Discord-join-5865F2?logo=discord&logoColor=white" alt="Discord"></a>

Figurehead gives your AI assistant an animated face. It has components for React, Next.js, Angular and Vue. People can see when it is listening, when it is thinking and how it feels about what it says, instead of watching a row of loading dots.

You tell it what the assistant is doing, and it moves to match. It leans in while it listens and nods when you ask it to, gathers into a ball while it works, and moves with the volume of a voice when it speaks. It can follow the pointer or look at the part of the page it is talking about. There are eleven feelings, and it can show every point in between. A language model can also choose the feeling itself, through a tool you add to your agent.

Start with one of seven ready-made characters, or combine eighteen heads and thirteen bodies into your own, in the colours of your brand. The avatar is drawn live with WebGL, so there are no image or video files to host. It works as a small picture beside a chat message or as a larger figure on the page.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/gaze-still.webp">
    <img src=".github/readme/gaze.webp" width="880" alt="Five characters in different colours, all following a moving pink dot with their eyes and heads">
  </picture>
</p>

We made Figurehead at Ordnary for our own support chat. This is Bobby, the assistant you meet there:

<img src=".github/assets/bobby.png" alt="Bobby's avatar: a round blue head with two bright, cheerful eyes" width="200">

See it move in the [live demo](https://figurehead.ordnary.com).

## Install

```sh
npm install @ordnary/figurehead
```

Figurehead needs a browser with WebGL, and one of these:

| Framework | Version | Import from |
| --- | --- | --- |
| [React](#react-and-nextjs) and [Next.js](#react-and-nextjs) | React 18 or 19 | `@ordnary/figurehead` |
| [Angular](#angular) | 20 or later | `@ordnary/figurehead/angular` |
| [Vue](#vue) | 3.3 or later | `@ordnary/figurehead/vue` |
| [Anything else](#without-a-framework) | | `@ordnary/figurehead/engine` |

## Quick start

### React and Next.js

This is Bobby, in Ordnary's blue. In Next.js, keep `'use client'` at the top, and use the component on any page:

```tsx
'use client'

import { useState } from 'react'
import { Figurehead, createFigurehead } from '@ordnary/figurehead'

export function Bobby() {
  const [figurehead] = useState(() =>
    createFigurehead({
      figure: 'sprout',
      restingMood: 'delighted',
      colours: {
        feelings: { delighted: ['#8fb0ff', '#0051fe', '#0b2b8f', '#0a1440'] },
      },
    }),
  )

  return (
    <div style={{ width: 160, height: 160 }}>
      <Figurehead figurehead={figurehead} framing="face" label="Bobby" />
    </div>
  )
}
```

### Angular

```ts
import { Component } from '@angular/core'
import { Figurehead, createFigurehead } from '@ordnary/figurehead/angular'

@Component({
  selector: 'app-assistant',
  imports: [Figurehead],
  template: `
    <div style="width: 160px; height: 160px">
      <ordnary-figurehead [figurehead]="figurehead" framing="face" label="Assistant" />
    </div>
  `,
})
export class Assistant {
  readonly figurehead = createFigurehead({ figure: 'sprout', restingMood: 'delighted' })
}
```

### Vue

```vue
<script setup lang="ts">
import { Figurehead, createFigurehead } from '@ordnary/figurehead/vue'

const figurehead = createFigurehead({ figure: 'sprout', restingMood: 'delighted' })
</script>

<template>
  <div style="width: 160px; height: 160px">
    <Figurehead :figurehead="figurehead" framing="face" label="Assistant" />
  </div>
</template>
```

### Without a framework

```ts
import { createFigurehead, mountFigurehead } from '@ordnary/figurehead/engine'

const figurehead = createFigurehead({ figure: 'sprout', restingMood: 'delighted' })
const view = mountFigurehead(document.querySelector('canvas')!, figurehead, { framing: 'face' })

view.destroy() // when the canvas leaves the page
```

Give the canvas a size, `role="img"` and an `aria-label`.

The component fills its parent element and has a transparent background. Visitors who ask for reduced motion see a still image.

## Overview

| Part | Description |
| --- | --- |
| [Feelings](docs/REFERENCE.md#feelings) | Eleven feelings, such as `calm`, `curious` and `delighted`, and every point in between. |
| [Activities](docs/REFERENCE.md#activities) | What the assistant is doing: idle, listening, thinking, speaking or working. |
| [Gaze](docs/REFERENCE.md#gaze) | Follows the pointer, or looks at an element on the page. |
| [Framing](docs/REFERENCE.md#framing) | Head and shoulders, or a close crop of the face for small sizes. |
| [Characters](docs/REFERENCE.md#characters) | Seven figures, or any of eighteen heads on any of thirteen bodies. |
| [Colours](docs/REFERENCE.md#colours) | Turn or tint every colour, or choose the colours of each feeling. |
| [Waiting](docs/REFERENCE.md#waiting) | Looks around, bows, hops, sighs or dozes off when your app asks for it. |
| [Speech](docs/REFERENCE.md#speech) | Moves with the volume of a voice, with fifteen gestures for stressed words. |
| [Agent tool](docs/REFERENCE.md#using-figurehead-with-an-agent) | A tool a language model can call to show a feeling. |

The [reference](docs/REFERENCE.md#api-reference) lists every option, method and name.

## Feelings

Figurehead has eleven feelings, and every point in between. Each one changes the eyes, the posture, the movement and the colours. Names, timing and the resting mood are in the [reference](docs/REFERENCE.md#feelings).

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/feelings-still.webp">
    <img src=".github/readme/feelings.webp" width="880" alt="The visitor figure in all eleven feelings: calm, warm, curious, unsure, delighted, startled, angry, deflated, docile, disdainful and neutral">
  </picture>
</p>

The pictures on this page use custom colours. The [live demo](https://figurehead.ordnary.com) shows the colours Figurehead comes with.

## Activities

An activity is what the assistant is doing right now: idle, listening, thinking, speaking or working. While it works, the avatar gathers into a ball.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/activities-still.webp">
    <img src=".github/readme/activities.webp" width="880" alt="One character idle, listening, thinking and speaking, and gathered into a ball while working">
  </picture>
</p>

## Colours

Give every feeling your own colours, from the top of the head to the bottom of the body. You can also [turn or tint](docs/REFERENCE.md#colours) all the colours at once.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/colours-still.webp">
    <img src=".github/readme/colours.webp" width="880" alt="The same character in eight palettes: coral, lagoon, grape, citrus, rose, forest, graphite and ember">
  </picture>
</p>

```ts
createFigurehead({
  head: 'orb',
  body: 'barrel',
  restingMood: 'warm',
  colours: {
    feelings: { warm: ['#c9fff0', '#1fc7b0', '#0a7f8f', '#0b3a5c'] }, // lagoon
  },
})
```

<details>
<summary>The other seven palettes</summary>

| Palette | Colours |
| --- | --- |
| Coral | `#ffd9b8` `#ff7a59` `#e0355f` `#7a1f5c` |
| Grape | `#f0d4ff` `#a855f7` `#6d28d9` `#2e1065` |
| Citrus | `#fff3a3` `#ffc21a` `#ff8a00` `#b83b00` |
| Rose | `#ffe0ec` `#ff6fa5` `#d6246e` `#5c0f3d` |
| Forest | `#e3f9a8` `#6cc04a` `#1f8a4c` `#0c3b2e` |
| Graphite | `#e2e6ec` `#8b95a5` `#4b5565` `#1a202c` |
| Ember | `#ffb36b` `#f0442e` `#a3122a` `#3a0a1e` |

</details>

## Gaze

The avatar follows the pointer, or looks at an element on the page when you give it a [target](docs/REFERENCE.md#gaze). The eyes move first, and the head and shoulders follow.

## Framing

`framing="bust"` shows head and shoulders and is the default. `framing="face"` is a close crop, for an avatar beside a message.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/framing-still.webp">
    <img src=".github/readme/framing.webp" width="880" alt="Three characters, each shown as a bust and as a close crop of the face">
  </picture>
</p>

## Characters

A character is a head on a body. Figurehead comes with seven named characters, called figures.

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/figures-still.webp">
    <img src=".github/readme/figures.webp" width="880" alt="The seven figures: keeper, visitor, sprout, sentinel, lantern, flame and warden">
  </picture>
</p>

```ts
createFigurehead({ figure: 'flame' })
createFigurehead({ figure: 'flame', body: 'column' }) // the flame figure's head on the column body
createFigurehead({ head: 'loaf', body: 'taper' })
```

There are eighteen heads:

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/heads-still.webp">
    <img src=".github/readme/heads.webp" width="880" alt="The eighteen heads: small, capsule, big, block, pebble, drop, dome, loaf, orb, egg, cube, tower, shield, gem, bell, cap, cup and bean">
  </picture>
</p>

And thirteen bodies:

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/bodies-still.webp">
    <img src=".github/readme/bodies.webp" width="880" alt="The thirteen bodies: mountain, column, square, longneck, slight, shrug, taper, cloak, barrel, vase, peg, collar and boulder">
  </picture>
</p>

Any head can be combined with any body. That makes 234 characters. The [reference](docs/REFERENCE.md#characters) shows all of them.

## Examples

```ts
figurehead.think()                          // the question has been sent
figurehead.speak()                          // the answer is coming in
figurehead.idle()                           // the answer is finished

figurehead.feel('warm', { hold: 2 })        // back to the resting mood after two seconds
figurehead.accent('soft-nod')               // a nod, while idle, listening or speaking
figurehead.character({ figure: 'lantern' }) // another figure, with the same feeling
```

## Repository structure

| Directory | Contents |
| --- | --- |
| [`src/engine`](src/engine) | The avatar itself: feelings, movement, characters and drawing. |
| [`src/react`](src/react), [`src/angular`](src/angular), [`src/vue`](src/vue) | The component for each framework. |
| [`demo`](demo) | The landing page with the live demo, on [figurehead.ordnary.com](https://figurehead.ordnary.com). |
| [`scripts`](scripts) | The tests. |
| [`docs`](docs) | The full reference and development. |

## Contributing

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for local setup, testing and updating.

## License

Figurehead is available under the [MIT License](LICENSE).

The Ordnary name and logo are not covered by that license.

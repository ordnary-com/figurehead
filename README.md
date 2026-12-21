<img src=".github/assets/icon.png" alt="Ordnary" width="72">

<a href="package.json"><img src="https://img.shields.io/badge/npm-v0.2.0-CB3837?logo=npm&logoColor=white" alt="npm version"></a>
<a href="https://discord.ordnary.com"><img src="https://img.shields.io/badge/Discord-join-5865F2?logo=discord&logoColor=white" alt="Discord"></a>

Figurehead is a React component that gives your AI assistant an animated face. People can see when it is listening, when it is thinking and how it feels about what it says, instead of watching a row of loading dots.

You tell it what the assistant is doing, and it moves to match. It leans in while it listens and nods when you ask it to, gathers into a ball while it works, and moves with the volume of a voice when it speaks. It can follow the pointer or look at the part of the page it is talking about. There are eleven feelings, and it can show every point in between. A language model can also choose the feeling itself, through a tool you add to your agent.

Start with one of seven ready-made characters, or combine eighteen heads and thirteen bodies into your own, in the colours of your brand. The avatar is drawn live with WebGL, so there are no image or video files to host. It works as a small picture beside a chat message or as a larger figure on the page.

We made Figurehead at Ordnary for our own support chat. This is Bobby, the assistant you meet there:

<img src=".github/assets/bobby.png" alt="Bobby's avatar: a round blue head with two bright, cheerful eyes" width="200">

See it move in the [live demo](https://figurehead.ordnary.com).

## Install

```sh
npm install @ordnary/figurehead
```

Figurehead needs React 18 or 19 and a browser with WebGL.

## Quick start

This is Bobby, in Ordnary's blue:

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

`<Figurehead>` fills its parent element and has a transparent background. Visitors who ask for reduced motion see a still image.

<p align="center">
  <img src=".github/readme/banner.webp" width="880" alt="Seven Figurehead characters side by side, each showing a different feeling">
</p>

## Overview

| Part | Description |
| --- | --- |
| [Feelings](docs/REFERENCE.md#feelings) | Eleven feelings, such as `calm`, `curious` and `delighted`, and every point in between. |
| [Activities](docs/REFERENCE.md#activities) | What the assistant is doing: idle, listening, thinking, speaking or working. |
| [Gaze](docs/REFERENCE.md#gaze) | Follows the pointer, or looks at an element on the page. |
| [Framing](docs/REFERENCE.md#framing) | Head and shoulders, or a close crop of the face for small sizes. |
| [Characters](docs/REFERENCE.md#characters) | Seven figures, or any of eighteen heads on any of thirteen bodies. |
| [Colours](docs/REFERENCE.md#colours) | Turn or tint every colour, or choose the colours of each feeling. |
| [Speech](docs/REFERENCE.md#speech) | Moves with the volume of a voice, with fifteen gestures for stressed words. |
| [Agent tool](docs/REFERENCE.md#using-figurehead-with-an-agent) | A tool a language model can call to show a feeling. |

The [reference](docs/REFERENCE.md#api-reference) lists every option, method and name.

## Feelings

Figurehead has eleven feelings, and every point in between. Names, timing and the resting mood are in the [reference](docs/REFERENCE.md#feelings).

<p align="center">
  <img src=".github/readme/feelings.webp" width="880" alt="The visitor figure showing each of the eleven feelings, with the name of the feeling under each one">
</p>

## Activities

An activity is what the assistant is doing right now: idle, listening, thinking, speaking or working. While it works, the avatar gathers into a ball.

<table>
  <tr>
    <td align="center"><img src=".github/readme/ball.webp" width="140" alt="The ball"><br><code>ball</code></td>
  </tr>
</table>

## Gaze

The avatar follows the pointer, or looks at an element on the page when you give it a [target](docs/REFERENCE.md#gaze). The picture shows nine turns, from the viewer's left to the viewer's right.

<p align="center">
  <img src=".github/readme/turns.webp" width="880" alt="The visitor figure with its head turned in nine steps from the viewer's left to the viewer's right, each labelled with its x value">
</p>

## Framing

`framing="bust"` shows head and shoulders and is the default. `framing="face"` is a close crop, for an avatar beside a message.

<p align="center">
  <img src=".github/readme/framing.webp" width="768" alt="Lantern, Visitor and Sentinel. Each pair shows the default bust on the left and face framing on the right.">
</p>

## Characters

A character is a head on a body. Figurehead comes with seven named characters, called figures.

Each picture below is labelled with the figure's name, then its head and its body. Every picture in this section shows the `calm` feeling.

<table>
  <tr>
    <td align="center"><img src=".github/readme/figures/keeper.webp" width="150" alt="The keeper figure"><br><code>keeper</code><br><code>small</code> on <code>mountain</code></td>
    <td align="center"><img src=".github/readme/figures/visitor.webp" width="150" alt="The visitor figure"><br><code>visitor</code><br><code>capsule</code> on <code>slight</code></td>
    <td align="center"><img src=".github/readme/figures/sprout.webp" width="150" alt="The sprout figure"><br><code>sprout</code><br><code>big</code> on <code>slight</code></td>
    <td align="center"><img src=".github/readme/figures/sentinel.webp" width="150" alt="The sentinel figure"><br><code>sentinel</code><br><code>block</code> on <code>square</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/figures/lantern.webp" width="150" alt="The lantern figure"><br><code>lantern</code><br><code>pebble</code> on <code>column</code></td>
    <td align="center"><img src=".github/readme/figures/flame.webp" width="150" alt="The flame figure"><br><code>flame</code><br><code>drop</code> on <code>taper</code></td>
    <td align="center"><img src=".github/readme/figures/warden.webp" width="150" alt="The warden figure"><br><code>warden</code><br><code>dome</code> on <code>square</code></td>
  </tr>
</table>

```ts
createFigurehead({ figure: 'flame' })
createFigurehead({ figure: 'flame', body: 'column' }) // the flame figure's head on the column body
createFigurehead({ head: 'loaf', body: 'taper' })

figurehead.character({ figure: 'sentinel' })
figurehead.character({ head: 'dome' })
```

`createFigurehead` needs a `figure`, or a `head` and a `body`. If you pass a `figure` with a `head` or a `body`, that part replaces the figure's own. `figurehead.character` changes the character later and keeps any part you leave out.

There are eighteen heads. The pictures show each one on the `slight` body.

<table>
  <tr>
    <td align="center"><img src=".github/readme/heads/small.webp" width="150" alt="The small head"><br><code>small</code></td>
    <td align="center"><img src=".github/readme/heads/capsule.webp" width="150" alt="The capsule head"><br><code>capsule</code></td>
    <td align="center"><img src=".github/readme/heads/big.webp" width="150" alt="The big head"><br><code>big</code></td>
    <td align="center"><img src=".github/readme/heads/block.webp" width="150" alt="The block head"><br><code>block</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/heads/pebble.webp" width="150" alt="The pebble head"><br><code>pebble</code></td>
    <td align="center"><img src=".github/readme/heads/drop.webp" width="150" alt="The drop head"><br><code>drop</code></td>
    <td align="center"><img src=".github/readme/heads/dome.webp" width="150" alt="The dome head"><br><code>dome</code></td>
    <td align="center"><img src=".github/readme/heads/loaf.webp" width="150" alt="The loaf head"><br><code>loaf</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/heads/orb.webp" width="150" alt="The orb head"><br><code>orb</code></td>
    <td align="center"><img src=".github/readme/heads/egg.webp" width="150" alt="The egg head"><br><code>egg</code></td>
    <td align="center"><img src=".github/readme/heads/cube.webp" width="150" alt="The cube head"><br><code>cube</code></td>
    <td align="center"><img src=".github/readme/heads/tower.webp" width="150" alt="The tower head"><br><code>tower</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/heads/shield.webp" width="150" alt="The shield head"><br><code>shield</code></td>
    <td align="center"><img src=".github/readme/heads/gem.webp" width="150" alt="The gem head"><br><code>gem</code></td>
    <td align="center"><img src=".github/readme/heads/bell.webp" width="150" alt="The bell head"><br><code>bell</code></td>
    <td align="center"><img src=".github/readme/heads/cap.webp" width="150" alt="The cap head"><br><code>cap</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/heads/cup.webp" width="150" alt="The cup head"><br><code>cup</code></td>
    <td align="center"><img src=".github/readme/heads/bean.webp" width="150" alt="The bean head"><br><code>bean</code></td>
  </tr>
</table>

There are thirteen bodies. The pictures show each one with the `capsule` head.

<table>
  <tr>
    <td align="center"><img src=".github/readme/bodies/mountain.webp" width="150" alt="The mountain body"><br><code>mountain</code></td>
    <td align="center"><img src=".github/readme/bodies/column.webp" width="150" alt="The column body"><br><code>column</code></td>
    <td align="center"><img src=".github/readme/bodies/square.webp" width="150" alt="The square body"><br><code>square</code></td>
    <td align="center"><img src=".github/readme/bodies/longneck.webp" width="150" alt="The longneck body"><br><code>longneck</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/bodies/slight.webp" width="150" alt="The slight body"><br><code>slight</code></td>
    <td align="center"><img src=".github/readme/bodies/shrug.webp" width="150" alt="The shrug body"><br><code>shrug</code></td>
    <td align="center"><img src=".github/readme/bodies/taper.webp" width="150" alt="The taper body"><br><code>taper</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/bodies/cloak.webp" width="150" alt="The cloak body"><br><code>cloak</code></td>
    <td align="center"><img src=".github/readme/bodies/barrel.webp" width="150" alt="The barrel body"><br><code>barrel</code></td>
    <td align="center"><img src=".github/readme/bodies/vase.webp" width="150" alt="The vase body"><br><code>vase</code></td>
    <td align="center"><img src=".github/readme/bodies/peg.webp" width="150" alt="The peg body"><br><code>peg</code></td>
  </tr>
  <tr>
    <td align="center"><img src=".github/readme/bodies/collar.webp" width="150" alt="The collar body"><br><code>collar</code></td>
    <td align="center"><img src=".github/readme/bodies/boulder.webp" width="150" alt="The boulder body"><br><code>boulder</code></td>
  </tr>
</table>

Any head can be combined with any body. That makes 234 characters. The grid shows all of them. The bodies run across the top and the heads down the side.

<p align="center">
  <img src=".github/readme/cast.webp" width="880" alt="A grid of all 234 characters, with the thirteen bodies across the top and the eighteen heads down the side">
</p>

## Examples

```ts
figurehead.think()                          // the question has been sent
figurehead.speak()                          // the answer is coming in
figurehead.idle()                           // the answer is finished

figurehead.feel('warm', { hold: 2 })        // back to the resting mood after two seconds
figurehead.accent('soft-nod')               // a nod, while listening or speaking
figurehead.character({ figure: 'lantern' }) // another figure, with the same feeling
```

## Repository structure

| Directory | Contents |
| --- | --- |
| [`src/core`](src/core) | The avatar itself: feelings, movement, characters and drawing. |
| [`src/react`](src/react) | The React component and what the package exports. |
| [`demo`](demo) | The landing page with the live demo, on [figurehead.ordnary.com](https://figurehead.ordnary.com). |
| [`scripts`](scripts) | The tests. |
| [`docs`](docs) | The full reference and development. |

## Contributing

See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) for local setup, testing and updating.

## License

Figurehead is available under the [MIT License](LICENSE).

The Ordnary name and logo are not covered by that license.

# Jamming Ambient

An endless, instrumental post-rock concert by the eleven hand-drawn animals from [Jamming](https://github.com/wustep/jamming). Open the page and the band is already on stage by the lake. Each visit starts a new piece.

![The band playing by the lake at sunset](src/app/opengraph-image.jpg)

## Listening

The page tries to start sound immediately. If the browser blocks autoplay, the band moves silently until the first click, tap, or keypress anywhere on the page. The music then starts from the first note. You can tap the middle of the stage to start sound without opening the controls.

**Press `U` or tap the lower-right corner** to show the controls. With a mouse, hover in that corner to reveal the switch. Keyboard users can also reach it with Tab.

- Pause and play freeze and resume the performance, including the echoes.
- The crossed arrows start a new piece with a fresh seed.
- Tap the speaker to mute or restore sound. Drag the slider to adjust the volume.
- Press `U` again, press Escape, or tap × to hide the controls. The band keeps playing.

## The band and the loop station

Rusty the fox, Mochi the cat, and Tuck the elephant play electric guitars. Look for a small pedal by each guitarist’s feet. **Red** means recording, **green** means repeating, and a dark light means the loop is off.

Rusty records the first two bars. When they come around again, the pedal plays the same pitches, timing, and note lengths a little softer. Rusty can let the phrase ring or play a new line over it. Mochi and Tuck record four-bar phrases, sometimes layering their loops with Rusty’s. Each pedal stores the band’s own note events. It never uses a microphone. The players’ paws follow only the live parts.

Lily the frog plays upright bass and Hoot the owl plays drums. Bruno the bear plays piano, Pip the penguin plays vibraphone, Rocco the raccoon plays organ, and Fern the deer plays a string pad. Clover the rabbit and Olive the sheep trade violin and cello lines.

## How the music evolves

Each piece has a key and a steady pulse between 68 and 80 BPM. A movement lasts about five to seven minutes. Picked guitar figures and dotted-eighth echoes gather into a first swell. After a quiet passage, the guitars climb again over a growing drum part, break into tremolo picking, then fall away to sustained strings and keys.

The browser writes the next movement before the current one ends. New guitar phrases, chord paths, and build lengths share the same pulse, with delay and reverb carrying across the change. The sound is synthesized locally with Web Audio. The concert needs no account, API key, sample downloads, or backing track.

## Development

Use Node.js 22 and pnpm. Run `pnpm install` and `pnpm dev`, then open [localhost:3000](http://localhost:3000). Run `pnpm check` for type checking, lint, and tests. Run `pnpm build` followed by `pnpm start` for a production preview.

The score, scheduler, instruments, and stage layout live in [src/ambient](src/ambient). The concert reuses Jamming’s [animation rigs](src/art/rigs) and [stage timing](src/components/stage/frames.ts). The original shared-take editor and model endpoints are kept in a private Next.js folder, outside the public routes.

For a self-hosted build, set `SITE_URL` to the site's public URL for link previews. On Vercel, the build uses the project’s production URL when available.

import { ANIMALS, ANIMAL_LIST, DRUM } from "@/music/instruments";
import { tremolo } from "@/music/patterns/lines";
import { makeRng, type Rng } from "@/music/rng";
import { SCALES, mod } from "@/music/theory";
import type { AnimalId, Member, NoteEvent } from "@/music/types";

export const BAND: Member[] = ANIMAL_LIST.map((animal) => ({
  id: animal,
  animal,
  name: ANIMALS[animal].name,
  instrument: ["fox", "cat", "elephant"].includes(animal) ? "guitar" : ANIMALS[animal].defaultInstrument,
}));

export type VoiceNote = NoteEvent & { animal: AnimalId; loop?: true };

/** The first lap is live. The pedal plays back from start + length up to (but excluding) end. */
export interface Loop {
  animal: AnimalId;
  start: number;
  length: number;
  end: number;
}

export interface Movement {
  tempo: number;
  beats: number;
  notes: VoiceNote[];
  loops: Loop[];
  energy: number[];
}

/** Capture the actual performance, including the player's touch and timing. Keep the returns
 * separate from the live takes so the pedal never records its own output or drives the paws. */
function playback(notes: VoiceNote[], { animal, start, length, end }: Loop): VoiceNote[] {
  const tape = notes.filter((n) => n.animal === animal && n.start >= start && n.start < start + length);
  const repeats: VoiceNote[] = [];
  for (let offset = length; start + offset < end; offset += length) {
    for (const n of tape) repeats.push({ ...n, start: n.start + offset, vel: n.vel * 0.72, loop: true });
  }
  return repeats;
}

type Play = (animal: AnimalId, at: number, pitch: number, dur: number, vel: number) => void;

function drums(play: Play, bar: number, level: number, crest: number, release: number, rng: Rng) {
  const hit = (pitch: number, at: number, vel: number) => play("owl", bar * 4 + at, pitch, 0.25, vel);
  if (bar === release) {
    hit(DRUM.kick, 0, 0.82);
    hit(DRUM.crash, 0, 0.78);
  }
  if (level < 0.38) return;
  if (bar === crest - 1) {
    // A rising roll and half a beat of empty air before the guitars arrive.
    for (let i = 0; i < 14; i++) hit(DRUM.snare, i / 4, 0.2 + 0.053 * i);
    return;
  }
  const peak = bar >= crest;
  const fill = bar % 8 === 7 && level > 0.5;
  const stop = fill ? 3 : 4;
  hit(DRUM.kick, 0, level * 0.93);
  if (level < 0.53) {
    for (const at of [0, 1.5, 2, 3.5]) hit(DRUM.floorTom, at, level * (at % 1 ? 0.56 : 1));
    if (bar % 2) hit(DRUM.lowTom, 3, level);
    return;
  }
  const drive = level > 0.71;
  const cymbal = drive ? DRUM.ride : DRUM.hatClosed;
  for (let at = 0; at < stop; at += 0.5) {
    const crash = (at === 0 && bar % 4 === 0) || (peak && at % 2 === 0);
    hit(crash ? DRUM.crash : cymbal, at, level * (crash ? 0.8 : at % 1 ? 0.38 : 0.55));
  }
  for (const at of drive ? [1, 3] : [2]) if (at < stop) hit(DRUM.snare, at, level * 0.95);
  for (const at of peak ? [1.5, 2, 3, 3.5] : [1.5, 2.5]) {
    if (at < stop && (at <= 2 || rng.chance(0.5))) hit(DRUM.kick, at, level * (at % 1 ? 0.7 : 0.9));
  }
  if (fill) {
    [DRUM.snare, DRUM.highTom, DRUM.midTom, DRUM.floorTom].forEach((p, i) => hit(p, 3 + i / 4, level * (0.68 + 0.08 * i)));
  }
}

/** Seed fixes the tuning and pulse across the whole performance. Each movement writes a new
 * pair of guitar phrases, reharmonises them, and stretches or shortens the second climb. */
export function compose(seed: number, movement: number): Movement {
  const piece = makeRng(seed);
  const tonic = piece.pick([48, 50, 52, 53, 55]);
  const tempo = piece.int(68, 80);
  const rng = piece.fork(movement);
  const crest = rng.pick([64, 72]);
  const release = crest + rng.pick([16, 24]);
  const beats = (release + 16) * 4;
  const energy: number[] = [];
  const live: VoiceNote[] = [];
  const play: Play = (animal, at, pitch, dur, vel) => {
    const start = at + (at === 0 ? 0 : rng.next() * 0.014);
    live.push({ animal, start, pitch, dur: Math.min(dur, beats - start), vel: vel * (0.96 + 0.08 * rng.next()) });
  };
  const loops: Loop[] = [
    { animal: "fox", start: 0, length: 8, end: 16 * 4 },
    { animal: "cat", start: 8 * 4, length: 16, end: 24 * 4 },
    { animal: "elephant", start: 36 * 4, length: 16, end: (crest - 8) * 4 },
    { animal: "fox", start: 40 * 4, length: 8, end: (crest - 4) * 4 },
  ];

  // Zero-based major scale degrees. The low vi doubles as the relative minor tonic.
  // Suspended V leaves room for the same open strings to ring across every change.
  const pitch = (d: number) => tonic + SCALES.major[mod(d, 7)] + Math.floor(d / 7) * 12;
  const home = rng.pick([[0, 0, -2, 3], [0, -2, 3, 3], [-2, 3, 0, 0], [-2, -2, 0, 3]]);
  const away = rng.pick([[3, 0, -2, -3], [1, 3, -2, -3], [-2, 0, 3, 3]]);
  const rise = rng.pick([[3, 3, 0, -3], [-2, -3, 3, 3], [3, -2, 0, 0]]);
  const opening = home[0] === 0
    ? rng.pick([[0, 4, 7, 9, 8, 4, 7], [0, 7, 8, 4, 9, 7, 4], [0, 4, 8, 7, 5, 9, 7]])
    : rng.pick([[-2, 2, 5, 7, 4, 2, 7], [-2, 5, 7, 2, 9, 8, 4], [-2, 2, 7, 9, 5, 4, 2]]);
  const pulse = rng.pick([[0, 1, 1.5, 2.5, 4, 5, 6.5], [0, 0.75, 1.5, 3, 4, 5.5, 6], [0, 1, 2, 2.5, 4, 5.5, 7]]);
  // Move the answering voice in pentatonic steps. It can sing below the tape or climb
  // almost an octave above it at the peak without having to fold individual notes.
  const ladder = [0, 1, 2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 16];
  const answer = [
    ...rng.pick([[8, 9, 7], [7, 8, 6], [6, 8, 7], [5, 6, 8]]),
    ...rng.pick([[6, 5, 6], [5, 4, 5], [9, 8, 7], [7, 6, 5]]),
  ];
  const reply = rng.pick([[0.5, 2, 3.5, 5, 8.5, 11], [0.5, 1.5, 3, 6, 9, 10.5]]);

  for (let bar = 0; bar < beats / 4; bar++) {
    const at = bar * 4;
    const tail = bar >= release;
    const peak = bar >= crest && !tail;
    const lull = bar >= 32 && bar < 40;
    const turning = bar >= 40 && bar < crest;
    const level = tail ? 0.3 - (bar - release) * 0.014
      : peak ? 0.9 + 0.1 * (bar - crest) / (release - crest - 1)
      : turning ? 0.31 + 0.54 * (bar - 40) / (crest - 40)
      : lull ? 0.16 + 0.014 * (bar - 32)
      : 0.14 + 0.016 * bar;
    energy.push(level);
    const cycle = tail ? [3, -2, 3, 0] : peak ? ((bar - crest) % 16 < 8 ? rise : home)
      : turning ? rise : bar >= 16 ? away : home;
    const span = peak || (turning && bar >= crest - 8) ? 1 : tail ? 4 : 2;
    const root = cycle[Math.floor(bar / span) % 4];
    const third = root === -3 ? 0 : root + 2;
    const fifth = root + 4;
    const ring = (animal: AnimalId, time: number, degree: number, dur: number, vel: number) =>
      play(animal, at + time, pitch(degree), dur, vel);

    // Rusty opens the pedal on beat one. Tuck takes the same figure in reverse after the
    // first crescendo, stretching it to four bars. Rusty's second pass adds a higher layer.
    if (bar === 0 || bar === 36 || bar === 40) {
      pulse.forEach((t, i) => {
        const d = bar === 36 ? opening[opening.length - 1 - i] : opening[i];
        const touch = i % 4 === 0 ? 0.55 : 0.46;
        if (bar === 36) ring("elephant", t * 2, d, 3.5, touch * 0.85);
        else ring("fox", t, d + (bar === 40 ? 7 : 0), 2.2, touch);
      });
    }
    if (bar === 1 || bar === 5) ring("cat", 0.5, ladder[answer[0]], 3, 0.47);
    if (bar === 3 || bar === 7) ring("cat", 1.5, ladder[answer[1]], 2, 0.43);
    if (bar === 4 || bar === 12) {
      ring("fox", 0.5, ladder[answer[2]], 2.5, 0.49);
      ring("fox", 3.5, ladder[answer[3]], 2, 0.46);
    }

    // Mochi records the answer high on the right. It changes hands, rises, and finally
    // breaks into sixteenths. At the very end, piano remembers the first few notes.
    const firstClimb = bar >= 16 && bar < 32;
    const answerBar = (firstClimb || turning) && bar % 8 === 0;
    if (bar === 8 || answerBar || (peak && bar % 4 === 0) || bar === release + 8) {
      const animal = bar === 8 || turning ? "cat" : tail ? "bear" : "fox";
      const lift = peak ? (bar === release - 4 ? 3 : ((bar - crest) / 4) % 3)
        : bar === 16 ? -2 : turning ? (bar - 40) / 8 : 0;
      reply.forEach((t, i) => {
        if (tail && i >= 4) return;
        const d = ladder[answer[i] + lift];
        const dur = (reply[i + 1] ?? 15) - t;
        const vel = 0.36 + 0.46 * level;
        if (!peak) ring(animal, t, d, dur, vel);
        else {
          const p = pitch(d);
          for (const n of tremolo({ pitch: p, start: t, dur, vel })) play(animal, at + n.start, p, n.dur, n.vel);
        }
      });
    }

    if (firstClimb || (turning && bar >= 44) || peak) {
      const step = level > 0.6 ? 0.5 : 1;
      const picking = [root, fifth, root + 7, third + 7, root + 7, fifth, third + 7, fifth];
      // Keep the live picking below the high answer, displaced from the first guitarist.
      for (let i = 0; i < 4 / step; i++) {
        ring(turning ? "fox" : "cat", i * step + step / 2, picking[i], step * 2.8, (0.34 + 0.32 * level) * (i % 2 ? 0.88 : 1));
      }
    }
    if (peak || (bar >= 8 && !lull && !tail && bar % 2 === 0)) {
      for (const t of peak ? [0, 2.5] : [0]) {
        ring("elephant", t, root, 2.8, 0.31 + 0.4 * level);
        ring("elephant", t + 0.025, fifth, 2.7, 0.27 + 0.37 * level);
      }
    }
    if (bar === release) {
      for (const degree of [root, fifth, third + 7]) ring("elephant", 0, degree, 6, 0.68);
    }
    if (bar >= 4 && !lull && (!tail || bar === release)) {
      const step = peak ? 0.5 : level > 0.68 ? 1 : level > 0.42 ? 2 : 4;
      for (let t = 0; t < 4; t += step) {
        ring("frog", t, root - 7, 0.94 * step, (0.3 + 0.53 * level) * (t % 1 ? 0.78 : 1));
      }
    }
    drums(play, bar, level, crest, release, rng);

    // Slow-moving inner voices leave the guitar registers clear. The strings trade the
    // sustained line while the hammers and mallets catch just the ends of phrases.
    if (bar % span === 0) {
      const keys = level > 0.47 ? "raccoon" : "deer";
      ring(keys, 0, fifth, 4 * span, 0.26 + 0.23 * level);
      ring(keys, 0, root + 7, 4 * span, 0.25 + 0.2 * level);
      if (bar >= 8 && bar < release + 12) {
        if (bar % 8 < 4 || peak) ring("sheep", 0, third, 4 * span, 0.29 + 0.29 * level);
        else ring("bunny", 0, third + 7, 4 * span, 0.28 + 0.31 * level);
      }
    }
    if (bar % 4 === 2 && !peak && !tail) {
      ring("bear", 0, root, 3, 0.33 + 0.24 * level);
      ring("bear", 0.5, third + 7, 2.5, 0.3 + 0.24 * level);
    }
    if (bar % 4 === 3 && !peak && bar < release + 12) {
      ring("penguin", rng.pick([1.5, 2.5, 3]), fifth + 7, 3, 0.3 + 0.22 * level);
    }
  }

  const notes = live.concat(loops.flatMap((loop) => playback(live, loop)));
  notes.sort((a, b) => a.start - b.start);
  return { tempo, beats, notes, loops, energy };
}

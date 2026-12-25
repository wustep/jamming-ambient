import { describe, expect, it } from "vitest";
import { ANIMAL_LIST, INSTRUMENTS } from "@/music/instruments";
import { BAND, compose } from "./score";

describe("the endless score", () => {
  it("develops new phrases on the same pulse, reproducibly", () => {
    const first = compose(2319, 0);
    expect(compose(2319, 0)).toEqual(first);
    const movements = Array.from({ length: 10 }, (_, i) => compose(2319, i));
    expect(movements.every((m) => m.tempo === first.tempo)).toBe(true);
    const openings = movements.map(({ notes }) =>
      notes.filter((n) => n.start < 8 && n.animal === "fox").map((n) => n.pitch).join(),
    );
    expect(new Set(openings).size).toBeGreaterThan(1);
    expect(compose(8121, 0).notes).not.toEqual(first.notes);
  });

  it("schedules all eleven players inside their ranges, in time order", () => {
    const ranges = new Map(BAND.map((m) => [m.animal, INSTRUMENTS[m.instrument].range]));
    for (let seed = 1; seed <= 32; seed++) {
      const { beats, notes, energy } = compose(seed, seed);
      expect(energy).toHaveLength(beats / 4);
      expect(energy.every((e) => e >= 0 && e <= 1)).toBe(true);
      expect(new Set(notes.filter((n) => !n.loop).map((n) => n.animal))).toEqual(new Set(ANIMAL_LIST));
      const invalid = notes.find(({ start, dur, vel, pitch, animal }, i) => {
        const [lo, hi] = ranges.get(animal)!;
        return !(start >= (notes[i - 1]?.start ?? 0) && dur > 0 && start + dur <= beats
          && vel > 0 && vel <= 1 && Number.isInteger(pitch) && pitch >= lo && pitch <= hi);
      });
      expect(invalid, `seed ${seed}`).toBeUndefined();
    }
  });

  it("records the live phrase, repeats the performance under fresh playing, then clears it", () => {
    const { loops, notes, tempo } = compose(617, 0);
    expect(loops[0].start).toBe(0);
    expect(loops[0].length * 60 / tempo).toBeLessThan(12);
    expect(new Set(loops.map((l) => l.animal))).toEqual(new Set(["fox", "cat", "elephant"]));
    expect(loops.some((a) => loops.some((b) => a !== b && b.start + b.length < a.end && a.start + a.length < b.end))).toBe(true);
    let count = 0;
    for (const { animal, start, length, end } of loops) {
      const window = notes.filter((n) => n.animal === animal && n.start >= start && n.start < end);
      const tape = window.filter((n) => n.start < start + length);
      expect(tape.length).toBeGreaterThan(1);
      expect(tape.every((n) => !n.loop)).toBe(true);
      expect(window.some((n) => !n.loop && n.start >= start + length)).toBe(true);
      const repeats = window.filter((n) => n.loop);
      expect(repeats).toHaveLength(tape.length * ((end - start) / length - 1));
      repeats.forEach((n, i) => {
        const original = tape[i % tape.length];
        expect(n.pitch).toBe(original.pitch);
        expect(n.dur).toBe(original.dur);
        expect(n.start).toBeCloseTo(original.start + length * (1 + Math.floor(i / tape.length)));
        expect(n.vel).toBeLessThan(original.vel);
      });
      count += repeats.length;
    }
    expect(notes.filter((n) => n.loop)).toHaveLength(count);
  });

  it("climbs from ringing strings into tremolo and a full kit, then lets the room empty", () => {
    const { tempo, energy, notes, beats } = compose(435, 2);
    expect(beats * 60 / tempo).toBeGreaterThan(240);
    const crest = energy.findIndex((e) => e >= 0.9) * 4;
    expect(crest).toBeGreaterThan(beats / 2);
    expect(notes.filter((n) => n.start === 0).map((n) => n.animal)).toEqual(expect.arrayContaining(["fox", "deer"]));
    expect(notes.some((n) => n.start < 32 && n.animal === "owl")).toBe(false);
    const peak = notes.filter((n) => n.start >= crest && n.start < crest + 16);
    const tremolo = peak.filter((n) => n.animal === "fox" && n.dur === 0.25);
    expect(tremolo.length).toBeGreaterThan(48);
    expect(tremolo.some((n, i) => tremolo[i + 7]?.pitch === n.pitch && tremolo[i + 7].start - n.start < 1.8)).toBe(true);
    expect(peak.some((n) => n.animal === "owl" && n.vel > 0.8)).toBe(true);
    const tail = notes.filter((n) => n.start >= beats - 16);
    expect(tail.length).toBeLessThan(peak.length / 10);
    expect(tail.some((n) => n.start + n.dur === beats)).toBe(true);
  });
});

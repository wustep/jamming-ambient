import { describe, expect, it } from "vitest";
import { ANIMAL_LIST } from "@/music/instruments";
import { compose } from "./score";
import { framesFor, pedalAt, stageLayout } from "./stage";

describe("the lakeside stage", () => {
  it.each([[1440, 900], [390, 844], [320, 568], [844, 390], [768, 1024], [820, 820]])(
    "seats all eleven players in view at %i × %i",
    (width, height) => {
      const { players, horizon } = stageLayout(width, height);
      expect(players.map(({ member }) => member.animal).sort()).toEqual([...ANIMAL_LIST].sort());
      for (const { x, feet, size } of players) {
        expect(x - size / 2).toBeGreaterThanOrEqual(0);
        expect(x + size / 2).toBeLessThanOrEqual(width);
        expect(feet - size * 248 / 240).toBeGreaterThan(0);
        expect(feet).toBeGreaterThan(horizon);
        expect(feet + size * 22 / 240).toBeLessThan(height);
      }
    },
  );

  it("leaves the hands free when the pedal takes over", () => {
    const music = compose(928, 0);
    const frames = framesFor(music);
    const spb = 60 / music.tempo;
    const { start, length, end } = music.loops[0];
    expect(pedalAt(music, "fox", start)).toEqual({ recording: true, phase: 0 });
    expect(frames.compute("fox", start, true, spb).active).toHaveLength(1);
    expect(pedalAt(music, "fox", start + length)).toEqual({ recording: false, phase: 0 });
    // The last live note may still ring across the boundary. Two beats in,
    // there are fresh notes on the tape but no new attacks from the player.
    const beat = start + length + 2;
    expect(music.notes.some((n) => n.animal === "fox" && n.loop && n.start <= beat && n.start + n.dur > beat)).toBe(true);
    expect(frames.compute("fox", beat, true, spb).active).toHaveLength(0);
    expect(pedalAt(music, "fox", end)).toBeNull();
  });
});

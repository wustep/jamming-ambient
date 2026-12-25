import { FrameComputer } from "@/components/stage/frames";
import type { AnimalId, NoteEvent, Role } from "@/music/types";
import { BAND, type Movement } from "./score";

export function framesFor(music: Movement, members = BAND) {
  const parts: Record<string, NoteEvent[]> = {};
  const plan = music.energy.map((energy) => ({ energy, roles: {} as Record<string, Role> }));
  for (const note of music.notes) {
    // A pedal can keep sounding while its player's paws are somewhere else.
    if (note.loop) continue;
    (parts[note.animal] ??= []).push(note);
    const first = Math.floor(note.start / 4);
    for (let bar = first; bar < plan.length && bar * 4 < note.start + note.dur; bar++) {
      plan[bar].roles[note.animal] = "comp";
    }
  }
  for (const loop of music.loops) {
    for (let bar = loop.start / 4; bar * 4 < loop.start + loop.length; bar++) {
      plan[bar].roles[loop.animal] = "lead";
    }
  }
  return new FrameComputer({
    members,
    parts,
    plan,
    frame: { tempo: music.tempo, bars: plan.length, meter: { beats: 4 }, style: "postrock" },
  });
}

export function pedalAt(music: Movement, animal: AnimalId, beat: number) {
  const loop = music.loops.find((l) => l.animal === animal && beat >= l.start && beat < l.end);
  if (!loop) return null;
  const turns = (beat - loop.start) / loop.length;
  return { recording: turns < 1, phase: turns % 1 };
}

// On the hill the back line stands higher and a little farther away. Seat everyone
// by the point between their feet (120, 248 in the original 240 × 270 rigs).
type Seat = [animal: AnimalId, x: number, feet: number, width: number];
const wide: Seat[] = [
  ["deer", 240, 531, 214], ["penguin", 461, 510, 215], ["owl", 720, 511, 236],
  ["bear", 955, 515, 218], ["raccoon", 1189, 531, 211],
  ["bunny", 110, 711, 210], ["fox", 338, 757, 253], ["frog", 577, 772, 248],
  ["elephant", 813, 777, 255], ["cat", 1061, 759, 252], ["sheep", 1306, 734, 224],
];
const square: Seat[] = [
  ["deer", 145, 481, 195], ["owl", 368, 453, 213], ["penguin", 600, 453, 200], ["raccoon", 817, 482, 194],
  ["bunny", 117, 666, 185], ["bear", 365, 640, 213], ["frog", 602, 631, 205], ["sheep", 819, 655, 195],
  ["fox", 233, 835, 245], ["elephant", 480, 850, 247], ["cat", 716, 829, 238],
];
const tall: Seat[] = [
  ["deer", 73, 392, 115], ["owl", 195, 385, 121], ["raccoon", 322, 392, 111],
  ["bear", 69, 501, 117], ["frog", 194, 494, 121], ["penguin", 316, 501, 119],
  ["bunny", 125, 621, 110], ["sheep", 259, 616, 126],
  ["fox", 66, 738, 132], ["elephant", 191, 751, 139], ["cat", 319, 738, 130],
];

export function stageLayout(w: number, h: number) {
  const aspect = w / h;
  const [seats, width, height, lake] = aspect > 1.22 ? [wide, 1440, 900, 302] as const
    : aspect > 0.7 ? [square, 960, 960, 257] as const : [tall, 390, 844, 239] as const;
  const scale = Math.min(w / width, h / (height * 0.94));
  const x0 = (w - width * scale) / 2;
  const y0 = (h - height * scale) * 0.67;
  // FrameComputer uses the order of the players for their sideways glances.
  const players = seats.map(([animal, x, feet, size]) => ({
    member: BAND.find((m) => m.animal === animal)!,
    x: x0 + x * scale, feet: y0 + feet * scale, size: size * scale,
  })).sort((a, b) => a.x - b.x);
  const horizon = y0 + lake * scale;
  return { players, horizon };
}

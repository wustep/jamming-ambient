"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { AnimalSprite, type SpriteHandle } from "@/art/AnimalSprite";
import { PAPER_TOOTH } from "@/art/scenes/light";
import { lakeside } from "@/art/scenes/lakeside";
import { L, S, PENCIL } from "@/art/sketch";
import type { AnimalId } from "@/music/types";
import type { Player } from "./player";
import type { Movement } from "./score";
import { framesFor, pedalAt, stageLayout } from "./stage";
import styles from "./concert.module.css";

function Pedal({ lamp }: { lamp: (el: SVGGElement | null) => void }) {
  return (
    <svg aria-hidden className={styles.pedal} viewBox="0 0 240 270">
      <L d="M142 254 C120 255 87 274 59 255 S57 227 72 213" w={2.1} ink={PENCIL} seed={617} />
      <L d="M175 254 C218 268 230 231 200 239 S201 277 229 247" ink={PENCIL} seed={618} />
      <S d="M141 238 L173 238 L178 259 L176 265 L139 265 L137 259 Z" ink={PENCIL} base="#395364" seed={731} w={1.7} rough={0.4} />
      <S d="M141 235 L173 235 L178 258 L137 258 Z" ink={PENCIL} base="#79b6b5" hatch="#5a8b92" seed={734} w={1.6} rough={0.45} />
      <path d="M147 242 h2 m16 0 h2" stroke={PENCIL} strokeWidth={4} strokeLinecap="round" />
      <ellipse cx="157" cy="251" rx="7" ry="4.5" fill="#fff7d5" stroke={PENCIL} strokeWidth={2} />
      <g ref={lamp} color="#344350">
        <circle cx="157" cy="241" r="10" fill="currentColor" opacity="0.3" />
        <circle cx="157" cy="241" r="4.3" stroke={PENCIL} strokeWidth="1.2" fill="currentColor" />
        <circle cx="156" cy="240" r="1.7" fill="white" opacity="0.65" />
      </g>
    </svg>
  );
}

export const Bandstand = memo(function Bandstand({ player }: { player: RefObject<Player | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // Generate the detailed SVG rigs once the stage is measured. They can't be
  // posed on the server and would otherwise add ~1.5 MB of paths to the HTML.
  const [players, setPlayers] = useState<ReturnType<typeof stageLayout>["players"]>([]);
  const sprites = useRef(new Map<AnimalId, SpriteHandle>());
  const lamps = useRef(new Map<AnimalId, SVGGElement>());

  useLayoutEffect(() => {
    const el = canvas.current!;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const { players, horizon } = stageLayout(w, h);
      lakeside(el, w, h, horizon);
      setPlayers(players);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!players.length) return;
    let movement: Movement;
    let frames: ReturnType<typeof framesFor>;
    let raf = 0, last = -Infinity;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!player.current || now - last < 1000 / 30 - 1) return;
      last = now;
      const position = player.current.position();
      const { beat, playing } = position;
      if (position.movement !== movement) {
        movement = position.movement;
        frames = framesFor(movement, players.map((p) => p.member));
      }
      for (const [animal, sprite] of sprites.current) {
        sprite.update(frames.compute(animal, beat, playing, 60 / movement.tempo));
      }
      for (const [animal, lamp] of lamps.current) {
        const pedal = playing && pedalAt(movement, animal, beat);
        lamp.setAttribute("color", !pedal ? "#38444d" : pedal.recording ? "#ff3929" : "#65ff8b");
        lamp.style.opacity = pedal ? String(0.78 + 0.22 * Math.exp(-pedal.phase * 15)) : "0.35";
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [player, players]);

  return (
    <div className={styles.scene}>
      <canvas ref={canvas} aria-hidden />
      <div className={styles.tooth} style={{ backgroundImage: PAPER_TOOTH }} />
      {players.map(({ member: { animal, instrument }, x, feet, size }) => (
        <div
          key={animal}
          className={styles.seat}
          style={{ width: size, left: x - size / 2, top: feet - size * 248 / 240, zIndex: Math.round(feet) }}
        >
          <AnimalSprite animal={animal} instrument={instrument} ref={(sprite) => { if (sprite) sprites.current.set(animal, sprite); }} />
          {instrument === "guitar" && <Pedal lamp={(el) => { if (el) lamps.current.set(animal, el); }} />}
        </div>
      ))}
    </div>
  );
});

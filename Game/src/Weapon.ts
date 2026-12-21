import { reach, type Grade } from "./Quality";
import { foxSlots } from "./GameState";
import { revealDuration } from "./Visibility";
import { state as s, type Kind } from "./GameState";
import { inWater, dist, type Point } from "./Pathfinding";
import { launch } from "./Projectiles";
import cfg from "../weapons.json";
const defs = cfg.types;
export abstract class Weapon {
  abstract cast(angle: number, length: number, g: Grade): void;
}
export class Bomb extends Weapon {
  cast(a: number, length: number, g: Grade) {
    launch("Bomb", a, Math.min(length, reach("Bomb", g)), s.pos, false, g);
  }
}
export class Bow extends Weapon {
  cast(a: number, _length: number, g: Grade) {
    launch("Bow", a, reach("Bow", g), s.pos, false, g);
  }
}
export class Shotgun extends Weapon {
  cast(a: number, _length: number, g: Grade) {
    const d = defs.Shotgun;
    for (let i = 0; i < d.pellets; i++)
      launch(
        "Shotgun",
        a +
          ((d.pellets === 1 ? 0 : i / (d.pellets - 1) - 0.5) *
            d.arc *
            Math.PI) /
            180,
        reach("Shotgun", g),
        s.pos,
        false,
        g,
        i === Math.floor(d.pellets / 2),
      );
  }
}
const weapons: Record<Kind, Weapon> = {
  Bomb: new Bomb(),
  Bow: new Bow(),
  Shotgun: new Shotgun(),
};
export function use(index: number, target: Point) {
  const slot = s.slots[index];
  if (
    inWater(s.pos) ||
    !slot ||
    slot.kind !== foxSlots[index] ||
    slot.remaining > 0
  )
    return;
  const a = Math.atan2(target.x - s.pos.x, target.z - s.pos.z);
  s.reveal = revealDuration;
  s.held = slot.kind;
  s.angle = a;
  weapons[slot.kind].cast(a, dist(s.pos, target), slot.grade);
  slot.remaining = defs[slot.kind].cooldown;
}

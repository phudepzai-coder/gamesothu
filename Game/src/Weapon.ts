import { foxSlots } from "./GameState";
import { revealDuration } from "./Visibility";
import { state as s, type Kind } from "./GameState";
import { inWater, dist, type Point } from "./Pathfinding";
import { launch } from "./Projectiles";
import cfg from "../weapons.json";
const defs = cfg.types;
export abstract class Weapon {
  abstract cast(angle: number, length: number): void;
}
export class Bomb extends Weapon {
  cast(a: number, length: number) {
    launch("Bomb", a, Math.min(length, defs.Bomb.range));
  }
}
export class Bow extends Weapon {
  cast(a: number) {
    launch("Bow", a, defs.Bow.range);
  }
}
export class Shotgun extends Weapon {
  cast(a: number) {
    const d = defs.Shotgun;
    for (let i = 0; i < d.pellets; i++)
      launch(
        "Shotgun",
        a +
          ((d.pellets === 1 ? 0 : i / (d.pellets - 1) - 0.5) *
            d.arc *
            Math.PI) /
            180,
        d.range,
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
  weapons[slot.kind].cast(a, dist(s.pos, target));
  slot.remaining = defs[slot.kind].cooldown;
  s.angle = a;
}

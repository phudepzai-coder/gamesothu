import { grades, type Grade } from "./Quality";
import {
  bombDistance,
  gorilla,
  heavy,
  cooldownRate,
  kit,
  spear,
  cooldown,
  playerRange as reach,
} from "./HeroKit";
import { spearLunge, strike } from "./Skill";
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
    launch("Bomb", a, bombDistance(length, g), s.pos, false, g);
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
            kit.arc *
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
class Spear extends Weapon {
  cast(angle: number, _length: number, grade: Grade) {
    const dmg = spear.damage + cfg.damageStep * grades[grade].step;
    if (gorilla) {
      spearLunge(angle, reach("Bow", grade), dmg);
      return;
    }
    s.spin = spear.duration;
    strike(reach("Bow", grade), dmg);
  }
}
const weapons: Record<Kind, Weapon> = {
  Bomb: new Bomb(),
  Bow: heavy ? new Spear() : new Bow(),
  Shotgun: new Shotgun(),
};
export function use(index: number, target: Point) {
  const slot = s.slots[index];
  if (
    (heavy && (s.dash || s.spin > 0 || s.lunge)) ||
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
  slot.remaining = cooldown(slot.kind);
}
export function tickCooldowns(dt: number) {
  const step = dt * cooldownRate();
  for (const slot of s.slots)
    if (slot)
      slot.remaining =
        slot.remaining <= step + 1e-8 ? 0 : slot.remaining - step;
  if (s.frenzy > 0)
    s.frenzy = s.frenzy <= dt + 1e-8 ? 0 : s.frenzy - dt;
}

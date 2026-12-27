import characters from "../characters.json";
import { buffalo } from "./HeroKit";
import { updateDash } from "./Skill";
import { state as s } from "./GameState";
import { steer } from "./Momentum";

const speed = buffalo ? characters.buffalo.speed : characters.hero.speed;

export function move(dt: number) {
  if (updateDash(dt)) return;
  const analog = Math.hypot(s.stick.x, s.stick.z);
  const a = s.pos,
    b = analog ? { x: a.x + s.stick.x, z: a.z + s.stick.z } : s.path[0];
  if (b) {
    const r = Math.atan2(b.x - a.x, b.z - a.z) - s.angle;
    s.angle += Math.atan2(Math.sin(r), Math.cos(r)) * (1 - Math.exp(-18 * dt));
  }
  if (steer(s, a, b, speed * (analog || 1), dt, !!analog)) s.path.shift();
}

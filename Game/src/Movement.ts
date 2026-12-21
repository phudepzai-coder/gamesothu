import { updateDash } from "./Skill";
import { tile } from "./MapLoader";
import { state as s } from "./GameState";
import { clear, dist, id } from "./Pathfinding";
export function move(dt: number) {
  if (updateDash(dt)) return;
  const analog = Math.hypot(s.stick.x, s.stick.z);
  const a = s.pos,
    b = analog ? { x: a.x + s.stick.x, z: a.z + s.stick.z } : s.path[0];
  if (!b) return;
  // Lội sông chậm một nửa, trên cầu vẫn đi bình thường.
  const speed = (tile(id(a)) === "r" ? 2 : 4) * (analog || 1);
  const d = dist(a, b),
    k = d ? Math.min(1, (speed * dt) / d) : 1;
  const r = Math.atan2(b.x - a.x, b.z - a.z) - s.angle;
  s.angle += Math.atan2(Math.sin(r), Math.cos(r)) * (1 - Math.exp(-18 * dt));
  const p =
    k === 1 ? b : { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k };
  if (clear(a, p)) s.pos = p;
  else if (clear(a, { ...a, x: p.x })) a.x = p.x;
  else if (clear(a, { ...a, z: p.z })) a.z = p.z;
  else s.path = [];
  if (!analog && k === 1) s.path.shift();
}

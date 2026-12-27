import { state as s, type Target } from "./GameState";
import { clear, type Point } from "./Pathfinding";
import cfg from "../weapons.json";

// Tìm điểm chạm đầu tiên trên cả đoạn di chuyển, độc lập thứ tự bot.
export function firstContact(from: Point, to: Point, radius: number) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const length = Math.hypot(dx, dz);
  if (!length) return;
  let best = Infinity;
  let target: Target | undefined;
  for (const list of [s.targets, s.bots, s.bosses]) {
    const size = radius + (list === s.bosses ? cfg.boss.radius : cfg.targetRadius);
    for (const t of list) {
      if (t.hp <= 0) continue;
      const x = t.x - from.x, z = t.z - from.z;
      const along = (x * dx + z * dz) / length;
      const side = (x * dz - z * dx) / length;
      if (along < 0 || Math.abs(side) > size) continue;
      const distance = Math.max(0, along - Math.sqrt(size * size - side * side));
      if (distance > length || distance >= best || !clear(from, t)) continue;
      best = distance;
      target = t;
    }
  }
  if (target) return {
    target,
    point: { x: from.x + dx * best / length, z: from.z + dz * best / length },
  };
}

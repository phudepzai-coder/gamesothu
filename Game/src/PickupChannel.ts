import { grades, type Grade } from "./Quality";
import { buffalo, weaponName } from "./HeroKit";
import { foxSlots } from "./GameState";
import { hero } from "../characters.json";
import { state as s, type Item } from "./GameState";
import { clear, point, dist, id, type Point } from "./Pathfinding";
import cfg from "../weapons.json";
// Hộp máu nằm trong túi cho đến khi người chơi chủ động dùng.
export function heal() {
  if (s.hp >= 100) return "Máu đã đầy";
  if (!s.medkits) return "Chưa có hộp máu";
  const amount = Math.min(100 - s.hp, cfg.heal);
  s.hp = Math.min(100, s.hp + cfg.heal);
  s.medkits--;
  return "+" + Math.round(amount) + " HP";
}
export function blocked(kind: Item, grade: Grade) {
  if (kind === "Medkit") {
    if (s.medkits >= cfg.medkitLimit) return "Túi đã đầy hộp máu";
    return "";
  }
  if (!foxSlots.includes(kind)) return "Cáo không dùng được vũ khí này";
  const old = s.slots[foxSlots.indexOf(kind)];
  return old && grades[old.grade ?? "gold"].step >= grades[grade].step
    ? "Đã có " + weaponName(kind)
    : "";
}
export function resetChannel() {
  for (const p of s.pickups) p.progress = 0;
  s.collecting.length = 0;
}
export function snap(p: Point) {
  return s.pickups.some((q) => q.active && q.cell === id(p)) ? point(id(p)) : p;
}
export function channel(dt: number) {
  // Mỗi món có tiến độ riêng. Đi tiếp hoặc nhận sát thương không hủy nhặt.
  const active = s.collecting;
  active.length = 0;
  for (let i = 0; i < s.pickups.length; i++) {
    const p = s.pickups[i];
    if (!p.active) continue;
    if (!p.progress) {
      const center = point(p.cell);
      if (
        dist(s.pos, center) > 0.83 ||
        blocked(p.kind, p.grade) ||
        !clear(s.pos, center)
      )
        continue;
    }
    p.progress += dt * (buffalo ? 1 : hero.pickupSpeed);
    active.push(i);
  }
  // Nếu nhiều món hoàn tất cùng lúc, xét phẩm chất cao trước để tránh mất món thấp.
  if (active.length > 1)
    active.sort(
      (a, b) =>
        grades[s.pickups[b].grade].step - grades[s.pickups[a].grade].step,
    );
  let pending = 0;
  for (const i of active) {
    const p = s.pickups[i];
    if (blocked(p.kind, p.grade)) {
      p.progress = 0;
      continue;
    }
    if (p.progress + 1e-8 < cfg.channelSeconds) {
      active[pending++] = i;
      continue;
    }
    p.progress = 0;
    p.active = false;
    p.timer = cfg.houseSeconds;
    if (p.kind === "Medkit") {
      s.medkits++;
      continue;
    }
    s.held = p.kind;
    const index = foxSlots.indexOf(p.kind);
    s.slots[index] = {
      kind: p.kind,
      grade: p.grade,
      remaining: s.slots[index]?.remaining ?? 0,
      order: ++s.serial,
    };
  }
  active.length = pending;
}

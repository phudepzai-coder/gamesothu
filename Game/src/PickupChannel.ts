import { grades, type Grade } from "./Quality";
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
    ? "Đã có " + cfg.types[kind].name
    : "";
}
export function resetChannel() {
  s.channel = 0;
  s.collecting = -1;
}
export function snap(p: Point) {
  return s.pickups.some((q) => q.active && q.cell === id(p)) ? point(id(p)) : p;
}
export function channel(dt: number) {
  // Chạm một lần là đủ. Không đổi mục tiêu khi đang nhặt và bị đẩy lùi.
  let p = s.pickups.find((q) => q.active && q.cell === s.collecting);
  if (!p) {
    let radius = 0.83;
    for (const q of s.pickups) {
      if (!q.active || blocked(q.kind, q.grade)) continue;
      const center = point(q.cell),
        d = dist(center, s.pos);
      if (d <= radius && clear(s.pos, center)) {
        p = q;
        radius = d;
      }
    }
  }
  if (!p || blocked(p.kind, p.grade)) {
    resetChannel();
    return;
  }
  if (s.collecting !== p.cell) {
    resetChannel();
    s.collecting = p.cell;
  }
  // Nội tại của Cáo tăng tiến độ cho cả vũ khí và hộp máu.
  s.channel += dt * hero.pickupSpeed;
  if (s.channel + 1e-8 < cfg.channelSeconds) return;
  p.active = false;
  p.timer = cfg.houseSeconds;
  if (p.kind === "Medkit") {
    s.medkits++;
    resetChannel();
    return;
  }
  s.held = p.kind;
  const index = foxSlots.indexOf(p.kind);
  s.slots[index] = {
    kind: p.kind,
    grade: p.grade,
    remaining: s.slots[index]?.remaining ?? 0,
    order: ++s.serial,
  };
  p.active = false;
  resetChannel();
}

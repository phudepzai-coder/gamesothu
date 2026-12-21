import { hero } from "../characters.json";
import { state as s, type Item } from "./GameState";
import { point, dist, id, type Point } from "./Pathfinding";
import cfg from "../weapons.json";
export function blocked(kind: Item) {
  if (kind === "Medkit") {
    if (s.medkitsUsed >= cfg.medkitLimit)
      return "Đã dùng hết lượt nhặt hộp máu";
    return s.hp >= 100 ? "Máu đã đầy" : "";
  }
  return s.slots.some((w) => w?.kind === kind)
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
export function channel(dt: number, moved: boolean) {
  const p = s.pickups.find((q) => q.active && q.cell === id(s.pos));
  if (
    !p ||
    blocked(p.kind) ||
    moved ||
    s.dash ||
    s.path.length ||
    dist(point(p.cell), s.pos) > 1e-7
  ) {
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
    s.medkitsUsed++;
    s.hp = Math.min(100, s.hp + cfg.heal);
    resetChannel();
    return;
  }
  s.held = p.kind;
  const index = s.slots.findIndex((w) => !w);
  s.slots[index] = { kind: p.kind, remaining: 0, order: ++s.serial };
  p.active = false;
  resetChannel();
}

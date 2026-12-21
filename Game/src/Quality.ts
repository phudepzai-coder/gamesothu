import cfg from "../weapons.json";
import type { Kind } from "./GameState";
export const grades = cfg.qualities;
export type Grade = keyof typeof grades;
// Chỉ boss mới được cấp Tối Thượng.
const normal = ["bronze", "silver", "gold"] as const;
const total = normal.reduce((a, g) => a + grades[g].weight, 0);
export function randomGrade(): Grade {
  let r = Math.random() * total;
  return normal.find((g) => (r -= grades[g].weight) < 0) ?? "bronze";
}
export function reach(k: Kind, g: Grade = "gold") {
  return cfg.types[k].range * (1 + grades[g].step * cfg.rangeStep);
}
// Chênh lệch tính cho toàn bộ loạt đạn trước khi giảm theo khoảng cách.
export function damage(k: Kind, g: Grade = "gold") {
  return (
    cfg.types[k].damage +
    (cfg.damageStep * grades[g].step) /
      (k === "Shotgun" ? cfg.types.Shotgun.pellets : 1)
  );
}
export const art = (k: Kind, g: Grade = "gold") => k + "-" + g;

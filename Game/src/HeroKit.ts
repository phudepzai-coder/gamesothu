import cfg from "../weapons.json";
import type { Kind } from "./GameState";
import { art, grades, type Grade } from "./Quality";

export const selectionKey = "island-hero";
export let buffalo = false;
try {
  buffalo = typeof window !== "undefined" && localStorage.getItem(selectionKey) === "buffalo";
} catch {}
export const kit = buffalo ? cfg.player.buffalo : cfg.player.fox;
export const { spear, charge } = cfg.player.buffalo;
// Vật phẩm ô đầu chuyển thành vũ khí tương ứng của nhân vật khi rơi ra.
export function weaponName(k: Kind) {
  return buffalo && k === "Bow" ? "Giáo" : cfg.types[k].name;
}
export function playerArt(k: Kind, grade: Grade = "gold") {
  return buffalo && k === "Bow" ? "Spear-" + grade : art(k, grade);
}
export function playerRange(k: Kind, grade: Grade = "gold") {
  if (buffalo && k === "Bomb") {
    const { rollRange, ultimateRollRange } = cfg.player.buffalo;
    return grade === "ultimate" ? ultimateRollRange : rollRange;
  }
  if (!buffalo && k !== "Bomb") {
    const fox = cfg.player.fox;
    const step = grades[grade].step;
    return k === "Bow"
      ? fox.bowRange + step * fox.bowStep
      : fox.shotRange + step * fox.shotStep;
  }
  const range = k === "Bow" ? spear.range
    : k === "Shotgun" ? kit.shotRange : cfg.types.Bomb.range;
  return range * (1 + grades[grade].step * cfg.rangeStep);
}
// Trâu chỉ chọn hướng lăn, còn Cáo chọn cả điểm đáp.
export function bombDistance(distance: number, grade: Grade = "gold") {
  const range = playerRange("Bomb", grade);
  return buffalo ? range : Math.min(distance, range);
}
export function cooldown(k: Kind) {
  return buffalo && k === "Bow" ? spear.cooldown : cfg.types[k].cooldown;
}

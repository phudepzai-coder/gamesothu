import characters from "../characters.json";
import cfg from "../weapons.json";
import type { Kind } from "./GameState";
import { state as s } from "./GameState";
import { art, grades, type Grade } from "./Quality";

export type HeroId = "fox" | "buffalo" | "gorilla";
export const selectionKey = "island-hero";
export let heroId: HeroId = "fox";
try {
  const saved =
    typeof window !== "undefined" ? localStorage.getItem(selectionKey) : null;
  if (saved === "buffalo" || saved === "gorilla") heroId = saved;
} catch {}
export const buffalo = heroId === "buffalo";
export const gorilla = heroId === "gorilla";
export const heavy = buffalo || gorilla;
export const heroName = gorilla ? "Khỉ đột" : buffalo ? "Trâu" : "Cáo";
export const heroSkillName = gorilla ? "Nhảy dậm" : buffalo ? "Húc" : "Lướt";
export const kit = gorilla
  ? cfg.player.gorilla
  : buffalo
    ? cfg.player.buffalo
    : cfg.player.fox;
export const { spear, charge } = cfg.player.buffalo;
export const gorillaSpear = cfg.player.gorilla.spear;
export const slam = characters.gorilla.slam;

export function excite() {
  if (buffalo) s.frenzy = characters.buffalo.frenzyDuration;
}

export function maxHp() {
  return gorilla ? characters.gorilla.hp : 100;
}

export function damageTaken(amount: number) {
  return gorilla ? amount * (1 - characters.gorilla.armor) : amount;
}

export function moveSpeed() {
  if (gorilla) return characters.gorilla.speed;
  if (buffalo)
    return s.frenzy > 0 ? characters.buffalo.frenzySpeed : characters.buffalo.speed;
  return characters.hero.speed;
}

export function cooldownRate() {
  return buffalo && s.frenzy > 0 ? characters.buffalo.frenzyCooldownRate : 1;
}

export function rollTravelTime(range: number) {
  return range ? range / cfg.player.buffalo.rollSpeed : 0;
}

export function bombRadius(enemy = false) {
  if (enemy) return cfg.types.Bomb.radius;
  return gorilla
    ? cfg.player.gorilla.bombRadius
    : buffalo
      ? cfg.player.buffalo.bombRadius
      : cfg.types.Bomb.radius;
}

export function bombTravelTime(range: number, enemy = false, rolling = false) {
  if (rolling) return rollTravelTime(range);
  if (!enemy && gorilla) return cfg.player.gorilla.bombDuration;
  return cfg.types.Bomb.duration;
}

export function bombHeight(enemy = false, rolling = false) {
  if (rolling) return 0;
  if (!enemy && gorilla) return cfg.player.gorilla.bombHeight;
  return cfg.types.Bomb.height;
}

// Vật phẩm ô đầu chuyển thành vũ khí tương ứng của nhân vật khi rơi ra.
export function weaponName(k: Kind) {
  return heavy && k === "Bow" ? "Giáo" : cfg.types[k].name;
}
export function playerArt(k: Kind, grade: Grade = "gold") {
  return heavy && k === "Bow" ? "Spear-" + grade : art(k, grade);
}
export function playerRange(k: Kind, grade: Grade = "gold") {
  const step = grades[grade].step;
  if (gorilla) {
    if (k === "Bow") return gorillaSpear.range + step * gorillaSpear.rangeStep;
    const base =
      k === "Bomb"
        ? cfg.player.gorilla.bombRange
        : cfg.player.gorilla.shotRange;
    return base * (1 + step * cfg.rangeStep);
  }
  if (buffalo && k === "Bomb") return cfg.player.buffalo.rollRanges[grade];
  if (!heavy && k !== "Bomb") {
    const fox = cfg.player.fox;
    return k === "Bow"
      ? fox.bowRange + step * fox.bowStep
      : fox.shotRange + step * fox.shotStep;
  }
  const range =
    k === "Bow"
      ? spear.range
      : k === "Shotgun"
        ? kit.shotRange
        : cfg.types.Bomb.range;
  return range * (1 + step * cfg.rangeStep);
}
// Trâu chỉ chọn hướng lăn cố định, còn Cáo và Khỉ đột chọn cả điểm đáp.
export function bombDistance(distance: number, grade: Grade = "gold") {
  const range = playerRange("Bomb", grade);
  return buffalo ? range : Math.min(distance, range);
}
export function cooldown(k: Kind) {
  if (gorilla && k === "Bow") return gorillaSpear.cooldown;
  return buffalo && k === "Bow" ? spear.cooldown : cfg.types[k].cooldown;
}
s.hp = maxHp();

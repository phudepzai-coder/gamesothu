import type { Kind } from "./GameState";
export const costs = [
  0, 0, 2, 5, 10, 15, 20, 30, 45, 60, 100, 150, 200, 400, 600, 1000, 1500, 2200,
  3000, 4962, 9000,
] as const;
// Bảng chỉ số Cáo theo cấp (chỉ mục 1..20).
export const foxHealth = [
  0, 1100, 1375, 1719, 2149, 2686, 3358, 4198, 5248, 6560, 8196, 10250, 12813,
  16016, 20020, 25025, 31281, 39101, 48877, 61096, 76370,
] as const;
export const foxDamage = [
  0, 1100, 1375, 1719, 2149, 2686, 3358, 4198, 5248, 6560, 8196, 10250, 12813,
  16016, 20020, 25025, 31281, 39101, 48877, 61096, 76370,
] as const;
export const foxSpeed = 97;
// Bảng chỉ số Trâu (Buck) theo cấp (chỉ mục 1..20).
export const buckHealth = [
  0, 1500, 1875, 2344, 2930, 3662, 4578, 5722, 7153, 8941, 11176, 13970, 17462,
  21828, 27285, 34106, 42633, 53291, 66613, 83267, 104083,
] as const;
export const buckDamage = [
  0, 1450, 1813, 2266, 2832, 3540, 4425, 5531, 6914, 8643, 10803, 13504, 16880,
  21100, 26375, 32969, 41211, 51514, 64393, 80491, 100614,
] as const;
export const buckSpeed = 62;
// Bảng chỉ số Khỉ đột theo cấp (chỉ mục 1..20).
export const gorillaHealth = [
  0, 2000, 2500, 3125, 3906, 4883, 6104, 7629, 9537, 11921, 14901, 18626, 23283,
  29104, 36380, 45475, 56843, 71054, 88818, 111022, 138778,
] as const;
export const gorillaDamage = [
  0, 1600, 2000, 2500, 3125, 3906, 4883, 6104, 7629, 9537, 11921, 14901, 18626,
  23283, 29104, 36380, 45475, 56843, 71054, 88818, 111022,
] as const;
export const gorillaCosts = [
  0, 0, 2, 5, 10, 15, 20, 30, 40, 55, 80, 120, 170, 240, 340, 480, 600, 700,
  800, 900, 1000,
] as const;
export const gorillaSpeed = 99;
export const cap = costs.length - 1;
export const dailyShards = [20, 10, 30];
export const storeShards = [25, 60, 150];
export type Progress = {
  level: number;
  shards: number;
  weapons: Record<Kind, number>;
};
export const fmt = (n: number) => n.toLocaleString("vi-VN");
export function restore(
  value: Partial<Progress> | undefined,
  old: boolean,
): Progress {
  const level = value?.level ?? (old ? 5 : 1),
    shards = value?.shards ?? 0;
  const base =
    Number.isInteger(level) && level >= 1 && level <= cap ? level : 1;
  // Hồ sơ cũ được đồng bộ vũ khí về cấp Cáo, giữ các nâng cấp dở dang hợp lệ.
  const rank = (k: Kind) =>
    base < cap && value?.weapons?.[k] === base + 1 ? base + 1 : base;
  return {
    level: base,
    weapons: { Bow: rank("Bow"), Bomb: rank("Bomb"), Shotgun: rank("Shotgun") },
    shards: Number.isSafeInteger(shards) && shards >= 0 ? shards : 0,
  };
}
export function required(p: Progress) {
  return costs[p.level + 1] ?? 0;
}
export function spent(level: number) {
  return costs.slice(2, level + 1).reduce<number>((a, b) => a + b, 0);
}
export function completed(p: Progress) {
  return Object.values(p.weapons).filter((v) => v === p.level + 1).length;
}
// Tổng vàng của cả ba vũ khí, đánh chỉ mục theo cấp đích.
export const goldCosts = [
  0, 0, 60, 180, 270, 920, 1640, 3950, 3390, 8400, 18300, 12500, 33600, 43000,
  160000, 200000, 400000, 1000000, 1750000, 2500000, 6090000,
] as const;
export const gearLevels = [3, 6, 9, 14];
export const instinctLevel = 12;
const skillLevels = [4, 5, 7, 8, 10, 11, 13];
export function points(level: number) {
  return skillLevels.filter((n) => n <= level).length;
}
export function milestone(level: number) {
  const slot = gearLevels.indexOf(level);
  if (slot >= 0) return "Mở ô trang bị " + (slot + 1);
  if (level === instinctLevel) return "Mở ô Bản năng";
  return skillLevels.includes(level) ? "+1 điểm kỹ năng" : "";
}
export function price(p: Progress, k: Kind) {
  const total = goldCosts[p.level + 1] ?? 0;
  if (!total || p.weapons[k] !== p.level) return 0;
  // Phân phần dư theo ô để giá không thay đổi khi chọn thứ tự khác.
  const index = { Bow: 0, Bomb: 1, Shotgun: 2 }[k];
  return Math.floor(total / 3) + Number(index < total % 3);
}
export function improve(
  wallet: { gold: number; fox: Progress },
  k: Kind,
  from: number,
) {
  const p = wallet.fox,
    amount = price(p, k);
  if (
    p.level !== from ||
    !amount ||
    !Number.isSafeInteger(wallet.gold) ||
    wallet.gold < amount
  )
    return false;
  wallet.gold -= amount;
  p.weapons[k]++;
  return true;
}
// Xác nhận đúng cấp đang xem, tránh trừ mảnh lần thứ hai khi bấm nhanh.
export function promote(p: Progress, from: number) {
  const cost = required(p);
  if (p.level !== from || completed(p) !== 3 || !cost || p.shards < cost)
    return false;
  p.shards -= cost;
  p.level++;
  return true;
}
export type UpgradeMenu = {
  refresh: () => void;
  option: (text: string, fn: () => void, disabled?: boolean) => void;
};

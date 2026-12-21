import { randomGrade, type Grade } from "./Quality";
import { state as s, type Kind, type Item } from "./GameState";
import cfg from "../weapons.json";
import { WIDTH, HEIGHT, tile, doors, walk } from "./MapLoader";
import { point, dist, clear, id, type Point } from "./Pathfinding";
export const kinds = Object.keys(cfg.types) as Kind[];
export const rarity = (k: Item) =>
  k === "Medkit"
    ? { color: "#67ff94", weight: 0 }
    : cfg.rarities[cfg.types[k].rarity as keyof typeof cfg.rarities];
const locations = Array.from({ length: WIDTH * HEIGHT }, (_, i) => i).filter(
  (i) => tile(i) === "W",
);
function choose() {
  let roll = Math.random() * kinds.reduce((a, k) => a + rarity(k).weight, 0);
  return kinds.find((k) => (roll -= rarity(k).weight) < 0) ?? kinds[0];
}
function free(i: number) {
  return !s.pickups.some(
    (q) => q.cell === i && (q.active || q.source === "house"),
  );
}
function place(
  cell: number,
  kind: Item,
  source: (typeof s.pickups)[number]["source"],
  grade: Grade = randomGrade(),
) {
  const p = s.pickups.find((q) => !q.active && q.source !== "house");
  if (p) return Object.assign(p, { cell, kind, grade, source, active: true });
}
export function spawn(
  kind?: Item,
  grade: Grade = kind ? "gold" : randomGrade(),
) {
  if (
    !kind &&
    s.pickups.filter((p) => p.active && p.source === "field").length >=
      cfg.limit
  )
    return;
  const list = locations.filter(free);
  if (!list.length) return;
  const cell = kind
    ? list.sort((a, b) => dist(s.pos, point(a)) - dist(s.pos, point(b)))[0]
    : list[Math.floor(Math.random() * list.length)];
  return place(cell, kind ?? choose(), kind ? "test" : "field", grade);
}
// Tìm hai ô gần vị trí bị hạ, không đặt chồng hoặc xuyên tường.
export function drop(pos: Point, weapon: Kind, grade: Grade, withKit = true) {
  const queue = [id(pos)],
    seen = new Set<number>();
  const loot: Item[] = withKit ? [weapon, "Medkit"] : [weapon];
  for (const i of queue) {
    if (seen.has(i)) continue;
    seen.add(i);
    if (free(i) && place(i, loot[0], "drop", grade)) loot.shift();
    if (!loot.length) return;
    for (const j of [i + 1, i - 1, i + WIDTH, i - WIDTH])
      if (walk(j) && clear(point(i), point(j))) queue.push(j);
  }
}
const indoor = (): Item => (Math.random() < 0.36 ? "Medkit" : choose());
for (const d of doors) place(d - 2 * WIDTH, indoor(), "house");
// Đảm bảo có vũ khí gần điểm xuất phát.
spawn(choose(), randomGrade())!.source = "field";
for (let i = 1; i < cfg.initial; i++) spawn();
export function tickSpawner(dt: number) {
  for (const p of s.pickups)
    if (!p.active && p.source === "house" && (p.timer -= dt) <= 1e-8) {
      p.kind = indoor();
      p.grade = randomGrade();
      p.active = true;
    }
  s.nextSpawn -= dt;
  if (s.nextSpawn <= 1e-8) {
    s.nextSpawn += cfg.spawnSeconds;
    spawn();
  }
}

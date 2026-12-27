import { WIDTH, HEIGHT } from "./MapLoader";
import { edge, walk, X, Z, cell, tile } from "./MapLoader";
export type Point = { x: number; z: number };
export const point = (i: number) => ({ x: X(i), z: Z(i) });
export const id = (p: Point) => cell(p.x, p.z);
// Ô cầu B vẫn cho phép chiến đấu.
export const inWater = (p: Point) => tile(id(p)) === "r";
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
function legal(a: number, b: number, overRail = false) {
  if (!edge(a, b, overRail)) return false;
  const c = Z(a) * WIDTH + X(b),
    d = Z(b) * WIDTH + X(a);
  return (
    edge(a, c, overRail) &&
    edge(c, b, overRail) &&
    edge(a, d, overRail) &&
    edge(d, b, overRail)
  );
}
// Duyệt từng biên ô mà đoạn thẳng cắt qua, kiểm tra cả hai bên tại góc.
export function clear(a: Point, b: Point, overRail = false) {
  let n = id(a);
  const dx = b.x - a.x,
    dz = b.z - a.z,
    s = Math.sign(dx),
    t = Math.sign(dz);
  while (n !== id(b)) {
    const u = s && X(n) !== X(id(b)) ? (X(n) + s * 0.5 - a.x) / dx : Infinity,
      v = t && Z(n) !== Z(id(b)) ? (Z(n) + t * 0.5 - a.z) / dz : Infinity;
    const next = n + (u <= v + 1e-9 ? s : 0) + (v <= u + 1e-9 ? t * WIDTH : 0);
    if (!legal(n, next, overRail)) return false;
    n = next;
  }
  return true;
}
export function route(start: Point, target: Point) {
  const a = id(start),
    b = id(target);
  if (!walk(b)) return [];
  const open = new Set([a]),
    cost = new Map([[a, 0]]),
    prev = new Map<number, number>();
  const score = (i: number) => cost.get(i)! + dist(point(i), point(b));
  while (open.size) {
    let n = -1;
    for (const i of open) if (n < 0 || score(i) < score(n)) n = i;
    if (n === b) {
      const path = [target, point(n)];
      while (n !== a) {
        n = prev.get(n)!;
        path.push(point(n));
      }
      const result: Point[] = [];
      let p = start;
      while (path.length) {
        const k = path.findIndex((q) => clear(p, q));
        if (k < 0) return [];
        p = path[k];
        result.push(p);
        path.length = k;
      }
      return result;
    }
    open.delete(n);
    for (const delta of [
      -WIDTH - 1,
      -WIDTH,
      -WIDTH + 1,
      -1,
      1,
      WIDTH - 1,
      WIDTH,
      WIDTH + 1,
    ]) {
      const j = n + delta;
      if (!legal(n, j)) continue;
      const g = cost.get(n)! + dist(point(n), point(j));
      if (g < (cost.get(j) ?? Infinity)) {
        cost.set(j, g);
        prev.set(j, n);
        open.add(j);
      }
    }
  }
  return [];
}

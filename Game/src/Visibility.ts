import { tile } from "./MapLoader";
import { dist, id, type Point } from "./Pathfinding";
export const revealDuration = 3;
export const inBush = (p: Point) => tile(id(p)) === "G";
// Người đứng sát vẫn nhìn thấy mục tiêu trong bụi.
export function hidden(p: Point, reveal: number, observer: Point) {
  return reveal <= 0 && inBush(p) && dist(p, observer) > 2;
}

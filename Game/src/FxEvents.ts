import type { Shot } from "./GameState";
import type { Point } from "./Pathfinding";
import type { Grade } from "./Quality";
// Logic chỉ phát tín hiệu, không phụ thuộc Three.js hay DOM.
export const effects: {
  launch?: (shot: Shot, owner: Point, grade: Grade, primary: boolean) => void;
  slam?: (pos: Point, radius: number) => void;
  tick?: (dt: number) => void;
} = {};
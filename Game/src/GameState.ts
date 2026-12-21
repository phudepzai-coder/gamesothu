import { type Grade } from "./Quality";
import cfg from "../weapons.json";
export type Kind = keyof typeof cfg.types;
// Ô cố định của Cáo theo thứ tự Q, W, E.
export const foxSlots: readonly Kind[] = ["Bow", "Bomb", "Shotgun"];
export type Item = Kind | "Medkit";
export type Target = Point & { hp: number };
export type Bot = Target & {
  name: "villager";
  weapon: Kind;
  grade: Grade;
  angle: number;
  cd: number;
  think: number;
  path: Point[];
  reveal: number;
  dropped: boolean;
};

export type Shot = Point & {
  enemy: boolean;
  damage: number;
  active: boolean;
  kind: Kind | "Explosion";
  angle: number;
  ox: number;
  oz: number;
  dx: number;
  dz: number;
  height: number;
  travel: number;
  range: number;
  age: number;
};
type Slot = { grade: Grade; kind: Kind; remaining: number; order: number };
import { starts, doors } from "./MapLoader";
import { point, dist, type Point } from "./Pathfinding";
const spawn = starts.sort(
  (a, b) => dist(point(a), { x: 90, z: 44 }) - dist(point(b), { x: 90, z: 44 }),
)[0];
export const state = {
  pos: point(spawn),
  hp: 100,
  reveal: 0,
  medkits: 0,
  held: null as Kind | null,
  bots: [] as Bot[],
  grace: 0,
  testing: false,
  slots: Array<Slot | null>(3).fill(null),
  serial: 0,
  pickups: Array.from(
    { length: cfg.limit + doors.length + 2 * (starts.length - 1) + 20 },
    () => ({
      kind: "Bow" as Item,
      grade: "gold" as Grade,
      source: "field" as "field" | "house" | "drop" | "test",
      timer: 0,
      cell: -1,
      active: false,
    }),
  ),
  nextSpawn: cfg.spawnSeconds,
  channel: 0,
  collecting: -1,
  targets: [] as Target[],
  shots: Array.from({ length: cfg.poolSize }, (): Shot => ({
    active: false,
    enemy: false,
    damage: 0,
    kind: "Bow",
    angle: 0,
    ox: 0,
    oz: 0,
    x: 0,
    z: 0,
    dx: 0,
    dz: 0,
    height: 0,
    travel: 0,
    range: 0,
    age: 0,
  })),
  path: [] as Point[],
  cooldown: 0,
  dash: null as null | { origin: Point; end: Point; elapsed: number },
  angle: 0,
  locked: true,
  stick: { x: 0, z: 0 },
};

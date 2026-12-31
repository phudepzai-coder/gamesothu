import { type Grade } from "./Quality";
import cfg from "../weapons.json";
export type Kind = keyof typeof cfg.types;
// Ô cố định của Cáo theo thứ tự Q, W, E.
export const foxSlots: readonly Kind[] = ["Bow", "Bomb", "Shotgun"];
export type Item = Kind | "Medkit";
export type Target = Point & { hp: number; airborne?: number };
export type Bot = Target & {
  name: "villager" | "Iron Golem";
  home: Point;
  idle: number;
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
  grade: Grade;
  fuse: number;
  travelTime: number;
  radius: number;
  heightPeak: number;
  rolling?: boolean;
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
export type Boss = Bot & {
  alert: number;
  windup: number;
  aimDistance: number;
  cooldowns: Record<Kind, number>;
};
const bosses = cfg.boss.homes.map(([x, z]): Boss => ({
  name: "Iron Golem",
  x,
  z,
  home: { x, z },
  hp: cfg.boss.hp,
  idle: 0,
  grade: "ultimate",
  weapon: "Bow",
  angle: 0,
  cd: 1,
  think: 0,
  path: [],
  reveal: 0,
  dropped: false,
  alert: 0,
  windup: 0,
  aimDistance: 0,
  cooldowns: { Bow: 0, Bomb: 0, Shotgun: 0 },
}));
export const state = {
  spin: 0,
  frenzy: 0,
  lunge: null as null | {
    origin: Point;
    end: Point;
    elapsed: number;
    duration: number;
    damage: number;
    hit: boolean;
  },
  weaponRanks: { Bow: 1, Bomb: 1, Shotgun: 1 },
  pos: point(spawn),
  hp: 100,
  reveal: 0,
  medkits: 0,
  held: null as Kind | null,
  bosses,
  bots: [] as Bot[],
  grace: 0,
  testing: false,
  slots: Array<Slot | null>(3).fill(null),
  serial: 0,
  pickups: Array.from(
    {
      length:
        cfg.limit + doors.length + 2 * (starts.length - 1) + bosses.length + 20,
    },
    () => ({
      kind: "Bow" as Item,
      grade: "gold" as Grade,
      source: "field" as "field" | "house" | "drop" | "test",
      timer: 0,
      progress: 0,
      cell: -1,
      active: false,
    }),
  ),
  nextSpawn: cfg.spawnSeconds,
  collecting: [] as number[],
  targets: [] as Target[],
  shots: Array.from({ length: cfg.poolSize }, (): Shot => ({
    active: false,
    grade: "gold",
    enemy: false,
    fuse: 0,
    travelTime: 0,
    radius: cfg.types.Bomb.radius,
    heightPeak: cfg.types.Bomb.height,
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
  stick: { x: 0, z: 0 },
};

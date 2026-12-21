import { effects } from "./FxEvents";
import { damage, type Grade } from "./Quality";
import { state as s, type Kind, type Shot, type Target } from "./GameState";
import { clear, dist, type Point } from "./Pathfinding";

import cfg from "../weapons.json";
const defs = cfg.types;
// Dùng lại bản ghi cho đạn và hiệu ứng, kể cả khi bom chuyển sang nổ.
export function launch(
  kind: Kind,
  angle: number,
  range: number,
  origin: Point = s.pos,
  enemy = false,
  grade: Grade = "gold",
  primary = true,
) {
  const p = s.shots.find((q) => !q.active);
  if (!p) return;
  p.enemy = enemy;
  p.grade = grade;
  p.damage =
    damage(kind, grade) *
    (s.bosses.some((b) => b === origin)
      ? cfg.boss.damageMultiplier
      : enemy
        ? cfg.bot.damageMultiplier
        : 1);
  p.kind = kind;
  p.active = true;
  p.age = p.height = p.travel = 0;
  p.angle = angle;
  p.range = range;
  p.x = p.ox = origin.x;
  p.z = p.oz = origin.z;
  p.dx = Math.sin(angle);
  p.dz = Math.cos(angle);
  effects.launch?.(p, origin, grade, primary);
  return p;
}
export function hurt(damage: number) {
  s.hp = Math.max(0, s.hp - damage);
}
function hit(t: Target | null, origin: Point, damage: number, push: number) {
  if (t) {
    t.hp = Math.max(0, t.hp - damage);
    if ("alert" in t) t.alert = cfg.boss.alertSeconds;
  } else hurt(damage);
  if (!push) return;
  const pos = t ?? s.pos;
  const a = Math.atan2(pos.x - origin.x, pos.z - origin.z);
  const dest = { x: pos.x + push * Math.sin(a), z: pos.z + push * Math.cos(a) };
  if (clear(pos, dest)) {
    if (t) Object.assign(t, dest);
    else {
      s.dash = null;
      s.path = [];
      s.pos = dest;
    }
  }
}
function explode(p: Shot) {
  const d = defs.Bomb;
  p.kind = "Explosion";
  p.age = 0;
  p.height = 0;
  // Chỉ tác động lên phe đối phương, kể cả khi nổ ngay dưới chân người ném.
  const victims = p.enemy ? [null] : [...s.targets, ...s.bots, ...s.bosses];
  for (const t of victims) {
    const r = dist(t ?? s.pos, p) / d.radius;
    if (r <= 1) hit(t, p, p.damage * (1 - r * d.falloff), d.push);
  }
}
export function advance(dt: number) {
  for (const p of s.shots) {
    if (!p.active) continue;
    p.age += dt;
    if (p.kind === "Explosion") {
      if (p.age >= defs.Bomb.effect) p.active = false;
      continue;
    }
    if (p.kind === "Bomb") {
      const t = Math.min(1, (p.age + 1e-9) / defs.Bomb.duration);
      p.x = p.ox + p.dx * p.range * t;
      p.z = p.oz + p.dz * p.range * t;
      p.height = 4 * defs.Bomb.height * t * (1 - t);
      if (t >= 1) explode(p);
      continue;
    }
    const d = defs[p.kind];
    const end = Math.min(p.range, p.travel + d.speed * dt);
    // Chia nhỏ bước bay để không xuyên góc tường hoặc bỏ qua mục tiêu.
    while (p.active && p.travel < end) {
      const next = Math.min(end, p.travel + cfg.targetRadius / 3);
      const q = { x: p.ox + p.dx * next, z: p.oz + p.dz * next };
      if (!clear(p, q)) {
        p.active = false;
        break;
      }
      p.travel = next;
      p.x = q.x;
      p.z = q.z;
      let victim: Target | undefined,
        best = Infinity;
      if (p.enemy) {
        if (dist(p, s.pos) <= cfg.targetRadius + d.radius) {
          hurt(
            p.damage *
              (p.kind === "Shotgun"
                ? 1 - (defs.Shotgun.falloff * next) / p.range
                : 1),
          );
          p.active = false;
        }
        continue;
      }
      for (const list of [s.targets, s.bots, s.bosses])
        for (const t of list) {
          const r = dist(p, t);
          if (
            t.hp > 0 &&
            r <=
              (list === s.bosses ? cfg.boss.radius : cfg.targetRadius) +
                d.radius &&
            r < best
          ) {
            victim = t;
            best = r;
          }
        }
      if (victim) {
        hit(
          victim,
          p,
          p.damage *
            (1 -
              (p.kind === "Shotgun"
                ? (defs.Shotgun.falloff * next) / p.range
                : 0)),
          0,
        );
        p.active = false;
      }
    }
    if (p.travel >= p.range) p.active = false;
  }
  effects.tick?.(dt);
}

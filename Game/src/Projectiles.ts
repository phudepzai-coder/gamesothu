import { firstContact } from "./Contact";
import {
  bombHeight,
  bombRadius,
  bombTravelTime,
  buffalo,
  damageTaken,
  excite,
  heavy,
  kit,
} from "./HeroKit";
import { impact } from "./Momentum";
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
  p.rolling = !enemy && buffalo && kind === "Bomb";
  p.fuse = enemy ? 0 : kit.fuse;
  p.travelTime = bombTravelTime(range, enemy, p.rolling);
  p.radius = bombRadius(enemy);
  p.heightPeak = bombHeight(enemy, p.rolling);
  p.grade = grade;
  p.damage =
    damage(kind, grade, enemy ? 1 : s.weaponRanks[kind]) *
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
  s.hp = Math.max(0, s.hp - damageTaken(damage));
}
function hit(t: Target | null, origin: Shot, damage: number, push: number) {
  if (t) {
    t.hp = Math.max(0, t.hp - damage);
    if ("alert" in t) t.alert = cfg.boss.alertSeconds;
    if (!origin.enemy && damage > 0) excite();
  } else hurt(damage);
  if (damage <= 0) return;
  const pos = t ?? s.pos;
  // Bom đẩy từ tâm nổ, các đạn khác đẩy theo hướng bay.
  const r = origin.kind === "Explosion" ? dist(pos, origin) : 0;
  impact(
    t,
    r ? (pos.x - origin.x) / r : origin.dx,
    r ? (pos.z - origin.z) / r : origin.dz,
    push,
  );
}
function explode(p: Shot) {
  const d = defs.Bomb;
  p.kind = "Explosion";
  p.age = 0;
  p.height = 0;
  // Chỉ tác động lên phe đối phương, kể cả khi nổ ngay dưới chân người ném.
  const victims = p.enemy ? [null] : [...s.targets, ...s.bots, ...s.bosses];
  for (const t of victims) {
    const r = dist(t ?? s.pos, p) / p.radius;
    if (r <= 1) hit(t, p, p.damage * (1 - r * d.falloff), d.push);
  }
}
export function advance(dt: number) {
  s.spin = Math.max(0, s.spin - dt);
  for (const p of s.shots) {
    if (!p.active) continue;
    p.age += dt;
    if (p.kind === "Explosion") {
      if (p.age >= defs.Bomb.effect) p.active = false;
      continue;
    }
    if (p.kind === "Bomb") {
      // Ngòi nổ chỉ đếm sau khi bom chạm đất hoặc dừng lăn.
      const t = p.travelTime ? Math.min(1, (p.age + 1e-9) / p.travelTime) : 1;
      const next = { x: p.ox + p.dx * p.range * t, z: p.oz + p.dz * p.range * t };
      if (p.rolling && p.age - dt < p.travelTime - 1e-9) {
        const contact = firstContact(p, next, 0.27);
        if (contact) {
          Object.assign(p, contact.point);
          explode(p);
          continue;
        }
        if (!clear(p, next)) {
          p.travelTime = p.age;
          p.range = p.travel;
        } else Object.assign(p, next);
      } else if (!p.rolling) Object.assign(p, next);
      p.travel = Math.hypot(p.x - p.ox, p.z - p.oz);
      p.height = p.rolling ? 0 : 4 * p.heightPeak * t * (1 - t);
      if (p.age + 1e-9 >= p.travelTime + p.fuse) explode(p);
      continue;
    }
    const d = defs[p.kind];
    const radius = p.kind === "Shotgun" && !p.enemy ? (heavy ? 0.16 : 0.05) : d.radius;
    const end = Math.min(p.range, p.travel + d.speed * dt);
    // Chia nhỏ bước bay để không xuyên góc tường hoặc bỏ qua mục tiêu.
    while (p.active && p.travel < end) {
      const next = Math.min(end, p.travel + cfg.targetRadius / 3);
      const q = { x: p.ox + p.dx * next, z: p.oz + p.dz * next };
      if (!clear(p, q, true)) {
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
          hit(
            null,
            p,
            p.damage *
              (p.kind === "Shotgun"
                ? 1 - (defs.Shotgun.falloff * next) / p.range
                : 1),
            d.push,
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
                radius &&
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
          d.push,
        );
        p.active = false;
      }
    }
    if (p.travel >= p.range) p.active = false;
  }
  effects.tick?.(dt);
}

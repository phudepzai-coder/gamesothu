import { landed, resetMotion } from "./Momentum";
import { buffalo, charge, excite, spear } from "./HeroKit";
import { impact } from "./Momentum";
import { revealDuration } from "./Visibility";
import { firstContact } from "./Contact";
import { hero } from "../characters.json";
import { state as s } from "./GameState";
import { inWater, clear, dist, type Point } from "./Pathfinding";

const skill = buffalo ? charge : hero.dash;
export function strike(radius: number, damage: number) {
  for (const list of [s.targets, s.bots, s.bosses]) {
    for (const t of list) {
      if (t.hp <= 0 || dist(s.pos, t) > radius || !clear(s.pos, t, true))
        continue;
      t.hp = Math.max(0, t.hp - damage);
      excite();
      const a = Math.atan2(t.x - s.pos.x, t.z - s.pos.z);
      impact(t, Math.sin(a), Math.cos(a), spear.push);
    }
  }
}
export function dashEnd(target: Point) {
  const origin = s.pos;
  const length = dist(origin, target);
  if (length < 0.01) return;
  const dx = (target.x - origin.x) / length,
    dz = (target.z - origin.z) / length;
  const at = (d: number) => ({ x: origin.x + dx * d, z: origin.z + dz * d });
  // Tìm điểm xa nhất trước vật cản, không đi vòng như khi nhấp chuột.
  let range = skill.range;
  if (!clear(origin, at(range))) {
    let lo = 0,
      hi = range;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if (clear(origin, at(mid))) lo = mid;
      else hi = mid;
    }
    range = Math.max(0, lo - 0.02);
  }
  if (range < 0.05) return;
  return at(range);
}
export function dash(target: Point) {
  if (s.spin > 0 || inWater(s.pos) || s.cooldown > 0 || s.dash) return;
  const origin = s.pos,
    end = dashEnd(target);
  if (!end) return;
  if (buffalo) s.reveal = revealDuration;
  resetMotion(s);
  s.path = [];
  s.angle = Math.atan2(end.x - origin.x, end.z - origin.z);
  s.dash = { origin, end, elapsed: buffalo ? -charge.windup : 0 };
  s.cooldown = skill.cooldown;
}

export function updateDash(dt: number) {
  s.cooldown = s.cooldown <= dt + 1e-9 ? 0 : s.cooldown - dt;
  const d = s.dash;
  if (!d) return false;
  d.elapsed += dt;
  if (buffalo && d.elapsed <= 1e-9) return true;
  const u = Math.min(1, (d.elapsed + 1e-9) / skill.duration);
  // Tăng tốc nhanh ở đầu cú lướt và hãm dần khi tiếp đất.
  const t = u + u * u * (1 - u);
  const next = {
    x: d.origin.x + (d.end.x - d.origin.x) * t,
    z: d.origin.z + (d.end.z - d.origin.z) * t,
  };
  const contact = buffalo ? firstContact(s.pos, next, 0.56) : undefined;
  if (contact) {
    const { target, point } = contact;
    s.pos = point;
    s.dash = null;
    s.path = [];
    resetMotion(s);
    target.hp = Math.max(0, target.hp - charge.damage);
    target.airborne = charge.lift;
    excite();
    impact(target, Math.sin(s.angle), Math.cos(s.angle), 1.15);
    return true;
  }
  s.pos = next;
  if (t >= 1) {
    landed(d.origin, d.end);
    s.dash = null;
  }
  return true;
}

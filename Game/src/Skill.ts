import { landed, resetMotion } from "./Momentum";
import {
  buffalo,
  charge,
  excite,
  gorilla,
  gorillaSpear,
  slam,
  spear,
} from "./HeroKit";
import { impact } from "./Momentum";
import { revealDuration } from "./Visibility";
import { firstContact } from "./Contact";
import { effects } from "./FxEvents";
import { hero } from "../characters.json";
import { state as s } from "./GameState";
import { inWater, clear, dist, type Point } from "./Pathfinding";

const skill = gorilla ? slam : buffalo ? charge : hero.dash;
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
function furthest(origin: Point, angle: number, maxRange: number) {
  const dx = Math.sin(angle),
    dz = Math.cos(angle);
  const at = (d: number) => ({ x: origin.x + dx * d, z: origin.z + dz * d });
  let range = maxRange;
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
export function spearLunge(angle: number, range: number, damage: number) {
  const origin = s.pos,
    end = furthest(origin, angle, range) ?? origin;
  resetMotion(s);
  s.path = [];
  s.angle = angle;
  s.lunge = {
    origin,
    end,
    elapsed: 0,
    duration: gorillaSpear.duration,
    damage,
    hit: false,
  };
}
export function updateLunge(dt: number) {
  const l = s.lunge;
  if (!l) return false;
  l.elapsed += dt;
  const u = Math.min(1, (l.elapsed + 1e-9) / l.duration);
  const t = 1 - (1 - u) * (1 - u);
  const next = {
    x: l.origin.x + (l.end.x - l.origin.x) * t,
    z: l.origin.z + (l.end.z - l.origin.z) * t,
  };
  if (!l.hit) {
    const contact = firstContact(s.pos, next, 0.62);
    if (contact) {
      const { target, point } = contact;
      s.pos = point;
      l.hit = true;
      target.hp = Math.max(0, target.hp - l.damage);
      impact(target, Math.sin(s.angle), Math.cos(s.angle), gorillaSpear.push);
      s.lunge = null;
      resetMotion(s);
      return true;
    }
  }
  s.pos = next;
  if (t >= 1) {
    s.lunge = null;
    resetMotion(s);
  }
  return true;
}
function slamImpact() {
  effects.slam?.(s.pos, slam.radius);
  for (const list of [s.targets, s.bots, s.bosses]) {
    for (const t of list) {
      const r = dist(s.pos, t);
      if (t.hp <= 0 || r > slam.radius || !clear(s.pos, t, true)) continue;
      t.hp = Math.max(0, t.hp - slam.damage);
      t.airborne = slam.lift;
      const a = r > 0.001 ? Math.atan2(t.x - s.pos.x, t.z - s.pos.z) : s.angle;
      impact(t, Math.sin(a), Math.cos(a), slam.push);
    }
  }
}
export function dashEnd(target: Point) {
  const origin = s.pos;
  const length = dist(origin, target);
  if (length < 0.01) return;
  return furthest(
    origin,
    Math.atan2(target.x - origin.x, target.z - origin.z),
    skill.range,
  );
}
export function dash(target: Point) {
  if (s.spin > 0 || s.lunge || inWater(s.pos) || s.cooldown > 0 || s.dash)
    return;
  const origin = s.pos,
    end = dashEnd(target);
  if (!end) return;
  if (buffalo || gorilla) s.reveal = revealDuration;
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
    if (gorilla) {
      resetMotion(s);
      slamImpact();
    } else {
      landed(d.origin, d.end);
    }
    s.dash = null;
  }
  return true;
}

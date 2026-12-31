import { state as s, type Target, type Bot } from "./GameState";
import { gorilla } from "./HeroKit";
import { clear, dist, inWater, type Point } from "./Pathfinding";

type Actor = Target | typeof s;
function create() {
  return {
    vx: 0,
    vz: 0,
    kx: 0,
    kz: 0,
    tiltX: 0,
    tiltZ: 0,
    driveX: 0,
    driveZ: 0,
    slide: 0,
    brake: 0,
    lastDash: 0,
    remaining: 0,
  };
}
const cache = new WeakMap<Actor, ReturnType<typeof create>>();
export function motion(actor: Actor) {
  let m = cache.get(actor);
  if (!m) {
    m = create();
    cache.set(actor, m);
  }
  return m;
}
export function resetMotion(actor: Actor) {
  cache.delete(actor);
}
// Chỉ giữ đà sau lướt nếu người chơi đổi ngược hướng. Không tự tăng tầm lướt.
export function landed(from: Point, to: Point) {
  const m = motion(s),
    d = dist(from, to);
  if (d < 0.05) return;
  m.driveX = (to.x - from.x) / d;
  m.driveZ = (to.z - from.z) / d;
  m.lastDash = Math.min(1, d / 2);
  m.remaining = 0.18;
}
export function impact(
  target: Target | null,
  x: number,
  z: number,
  force: number,
) {
  const actor = target ?? s;
  if (actor.hp <= 0 || !force) return;
  // Nội tại ẩn của Khỉ đột: không bị lay chuyển / knockback khi nhận sát thương.
  if (!target && gorilla) return;
  const m = motion(actor);
  const resistance = "name" in actor && actor.name === "Iron Golem" ? 0.36 : 1;
  m.kx += x * force * resistance;
  m.kz += z * force * resistance;
  // Giới hạn lực cộng dồn của nhiều viên đạn trúng cùng một lúc.
  const scale = Math.min(1, (1.35 * resistance) / Math.hypot(m.kx, m.kz));
  m.kx *= scale;
  m.kz *= scale;
  const strength = Math.min(0.34, force * 0.55 + 0.09) * resistance;
  m.tiltX = Math.max(-0.36, Math.min(0.36, m.tiltX + x * strength));
  m.tiltZ = Math.max(-0.36, Math.min(0.36, m.tiltZ + z * strength));
  if (!target && s.dash) {
    s.dash = null;
    s.path = [];
    m.remaining = 0;
  }
}
// Phanh theo thời gian, không phụ thuộc FPS. Kiểm tra cả đoạn đi trước khi dịch chuyển.
function shove(actor: Actor, pos: Point, dt: number) {
  const m = cache.get(actor);
  if (!m || actor.hp <= 0) return;
  const decay = Math.exp(-dt * 13);
  m.tiltX *= decay;
  m.tiltZ *= decay;
  m.brake *= decay;
  if (Math.abs(m.kx) + Math.abs(m.kz) < 0.001) {
    m.kx = m.kz = 0;
    return;
  }
  const fraction = 1 - Math.exp(-dt * 17);
  const next = { x: pos.x + m.kx * fraction, z: pos.z + m.kz * fraction };
  if (clear(pos, next)) {
    if (actor === s) s.pos = next;
    else Object.assign(pos, next);
    m.kx *= 1 - fraction;
    m.kz *= 1 - fraction;
  } else {
    m.kx = m.kz = 0;
  }
}
export function updateForces(dt: number) {
  shove(s, s.pos, dt);
  for (const list of [s.bots, s.bosses, s.targets])
    for (const b of list) shove(b, b, dt);
}
// Dùng chung cho joystick, đường đi chuột và AI. Khi tới đích luôn dừng đúng ô.
export function steer(
  actor: Bot | typeof s,
  pos: Point,
  target: Point | undefined,
  speed: number,
  dt: number,
  analog = false,
) {
  const m = motion(actor);
  const d = target ? dist(pos, target) : 0;
  const x = target && d ? (target.x - pos.x) / d : 0,
    z = target && d ? (target.z - pos.z) / d : 0;
  const v = speed * (inWater(pos) ? 0.5 : 1);
  if (m.remaining > 0) {
    const reverse = -(x * m.driveX + z * m.driveZ);
    if (reverse > 0.35) {
      const amount = (m.lastDash * reverse * m.remaining) / 0.18;
      m.vx = m.driveX * 8 * amount;
      m.vz = m.driveZ * 8 * amount;
      m.brake = amount;
      m.remaining = 0;
    } else m.remaining = Math.max(0, m.remaining - dt);
  }
  if (!target && !m.slide) {
    m.vx = m.vz = 0;
    return false;
  }
  const gain = 1 - Math.exp(-dt * (m.brake > 0.18 ? 13 : target ? 24 : 32));
  m.vx += (x * v - m.vx) * gain;
  m.vz += (z * v - m.vz) * gain;
  m.slide = analog || (!target && Math.hypot(m.vx, m.vz) > 0.04) ? 1 : 0;
  if (!target && !m.slide) {
    m.vx = m.vz = 0;
    return false;
  }
  const arrive =
    !!target &&
    !analog &&
    d <= Math.hypot(m.vx, m.vz) * dt + 0.0001 &&
    (d < 0.001 || x * m.vx + z * m.vz > 0);
  let next = arrive
    ? { x: target.x, z: target.z }
    : { x: pos.x + m.vx * dt, z: pos.z + m.vz * dt };
  if (!clear(pos, next)) {
    if (clear(pos, { x: next.x, z: pos.z })) {
      next.z = pos.z;
      m.vz = 0;
    } else if (clear(pos, { x: pos.x, z: next.z })) {
      next.x = pos.x;
      m.vx = 0;
    } else {
      m.vx = m.vz = 0;
      return false;
    }
    if (!analog && target && !clear(next, target)) actor.path.length = 0;
  }
  if (actor === s) s.pos = next;
  else Object.assign(pos, next);
  return arrive && !!target && next.x === target.x && next.z === target.z;
}

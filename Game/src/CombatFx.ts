import * as T from "three";
import { state as s, type Shot, type Kind } from "./GameState";
import { effects } from "./FxEvents";
import type { Grade } from "./Quality";
import {
  colors,
  begin,
  finish,
  spot,
  strip,
  halo,
  bolt,
  wave,
  shine,
  tuning,
} from "./RibbonBatch";
import cfg from "../weapons.json";
const V = T.Vector3;
let clock = 0,
  renderTime = 0,
  serial = 0;
export const nowFx = () => renderTime;
export const triggers = new Map<
  object,
  { time: number; kind: Kind; angle: number }
>();
const trails = Array.from({ length: cfg.poolSize * 2 }, () => ({
  shot: null as Shot | null,
  kind: "Bow" as Kind,
  g: "gold" as Grade,
  seed: 0,
  n: 0,
  life: 0,
  done: -1,
  next: 0,
  center: new V(),
  muzzle: new V(),
  history: Array.from({ length: 20 }, () => new V()),
  times: new Float64Array(20),
}));
const pieces = Array.from({ length: 1200 }, () => ({
  start: -10,
  life: 0,
  pos: new V(),
  speed: new V(),
  g: "bronze" as Grade,
  type: "spark",
  size: 0,
}));
let nextPiece = 0;
function piece(
  p: T.Vector3,
  g: Grade,
  type: string,
  life: number,
  size: number,
  dx = 0,
  dy = 0,
  dz = 0,
) {
  const q = pieces[nextPiece++ % pieces.length];
  q.start = clock;
  q.pos.copy(p);
  q.life = life;
  q.type = type;
  q.size = size;
  q.g = g;
  q.speed.set(dx, dy, dz);
}
function sparks(
  p: T.Vector3,
  g: Grade,
  n: number,
  angle: number,
  spread: number,
  speed: number,
  life: number,
) {
  const count = Math.round(n * tuning.particles);
  for (let i = 0; i < count; i++) {
    const a = angle + (Math.random() - 0.5) * spread,
      v = (0.26 + Math.random() * 0.74) * speed;
    piece(
      p,
      g,
      "spark",
      life * (0.84 + 0.16 * Math.random()),
      0.012 + Math.random() * 0.019,
      Math.sin(a) * v,
      v * (0.18 + Math.random() * 0.64),
      Math.cos(a) * v,
    );
  }
}
type Trail = (typeof trails)[number];
function sample(t: Trail, p: Shot) {
  const i = t.n++ % 20;
  t.history[i].set(p.x, t.kind === "Bomb" ? 0.25 + p.height : 0.65, p.z);
  // Nối đầu nòng với đường đạn vật lý, kết thúc chính xác tại điểm va chạm.
  if (t.kind !== "Bomb" && p.active && p.travel < 2.4) {
    t.history[i].lerp(t.muzzle, (1 - p.travel / 2.4) ** 2);
  }
  t.times[i] = clock;
  return t.history[i];
}
effects.launch = (p, owner, g, primary) => {
  let t = trails[serial % trails.length];
  for (const v of trails)
    if (!v.shot && (v.done < 0 || clock - v.done > v.life)) {
      t = v;
      break;
    }
  t.shot = p;
  t.kind = p.kind as Kind;
  t.g = g;
  t.seed = ++serial;
  t.n = 0;
  t.done = -1;
  t.next = clock;
  t.life = t.kind === "Bomb" ? 0.25 : t.kind === "Bow" ? 0.22 : 0.18;
  const aim = primary
    ? p.angle
    : ((owner as { angle?: number }).angle ?? s.angle);
  const barrel = Math.min(p.range, t.kind === "Shotgun" ? 1.03 : 0.93);
  t.muzzle.set(
    p.ox + barrel * Math.sin(aim),
    0.73,
    p.oz + barrel * Math.cos(aim),
  );
  if (t.kind === "Bomb") movingBombs.set(p, t.center);
  const start = sample(t, p);
  if (!primary) return;
  const key = p.enemy ? owner : s;
  let fired = triggers.get(key);
  if (!fired) {
    fired = { time: clock, angle: p.angle, kind: t.kind };
    triggers.set(key, fired);
  }
  fired.time = clock;
  fired.kind = t.kind;
  fired.angle = p.angle;
  const gun = t.kind === "Shotgun";
  if (t.kind !== "Bomb") {
    piece(
      start,
      g,
      gun ? "cone" : "flash",
      0.06,
      gun ? 0.74 : 0.5,
      p.dx,
      0,
      p.dz,
    );
    sparks(start, g, gun ? 5 : 3, p.angle, 1.6, 5, 0.14);
    if (gun) piece(start, g, "smoke", 0.3, 0.37, p.dx, 0.88, p.dz);
  }
};
effects.tick = (dt) => {
  clock += dt;
  for (const t of trails) {
    const p = t.shot;
    if (!p) continue;
    // Khi va chạm ngay sát người bắn, cắt vệt tại mặt tường thay vì vẽ ngược.
    if (!p.active && t.kind !== "Bomb" && p.travel < 2.4) {
      for (let j = 0; j < t.n; j++) {
        const v = t.history[j];
        if ((v.x - p.x) * p.dx + (v.z - p.z) * p.dz > 0) v.set(p.x, 0.65, p.z);
      }
    }
    const pt = sample(t, p),
      g = t.g;
    if (!p.active || p.kind === "Explosion") {
      t.shot = null;
      t.done = clock;
      if (t.kind === "Bomb") {
        const radius = cfg.types.Bomb.radius;
        piece(pt, g, "blast", 0.46, radius);
        sparks(
          pt,
          g,
          Math.round(10 + colors[g].glow * 13),
          0,
          Math.PI * 2,
          radius / 0.4,
          0.38,
        );
      } else if (p.travel < p.range - 1e-5) {
        piece(pt, g, "flash", 0.08, 0.42);
        sparks(
          pt,
          g,
          t.kind === "Bow" ? Math.round(6 + colors[g].glow * 4) : 2,
          p.angle + Math.PI,
          2.65,
          4.8,
          0.19,
        );
      }
    } else if (clock >= t.next) {
      t.next = clock + (t.kind === "Shotgun" ? 0.085 : 0.044);
      if (t.kind === "Bomb") {
        const spin = -p.age * 9;
        a.copy(pt);
        a.x += 0.24 * Math.cos(spin + 1.19);
        a.y += 0.24 * Math.sin(spin + 1.19);
        sparks(a, g, 2, 0, 6.28, 1.7, 0.15);
      } else if (g !== "bronze")
        sparks(pt, g, 1, p.angle + Math.PI, 2.1, 1.35, 0.13);
    }
  }
};
const movingBombs = new WeakMap<Shot, T.Vector3>();
export function bombPosition(p: Shot) {
  return movingBombs.get(p);
}
const a = new V(),
  b = new V(),
  head = new V(),
  tail = new V(),
  direction = new V(),
  p1 = new V();
const opacity = [1, 0.85, 0.55, 0.2, 0];
function alpha(u: number) {
  const j = Math.min(3, Math.floor(u * 4));
  return opacity[j] + (opacity[j + 1] - opacity[j]) * (u * 4 - j);
}
const width = (u: number) => (u < 0.5 ? 1 - u * 0.8 : 1.2 * (1 - u));
// Nội suy theo lịch sử bước mô phỏng. Từng mẫu có thời gian riêng, đuôi tiếp tục tan khi trúng đích.
function ribbon(t: Trail) {
  const last = (t.n - 1) % 20,
    g = t.g,
    c = colors[g],
    bomb = t.kind === "Bomb",
    gun = t.kind === "Shotgun";
  const fade = t.done < 0 ? 1 : Math.max(0, 1 - (renderTime - t.done) / t.life);
  const cap = (gun ? 2.9 : bomb ? 3 : 4.65) * tuning.length;
  const w = gun ? 0.037 : bomb ? 0.095 : 0.09;
  head.copy(t.history[last]);
  if (t.n > 1 && t.shot) {
    const prev = (last + 19) % 20;
    head.lerp(
      t.history[prev],
      Math.min(
        1,
        Math.max(
          0,
          (t.times[last] - renderTime) / (t.times[last] - t.times[prev] || 1),
        ),
      ),
    );
  }
  if (bomb) t.center.copy(head);
  let len = 0,
    u = 0;
  a.copy(head);
  tail.copy(head);
  if (t.shot) {
    shine(a, w * (gun ? 2.2 : 3.4), g, 0.81);
    if (bomb) {
      const spin = -9 * Math.max(0, t.shot.age - (clock - renderTime)) + 1.19;
      p1.copy(a).addScaledVector(
        direction.set(
          Math.cos(spin),
          0.82 * Math.sin(spin),
          -0.574 * Math.sin(spin),
        ),
        0.25,
      );
      shine(p1, 0.22, g, 0.96);
    }
  }
  for (let j = 1; j < Math.min(20, t.n); j++) {
    const i = (last + 20 - j) % 20;
    b.copy(t.history[i]);
    const d = a.distanceTo(b);
    if (d < 1e-6) continue;
    const next = Math.max((len + d) / cap, (renderTime - t.times[i]) / t.life);
    const v = Math.min(1, Math.max(next, j === Math.min(20, t.n) - 1 ? 1 : 0));
    if (next > 1) b.lerp(a, 1 - (1 - u) / (next - u));
    const aw = w * width(u),
      bw = w * width(v),
      f = alpha(u) * fade,
      h = alpha(v) * fade;
    const power = c.glow * tuning.glow;
    halo(a, b, aw * 3.6, bw * 3.6, c.outer, f * power * 0.78, h * power * 0.78);
    strip(a, b, aw, bw, c.main, f * 0.95, h * 0.95);
    strip(a, b, aw * 0.34, bw * 0.34, c.core, f, h);
    len += d;
    u = v;
    a.copy(b);
    tail.copy(b);
    if (v >= 1) break;
  }
  if (g === "ultimate" && len > 0.2) {
    if (bomb) tail.lerp(head, 0.58);
    bolt(head, tail, t.seed, renderTime, fade);
  }
  if (t.shot && !bomb && !gun) {
    direction.set(t.shot.dx, 0, t.shot.dz);
    p1.copy(head).addScaledVector(direction, -0.85);
    strip(p1, head, 0.026, 0.026, c.core, 1);
    p1.copy(head).addScaledVector(direction, -0.18);
    strip(p1, head, 0.105, 0, c.core, 1);
  }
}
const smoke = new T.Color(0x746d70);
function particles() {
  for (const q of pieces) {
    const age = renderTime - q.start;
    if (age < 0 || age >= q.life) continue;
    const u = age / q.life,
      f = 1 - u,
      c = colors[q.g],
      r = q.size;
    a.copy(q.pos).addScaledVector(q.speed, age);
    switch (q.type) {
      case "blast": {
        const radius = (r - 0.05) * Math.sqrt(Math.min(1, age / 0.3));
        spot(a, r, c.main, f * 0.73, true);
        spot(a, r, c.outer, -f * c.glow * tuning.glow, true);
        if (age < 0.3) wave(a, radius, c.core, 1 - age / 0.3);
        if (age < 0.06) shine(a, r * 0.73, q.g, 1 - age / 0.06);
        break;
      }
      case "smoke":
        spot(a, r * (0.35 + u), smoke, 0.35 * f);
        break;
      case "cone":
        b.copy(q.pos).addScaledVector(q.speed, r * (1.4 - u * 0.45));
        strip(q.pos, b, 0.22, 0.01, c.main, f, 0);
        shine(q.pos, r, q.g, f);
        break;
      case "flash":
        shine(a, r, q.g, f);
        break;
      default:
        a.y -= 4 * age * age;
        b.copy(a).addScaledVector(q.speed, -Math.min(age, 0.045));
        strip(a, b, r * f, 0, c.core, f, 0);
        spot(a, r * 2.5, c.main, -f * tuning.glow);
        if (q.g === "ultimate" && q.life > 0.15 && age < 0.12)
          bolt(a, b, q.start * 37, renderTime, f * 0.72);
    }
  }
}
export function startFx(remainder: number) {
  renderTime = Math.max(0, clock - 1 / 60 + remainder);
  begin();
  for (const t of trails)
    if (t.shot || (t.done >= 0 && renderTime - t.done < t.life)) ribbon(t);
  particles();
}
export function resetFx() {
  for (const t of trails) {
    t.shot = null;
    t.done = -1;
  }
  for (const p of pieces) p.start = -10;
  triggers.clear();
}
export function endFx() {
  finish();
}

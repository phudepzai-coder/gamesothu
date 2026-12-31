import { heavy, playerRange, spear } from "./HeroKit";
import { cell, tile } from "./MapLoader";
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
export const grips = new WeakMap<object, T.Object3D>();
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
  pelletSize: 1,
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
  if (t.kind !== "Bomb" && p.active && p.range > 0) {
    const remaining = 1 - p.travel / p.range;
    t.history[i].x += (t.muzzle.x - p.ox) * remaining;
    t.history[i].z += (t.muzzle.z - p.oz) * remaining;
    t.history[i].y += (t.muzzle.y - 0.65) * remaining;
  }
  if (!p.rolling && t.kind === "Bomb" && p.active && p.kind === "Bomb") {
    const lift = Math.max(0, 1 - p.age / 0.15);
    t.history[i].x += (t.muzzle.x - p.ox) * lift;
    t.history[i].z += (t.muzzle.z - p.oz) * lift;
    t.history[i].y += (t.muzzle.y - 0.25) * lift;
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
  t.pelletSize = p.enemy ? 1 : heavy ? 1.65 : 0.74;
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
  const grip = grips.get(p.enemy ? owner : s);
  if (grip && t.kind !== "Bomb") {
    grip.getWorldPosition(t.muzzle);
    const length = (p.enemy ? grip.scale.x : 1.22) * (t.kind === "Shotgun" ? 0.78 : 0.36);
    t.muzzle.x += length * Math.sin(aim);
    t.muzzle.z += length * Math.cos(aim);
  }
  if (t.kind === "Bomb") {
    grip?.getWorldPosition(t.muzzle);
    movingBombs.set(p, t.center);
  }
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
      (gun ? 0.74 : 0.5) * projectileStyle[g].flash,
      p.dx,
      0,
      p.dz,
    );
    sparks(start, g, gun ? 5 : 3, p.angle, 1.6, 5, 0.14);
    if (g === "bronze" || (gun && g === "silver")) {
      piece(start, g, "smoke", 0.3, 0.37, p.dx, 0.88, p.dz);
    }
    if (g === "ultimate") piece(start, g, "shock", 0.22, gun ? 0.72 : 0.42);
  }
};
effects.slam = (pos, radius) => {
  const ground = a.set(pos.x, 0.08, pos.z);
  piece(ground, "gold", "slam", 0.48, radius);
  for (let j = 0; j < 10; j++) {
    const ang = (j * Math.PI * 2) / 10 + Math.random() * 0.25;
    const spd = 2.4 + Math.random() * 1.8;
    piece(
      ground,
      "bronze",
      "smoke",
      0.46 + Math.random() * 0.14,
      0.62 + Math.random() * 0.22,
      Math.sin(ang) * spd,
      0.85 + Math.random() * 0.7,
      Math.cos(ang) * spd,
    );
  }
  sparks(ground, "gold", 16, 0, Math.PI * 2, radius * 2.1, 0.34);
};
effects.tick = (dt) => {
  clock += dt;
  for (const t of trails) {
    const p = t.shot;
    if (!p) continue;
    // Khi va chạm ngay sát người bắn, cắt vệt tại mặt tường thay vì vẽ ngược.
    if (!p.active && t.kind !== "Bomb" && p.travel < 2.4) {
      for (let j = 0; j < Math.min(t.n, 20); j++) {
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
        const radius = p.radius || cfg.types.Bomb.radius;
        if ("~r".includes(tile(cell(p.x, p.z)))) {
          const surface = a.set(p.x, -0.14, p.z);
          for (let j = 0; j < 7; j++) {
            const ang = (j * Math.PI * 2) / 7 + Math.random() * 0.4;
            const spread = j === 0 ? 0.2 : 1.0 + Math.random() * 1.1;
            piece(
              surface,
              g,
              "geyser",
              0.7 + Math.random() * 0.16,
              j === 0 ? 0.56 : 0.36 + Math.random() * 0.14,
              Math.sin(ang) * spread,
              (j === 0 ? 10.6 : 7.8) + Math.random() * 2.2,
              Math.cos(ang) * spread,
            );
          }
          const drops = Math.round(40 * Math.max(0.5, tuning.particles));
          for (let j = 0; j < drops; j++) {
            const ang = (j * Math.PI * 2) / drops + (Math.random() - 0.5) * 0.25;
            const spd = 2.0 + Math.random() * 4.8;
            piece(
              surface,
              g,
              "water",
              0.62 + Math.random() * 0.3,
              0.095 + Math.random() * 0.08,
              Math.sin(ang) * spd,
              5.8 + Math.random() * 4.2,
              Math.cos(ang) * spd,
            );
          }
          piece(surface, g, "ripple", 0.68, radius * 1.35);
          piece(surface, g, "ripple", 0.86, radius * 1.05);
          for (let j = 0; j < 9; j++) {
            const ang = (j * Math.PI * 2) / 9 + Math.random() * 0.3;
            const spd = 1.6 + Math.random() * 2.2;
            piece(
              surface,
              g,
              "mist",
              0.66 + Math.random() * 0.18,
              0.68 + Math.random() * 0.3,
              Math.sin(ang) * spd,
              2.4 + Math.random() * 1.4,
              Math.cos(ang) * spd,
            );
          }
        }
        piece(pt, g, "blast", 0.46, radius);
        if (g === "bronze") {
          for(let j=0;j<9;j++) {
            const a = j*Math.PI*2/9;
            piece(pt,g,"smoke",0.61,0.78,Math.sin(a)*3,1.7,Math.cos(a)*3);
          }
        }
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
        piece(pt, g, "flash", 0.08, 0.42 * projectileStyle[g].flash);
        if (g === "gold" || g === "ultimate") {
          piece(pt, g, "shock", 0.22, t.kind === "Bow" ? 0.72 : 0.31);
        }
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
        const spin = -Math.min(p.age, p.travelTime) * 9;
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
  p1 = new V(),
  curlStart = new V(),
  curlEnd = new V();
const projectileStyle = {
  bronze: { length: 0.55, wave: 0, flash: 0.75 },
  silver: { length: 0.85, wave: 0.13, flash: 0.92 },
  gold: { length: 1, wave: 0.19, flash: 1.12 },
  ultimate: { length: 1.18, wave: 0.23, flash: 1.25 },
};
const outlines = {
  bronze: new T.Color(0x572912),
  silver: new T.Color(0x164778),
  gold: new T.Color(0x923c09),
  ultimate: new T.Color(0x592593),
};
const amber = new T.Color(0xffb65b);
const dust = new T.Color(0xb5997c);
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
  const cap = (gun ? 2.9 : bomb ? 3 : 4.65) * tuning.length * (bomb ? 1 : projectileStyle[g].length);
  const w = gun ? 0.052 * t.pelletSize : bomb ? 0.095 : 0.067;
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
    if (bomb || g !== "bronze") shine(a, w * (gun ? 2.4 : 2.7), g, 0.81);
    
    if (bomb) {
      const spin = -9 * Math.min(t.shot.travelTime, Math.max(0, t.shot.age - (clock - renderTime))) + 1.19;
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
    if (!bomb && g !== "bronze" && tuning.glow > 0) {
      const phase = renderTime * 14 + t.seed * 0.63;
      const amplitude = projectileStyle[g].wave * (gun ? 0.58 : 1);
      const sideX = (a.z - b.z) / d;
      const sideZ = (b.x - a.x) / d;
      const strands = g === "ultimate" ? 2 : 1;
      for (let strand = 0; strand < strands; strand++) {
        const angle = phase + strand * Math.PI;
        const startAngle = angle - u * Math.PI * 4;
        const endAngle = angle - v * Math.PI * 4;
        curlStart.copy(a);
        curlEnd.copy(b);
        curlStart.x += sideX * amplitude * Math.cos(startAngle);
        curlStart.z += sideZ * amplitude * Math.cos(startAngle);
        curlStart.y += amplitude * Math.sin(startAngle);
        curlEnd.x += sideX * amplitude * Math.cos(endAngle);
        curlEnd.z += sideZ * amplitude * Math.cos(endAngle);
        curlEnd.y += amplitude * Math.sin(endAngle);
        const tint = strand ? amber : c.main;
        halo(curlStart, curlEnd, aw * 2, bw * 2, tint, f * power, h * power);
        strip(curlStart, curlEnd, aw * 0.43, bw * 0.43, tint, f, h);
      }
    }
    len += d;
    u = v;
    a.copy(b);
    tail.copy(b);
    if (v >= 1) break;
  }
  if (g === "ultimate" && len > 0.2) {
    if (bomb) tail.lerp(head, 0.58);
    else tail.lerp(head, 0.75);
    bolt(head, tail, t.seed, renderTime, fade);
  }
  if (!t.shot || bomb) return;
  direction.set(t.shot.dx, 0, t.shot.dz);
  const rim = outlines[g];
  if (gun) {
    p1.copy(head).addScaledVector(direction, -0.24);
    strip(p1, head, 0.075*t.pelletSize, 0.09*t.pelletSize, rim, 1);
    strip(p1, head, 0.048*t.pelletSize, 0.062*t.pelletSize, c.main, 1);
    spot(head, 0.099*t.pelletSize, rim, 1);
    spot(head, 0.068*t.pelletSize, c.core, 1);
    if (g === "ultimate") {
      b.copy(head).addScaledVector(direction, 0.18);
      strip(head, b, 0.09, 0, c.core, 1);
    }
    return;
  }
  // Viền đậm giúp phân biệt đầu tên và lông đuôi trên nền cỏ sáng.
  p1.copy(head).addScaledVector(direction, -1.34);
  b.copy(head).addScaledVector(direction, -0.91);
  strip(p1, head, 0.055, 0.055, rim, 1);
  strip(p1, head, 0.026, 0.026, c.core, 1);
  for (let feather = 0; feather < 3; feather++) {
    p1.copy(head).addScaledVector(direction, -1.34 + feather * 0.105);
    b.copy(p1).addScaledVector(direction, 0.2);
    strip(p1, b, 0.135, 0.035, rim, 1);
    strip(p1, b, 0.103, 0.018, c.main, 1);
  }
  p1.copy(head).addScaledVector(direction, -0.39);
  strip(p1, head, 0.18, 0, rim, 1);
  strip(p1, head, 0.123, 0, c.main, 1);
  strip(p1, head, 0.04, 0, c.core, 1);
}
const smoke = new T.Color(0x746d70);
const waterRim = new T.Color(0x1680be);
const waterDeep = new T.Color(0x3bc8f5);
const waterBright = new T.Color(0xa6f6ff);
const waterFoam = new T.Color(0xf6ffff);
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
      case "geyser": {
        a.y = Math.max(-0.14, q.pos.y + q.speed.y * age - 6.2 * age * age);
        b.set(
          q.pos.x + q.speed.x * age * 0.38,
          -0.14,
          q.pos.z + q.speed.z * age * 0.38,
        );
        const w = r * (0.48 + 0.75 * Math.sin(u * Math.PI));
        strip(b, a, w * 1.25, w * 0.62, waterRim, f * 0.75, f * 0.55);
        strip(b, a, w * 0.85, w * 0.42, waterDeep, f * 0.9, f * 0.75);
        strip(b, a, w * 0.42, w * 0.2, waterFoam, f * 0.96, f * 0.9);
        spot(a, r * (0.72 + 0.6 * u), waterRim, f * 0.62);
        spot(a, r * (0.55 + 0.45 * u), waterFoam, f * 0.95);
        break;
      }
      case "water": {
        a.y = q.pos.y + q.speed.y * age - 6.8 * age * age;
        if (a.y < -0.22) break;
        const stepBack = Math.min(age, 0.065);
        b.set(
          a.x - q.speed.x * stepBack,
          a.y - (q.speed.y - 13.6 * age) * stepBack,
          a.z - q.speed.z * stepBack,
        );
        strip(a, b, r * 1.25, 0, waterRim, f * 0.85, 0);
        strip(a, b, r * 0.82, 0, waterBright, f * 0.96, 0);
        spot(a, r * 1.55, waterRim, f * 0.75);
        spot(a, r * 1.15, waterFoam, f * 0.98);
        break;
      }
      case "ripple": {
        const s1 = Math.sqrt(u);
        spot(q.pos, r * 0.78 * (0.35 + 0.65 * s1), waterDeep, f * 0.3, true);
        wave(q.pos, r * (0.18 + 0.82 * s1), waterFoam, f * 0.95);
        wave(q.pos, r * (0.08 + 0.68 * s1), waterBright, f * 0.72);
        break;
      }
      case "slam": {
        const s1 = Math.sqrt(u);
        spot(q.pos, r * 0.85 * (0.25 + 0.75 * s1), colors.gold.main, f * 0.24, true);
        wave(q.pos, r * (0.14 + 0.86 * s1), colors.gold.core, f * 0.95);
        wave(q.pos, r * (0.06 + 0.68 * s1), colors.bronze.main, f * 0.8);
        break;
      }
      case "mist": {
        a.y = Math.max(-0.1, q.pos.y + q.speed.y * age - 2.6 * age * age);
        spot(a, r * (0.5 + 0.88 * u), waterFoam, 0.52 * f);
        break;
      }
      case "blast": {
        const radius = (r - 0.05) * Math.sqrt(Math.min(1, age / 0.3));
        spot(a, r, c.main, f * 0.24, true);
        spot(a, r, c.outer, -f * c.glow * tuning.glow, true);
        if (age < 0.3) wave(a, radius, c.core, 1 - age / 0.3);
        if (age < 0.06) shine(a, r * 0.73, q.g, 1 - age / 0.06);
        break;
      }
      case "shock":
        wave(a, r * (0.2 + 0.8 * u), c.main, f * 0.7);
        break;
      case "smoke":
        spot(a, r * (0.35 + u), q.g === "bronze" ? dust : smoke, 0.35 * f);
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
// Hai vệt cong quét theo góc quay, mép ngoài trùng với bán kính đánh.
function spinEffect() {
  const grade = s.slots[0]?.grade ?? "gold";
  const color = colors[grade];
  const progress = 1 - s.spin/spear.duration;
  const radius = playerRange("Bow",grade);
  const fade = Math.min(1,(1-progress)*6);
  for (let band=0; band<2; band++) {
    const angle = s.angle + progress*2*Math.PI + band*Math.PI;
    const thickness = band ? 0.68 : 1;
    for (let j=0;j<=40;j++) {
      const u = j/40;
      const phase = angle - u*3.9;
      const r = radius*(1-u*0.16-band*0.09+0.025*Math.sin(phase*6));
      b.set(s.pos.x+Math.sin(phase)*r,0.45+0.23*Math.sin(phase*3),s.pos.z+Math.cos(phase)*r);
      if(j) {
        const alpha = fade*(1-u);
        halo(a,b,0.34,0.29,color.outer,alpha*0.7,alpha*0.6);
        strip(a,b,0.14*(1-u)*thickness,0.12*(1-u)*thickness,color.main,alpha);
        if (j%7 === 1) shine(b,0.18,grade,alpha);
        strip(a,b,0.046*(1-u),0.04*(1-u),color.core,alpha);
      }
      a.copy(b);
    }
  }
}
export function startFx(remainder: number) {
  renderTime = Math.max(0, clock - 1 / 60 + remainder);
  begin();
  for (const t of trails)
    if (t.shot || (t.done >= 0 && renderTime - t.done < t.life)) ribbon(t);
  if (s.spin > 0) spinEffect();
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

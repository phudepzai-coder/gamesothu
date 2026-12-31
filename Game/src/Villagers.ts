import { maxHp } from "./HeroKit";
import { steer, resetMotion } from "./Momentum";
import { randomGrade, reach } from "./Quality";
import { hidden, revealDuration } from "./Visibility";
import { foxSlots, state as s, type Boss, type Bot } from "./GameState";
import { starts } from "./MapLoader";
import { inWater, point, dist, clear, route } from "./Pathfinding";
import { drop, kinds } from "./WeaponSpawner";
import { launch } from "./Projectiles";
import { resetChannel } from "./PickupChannel";
import cfg from "../weapons.json";
for (const cell of starts.slice(1))
  s.bots.push({
    ...point(cell),
    name: "villager",
    home: point(cell),
    idle: Math.random() * 3,
    grade: randomGrade(),
    weapon: kinds[Math.floor(Math.random() * kinds.length)],
    hp: 100,
    cd: cfg.bot.reactionSeconds,
    angle: 0,
    think: 0,
    path: [],
    reveal: 0,
    dropped: false,
  });
function fire(b: Bot, distance: number) {
  // Lệch cả loạt đạn cùng hướng để giữ nguyên hình quạt shotgun.
  const miss = Math.random() < cfg.bot.missChance;
  const side = Math.random() < 0.5 ? -1 : 1;
  const spread =
    b.weapon === "Shotgun" ? (cfg.types.Shotgun.arc * Math.PI) / 360 : 0;
  const margin = b.weapon === "Bomb" ? cfg.types.Bomb.radius + 0.4 : 1;
  const angle =
    b.angle +
    (miss
      ? side *
        (spread +
          Math.asin(Math.min(1, margin / Math.max(distance, 0.01))) +
          Math.random() * 0.3)
      : 0);
  shoot(b, distance, angle, miss, margin);
}
function shoot(
  b: Bot,
  distance: number,
  angle: number,
  miss = false,
  margin = 0,
) {
  const range = reach(b.weapon, b.grade);
  const n = b.weapon === "Shotgun" ? cfg.types.Shotgun.pellets : 1;
  for (let i = 0; i < n; i++) {
    const offset =
      n === 1
        ? 0
        : ((i / (n - 1) - 0.5) * cfg.types.Shotgun.arc * Math.PI) / 180;
    launch(
      b.weapon,
      angle + offset,
      b.weapon === "Bomb"
        ? Math.min(miss ? Math.max(distance, margin) : distance, range)
        : range,
      b,
      true,
      b.grade,
      i === Math.floor(n / 2),
    );
  }
  b.reveal = revealDuration;
  b.cd = cfg.types[b.weapon].cooldown * cfg.bot.cooldownMultiplier;
}
export function villagers(dt: number) {
  s.reveal = Math.max(0, s.reveal - dt);
  if (s.hp <= 0) {
    resetMotion(s);
    s.hp = maxHp();
    s.reveal = 0;
    s.frenzy = 0;
    s.pos = point(starts[0]);
    s.grace = 4;
    s.path = [];
    s.dash = null;
    s.lunge = null;
    resetChannel();
  }
  s.grace = Math.max(0, s.grace - dt);
  for (const boss of s.bosses) updateBoss(boss, dt);
  for (const b of s.bots) {
    if (b.hp <= 0) {
      if (!b.dropped) {
        drop(b, b.weapon, b.grade);
        b.dropped = true;
      }
      continue;
    }
    if (b.airborne && b.airborne > 0) { b.airborne -= dt; continue; }
    b.reveal = Math.max(0, b.reveal - dt);
    const d = dist(b, s.pos);
    // Mất dấu là bỏ đuổi ngay. Khi thấy lại, bot cần thời gian phản ứng.
    if (
      d > cfg.bot.sight ||
      s.testing ||
      s.grace > 0 ||
      hidden(s.pos, s.reveal, b) ||
      !clear(b, s.pos, true)
    ) {
      b.cd = Math.max(cfg.bot.reactionSeconds, b.cd - dt);
      if (b.think > 0) b.path.length = 0;
      b.think = 0;
      if (
        hidden(s.pos, s.reveal, b) ||
        s.testing ||
        s.grace > 0 ||
        d > 18 ||
        d <= cfg.bot.sight
      ) {
        b.path.length = 0;
        continue;
      }
      // Đi dạo quanh điểm sinh, không bám theo người chơi khi mất dấu.
      b.idle -= dt;
      if (b.idle <= 0) {
        b.idle = 3 + Math.random() * 3;
        const a = Math.random() * Math.PI * 2;
        const dest = {
          x: b.home.x + 2 * Math.sin(a),
          z: b.home.z + 2 * Math.cos(a),
        };
        b.path = clear(b, dest) && !inWater(dest) ? [dest] : [];
      }
      walkPath(b, dt, cfg.bot.speed * 0.7);
      continue;
    }
    b.angle = Math.atan2(s.pos.x - b.x, s.pos.z - b.z);
    b.cd = Math.max(0, b.cd - dt);
    b.think -= dt;
    if (!inWater(b) && d <= reach(b.weapon, b.grade)) {
      if (b.cd <= 0) fire(b, d);
      b.path = [];
      b.think = 0;
      continue;
    }
    // Chỉ tìm lại đường cho bot ở gần nhân vật.
    if (b.think <= 0) {
      b.path = route(b, { ...s.pos });
      b.think = 0.6;
    }
    walkPath(b, dt, cfg.bot.speed);
  }
}
function walkPath(b: Bot, dt: number, speed: number) {
  const next = b.path[0];
  if (!next) return;
  const d = dist(next, b);
  if (d > 0.001) b.angle = Math.atan2(next.x - b.x, next.z - b.z);
  if (steer(b, b, next, speed, dt)) b.path.shift();
}
// Boss khóa hướng trước khi đánh. Người chơi có thể né trong lúc báo chiêu.
function updateBoss(b: Boss, dt: number) {
  const c = cfg.boss;
  if (b.hp <= 0) {
    if (!b.dropped) {
      drop(
        b,
        foxSlots[Math.floor(Math.random() * foxSlots.length)],
        "ultimate",
        false,
      );
      b.dropped = true;
    }
    return;
  }
  if (b.airborne && b.airborne > 0) { b.airborne -= dt; b.windup = 0; return; }
  b.reveal = Math.max(0, b.reveal - dt);
  if (s.testing || s.grace > 0) {
    b.windup = 0;
    b.cd = 1;
    b.path = [];
    return;
  }
  for (const k of foxSlots) b.cooldowns[k] = Math.max(0, b.cooldowns[k] - dt);
  b.cd = Math.max(0, b.cd - dt);
  const d = dist(b, s.pos);
  // Khi bị bắn từ xa, chỉ phản công nếu còn thấy người chơi.
  b.alert = Math.max(0, b.alert - dt);
  const sees =
    d <= (b.alert > 0 ? reach("Bow", b.grade) : c.sight) &&
    dist(b.home, s.pos) < c.leash &&
    !hidden(s.pos, s.reveal, b) &&
    clear(b, s.pos, true);
  if (b.windup > 0) {
    b.windup = Math.max(0, b.windup - dt);
    if (!b.windup && !inWater(b)) {
      shoot(b, b.aimDistance, b.angle);
      b.cooldowns[b.weapon] =
        cfg.types[b.weapon].cooldown * c.cooldownMultiplier;
      b.cd = 0.48;
    }
    return;
  }
  b.think -= dt;
  if (sees && !inWater(b) && !b.cd) {
    const options = foxSlots.filter(
      (k) => !b.cooldowns[k] && d <= reach(k, b.grade),
    );
    const preferred = d < 3 ? "Shotgun" : d < 6 ? "Bomb" : "Bow";
    const k =
      options.includes(preferred) && Math.random() < 0.75
        ? preferred
        : options[Math.floor(Math.random() * options.length)];
    if (k) {
      b.weapon = k;
      const sign = Math.random() < 0.5 ? -1 : 1;
      const error =
        Math.random() < c.missChance
          ? 0.48 + Math.random() * 0.32
          : Math.random() * 0.055;
      b.angle = Math.atan2(s.pos.x - b.x, s.pos.z - b.z) + sign * error;
      b.aimDistance = d;
      b.windup = c.windup;
      b.reveal = revealDuration;
      b.path = [];
      b.think = 0;
      return;
    }
  }
  if (!sees && dist(b, b.home) < 0.1) {
    b.path = [];
    b.think = 0;
    return;
  }
  if (sees && d < 2.2 && !inWater(b)) {
    b.path = [];
    return;
  }
  if (b.think <= 0) {
    b.think = 0.35;
    const dest = sees ? { ...s.pos } : b.home;
    b.path = clear(b, dest) ? [dest] : route(b, dest);
  }
  walkPath(b, dt, c.speed);
}

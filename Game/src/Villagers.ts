import { hidden, revealDuration } from "./Visibility";
import { state as s, type Bot } from "./GameState";
import { starts } from "./MapLoader";
import { point, dist, clear, route } from "./Pathfinding";
import { drop, kinds } from "./WeaponSpawner";
import { launch } from "./Projectiles";
import { resetChannel } from "./PickupChannel";
import cfg from "../weapons.json";
for (const cell of starts.slice(1))
  s.bots.push({
    ...point(cell),
    name: "villager",
    weapon: kinds[Math.floor(Math.random() * kinds.length)],
    hp: 100,
    cd: 1,
    angle: 0,
    think: 0,
    path: [],
    reveal: 0,
    dropped: false,
  });
function fire(b: Bot, distance: number) {
  const w = cfg.types[b.weapon];
  const n = b.weapon === "Shotgun" ? cfg.types.Shotgun.pellets : 1;
  for (let i = 0; i < n; i++) {
    const offset =
      n === 1
        ? 0
        : ((i / (n - 1) - 0.5) * cfg.types.Shotgun.arc * Math.PI) / 180;
    launch(
      b.weapon,
      b.angle + offset,
      b.weapon === "Bomb" ? Math.min(distance, w.range) : w.range,
      b,
      true,
    );
  }
  b.reveal = revealDuration;
  b.cd = w.cooldown;
}
export function villagers(dt: number) {
  s.reveal = Math.max(0, s.reveal - dt);
  if (s.hp <= 0) {
    s.hp = 100;
    s.reveal = 0;
    s.pos = point(starts[0]);
    s.grace = 4;
    s.path = [];
    s.dash = null;
    s.locked = true;
    resetChannel();
  }
  s.grace = Math.max(0, s.grace - dt);
  for (const b of s.bots) {
    if (b.hp <= 0) {
      if (!b.dropped) {
        drop(b, b.weapon);
        b.dropped = true;
      }
      continue;
    }
    b.reveal = Math.max(0, b.reveal - dt);
    const d = dist(b, s.pos);
    if (hidden(s.pos, s.reveal, b)) {
      b.path.length = 0;
      b.think = 0;
      continue;
    }
    if (d > 10 || s.testing || s.grace > 0) continue;
    b.angle = Math.atan2(s.pos.x - b.x, s.pos.z - b.z);
    b.cd -= dt;
    b.think -= dt;
    if (d <= cfg.types[b.weapon].range && clear(b, s.pos)) {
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
    const next = b.path[0];
    if (next) {
      const k = Math.min(1, (2.3 * dt) / (dist(next, b) || 0.001));
      const p = { x: b.x + (next.x - b.x) * k, z: b.z + (next.z - b.z) * k };
      if (clear(b, p)) Object.assign(b, p);
      if (k === 1) b.path.shift();
    }
  }
}

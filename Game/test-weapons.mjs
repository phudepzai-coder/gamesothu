import assert from "node:assert/strict";
import { createServer } from "vite";
const v = await createServer({ server: { middlewareMode: true, hmr: false } });
try {
  const load = (n) => v.ssrLoadModule("/src/" + n + ".ts");
  const { state: s } = await load("GameState"),
    { tile, doors } = await load("MapLoader"),
    { point } = await load("Pathfinding");
  const { tickSpawner, spawn } = await load("WeaponSpawner"),
    { channel, heal } = await load("PickupChannel"),
    { advance, hurt } = await load("Projectiles"),
    { use } = await load("Weapon");
  function ticks(n, f) {
    for (let i = 0; i < n; i++) f(1 / 60);
  }
  const { villagers } = await load("Villagers");
  assert.equal(s.bots.length, 49);
  const list = () => s.pickups.filter((p) => p.active);
  assert.equal(list().length, 77);
  assert.equal(list().filter((p) => tile(p.cell) === "R").length, 32);
  ticks(239, tickSpawner);
  assert.equal(list().length, 77);
  ticks(1, tickSpawner);
  assert.equal(list().length, 78);
  ticks(5000, tickSpawner);
  assert.equal(new Set(list().map((p) => p.cell)).size, 97);
  assert.equal(spawn(), undefined);
  assert(
    [...list(), ...s.bots].every((p) =>
      ["bronze", "silver", "gold"].includes(p.grade),
    ),
  );
  const b = s.bots[0];
  b.grade = "silver";
  Object.assign(b, { x: 92, z: 45, hp: 20 });
  s.pos = { x: 90, z: 45 };
  s.slots[0] = { kind: "Bow", remaining: 0, order: 0 };
  use(0, b);
  ticks(20, advance);
  ticks(2, villagers);
  assert.equal(b.hp, 0);
  const drops = list().filter((p) => p.source === "drop");
  assert.equal(drops[0].grade, "silver");
  assert.deepEqual(
    drops.map((p) => p.kind),
    [b.weapon, "Medkit"],
  );
  s.hp = 29;
  s.pos = point(drops[1].cell);
  ticks(51, channel);
  assert(s.channel > 0);
  ticks(1, channel);
  assert.equal(s.hp, 29);
  assert.equal(s.medkits, 1);
  heal();
  assert.equal(s.hp, 79);
  assert.equal(s.held, "Bow");
  const inside = list().find((p) => p.source === "house");
  inside.kind = "Medkit";
  s.pos = point(inside.cell);
  ticks(51, channel);
  assert(s.channel > 0);
  ticks(1, channel);
  assert(!inside.active);
  assert.equal(s.medkits, 1);
  s.hp = 100;
  heal();
  assert.equal(s.medkits, 1);
  s.hp = 79;
  heal();
  assert.equal(s.hp, 100);
  assert.equal(s.medkits, 0);
  s.hp = 36;
  const third = spawn("Medkit");
  s.pos = point(third.cell);
  ticks(120, channel);
  assert(!third.active);
  assert.equal(s.medkits, 1);
  const fourth = spawn("Medkit");
  s.pos = point(fourth.cell);
  ticks(60, channel);
  assert.equal(s.medkits, 2);
  const fifth = spawn("Medkit");
  s.pos = point(fifth.cell);
  ticks(60, channel);
  assert(fifth.active);
  assert.equal(s.medkits, 2);
  assert.equal(s.hp, 36);
  assert.equal(s.channel, 0);
  ticks(1801, tickSpawner);
  assert(inside.active);
  s.slots.fill(null);
  for (const kind of ["Shotgun", "Bomb", "Bow"]) {
    const p = spawn(kind);
    s.pos = point(p.cell);
    s.pos.x += 0.36;
    s.path = [{ x: s.pos.x + 2, z: s.pos.z }];
    ticks(20, channel);
    const progress = s.channel;
    assert(progress > 0);
    hurt(1);
    assert.equal(s.channel, progress);
    s.pos.x += 1.3;
    ticks(31, channel);
    s.path = [];
    assert(p.active);
    ticks(1, channel);
    assert(!p.active);
  }
  assert.deepEqual(
    s.slots.map((w) => w.kind),
    ["Bow", "Bomb", "Shotgun"],
  );
  for (const w of s.slots) {
    const duplicate = spawn(w.kind);
    s.pos = point(duplicate.cell);
    ticks(120, channel);
    assert(duplicate.active);
    assert.equal(s.channel, 0);
    assert(s.slots.includes(w));
  }
  const active = () => s.shots.filter((p) => p.active);
  function cast(kind, x, z) {
    const index = ["Bow", "Bomb", "Shotgun"].indexOf(kind);
    s.slots[index].remaining = 0;
    use(index, { x, z });
    use(index, { x, z });
  }
  s.pos = { x: 90, z: 45 };
  cast("Shotgun", 100, 45);
  assert.equal(active().length, 7);
  assert(Math.abs(active()[6].angle - active()[0].angle - Math.PI / 4) < 1e-6);
  ticks(30, advance);
  assert.equal(active().length, 0);
  s.targets = [
    { x: 92, z: 45, hp: 100 },
    { x: 94, z: 45, hp: 100 },
  ];
  cast("Bow", 100, 45);
  ticks(40, advance);
  assert.deepEqual(
    s.targets.map((t) => t.hp),
    [74, 100],
  );
  s.targets = [];
  s.pos = point(doors[0] + 1);
  const { x, z } = s.pos;
  cast("Bow", x, z - 10);
  ticks(5, advance);
  assert.equal(active().length, 0);
  cast("Shotgun", x, z - 10);
  ticks(5, advance);
  assert.equal(active().length, 0);
  cast("Bomb", x, z - 10);
  ticks(24, advance);
  assert(Math.abs(active()[0].height - 3) < 0.001);
  ticks(24, advance);
  assert.equal(active()[0].kind, "Explosion");
  assert.equal(active()[0].z, z - 6);
  ticks(30, advance);
  assert.equal(active().length, 0);
  const { launch } = await load("Projectiles");
  const bot = s.bots[1];
  Object.assign(bot, { x: 91, z: 45, hp: 100 });
  s.pos = { x: 90, z: 45 };
  s.hp = 100;
  s.channel = 0.5;
  cast("Bomb", 90, 45);
  ticks(48, advance);
  assert.equal(s.hp, 100);
  assert.equal(s.channel, 0.5);
  assert.deepEqual(s.pos, { x: 90, z: 45 });
  assert(bot.hp < 100);
  Object.assign(bot, { x: 91, z: 45, hp: 100 });
  launch("Bomb", 0, 0, bot, true);
  ticks(48, advance);
  assert.equal(bot.hp, 100);
  assert.equal(bot.x, 91);
  assert.equal(bot.z, 45);
  assert(s.hp < 100);
  console.log("OK: bomb owner immunity and enemy damage");
  const { rows } = await load("MapLoader");
  const { dash, updateDash } = await load("Skill");
  s.slots = ["Bow", "Bomb", "Shotgun"].map((kind, order) => ({
    kind,
    order,
    remaining: 0,
  }));
  s.pos = point(rows.join("").indexOf("r"));
  const east = () => ({ x: s.pos.x + 1, z: s.pos.z });
  for (let i = 0; i < 3; i++) use(i, east());
  dash(east());
  assert(s.slots.every((w) => w.remaining === 0));
  assert.equal(s.cooldown, 0);
  assert.equal(s.dash, null);
  s.pos = point(rows.join("").indexOf("B"));
  for (let i = 0; i < 3; i++) use(i, east());
  assert(s.slots.every((w) => w.remaining > 0));
  dash(east());
  assert.equal(s.cooldown, 4);
  ticks(239, updateDash);
  assert(s.cooldown > 0);
  updateDash(1 / 60);
  assert.equal(s.cooldown, 0);
  s.pos = { x: 90, z: 45 };
  for (const [i, grade] of ["bronze", "silver", "gold", "ultimate"].entries()) {
    for (const [j, kind] of ["Bow", "Bomb", "Shotgun"].entries()) {
      s.shots.forEach((p) => (p.active = false));
      s.slots[j] = { kind, grade, remaining: 0 };
      use(j, { x: 110, z: 45 });
      const shots = active();
      assert.equal(shots.length, j === 2 ? 7 : 1);
      assert(
        Math.abs(
          shots.reduce((a, p) => a + p.damage, 0) -
            ([26, 60, 84][j] + 5 * (i - 2)),
        ) < 1e-6,
      );
      assert(Math.abs(shots[0].range - [12, 6, 7][j] * (0.8 + i * 0.1)) < 1e-6);
    }
  }
  s.slots[0] = { kind: "Bow", grade: "bronze", remaining: 0.4 };
  const upgrade = spawn("Bow", "silver");
  s.pos = point(upgrade.cell);
  ticks(52, channel);
  assert.equal(s.slots[0].grade, "silver");
  assert.equal(s.slots[0].remaining, 0.4);
  const weaker = spawn("Bow", "bronze");
  s.pos = point(weaker.cell);
  ticks(52, channel);
  assert(weaker.active);
  console.log("OK: grades, damage, range, drops and upgrade");
  console.log("OK: river lock, bridge combat, 4s dash");
  console.log("OK: spawns, channel, slots, cooldown, hits, walls, arc, pool");
} finally {
  await v.close();
}

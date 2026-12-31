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
  assert(drops[1].progress > 0);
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
  assert(inside.progress > 0);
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
  assert.equal(s.collecting.length, 0);
  ticks(1801, tickSpawner);
  assert(inside.active);
  s.slots.fill(null);
  for (const kind of ["Shotgun", "Bomb", "Bow"]) {
    const p = spawn(kind);
    const origin = point(p.cell);
    s.pos = { x: origin.x + 0.36, z: origin.z };
    ticks(20, channel);
    const progress = p.progress;
    assert(progress > 0);
    // Nhận sát thương khi vẫn đứng chạm vật phẩm không hủy nhặt.
    hurt(1);
    assert.equal(p.progress, progress);
    // Đi ra khỏi tầm nhặt (0.83) phải hủy ngay tiến độ và không nhặt được nữa.
    s.pos.x += 1.3;
    ticks(40, channel);
    assert(p.active);
    assert.equal(p.progress, 0);
    assert.equal(s.collecting.length, 0);
    // Quay lại chạm vật phẩm mới nhặt được từ đầu.
    s.pos = { ...origin };
    ticks(51, channel);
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
    assert.equal(s.collecting.length, 0);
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
  assert(Math.abs(active()[6].angle - active()[0].angle - Math.PI / 6) < 1e-6);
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
  assert(Math.abs(active()[0].height - 3) < 0.002);
  ticks(24, advance);
  assert.equal(active()[0].height, 0);
  ticks(44, advance);
  assert.equal(active()[0].kind, "Bomb");
  ticks(1, advance);
  assert.equal(active()[0].kind, "Explosion");
  assert.equal(active()[0].z, z - 6);
  ticks(30, advance);
  assert.equal(active().length, 0);
  const { launch } = await load("Projectiles");
  const bot = s.bots[1];
  Object.assign(bot, { x: 91, z: 45, hp: 100 });
  s.pos = { x: 90, z: 45 };
  s.hp = 100;
  const ongoing = list()[0];
  ongoing.progress = 0.5;
  cast("Bomb", 90, 45);
  ticks(93, advance);
  assert.equal(s.hp, 100);
  assert.equal(ongoing.progress, 0.5);
  ongoing.progress = 0;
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
  assert.equal(s.cooldown, 2.5);
  ticks(149, updateDash);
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
      const expectedRange = {
        Bow: [7, 8, 9, 10],
        Bomb: [4.8, 5.4, 6, 6.6],
        Shotgun: [5.4, 6.3, 7.2, 8.1],
      }[kind][i];
      assert(shots.every((shot) => Math.abs(shot.range - expectedRange) < 1e-6));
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
  const { cell } = await load("MapLoader");
  const { resetChannel } = await load("PickupChannel");
  resetChannel();
  for (const p of s.pickups) p.active = false;
  s.slots.fill(null);
  s.medkits = 1;
  s.pos = { x: 90.5, z: 45.5 };
  const batch = s.pickups.slice(0, 4);
  batch.forEach((p, i) =>
    Object.assign(p, {
      active: true,
      cell: cell(90 + (i % 2), 45 + Math.floor(i / 2)),
      kind: i < 2 ? "Medkit" : i === 2 ? "Bow" : "Bomb",
      grade: "silver",
    }),
  );
  ticks(25, channel);
  assert.equal(s.collecting.length, 4);
  // Đi ra khỏi vùng 4 vật phẩm -> hủy toàn bộ tiến độ, không nhặt được từ xa.
  s.pos.x += 3;
  ticks(27, channel);
  assert.equal(s.collecting.length, 0);
  assert(batch.every((p) => p.active && p.progress === 0));
  // Quay lại đứng chạm cả 4 vật phẩm -> nhặt đồng thời thành công.
  s.pos = { x: 90.5, z: 45.5 };
  ticks(25, channel);
  hurt(1);
  ticks(27, channel);
  assert.equal(s.medkits, 2);
  assert.equal(batch.filter((p) => p.active).length, 1);
  assert.equal(s.slots[0].kind, "Bow");
  assert.equal(s.slots[1].kind, "Bomb");
  assert.equal(s.collecting.length, 0);
  s.pos = { x: 90.5, z: 45.5 };
  batch.forEach((p, i) =>
    Object.assign(p, {
      active: i < 2,
      kind: "Shotgun",
      grade: i ? "gold" : "bronze",
    }),
  );
  ticks(52, channel);
  assert.equal(s.slots[2].grade, "gold");
  assert(batch[0].active && !batch[1].active);
  // Kiểm tra boss riêng để không bị đạn các dân làng xen vào.
  s.bots = [];
  s.testing = false;
  s.grace = 0;
  s.reveal = 3;
  s.shots.forEach((p) => (p.active = false));
  assert.equal(s.bosses.length, 5);
  const golem = s.bosses[0];
  for (const kind of ["Bow", "Bomb", "Shotgun"]) {
    Object.assign(golem, golem.home, { cd: 0, windup: 0 });
    for (const k of Object.keys(golem.cooldowns))
      golem.cooldowns[k] = k === kind ? 0 : 5;
    s.pos = { x: golem.x - 3, z: golem.z };
    villagers(1 / 60);
    assert.equal(golem.weapon, kind);
    assert(golem.windup > 0);
    const aim = golem.angle;
    s.pos.z++;
    ticks(38, villagers);
    const shots = s.shots.filter((p) => p.active && p.enemy);
    assert.equal(shots.length, kind === "Shotgun" ? 7 : 1);
    assert.equal(shots[Math.floor(shots.length / 2)].angle, aim);
    assert(golem.cooldowns[kind] > 0);
    s.shots.forEach((p) => (p.active = false));
  }
  const previousDrops = list().filter((p) => p.source === "drop").length;
  for (const boss of s.bosses) {
    assert.equal(boss.grade, "ultimate");
    boss.hp = 1;
    launch("Bow", 0, 2, { x: boss.x, z: boss.z - 1 });
    ticks(6, advance);
    assert.equal(boss.hp, 0);
  }
  ticks(10, villagers);
  const rewards = list().filter(
    (p) => p.source === "drop" && p.grade === "ultimate",
  );
  assert.equal(
    list().filter((p) => p.source === "drop").length,
    previousDrops + 5,
  );
  assert.equal(rewards.length, 5);
  assert(rewards.every((p) => ["Bow", "Bomb", "Shotgun"].includes(p.kind)));
  const { move } = await load("Movement");
  const { updateForces, impact, resetMotion } = await load("Momentum");
  const stepMotion = (dt) => {
    move(dt);
    advance(dt);
    updateForces(dt);
  };
  s.shots.forEach((p) => (p.active = false));
  s.hp = 100;
  s.pos = { x: 90, z: 45 };
  s.cooldown = 0;
  s.path = [];
  dash({ x: 96, z: 45 });
  ticks(12, stepMotion);
  assert.equal(s.pos.x, 93);
  s.stick.x = -1;
  ticks(4, stepMotion);
  assert(s.pos.x > 93 && s.pos.x < 93.3);
  ticks(15, stepMotion);
  assert(s.pos.x < 93);
  s.stick.x = 0;
  ticks(20, stepMotion);
  s.path = [{ x: 90, z: 45 }];
  ticks(80, stepMotion);
  assert.deepEqual(s.pos, { x: 90, z: 45 });
  assert(!s.path.length);
  launch("Bow", Math.PI / 2, 8, { x: 89, z: 45 }, true);
  ticks(25, stepMotion);
  assert(s.pos.x > 90.3 && s.pos.x < 90.35 && s.hp < 100);
  const before = s.pos.x;
  for (let i = 0; i < 7; i++)
    launch("Shotgun", Math.PI / 2, 7, { x: before - 0.5, z: 45 }, true);
  ticks(25, stepMotion);
  assert(s.pos.x - before > 0.88 && s.pos.x - before < 0.92);
  resetMotion(s);
  s.pos = point(doors[0] + 1);
  const wall = s.pos.z;
  impact(null, 0, -1, 1.2);
  ticks(25, stepMotion);
  assert(s.pos.z < wall && s.pos.z > wall - 0.5);
  const heavy = s.bosses[0];
  s.bots = [bot];
  for (const [i, t] of [bot, heavy].entries()) {
    resetMotion(t);
    Object.assign(t, { x: 90 + i * 2, z: 45, hp: 100 });
  }
  launch("Bomb", 0, 0, { x: 91, z: 45 });
  ticks(120, stepMotion);
  assert(bot.x < 89 && heavy.x > 92.3 && heavy.x < 92.5);
  console.log(
    "OK: dash braking, click stop, arrow, 7 pellets, wall and boss resistance",
  );
  const {
    restore,
    improve,
    promote,
    price,
    goldCosts,
    points,
    foxHealth,
    foxDamage,
    foxSpeed,
    buckHealth,
    buckDamage,
    buckSpeed,
    gorillaHealth,
    gorillaDamage,
    gorillaCosts,
    gorillaSpeed,
    costs,
  } = await load("Progress");
  assert.equal(foxHealth.length, 21);
  assert.equal(foxDamage.length, 21);
  assert.equal(foxHealth[1], 1100);
  assert.equal(foxHealth[10], 8196);
  assert.equal(foxHealth[16], 31281);
  assert.equal(foxHealth[20], 76370);
  assert.deepEqual(foxDamage, foxHealth);
  assert.equal(foxSpeed, 97);
  assert.equal(buckHealth.length, 21);
  assert.equal(buckDamage.length, 21);
  assert.equal(buckHealth[1], 1500);
  assert.equal(buckHealth[10], 11176);
  assert.equal(buckHealth[16], 42633);
  assert.equal(buckHealth[20], 104083);
  assert.equal(buckDamage[1], 1450);
  assert.equal(buckDamage[10], 10803);
  assert.equal(buckDamage[16], 41211);
  assert.equal(buckDamage[20], 100614);
  assert.equal(buckSpeed, 62);
  assert.equal(gorillaHealth.length, 21);
  assert.equal(gorillaDamage.length, 21);
  assert.equal(gorillaCosts.length, 21);
  assert.equal(gorillaHealth[1], 2000);
  assert.equal(gorillaHealth[10], 14901);
  assert.equal(gorillaHealth[20], 138778);
  assert.equal(gorillaDamage[1], 1600);
  assert.equal(gorillaDamage[10], 11921);
  assert.equal(gorillaDamage[20], 111022);
  assert.equal(gorillaCosts[8], 40);
  assert.equal(gorillaCosts[20], 1000);
  assert.equal(gorillaSpeed, 99);
  assert.equal(costs[20], 9000);
  const wallet = { gold: 12226210, fox: restore(undefined, false) };
  for (let lvl = 1; lvl < 20; lvl++) {
    const start = wallet.gold;
    const amount = price(wallet.fox, "Shotgun");
    wallet.gold = amount - 1;
    assert(!improve(wallet, "Shotgun", lvl));
    assert.equal(wallet.gold, amount - 1);
    wallet.gold = start;
    assert(improve(wallet, "Shotgun", lvl));
    wallet.fox = restore(wallet.fox, true);
    assert(!improve(wallet, "Shotgun", lvl));
    assert(improve(wallet, "Bow", lvl));
    assert(!promote(wallet.fox, lvl));
    assert(improve(wallet, "Bomb", lvl));
    assert.equal(start - wallet.gold, goldCosts[lvl + 1]);
    assert.equal(wallet.fox.shards, 0);
    assert(!promote(wallet.fox, lvl));
    wallet.fox.shards = 23299;
    assert(promote(wallet.fox, lvl));
    wallet.fox.shards = 0;
  }
  assert.equal(wallet.gold, 0);
  assert.equal(points(20), 7);
  assert(!improve(wallet, "Bow", 20));
  s.weaponRanks = wallet.fox.weapons;
  for (const [k, base, maximum, n] of [
    ["Bow", 26, 31.7, 1],
    ["Bomb", 60, 71.4, 1],
    ["Shotgun", 84, 93.5, 7],
  ]) {
    const human = launch(k, 0, 5, s.pos, false, "gold");
    const npc = launch(k, 0, 5, bot, true, "gold");
    assert(Math.abs(human.damage * n - maximum) < 1e-6);
    assert(Math.abs(npc.damage * n - base * 0.5) < 1e-6);
  }
  console.log("OK: weapon prerequisites, gold costs and hero-only damage");
  console.log("OK: 5 bosses, locked aim, 3 weapons, one ultimate per death");
  console.log("OK: simultaneous pickups, medkit cap and quality priority");
  console.log("OK: river lock, bridge combat, 2.5s dash");
  console.log("OK: spawns, channel, slots, cooldown, hits, walls, arc, pool");
} finally {
  await v.close();
}

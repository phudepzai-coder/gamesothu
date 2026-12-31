import assert from "node:assert/strict";
import { createServer } from "vite";

// Giả lập localStorage chọn Khỉ đột trước khi nạp HeroKit.
globalThis.window = globalThis;
globalThis.localStorage = {
  getItem: (k) => (k === "island-hero" ? "gorilla" : null),
};

const v = await createServer({ server: { middlewareMode: true, hmr: false } });
try {
  const load = (n) => v.ssrLoadModule("/src/" + n + ".ts");
  const {
    heroId,
    gorilla,
    buffalo,
    heavy,
    weaponName,
    playerArt,
    playerRange,
    bombDistance,
    moveSpeed,
    maxHp,
    damageTaken,
    cooldown,
    slam,
  } = await load("HeroKit");
  const { state: s } = await load("GameState");
  const { use } = await load("Weapon");
  const { advance, hurt } = await load("Projectiles");
  const { move } = await load("Movement");
  const { dash } = await load("Skill");
  const { resetMotion } = await load("Momentum");

  assert.equal(heroId, "gorilla");
  assert.equal(gorilla, true);
  assert.equal(buffalo, false);
  assert.equal(heavy, true);

  // 1. Tầm Giáo lao tới: Vàng = 5 ô, mỗi phẩm chất tăng/giảm 0.5 ô (4.0 / 4.5 / 5.0 / 5.5).
  assert.equal(weaponName("Bow"), "Giáo");
  assert.equal(playerArt("Bow", "gold"), "Spear-gold");
  assert.equal(cooldown("Bow"), 1.4);
  for (const [grade, expected] of Object.entries({
    bronze: 4.0,
    silver: 4.5,
    gold: 5.0,
    ultimate: 5.5,
  })) {
    assert(Math.abs(playerRange("Bow", grade) - expected) < 1e-6);
  }
  assert.equal(moveSpeed(), 2.8);
  assert.equal(maxHp(), 160);
  assert.equal(s.hp, 160);

  // 2. Tầm Bom ném gần: Vàng = 4 ô (tùy khoảng cách ngắm), ném xong nổ ngay, bán kính nổ 1.25 (đường kính = 1/2 bom Cáo).
  assert(Math.abs(playerRange("Bomb", "gold") - 4.0) < 1e-6);
  assert(Math.abs(bombDistance(2.5, "gold") - 2.5) < 1e-6);
  assert(Math.abs(bombDistance(9, "gold") - 4.0) < 1e-6);

  // 3. Nội tại Da dày: giảm 20% sát thương nhận vào + hồi máu tối đa 160 HP + nội tại ẩn miễn knockback.
  const { heal } = await load("PickupChannel");
  const { impact, updateForces, motion } = await load("Momentum");
  s.pos = { x: 90, z: 45 };
  s.hp = maxHp();
  assert.equal(damageTaken(50), 40);
  hurt(50);
  assert.equal(s.hp, 120);
  s.medkits = 1;
  heal();
  assert.equal(s.hp, 160);
  assert.equal(s.medkits, 0);
  // Bị đánh mạnh vẫn đứng im, không bị đẩy lùi hay nghiêng người.
  impact(null, 1, 0, 1.2);
  const gm = motion(s);
  assert.equal(gm.kx, 0);
  assert.equal(gm.kz, 0);
  assert.equal(gm.tiltX, 0);
  assert.equal(gm.tiltZ, 0);
  for (let i = 0; i < 20; i++) updateForces(1 / 60);
  assert.deepEqual(s.pos, { x: 90, z: 45 });

  // 4. Bom ném gần: rolling = false, fuse = 0, radius = 1.25, nổ ngay khi chạm đất.
  s.pos = { x: 90, z: 45 };
  s.bots = [];
  s.bosses = [];
  s.targets = [
    { x: 95.1, z: 45, hp: 100 }, // trong bán kính 1.25 tính từ (94, 45)
    { x: 95.6, z: 45, hp: 100 }, // ngoài bán kính 1.25
  ];
  s.shots.forEach((p) => (p.active = false));
  s.slots[1] = { kind: "Bomb", grade: "gold", remaining: 0, order: 1 };
  use(1, { x: 94, z: 45 });
  const bomb = s.shots.find((p) => p.active && p.kind === "Bomb");
  assert(bomb && !bomb.rolling);
  assert.equal(bomb.range, 4);
  assert.equal(bomb.fuse, 0);
  assert.equal(bomb.radius, 1.25);
  for (let i = 0; i < 30; i++) advance(1 / 60);
  assert(s.targets[0].hp < 100);
  assert.equal(s.targets[1].hp, 100);

  // 5. Shotgun góc rộng 72° giống Trâu.
  s.targets = [];
  s.shots.forEach((p) => (p.active = false));
  s.slots[2] = { kind: "Shotgun", grade: "gold", remaining: 0, order: 2 };
  use(2, { x: 95, z: 45 });
  const pellets = s.shots.filter((p) => p.active && p.kind === "Shotgun");
  assert.equal(pellets.length, 7);
  const spread = Math.abs(pellets[6].angle - pellets[0].angle);
  assert(Math.abs(spread - (72 * Math.PI) / 180) < 1e-5);
  assert(Math.abs(pellets[0].range - 5) < 1e-5);

  // 6. Giáo lao tới: cầm giáo lao thẳng về phía trước, trúng địch và dừng.
  s.shots.forEach((p) => (p.active = false));
  s.lunge = null;
  s.spin = 0;
  resetMotion(s);
  s.pos = { x: 90, z: 45 };
  s.targets = [{ x: 93.2, z: 45, hp: 100 }];
  s.slots[0] = { kind: "Bow", grade: "gold", remaining: 0, order: 0 };
  use(0, { x: 96, z: 45 });
  assert(s.lunge !== null);
  for (let i = 0; i < 20; i++) move(1 / 60);
  assert.equal(s.lunge, null);
  assert(s.pos.x > 92 && s.pos.x < 93.5);
  assert.equal(s.targets[0].hp, 67);
  assert.equal(s.frenzy, 0);

  // 7. Kỹ năng R: Nhảy dậm — lao tới 3 ô rồi dậm bán kính 2.5 ô (bằng bom Cáo).
  s.cooldown = 0;
  s.dash = null;
  s.lunge = null;
  resetMotion(s);
  s.pos = { x: 90, z: 45 };
  s.targets = [
    { x: 95.4, z: 45, hp: 100 }, // cách tâm dậm (93, 45) là 2.4 <= 2.5
    { x: 95.7, z: 45, hp: 100 }, // cách 2.7 > 2.5
  ];
  dash({ x: 95, z: 45 });
  for (let i = 0; i < 30; i++) move(1 / 60);
  assert.equal(s.dash, null);
  assert(Math.abs(s.pos.x - 93) < 0.05);
  assert.equal(s.targets[0].hp, 100 - slam.damage);
  assert.equal(s.targets[1].hp, 100);
  assert.equal(s.targets[0].airborne, slam.lift);
  assert.equal(slam.cooldown, 5.2);
  assert(s.cooldown > 4.6 && s.cooldown <= 5.2);

  // 8. Trên cầu 3 ô cũng không thể lao giáo hoặc nhảy dậm qua lan can xuống nước.
  s.cooldown = 0;
  s.dash = null;
  s.lunge = null;
  s.pos = { x: 53, z: 46 };
  dash({ x: 53, z: 50 });
  for (let i = 0; i < 30; i++) move(1 / 60);
  const { tile, cell } = await load("MapLoader");
  assert.equal(tile(cell(s.pos.x, s.pos.z)), "B");

  s.slots[0] = { kind: "Bow", grade: "gold", remaining: 0, order: 0 };
  use(0, { x: 53, z: 51 });
  for (let i = 0; i < 20; i++) move(1 / 60);
  assert.equal(tile(cell(s.pos.x, s.pos.z)), "B");

  console.log(
    "OK: Gorilla (160 HP, speed 2.8, spear lunge 4/4.5/5/5.5, instant bomb r=1.25 @ 4, shotgun 72°, slam 3 ô / r=2.5, Thick Skin -20%, hidden knockback immunity, railing block)",
  );
} finally {
  await v.close();
}

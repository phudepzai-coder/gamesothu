import assert from "node:assert/strict";
import { createServer } from "vite";

// Giả lập localStorage chọn Trâu trước khi nạp HeroKit.
globalThis.window = globalThis;
globalThis.localStorage = {
  getItem: (k) => (k === "island-hero" ? "buffalo" : null),
};

const v = await createServer({ server: { middlewareMode: true, hmr: false } });
try {
  const load = (n) => v.ssrLoadModule("/src/" + n + ".ts");
  const { buffalo, playerRange, moveSpeed, cooldownRate } =
    await load("HeroKit");
  const { state: s } = await load("GameState");
  const { use, tickCooldowns } = await load("Weapon");
  const { advance } = await load("Projectiles");
  const { move } = await load("Movement");
  const { dash } = await load("Skill");
  const { resetMotion } = await load("Momentum");

  assert.equal(buffalo, true);

  // 1. Quãng đường lăn bom: Tối Thượng xa nhất (10), giảm dần xuống Vàng (9), Bạc (8 = mức Tối Thượng cũ), Đồng (7).
  const expectedRanges = { bronze: 7, silver: 8, gold: 9, ultimate: 10 };
  for (const [grade, expected] of Object.entries(expectedRanges)) {
    assert.equal(playerRange("Bomb", grade), expected);
  }

  // 2. Tốc độ thường của Trâu (3.0) chậm hơn trước (3.6) và chậm hơn tốc độ lăn bom (4.5).
  s.frenzy = 0;
  assert.equal(moveSpeed(), 3);
  assert.equal(cooldownRate(), 1);

  s.pos = { x: 90, z: 45 };
  s.bots = [];
  s.bosses = [];
  s.targets = [];
  s.shots.forEach((p) => (p.active = false));
  s.slots[1] = { kind: "Bomb", grade: "silver", remaining: 0, order: 1 };
  use(1, { x: 98, z: 45 });
  const bomb = s.shots.find((p) => p.active && p.kind === "Bomb");
  assert(bomb && bomb.rolling);
  assert.equal(bomb.range, 8);
  assert.equal(bomb.fuse, 0);
  assert.equal(bomb.radius, 1.25);
  const bombSpeed = bomb.range / bomb.travelTime;
  assert(Math.abs(bombSpeed - 4.5) < 1e-6);
  assert(bombSpeed > moveSpeed());

  // Di chuyển bình thường không có Hưng phấn: 1 giây đi ~3 ô.
  s.shots.forEach((p) => (p.active = false));
  resetMotion(s);
  s.pos = { x: 90, z: 45 };
  s.stick = { x: 1, z: 0 };
  for (let i = 0; i < 60; i++) move(1 / 60);
  const normalDist = s.pos.x - 90;
  assert(normalDist > 2.75 && normalDist < 3.05);

  // 3. Nội tại Hưng phấn: đánh trúng bằng Giáo kích hoạt Hưng phấn (tốc độ 3.6 + giảm hồi chiêu).
  s.stick = { x: 0, z: 0 };
  resetMotion(s);
  s.pos = { x: 90, z: 45 };
  s.targets = [{ x: 91.5, z: 45, hp: 100 }];
  s.slots[0] = { kind: "Bow", grade: "gold", remaining: 0, order: 0 };
  s.slots[1] = { kind: "Bomb", grade: "silver", remaining: 4, order: 1 };
  use(0, { x: 91.5, z: 45 });
  assert(s.frenzy > 3.9);
  assert.equal(moveSpeed(), 3.6);
  assert.equal(cooldownRate(), 1.35);

  // Kiểm tra hồi chiêu vũ khí nhanh hơn khi Hưng phấn (sau 1 giây hồi 1.35s thay vì 1.0s).
  const bombBefore = s.slots[1].remaining;
  for (let i = 0; i < 60; i++) tickCooldowns(1 / 60);
  const recovered = bombBefore - s.slots[1].remaining;
  assert(Math.abs(recovered - 1.35) < 0.03);

  // Kiểm tra tốc độ chạy khi Hưng phấn nhanh hơn bình thường (~3.6 ô/s).
  resetMotion(s);
  s.pos = { x: 90, z: 45 };
  s.stick = { x: 1, z: 0 };
  for (let i = 0; i < 60; i++) move(1 / 60);
  const frenzyDist = s.pos.x - 90;
  assert(frenzyDist > normalDist + 0.45 && frenzyDist < 3.65);

  // 4. Đánh trúng bằng Shotgun, Bom lăn và Húc đều kích hoạt Hưng phấn.
  s.stick = { x: 0, z: 0 };
  s.frenzy = 0;
  s.spin = 0;
  s.pos = { x: 90, z: 45 };
  s.targets = [{ x: 92, z: 45, hp: 100 }];
  s.slots[2] = { kind: "Shotgun", grade: "gold", remaining: 0, order: 2 };
  use(2, { x: 92, z: 45 });
  for (let i = 0; i < 15; i++) advance(1 / 60);
  assert(s.frenzy > 3.5);

  s.frenzy = 0;
  s.pos = { x: 90, z: 45 };
  s.targets = [{ x: 92, z: 45, hp: 100 }];
  s.slots[1] = { kind: "Bomb", grade: "silver", remaining: 0, order: 1 };
  use(1, { x: 96, z: 45 });
  for (let i = 0; i < 60; i++) advance(1 / 60);
  assert(s.frenzy > 3.5);

  s.frenzy = 0;
  s.cooldown = 0;
  s.dash = null;
  s.pos = { x: 90, z: 45 };
  s.targets = [{ x: 92, z: 45, hp: 100 }];
  dash({ x: 96, z: 45 });
  for (let i = 0; i < 40; i++) move(1 / 60);
  assert(s.frenzy > 3.5);

  // 5. Hết thời gian Hưng phấn -> trở về tốc độ 3.0 và hồi chiêu 1x.
  for (let i = 0; i < 250; i++) tickCooldowns(1 / 60);
  assert.equal(s.frenzy, 0);
  assert.equal(moveSpeed(), 3);
  assert.equal(cooldownRate(), 1);

  // 6. Cầu rộng 3 ô và trên cầu không thể đi/lướt/bị đẩy xuống nước.
  const { tile, cell } = await load("MapLoader");
  const { clear, route } = await load("Pathfinding");
  const { impact, updateForces } = await load("Momentum");
  // Kiểm tra cầu ở y = 44, 45, 46 quanh x = 53 (sông Tây, cả Bắc y=43 lẫn Nam y=47 đều là sông r)
  assert.equal(tile(cell(53, 44)), "B");
  assert.equal(tile(cell(53, 45)), "B");
  assert.equal(tile(cell(53, 46)), "B");
  assert.equal(tile(cell(53, 43)), "r");
  assert.equal(tile(cell(53, 47)), "r");
  // Di chuyển giữa 3 làn cầu bình thường
  assert.equal(clear({ x: 53, z: 44 }, { x: 53, z: 46 }), true);
  // Chặn bước từ cầu xuống sông (cả hướng Bắc lẫn Nam)
  assert.equal(clear({ x: 53, z: 44 }, { x: 53, z: 43 }), false);
  assert.equal(clear({ x: 53, z: 46 }, { x: 53, z: 47 }), false);
  assert.equal(clear({ x: 53, z: 43 }, { x: 53, z: 44 }), false);
  // Cho phép đạn bay qua lan can (overRail = true)
  assert.equal(clear({ x: 53, z: 44 }, { x: 53, z: 43 }, true), true);
  // Lướt/Húc từ mép cầu hướng ra sông không rơi xuống nước
  s.pos = { x: 53, z: 46 };
  s.cooldown = 0;
  s.dash = null;
  dash({ x: 53, z: 49 });
  for (let i = 0; i < 40; i++) move(1 / 60);
  assert.equal(tile(cell(s.pos.x, s.pos.z)), "B");
  // Đẩy lùi hướng ra sông cũng bị lan can chặn lại trên cầu
  resetMotion(s);
  s.pos = { x: 53, z: 46 };
  impact(null, 0, 1, 1.2);
  for (let i = 0; i < 30; i++) updateForces(1 / 60);
  assert.equal(tile(cell(s.pos.x, s.pos.z)), "B");
  // Tìm đường từ cầu tới ô sông phải đi vòng qua đầu cầu, không bước thẳng qua lan can
  const detour = route({ x: 53, z: 46 }, { x: 53, z: 47 });
  assert(detour.length > 2);

  console.log(
    "OK: Buffalo roll ranges (7/8/9/10), roll speed 4.5, instant blast radius 1.25, base speed 3.0, Frenzy passive, 3-tile bridges & railing block",
  );
} finally {
  await v.close();
}

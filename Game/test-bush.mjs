import assert from "node:assert/strict";
import { createServer } from "vite";
const v = await createServer({ server: { middlewareMode: true, hmr: false } });
try {
  const load = (n) => v.ssrLoadModule("/src/" + n + ".ts");
  const { state: s } = await load("GameState"),
    { tile, WIDTH, HEIGHT } = await load("MapLoader"),
    { point, clear } = await load("Pathfinding"),
    { hidden } = await load("Visibility"),
    { use } = await load("Weapon"),
    { villagers } = await load("Villagers");
  const i = Array.from({ length: WIDTH * HEIGHT }, (_, i) => i).find(
    (i) =>
      tile(i) === "G" && tile(i + 3) !== "r" && clear(point(i), point(i + 4)),
  );
  s.pos = point(i);
  const b = s.bots[0];
  s.bots = [b];
  Object.assign(b, point(i + 4), {
    weapon: "Bow",
    cd: 0,
    path: [point(i + 1)],
  });
  assert(hidden(s.pos, 0, b));
  assert(!hidden(s.pos, 0, point(i + 2)));
  villagers(1 / 60);
  assert(!b.path.length && !s.shots.some((p) => p.active));
  s.slots[0] = { kind: "Bow", remaining: 0 };
  use(0, b);
  assert.equal(s.reveal, 3);
  villagers(1 / 60);
  // Ở 4 ô bot vẫn không phát hiện dù người chơi vừa bắn.
  assert(!s.shots.some((p) => p.active && p.enemy));
  Object.assign(b, point(i + 3));
  for (let k = 0; k < 119; k++) villagers(1 / 60);
  assert(!s.shots.some((p) => p.active && p.enemy));
  for (let k = 0; k < 2; k++) villagers(1 / 60);
  assert(s.shots.some((p) => p.active && p.enemy));
  for (let k = 0; k < 180; k++) villagers(1 / 60);
  assert(hidden(s.pos, s.reveal, b));
  console.log("Stealth, detection, weapon reveal and re-hide OK");
} finally {
  await v.close();
}

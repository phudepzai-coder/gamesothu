import { writeFileSync } from "node:fs";
const W = 180,
  H = 90;
let seed = 42;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const grid = Array.from({ length: H }, () => Array(W).fill("~"));
const at = (x, y) => grid[y]?.[x] ?? "~";
const positions = [];
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const d =
      Math.hypot((x - 90) / 85, (y - 45) / 41) +
      0.035 * Math.sin(x * 0.23 + y * 0.15) +
      0.02 * Math.sin(y * 0.52);
    if (d > 0.99) continue;
    positions.push([x, y]);
    let t = d > 0.925 ? "," : ".";
    const river = [52 + 6 * Math.sin(y / 7), 108 + 5 * Math.sin(y / 6)].some(
      (a) => Math.abs(x - Math.round(a)) <= 2,
    );
    const road = [21, 45, 69].includes(y);
    if (river) t = "r";
    else if (road || [34, 82, 137].includes(x)) t = "=";
    else if (t === ".") {
      const v = Math.hypot(x - 135, (y - 33) * 1.2);
      if (v < 19 + 2 * Math.sin(y * 0.6)) {
        t = v < 5 || Math.abs(v - 11 + 2 * Math.cos(x * 0.5)) < 1.4 ? "L" : "A";
        if (Math.abs(x - 135) < 2 || Math.abs(y - 33) < 2) t = "A";
      } else if (x < 46) t = "S";
      else if (y < 19) t = "N";
    }
    grid[y][x] = t;
  }
// Mở rộng cả 6 cây cầu thành 3 ô thẳng hàng, dọn sẵn lối lên xuống hai đầu cầu.
for (const ry of [21, 45, 69]) {
  for (const centerFn of [
    (y) => 52 + 6 * Math.sin(y / 7),
    (y) => 108 + 5 * Math.sin(y / 6),
  ]) {
    const centers = [ry - 1, ry, ry + 1].map((y) => Math.round(centerFn(y)));
    const x0 = Math.min(...centers) - 2;
    const x1 = Math.max(...centers) + 2;
    for (let y = ry - 1; y <= ry + 1; y++) {
      for (let x = x0; x <= x1; x++) grid[y][x] = "B";
      if (grid[y][x0 - 1] !== "~") grid[y][x0 - 1] = "=";
      if (grid[y][x1 + 1] !== "~") grid[y][x1 + 1] = "=";
    }
  }
}
// Các khu dân cư có lối ra thông thoáng.
const land = (x, y) => ".SN".includes(at(x, y));
const houses = [];
for (let tries = 0; tries < 4000 && houses.length < 32; tries++) {
  const [x, y] = positions[Math.floor(random() * positions.length)];
  if (houses.some(([a, b]) => Math.hypot(x - a, y - b) < 10)) continue;
  let ok = true;
  for (let j = -3; j <= 1; j++)
    for (let k = -3; k <= 3; k++) if (!land(x + k, y + j)) ok = false;
  if (!ok) continue;
  houses.push([x, y]);
  for (let j = -3; j < 0; j++)
    for (let k = -2; k <= 2; k++) grid[y + j][x + k] = "R";
  grid[y][x] = "D";
  if (houses.length % 3 === 0)
    for (let j = 0; j < 3; j++)
      for (let k = 4; k < 9; k++)
        if (land(x + k, y + j)) grid[y + j][x + k] = "f";
}
for (const [x, y] of positions) {
  if (!land(x, y) || at(x, y - 1) === "D" || Math.hypot(x - 90, y - 44) < 6)
    continue;
  const r = random();
  if (r < 0.003) grid[y][x] = "Z";
  else if (r < 0.02) grid[y][x] = "Q";
  else if (r < 0.048) grid[y][x] = "G";
  else if (r < 0.055) {
    grid[y][x] = "C";
    if (land(x + 1, y)) grid[y][x + 1] = "C";
  } else if (
    r <
    0.055 + 0.24 * Math.max(0, Math.sin(x * 0.29) + Math.cos(y * 0.41) - 0.5)
  )
    grid[y][x] = y < 19 ? "M" : x < 46 ? "F" : "T";
}
// Chỉ chọn các điểm thuộc cùng vùng đi bộ và cách xa nhau.
const seen = new Set(),
  queue = [[90, 45]];
for (const [x, y] of queue) {
  const key = y * W + x;
  if (seen.has(key) || "~TFMQZRL".includes(at(x, y))) continue;
  seen.add(key);
  queue.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
}
for (const [x, y] of houses)
  if (!seen.has(y * W + x)) throw Error("Cửa bị chặn");
const pool = positions.filter(([x, y]) => land(x, y) && seen.has(y * W + x));
for (const [symbol, count] of [
  ["P", 50],
  ["W", 85],
]) {
  const picks = [];
  for (let i = 0; i < count; i++) {
    let best = -Infinity,
      chosen;
    for (const p of pool) {
      const [x, y] = p;
      if (!land(x, y)) continue;
      const score =
        i === 0
          ? -Math.hypot(x - 90, y - 44)
          : Math.min(...picks.map(([a, b]) => (x - a) ** 2 + (y - b) ** 2));
      if (score > best) {
        best = score;
        chosen = p;
      }
    }
    if (!chosen || (symbol === "P" && i && best < 100))
      throw Error("Thiếu chỗ đặt điểm xuất phát");
    picks.push(chosen);
    grid[chosen[1]][chosen[0]] = symbol;
  }
}
const rows = grid.map((r) => r.join(""));
if (rows.length !== H || rows.some((r) => r.length !== W))
  throw Error("Sai kích thước");
writeFileSync("map.txt", rows.join("\n") + "\n");
console.log(W, H, houses.length, seen.size);

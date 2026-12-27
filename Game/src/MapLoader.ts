export const WIDTH = 180,
  HEIGHT = 90;
import raw from "../map.txt?raw";
export const rows = raw.replace(/\r/g, "").replace(/\n$/, "").split("\n");
if (rows.length !== HEIGHT) throw Error("Cần 90 hàng, nhận " + rows.length);
export const tile = (i: number) =>
  rows[Math.floor(i / WIDTH)]?.[i % WIDTH] ?? "~";
export const X = (i: number) => i % WIDTH,
  Z = (i: number) => Math.floor(i / WIDTH);
export const cell = (x: number, z: number) =>
  Math.round(z) * WIDTH + Math.round(x);
export const home = new Map<number, number>(),
  doors: number[] = [],
  starts: number[] = [];
rows.forEach((line, z) => {
  if (line.length !== WIDTH || !/^[~.,=BrTFMQZRGDfKCWPLASN]+$/.test(line))
    throw Error("Sai kích thước hoặc ký tự hàng " + (z + 1));
  for (let x = 0; x < WIDTH; x++) {
    const i = z * WIDTH + x;
    if (line[x] == "P") starts.push(i);
    if (line[x] != "D") continue;
    doors.push(i);
    // Xác định mái theo cửa để tách các căn sát nhau.
    for (let j = 1; j <= 3; j++)
      for (let k = -2; k <= 2; k++) {
        const n = i - WIDTH * j + k;
        if (tile(n) != "R" || home.has(n) || X(n) != x + k)
          throw Error("Sai mái ở cửa hàng " + (z + 1));
        home.set(n, i);
      }
  }
});
if (starts.length !== 50 || home.size !== raw.split("R").length - 1)
  throw Error("Thiếu P hoặc mái không có cửa");
export const walk = (i: number) =>
  ".,=BrfKWPCGDASN".includes(tile(i)) || home.has(i);
export function edge(a: number, b: number, overRail = false) {
  if (!walk(b) || Math.abs(X(a) - X(b)) > 1) return false;
  const ta = tile(a),
    tb = tile(b);
  // Cầu chỉ lên xuống ở hai đầu Đông-Tây, chặn rẽ ngang qua lan can xuống nước.
  if (!overRail && ta !== tb && (ta === "B" || tb === "B") && Z(a) !== Z(b))
    return false;
  const u = home.get(a),
    v = home.get(b);
  return u === v || u === b || v === a;
}

// Rải bụi trên nền trống quanh mỗi nhà, chừa lối trước cửa.
function scatter(center: number, radius: number, count: number) {
  const candidates: number[] = [];
  for (let dz = -radius; dz <= radius; dz++)
    for (let dx = -radius; dx <= radius; dx++) {
      const n = center + dz * WIDTH + dx;
      if (
        Math.abs(X(n) - X(center)) !== Math.abs(dx) ||
        !".NS".includes(tile(n))
      )
        continue;
      if (
        doors.some(
          (d) => Math.abs(X(d) - X(n)) <= 1 && Math.abs(Z(n) - Z(d)) <= 2,
        )
      )
        continue;
      candidates.push(n);
    }
  while (count > 0 && candidates.length) {
    const [i] = candidates.splice(
      Math.floor(Math.random() * candidates.length),
      1,
    );
    if ([-1, 1, -WIDTH, WIDTH].some((j) => tile(i + j) === "G")) continue;
    const z = Z(i),
      x = X(i);
    rows[z] = rows[z].slice(0, x) + "G" + rows[z].slice(x + 1);
    count--;
  }
}
for (const d of doors) scatter(d - WIDTH, 5, 2);
for (const start of starts) scatter(start, 4, 1);

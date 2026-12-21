import { art, type Grade } from "./Quality";
import { hidden } from "./Visibility";
import * as T from "three";
import sheet from "./items.png?inline";
import { scene } from "./MapRenderer";
import { paw } from "./Character";
import { state as s, type Item } from "./GameState";
import { camera } from "./Camera";
import { tile } from "./MapLoader";
import { id } from "./Pathfinding";
import bronze from "./bronze.png?inline";
import silver from "./silver.png?inline";
import gold from "./gold.png?inline";
import ultimate from "./ultimate.png?inline";
const maps: Record<string, T.CanvasTexture> = {};
// Tách từng vùng của bộ ảnh khi nạp, dùng chung cho HUD và cảnh 3D.
function loadSheet(src: string, cells: Record<string, number[]>) {
  const atlas = new Image();
  for (const key of Object.keys(cells)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    maps[key] = new T.CanvasTexture(canvas);
    maps[key].colorSpace = T.SRGBColorSpace;
  }
  atlas.onload = () => {
    for (const [key, [x, y, w, h]] of Object.entries(cells)) {
      const tex = maps[key],
        c = tex.image as HTMLCanvasElement,
        ctx = c.getContext("2d")!;
      const k = 256 / Math.max(w, h);
      ctx.drawImage(
        atlas,
        x,
        y,
        w,
        h,
        (256 - w * k) / 2,
        (256 - h * k) / 2,
        w * k,
        h * k,
      );
      const pixels = ctx.getImageData(0, 0, 256, 256),
        a = pixels.data;
      // Chỉ xóa mảng nền lớn để giữ phần kim loại sáng nằm trong viền Bạc.
      const seen = new Uint8Array(65536),
        queue = new Uint32Array(65536);
      let count = 0;
      function visit(n: number) {
        if (seen[n]) return;
        seen[n] = 1;
        const i = n * 4,
          r = a[i],
          g = a[i + 1],
          b = a[i + 2];
        if (
          !a[i + 3] ||
          (r > 148 && r < 236 && g - r >= 2 && b - g >= -2 && b - r < 38)
        )
          queue[count++] = n;
      }
      for (let n = 0; n < 65536; n++) {
        if (seen[n]) continue;
        count = 0;
        visit(n);
        for (let j = 0; j < count; j++) {
          const p = queue[j];
          if (p % 256) visit(p - 1);
          if (p % 256 < 255) visit(p + 1);
          if (p >= 256) visit(p - 256);
          if (p < 65280) visit(p + 256);
        }
        if (count > 4000 || (key.startsWith("Bow") && count > 750))
          for (let j = 0; j < count; j++) a[queue[j] * 4 + 3] = 0;
      }
      ctx.putImageData(pixels, 0, 0);
      tex.needsUpdate = true;
      document.documentElement.style.setProperty(
        "--" + key,
        "url(" + c.toDataURL() + ")",
      );
    }
  };
  atlas.src = src;
}
loadSheet(sheet, { Medkit: [1018, 264, 254, 246] });
for (const [grade, src] of Object.entries({ bronze, silver, gold, ultimate })) {
  loadSheet(src, {
    ["Bow-" + grade]: [58, 148, 410, 468],
    ["Bomb-" + grade]: [490, 124, 388, 476],
    ["Shotgun-" + grade]: [880, 160, 414, 448],
  });
}
export function itemSprite(parent: T.Object3D = scene) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: maps[art("Bow")],
      alphaTest: 0.25,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  parent.add(sprite);
  sprite.visible = false;
  return sprite;
}
export function equip(
  sprite: T.Sprite,
  kind: Item,
  size: number,
  grade?: Grade,
) {
  sprite.visible = true;
  sprite.material.map = maps[kind === "Medkit" ? kind : art(kind, grade)];
  sprite.scale.setScalar(size);
}
function hand(parent: T.Group) {
  const m = itemSprite(parent);
  m.position.set(0.41, 0.69, 0.27);
  m.material.rotation = -0.65;
  return m;
}
const models = s.bots.map((b) => {
  const group = new T.Group();
  const add = (g: T.BufferGeometry, c: number, y: number) => {
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
    m.position.y = y;
    group.add(m);
  };
  add(new T.CapsuleGeometry(0.28, 0.35, 4, 8), 0x97432e, 0.49);
  add(new T.SphereGeometry(0.31, 10, 8), 0xf4bb86, 1);
  add(new T.ConeGeometry(0.49, 0.39, 10), 0xefad40, 1.29);
  equip(hand(group), b.weapon, 0.83, b.grade);
  scene.add(group);
  const label = document.createElement("div");
  label.style.cssText =
    "position:fixed;pointer-events:none;font:bold 12px system-ui;text-shadow:0 1px 3px black;background:#331b1cc9;border-radius:4px;padding:2px 6px;transform:translate(-50%,-100%);border-bottom:3px solid #f85044";
  document.body.append(label);
  return { group, label };
});
const held = hand(paw),
  vec = new T.Vector3();
held.position.set(0.08, -0.3, 0.29);
export function updateItems() {
  if (s.held)
    equip(held, s.held, 0.89, s.slots.find((w) => w?.kind === s.held)?.grade);
  s.bots.forEach((b, i) => {
    const { group, label } = models[i];
    group.visible = b.hp > 0 && !hidden(b, b.reveal, s.pos);
    if (!group.visible) {
      label.hidden = true;
      return;
    }
    group.position.set(b.x, tile(id(b)) === "r" ? -0.26 : 0, b.z);
    group.rotation.y = b.angle;
    vec.set(b.x, 1.6, b.z).project(camera);
    label.hidden = Math.abs(vec.x) > 1 || Math.abs(vec.y) > 1 || vec.z > 1;
    if (!label.hidden) {
      label.textContent = b.name + "  " + Math.ceil(b.hp);
      label.style.left = (vec.x + 1) * 50 + "%";
      label.style.top = (1 - vec.y) * 50 + "%";
    }
  });
}

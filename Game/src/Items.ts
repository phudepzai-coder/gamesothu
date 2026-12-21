import { hidden } from "./Visibility";
import * as T from "three";
import sheet from "./items.png?inline";
import { scene } from "./MapRenderer";
import { paw } from "./Character";
import { state as s, type Item } from "./GameState";
import { camera } from "./Camera";
import { tile } from "./MapLoader";
import { id } from "./Pathfinding";
const bounds = {
  Bow: [67, 212, 285, 306],
  Bomb: [405, 220, 255, 284],
  Shotgun: [685, 224, 288, 290],
  Medkit: [1018, 264, 254, 246],
};
const atlas = new Image();
const maps = {} as Record<Item, T.CanvasTexture>;
for (const kind of Object.keys(bounds) as Item[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  maps[kind] = tex;
}
// Đọc từng vùng trên sprite sheet gốc và lọc màu nền khi nạp game.
atlas.onload = () => {
  for (const kind of Object.keys(bounds) as Item[]) {
    const [x, y, w, h] = bounds[kind],
      tex = maps[kind];
    const c = tex.image as HTMLCanvasElement,
      ctx = c.getContext("2d")!;
    ctx.drawImage(atlas, x, y, w, h, 0, 0, 256, 256);
    const pixels = ctx.getImageData(0, 0, 256, 256),
      a = pixels.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i],
        g = a[i + 1],
        b = a[i + 2];
      if (r > 145 && r < 226 && g - r >= 5 && b - g >= 1 && b - r < 39)
        a[i + 3] = 0;
    }
    ctx.putImageData(pixels, 0, 0);
    tex.needsUpdate = true;
    const url = c.toDataURL();
    document.documentElement.style.setProperty("--" + kind, "url(" + url + ")");
  }
};
atlas.src = sheet;
export function itemSprite(parent: T.Object3D = scene) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: maps.Bow,
      alphaTest: 0.25,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  parent.add(sprite);
  sprite.visible = false;
  return sprite;
}
export function equip(sprite: T.Sprite, kind: Item, size: number) {
  sprite.visible = true;
  sprite.material.map = maps[kind];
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
  equip(hand(group), b.weapon, 0.83);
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
  if (s.held) equip(held, s.held, 0.89);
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

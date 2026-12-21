import * as T from "three";
import image from "./bush.png?inline";
import { scene } from "./MapRenderer";
import { tile, X, Z, WIDTH, HEIGHT } from "./MapLoader";
import { state as s } from "./GameState";
import { hidden, inBush } from "./Visibility";
import { id } from "./Pathfinding";

// Dùng phần hình bụi cây trong ảnh gốc làm sprite, bỏ nền xanh nhạt lúc tải.
const canvas = document.createElement("canvas");
canvas.width = 384;
canvas.height = 352;
const texture = new T.CanvasTexture(canvas);
texture.colorSpace = T.SRGBColorSpace;
const atlas = new Image();
atlas.onload = () => {
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(atlas, 128, 164, 768, 704, 0, 0, 384, 352);
  const pixels = ctx.getImageData(0, 0, 384, 352),
    a = pixels.data;
  for (let i = 0; i < a.length; i += 4) {
    const green = a[i + 1] - a[i + 2];
    a[i + 3] = Math.min(255, Math.max(0, (green + 4) * 22));
  }
  ctx.putImageData(pixels, 0, 0);
  texture.needsUpdate = true;
};
atlas.src = image;
const base = new T.SpriteMaterial({
  map: texture,
  depthWrite: false,
  toneMapped: false,
});
const faded = base.clone();
faded.opacity = 0.38;
const bushes = new Map<number, T.Sprite>();
for (let i = 0; i < WIDTH * HEIGHT; i++)
  if (tile(i) === "G") {
    const bush = new T.Sprite(base);
    bush.scale.set(1.62, 1.49, 1);
    bush.position.set(X(i), 0.49, Z(i));
    scene.add(bush);
    bushes.set(i, bush);
  }
const status = document.createElement("div");
status.style.cssText =
  "position:fixed;left:50%;top:20%;transform:translateX(-50%);padding:7px 15px;border-radius:24px;background:#082424ed;font:bold 13px system-ui;pointer-events:none";
document.body.append(status);
let previous: T.Sprite | undefined;
export function updateBush() {
  if (previous) previous.material = base;
  previous = bushes.get(id(s.pos));
  if (previous) previous.material = faded;
  const inside = inBush(s.pos);
  status.hidden = !inside && s.reveal <= 0;
  if (status.hidden) return;
  const near = inside && s.bots.some((b) => b.hp > 0 && !hidden(s.pos, 0, b));
  status.style.color = s.reveal > 0 || near ? "#ffbf85" : "#8affcf";
  status.textContent =
    s.reveal > 0
      ? "LỘ VỊ TRÍ · " + (Math.ceil(s.reveal * 10) / 10).toFixed(1) + "s"
      : near
        ? "BỊ PHÁT HIỆN · ĐỊCH Ở GẦN"
        : "ĐANG ẨN NẤP";
}

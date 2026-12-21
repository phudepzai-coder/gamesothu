import * as T from "three";
import { state as s, type Kind } from "./GameState";
import type { Grade } from "./Quality";
import { colors, bolt, shine, strip } from "./RibbonBatch";
import { nowFx, triggers } from "./CombatFx";
import { camera } from "./Camera";
import cfg from "../weapons.json";

const frames: Partial<Record<Grade, T.CanvasTexture[]>> = {};
// Xoay riêng thân cung theo trục hai đầu cánh. Cắt phần dây và tên in sẵn trên ảnh.
export function bowFrames(src: HTMLCanvasElement, g: Grade) {
  const base = document.createElement("canvas");
  base.width = base.height = 288;
  const b = base.getContext("2d")!;
  const [lx, ly, rx, ry] = {
    bronze: [85, 558, 407, 204],
    silver: [94, 556, 414, 204],
    gold: [102, 586, 420, 174],
    ultimate: [105, 584, 430, 192],
  }[g];
  const angle = Math.atan2(ry - ly, rx - lx);
  const size = Math.hypot(rx - lx, ry - ly);
  b.resetTransform();
  b.clearRect(0, 0, 288, 288);
  b.translate(118, 144);
  b.scale(-248 / size, 248 / size);
  b.rotate(-Math.PI / 2 - angle);
  b.drawImage(src, -((lx + rx) / 2 - 29), -((ly + ry) / 2 - 148), 468, 468);
  b.resetTransform();
  b.clearRect(0, 0, 103, 288);
  b.clearRect(0, 32, 121, 224);
  // Tách mũi tên gốc ra khỏi cung và đặt nó lên dây khi kéo.
  const arrow = document.createElement("canvas");
  arrow.width = 224;
  arrow.height = 64;
  const ac = arrow.getContext("2d")!;
  const [x0, y0, x1, y1] = {
    bronze: [213, 554, 434, 328],
    silver: [220, 550, 441, 329],
    gold: [220, 580, 450, 290],
    ultimate: [212, 583, 435, 312],
  }[g];
  ac.translate(18, 32);
  ac.rotate(-Math.atan2(y1 - y0, x1 - x0));
  const scale = 186 / Math.hypot(x1 - x0, y1 - y0);
  ac.scale(scale, scale);
  ac.drawImage(src, 29 - x0, 148 - y0, 468, 468);
  const c = colors[g];
  frames[g] = Array.from({ length: 19 }, (_, index) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 288;
    const ctx = canvas.getContext("2d")!;
    const draw = index < 13 ? index / 12 : 0,
      x =
        118 -
        82 * draw +
        (index >= 13 ? Math.sin((index - 13) * 2.4) * (19 - index) * 1.6 : 0);
    const bend = draw * 13;
    for (let y = 0; y < 288; y += 2) {
      const k = (y - 144) / 144;
      ctx.drawImage(
        base,
        0,
        y,
        288,
        2,
        draw * k * k * 13,
        144 + k * (144 - bend),
        288,
        2.25,
      );
    }
    ctx.strokeStyle = "#" + c.core.getHexString();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(118 + bend, 20 + bend);
    ctx.lineTo(x, 144);
    ctx.lineTo(118 + bend, 268 - bend);
    ctx.stroke();
    if (index < 13) {
      ctx.drawImage(arrow, x - 13, 118, 184, 52);
    }
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  });
}
const anchor = new T.Vector3(),
  release = new T.Vector3();
const point = new T.Vector3(),
  tip = new T.Vector3(),
  base = new T.Vector3(),
  axis = new T.Vector3(),
  right = new T.Vector3(),
  up = new T.Vector3();
const aimTimes = new WeakMap<object, { start: number; kind: Kind }>();
export function pose(
  sprite: T.Sprite,
  owner: object,
  kind: Kind,
  g: Grade,
  angle: number,
  charge?: number,
) {
  if (!sprite.userData.rest) sprite.userData.rest = sprite.position.clone();
  sprite.position.copy(sprite.userData.rest);
  const time = nowFx(),
    event = triggers.get(owner);
  let tracking = aimTimes.get(owner);
  if (!tracking) {
    tracking = { start: time, kind };
    aimTimes.set(owner, tracking);
  }
  if (tracking.kind !== kind) {
    tracking.kind = kind;
    tracking.start = time;
  }
  const age = event?.kind === kind ? Math.max(0, time - event.time) : 100;
  const direction = age < 0.2 && event ? event.angle : angle;
  const rot = Math.atan2(-0.82 * Math.cos(direction), Math.sin(direction));
  const gun = kind === "Shotgun";
  const recoil =
    gun && age < 0.25
      ? age < 0.05
        ? 1 - (1 - age / 0.05) ** 2
        : (1 - (age - 0.05) / 0.2) ** 2
      : 0;
  const size = sprite.scale.x;
  // Lúc nhả đạn đưa điểm bắn về đúng gốc vệt sáng rồi trả vũ khí về khớp tay.
  if (kind !== "Bomb" && (age < 0.25 || owner === s) && sprite.parent) {
    const origin = owner === s ? s.pos : (owner as { x: number; z: number });
    const offset = (gun ? 1.03 : 0.93) - size * 0.46;
    release.set(
      origin.x + Math.sin(direction) * offset,
      0.73,
      origin.z + Math.cos(direction) * offset,
    );
    anchor.copy(release);
    sprite.parent.worldToLocal(anchor);
    sprite.position.lerp(
      anchor,
      owner === s ? 1 : 1 - Math.max(0, (age - 0.06) / 0.19),
    );
  }

  sprite.center.set(0.5 + recoil * 0.054, 0.5 + recoil * 0.059);
  sprite.material.rotation = gun
    ? rot - 0.83 + recoil * 0.087 * (Math.cos(rot) > 0 ? 1 : -1)
    : 0;
  let draw = 0;
  if (kind === "Bow" && frames[g]) {
    const ready = owner === s ? cfg.types.Bow.cooldown : 0.55;
    const t = charge ?? Math.min(time - tracking.start, age - ready + 0.3);
    draw = 1 - (1 - Math.max(0, Math.min(1, t / 0.3))) ** 3;
    let frame = Math.round(draw * 12);
    if (age < 0.06) {
      draw = (1 - age / 0.06) ** 3;
      frame = Math.round(draw * 12);
    } else if (age < 0.18) frame = 13 + Math.floor((age - 0.06) / 0.02);
    else if (age < ready - 0.3) frame = 13;
    sprite.material.map = frames[g]![frame];
    sprite.material.rotation = rot;
  }
  if (g !== "ultimate" && !draw) return;
  sprite.getWorldPosition(point);
  right.setFromMatrixColumn(camera.matrixWorld, 0);
  up.setFromMatrixColumn(camera.matrixWorld, 1);
  axis
    .copy(right)
    .multiplyScalar(Math.cos(rot))
    .addScaledVector(up, Math.sin(rot));
  tip.copy(point).addScaledVector(axis, size * (0.485 - 0.28 * draw));
  base.copy(point).addScaledVector(axis, -size * 0.4);
  if (draw > 0) shine(tip, size * 0.22, g, draw * 0.93);
  if (g === "ultimate") {
    bolt(base, tip, sprite.id, time, 0.68);
    shine(point, 0.32 * size, g, 0.36);
    if (draw > 0.5) {
      base.copy(tip).addScaledVector(up, 0.17);
      strip(base, tip, 0.004, 0.021, colors[g].core, 0, 0.9);
    }
  }
}

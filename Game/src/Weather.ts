import * as T from "three";
import { scene, sun } from "./MapRenderer";
import { focus } from "./Camera";

import { tile, X, Z, WIDTH, HEIGHT } from "./MapLoader";

const label = document.querySelector<HTMLElement>("#weather")!;
const drops = new Float32Array(600 * 6);
const rain = new T.LineSegments(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.BufferAttribute(drops, 3),
  ),
  new T.LineBasicMaterial({
    color: 0xb9e4ff,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  }),
);
rain.frustumCulled = false;
scene.add(rain);
const funnel = new T.Group();
scene.add(funnel);
const smoke = new T.MeshBasicMaterial({
  color: 0x63748c,
  transparent: true,
  opacity: 0.52,
  depthWrite: false,
});
for (let i = 0; i < 16; i++) {
  const band = new T.Mesh(
    new T.TorusGeometry(0.2 + i * 0.1, 0.17 + i * 0.013, 6, 20, 5.4),
    i % 3
      ? smoke
      : new T.MeshBasicMaterial({
          color: 0xb3c6dc,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.2 + i * 0.34;
  funnel.add(band);
}
const embers: number[] = [];
for (let i = 0; i < WIDTH * HEIGHT; i++)
  if (tile(i) === "L") embers.push(X(i), 0, Z(i));
const sparks = new T.Points(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.Float32BufferAttribute(embers, 3),
  ),
  new T.PointsMaterial({ color: 0xffda54, size: 0.085 }),
);
scene.add(sparks);
let time = 0;
// Chu kỳ thời tiết 90 giây. Phím V chuyển nhanh để thử các trạng thái.
window.addEventListener("keydown", (e) => {
  if (e.code === "KeyV" && !e.repeat)
    time = time < 30 ? 30 : time < 55 ? 55 : 0;
});
export function weather(dt: number) {
  time = (time + dt) % 90;
  const storm = time >= 55,
    wet = time >= 30;
  const t = time - 55;
  sun.intensity = storm
    ? 1.05 + 2.5 * Math.pow(Math.max(0, Math.cos(t * 0.92)), 90)
    : wet
      ? 1.45
      : 2.35;
  rain.visible = wet;
  if (wet) {
    for (let i = 0; i < 600; i++) {
      const x = focus.x + ((i * 3.781 + time * 5) % 42) - 21,
        y = 12 - ((i * 5.836 + time * 16) % 12),
        z = focus.z + ((i * 7.693) % 32) - 16;
      const j = i * 6;
      drops[j] = x;
      drops[j + 1] = y;
      drops[j + 2] = z;
      drops[j + 3] = x + 0.17;
      drops[j + 4] = y - 0.55;
      drops[j + 5] = z;
    }
    rain.geometry.attributes.position.needsUpdate = true;
  }
  funnel.visible = storm;
  if (storm) {
    funnel.position.set(
      90 + 14 * Math.sin(t * 0.4 + 0.12),
      0,
      43 + 6 * Math.sin(t * 0.78),
    );
    funnel.children.forEach((band, i) => {
      band.rotation.z = i * 1.7 - t * 6;
      band.position.x = Math.sin(i * 0.25 + t * 4) * i * 0.032;
    });
  }
  const attr = sparks.geometry.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const phase = (time * 0.68 + i * 0.618) % 1;
    attr.setXYZ(
      i,
      embers[i * 3] + 0.34 * Math.sin(i + phase * 4),
      phase * phase * 1.65,
      embers[i * 3 + 2] + 0.31 * Math.cos(i),
    );
  }
  attr.needsUpdate = true;
  const zone =
    focus.x < 46
      ? "Miền cát"
      : focus.z < 19
        ? "Tuyết Bắc"
        : Math.hypot(focus.x - 135, focus.z - 33) < 20
          ? "Núi lửa"
          : "Đồng xanh";
  const text =
    zone + " · " + (storm ? "Bão & lốc" : wet ? "Mưa" : "Nắng") + " · V";
  if (label.textContent !== text) label.textContent = text;
  return storm ? funnel.position : null;
}

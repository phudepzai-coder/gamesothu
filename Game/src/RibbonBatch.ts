import * as T from "three";
import { scene } from "./MapRenderer";
import { camera } from "./Camera";
import type { Grade } from "./Quality";
const V = T.Vector3;
function palette(
  primary: number,
  highlight: number,
  glow: number,
  secondary = primary,
) {
  return {
    main: new T.Color(primary),
    core: new T.Color(highlight),
    outer: new T.Color(secondary),
    glow,
  };
}
export const colors = {
  bronze: palette(0xcd7f32, 0xffd0a0, 0.2),
  silver: palette(0x38cdff, 0xf0ffff, 0.48, 0x138cff),
  gold: palette(0xffa116, 0xfff6ac, 0.56, 0xff640a),
  ultimate: palette(0xb652ff, 0x80ffff, 0.68, 0x7c3aed),
};
export const tuning = { length: 1, glow: 1, particles: 1, speed: 1 };
// Một bộ đệm động cho mọi vệt sáng, tia lửa, khói và sóng xung kích.
const capacity = 96000,
  geo = new T.BufferGeometry();
const pos = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(
  T.DynamicDrawUsage,
);
const rgba = new T.BufferAttribute(new Float32Array(capacity * 4), 4).setUsage(
  T.DynamicDrawUsage,
);
geo.setAttribute("position", pos);
geo.setAttribute("tint", rgba);
// Màu tiền nhân alpha kết hợp ánh sáng cộng với lõi màu, dễ thấy cả trên nền cỏ sáng.
const mat = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 tint; varying vec4 col;void main(){col=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec4 col;void main(){gl_FragColor=vec4(col.rgb,1.);
 #include <colorspace_fragment>
 float a=abs(col.a);gl_FragColor=vec4(gl_FragColor.rgb*a,a*(col.a<0.?0.24:1.));}`,
});
const batch = new T.Mesh(geo, mat);
batch.frustumCulled = false;
batch.renderOrder = 6;
scene.add(batch);
let count = 0;
const side = new V(),
  up = new V(),
  eye = new V(),
  perp = new V();
export function begin() {
  count = 0;
  side.setFromMatrixColumn(camera.matrixWorld, 0);
  up.setFromMatrixColumn(camera.matrixWorld, 1);
  eye.setFromMatrixColumn(camera.matrixWorld, 2);
}
export function finish() {
  geo.setDrawRange(0, count);
  batch.visible = count > 0;
  if (!count) return;
  pos.clearUpdateRanges();
  rgba.clearUpdateRanges();
  pos.addUpdateRange(0, count * 3);
  rgba.addUpdateRange(0, count * 4);
  pos.needsUpdate = rgba.needsUpdate = true;
}
function vertex(p: T.Vector3, c: T.Color, a: number) {
  pos.setXYZ(count, p.x, p.y, p.z);
  rgba.setXYZW(count++, c.r, c.g, c.b, a);
}
const a1 = new V(),
  a2 = new V(),
  b1 = new V(),
  b2 = new V();
export function strip(
  a: T.Vector3,
  b: T.Vector3,
  w: number,
  end: number,
  c: T.Color,
  alpha: number,
  fade = alpha,
  normal?: T.Vector3,
) {
  if (count + 6 > capacity) return;
  const n = normal ?? perp.subVectors(b, a).cross(eye).normalize();
  a1.copy(a).addScaledVector(n, w);
  a2.copy(a).addScaledVector(n, -w);
  b1.copy(b).addScaledVector(n, end);
  b2.copy(b).addScaledVector(n, -end);
  vertex(a1, c, alpha);
  vertex(a2, c, alpha);
  vertex(b1, c, fade);
  vertex(b1, c, fade);
  vertex(a2, c, alpha);
  vertex(b2, c, fade);
}
const edge1 = new V(),
  edge2 = new V();
export function spot(
  p: T.Vector3,
  r: number,
  c: T.Color,
  a: number,
  ground = false,
) {
  if (count + 42 > capacity) return;
  edge1.copy(p).addScaledVector(side, r);
  for (let i = 1; i <= 14; i++) {
    const t = (i * Math.PI) / 7;
    edge2.copy(p).addScaledVector(side, r * Math.cos(t));
    if (ground) edge2.z += r * Math.sin(t);
    else edge2.addScaledVector(up, r * Math.sin(t));
    vertex(p, c, a);
    vertex(edge1, c, 0);
    vertex(edge2, c, 0);
    edge1.copy(edge2);
  }
}
// Mép ngoài mờ dần theo bề ngang, không vẽ hình chữ nhật sáng ở đầu vệt.
export function halo(
  a: T.Vector3,
  b: T.Vector3,
  w: number,
  h: number,
  c: T.Color,
  x: number,
  y: number,
) {
  const n = perp.subVectors(b, a).cross(eye).normalize();
  if (count + 12 > capacity) return;
  for (let i = -1; i <= 1; i += 2) {
    a1.copy(a).addScaledVector(n, w * i);
    b1.copy(b).addScaledVector(n, h * i);
    vertex(a, c, -x);
    vertex(a1, c, 0);
    vertex(b, c, -y);
    vertex(b, c, -y);
    vertex(a1, c, 0);
    vertex(b1, c, 0);
  }
}
export function wave(p: T.Vector3, r: number, c: T.Color, a: number) {
  edge1.copy(p);
  edge1.x += r;
  for (let i = 1; i <= 48; i++) {
    const t = (i * Math.PI) / 24;
    edge2.set(p.x + Math.cos(t) * r, p.y, p.z + Math.sin(t) * r);
    perp.subVectors(edge1, p).normalize();
    strip(edge1, edge2, 0.045, 0.045, c, a, a, perp);
    edge1.copy(edge2);
  }
}
const l = new V(),
  r = new V(),
  branch = new V(),
  normal = new V();
const noise = (n: number) => {
  const t = Math.sin(n * 13.71) * 4235.2;
  return t - Math.floor(t);
};
export function bolt(
  a: T.Vector3,
  b: T.Vector3,
  seed: number,
  time: number,
  power: number,
) {
  normal.subVectors(b, a).cross(eye).normalize();
  // Hai thế hệ tia chồng nhau 55 ms để tránh chớp tắt đột ngột.
  for (let k = 0; k < 2; k++) {
    const tick = Math.floor(time / 0.055) - k,
      phase = time / 0.055 - tick;
    const f = power * (1 - Math.abs(phase - 1) * 0.92);
    const key = seed * 77 + tick * 37;
    l.copy(a);
    for (let j = 1; j <= 9; j++) {
      r.lerpVectors(a, b, j / 9).addScaledVector(
        normal,
        j === 9 ? 0 : (noise(key + j) - 0.5) * 0.29,
      );
      strip(l, r, 0.026, 0.021, colors.ultimate.outer, -f * 0.8);
      strip(l, r, 0.011, 0.007, colors.ultimate.core, f);
      if (j === 3 || (j === 6 && noise(key) > 0.4)) {
        branch
          .copy(r)
          .addScaledVector(normal, noise(key + j) > 0.5 ? 0.16 : -0.16)
          .lerp(b, 0.09);
        strip(r, branch, 0.012, 0, colors.ultimate.core, f, 0.05);
      }
      l.copy(r);
    }
  }
}
export function shine(p: T.Vector3, radius: number, g: Grade, alpha: number) {
  const c = colors[g];
  spot(p, radius, c.outer, -alpha * c.glow * tuning.glow);
  spot(p, radius * 0.42, c.core, alpha);
}

import * as T from "three";
import { scene } from "./MapRenderer";
import { tile } from "./MapLoader";
import { id, type Point } from "./Pathfinding";
const count = 96;
const particles = new T.InstancedMesh(
  new T.IcosahedronGeometry(1, 0),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  }),
  count,
);
particles.frustumCulled = false;
scene.add(particles);
const pool = Array.from({ length: count }, () => ({
  pos: new T.Vector3(),
  v: new T.Vector3(),
  age: 1,
  life: 0,
  size: 0,
  color: new T.Color(),
}));
const scratch = new T.Object3D();
let index = 0,
  waterIndex = 0,
  wasDash = false;
const waves = Array.from({ length: 9 }, () => {
  const ring = new T.Mesh(
    new T.RingGeometry(0.93, 1, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xafffff,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(ring);
  ring.visible = false;
  return { ring, age: 1 };
});
function burst(x: number, z: number, angle: number, strong: boolean) {
  const t = tile(id({ x, z })),
    wet = t === "r";
  if (wet) {
    const w = waves[waterIndex++ % waves.length];
    w.age = 0;
    w.ring.position.set(x, -0.155, z);
  }
  if ("BRDK".includes(t) && !strong) return;
  const color = wet
    ? 0xc4faff
    : t === "N"
      ? 0xf1fcff
      : ",=S".includes(t)
        ? 0xeac18b
        : t === "A"
          ? 0xa39891
          : 0xabc866;
  for (let i = 0; i < (strong ? 15 : 5); i++) {
    const p = pool[index++ % count],
      a = angle + (Math.random() - 0.5) * (strong ? 4 : 2.4);
    const speed = (0.3 + Math.random()) * (strong ? 2.7 : 1);
    p.pos.set(x, wet ? -0.155 : 0.078, z);
    p.v.set(
      -Math.sin(a) * speed,
      (wet ? 2.2 : 1.25) * (0.5 + Math.random()),
      -Math.cos(a) * speed,
    );
    p.age = 0;
    p.life = 0.23 + Math.random() * 0.2;
    p.size = (wet ? 0.045 : 0.064) * (0.5 + Math.random());
    p.color.setHex(color);
  }
}
// Vệt khí bám theo quỹ đạo thật. Thu dần cả chiều rộng lẫn độ sáng khi dừng.
const strips = [-1, 1].map((side) => {
  const g = new T.BufferGeometry(),
    a = new T.Float32BufferAttribute(new Float32Array(18 * 3), 3);
  g.setAttribute("position", a);
  const indices: number[] = [];
  for (let j = 0; j < 16; j += 2)
    indices.push(j, j + 1, j + 2, j + 1, j + 2, j + 3);
  g.setIndex(indices);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color: 0x9cffe6,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.NormalBlending,
    }),
  );
  m.frustumCulled = false;
  scene.add(m);
  const path = Array.from({ length: 9 }, () => new T.Vector3());
  return { side, m, path, a };
});
let fade = 0,
  interval = 0;
export function footEffects(
  dt: number,
  pos: T.Vector3,
  prev: Point,
  angle: number,
  dash: boolean,
  step: boolean,
  side: number,
) {
  if (step)
    burst(
      pos.x + side * 0.16 * Math.cos(angle),
      pos.z - side * 0.16 * Math.sin(angle),
      angle,
      false,
    );
  if (dash && !wasDash) {
    burst(prev.x, prev.z, angle, true);
    for (const strip of strips)
      for (const v of strip.path) v.set(prev.x, pos.y + 0.47, prev.z);
  }
  if (!dash && wasDash) burst(pos.x, pos.z, angle, true);
  fade = dash ? 1 : Math.max(0, fade - dt * 6);
  interval += dt;
  const sample = interval >= 1 / 75;
  if (sample) interval = 0;
  for (const { m, path, a, side } of strips) {
    m.visible = fade > 0;
    if (!m.visible) continue;
    m.material.opacity = 0.64 * fade;
    if (sample) for (let i = 8; i > 0; i--) path[i].copy(path[i - 1]);
    path[0].set(pos.x, pos.y + 0.55, pos.z);
    path.forEach((v, i) => {
      const w = 1 - i / 8,
        offset = side * (0.3 + 0.16 * w);
      const x = v.x + offset * Math.cos(angle),
        z = v.z - offset * Math.sin(angle);
      a.setXYZ(i * 2, x, v.y - 0.086 * w, z);
      a.setXYZ(i * 2 + 1, x, v.y + 0.086 * w, z);
    });
    a.needsUpdate = true;
  }
  wasDash = dash;
  let visible = 0;
  for (const p of pool) {
    p.age += dt;
    if (p.age >= p.life) continue;
    p.v.y -= 8.4 * dt;
    p.pos.addScaledVector(p.v, dt);
    scratch.position.copy(p.pos);
    scratch.scale.setScalar(p.size * (1 - p.age / p.life));
    scratch.updateMatrix();
    particles.setMatrixAt(visible, scratch.matrix);
    particles.setColorAt(visible++, p.color);
  }
  particles.count = visible;
  particles.instanceMatrix.needsUpdate = true;
  if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
  for (const w of waves) {
    w.age += dt;
    w.ring.visible = w.age < 0.55;
    if (w.ring.visible) {
      w.ring.scale.setScalar(0.11 + w.age * 1.13);
      w.ring.material.opacity = 0.8 * (1 - w.age / 0.55);
    }
  }
}


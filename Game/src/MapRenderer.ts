import { WIDTH, HEIGHT } from "./MapLoader";
import * as T from "three";
import { tile, X, Z, doors } from "./MapLoader";
export const scene = new T.Scene(),
  roofs = new Map<number, T.Group>();
scene.background = new T.Color(0xa4e3ed);
scene.fog = new T.Fog(0xc7e5da, 29, 56);
const cube = new T.BoxGeometry(),
  cone = new T.ConeGeometry(0.5, 1, 8),
  rock = new T.DodecahedronGeometry(0.5),
  wood = 0x80442a;
const mat = new T.MeshStandardMaterial({ flatShading: true });
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Gộp theo hình học, mỗi nhóm dùng chung vật liệu và màu riêng từng phiên bản.
const chunks = new Map<string, Map<T.BufferGeometry, [T.Matrix4, T.Color][]>>();
function add(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  g: T.BufferGeometry = cube,
  rx = 0,
  ry = 0,
) {
  const o = new T.Object3D();
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.set(rx, ry, 0);
  o.updateMatrix();
  const key = Math.floor(x / 18) + ":" + Math.floor(z / 18);
  if (!chunks.has(key)) chunks.set(key, new Map());
  const batches = chunks.get(key)!;
  if (!batches.has(g)) batches.set(g, []);
  batches.get(g)!.push([o.matrix, new T.Color(c)]);
}
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 64;
const ctx = canvas.getContext("2d")!,
  gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, "#15201399");
gradient.addColorStop(1, "#15201300");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 64, 64);
const blob = new T.PlaneGeometry().rotateX(-Math.PI / 2);
function shade(x: number, z: number, w: number, d = w) {
  add(x, 0.016, z, w, 1, d, 0xffffff, blob);
}
const sea = (n: number) => "~rB".includes(tile(n));
add(90, -0.34, 45, 300, 0.3, 200, 0x289fbe);
for (let i = 0; i < WIDTH * HEIGHT; i++) {
  const x = X(i),
    z = Z(i),
    t = tile(i);
  if (sea(i)) {
    if (rnd() < 0.42)
      add(
        x,
        -0.18,
        z + rnd() - 0.5,
        0.12 + rnd() * 0.5,
        0.012,
        0.035,
        0x79e5ee,
      );
    for (const j of [-1, 1, -WIDTH, WIDTH])
      if (!sea(i + j)) {
        const h = Math.abs(j) == 1;
        add(
          x + (h ? j * 0.42 : 0),
          -0.175,
          z + (h ? 0 : (j * 0.42) / WIDTH),
          h ? 0.16 : 1,
          0.01,
          h ? 1 : 0.16,
          0xb7f6e4,
        );
      }
    if (t != "B") continue;
    for (let a = -1; a <= 1; a++)
      add(x + a * 0.333, 0, z, 0.31, 0.1, 1, 0xcd8847);
    const eastEnd = tile(i + 1) !== "B";
    for (const a of [-1, 1]) {
      if (tile(i + a * WIDTH) === "B") continue;
      add(x, 0.32, z + a * 0.46, 1, 0.07, 0.07, wood);
      add(x, 0.17, z + a * 0.46, 1, 0.05, 0.05, wood);
      add(x - 0.42, 0.14, z + a * 0.46, 0.13, 0.7, 0.13, wood);
      if (eastEnd) add(x + 0.42, 0.14, z + a * 0.46, 0.13, 0.7, 0.13, wood);
    }
    continue;
  }
  const color =
    (
      {
        ",": 0xf7d287,
        "=": 0xe6b66c,
        f: 0x975129,
        R: 0xd39a58,
        D: 0xd49c54,
        C: 0xd5ab66,
        K: 0x995a30,
        S: 0xd9a361,
        N: 0xd4ecfa,
        A: 0x554854,
        L: 0xff4914,
      } as Record<string, number>
    )[t] ?? [0x90bf51, 0x94c352, 0x9ac852, 0x99c64f][Math.floor(rnd() * 4)];
  add(x, -0.21, z, 1, 0.42, 1, color);
  if (t === "A") {
    for (let j = 0; j < 3; j++)
      add(
        x + rnd() - 0.5,
        0.01,
        z + rnd() - 0.5,
        0.06 + rnd() * 0.32,
        0.05 + rnd() * 0.11,
        0.18,
        j ? 0x392e3d : 0x806068,
        rock,
        0,
        rnd() * 3,
      );
  }
  if (t === "L") {
    for (let k = 0; k < 3; k++)
      add(
        x + rnd() - 0.5,
        0.015,
        z + rnd() - 0.5,
        0.14 + rnd() * 0.4,
        0.03,
        0.11,
        0xffce25,
        cube,
        0,
        rnd() * 3,
      );
  }
  if ("P.WT=,SN".includes(t)) {
    for (let k = 0; k < 2; k++)
      add(
        x + rnd() - 0.5,
        0.012,
        z + rnd() - 0.5,
        0.045 + rnd() * 0.1,
        0.018,
        0.05,
        t === "N"
          ? 0xa7cadf
          : "=,S".includes(t)
            ? 0xf6da93
            : rnd() < 0.5
              ? 0xcae66c
              : 0x70a63c,
      );
    if (rnd() < 0.16 && !"=,".includes(t))
      for (let k = 0; k < 4; k++)
        add(
          x + rnd() * 0.4,
          0.065,
          z + rnd() * 0.3,
          0.1,
          0.13,
          0.1,
          k ? 0xfffaf1 : 0xffb62c,
          rock,
        );
  }
  if ("TF".includes(t)) {
    shade(x, z, 1.9);
    const h = 1.6 + rnd() * 0.9;
    add(x, 0.4, z, 0.24, 0.85, 0.24, wood);
    if (t == "T")
      for (let k = 0; k < 3; k++)
        add(
          x,
          h * (0.44 + k * 0.2),
          z,
          1.5 - k * 0.29,
          h * 0.55,
          1.5 - k * 0.29,
          [0x176746, 0x228652, 0x50a950][k],
          cone,
          0,
          rnd(),
        );
    else
      for (let k = -1; k <= 1; k++)
        add(
          x + k * 0.32,
          1.4 - Math.abs(k) * 0.12,
          z,
          1,
          1.25,
          1,
          k ? 0x428f32 : 0x72bb32,
          rock,
          0,
          rnd(),
        );
  }
  if ("MQ".includes(t)) {
    shade(x, z, 1.7);
    const h = t == "M" ? 1 + rnd() * 2 : 0.6;
    add(x, h * 0.34, z, 1.48, h, 1.4, 0x798489, rock, 0.2, rnd());
    add(x, h * 0.66, z, 1, h * 0.5, 1, 0xbac1b4, rock, 0.15, rnd());
  }
  if (t == "f")
    for (const a of [-0.26, 0.26]) {
      add(x + a, 0.03, z, 0.32, 0.1, 1, 0x713922);
      for (let j = -1; j <= 1; j++)
        add(x + a, 0.17, z + j * 0.32, 0.27, 0.37, 0.26, 0xe5c638, cone);
    }
  if (t == "Z") {
    add(x, 1, z, 0.58, 2, 0.58, wood);
    add(x, 2, z, 1.2, 0.4, 1.2, 0xc47c39);
  }
  if (t == "K")
    for (let j = 0; j < 8; j++) add(x + j * 0.25, 0, z, 0.23, 0.16, 1, wood);
  if (t == "C" && tile(i - 1) != "C" && tile(i + WIDTH) != "C") {
    shade(x, z, 1.5);
    for (let k = 0; k < 9; k++)
      add(
        x + 0.44 * Math.cos(k * 0.7),
        0.12,
        z + 0.44 * Math.sin(k * 0.7),
        0.27,
        0.26,
        0.27,
        0x666665,
        rock,
      );
    add(x, 0.38, z, 0.72, 0.95, 0.72, 0xff5811, cone);
    add(x, 0.29, z + 0.16, 0.43, 0.66, 0.4, 0xffde27, cone);
    add(x + 1.3, 0.31, z, 0.66, 0.62, 0.66, 0xb5672b);
  }
}
for (const i of doors) {
  const x = X(i),
    z = Z(i) - 2;
  const height = 1.35;
  function wall(
    px: number,
    y: number,
    pz: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    add(px, y * height, pz, w, h * height, d, color);
  }
  shade(x, z, 7, 5);
  for (const a of [-1, 1]) {
    wall(x + 2.43 * a, 0.68, z, 0.14, 1.36, 3, wood);
    wall(x + 1.5 * a, 0.66, z + 1.44, 2, 1.32, 0.12, 0xffcc82);
    for (const j of [0.54, 2.4])
      wall(x + j * a, 0.7, z + 1.51, 0.15, 1.4, 0.16, wood);
    wall(x + 1.49 * a, 0.73, z + 1.53, 0.91, 0.78, 0.11, wood);
    wall(x + 1.49 * a, 0.73, z + 1.6, 0.7, 0.55, 0.05, 0xffda60);
    wall(x + 1.49 * a, 0.73, z + 1.64, 0.08, 0.6, 0.05, wood);
    wall(x + 1.49 * a, 0.16, z + 1.53, 2, 0.23, 0.17, wood);
  }
  wall(x, 0.7, z - 1.44, 5, 1.4, 0.12, wood);
  add(x, 0.09, z + 2, 1, 0.05, 0.68, 0x9b4332);
  const roof = new T.Group();
  roof.position.set(x, 0, z);
  roof.scale.set(
    doors.some((d) => Math.abs(d - i) === 5) ? 1 : 1.16,
    height,
    1.16,
  );
  scene.add(roof);
  roofs.set(i, roof);
  function part(
    dx: number,
    y: number,
    dz: number,
    w: number,
    h: number,
    d: number,
    c: number,
    r = 0,
  ) {
    const m = new T.Mesh(cube, new T.MeshStandardMaterial({ color: c }));
    m.scale.set(w, h, d);
    m.position.set(dx, y, dz);
    m.rotation.x = r;
    m.castShadow = true;
    m.receiveShadow = true;
    roof.add(m);
  }
  const red = i % 2 ? 0xbb4026 : 0x28636c;
  for (const a of [-1, 1])
    part(0, 1.91, a * 0.84, 5.34, 0.19, 2.08, red, a * 0.55);
  for (const a of [-1, 1]) {
    part(0, 1.38, a * 1.75, 5.45, 0.16, 0.15, wood);
    for (const j of [-2.63, 2.63])
      part(j, 1.91, a * 0.84, 0.14, 0.24, 2.13, wood, a * 0.55);
  }
  part(0, 2.49, 0, 5.48, 0.2, 0.22, wood);
  part(-1.65, 2.43, -0.45, 0.54, 1, 0.5, 0x805344);
  part(-1.65, 2.95, -0.45, 0.67, 0.18, 0.64, 0x563934);
}
for (const batches of chunks.values())
  for (const [g, items] of batches) {
    const shadow = g === blob;
    const mesh = new T.InstancedMesh(
      g,
      shadow
        ? new T.MeshBasicMaterial({
            map: new T.CanvasTexture(canvas),
            transparent: true,
            depthWrite: false,
          })
        : mat,
      items.length,
    );
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = mesh.receiveShadow = !shadow;
    scene.add(mesh);
  }
export const sun = new T.DirectionalLight(0xffefcc, 2.35);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -17,
  right: 17,
  top: 17,
  bottom: -17,
  near: 0.1,
  far: 65,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.025;
sun.shadow.bias = -0.00015;
scene.add(sun, sun.target, new T.HemisphereLight(0xfffaff, 0xffddbe, 1.67));

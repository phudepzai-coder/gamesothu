import { motion } from "./Momentum";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Bot } from "./GameState";

// Ghép hình học theo khớp. Các dân làng dùng chung vật liệu và hình học.
const skin = 0xffb57b,
  hair = 0x43231b,
  straw = 0xe8b056,
  boot = 0x653722,
  cloth = 0xffdb99;
const iron = 0x919bac,
  edge = 0x343341,
  light = 0xffb72a;
function template(big: boolean) {
  const root = new T.Group(),
    parts = new Map<T.Group, T.BufferGeometry[]>();
  function joint(name: string, x: number, y: number, z: number) {
    const g = new T.Group();
    g.name = name;
    g.position.set(x, y, z);
    root.add(g);
    return g;
  }
  function part(
    g: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
    shape = "round",
  ) {
    const geo =
      shape === "cone"
        ? new T.ConeGeometry(1, 2, 12)
        : shape === "plate"
          ? new T.CylinderGeometry(1, 1, 2, 14)
          : new T.SphereGeometry(1, 14, 10);
    geo.scale(w, h, d).rotateZ(tilt).translate(x, y, z);
    const rgb = new T.Color(color),
      array = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < array.length; i += 3) rgb.toArray(array, i);
    geo.setAttribute("color", new T.BufferAttribute(array, 3));
    if (!parts.has(g)) parts.set(g, []);
    parts.get(g)!.push(geo);
  }
  const chest = joint("chest", 0, 0.73, 0),
    head = joint("head", 0, 1.27, 0.04);
  part(chest, big ? iron : cloth, 0, 0, 0, big ? 0.48 : 0.31, 0.39, 0.29);
  part(
    chest,
    big ? edge : boot,
    0,
    -0.17,
    0,
    big ? 0.39 : 0.3,
    0.068,
    0.28,
    0,
    "plate",
  );
  part(head, big ? iron : skin, 0, 0, 0, 0.435, 0.43, 0.41);
  if (big) {
    root.scale.setScalar(1.65);
    part(head, iron, 0, 0, 0, 0.438, 0.162, 0.418, 0, "plate");
    part(head, edge, 0, -0.16, 0, 0.423, 0.018, 0.41, 0, "plate");
    part(chest, edge, 0, 0.01, 0.27, 0.207, 0.207, 0.07);
    part(chest, light, 0.246, 0.163, 0.217, 0.018, 0.11, 0.025, 0.48);
    part(chest, light, 0.228, 0.048, 0.253, 0.015, 0.072, 0.024, -0.69);
    part(chest, light, 0, 0.01, 0.32, 0.152, 0.152, 0.06);
    part(chest, 0xfff3ac, 0, 0.04, 0.366, 0.085, 0.085, 0.04);
  } else {
    part(head, hair, 0, 0.14, -0.06, 0.46, 0.36, 0.42);
    for (let j = -2; j <= 2; j++)
      part(
        head,
        hair,
        j * 0.143,
        0.22 - Math.abs(j) * 0.026,
        0.31 - Math.abs(j) * 0.045,
        0.112,
        0.156,
        0.1,
        -0.4,
      );
    part(head, straw, 0, 0.28, 0, 0.64, 0.062, 0.59);
    part(head, 0xfed582, 0, 0.38, 0, 0.45, 0.23, 0.42);
    part(head, 0x935326, 0, 0.35, 0, 0.473, 0.046, 0.446, 0, "plate");
    part(chest, boot, 0, 0, 0.274, 0.038, 0.357, 0.032, -0.7);
    part(chest, straw, -0.34, -0.13, -0.08, 0.18, 0.18, 0.18);
    for (let j = 0; j < 3; j++)
      part(
        chest,
        j === 1 ? 0xff6814 : 0x78aa36,
        -0.41 + j * 0.071,
        0.018,
        -0.09,
        0.066,
        0.09,
        0.065,
      );
    part(head, hair, 0, -0.1, 0.401, 0.064, 0.016, 0.012);
  }
  for (const sign of [-1, 1]) {
    const arm = joint("arm" + sign, sign * (big ? 0.48 : 0.3), 0.91, 0),
      leg = joint("leg" + sign, sign * (big ? 0.244 : 0.15), 0.51, 0);
    part(
      head,
      big ? edge : hair,
      sign * 0.157,
      0.038,
      0.385,
      0.085,
      0.1,
      0.042,
    );
    part(
      head,
      big ? light : 0x321a10,
      sign * 0.157,
      0.04,
      0.418,
      0.063,
      0.078,
      0.025,
    );
    part(head, 0xfffbe1, sign * 0.157 - 0.018, 0.07, 0.44, 0.022, 0.025, 0.012);
    if (big) {
      part(
        head,
        iron,
        sign * 0.385,
        0.29,
        0,
        0.091,
        0.189,
        0.089,
        -sign * 0.52,
        "cone",
      );
      part(arm, edge, sign * 0.062, -0.2, 0, 0.156, 0.304, 0.15);
      part(arm, 0xb8bec5, sign * 0.06, 0.012, 0, 0.228, 0.21, 0.225);
      part(arm, 0x667e39, sign * 0.06, 0.2, 0.016, 0.116, 0.043, 0.11);
      part(
        arm,
        iron,
        sign * 0.126,
        -0.338,
        0.03,
        0.186,
        0.153,
        0.178,
        0,
        "plate",
      );
      part(arm, edge, sign * 0.127, -0.544, 0.058, 0.165, 0.155, 0.153);
    } else {
      part(head, skin, sign * 0.404, -0.043, 0, 0.089, 0.124, 0.09);
      part(
        arm,
        cloth,
        sign * 0.043,
        -0.139,
        0,
        0.12,
        0.213,
        0.124,
        sign * 0.19,
      );
      part(arm, skin, sign * 0.082, -0.327, 0.027, 0.089, 0.113, 0.089);
    }
    const w = big ? 0.175 : 0.124;
    part(leg, big ? edge : 0x485569, 0, -0.163, 0, w, 0.238, w);
    part(leg, big ? iron : boot, 0, -0.321, 0, w, 0.108, w, 0, "plate");
    part(leg, big ? iron : boot, 0, -0.403, 0.052, w * 1.1, 0.11, w * 1.47);
    if (big) part(leg, 0xc1c5c9, 0, -0.21, 0.13, 0.129, 0.124, 0.083);
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: big ? 0.47 : 0.88,
    metalness: big ? 0.25 : 0,
  });
  for (const [g, geos] of parts) {
    const mesh = new T.Mesh(mergeGeometries(geos), mat);
    mesh.castShadow = true;
    g.add(mesh);
  }
  return root;
}
const templates = [template(false), template(true)];
export function makeNpc(b: Bot) {
  const big = b.name === "Iron Golem",
    group = templates[+big].clone();
  const joint = (n: string) => group.getObjectByName(n)!;
  const left = joint("leg-1"),
    right = joint("leg1"),
    arm = joint("arm-1"),
    hand = joint("arm1"),
    head = joint("head"),
    chest = joint("chest");
  let lastX = b.x,
    lastZ = b.z,
    phase = 0,
    run = 0,
    time = 0;
  function animate(now: number, aiming: boolean) {
    const dt = Math.min(0.1, (now - time) / 1000),
      walk = Math.min(0.3, Math.hypot(b.x - lastX, b.z - lastZ));
    lastX = b.x;
    lastZ = b.z;
    time = now;
    run += ((walk > 0.0001 ? 1 : 0) - run) * (1 - Math.exp(-dt * 16));
    phase += walk * (big ? 4.1 : 7.4);
    const stride = Math.sin(phase) * run,
      bob = Math.abs(stride) * 0.056 + Math.sin(now * 0.003 + b.home.x) * 0.012;
    left.rotation.x = 0.58 * stride;
    right.rotation.x = -left.rotation.x;
    left.position.y = 0.51 + Math.max(0, Math.cos(phase)) * run * 0.065;
    right.position.y = 0.51 + Math.max(0, -Math.cos(phase)) * run * 0.065;
    arm.rotation.x = -stride * 0.54 - 0.12;
    hand.rotation.x = aiming ? -1.38 : -0.44 + stride * 0.29;
    head.position.y = 1.27 + bob;
    head.rotation.x = -0.34 + 0.055 * stride;
    chest.position.y = 0.73 + bob;
    const m = motion(b),
      sn = Math.sin(group.rotation.y),
      cs = Math.cos(group.rotation.y);
    group.rotation.x = m.tiltX * sn + m.tiltZ * cs;
    group.rotation.z = -m.tiltX * cs + m.tiltZ * sn;
    chest.rotation.y = stride * 0.1;
    arm.position.y = hand.position.y = 0.91 + bob;
    const delta = b.angle - group.rotation.y;
    group.rotation.y +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 13);
  }
  return { group, hand, animate };
}

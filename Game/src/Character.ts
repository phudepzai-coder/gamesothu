import { buffalo, gorilla, slam, spear } from "./HeroKit";
import bull from "./buffalo.png?inline";
import ape from "./gorilla.png?inline";
import { motion } from "./Momentum";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { state as s } from "./GameState";
import { scene } from "./MapRenderer";
import { footEffects } from "./FootEffects";
import portrait from "./fox.png?inline";
import { hero as config } from "../characters.json";

const card = document.querySelector("aside")!;
card.style.paddingLeft = "86px";
const icon = document.createElement("img");
icon.src = gorilla ? ape : buffalo ? bull : portrait;
icon.style.cssText =
  "position:absolute;left:12px;top:50%;transform:translateY(-50%);width:60px;height:60px;object-fit:cover;object-position:50% 10%;border-radius:14px;border:2px solid #f4c26f;box-shadow:0 2px 6px #250f05aa;background:#592e15";
card.append(icon);
const passive = document.createElement("small");
passive.textContent = gorilla
  ? "Khỉ đột · Nội tại: Da dày (-20% ST)"
  : buffalo
    ? "Trâu · Nội tại: Hưng phấn"
    : config.name +
      " · Nhặt đồ +" +
      Math.round((config.pickupSpeed - 1) * 100) +
      "%";
passive.style.color = "#ffdb84";
card.append(passive);

export const hero = new T.Group();
function joint(parent: T.Group, x: number, y: number, z: number) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const coat = gorilla ? 0x3f4148 : buffalo ? 0x494559 : 0xec7626,
  cream = gorilla ? 0x9f9fa5 : buffalo ? 0xb59879 : 0xffe5ba,
  black = 0x271911,
  brown = gorilla ? 0x282930 : buffalo ? 0x282231 : 0x753c20,
  teal = 0x158570;
const parts = new Map<T.Group, T.BufferGeometry[]>();
function shape(
  parent: T.Group,
  c: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rz = 0,
  rx = 0,
  tip = false,
) {
  const geo = tip
    ? new T.ConeGeometry(1, 2, 12)
    : new T.SphereGeometry(1, 16, 12);
  geo.scale(w, h, d).rotateZ(rz).rotateX(rx).translate(x, y, z);
  const count = geo.attributes.position.count,
    colors = new Float32Array(count * 3),
    color = new T.Color(c);
  for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  if (!parts.has(parent)) parts.set(parent, []);
  parts.get(parent)!.push(geo);
}
const body = joint(hero, 0, 0.46, 0),
  head = joint(body, 0, 0.86, 0.055),
  tail = joint(body, 0, 0.09, -0.2);
shape(body, coat, 0, 0.24, 0, 0.336, 0.453, 0.3);
shape(body, cream, 0, 0.21, 0.142, 0.257, 0.35, 0.19);
if (!buffalo && !gorilla) shape(body, teal, 0, 0.49, 0.045, 0.39, 0.122, 0.372);
if (!buffalo && !gorilla) shape(body, 0x24a48a, 0, 0.36, 0.339, 0.246, 0.154, 0.055, Math.PI, 0, true);
shape(head, coat, 0, 0, 0, 0.57, 0.484, 0.477);
shape(head, cream, 0, -0.174, 0.19, 0.5, 0.228, 0.333);
if (gorilla) {
  // Chỏm lông đỉnh đầu và phần ngực vạm vỡ của Khỉ đột.
  shape(head, coat, 0, 0.45, -0.02, 0.27, 0.22, 0.27, 0, 0, true);
  shape(head, coat, -0.14, 0.38, -0.03, 0.18, 0.14, 0.2, 0.45, 0, true);
  shape(head, coat, 0.14, 0.38, -0.03, 0.18, 0.14, 0.2, -0.45, 0, true);
  shape(body, cream, -0.13, 0.36, 0.22, 0.17, 0.13, 0.11);
  shape(body, cream, 0.13, 0.36, 0.22, 0.17, 0.13, 0.11);
}
const arms: T.Group[] = [],
  legs: T.Group[] = [];
for (const a of [-1, 1]) {
  if (gorilla) {
    shape(head, coat, a * 0.54, 0.01, -0.02, 0.15, 0.16, 0.09);
    shape(head, 0xc79284, a * 0.56, 0.01, 0.04, 0.085, 0.095, 0.05);
    shape(head, black, a * 0.075, -0.13, 0.525, 0.038, 0.028, 0.02);
    shape(body, coat, a * 0.32, 0.43, 0, 0.26, 0.24, 0.25);
  } else if (buffalo) {
    shape(head, coat, a*0.53, 0, 0, 0.23, 0.115, 0.13, a*0.27);
    shape(head, 0xe59579, a*0.56, 0, 0.07, 0.14, 0.064, 0.08, a*0.27);
    shape(head, black, a*0.102, -0.15, 0.523, 0.047, 0.033, 0.02);
    shape(body, coat, a*0.285, 0.41, 0, 0.23, 0.218, 0.23);
    // Sừng cong thu nhỏ dần về đầu nhọn.
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(a*0.31,0.31,0), new T.Vector3(a*0.9,0.24,0),
      new T.Vector3(a*0.79,0.74,0.1));
    const horn = new T.TubeGeometry(path, 20, 0.15, 12, false);
    const vertices = horn.attributes.position;
    const v = new T.Vector3();
    for(let i=0;i<vertices.count;i++) {
      const u = Math.floor(i/13)/20;
      v.fromBufferAttribute(vertices,i).lerp(path.getPointAt(u),u**1.7);
      vertices.setXYZ(i,v.x,v.y,v.z);
    }
    horn.computeVertexNormals();
    head.add(new T.Mesh(horn,new T.MeshStandardMaterial({color:0xd0ad77})));
  } else {
  const ear = joint(head, a * 0.377, 0.36, -0.04);
  ear.rotation.z = -a * 0.41;
  shape(ear, coat, 0, 0, 0, 0.22, 0.34, 0.161, 0, 0, true);
  shape(ear, brown, 0, 0.25, 0, 0.065, 0.103, 0.052, 0, 0, true);
  shape(ear, 0xffbc92, 0, -0.023, 0.076, 0.143, 0.23, 0.092, 0, 0, true);
  shape(head, cream, a * 0.286, -0.158, 0.288, 0.257, 0.123, 0.141, a * 0.2);
  }
  shape(head, black, a * 0.206, 0.048, 0.438, 0.102, 0.139, 0.052);
  shape(head, 0xffffff, a * 0.181, 0.106, 0.486, 0.031, 0.034, 0.014);
  shape(head, brown, a * 0.216, 0.217, 0.39, 0.083, 0.021, 0.021, -a * 0.14);
  shape(head, brown, a * 0.065, -0.206, 0.515, 0.073, 0.012, 0.014, a * 0.24);
  const leg = joint(body, a * 0.166, -0.08, 0);
  legs.push(leg);
  shape(leg, coat, 0, -0.123, 0, 0.136, 0.201, 0.135);
  shape(leg, brown, 0, -0.278, 0.044, 0.142, 0.108, 0.208);
  shape(leg, 0xb47642, 0, -0.218, 0, 0.149, 0.048, 0.14);
  const arm = joint(body, a * 0.282, 0.39, 0);
  arms.push(arm);
  if (gorilla) {
    shape(arm, coat, a * 0.12, -0.17, 0, 0.15, 0.28, 0.15, a * 0.32);
    shape(arm, cream, a * 0.18, -0.37, 0.045, 0.145, 0.145, 0.145);
  } else {
    shape(arm, coat, a * 0.082, -0.145, 0, 0.105, 0.224, 0.106, a * 0.42);
    shape(arm, brown, a * 0.138, -0.325, 0.038, 0.115, 0.127, 0.125);
    shape(arm, 0xb17242, a * 0.138, -0.266, 0.028, 0.128, 0.046, 0.128);
  }
}
export const weaponArm = () => Math.sin(s.angle) > 0 ? 0 : 1;
export const paw = () => arms[weaponArm()];
if (gorilla) {
  body.scale.set(1.16, 1.08, 1.12);
  tail.scale.set(0.14, 0.14, 0.2);
} else if (buffalo) {
  const nose = new T.Mesh(new T.TorusGeometry(0.097,0.022,8,24),new T.MeshStandardMaterial({color:0xffc032}));
  nose.position.set(0,-0.237,0.546);
  head.add(nose);
  body.scale.set(1.1,1.04,1.1);
  tail.scale.set(0.3,0.35,0.8);
} else shape(head, black, 0, -0.127, 0.542, 0.082, 0.055, 0.051);
shape(tail, coat, 0, 0.174, -0.373, 0.25, 0.264, 0.491, 0, 0.45);
shape(tail, cream, 0, 0.426, -0.75, 0.204, 0.319, 0.209, 0, -0.89, true);
// Ghép hình theo khớp để đầu, đuôi và bốn chi cử động độc lập.
const material = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.85,
});
for (const [parent, geos] of parts) {
  const m = new T.Mesh(mergeGeometries(geos), material);
  m.castShadow = true;
  parent.add(m);
}
export const ring = new T.Mesh(
  new T.RingGeometry(0.558, 0.594, 56).rotateX(-Math.PI / 2),
  new T.MeshBasicMaterial({ color: 0x6cffe2 }),
);
hero.add(ring);
ring.position.y = 0.125;
const frenzyAura = buffalo
  ? new T.Mesh(
      new T.RingGeometry(0.62, 0.78, 48).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0xffa629,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    )
  : null;
if (frenzyAura) {
  frenzyAura.position.y = 0.11;
  frenzyAura.visible = false;
  hero.add(frenzyAura);
}
let phase = 0,
  run = 0,
  lean = 0,
  previous = s.pos,
  step = 0;
export function animateFox(dt: number, time: number) {
  const dx = s.pos.x - previous.x,
    dz = s.pos.z - previous.z,
    d = Math.hypot(dx, dz);
  const windup = s.dash && s.dash.elapsed < 0;
  const dash = (!!s.dash && !windup) || !!s.lunge;
  body.rotation.y = s.spin > 0 ? 2*Math.PI*(1-s.spin/spear.duration) : 0;
  const walk = !dash && d < 0.5 && (s.path.length > 0 || d > 0);
  run += ((walk ? 1 : 0) - run) * (1 - Math.exp(-dt * 17));
  lean += ((dash ? 1 : 0) - lean) * (1 - Math.exp(-dt * 25));
  // Chu kỳ chân dựa trên quãng đường, tự chậm lại khi lội nước.
  if (walk) phase += (d * Math.PI) / 0.68;
  const stride = Math.sin(phase) * run;
  const lift = Math.abs(stride) * 0.066;
  const leap =
    gorilla && s.dash && s.dash.elapsed >= 0
      ? 1.75 * Math.sin(Math.PI * Math.min(1, s.dash.elapsed / slam.duration))
      : 0;
  body.position.y =
    (windup ? 0.31 : 0.46) +
    lift +
    lean * 0.095 +
    leap +
    0.009 * Math.sin(time * 3);
  const m = motion(s),
    sn = Math.sin(s.angle),
    cs = Math.cos(s.angle);
  body.rotation.x =
    0.145 * run + 0.55 * lean + m.tiltX * sn + m.tiltZ * cs - 0.28 * m.brake;
  body.rotation.z =
    0.06 * stride - m.tiltX * cs + m.tiltZ * sn + 0.15 * m.brake;

  head.rotation.x = (buffalo && (windup || dash) ? 0.3 : -0.56) - 0.105 * run - 0.32 * lean;
  head.rotation.y = 0.046 * Math.sin(time * 2);
  tail.rotation.y =
    -1.07 +
    0.78 * lean +
    0.25 * run +
    0.42 * m.brake +
    0.16 * Math.sin(time * 3) +
    stride * 0.27;
  tail.rotation.x = 0.12 * Math.sin(time * 4) + lift * 2 - 0.18 * lean;
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1;
    const swing = side * stride;
    legs[i].rotation.x = swing * 0.78 + lean * 0.58;
    legs[i].position.y =
      -0.08 + Math.max(0, side * Math.cos(phase)) * 0.12 * run - lift * 0.6;
    arms[i].rotation.x =
      gorilla && s.dash
        ? -2.2
        : gorilla && s.lunge && i === weaponArm()
          ? -1.55
          : (i === weaponArm() && s.held ? -1.14 - swing * 0.15 : -swing * 0.68) +
            lean * 0.68;
  }
  if (buffalo) {
    const active = s.frenzy > 0;
    const text = active
      ? "HƯNG PHẤN · " + s.frenzy.toFixed(1) + "s · +TỐC & -HỒI CHIÊU"
      : "Trâu · Nội tại: Hưng phấn";
    if (passive.textContent !== text) {
      passive.textContent = text;
      passive.style.color = active ? "#ffbe4f" : "#ffdb84";
    }
    if (frenzyAura) {
      frenzyAura.visible = active;
      if (active) {
        const pulse = 1 + 0.08 * Math.sin(time * 16);
        frenzyAura.scale.setScalar(pulse);
        frenzyAura.material.opacity = 0.52 + 0.28 * Math.sin(time * 12);
      }
    }
  }
  const next = Math.floor(phase / Math.PI);
  footEffects(
    dt,
    hero.position,
    previous,
    s.angle,
    dash,
    walk && step !== next,
    next % 2 ? 1 : -1,
  );
  step = next;
  previous = s.pos;
}

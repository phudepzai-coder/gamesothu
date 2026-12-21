import { grades, art, reach } from "./Quality";
import { enabled as mobile, heldAction } from "./Mobile";
import { dashEnd } from "./Skill";
import { inWater, dist } from "./Pathfinding";
import { foxSlots } from "./GameState";
import { blocked } from "./PickupChannel";
import { id } from "./Pathfinding";
import { equip, itemSprite, updateItems } from "./Items";
import * as T from "three";
import cfg from "../weapons.json";
import { state as s } from "./GameState";
import { scene } from "./MapRenderer";
import { X, Z } from "./MapLoader";

import { cursor } from "./Input";
const defs = cfg.types;
const ui = document.createElement("div");
ui.id = "gear";
ui.innerHTML =
  '<div id="hint"></div><div id="rack">' +
  [..."QWE"]
    .map(
      (k) =>
        '<div class="slot"><kbd>' +
        k +
        '</kbd><svg viewBox="0 0 32 32"><path/></svg><span></span><i></i><em></em></div>',
    )
    .join("") +
  "</div>";
document.body.append(ui);
const debug = document.createElement("div");
debug.id = "combat";
document.body.append(debug);
const hint = ui.querySelector("#hint")!;
const slots = Array.from(ui.querySelectorAll<HTMLElement>(".slot"));
function mesh(g: T.BufferGeometry, color: number, opacity = 1) {
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: T.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  scene.add(m);
  m.visible = false;
  return m;
}
function flat(g: T.BufferGeometry) {
  return g.rotateX(-Math.PI / 2);
}
const circle = flat(new T.RingGeometry(0.45, 0.53, 48));

const items = s.pickups.map(() => ({
  ring: mesh(circle, 0xffffff),
  icon: itemSprite(),
  halo: mesh(flat(new T.CircleGeometry(0.57, 24)), 0xffffff, 0.25),
}));
const progress = mesh(flat(new T.RingGeometry(0.67, 0.77, 100)), 0x61ffcf);
const pellet = new T.SphereGeometry(0.085, 6, 6),
  arrow = new T.BoxGeometry(0.055, 0.055, 0.85),
  bomb = new T.SphereGeometry(0.22, 12, 10);
const boom = flat(new T.RingGeometry(0.88, 1, 48));
const disc = flat(new T.CircleGeometry(1, 32));
const fanAngle = radians(defs.Shotgun.arc);
function radians(deg: number) {
  return (deg * Math.PI) / 180;
}
const fan = mesh(
  flat(
    new T.CircleGeometry(
      defs.Shotgun.range,
      36,
      -Math.PI / 2 - fanAngle / 2,
      fanAngle,
    ),
  ),
  0xffe7ac,
  0.21,
);
// Dùng lại đường ngắm và vòng đích trong suốt thao tác giữ nút.
const guide = mesh(flat(new T.PlaneGeometry(0.085, 1)), 0xbaffff, 0.88);
const endpoint = mesh(flat(new T.RingGeometry(0.94, 1, 64)), 0xbaffff, 0.94);
function preview() {
  const i = heldAction(),
    slot = s.slots[i];
  const wet = inWater(s.pos);
  const ready =
    !wet &&
    mobile &&
    i >= 0 &&
    (i === 3 ? !s.cooldown && !s.dash : slot && !slot.remaining);
  fan.visible = mobile
    ? !!ready && i === 2
    : !wet && s.slots.some((w) => w?.kind === "Shotgun" && !w.remaining);
  guide.visible = endpoint.visible = false;
  if (!ready) return;
  const a = fan.rotation.y;
  const end = i === 3 ? dashEnd(cursor) : undefined;
  const length =
    i === 3
      ? end
        ? dist(s.pos, end)
        : 0
      : i === 1
        ? Math.min(dist(s.pos, cursor), reach("Bomb", slot?.grade))
        : reach(foxSlots[i], slot?.grade);
  if (!length) return;
  const x = Math.sin(a) * length,
    z = Math.cos(a) * length;
  guide.visible = true;
  guide.rotation.y = a;
  guide.scale.z = length;
  guide.position.set(s.pos.x + x / 2, 0.16, s.pos.z + z / 2);
  endpoint.visible = i !== 2;
  endpoint.scale.setScalar(i === 1 ? defs.Bomb.radius : 0.32);
  endpoint.position.set(s.pos.x + x, 0.16, s.pos.z + z);
}
const dummy = mesh(new T.CylinderGeometry(0.31, 0.31, 1.3, 10), 0xe53944);
// Mỗi phần tử trong pool logic có sẵn một mesh và bóng, chỉ đổi hình và vị trí.
const visuals = s.shots.map(() => ({
  body: mesh(pellet, 0xffffff),
  shadow: mesh(disc, 0x201427, 0.42),
}));
export function drawPickups(ctx: CanvasRenderingContext2D) {
  for (const p of s.pickups)
    if (p.active) {
      ctx.fillStyle = p.kind === "Medkit" ? "#67ff94" : grades[p.grade].color;
      ctx.strokeStyle = "#122733";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(p.cell) * 2 + 1, Z(p.cell) * 2 + 1, 2.6, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
}
export function hud(now: number) {
  updateItems();
  const t = s.targets[0];
  dummy.visible = !!t && t.hp > 0;
  if (t) dummy.position.set(t.x, 0.65, t.z);
  const count = s.pickups.filter((p) => p.active).length;
  const timers: string[] = [];
  slots.forEach((el, i) => {
    const w = s.slots[i],
      key = w ? art(w.kind, w.grade) : "-";
    if (el.dataset.kind !== key) {
      el.dataset.kind = key;
      el.style.color = w ? grades[w.grade ?? "gold"].color : "#90aba9";
      const icon = el.querySelector("svg")!;
      icon.style.background =
        "var(--" + art(foxSlots[i], w?.grade) + ") center/contain no-repeat";
      icon.style.opacity = w ? "1" : ".32";
      el.querySelector("span")!.textContent = w
        ? grades[w.grade ?? "gold"].name
        : defs[foxSlots[i]].name;
    }
    const cd = w?.remaining ?? 0;
    el.querySelector("i")!.style.height = w
      ? (cd / defs[w.kind].cooldown) * 100 + "%"
      : "0";
    el.querySelector("em")!.textContent = inWater(s.pos)
      ? "🔒"
      : cd
        ? cd.toFixed(1)
        : "";
    timers.push("QWE"[i] + " " + (w ? cd.toFixed(1) : "–"));
  });
  const nearby = s.pickups.find((p) => p.active && p.cell === id(s.pos));
  const msg =
    nearby && blocked(nearby.kind, nearby.grade)
      ? blocked(nearby.kind, nearby.grade)
      : s.testing
        ? "THỬ · 1 Cung   2 Bom   3 Shotgun   4 Hộp máu   · G Bia   H Nhận đòn   T Thoát"
        : "T · Thử vũ khí";
  const pickup = s.pickups.find((p) => p.active && p.cell === s.collecting);
  const status = pickup
    ? "Đang nhặt " +
      (pickup.kind === "Medkit"
        ? "Hộp máu"
        : defs[pickup.kind].name + " " + grades[pickup.grade].name) +
      " · " +
      Math.floor((s.channel / cfg.channelSeconds) * 100) +
      "%"
    : msg;
  if (hint.textContent !== status) hint.textContent = status;
  debug.textContent =
    "HP " +
    Math.ceil(s.hp) +
    (t ? " · Bia " + Math.ceil(t.hp) : "") +
    " · Đạn " +
    s.shots.filter((p) => p.active && p.kind !== "Explosion").length +
    " · Vật phẩm " +
    count +
    " · villager " +
    s.bots.filter((b) => b.hp > 0).length +
    " · " +
    Math.ceil(s.nextSpawn) +
    "s\n" +
    timers.join("    ") +
    " · H · Hộp máu trong túi " +
    s.medkits +
    "/" +
    cfg.medkitLimit;
  fan.scale.setScalar(reach("Shotgun", s.slots[2]?.grade) / defs.Shotgun.range);
  fan.position.set(s.pos.x, 0.13, s.pos.z);
  fan.rotation.y = Math.atan2(cursor.x - s.pos.x, cursor.z - s.pos.z);
  preview();
  progress.visible = s.collecting >= 0;
  if (progress.visible) {
    progress.position.set(X(s.collecting), 0.16, Z(s.collecting));
    progress.geometry.setDrawRange(
      0,
      6 * Math.floor((100 * s.channel) / cfg.channelSeconds),
    );
  }
  s.pickups.forEach((p, i) => {
    const { icon, ring, halo } = items[i];
    icon.visible = ring.visible = halo.visible = p.active;
    if (!p.active) return;
    const x = X(p.cell),
      z = Z(p.cell);
    for (const m of [ring, halo]) {
      m.material.color.set(
        p.kind === "Medkit" ? "#67ff94" : grades[p.grade].color,
      );
      m.position.set(x, 0.1, z);
    }
    equip(icon, p.kind, 1.05, p.grade);
    icon.position.set(x, 0.72 + 0.08 * Math.sin(now * 0.004), z);
    halo.scale.setScalar(1 + 0.16 * Math.sin(now * 0.005));
  });
  s.shots.forEach((p, i) => {
    const { body: m, shadow } = visuals[i];
    m.visible = p.active;
    shadow.visible = p.active && p.kind === "Bomb";
    if (!p.active) return;
    m.position.set(p.x, 0.65, p.z);
    m.rotation.y = p.angle;
    m.scale.setScalar(1);
    m.material.opacity = 1;
    if (p.kind === "Bomb") {
      m.geometry = bomb;
      m.material.color.setHex(0x251d33);
      m.position.y = 0.25 + p.height;
      shadow.position.set(p.ox + p.range * p.dx, 0.12, p.oz + p.range * p.dz);
      shadow.scale.setScalar((defs.Bomb.radius * p.age) / defs.Bomb.duration);
    } else if (p.kind === "Explosion") {
      const k = p.age / defs.Bomb.effect;
      m.geometry = boom;
      m.material.color.setHex(0xff7722);
      m.scale.setScalar(defs.Bomb.radius * Math.sqrt(k));
      m.position.y = 0.17;
      m.material.opacity = 1 - k;
    } else {
      m.geometry = p.kind === "Bow" ? arrow : pellet;
      m.material.color.setHex(0xffed83);
    }
  });
}

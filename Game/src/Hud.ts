import { bombPosition } from "./CombatFx";
import { grades } from "./Quality";
import {
  bombDistance,
  bombRadius,
  buffalo,
  gorilla,
  kit,
  maxHp,
  playerArt as art,
  playerRange as reach,
  slam,
  weaponName,
  cooldown,
} from "./HeroKit";
import { enabled as mobile, heldAction } from "./Mobile";
import { dashEnd } from "./Skill";
import { inWater, dist } from "./Pathfinding";
import { foxSlots } from "./GameState";
import { blocked } from "./PickupChannel";
import { id } from "./Pathfinding";
import { drawBlast, equip, itemSprite, updateItems } from "./Items";
import * as T from "three";
import cfg from "../weapons.json";
import { state as s } from "./GameState";
import { scene } from "./MapRenderer";
import { X, Z, tile, cell } from "./MapLoader";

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
  '<div class="medkit-slot"><kbd>H</kbd><div class="med-icon"></div><span id="medCount">0/' +
  cfg.medkitLimit +
  "</span></div></div>";
document.body.append(ui);
const debug = document.createElement("div");
debug.id = "combat";
debug.innerHTML =
  '<div class="hud-top"><span class="hud-hp-text"></span><span class="hud-alive"></span></div>' +
  '<div class="hud-bar"><i></i></div>' +
  '<div class="hud-meta"><span class="hud-left"></span><span class="hud-right"></span></div>' +
  '<div class="hud-sub"><span class="hud-timers"></span><span class="hud-spawn"></span></div>';
document.body.append(debug);
const hint = ui.querySelector("#hint")!;
const medCount = ui.querySelector<HTMLElement>("#medCount")!;
const hpText = debug.querySelector<HTMLElement>(".hud-hp-text")!;
const aliveText = debug.querySelector<HTMLElement>(".hud-alive")!;
const hpFill = debug.querySelector<HTMLElement>(".hud-bar i")!;
const metaLeft = debug.querySelector<HTMLElement>(".hud-left")!;
const metaRight = debug.querySelector<HTMLElement>(".hud-right")!;
const subTimers = debug.querySelector<HTMLElement>(".hud-timers")!;
const subSpawn = debug.querySelector<HTMLElement>(".hud-spawn")!;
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
  progress: mesh(flat(new T.RingGeometry(0.54, 0.62, 100)), 0x61ffcf),
  ring: mesh(circle, 0xffffff),
  icon: itemSprite(),
  halo: mesh(flat(new T.CircleGeometry(0.57, 24)), 0xffffff, 0.25),
}));

const disc = flat(new T.CircleGeometry(1, 32));
const fanAngle = radians(kit.arc);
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
        ? bombDistance(dist(s.pos, cursor), slot?.grade)
        : reach(foxSlots[i], slot?.grade);
  if (!length) return;
  if (buffalo && i === 0) {
    endpoint.visible = true;
    endpoint.position.set(s.pos.x, 0.16, s.pos.z);
    endpoint.scale.setScalar(length);
    return;
  }
  const x = Math.sin(a) * length,
    z = Math.cos(a) * length;
  guide.visible = true;
  guide.rotation.y = a;
  guide.scale.z = length;
  guide.position.set(s.pos.x + x / 2, 0.16, s.pos.z + z / 2);
  endpoint.visible = i !== 2;
  endpoint.scale.setScalar(
    i === 1 ? bombRadius(false) : i === 3 && gorilla ? slam.radius : 0.32,
  );
  endpoint.position.set(s.pos.x + x, 0.16, s.pos.z + z);
}
const dummy = mesh(new T.CylinderGeometry(0.31, 0.31, 1.3, 10), 0xe53944);
// Mỗi phần tử trong pool logic có sẵn một mesh và bóng, chỉ đổi hình và vị trí.
const visuals = s.shots.map(() => ({
  body: itemSprite(),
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
  for (const boss of s.bosses) {
    if (boss.hp <= 0) continue;
    const x = boss.x * 2 + 1,
      z = boss.z * 2 + 1;
    ctx.beginPath();
    ctx.moveTo(x, z - 8);
    ctx.lineTo(x + 7, z);
    ctx.lineTo(x, z + 8);
    ctx.lineTo(x - 7, z);
    ctx.closePath();
    ctx.fillStyle = "#ffac32";
    ctx.strokeStyle = "#4b1641";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fill();
  }
}
export function hud(now: number) {
  updateItems(now);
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
      el.style.color = w ? grades[w.grade ?? "gold"].color : "#d6b28a";
      el.style.borderColor = w ? grades[w.grade ?? "gold"].color : "#b57a40";
      const icon = el.querySelector("svg")!;
      icon.style.background =
        "var(--" + art(foxSlots[i], w?.grade) + ") center/contain no-repeat";
      icon.style.opacity = w ? "1" : ".36";
      el.querySelector("span")!.textContent = w
        ? grades[w.grade ?? "gold"].name
        : weaponName(foxSlots[i]);
    }
    const cd = w?.remaining ?? 0;
    el.querySelector("i")!.style.height = w
      ? (cd / cooldown(w.kind)) * 100 + "%"
      : "0";
    el.querySelector("em")!.textContent = inWater(s.pos)
      ? "🔒"
      : cd
        ? cd.toFixed(1)
        : "";
    timers.push("QWE"[i] + " " + (w ? cd.toFixed(1) : "–"));
  });
  medCount.textContent = s.medkits + "/" + cfg.medkitLimit;
  const nearby = s.pickups.find((p) => p.active && p.cell === id(s.pos));
  const msg =
    nearby && blocked(nearby.kind, nearby.grade)
      ? blocked(nearby.kind, nearby.grade)
      : s.testing
        ? "THỬ · 1 " +
          weaponName(foxSlots[0]) +
          "   2 Bom   3 Shotgun   4 Hộp máu   · G Bia   H Nhận đòn   T Thoát"
        : "T · Thử vũ khí";
  const pickup = s.pickups[s.collecting[0]];
  const status =
    s.collecting.length > 1
      ? "Đang nhặt " + s.collecting.length + " vật phẩm"
      : pickup
        ? "Đang nhặt " +
          (pickup.kind === "Medkit"
            ? "Hộp máu"
            : weaponName(pickup.kind) + " " + grades[pickup.grade].name) +
          " · " +
          Math.floor((pickup.progress / cfg.channelSeconds) * 100) +
          "%"
        : msg;
  if (hint.textContent !== status) hint.textContent = status;
  const alive = 1 + s.bots.filter((b) => b.hp > 0).length;
  const fullHp = maxHp();
  hpText.textContent =
    "HP " +
    Math.ceil(s.hp) +
    "/" +
    fullHp +
    (t ? " · Bia " + Math.ceil(t.hp) : "");
  aliveText.textContent = alive + " người sống";
  hpFill.style.width = Math.max(0, Math.min(100, (100 * s.hp) / fullHp)) + "%";
  metaLeft.textContent =
    "Đạn " +
    s.shots.filter((p) => p.active && p.kind !== "Explosion").length +
    " · Vật phẩm " +
    count;
  metaRight.textContent = "Hộp máu " + s.medkits + "/" + cfg.medkitLimit;
  subTimers.textContent = timers.join("  ");
  subSpawn.textContent = "Rơi đồ " + Math.ceil(s.nextSpawn) + "s";
  fan.scale.setScalar(reach("Shotgun", s.slots[2]?.grade) / defs.Shotgun.range);
  fan.position.set(s.pos.x, 0.13, s.pos.z);
  fan.rotation.y = Math.atan2(cursor.x - s.pos.x, cursor.z - s.pos.z);
  preview();
  s.pickups.forEach((p, i) => {
    const { icon, ring, halo, progress } = items[i];
    progress.visible = p.active && p.progress > 0;
    if (progress.visible) {
      progress.position.set(X(p.cell), 0.16, Z(p.cell));
      progress.geometry.setDrawRange(
        0,
        6 * Math.floor((100 * p.progress) / cfg.channelSeconds),
      );
    }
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
    if (p.active && p.kind === "Explosion") {
      shadow.visible = false;
      m.position.set(p.x, 0.66 + p.age * 1.5, p.z);
      m.material.rotation = 0;
      drawBlast(m, p.grade, p.age, p.radius);
      if ("~r".includes(tile(cell(p.x, p.z)))) {
        m.material.opacity *= 0.42;
        m.scale.multiplyScalar(0.72);
      }
      return;
    }
    m.visible = shadow.visible = p.active && p.kind === "Bomb";
    if (!m.visible) return;
    equip(m, "Bomb", 0.72, p.grade);
    const at = bombPosition(p);
    if (at) m.position.copy(at);
    else m.position.set(p.x, 0.25 + p.height, p.z);
    m.material.rotation = -Math.min(p.age, p.travelTime) * 9;
    shadow.position.set(p.ox + p.range * p.dx, 0.12, p.oz + p.range * p.dz);
    shadow.scale.setScalar(p.radius * Math.min(1, p.age / (p.travelTime || 1e-9)));
  });
}

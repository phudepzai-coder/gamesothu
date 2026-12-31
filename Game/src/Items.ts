import spears from "./spears.png?inline";
import blasts from "./blasts.png?inline";
import { charge, heavy, playerArt, spear } from "./HeroKit";
import { grips } from "./CombatFx";
import { pose, bowFrames } from "./WeaponMotion";
import { cursor } from "./Input";
import { heldAction } from "./Mobile";
import { art, type Grade } from "./Quality";
import { hidden } from "./Visibility";
import * as T from "three";
import sheet from "./items.png?inline";
import { scene } from "./MapRenderer";
import { paw, weaponArm } from "./Character";
import { state as s, type Item } from "./GameState";
import { camera } from "./Camera";
import { tile } from "./MapLoader";
import { id } from "./Pathfinding";
import bronze from "./bronze.png?inline";
import silver from "./silver.png?inline";
import gold from "./gold.png?inline";
import ultimate from "./ultimate.png?inline";
const maps: Record<string, T.CanvasTexture> = {};
// Tách vật thể trong từng cột, loại màu nền của bảng minh họa.
function loadEffects(src: string, explosion: boolean) {
  const image = new Image();
  image.onload = () => {
    const grades = ["bronze","silver","gold","ultimate"];
    grades.forEach((grade,i) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 296;
      const ctx = canvas.getContext("2d")!;
      const left = [183,509,838,1161][i]-148;
      ctx.drawImage(image,left,explosion ? 231 : 147,296,296,0,0,296,296);
      const frame = ctx.getImageData(0,0,296,296);
      const pixels = frame.data;
      const bg = pixels.slice(4*126*296,4*126*296+3);
      for (let y=0;y<296;y++) for(let x=0;x<296;x++){
        const j = (y*296+x)*4;
        const diff = Math.max(Math.abs(pixels[j]-bg[0]),Math.abs(pixels[j+1]-bg[1]),Math.abs(pixels[j+2]-bg[2]));
        const mask = explosion ? (148-Math.hypot(x-148,y-148))/26 :
          (Math.abs(x+y-294)<62 && y<286 ? 1 : 0);
        pixels[j+3] = 255 * Math.min(1,mask, (diff- (explosion ? 19 : 16))/(explosion ? 88 : 23));
      }
      ctx.putImageData(frame,0,0);
      const key = (explosion ? "Blast-" : "Spear-")+grade;
      maps[key] = new T.CanvasTexture(canvas);
      maps[key].colorSpace = T.SRGBColorSpace;
      if(!explosion) document.documentElement.style.setProperty("--"+key,"url("+canvas.toDataURL()+")");
    });
  };
  image.src = src;
}
loadEffects(blasts, true);
loadEffects(spears, false);

export function drawBlast(
  sprite: T.Sprite,
  grade: Grade,
  age: number,
  radius = cfg.types.Bomb.radius,
) {
  const tex = maps["Blast-" + grade];
  sprite.visible = !!tex;
  if (!tex) return;
  const t = age / cfg.types.Bomb.effect;
  sprite.material.map = tex;
  sprite.material.opacity = Math.min(1, (1 - t) * 2);
  sprite.scale.setScalar(radius * (0.45 + 1.42 * Math.sqrt(t)));
}
// Tách từng vùng của bộ ảnh khi nạp, dùng chung cho HUD và cảnh 3D.
function loadSheet(src: string, cells: Record<string, number[]>) {
  const atlas = new Image();
  for (const key of Object.keys(cells)) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    maps[key] = new T.CanvasTexture(canvas);
    maps[key].colorSpace = T.SRGBColorSpace;
  }
  atlas.onload = () => {
    for (const [key, [x, y, w, h]] of Object.entries(cells)) {
      const tex = maps[key],
        c = tex.image as HTMLCanvasElement,
        ctx = c.getContext("2d")!;
      const k = 256 / Math.max(w, h);
      ctx.drawImage(
        atlas,
        x,
        y,
        w,
        h,
        (256 - w * k) / 2,
        (256 - h * k) / 2,
        w * k,
        h * k,
      );
      const pixels = ctx.getImageData(0, 0, 256, 256),
        a = pixels.data;
      // Chỉ xóa mảng nền lớn để giữ phần kim loại sáng nằm trong viền Bạc.
      const seen = new Uint8Array(65536),
        queue = new Uint32Array(65536);
      let count = 0;
      function visit(n: number) {
        if (seen[n]) return;
        seen[n] = 1;
        const i = n * 4,
          r = a[i],
          g = a[i + 1],
          b = a[i + 2];
        if (
          !a[i + 3] ||
          (r > 148 && r < 236 && g - r >= 2 && b - g >= -2 && b - r < 38)
        )
          queue[count++] = n;
      }
      for (let n = 0; n < 65536; n++) {
        if (seen[n]) continue;
        count = 0;
        visit(n);
        for (let j = 0; j < count; j++) {
          const p = queue[j];
          if (p % 256) visit(p - 1);
          if (p % 256 < 255) visit(p + 1);
          if (p >= 256) visit(p - 256);
          if (p < 65280) visit(p + 256);
        }
        if (count > 4000 || (key.startsWith("Bow") && count > 750))
          for (let j = 0; j < count; j++) a[queue[j] * 4 + 3] = 0;
      }
      ctx.putImageData(pixels, 0, 0);
      tex.needsUpdate = true;
      if (key.startsWith("Bow-")) bowFrames(c, key.slice(4) as Grade);
      document.documentElement.style.setProperty(
        "--" + key,
        "url(" + c.toDataURL() + ")",
      );
    }
  };
  atlas.src = src;
}
loadSheet(sheet, { Medkit: [1018, 264, 254, 246] });
for (const [grade, src] of Object.entries({ bronze, silver, gold, ultimate })) {
  loadSheet(src, {
    ["Bow-" + grade]: [58, 148, 410, 468],
    ["Bomb-" + grade]: [490, 124, 388, 476],
    ["Shotgun-" + grade]: [880, 160, 414, 448],
  });
}
export function itemSprite(parent: T.Object3D = scene) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: maps[art("Bow")],
      alphaTest: 0.25,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  parent.add(sprite);
  sprite.visible = false;
  return sprite;
}
export function equip(
  sprite: T.Sprite,
  kind: Item,
  size: number,
  grade?: Grade,
  enemy = false,
) {
  sprite.visible = true;
  sprite.material.opacity = 1;
  sprite.material.map = maps[kind === "Medkit" ? kind : (enemy ? art : playerArt)(kind, grade)] ?? maps[art("Bow")];
  sprite.scale.setScalar(size);
}
import { makeNpc } from "./NpcModel";
import villager from "./villager.png?inline";
import golem from "./golem.png?inline";
import cfg from "../weapons.json";
import { reach } from "./Quality";
const portraits = [villager, golem].map((src) =>
  URL.createObjectURL(
    new Blob(
      [Uint8Array.from(atob(src.split(",")[1]), (c) => c.charCodeAt(0))],
      { type: "image/png" },
    ),
  ),
);
const models = [...s.bots, ...s.bosses].map((b) => {
  const boss = s.bosses.find((v) => v === b);
  const { group, hand: arm, animate } = makeNpc(b);
  const weapon = itemSprite(arm);
  grips.set(b, weapon);
  weapon.position.set(boss ? 0.127 : 0.082, boss ? -0.544 : -0.327, boss ? 0.058 : 0.027);
  weapon.material.rotation = -0.65;
  scene.add(group);
  const label = document.createElement("div");
  label.style.cssText =
    "position:fixed;pointer-events:none;font:700 11px 'Segoe UI',Arial,system-ui,sans-serif;color:#fff7e2;text-shadow:0 1px 2px #261005;background:linear-gradient(#6b3a1ef0,#44210ef2);border:1.5px solid #c78b4d;box-shadow:0 2px 6px #1c0b0488;border-radius:8px;padding:3px 7px 4px 25px;transform:translate(-50%,-100%);white-space:nowrap;z-index:1";
  label.hidden = true;
  label.innerHTML =
    '<img alt="" style="position:absolute;left:-4px;top:50%;transform:translateY(-50%);border-radius:50%;width:24px;height:24px;object-fit:cover;object-position:top;border:1.5px solid #f4c26f;background:#4b2611"><span></span><i style="display:block;height:4px;margin-top:2px;background:linear-gradient(90deg,#ff9468,#e54234);border-radius:3px"></i>';
  label.querySelector("img")!.src = portraits[+!!boss];
  if (boss)
    label.style.cssText +=
      ";font-size:12.5px;border:2px solid #ffca57;color:#ffe694;background:linear-gradient(#5c2c18f5,#33160cf7);box-shadow:0 0 10px #ffb32c55,0 3px 8px #1c0a03aa";
  document.body.append(label);
  const bar = label.querySelector("i")!,
    text = label.querySelector("span")!;
  const tell = boss
    ? new T.Mesh(
        new T.PlaneGeometry(0.12, 1).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          color: 0xff5533,
          transparent: true,
          opacity: 0.78,
          depthWrite: false,
        }),
      )
    : null;
  if (tell) {
    tell.visible = false;
    scene.add(tell);
  }
  return { b, boss, group, label, bar, text, weapon, tell, animate };
});
const held = itemSprite(paw()),
  vec = new T.Vector3();
grips.set(s, held);
held.position.set(0.138, -0.325, 0.038);
export function updateItems(now: number) {
  const selected =
    s.slots[heldAction()] ?? s.slots.find((w) => w?.kind === s.held);
  const arm = paw();
  if (held.parent !== arm) arm.add(held);
  held.position.x = weaponArm() ? 0.138 : -0.138;
  held.visible = !!selected;
  held.material.depthTest = false;
  held.renderOrder = 5;
  if (selected) {
    equip(held, selected.kind, selected.kind === "Bomb" ? 0.65 : 1.22, selected.grade);
    if (heavy && selected.kind === "Bow") {
      held.scale.setScalar(s.spin > 0 ? 2.05 : s.lunge ? 1.85 : 1.48);
      held.center.set(0.28, 0.28);
      const angle =
        s.angle + (s.spin > 0 ? 2 * Math.PI * (1 - s.spin / spear.duration) : 0);
      held.material.rotation =
        Math.atan2(-0.82 * Math.cos(angle), Math.sin(angle)) - Math.PI / 4;
    } else pose(
      held,
      s,
      selected.kind,
      selected.grade ?? "gold",
      Math.atan2(cursor.x - s.pos.x, cursor.z - s.pos.z),
    );
  }
  models.forEach(
    ({ b, boss, group, label, bar, text, weapon, tell, animate }) => {
      if (tell) tell.visible = false;
      group.visible =
        b.hp > 0 &&
        Math.abs(b.x - camera.position.x) < 45 &&
        Math.abs(b.z - camera.position.z) < 55 &&
        !hidden(b, b.reveal, s.pos);
      if (!group.visible) {
        label.hidden = true;
        return;
      }
      group.position.set(b.x, tile(id(b)) === "r" ? -0.26 : 0, b.z);
      if (b.airborne && b.airborne > 0) group.position.y += 1.55*Math.sin(Math.PI*b.airborne/charge.lift);
      animate(now, !!boss?.windup);
      equip(weapon, b.weapon, boss ? 0.85 : 0.76, b.grade, true);
      pose(
        weapon,
        b,
        b.weapon,
        b.grade,
        b.angle,
        boss
          ? boss.windup > 0
            ? cfg.boss.windup - boss.windup
            : 0
          : Math.max(0, 0.3 - b.cd),
      );
      if (tell && boss?.windup) {
        const length =
          b.weapon === "Bomb" ? boss.aimDistance : reach(b.weapon, b.grade);
        tell.visible = true;
        tell.scale.z = length;
        tell.rotation.y = b.angle;
        tell.position.set(
          b.x + (Math.sin(b.angle) * length) / 2,
          0.18,
          b.z + (Math.cos(b.angle) * length) / 2,
        );
      }
      vec.set(b.x, boss ? 3.1 : 1.9, b.z).project(camera);
      label.hidden = Math.abs(vec.x) > 1 || Math.abs(vec.y) > 1 || vec.z > 1;
      if (!label.hidden) {
        text.textContent =
          b.name +
          " · " +
          Math.ceil(b.hp) +
          (boss ? " · " + cfg.types[b.weapon].name : "");
        bar.style.width = (100 * b.hp) / (boss ? cfg.boss.hp : 100) + "%";
        bar.style.background = boss?.windup ? "#ffdf56" : "#ff7057";
        label.style.left = (vec.x + 1) * 50 + "%";
        label.style.top = (1 - vec.y) * 50 + "%";
      }
    },
  );
}

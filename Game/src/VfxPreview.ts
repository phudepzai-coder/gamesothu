import { state as s, foxSlots } from "./GameState";
import { grades, type Grade } from "./Quality";
import { tuning } from "./RibbonBatch";
import { use } from "./Weapon";
import { cursor } from "./Input";
import { focus } from "./Camera";
import { nowFx, triggers, resetFx } from "./CombatFx";
import cfg from "../weapons.json";
// Chỉ được import bởi Vite dev khi có ?vfx.
document.getElementById("play")!.click();
s.testing = true;
s.pos = { x: 88, z: 45 };
Object.assign(focus, { x: 91, z: 45 });
s.locked = false;
for (const b of [...s.bots, ...s.bosses]) {
  b.hp = 0;
  b.dropped = true;
}
const clean = document.createElement("style");
clean.textContent =
  "aside,footer,section,#gear,#combat,#back,output{display:none!important}";
document.head.append(clean);
s.pickups.forEach((p) => (p.active = false));
s.nextSpawn = Infinity;
s.path = [];
const ui = document.createElement("div");
ui.id = "vfxLab";
ui.style.cssText =
  "position:fixed;left:12px;top:12px;z-index:60;background:#13162af2;padding:14px;border:1px solid #967acf;border-radius:12px;color:white;font:13px system-ui;display:grid;gap:7px;max-height:85dvh;overflow:auto";
ui.innerHTML =
  '<b>VFX · <span id="rate">FPS</span></b><select id="weapon">' +
  foxSlots
    .map(
      (k, i) => '<option value="' + i + '">' + cfg.types[k].name + "</option>",
    )
    .join("") +
  '</select><select id="grade">' +
  Object.entries(grades)
    .map(([g, d]) => '<option value="' + g + '">' + d.name + "</option>")
    .join("") +
  '</select><select id="speed"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select><button id="attack">Tung chiêu</button><label><input type="checkbox" id="loop"> Lặp lại</label><label><input type="checkbox" id="dummy"> Bia cách 5 ô</label>' +
  ["Độ dài", "Độ sáng", "Hạt"]
    .map(
      (v, i) =>
        "<label>" +
        v +
        ' <input style="width:96px" type="range" min="' +
        (i ? 0 : 0.3) +
        '" max="2" step=".1" value="1"></label>',
    )
    .join("") +
  '<button id="reset">Đặt lại</button>';
document.body.append(ui);
const select = (id: string) => ui.querySelector<HTMLSelectElement>("#" + id)!;
const loop = ui.querySelector<HTMLInputElement>("#loop")!,
  dummy = ui.querySelector<HTMLInputElement>("#dummy")!;
function load() {
  const g = select("grade").value as Grade;
  s.slots = foxSlots.map((kind, order) =>
    order === +select("weapon").value
      ? { kind, order, remaining: 0, grade: g }
      : null,
  );
  s.held = foxSlots[+select("weapon").value];
  triggers.delete(s);
  cursor.x = s.pos.x + 12;
  cursor.z = s.pos.z;
  s.angle = Math.PI / 2;
}
select("weapon").onchange = select("grade").onchange = load;
select("speed").onchange = () => (tuning.speed = +select("speed").value);
const ranges = ui.querySelectorAll<HTMLInputElement>("input[type=range]");
ranges.forEach(
  (el, i) =>
    (el.oninput = () => {
      tuning[(["length", "glow", "particles"] as const)[i]] = +el.value;
    }),
);
let next = 0;
function fire() {
  const i = +select("weapon").value;
  s.slots[i]!.remaining = 0;
  s.targets = dummy.checked ? [{ x: s.pos.x + 5, z: s.pos.z, hp: 100 }] : [];
  use(i, { x: s.pos.x + (dummy.checked ? 5 : 12), z: s.pos.z });
  next = nowFx() + 1.4;
}
ui.querySelector<HTMLButtonElement>("#attack")!.onclick = fire;
ui.querySelector<HTMLButtonElement>("#reset")!.onclick = () => {
  loop.checked = dummy.checked = false;
  ui.querySelectorAll("select").forEach((el) => (el.selectedIndex = 0));
  ranges.forEach((el) => (el.value = "1"));
  Object.assign(tuning, { length: 1, glow: 1, particles: 1, speed: 1 });
  s.targets = [];
  s.shots.forEach((p) => (p.active = false));
  resetFx();
  next = 0;
  load();
};
let last = performance.now(),
  n = 0;
function frame(t: number) {
  n++;
  if (t - last > 500) {
    ui.querySelector("#rate")!.textContent =
      Math.round((n * 1000) / (t - last)) + " FPS";
    n = 0;
    last = t;
  }
  if (loop.checked && nowFx() >= next) fire();
  requestAnimationFrame(frame);
}
load();
requestAnimationFrame(frame);

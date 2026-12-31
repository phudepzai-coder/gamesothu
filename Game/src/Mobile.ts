import { grades } from "./Quality";
import { buffalo, heroSkillName, maxHp, playerArt as art, playerRange as reach, weaponName } from "./HeroKit";
import { foxSlots } from "./GameState";
import { autoScreen, syncOrientation } from "./Screen";
import { state as s } from "./GameState";
import { cursor } from "./Input";
import { dash } from "./Skill";
import { use } from "./Weapon";
import { hidden } from "./Visibility";
import { inWater, clear, dist, type Point } from "./Pathfinding";
import { heal } from "./PickupChannel";


const mobile = document.createElement("div");
mobile.id = "mobile";
mobile.innerHTML = `
<style>
html.touch{width:100%;height:100%;margin:0;padding:0;overflow:hidden;overscroll-behavior:none;touch-action:none}
html.touch body{position:fixed;inset:0;width:100%;height:100%;margin:0;padding:0;overflow:hidden;overscroll-behavior:none;touch-action:none}
.touch,.touch body,.touch body *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-user-drag:none;-webkit-tap-highlight-color:transparent}
.touch input,.touch textarea{-webkit-user-select:text!important;user-select:text!important}
.touch #mobile button *{pointer-events:none}
.touch body>canvas{position:absolute!important;top:0!important;left:0!important;right:auto!important;bottom:auto!important;width:100%!important;height:100%!important}
#mobile{display:none}
.touch #mobile{display:block;position:absolute;inset:0;width:100%;height:100%;z-index:4;pointer-events:none;container-type:size;--u:clamp(42px,min(17.5cqh,8.35cqw),92px);font:700 11px 'Segoe UI',Arial,system-ui,sans-serif;user-select:none}
.touch body>canvas,.touch #mobile,.touch #map{touch-action:none;-webkit-touch-callout:none}
.touch #mobile button,.touch #stick{touch-action:none;pointer-events:auto;position:absolute;border-radius:50%;box-shadow:0 3px 8px #220e0488,inset 0 0 0 2.5px #ffe5a833;box-sizing:border-box;border:2px solid #e6ab61;background:radial-gradient(#7c4624de,#48240fe6);color:#fff7e2;text-shadow:0 1px 3px #281004;font:700 11px 'Segoe UI',Arial,system-ui,sans-serif;padding:0}
.touch #mobile button{width:var(--u);height:var(--u);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
.touch #mobile button:active{border-color:#fff2b8;background:radial-gradient(#9f5d32,#5d3014)}
#stick{bottom:max(6cqh,env(safe-area-inset-bottom));left:max(5cqw,env(safe-area-inset-left));width:calc(2.04 * var(--u));height:calc(2.04 * var(--u));display:grid;place-items:center;opacity:.88}
#stick i{display:block;width:44%;aspect-ratio:1;border-radius:50%;background:radial-gradient(at 40% 20%,#fff0c7,#c98d4b 60%,#6b3b1a);box-shadow:0 3px 6px #220e04aa;border:2px solid #ffe9b3}
 #stick i::before,#stick i::after{position:absolute;top:37%;color:#ffe9b8cc;font-size:14px}#stick{font-size:14px}#stick::before{content:"▲";position:absolute;top:4%;color:#ffe6b0cc}
#stick::after{content:"▼";position:absolute;bottom:4%;color:#ffe6b0cc}

#pad{position:absolute;right:max(3cqw,env(safe-area-inset-right));bottom:max(1.5cqh,env(safe-area-inset-bottom));width:calc(3.45 * var(--u));height:calc(3.25 * var(--u))}
#pad button{transform:translate(50%,50%)}
.touch #mobile #roll{right:26%;bottom:34%;width:calc(1.41 * var(--u));height:calc(1.41 * var(--u));border:3px solid #ffe7a9;background:radial-gradient(#e0852bf0,#6e3412ef 72%);box-shadow:0 0 0 2px #8a4416,0 0 14px #ffb42988,inset 0 0 10px #ffd27888;font-size:clamp(10px,calc(var(--u) * .17),15px);line-height:1.05;white-space:nowrap}
#roll svg{width:calc(.74 * var(--u));height:calc(.6 * var(--u));filter:drop-shadow(0 2px 2px #402010)}
#mobile i.icon{width:calc(var(--u)*.48);height:calc(var(--u)*.48);flex:none;background:center/contain no-repeat;font:normal 20px/1 system-ui}
#pad button[data-slot] span{display:block;max-width:86%;font-size:clamp(8px,calc(var(--u) * .148),11px);line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}
#pad button[data-slot][data-long="1"] span{font-size:clamp(7px,calc(var(--u) * .118),9.5px);letter-spacing:-.25px}
#mobile button em{position:absolute;z-index:2;font:800 clamp(14px,calc(var(--u) * .28),20px) 'Segoe UI',Arial,system-ui,sans-serif;inset:0;border-radius:50%;background:#261005bf;display:grid;place-items:center}
#mobile em:empty{display:none}

#fire0{right:81%;bottom:31%}#fire1{right:55%;bottom:71%}#fire2{right:13%;bottom:83%}
#pad button[data-slot]::before,#heal span{content:attr(data-slot);position:absolute;z-index:3;left:-5%;top:-5%;width:34%;aspect-ratio:1;display:grid;place-items:center;border:1.5px solid #ffebb8;border-radius:50%;background:linear-gradient(#7b4524,#4a240f);color:#ffdf8e;font-size:clamp(11px,3.4dvh,17px)}
.touch #mobile #heal{right:55%;bottom:14%;width:max(42px,calc(.69 * var(--u)));height:max(42px,calc(.69 * var(--u)));border-color:#b8f09c;background:radial-gradient(#5c9c3deb,#2c5c23f0)}
#heal span{width:42%;background:linear-gradient(#c64528,#842314);color:#fff8e6;top:-8%;left:auto;right:-9%}
#mobile #heal i{width:72%;height:72%;position:absolute;top:14%;left:14%}
#pad button[data-kind="-"] i{color:#ffe9c2cc;font-size:26px}
#life{position:absolute;top:max(9px,env(safe-area-inset-top));left:calc(max(5vw,env(safe-area-inset-left)) + var(--u)*1.9);text-align:center;background:linear-gradient(#7d4624ea,#4a240ff0);border:2px solid #dfa057;box-shadow:inset 0 1px 0 #ffdf9e55,0 3px 10px #200c0480;padding:5px 11px;border-radius:14px;min-width:16vw;font-size:11.5px;color:#fff7e2;text-shadow:0 1px 2px #261004}
#life div{margin-top:4px;height:7px;background:#311408;border:1px solid #b37338;border-radius:6px;overflow:hidden}
#life div i{display:block;height:100%;background:linear-gradient(90deg,#ff9968,#e64234)}
#notice{position:absolute;top:31%;left:50%;transform:translateX(-50%);padding:6px 13px;background:linear-gradient(#774120ee,#48230ff2);border:1.5px solid #dfa057;box-shadow:0 3px 10px #200c0488;border-radius:16px;text-align:center;color:#ffdf8c;text-shadow:0 1px 2px #261004}
#notice:empty{display:none}
.touch aside,.touch #gear,.touch #combat,.touch output,.touch footer{display:none}
.touch section{position:absolute;left:max(5vw,env(safe-area-inset-left));top:max(9px,env(safe-area-inset-top));bottom:auto;right:auto;padding:3px;border-radius:50%;overflow:hidden;border:2.5px solid #e2a45a;background:#592d14;box-shadow:0 0 0 2.5px #3d1c0a,0 3px 10px #1f0c0488}
.touch #map{width:clamp(74px,min(29dvh,13vw),145px);aspect-ratio:1;object-fit:cover;border-radius:50%;border:0}
.touch #back{position:absolute;top:max(6px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));left:auto;bottom:auto;transform:none;z-index:6;margin:0;padding:9px 13px;font-size:17px}
#aimDot{position:absolute;width:14px;height:14px;border:2px solid #ffdc75;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 4px #2a1004}
@media(orientation:landscape){.touch #mobile #life{left:calc(max(5vw,env(safe-area-inset-left)) + clamp(74px,min(29dvh,13vw),145px) + 16px)}}
@media(orientation:portrait){.touch #mobile{--u:clamp(42px,12vw,62px)}#stick{left:3vw}#pad{right:3vw;bottom:4dvh}#life{left:50%;transform:translateX(-50%)}}
</style>
<div id="life"><span></span><div><i></i></div></div><div id="notice"></div>
<div id="stick" aria-label="Di chuyển"><i></i></div>
<div id="pad">
<button id="roll" aria-label="Kỹ năng ${heroSkillName.toLowerCase()}"><svg viewBox="0 0 56 44" fill="#ffedb4"><path d="M3 14L24 14L18 21H1ZM8 26H19L14 32H4ZM22 3L53 21L16 42L29 22Z"/></svg>${heroSkillName}<em></em></button>
<button id="heal" aria-label="Hồi máu nhanh"><i class="icon" style="background-image:var(--Medkit)"></i><span></span></button>
${[1, 2, 3].map((n) => '<button data-slot="' + n + '" aria-label="Vũ khí ' + n + '" id="fire' + (n - 1) + '"><i class="icon"></i><span>' + n + "</span><em></em></button>").join("")}
</div><div id="aimDot" hidden></div>`;
document.body.append(mobile);
const el = (id: string) => mobile.querySelector<HTMLElement>("#" + id)!;
const stick = el("stick"),
  knob = stick.firstElementChild as HTMLElement,
  dot = el("aimDot");
let left = -1,
  right = -1,
  action = -1,
  startX = 0,
  startY = 0,
  aim: Point | null = null,
  until = 0;
export let enabled = false;
export function heldAction() {
  return right === -1 ? -1 : action;
}
const coarse = matchMedia("(pointer:coarse)");
function detect(touch = false) {
  const prev = enabled;
  enabled =
    touch ||
    coarse.matches ||
    (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) &&
      navigator.maxTouchPoints > 0);
  document.documentElement.classList.toggle("touch", enabled);
  syncOrientation();
  const menu = document.getElementById("back");
  if (menu) {
    menu.textContent = enabled ? "☰" : "Menu · Esc";
    menu.setAttribute("aria-label", "Menu");
  }
  if (enabled && !prev) {
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("resize"));
  }
}
queueMicrotask(() => {
  detect();
  autoScreen();
});
coarse.addEventListener("change", () => detect());
window.addEventListener(
  "pointerdown",
  (e) => {
    if (!enabled && e.pointerType === "touch") detect(true);
  },
  true,
);
function capture(el: HTMLElement, pointerId: number) {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    // Một số phiên bản iOS Safari từ chối capture khi chạm đa điểm nhanh.
    // Các listener trên window vẫn theo dõi và nhả nút bình thường.
  }
}
function stop() {
  left = -1;
  s.stick.x = s.stick.z = 0;
  knob.style.transform = "";
}
function cancel() {
  right = -1;
  action = -1;
  aim = null;
  dot.hidden = true;
}
export function resetTouch() {
  if (left !== -1) stop();
  if (right !== -1) cancel();
}
window.addEventListener("blur", resetTouch);
window.addEventListener("orientationchange", resetTouch);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetTouch();
});
// Khi không còn ngón nào chạm màn hình, luôn giải phóng cả joystick lẫn nút kỹ năng
// phòng trường hợp iOS Safari làm rơi sự kiện pointerup/lostpointercapture.
function syncEmptyTouches(e: TouchEvent) {
  if (e.touches.length === 0) resetTouch();
}
// Nếu ngón mới chạm là ngón duy nhất trên màn hình (touches.length <= 1),
// mọi trạng thái giữ cũ chắc chắn đã bị rơi sự kiện -> giải phóng trước pointerdown.
function syncSingleTouchStart(e: TouchEvent) {
  if (e.touches.length <= 1) resetTouch();
}
window.addEventListener("touchstart", syncSingleTouchStart, {
  capture: true,
  passive: true,
});
window.addEventListener("touchend", syncEmptyTouches, { passive: true });
window.addEventListener("touchcancel", syncEmptyTouches, { passive: true });

function steer(e: PointerEvent) {
  if (e.pointerId !== left) return;
  const box = stick.getBoundingClientRect(),
    x = e.clientX - box.left - box.width / 2,
    z = e.clientY - box.top - box.height / 2;
  const radius = box.width * 0.34,
    k = Math.max(radius, Math.hypot(x, z));
  s.stick.x = x / k;
  s.stick.z = z / k;
  if (Math.hypot(x, z) < radius * 0.12) s.stick.x = s.stick.z = 0;
  knob.style.transform =
    "translate(" + s.stick.x * radius + "px," + s.stick.z * radius + "px)";
}
stick.onpointerdown = (e) => {
  e.preventDefault();
  if (e.pointerId === right || (left !== -1 && left !== e.pointerId)) return;
  left = e.pointerId;
  capture(stick, left);
  s.path = [];
  steer(e);
};
stick.onlostpointercapture = (e) => {
  if (e.pointerId === left) stop();
};
function say(text: string) {
  until = performance.now() + 1550;
  el("notice").textContent = text;
}
function active() {
  return s.slots.findIndex((w) => w?.kind === s.held);
}
// Chạm nhanh tự ngắm kẻ địch gần nhất. Kéo để chọn hướng và tầm ném.
function target(index: number) {
  const kind = s.slots[index]?.kind;
  let nearest: Point | undefined;
  let range = kind ? reach(kind, s.slots[index]?.grade) : 0;
  if (kind)
    for (const b of [...s.bots, ...s.bosses]) {
      const d = dist(b, s.pos);
      if (
        b.hp > 0 &&
        d <= range &&
        !hidden(b, b.reveal, s.pos) &&
        clear(s.pos, b, true)
      ) {
        nearest = b;
        range = d;
      }
    }
  if (nearest) return nearest;
  const moving = !!(s.stick.x || s.stick.z);
  const a = moving ? Math.atan2(s.stick.x, s.stick.z) : s.angle;
  return { x: s.pos.x + Math.sin(a) * 12, z: s.pos.z + Math.cos(a) * 12 };
}
function aimPoint() {
  return aim ? { x: s.pos.x + aim.x, z: s.pos.z + aim.z } : target(action);
}
function drag(e: PointerEvent) {
  if (e.pointerId !== right) return;
  const dx = e.clientX - startX,
    dz = e.clientY - startY;
  if (Math.hypot(dx, dz) < 9) {
    aim = null;
    dot.hidden = true;
    return;
  }
  const scale = reach("Bomb", s.slots[1]?.grade) / el("roll").offsetWidth;
  aim = { x: dx * scale, z: dz * scale };
  dot.hidden = false;
  dot.style.left = e.clientX + "px";
  dot.style.top = e.clientY + "px";
}
function releaseAction(e: PointerEvent) {
  if (e.pointerId !== right) return;
  drag(e);
  const chosen = action;
  const p = aimPoint();
  cancel();
  if (chosen === 3) dash(p);
  else if (chosen >= 0 && s.slots[chosen]) use(chosen, p);
  else if (chosen >= 0) say("Chưa nhặt " + weaponName(foxSlots[chosen]));
}
for (const [i, key] of ["fire0", "fire1", "fire2", "roll"].entries()) {
  const btn = el(key);
  btn.onpointerdown = (e) => {
    e.preventDefault();
    if (inWater(s.pos)) return;
    if (e.pointerId === left || (right !== -1 && right !== e.pointerId)) return;
    right = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    action = i;
    aim = null;
    dot.hidden = true;
    capture(btn, right);
  };
  btn.onlostpointercapture = (e) => {
    if (e.pointerId === right) cancel();
  };
}
// Theo dõi move/up/cancel trên window để không bao giờ bị kẹt nút khi kéo lệch hoặc mất capture.
window.addEventListener("pointermove", (e) => {
  if (e.pointerId === left) steer(e);
  else if (e.pointerId === right) drag(e);
});
window.addEventListener("pointerup", (e) => {
  if (e.pointerId === left) stop();
  else if (e.pointerId === right) releaseAction(e);
});
window.addEventListener("pointercancel", (e) => {
  if (e.pointerId === left) stop();
  else if (e.pointerId === right) cancel();
});
// Ngón thứ hai vẫn nhận pointerdown khi joystick đang giữ ngón thứ nhất.
// Chỉ dùng click cho bàn phím hoặc công nghệ hỗ trợ, tránh dùng hai hộp.
const healButton = el("heal");
healButton.onpointerdown = (e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  say(heal());
};
healButton.onclick = (e) => {
  if (e.detail === 0) say(heal());
};
export function touchHud() {
  if (!enabled) return;
  const wet = inWater(s.pos);
  if (wet && right !== -1) cancel();
  const p = right === -1 ? target(active()) : aimPoint();
  cursor.x = p.x;
  cursor.z = p.z;
  const life = el("life");
  const frenzy = buffalo && s.frenzy > 0;
  life.querySelector("span")!.textContent =
    Math.ceil(s.hp) +
    " HP · " +
    (1 + s.bots.filter((b) => b.hp > 0).length) +
    " người" +
    (frenzy ? " · Hưng phấn " + s.frenzy.toFixed(1) + "s" : "");
  life.style.borderColor = frenzy ? "#ffca47" : "";
  life.style.boxShadow = frenzy
    ? "0 0 12px #ffae29aa,inset 0 1px 0 #ffe89c88"
    : "";
  life.querySelector("i")!.style.width =
    Math.max(0, Math.min(100, (100 * s.hp) / maxHp())) + "%";
  if (performance.now() >= until)
    el("notice").textContent =
      s.collecting.length > 0
        ? document.getElementById("hint")!.textContent
        : "";
  el("heal").querySelector("span")!.textContent = String(s.medkits);
  el("roll").querySelector("em")!.textContent = wet
    ? "🔒"
    : s.cooldown > 0
      ? String(Math.ceil(s.cooldown))
      : "";
  for (let i = 0; i < 3; i++) {
    const slot = s.slots[i],
      btn = el("fire" + i);
    const icon = btn.querySelector("i")!;
    const key = slot ? art(slot.kind, slot.grade) : "-";
    if (btn.dataset.kind !== key) {
      btn.dataset.kind = key;
      btn.style.borderColor = slot ? grades[slot.grade ?? "gold"].color : "";
      icon.style.backgroundImage =
        "var(--" + art(foxSlots[i], slot?.grade) + ")";
      icon.style.opacity = slot ? "1" : ".32";
      const label = slot
        ? grades[slot.grade ?? "gold"].name
        : weaponName(foxSlots[i]);
      btn.dataset.long = label.length > 7 ? "1" : "0";
      btn.querySelector("span")!.textContent = label;
    }
    btn.querySelector("em")!.textContent = wet
      ? "🔒"
      : slot?.remaining
        ? slot.remaining.toFixed(1)
        : "";
  }
}

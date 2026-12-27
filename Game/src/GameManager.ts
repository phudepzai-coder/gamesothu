import { updateForces } from "./Momentum";
import { buffalo } from "./HeroKit";
import { startFx, endFx } from "./CombatFx";
import { tuning } from "./RibbonBatch";
import { mustRotate } from "./Screen";
import { touchHud, resetTouch } from "./Mobile";
import { inLobby } from "./Lobby";
import { updateBush } from "./Bush";
import { villagers } from "./Villagers";
import { tickSpawner } from "./WeaponSpawner";
import { channel } from "./PickupChannel";
import { advance } from "./Projectiles";
import { hud, drawPickups } from "./Hud";
import { updateAim } from "./Input";
let accumulator = 0;
const step = 1 / 60;
import { WIDTH, HEIGHT } from "./MapLoader";
import { weather } from "./Weather";
import * as T from "three";
import { scene, roofs, sun } from "./MapRenderer";
import { tile, X, Z, home } from "./MapLoader";
import { hero, animateFox } from "./Character";
import { move } from "./Movement";
import { camera, follow } from "./Camera";
import { bind } from "./Input";
import { state as s } from "./GameState";
import { id, dist } from "./Pathfinding";
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(renderer.domElement);
let lastW = 0,
  lastH = 0,
  lastDpr = 0,
  lastVw = 0,
  lastVh = 0;
function syncViewport() {
  const isTouch = document.documentElement.classList.contains("touch");
  if (isTouch && (window.scrollX || window.scrollY)) window.scrollTo(0, 0);
  const vv = window.visualViewport;
  const vw = Math.max(
    1,
    Math.round(isTouch && vv ? vv.width : innerWidth),
  );
  const vh = Math.max(
    1,
    Math.round(isTouch && vv ? vv.height : innerHeight),
  );
  if (vw !== lastVw || vh !== lastVh) {
    lastVw = vw;
    lastVh = vh;
    document.documentElement.style.setProperty("--vw", vw + "px");
    document.documentElement.style.setProperty("--vh", vh + "px");
  }
  const rect = renderer.domElement.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width || vw));
  const height = Math.max(1, Math.round(rect.height || vh));
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  if (width === lastW && height === lastH && dpr === lastDpr) return;
  lastW = width;
  lastH = height;
  lastDpr = dpr;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
}
syncViewport();
new ResizeObserver(syncViewport).observe(renderer.domElement);
window.addEventListener("resize", syncViewport);
window.addEventListener("orientationchange", syncViewport);
document.addEventListener("fullscreenchange", syncViewport);
document.addEventListener("webkitfullscreenchange", syncViewport);
window.visualViewport?.addEventListener("resize", syncViewport);
window.visualViewport?.addEventListener("scroll", syncViewport);
bind(renderer.domElement);
const marker = new T.Mesh(
  new T.RingGeometry(0.29, 0.36, 32),
  new T.MeshBasicMaterial({ color: 0xfffa94 }),
);
marker.rotation.x = -Math.PI / 2;
const line = new T.Line(
  new T.BufferGeometry().setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array((WIDTH * HEIGHT + 1) * 3), 3),
  ),
  new T.LineDashedMaterial({ color: 0xfff7ba, dashSize: 0.16, gapSize: 0.11 }),
);
line.geometry.setAttribute(
  "lineDistance",
  new T.BufferAttribute(new Float32Array(WIDTH * HEIGHT + 1), 1),
);
line.frustumCulled = false;
scene.add(hero, marker, line);
const map = document
  .querySelector<HTMLCanvasElement>("#map")!
  .getContext("2d")!;
for (let i = 0; i < WIDTH * HEIGHT; i++) {
  const t = tile(i);
  map.fillStyle =
    (
      {
        G: "#2d8954",
        S: "#d9a361",
        N: "#e4f4ff",
        L: "#ff5312",
        A: "#554854",
        Z: "#57342a",
      } as Record<string, string>
    )[t] ??
    ("~r".includes(t)
      ? "#256683"
      : "TF".includes(t)
        ? "#326942"
        : t == "R"
          ? "#bd5538"
          : t == "M"
            ? "#92959c"
            : ",=B".includes(t)
              ? "#f4cf8b"
              : "#9bbd5e");
  map.fillRect(X(i) * 2, Z(i) * 2, 2, 2);
}
// Bản đồ chỉ hiển thị thông tin, chặn thao tác xuyên xuống sân chơi.
map.canvas.oncontextmenu = (event) => event.preventDefault();
map.canvas.onwheel = (event) => event.preventDefault();
const base = map.getImageData(0, 0, 360, 180);
const badge = document.querySelector<HTMLElement>("#dash")!;
let lastFrame = performance.now();
let last = performance.now(),
  since = last,
  frames = 0;
function frame(now: number) {
  syncViewport();
  if (inLobby || mustRotate()) {
    resetTouch();
    lastFrame = last = since = now;
    frames = 0;
    requestAnimationFrame(frame);
    return;
  }
  const dt = Math.max(0, Math.min(0.06, (now - last) / 1000)) * tuning.speed;
  last = now;
  // Mô phỏng cố định, độc lập tốc độ vẽ.
  accumulator +=
    Math.max(0, Math.min(0.5, (now - lastFrame) / 1000)) * tuning.speed;
  lastFrame = now;
  while (accumulator >= step) {
    move(step);
    tickSpawner(step);
    for (const slot of s.slots)
      if (slot)
        slot.remaining =
          slot.remaining <= step + 1e-8 ? 0 : slot.remaining - step;

    advance(step);
    villagers(step);
    updateForces(step);
    channel(step);
    accumulator -= step;
  }
  follow();
  const { x, z } = s.pos,
    n = id(s.pos);
  hero.position.set(x, tile(n) === "r" ? -0.27 : tile(n) === "B" ? 0.06 : 0, z);
  hero.rotation.y = s.angle;
  const skillName = buffalo ? "HÚC" : "LƯỚT";
  const label =
    tile(n) === "r"
      ? "DƯỚI NƯỚC · KHÓA VŨ KHÍ & " + skillName
      : s.cooldown > 0
        ?  "R · " + skillName + " · " + Math.ceil(s.cooldown) + "s"
        : "R · " + skillName + " · SẴN SÀNG";
  if (badge.textContent !== label) {
    badge.textContent = label;
    badge.style.color =
      tile(n) === "r" || s.cooldown > 0 ? "#ffc878" : "#9dff9d";
  }
  animateFox(dt, now / 1000);
  sun.position.set(x - 9, 18, z + 6);
  sun.target.position.set(x, 0, z);
  roofs.forEach((roof, d) => (roof.visible = home.get(n) !== d && n !== d));
  const end = s.path.at(-1);
  marker.visible = line.visible = !!end;
  if (end) {
    marker.position.set(end.x, 0.14, end.z);
    const attr = line.geometry.attributes.position;
    [s.pos, ...s.path].forEach((p, i) => attr.setXYZ(i, p.x, 0.12, p.z));
    attr.needsUpdate = true;
    line.geometry.setDrawRange(0, s.path.length + 1);
    const lengths = line.geometry.attributes.lineDistance;
    let total = 0;
    s.path.forEach((p, i) => {
      total += dist(p, s.path[i - 1] ?? s.pos);
      lengths.setX(i + 1, total);
    });
    lengths.needsUpdate = true;
  }
  const storm = weather(dt);
  updateAim();
  updateBush();
  touchHud();
  startFx(accumulator);
  hud(now);
  endFx();
  renderer.render(scene, camera);
  if (document.documentElement.classList.contains("touch"))
    map.canvas.style.objectPosition = (x / WIDTH) * 100 + "% center";
  map.putImageData(base, 0, 0);
  drawPickups(map);
  if (storm) {
    map.beginPath();
    map.arc(storm.x * 2, storm.z * 2, 6, 0, 7);
    map.strokeStyle = "#cb8aff";
    map.lineWidth = 3;
    map.stroke();
  }
  map.strokeStyle = "#132a31";
  map.beginPath();
  map.arc(2 * x + 1, 2 * z + 1, 7, 0, 7);
  map.fillStyle = "white";
  map.fill();
  map.lineWidth = 3;
  map.stroke();
  frames++;
  if (now - since >= 500) {
    const stats = renderer.info.render;
    const length = s.path.reduce(
      (v, p, i) => v + dist(p, s.path[i - 1] ?? s.pos),
      0,
    );
    document.querySelector("output")!.textContent =
      Math.round((frames * 1000) / (now - since)) +
      " FPS · " +
      stats.calls +
      " calls · " +
      stats.triangles +
      " △ · " +
      length.toFixed(1) +
      " ô";
    frames = 0;
    since = now;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (import.meta.env.DEV && new URLSearchParams(location.search).has("vfx"))
  void import("./VfxPreview");

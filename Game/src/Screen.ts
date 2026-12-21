import fox from "./fox.png?inline";

// Hộp thoại nằm trên cả cửa hàng và các menu, chặn tương tác khi xoay dọc.
const prompt = document.createElement("dialog");
prompt.id = "rotateDevice";
prompt.setAttribute("aria-labelledby", "rotateTitle");
prompt.innerHTML = `
<style>
#rotateDevice{margin:auto;box-sizing:border-box;border:0;background:transparent;color:#fff8e5;text-align:center;width:min(94vw,420px);max-height:95dvh;padding:20px;font:16px/1.55 system-ui;outline:0}
#rotateDevice::backdrop{background:radial-gradient(ellipse at 50% 42%,#285650,#0b2328 76%)}
#rotateDevice img{width:min(26vw,110px);aspect-ratio:1;object-fit:cover;object-position:center 8%;border:3px solid #eab862;border-radius:50%;box-shadow:0 6px 22px #05191b80}
#rotateDevice h2{font:bold clamp(22px,6vw,30px) Georgia;margin:16px 0 8px;color:#ffdf9f}
#rotateDevice p{margin:0 auto;max-width:270px;color:#c7e2db}
#rotateDevice svg{display:block;margin:24px auto 0;width:96px;color:#86eed0}
#rotateDevice rect{transform-origin:center;animation:turn-phone 2.8s ease-in-out infinite}
@keyframes turn-phone{0%,12%{transform:rotate(0)}55%,85%{transform:rotate(-90deg)}100%{transform:rotate(0)}}
@media(prefers-reduced-motion:reduce){#rotateDevice rect{animation:none;transform:rotate(-90deg)}}
</style>
<img alt="Cáo">
<h2 id="rotateTitle">Xoay ngang để chơi</h2>
<p>Đặt điện thoại nằm ngang. Nếu màn hình chưa xoay, hãy bật tự động xoay trên thiết bị.</p>
<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="31" y="16" width="38" height="68" rx="7"/><path d="M92 48Q90 14 56 7M63 2L56 7L62 14M8 52Q10 86 44 93M37 98L44 93L38 86"/></svg>`;
prompt.querySelector("img")!.src = fox;
prompt.oncancel = (e) => e.preventDefault();
document.body.append(prompt);
// Chặn menu chọn chữ của Safari khi giữ hoặc kéo qua nhiều nút.
for (const event of ["contextmenu", "selectstart", "dragstart"]) {
  document.addEventListener(
    event,
    (e) => {
      if (
        document.documentElement.classList.contains("touch") &&
        !(
          e.target instanceof Element &&
          e.target.closest("input,textarea,[contenteditable=true]")
        )
      )
        e.preventDefault();
    },
    true,
  );
}
const portrait = matchMedia("(orientation: portrait)");
export function syncOrientation() {
  const block =
    document.documentElement.classList.contains("touch") && portrait.matches;
  if (block && !prompt.open) prompt.showModal();
  if (!block && prompt.open) prompt.close();
}
export const mustRotate = () => prompt.open;
portrait.addEventListener("change", syncOrientation);
window.addEventListener("resize", syncOrientation);
window.addEventListener(
  "keydown",
  (e) => {
    if (prompt.open) {
      e.stopImmediatePropagation();
      if (e.key !== "Escape") e.preventDefault();
    }
  },
  true,
);

// Trình duyệt yêu cầu thao tác trực tiếp. Tôn trọng khi người chơi tự thoát toàn màn hình.
const standalone = () =>
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone;
export function isAppleBrowser() {
  return (
    !standalone() &&
    (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))
  );
}
const doc = document as Document & { webkitFullscreenElement?: Element };
const root = document.documentElement as HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};
const active = () =>
  !!(document.fullscreenElement || doc.webkitFullscreenElement);
let entered = false,
  pending = false;
const touch = () => document.documentElement.classList.contains("touch");
async function landscape() {
  if (!touch()) return;
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (mode: "landscape") => Promise<void>;
    };
    await orientation?.lock?.("landscape");
  } catch {
    syncOrientation();
  }
}
function changed() {
  if (active()) {
    entered = true;
    void landscape();
  } else if (entered && touch()) screen.orientation?.unlock?.();
}
document.addEventListener("fullscreenchange", changed);
document.addEventListener("webkitfullscreenchange", changed);
export async function enterFullscreen() {
  if (entered || pending) return;
  if (standalone() || active()) {
    void landscape();
    return;
  }
  pending = true;
  try {
    if (document.fullscreenEnabled && root.requestFullscreen)
      await root.requestFullscreen({ navigationUI: "hide" });
    else await root.webkitRequestFullscreen?.();
    if (active() && !entered) changed();
  } catch {
    // Nếu lần đầu bị từ chối, thử lại khi người chơi chạm lần sau.
  } finally {
    pending = false;
  }
}
export function autoScreen() {
  if (!touch()) return;
  if (!standalone() && !active()) void landscape();
  void enterFullscreen();
}
function onGesture(e: Event) {
  if (e.isTrusted && document.documentElement.classList.contains("touch"))
    void enterFullscreen();
}
window.addEventListener("click", onGesture, true);
window.addEventListener("touchend", onGesture, {
  capture: true,
  passive: true,
});

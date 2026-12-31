import bull from "./buffalo.png?inline";
import ape from "./gorilla.png?inline";
import { buffalo, gorilla, heroId } from "./HeroKit";
import clip from "./fox-idle.mp4?inline";

export function keyOutCreamBg(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  w = 864,
  h = 1152,
) {
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0, w, h);
  const frame = ctx.getImageData(0, 0, w, h);
  const pixels = frame.data;
  // Lọc phông màu kem, giữ chi tiết nhân vật và bệ gỗ.
  for (let i = 0; i < pixels.length; i += 4) {
    const y = Math.floor(i / (4 * w));
    const threshold = y > 900 ? 145 : 183;
    if (y < 90 || y > 1077) {
      pixels[i + 3] = 0;
    } else if (
      pixels[i] > 181 &&
      pixels[i + 1] > 164 &&
      pixels[i] - pixels[i + 2] < 54
    ) {
      pixels[i + 3] = Math.max(
        0,
        Math.min(255, (threshold + 18 - pixels[i + 2]) * 14),
      );
    }
  }
  ctx.putImageData(frame, 0, 0);
}

// Tách nền trung tính của clip ngay khi giải mã, giữ nguyên chuyển động gốc.
export function mountFox(cabin: HTMLElement) {
  if (buffalo || gorilla) {
    const src = gorilla ? ape : bull;
    const portrait = document.createElement("canvas");
    portrait.width = 864;
    portrait.height = 1152;
    portrait.style.cssText =
      "position:absolute;pointer-events:none;left:37%;top:6%;transform:translateX(-50%);height:86%";
    const charIcon = document.createElement("canvas");
    charIcon.width = charIcon.height = 180;
    charIcon.style.cssText =
      "position:absolute;top:60%;left:5.75%;width:7.2%;height:11.2%;border-radius:18%;border:.16cqw solid #f0bd6e;box-shadow:inset 0 .12cqw .2cqw #ffdf9e55,0 .16cqw .35cqw #34160799;background:radial-gradient(#b57644,#7d4724);pointer-events:none";
    const image = new Image();
    image.onload = () => {
      keyOutCreamBg(portrait, image, 864, 1152);
      charIcon
        .getContext("2d")!
        .drawImage(portrait, 150, 125, 560, 560, 0, 0, 180, 180);
    };
    image.src = src;
    cabin.prepend(portrait);
    const avatar = new Image();
    avatar.src = src;
    avatar.style.cssText =
      "position:absolute;top:5.3%;left:3.25%;width:5.55%;height:10%;border-radius:14%;object-fit:cover;object-position:50% 23%;pointer-events:none";
    cabin.querySelector("#west")!.append(avatar, charIcon);
    return () => {};
  }
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = clip;
  const shadow = document.createElement("div");
  shadow.style.cssText =
    "position:absolute;pointer-events:none;left:27%;top:83.1%;width:17%;height:5.8%;background:radial-gradient(ellipse,#36160394,transparent 70%)";
  const layer = document.createElement("canvas");
  layer.style.cssText =
    "position:absolute;left:37.5%;transform:translateX(-50%);top:19%;width:calc(var(--base) * .24);pointer-events:none;filter:drop-shadow(1px 3px 2px #461f1022)";
  cabin.prepend(shadow, layer);
  layer.className = "foxDance";
  shadow.className = "foxShadow";
  // Dùng chung bộ giải mã và khung hình cho sảnh và trang thông tin.
  new MutationObserver(sync).observe(cabin.parentElement!, {
    subtree: true,
    attributes: true,
    attributeFilter: ["hidden", "data-motion", "data-hero"],
  });
  const w = (layer.width = 360),
    h = (layer.height = 640);
  const ctx = layer.getContext("2d", { willReadFrequently: true })!;
  const stack = new Int32Array(w * h);
  function draw() {
    if (video.readyState < 2) return;
    ctx.drawImage(video, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h),
      a = pixels.data;
    let size = 0;
    // Chỉ xóa vùng nền thông với biên khung hình để giữ đốm sáng trong mắt.
    function visit(i: number) {
      const j = i * 4;
      if (a[j + 3] !== 255) return;
      const r = a[j],
        g = a[j + 1],
        b = a[j + 2];
      if (
        r < 116 ||
        g < 115 ||
        b < 110 ||
        r - b > 18 ||
        g - b > 14 ||
        g - r > 24
      )
        return;
      a[j + 3] = 0;
      stack[size++] = i;
    }
    for (let i = 0; i < w * h; i += w) {
      visit(i);
      visit(i + w - 1);
    }
    while (size) {
      const i = stack[--size];
      if (i % w) visit(i - 1);
      if (i % w < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < w * (h - 1)) visit(i + w);
    }
    let bottom = 0;
    for (let i = w; i < w * (h - 1); i++) {
      const j = i * 4 + 3;
      if (!a[j]) continue;
      if (!a[j - 4] || !a[j + 4] || !a[j - w * 4] || !a[j + w * 4]) a[j] = 55;
      if (i % w > 65 && i % w < 285) bottom = i;
    }
    const air = Math.max(0, Math.min(1, (570 - Math.floor(bottom / w)) / 70));
    shadow.style.transform = "scale(" + (1 - 0.18 * air) + ")";
    shadow.style.opacity = String(1 - 0.45 * air);
    ctx.putImageData(pixels, 0, 0);
  }
  function frame() {
    draw();
    video.requestVideoFrameCallback(frame);
  }
  if ("requestVideoFrameCallback" in video)
    video.requestVideoFrameCallback(frame);
  else {
    const fallback = video as HTMLVideoElement;
    fallback.ontimeupdate = draw;
  }
  video.addEventListener("loadeddata", draw);
  function sync() {
    const info = document.getElementById("foxDetail");
    const host =
      info && !info.hidden && info.dataset.hero === "fox" && heroId === "fox"
        ? info
        : cabin;
    if (layer.parentElement !== host) host.prepend(shadow, layer);
    if (document.hidden || host.closest("[hidden],[data-motion=off]"))
      video.pause();
    else
      video.play().catch(() => {
        video.onloadeddata = draw;
      });
  }
  document.addEventListener("visibilitychange", sync);
  sync();
  return sync;
}

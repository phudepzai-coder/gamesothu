import clip from "./fox-idle.mp4?inline";

// Tách nền trung tính của clip ngay khi giải mã, giữ nguyên chuyển động gốc.
export function mountFox(cabin: HTMLElement) {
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
    if (document.hidden || cabin.closest("[hidden],[data-motion=off]"))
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

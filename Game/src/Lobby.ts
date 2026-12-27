import { restore, dailyShards, fmt, required } from "./Progress";
import { isAppleBrowser, enterFullscreen, mustRotate } from "./Screen";
import { mountStore } from "./Store";
import wallet from "./wallet.png?inline";
import { buffalo } from "./HeroKit";
import { mountFox } from "./LobbyFox";
import { mountModes } from "./Modes";
import artwork from "./cabin.png?inline";
import { state } from "./GameState";
import { ring } from "./Character";
import { mountRoster } from "./Roster";

export let inLobby = true;
let started = false;
const root = document.createElement("div");
root.id = "lobby";
const url = URL.createObjectURL(
  new Blob(
    [Uint8Array.from(atob(artwork.split(",")[1]), (c) => c.charCodeAt(0))],
    { type: "image/png" },
  ),
);
root.style.setProperty("--art", "url(" + url + ")");
root.innerHTML = `
<style>
#lobby{position:fixed;z-index:100;left:0;top:0;width:var(--vw,100vw);height:var(--vh,100dvh);overflow:hidden;display:grid;grid-template:100% / 100%;place-items:center;background:radial-gradient(ellipse at center,#64361b,#34190a);isolation:isolate;font-family:"Segoe UI",Arial,sans-serif;--base:min(var(--vw,100vw),calc(var(--vh,100dvh) * 1.777778))}
#lobby[hidden],#back[hidden]{display:none}
#lobby :is(#store,#roster,#foxDetail,#upgradeTree){width:min(100%,calc(var(--vh,100dvh) * 1.777778));height:min(100%,calc(var(--vw,100vw) * .5625));aspect-ratio:16/9;transform:none}
#cabin{width:100%;height:100%;position:relative;container-type:inline-size;isolation:isolate;--edge:calc(var(--base) / 4);--left:max(0px,calc(env(safe-area-inset-left) - var(--base)*.02));--right:max(0px,calc(env(safe-area-inset-right) - var(--base)*.02))}
#room{position:absolute;inset:0 var(--right) 0 var(--left);pointer-events:none;z-index:-1}
#room::before,#room::after,#room div{content:"";position:absolute;top:0;height:100%;width:var(--edge);background:var(--art) left center/400% 100% no-repeat}
#room::after{right:0;background-position:right center}
#room::before{left:0}
#room div{left:var(--edge);right:var(--edge);width:auto;background-position:center;background-size:200% 100%}
#cabin::before,#cabin::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--left);background:var(--art) left center/5000% 100%;z-index:-2}
#cabin::after{left:auto;right:0;width:var(--right);background-position:right center}
#west,#east{position:absolute;top:0;height:100%;width:var(--base);container-type:inline-size;pointer-events:none}
#west{left:var(--left)}
#east{right:var(--right)}
#west button,#east button{pointer-events:auto}
#cabin #play{bottom:2.3%!important;left:calc(50% - (100% - var(--edge)*2 - var(--left) - var(--right))*.227 + (var(--left) - var(--right))*.5)!important;width:calc((100% - var(--edge)*2 - var(--left) - var(--right))*.454)!important;height:10.5%!important;font-size:min(2.05cqw,4dvh)!important}
#cabin #mode{left:31%;width:38%;font-size:min(2.65cqw,5.4dvh)}
#cabin button,#back,#panel button{font-family:inherit;cursor:pointer}
#cabin button{position:absolute;padding:0;border:0;color:white;background:transparent;border-radius:1cqw;transition:box-shadow .18s,filter .18s}
#cabin button:hover,#cabin button:focus-visible{box-shadow:0 0 1.6cqw #ffdf75,inset 0 0 1cqw #ffef9e88;outline:2px solid #ffdf88}
#cabin button:active{background-color:#fff4}
#cabin #play{left:39%;bottom:3%;width:22%;height:9.2%;border:.23cqw solid #5a4512;border-radius:1.25cqw;background:linear-gradient(#ffcb53,#f68b20 73%,#da6416);color:white;font:bold 2.05cqw Arial;box-shadow:inset 0 0 0 .27cqw #ffed87,0 0 1.4cqw #afff4d;text-shadow:0 .16cqw .22cqw #843b10;animation:ready 2.4s ease-in-out infinite}
#cabin #play:hover{filter:brightness(1.15);transform:translateY(-2px)}
@keyframes ready{50%{box-shadow:inset 0 0 0 .27cqw #ffe790,0 0 2cqw #cdff81}}
#mode,#profileTag{position:absolute;text-align:center;font:bold 1.42cqw/1 Arial;color:#fff5d9;text-shadow:0 .12cqw .16cqw #4b210e;background:linear-gradient(#794323,#532910);box-shadow:0 .16cqw .3cqw #32190d77;border:.12cqw solid #d29d61;border-radius:2cqw;padding:.53cqw 0}
#mode{top:3.9%;width:30%;left:35%;height:13%;box-sizing:border-box;display:grid;place-items:center;letter-spacing:.08cqw;font:900 2.65cqw Georgia;color:#ffde91;border-radius:1.4cqw;border:.28cqw solid #d89852;background:linear-gradient(#854922,#653416 55%,#52290f);box-shadow:inset 0 0 0 .16cqw #49220e,inset 0 0 0 .3cqw #e4a365,0 .45cqw .58cqw #30130699;text-shadow:0 .17cqw .1cqw #2e1306}#mode::before,#mode::after{content:"◆";position:absolute;font-size:1cqw;top:38%;left:4%}#mode::after{left:auto;right:4%}

#profileTag{top:15.7%;left:9%;width:13%;font-size:1.15cqw;letter-spacing:.1cqw;pointer-events:none}
#profileLevel{position:absolute;left:9.6%;top:9.7%;width:13.2%;height:4.1%;display:flex;align-items:center;gap:.45cqw;padding:0 .35cqw;box-sizing:border-box;border-radius:.45cqw;background:linear-gradient(#945b34,#774423);pointer-events:none}
#profileLevel b{font:900 1.25cqw/1 "Segoe UI",Arial,sans-serif;color:#ffde87;text-shadow:0 .12cqw .16cqw #3d1a08;white-space:nowrap}
#profileLevel i{flex:1;height:48%;border-radius:1cqw;background:#472410;border:.1cqw solid #361909;overflow:hidden;box-shadow:inset 0 .1cqw .2cqw #1e0b03}
#profileLevel i span{display:block;height:100%;background:linear-gradient(#98e55a,#42982e);border-radius:1cqw}
#balance{position:absolute;right:2.25%;top:5.25%;width:30.5%;display:flex;justify-content:space-between;align-items:center;height:5.2cqw}
#balance .wallet{width:36%;height:3.55cqw;box-sizing:border-box;position:relative;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(#92542d,#69391e);border:.19cqw solid #ac7042;border-radius:1cqw;box-shadow:inset 0 .15cqw #db9b61,0 .24cqw .45cqw #341704bb,0 0 0 .13cqw #502a13}
#balance .wallet span{flex:1;text-align:center;font:bold 1.58cqw Arial;text-shadow:0 .16cqw .19cqw #361605;color:#fff8e6}
#balance .wallet i{width:3.4cqw;height:3.4cqw;flex:none;margin-left:-.7cqw;background-image:var(--wallet);background-size:1100% auto;background-position:15.2% 44.5%;clip-path:ellipse(46% 48% at 50% 50%)}
#balance .wallet:nth-child(2) i{background-size:1021.43% auto;background-position:54.05% 44.4%;clip-path:polygon(4% 42%,19% 14%,78% 12%,98% 42%,50% 95%)}
#balance .wallet button{position:relative;flex:none;width:2.62cqw;height:2.62cqw;margin-right:.22cqw;border-radius:.65cqw;background:var(--wallet) 40.3% 45.7%/1395% auto;box-shadow:0 .12cqw .25cqw #301a0b}
#cabin #settings{position:relative;width:4.6cqw;height:4.6cqw;background:var(--wallet) 92.4% 44%/794.45% auto;box-shadow:0 0 .85cqw #ffca4a;border-radius:1cqw}
#settings span{position:absolute;top:108%;left:-30%;width:160%;font:bold 1.19cqw Arial;color:#fff8dc;text-shadow:0 .11cqw .25cqw #331304}
#settings span::after{content:"SETTINGS";display:block;color:#ffdda6;font-size:.89cqw}
#balance button:hover{filter:brightness(1.18)}
#cabin #profile{height:15.8%!important}
#panel{color:#57331b;background:linear-gradient(#ffefc9,#f6cd8d);border:4px solid #82431f;border-radius:18px;box-shadow:0 12px 40px #22100688,inset 0 0 0 3px #fff5ce;max-width:min(395px,82vw);max-height:76dvh;text-align:center;padding:22px 24px;line-height:1.5;font-family:"Segoe UI",Arial,sans-serif;touch-action:pan-y}
#panel::backdrop{background:#26160c99;backdrop-filter:blur(4px)}
#panel h2{margin:0 0 10px;font:900 22px Georgia,serif;color:#5a2b10}#panel p{margin:10px 0 16px}
#panel button,#back{border:2px solid #dfa057;color:#fff8e2;background:linear-gradient(#8b4e29,#572b13);border-radius:11px;font-weight:700;padding:9px 16px;margin:4px;box-shadow:inset 0 1px 0 #ffdf9e55,0 3px 10px #200c0488;text-shadow:0 1px 2px #2b1104}
#panel button:hover,#back:hover{filter:brightness(1.15)}
#panel .action{background:linear-gradient(#82cf4a,#348a34);border-color:#265919;width:90%;box-shadow:inset 0 1px 0 #c6f79c66,0 3px 8px #200c0455}
#panel button:disabled{filter:grayscale(.7);cursor:default}
#back{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:5;font:800 12.5px "Segoe UI",Arial,sans-serif;padding:7px 15px}
@media(max-width:850px){#back{top:auto;bottom:128px;left:auto;right:10px;transform:none}}
@media(prefers-reduced-motion:reduce){#play{animation:none!important}}
</style>
<div id="cabin">
<div id="room"><div></div></div><div id="mode">Đảo Bình Minh</div>
<div id="west"><div id="profileLevel"><b>LV. 1</b><i><span></span></i></div><div id="profileTag">HỒ SƠ</div>
</div><div id="east"><div id="balance">
<div class="wallet"><i></i><span id="gold"></span><button id="plusGold" aria-label="Nhận thêm vàng"></button></div>
<div class="wallet"><i></i><span id="gems"></span><button id="plusGems" aria-label="Nhận thêm kim cương"></button></div>
<button id="settings" aria-label="Cài đặt"><span>CÀI ĐẶT</span></button>
</div>
</div><button id="play">CHƠI NGAY</button>
<button id="profile" aria-label="Hồ sơ người chơi" style="left:2.6%;top:4.3%;width:21.5%;height:11.4%"></button>
<button id="shop" aria-label="Cửa hàng" style="left:2.4%;top:32%;width:14%;height:24%"></button>
<button id="fox" aria-label="${buffalo ? "Nhân vật Trâu" : "Nhân vật Cáo"}" style="left:2.4%;top:58%;width:14%;height:24%"></button>
<button id="chest" aria-label="Mở rương miễn phí" style="left:77.6%;top:31%;width:18.6%;height:34.5%"></button>
${["Rương ngày", "Rương bạc", "Rương nhiệm vụ"].map((name, i) => '<button aria-label="' + name + '" id="reward' + i + '" style="width:5.8%;height:11.7%;top:67.8%;left:' + (77.6 + i * 6.35) + '%"></button>').join("")}
</div>
<dialog id="panel"></dialog>`;
root.style.setProperty("--wallet", "url(" + wallet + ")");
document.body.append(root);
// Giữ nguyên hai cụm nút ở rìa và chỉ mở rộng phần căn phòng ở giữa.
for (const id of [
  "profile",
  "shop",
  "fox",
  "chest",
  "reward0",
  "reward1",
  "reward2",
]) {
  root
    .querySelector(["profile", "shop", "fox"].includes(id) ? "#west" : "#east")!
    .append(root.querySelector("#" + id)!);
}
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (height)
    root.style.setProperty("--fill", String((width * 9) / (height * 16)));
}).observe(root);
const syncFox = mountFox(root.querySelector<HTMLElement>("#cabin")!);
mountModes(root);
const back = document.createElement("button");
back.id = "back";
back.textContent = "Menu · Esc";
back.hidden = true;
document.body.append(back);
const get = (key: string) => root.querySelector<HTMLButtonElement>("#" + key)!;
const panel = root.querySelector<HTMLDialogElement>("#panel")!;
const key = "island-lobby-v1";
const data = {
  fox: restore(undefined, false),
  gold: 1250,
  gems: 120,
  claims: {} as Record<string, string>,
  owned: [0],
  color: 0,
  stats: true,
  animate: true,
};
try {
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  Object.assign(data, saved);
  data.fox = restore(saved?.fox, !!saved);
} catch {}
const colors = [0x6cffe2, 0xffcf37, 0xf582ff];
const store = mountStore(
  root,
  data,
  refresh,
  syncFox,
  open,
  option,
  shop,
  reward,
);
const roster = mountRoster(root, data, syncFox, open, reward, shop, {
  refresh,
  option,
});
const heroName = buffalo ? "Trâu" : "Cáo";
const levelText = root.querySelector<HTMLElement>("#profileLevel b")!;
const levelBar = root.querySelector<HTMLElement>("#profileLevel i span")!;
function refresh() {
  if (!buffalo) state.weaponRanks = data.fox.weapons;
  roster.update();
  store.update();
  const level = buffalo ? 1 : data.fox.level;
  const need = buffalo ? 0 : required(data.fox);
  levelText.textContent = "LV. " + level;
  levelBar.style.width = buffalo
    ? "100%"
    : (need ? Math.min(100, (100 * data.fox.shards) / need) : 100) + "%";
  get("gold").textContent = fmt(data.gold);
  get("gems").textContent = fmt(data.gems);
  document.querySelector("output")!.hidden = !data.stats;
  root.dataset.motion = data.animate ? "on" : "off";
  syncFox();
  ring.material.color.setHex(colors[data.color]);
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {}
}
refresh();
function open(title: string, text: string) {
  panel.innerHTML =
    "<h2>" + title + "</h2><p>" + text + "</p><button>Đóng</button>";
  panel.querySelector("button")!.onclick = () => panel.close();
  if (!panel.open) panel.showModal();
}
function option(text: string, fn: () => void, disabled = false) {
  const b = document.createElement("button");
  b.className = "action";
  b.textContent = text;
  b.disabled = disabled;
  b.onclick = fn;
  panel.insertBefore(b, panel.lastChild);
}
function play() {
  if (mustRotate()) return;
  enterFullscreen();
  started = true;
  inLobby = false;
  root.hidden = true;
  syncFox();
  back.hidden = false;
  back.blur();
}
function pause() {
  inLobby = true;
  root.hidden = false;
  syncFox();
  back.hidden = true;
  get("mode").textContent = "Tạm dừng";
  get("play").textContent = "TIẾP TỤC";
}
get("play").onclick = play;
back.onclick = pause;
// Không chuyển phím của sảnh vào trận hoặc kích hoạt kỹ năng khi đóng hộp thoại.
window.addEventListener(
  "keydown",
  (e) => {
    if (inLobby) {
      e.stopImmediatePropagation();
      if (root.querySelector("dialog[open]")) return;
      if (e.repeat) return;
      if (store.visible() || roster.visible()) {
        if (e.code === "Escape") {
          e.preventDefault();
          if (store.visible()) store.back();
          else roster.back();
        }
        return;
      }
      if (
        (e.code === "Escape" && started) ||
        (e.code === "Enter" && document.activeElement === document.body)
      ) {
        e.preventDefault();
        play();
      }
    } else if (e.code === "Escape" && !e.repeat) {
      e.preventDefault();
      pause();
    }
  },
  true,
);
get("profile").onclick = () => {
  const level = buffalo ? 1 : data.fox.level;
  open(
    "Player 1 · " + heroName + " · Cấp " + level,
    "Đảo Bình Minh · Chơi đơn với 49 dân làng & 5 Iron Golem.<br>Chuột phải để di chuyển và nhặt đồ. Q, W, E dùng vũ khí. R để " +
      (buffalo ? "húc" : "lướt") +
      ". H hồi máu. Esc về menu.",
  );
  if (started)
    option("Bắt đầu trận mới", () => {
      open(
        "Chơi lại?",
        "Trận hiện tại sẽ kết thúc. Vàng, kim cương và màu vòng chân vẫn được giữ.",
      );
      option("Kết thúc trận", () => location.reload());
    });
};
function shop() {
  open(
    "Trang phục · Vòng chân",
    "Chọn màu vòng dưới chân " +
      heroName +
      " trong trận.<br>● " +
      fmt(data.gold) +
      " vàng　◆ " +
      fmt(data.gems) +
      " kim cương",
  );
  ["Xanh ngọc", "Vàng nắng", "Tím hoa"].forEach((name, i) => {
    const owned = data.owned.includes(i),
      cost = i === 1 ? 300 : 30,
      unit = i === 1 ? "gold" : "gems";
    option(
      name +
        " · " +
        (data.color === i
          ? "Đang dùng"
          : owned
            ? "Trang bị"
            : fmt(cost) + (i === 1 ? " vàng" : " kim cương")),
      () => {
        if (!owned) {
          data[unit] -= cost;
          data.owned.push(i);
        }
        data.color = i;
        refresh();
        shop();
      },
      data.color === i || (!owned && data[unit] < cost),
    );
  });
}

function reward(i: number) {
  const day = new Date().toDateString(),
    name = ["Rương ngày", "Rương bạc", "Rương nhiệm vụ"][i];
  if (data.claims[i] === day) {
    open(name, "Bạn đã nhận phần thưởng này hôm nay.");
    return;
  }
  if (i === 2 && state.slots.some((w) => !w)) {
    open(
      name,
      "Nhặt đủ 3 loại vũ khí trong một trận rồi nhấn Esc để về menu nhận thưởng.",
    );
    return;
  }
  const prize =
    ["100 vàng", "5 kim cương", "250 vàng"][i] +
    " + " +
    dailyShards[i] +
    " mảnh Cáo";
  open(name, "Phần thưởng hôm nay · " + prize);
  option("Nhận " + prize, () => {
    if (i === 1) data.gems += 5;
    else data.gold += i === 0 ? 100 : 250;
    data.fox.shards += dailyShards[i];
    data.claims[i] = day;
    refresh();
    open("Đã mở rương", "Bạn nhận được " + prize + ".");
  });
}
get("chest").onclick = () => reward(0);
for (let i = 0; i < 3; i++) get("reward" + i).onclick = () => reward(i);

get("plusGold").onclick = () => reward(0);
get("plusGems").onclick = () => reward(1);
function showSettings() {
  open("Cài đặt", "Tùy chỉnh hiển thị trên thiết bị này.");
  option("Chuyển động ở sảnh · " + (data.animate ? "Bật" : "Tắt"), () => {
    data.animate = !data.animate;
    refresh();
    showSettings();
  });
  option("Thông số FPS · " + (data.stats ? "Bật" : "Tắt"), () => {
    data.stats = !data.stats;
    refresh();
    showSettings();
  });
  if (document.fullscreenEnabled)
    option(
      document.fullscreenElement ? "Thoát toàn màn hình" : "Toàn màn hình",
      async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen();
          showSettings();
        } catch {
          open(
            "Cài đặt",
            "Trình duyệt không cho phép chuyển sang toàn màn hình.",
          );
        }
      },
    );
  if (isAppleBrowser())
    option("Ẩn thanh Safari", () =>
      open(
        "Mở rộng vùng chơi",
        "Chạm biểu tượng bên trái thanh địa chỉ Safari → Thêm (…) → Ẩn thanh công cụ. Game tự điều chỉnh theo vùng hiển thị mới.",
      ),
    );
}
get("settings").onclick = showSettings;

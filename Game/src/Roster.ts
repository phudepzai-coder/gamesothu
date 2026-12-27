import bull from "./buffalo.png?inline";
import { buffalo, selectionKey } from "./HeroKit";
import type { Progress, UpgradeMenu } from "./Progress";
import picture from "./roster.png?inline";
import { mountFoxDetail } from "./FoxDetail";

const names = ["Cáo", "Gấu mèo", "Thỏ", "Gấu", "Mèo", "Sói", "Lửng", "Cú"];
const levels = [5, 4, 3, 4, 2, 1, 1, 1];
export function mountRoster(
  root: HTMLElement,
  data: { fox: Progress; gold: number; gems: number },
  syncFox: () => void,
  open: (title: string, content: string) => void,
  reward: (i: number) => void,
  skins: () => void,
  menu: UpgradeMenu,
) {
  const cabin = root.querySelector<HTMLElement>("#cabin")!;
  const trigger = cabin.querySelector<HTMLButtonElement>("#fox")!;
  const page = document.createElement("div");
  page.id = "roster";
  page.hidden = true;
  const url = URL.createObjectURL(
    new Blob(
      [Uint8Array.from(atob(picture.split(",")[1]), (c) => c.charCodeAt(0))],
      { type: "image/png" },
    ),
  );
  root.style.setProperty("--roster-art", "url(" + url + ")");
  page.innerHTML = `
 <style>
 #roster{position:relative;width:min(100vw,177.77778dvh);aspect-ratio:16/9;background:var(--roster-art) center/100% 100%;container-type:inline-size}
 #roster button{cursor:pointer;border:0;padding:0;background:transparent;position:absolute;border-radius:1cqw;color:#fff5ce}
 #roster button:hover,#roster button:focus-visible{outline:.18cqw solid #ffdc85;box-shadow:inset 0 0 1cqw #ffe09280,0 0 .7cqw #ffdf73;filter:brightness(1.12)}
 #roster .amount{position:absolute;top:6.2%;height:3.9%;display:grid;place-items:center;font:bold 1.55cqw Arial;background:linear-gradient(#875232,#774024);text-shadow:0 2px 2px #47230a;color:#fff8ed;border-radius:.5cqw}
 #roster .add{width:2.8%;height:5%;top:5.5%}
 #rosterBack{left:81.8%;top:4%;width:16%;height:8%}
 #cards{position:absolute;inset:29.2% 22.45% 7.96% 22.45%;background:linear-gradient(90deg,#623419,#8c512c 8%,#8d522c 92%,#65361b);border-radius:.8cqw;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain;touch-action:pan-y;display:grid;grid-template-columns:repeat(4,1fr);padding:1cqw 2.45cqw 1.3cqw 1.9cqw;gap:.65cqw .37cqw}
 #cards::-webkit-scrollbar{display:none}
 #roster #cards button{position:relative;aspect-ratio:169/172;background-image:var(--roster-art);background-repeat:no-repeat;background-size:795.27% auto;transition:transform .16s;box-shadow:0 .32cqw .4cqw #36160670}
 #roster #cards button:hover{transform:translateY(-.2cqw)}
 #roster #cards .locked{background-color:#514e49;background-size:795.27% auto;box-shadow:inset 0 0 0 .36cqw #908580}
 .locked span{position:absolute;bottom:0;display:grid;place-items:center;width:100%;height:46%;background:linear-gradient(#403b38,#29221f);border-radius:0 0 1cqw 1cqw;font:bold 1.3cqw Arial}
 #track{position:absolute;right:22.97%;top:31.5%;height:57.6%;width:.6cqw;background:#492312;border-radius:1cqw;pointer-events:none}
 #track div{height:39%;background:#cc9462;border-radius:1cqw}
 #roster #more{left:47.5%;width:5%;bottom:8.5%;height:5%;font:bold 2.8cqw/.5 Arial;color:#ffdb84;text-shadow:0 .2cqw .4cqw #341b0d}
 #panel .headshot{width:110px;height:107px;margin:0 auto 10px;border-radius:15px;background-image:var(--roster-art);background-size:1344px 756px;box-shadow:0 2px 6px #52281388}
 </style>
 <div class="amount" style="left:58%;width:5.7%"></div><div class="amount" style="left:72%;width:5.35%"></div>
 <button class="add" style="left:63.85%" aria-label="Nhận xu"></button><button class="add" style="left:77.45%" aria-label="Nhận kim cương"></button>
 <button id="rosterBack" aria-label="Quay lại"></button>
 <div id="cards" aria-label="Danh sách nhân vật"></div>
 <div id="track"><div></div></div><button id="more" aria-label="Cuộn danh sách">▼</button>`;
  root.append(page);
  const detail = mountFoxDetail(root, page, menu, data, open, reward, skins);
  const cards = page.querySelector<HTMLElement>("#cards")!;
  const more = page.querySelector<HTMLButtonElement>("#more")!;
  const thumb = page.querySelector<HTMLElement>("#track div")!;
  function choose(isBull: boolean) {
    if (buffalo === isBull) {
      show(false);
      return;
    }
    try {
      localStorage.setItem(selectionKey, isBull ? "buffalo" : "fox");
      location.reload();
    } catch {
      open("Chọn nhân vật", "Hãy bật lưu trữ của trình duyệt để đổi nhân vật.");
    }
  }
  function confirmHero(isBull: boolean) {
    const paused = root.querySelector("#play")?.textContent === "TIẾP TỤC";
    open(isBull ? "Trâu · Húc" : "Cáo · Lướt",
      (isBull ? "Giáo xoay 360° · Bom lăn · Shotgun diện rộng<br>Lấy đà 0,25 giây rồi húc và hất tung kẻ địch." :
        "Cung · Bom ném · Shotgun tầm xa") +
      (paused && buffalo !== isBull ? "<br>Đổi nhân vật sẽ bắt đầu trận mới." : ""));
    menu.option(buffalo === isBull ? "Về sảnh" : "Chọn nhân vật", () => {
      root.querySelector<HTMLDialogElement>("#panel")!.close();
      choose(isBull);
    });
  }
  // Dùng chính các ô hình trong ảnh mẫu làm thẻ có thể bấm và cuộn.
  for (let i = 0; i < 12; i++) {
    const btn = document.createElement("button");
    const x = [325, 500, 675, 849][i % 4],
      y = [234, 415, 595][Math.floor(i / 4)];
    btn.style.backgroundPosition =
      (x / (1344 - 169)) * 100 + "% " + (y / (756 - 172)) * 100 + "%";
    if (i === 1) {
      const btn = document.createElement("button");
      btn.id = "buffaloCard";
      btn.setAttribute("aria-label","Trâu");
      btn.setAttribute("aria-pressed", String(buffalo));
      btn.style.cssText = "background:linear-gradient(#fff0c6,#c87833);border:.38cqw solid #904c23;overflow:hidden;box-shadow:0 .35cqw .5cqw #301805";
      const image = new Image();
      image.src = bull;
      image.style.cssText = "width:100%;height:74%;object-fit:cover;object-position:50% 23%;display:block";
      btn.append(image, buffalo ? "✓ TRÂU" : "TRÂU");
      btn.style.font = "bold 1.45cqw Arial";
      btn.onclick = () => confirmHero(true);
      cards.append(btn);
    }
    if (i === 11) break;
    if (i >= 8) {
      btn.className = "locked";
      btn.innerHTML = "<span>Đang khóa</span>";
      btn.onclick = () => open("Đang khóa", "Nhân vật này chưa ra mắt.");
    } else {
      btn.setAttribute("aria-label", names[i] + " · Cấp " + levels[i]);
      btn.setAttribute("aria-pressed", String(!i && !buffalo));
      const portrait =
        '<div class="headshot" style="background-position:-' +
        (x + 29) +
        "px -" +
        (y + 12) +
        'px"></div>';
      btn.onclick = i
        ? () =>
            open(
              names[i] + " · Cấp " + levels[i],
              portrait +
                "Xem trước · Chưa mở chơi.<br>Chưa có chỉ số và kỹ năng chính thức.",
            )
        : buffalo ? () => confirmHero(false) : detail.show;
    }
    cards.append(btn);
  }
  function scroll() {
    const f =
      cards.scrollTop / Math.max(1, cards.scrollHeight - cards.clientHeight);
    thumb.style.transform = "translateY(" + f * 156 + "%)";
    more.textContent = f > 0.95 ? "▲" : "▼";
  }
  cards.onscroll = scroll;
  more.onclick = () =>
    cards.scrollTo({
      top: more.textContent === "▲" ? 0 : cards.scrollHeight,
      behavior: "smooth",
    });
  const values = page.querySelectorAll<HTMLElement>(".amount");
  const fox = cards.querySelector<HTMLButtonElement>("button")!;
  const badge = document.createElement("span");
  badge.style.cssText =
    "position:absolute;left:18%;width:64%;bottom:6.7%;font:bold 1.02cqw Arial;background:#d69746;border-radius:1cqw;color:#fff7dd;text-shadow:0 1px 2px #683214";
  fox.append(badge);
  if (buffalo) {
    const overlay = document.createElement("div");
    overlay.style.cssText = "position:absolute;left:0;top:0;width:100%;height:19%;background:#814522;border-radius:.65cqw;font:bold 1.25cqw Arial;display:grid;place-items:center";
    overlay.textContent = "CÁO";
    fox.append(overlay);
    trigger.ariaLabel = "Nhân vật Trâu";
  }
  function update() {
    badge.textContent = "Cấp " + data.fox.level;
    fox.setAttribute("aria-label", "Cáo · " + badge.textContent);
    detail.update();
    values[0].textContent = data.gold.toLocaleString("en-US");
    values[1].textContent = data.gems.toLocaleString("en-US");
    values.forEach(
      (el) =>
        (el.style.fontSize =
          el.textContent!.length > 5 ? "1.16cqw" : "1.55cqw"),
    );
  }
  page
    .querySelectorAll<HTMLButtonElement>(".add")
    .forEach((el, i) => (el.onclick = () => reward(i)));
  function show(on: boolean) {
    cabin.hidden = on;
    page.hidden = !on;
    syncFox();
    update();
    if (on) {
      cards.scrollTop = 0;
      scroll();
    } else trigger.focus({ preventScroll: true });
  }
  trigger.onclick = () => show(true);
  page.querySelector<HTMLButtonElement>("#rosterBack")!.onclick = () =>
    show(false);
  return {
    update,
    visible: () => !page.hidden || detail.visible(),
    back: () => (detail.visible() ? detail.back() : show(false)),
  };
}

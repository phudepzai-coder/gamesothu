import foxPortrait from "./fox.png?inline";
import bull from "./buffalo.png?inline";
import ape from "./gorilla.png?inline";
import { heroId, heroName, selectionKey, type HeroId } from "./HeroKit";
import { fmt, type Progress, type UpgradeMenu } from "./Progress";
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
 #roster .amount{position:absolute;top:6.2%;height:3.9%;display:grid;place-items:center;font:bold 1.55cqw "Segoe UI",Arial,sans-serif;background:linear-gradient(#875232,#774024);text-shadow:0 2px 2px #47230a;color:#fff8ed;border-radius:.5cqw}
 #roster .add{width:2.8%;height:5%;top:5.5%}
 #rosterBack{left:81.8%;top:4%;width:16%;height:8%}
 #cards{position:absolute;inset:29.2% 22.45% 7.96% 22.45%;background:linear-gradient(90deg,#623419,#8c512c 8%,#8d522c 92%,#65361b);border-radius:.8cqw;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain;touch-action:pan-y;display:grid;grid-template-columns:repeat(4,1fr);padding:1cqw 2.45cqw 1.3cqw 1.9cqw;gap:.65cqw .37cqw}
 #cards::-webkit-scrollbar{display:none}
 #roster #cards button{position:relative;aspect-ratio:169/172;background-image:var(--roster-art);background-repeat:no-repeat;background-size:795.27% auto;transition:transform .16s;box-shadow:0 .32cqw .4cqw #36160670}
 #roster #cards .heroCard{display:grid;grid-template-rows:70% 30%;overflow:hidden;margin:3%;width:94%;box-sizing:border-box;border:.34cqw solid #c68a52;background:linear-gradient(#bc7d44,#804221);box-shadow:0 0 0 .16cqw #4f260e,0 .3cqw .4cqw #381708;line-height:1;color:#fff6dc}
 #cards .heroCard img{width:100%;height:100%;object-fit:cover;object-position:center 19%;display:block}
 #cards .heroCard strong{display:grid;align-content:center;gap:.18cqw;font:900 1.43cqw/1 Arial;text-shadow:0 .13cqw .18cqw #53270e;border-top:.14cqw solid #f7c27c}
 #cards .heroCard small{font:700 1.04cqw/1 Arial}
 #roster #cards .heroCard[aria-pressed=true]{border-color:#94ee70;background:linear-gradient(#ffd878,#c67b24);box-shadow:0 0 0 .16cqw #35652b,0 0 .75cqw #8bff60}
 #cards .heroCard[aria-pressed=true]::after{content:"✓ ĐÃ CHỌN";position:absolute;top:0;left:0;background:linear-gradient(#609e38,#307329);padding:.36cqw .58cqw;border-radius:0 0 .8cqw 0;font:bold .9cqw Arial;text-shadow:0 .1cqw .15cqw #143b0c}
 #roster #cards button:hover{transform:translateY(-.2cqw)}
 #roster #cards .locked{background-color:#514e49;background-size:795.27% auto;box-shadow:inset 0 0 0 .36cqw #908580}
 .locked span{position:absolute;bottom:0;display:grid;place-items:center;width:100%;height:46%;background:linear-gradient(#403b38,#29221f);border-radius:0 0 1cqw 1cqw;font:bold 1.3cqw Arial}
 #track{position:absolute;right:22.97%;top:31.5%;height:57.6%;width:.6cqw;background:#492312;border-radius:1cqw;pointer-events:none}
 #track div{height:39%;background:#cc9462;border-radius:1cqw}
 #roster #more{left:47.5%;width:5%;bottom:8.5%;height:5%;font:bold 2.8cqw/.5 Arial;color:#ffdb84;text-shadow:0 .2cqw .4cqw #341b0d}
 #panel .headshot{width:110px;height:107px;margin:0 auto 10px;border-radius:15px;background-image:var(--roster-art);background-size:1344px 756px;box-shadow:0 2px 6px #52281388}
 </style>
 <div class="amount" style="left:58%;width:5.7%"></div><div class="amount" style="left:72%;width:5.35%"></div>
 <button class="add" style="left:63.85%" aria-label="Nhận thêm vàng"></button><button class="add" style="left:77.45%" aria-label="Nhận thêm kim cương"></button>
 <button id="rosterBack" aria-label="Quay lại"></button>
 <div id="cards" aria-label="Danh sách nhân vật"></div>
 <div id="track"><div></div></div><button id="more" aria-label="Cuộn danh sách">▼</button>`;
  root.append(page);
  function choose(target: HeroId) {
    if (heroId === target) {
      show(false);
      return;
    }
    try {
      localStorage.setItem(selectionKey, target);
      location.reload();
    } catch {
      open("Chọn nhân vật", "Hãy bật lưu trữ của trình duyệt để đổi nhân vật.");
    }
  }
  const displayName = (id: HeroId) =>
    id === "gorilla" ? "Khỉ đột" : id === "buffalo" ? "Trâu" : "Cáo";
  function selectHero(target: HeroId) {
    if (heroId === target) {
      detail.back();
      show(false);
      return;
    }
    const paused = root.querySelector("#play")?.textContent === "TIẾP TỤC";
    if (!paused) {
      choose(target);
      return;
    }
    open(
      "Đổi sang " + displayName(target) + "?",
      "Trận hiện tại sẽ kết thúc để bắt đầu trận mới với nhân vật " +
        displayName(target) +
        ".",
    );
    menu.option("Đổi nhân vật", () => {
      root.querySelector<HTMLDialogElement>("#panel")!.close();
      choose(target);
    });
  }
  const detail = mountFoxDetail(
    root,
    page,
    menu,
    data,
    open,
    reward,
    skins,
    selectHero,
  );
  const cards = page.querySelector<HTMLElement>("#cards")!;
  const more = page.querySelector<HTMLButtonElement>("#more")!;
  const thumb = page.querySelector<HTMLElement>("#track div")!;
  // Dùng cùng khung và mở màn hình chi tiết đồng bộ cho cả Cáo, Trâu và Khỉ đột.
  function heroCard(id: HeroId) {
    const btn = document.createElement("button");
    btn.className = "heroCard";
    btn.id = id + "Card";
    btn.setAttribute("aria-pressed", String(heroId === id));
    const image = new Image();
    image.alt = "";
    image.src = id === "gorilla" ? ape : id === "buffalo" ? bull : foxPortrait;
    const title = document.createElement("strong");
    const level = document.createElement("small");
    level.textContent = "Cấp 1";
    title.append(displayName(id).toUpperCase(), level);
    btn.append(image, title);
    btn.onclick = () => detail.show(id);
    cards.append(btn);
    return level;
  }
  const badge = heroCard("fox");
  heroCard("buffalo");
  heroCard("gorilla");
  trigger.ariaLabel = "Nhân vật " + heroName;
  for (let i = 1; i < 10; i++) {
    const btn = document.createElement("button");
    const x = [325, 500, 675, 849][i % 4],
      y = [234, 415, 595][Math.floor(i / 4)];
    btn.style.backgroundPosition =
      (x / (1344 - 169)) * 100 + "% " + (y / (756 - 172)) * 100 + "%";
    if (i >= 8) {
      btn.className = "locked";
      btn.innerHTML = "<span>Đang khóa</span>";
      btn.onclick = () => open("Đang khóa", "Nhân vật này chưa ra mắt.");
    } else {
      btn.setAttribute("aria-label", names[i] + " · Cấp " + levels[i]);
      btn.setAttribute("aria-pressed", "false");
      const portrait =
        '<div class="headshot" style="background-position:-' +
        (x + 29) +
        "px -" +
        (y + 12) +
        'px"></div>';
      btn.onclick = () =>
            open(
              names[i] + " · Cấp " + levels[i],
              portrait +
                "Xem trước · Chưa mở chơi.<br>Chưa có chỉ số và kỹ năng chính thức.",
            );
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
  function update() {
    badge.textContent = "Cấp " + data.fox.level;
    detail.update();
    values[0].textContent = fmt(data.gold);
    values[1].textContent = fmt(data.gems);
    values.forEach(
      (el) =>
        (el.style.fontSize =
          el.textContent!.length > 8
            ? ".84cqw"
            : el.textContent!.length > 5
              ? "1.12cqw"
              : "1.55cqw"),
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

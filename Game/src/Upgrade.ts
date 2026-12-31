import art from "./upgrade.png?inline";
import { foxSlots, type Kind } from "./GameState";
import cfg from "../weapons.json";
import {
  cap,
  required,
  fmt,
  price,
  improve,
  costs,
  foxHealth,
  foxDamage,
  foxSpeed,
  goldCosts,
  milestone,
  type Progress,
  type UpgradeMenu,
} from "./Progress";
import { totalDamage } from "./Quality";

export function mountUpgrade(
  root: HTMLElement,
  info: HTMLElement,
  data: { fox: Progress; gold: number; gems: number },
  menu: UpgradeMenu,
  open: (t: string, c: string) => void,
  reward: (i: number) => void,
  upgrade: () => void,
  items: () => void,
  weapons: () => void,
  skins: () => void,
) {
  const page = document.createElement("div");
  page.id = "upgradeTree";
  page.hidden = true;
  const url = URL.createObjectURL(
    new Blob(
      [Uint8Array.from(atob(art.split(",")[1]), (c) => c.charCodeAt(0))],
      { type: "image/png" },
    ),
  );
  page.style.setProperty("--tree", "url(" + url + ")");
  page.innerHTML = `<style>
#upgradeTree{position:relative;width:min(100cqw,177.777778cqh);height:min(100cqh,56.25cqw);aspect-ratio:16/9;container-type:inline-size;background:var(--tree) center/100% 100%;color:#fff5d6;font:700 1.25cqw "Segoe UI",Arial,sans-serif;text-shadow:0 .14cqw .2cqw #321605;overflow:hidden}
#upgradeTree button{cursor:pointer;position:absolute;padding:0;border:0;color:inherit;font:inherit;background:transparent;text-shadow:inherit;border-radius:.8cqw}
#upgradeTree button:hover,#upgradeTree button:focus-visible{filter:brightness(1.18);outline:.16cqw solid #ffe487}
#upgradeTree .side{left:1.6%;height:14.3%;width:10.8%}
#upgradeTree .wood{position:absolute;left:0;top:0;width:8%;height:15%;background:var(--tree) -12.1cqw top/149cqw 56.25cqw}
#upgradeTree .top{position:absolute;top:0;right:0;width:50%;height:18.8%;background:var(--shop-art) right top/100cqw 56.25cqw}
#upgradeTree .top::before{content:"";position:absolute;inset:0 60% 0 0;background:var(--tree) -47cqw top/130cqw 56.25cqw}

#upgradeTree .amount,#upgradeTree .xp,#upgradeTree .lvl{position:absolute;display:grid;place-items:center;background:#7d492b;font:bold 1.35cqw Arial;border-radius:.3cqw}
#upgradeTree .amount{top:7%;height:4.2%}
#upgradeTree .xp{left:20.5%;top:11.6%;width:14.4%;height:3.3%;font-size:1.1cqw;border-radius:1cqw}
#upgradeTree .lvl{left:17.7%;top:12.6%;width:2.4%;height:3.3%}
#upgradeTree .room{position:absolute;inset:18.6% 0 0 14.4%;background:linear-gradient(#39180466,transparent 32%,#2e10092b),var(--art) 47% 59%/179% 150%;box-shadow:inset 0 0 2cqw #351606}
#routeStrip{position:absolute;inset:19% 0 14% 14.4%;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;overscroll-behavior:contain;scrollbar-width:none;cursor:grab;scroll-snap-type:x proximity;user-select:none}
#routeStrip::-webkit-scrollbar{display:none}
#routeStrip.drag{cursor:grabbing;scroll-snap-type:none}
#routeStrip .rail{height:100%;position:relative}
#routeStrip .rail::before,#routeStrip .stem{content:"";position:absolute;top:50%;height:1.1cqw;background:linear-gradient(#8b4916,#ffd774,#fff5af,#ebb044,#753612);box-shadow:0 0 .7cqw #ffcd54;border-radius:2cqw}
#routeStrip .rail::before{left:1%;right:2%}
#routeStrip .stem{width:12cqw;transform:rotate(90deg);transform-origin:left center}
#routeStrip button.stage{top:9%;height:86%;width:16.6cqw;background:var(--tree) -18.8cqw -14cqw/100cqw 56.25cqw;border-radius:1.8cqw;box-shadow:0 .4cqw .65cqw #37180ac9;scroll-snap-align:start;scroll-margin-left:4.6cqw}
#routeStrip .stage b,#routeStrip .stage span,#routeStrip .node span{position:absolute;display:grid;place-items:center;left:10%;width:80%;border-radius:.6cqw}
#routeStrip .stage:not(.done)::after{content:"✦";position:absolute;right:-1%;top:-1%;display:grid;place-items:center;width:2.8cqw;height:2.8cqw;border-radius:50%;background:linear-gradient(#ffc254,#9b4c15);box-shadow:0 0 0 .16cqw #603619}
#routeStrip .stage b{top:63%;height:12%;font:900 2.35cqw Arial;background:linear-gradient(100deg,#85492a,#733f24)}
#routeStrip .stage span{top:81%;height:13%;font:bold 1.32cqw Arial;background:linear-gradient(#ffbd47,#b85d18);box-shadow:inset 0 0 0 .2cqw #ffc764,0 .18cqw .3cqw #351404}
#routeStrip .stage.done span{background:linear-gradient(#7eb74b,#356321)}
#routeStrip button.node{width:9.4cqw;height:9.6cqw;filter:drop-shadow(0 .3cqw .35cqw #34190e)}
#routeStrip button.node::before,#routeStrip button.node::after{position:absolute;content:"";inset:0;background:linear-gradient(#ffdc87,#925027);clip-path:polygon(50% 0,96% 23%,96% 77%,50% 100%,4% 77%,4% 23%)}
#routeStrip button.node::after{inset:5%;background:radial-gradient(#ab5324,#522611 75%)}
#routeStrip .node i{position:absolute;inset:12% 19% 31%;background:center/contain no-repeat;z-index:1;font:900 3.4cqw Arial;color:#ffda64}
#routeStrip .node span{z-index:1;top:60%;background:#653314;border:.09cqw solid #d18b4c;font:bold 1.1cqw Arial;padding:.18cqw 0}
#routeStrip .tick{position:absolute;right:-2%;top:0;display:grid;place-items:center;border-radius:50%;width:2.7cqw;height:2.7cqw;color:white;font:bold 1.85cqw Arial;background:linear-gradient(#8adf55,#2d752f);box-shadow:0 0 0 .13cqw #274817,0 .2cqw .5cqw #321706;z-index:2}
#routeStrip .future{filter:saturate(.48) brightness(.85)!important}
#routeStrip button.available{filter:drop-shadow(0 0 .65cqw #ffdb43)}
#routeStrip .stage.available{box-shadow:0 0 1.2cqw #ffed76}
#routeStrip button:hover{filter:brightness(1.19)!important}
#upgradeTree nav{position:absolute;left:18%;bottom:4%;width:78.6%;height:9.2%;display:flex;box-sizing:border-box;align-items:center;justify-content:space-around;padding:0 .7cqw;background:linear-gradient(#b37342,#784023);border:.22cqw solid #54290d;border-radius:1cqw;box-shadow:inset 0 .16cqw #e7ac70,0 .32cqw .42cqw #52291199}
#upgradeTree nav button{position:relative;border-radius:50%;width:3.26cqw;height:3.26cqw;background:linear-gradient(#986a4c,#4c2d19);border:.18cqw solid #bfb2a1;font:bold 1.62cqw Arial;box-shadow:0 .22cqw .25cqw #301809}
#upgradeTree nav .done{border-color:#ffcb73;background:linear-gradient(#d57538,#843817)}
#upgradeTree nav [aria-current=true]{outline:.21cqw solid #ffec74;box-shadow:0 0 1cqw #ffd639;color:#fff39a}
</style>
<div class="wood"></div><div class="top"></div><div class="room"></div>
<span class="lvl"></span><span class="xp"></span>
<span class="amount" style="left:73.3%;width:5.2%"></span><span class="amount" style="left:85.6%;width:3.6%"></span>
<button aria-label="Nhận thêm vàng" style="left:78.5%;top:6%;width:3%;height:6%"></button>
<button aria-label="Nhận thêm kim cương" style="left:89%;top:6%;width:3%;height:6%"></button>
<button id="upgradeBack" aria-label="Quay lại" style="left:92.6%;top:5.5%;width:5.5%;height:13%"></button>
<div id="routeStrip" tabindex="0" aria-label="Lộ trình nâng cấp"><div class="rail"></div></div><nav aria-label="Chọn cấp"></nav>`;
  root.append(page);
  const strip = page.querySelector<HTMLElement>("#routeStrip")!,
    rail = page.querySelector<HTMLElement>(".rail")!,
    nav = page.querySelector("nav")!;
  const buttons = page.querySelectorAll("button");
  buttons[0].onclick = () => reward(0);
  buttons[1].onclick = () => reward(1);
  buttons[2].onclick = back;
  [back, upgrade, items, weapons, skins].forEach((fn, i) => {
    const btn = document.createElement("button");
    btn.className = "side";
    btn.style.top = 19.2 + i * 15.85 + "%";
    btn.ariaLabel = [
      "Thông tin",
      "Nâng cấp",
      "Vật phẩm",
      "Vũ khí",
      "Trang phục",
    ][i];
    btn.onclick = fn;
    page.append(btn);
  });
  const step = 57.14;
  rail.style.width = step * (cap - 2) + 85.6 + "cqw";
  let targetLast = false,
    previous = 0;
  function mark(n: number) {
    Array.from(nav.children).forEach((el, i) =>
      el.setAttribute("aria-current", String(i + 1 === n)),
    );
  }
  function jump(n: number, smooth = true) {
    const clamped = Math.max(1, Math.min(cap, n));
    targetLast = clamped === cap;
    mark(clamped);
    strip.scrollTo({
      left: ((Math.min(cap - 1, clamped) - 1) * page.clientWidth * step) / 100,
      behavior: smooth ? "smooth" : "instant",
    });
  }
  for (let i = 1; i <= cap; i++) {
    const btn = document.createElement("button");
    btn.textContent = String(i);
    btn.onclick = () => jump(i);
    nav.append(btn);
  }
  // Vuốt cảm ứng tự nhiên, bù tỉ lệ ngang khi kéo bằng chuột.
  let start = 0,
    offset = 0,
    pointer = -1,
    drag = false;
  strip.onpointerdown = (e) => {
    targetLast = false;
    drag = false;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    pointer = e.pointerId;
    start = e.clientX;
    offset = strip.scrollLeft;
  };
  strip.onpointermove = (e) => {
    if (pointer !== e.pointerId) return;
    const delta = start - e.clientX;
    if (!drag && Math.abs(delta) > 5) {
      drag = true;
      strip.classList.add("drag");
      strip.setPointerCapture(pointer);
    }
    if (drag)
      strip.scrollLeft =
        offset +
        (delta * page.clientWidth) / page.getBoundingClientRect().width;
  };
  strip.addEventListener(
    "click",
    (e) => {
      if (drag && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  strip.onpointerup =
    strip.onpointercancel =
    strip.onlostpointercapture =
      () => {
        pointer = -1;
        strip.classList.remove("drag");
      };
  strip.onwheel = (e) => {
    targetLast = false;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    }
  };
  strip.onscroll = () => {
    const index =
      1 + Math.round(strip.scrollLeft / ((page.clientWidth * step) / 100));
    if (page.clientWidth) mark(targetLast && index === cap - 1 ? cap : index);
  };
  function weapon(n: number, k: Kind) {
    const p = data.fox;
    if (p.weapons[k] >= n) {
      open(cfg.types[k].name, "Đã nâng lên cấp " + p.weapons[k] + ".");
      return;
    }
    if (n !== p.level + 1) {
      open("Chưa mở", "Cần nâng Cáo lên cấp " + (n - 1) + " trước.");
      return;
    }
    const cost = price(p, k);
    open(
      cfg.types[k].name + " · Cấp " + (n - 1) + " → " + n,
      "Sát thương Vàng · " +
        totalDamage(k, "gold", n - 1) +
        " → " +
        totalDamage(k, "gold", n) +
        "<br>Đang có " +
        fmt(data.gold) +
        " vàng." +
        (data.gold < cost
          ? "<br>Thiếu " + fmt(cost - data.gold) + " vàng."
          : ""),
    );
    menu.option(
      "Nâng với " + fmt(cost) + " vàng",
      () => {
        if (improve(data, k, n - 1)) {
          menu.refresh();
          root.querySelector<HTMLDialogElement>("#panel")!.close();
        }
      },
      data.gold < cost,
    );
  }
  function render() {
    const p = data.fox;
    rail.replaceChildren();
    for (let n = 1; n <= cap; n++) {
      const x = 4.6 + (n - 1) * step;
      const card = document.createElement("button");
      card.className =
        "stage " +
        (n <= p.level ? "done" : n === p.level + 1 ? "available" : "future");
      card.dataset.level = String(n);
      card.style.left = x + "cqw";
      card.innerHTML =
        "<b>Level " +
        n +
        "</b><span>" +
        (n <= p.level ? "ĐÃ NHẬN" : fmt(costs[n]) + " mảnh") +
        "</span>" +
        (n <= p.level ? '<em class="tick">✓</em>' : "");
      card.onclick = () => {
        if (n === p.level + 1 || n === p.level) upgrade();
        else
          open(
            "Cáo · Cấp " + n + (n >= 17 ? " (ước tính)" : ""),
            `Máu · <b>${fmt(foxHealth[n])}</b>　|　Sát thương · <b>${fmt(foxDamage[n])}</b>　|　Tốc độ · <b>${foxSpeed}</b><br>` +
              (n < p.level
                ? "Đã nhận"
                : "Cần " +
                  fmt(costs[n]) +
                  " mảnh và " +
                  fmt(goldCosts[n]) +
                  " vàng.") +
              (milestone(n) ? "<br>" + milestone(n) : ""),
          );
      };
      rail.append(card);
      if (n === cap) break;
      const stem = document.createElement("div");
      stem.className = "stem";
      stem.style.left = x + 24.45 + "cqw";
      stem.style.transform = "rotate(-90deg)";
      rail.append(stem);
      for (let i = 0; i < 4; i++) {
        const k = foxSlots[i],
          done = k ? p.weapons[k] > n : p.level > n;
        const btn = document.createElement("button");
        btn.className =
          "node " + (done ? "done" : p.level === n ? "available" : "future");
        btn.style.left = x + 19.75 + Math.max(0, i - 1) * 12.25 + "cqw";
        btn.style.top = i === 0 ? "8%" : "38%";
        const title = k
          ? cfg.types[k].name
          : milestone(n + 1) || "Tổng chi phí";
        btn.ariaLabel = title + " · Cấp " + (n + 1);
        btn.title = btn.ariaLabel;
        const label = k
          ? "+" + cfg.upgradeDamage[k] + " ST"
          : milestone(n + 1)
              .replace("Mở ô trang bị ", "Ô ")
              .replace("+1 điểm kỹ năng", "+1 ĐK")
              .replace("Mở ô Bản năng", "Bản năng") || "Chi phí";
        btn.innerHTML =
          "<i " +
          (k ? 'style="background-image:var(--' + k + '-gold)"' : "") +
          ">" +
          (k ? "" : "✦") +
          "</i><span>" +
          label +
          "</span>" +
          (done ? '<em class="tick">✓</em>' : "");
        btn.onclick = () =>
          k
            ? weapon(n + 1, k)
            : open(
                "Cấp " + (n + 1),
                fmt(goldCosts[n + 1]) +
                  " vàng cho 3 vũ khí<br>" +
                  fmt(costs[n + 1]) +
                  " mảnh Cáo<br>" +
                  milestone(n + 1),
              );
        rail.append(btn);
      }
    }
    Array.from(nav.children).forEach((el, i) =>
      el.classList.toggle("done", i < p.level),
    );
  }
  function update() {
    if (page.hidden) return;
    const p = data.fox,
      need = required(p);
    page.querySelector(".lvl")!.textContent = String(p.level);
    const xp = page.querySelector<HTMLElement>(".xp")!;
    xp.textContent = need ? fmt(p.shards) + " / " + fmt(need) : "TỐI ĐA";
    xp.style.background =
      "linear-gradient(90deg,#619330 " +
      (need ? Math.min(100, (100 * p.shards) / need) : 100) +
      "%,#603218 0)";
    page.querySelectorAll<HTMLElement>(".amount").forEach((el, i) => {
      el.textContent = fmt(i ? data.gems : data.gold);
      el.style.fontSize =
        el.textContent.length > 8
          ? ".82cqw"
          : el.textContent.length > 5
            ? "1.06cqw"
            : "1.35cqw";
    });
    render();
    if (previous !== p.level) jump(p.level, false);
    previous = p.level;
  }
  function back() {
    page.hidden = true;
    info.hidden = false;
  }
  return {
    visible: () => !page.hidden,
    back,
    update,
    show() {
      info.hidden = true;
      page.hidden = false;
      previous = 0;
      update();
    },
  };
}

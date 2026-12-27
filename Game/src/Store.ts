import { storeShards, fmt, type Progress } from "./Progress";
import { weaponName } from "./HeroKit";
import { foxSlots } from "./GameState";
import art from "./store.png?inline";
import { state } from "./GameState";
import cfg from "../weapons.json";

const chests = [
  { name: "Rương thường", price: 25, coins: [100, 150, 200] },
  { name: "Rương hiếm", price: 50, coins: [300, 400, 500] },
  { name: "Rương huyền thoại", price: 100, coins: [700, 900, 1200] },
];
type Wallet = { fox: Progress; gold: number; gems: number };
export function mountStore(
  root: HTMLElement,
  data: Wallet,
  refresh: () => void,
  syncFox: () => void,
  open: (title: string, text: string) => void,
  option: (text: string, fn: () => void) => void,
  skins: () => void,
  reward: (i: number) => void,
) {
  const cabin = root.querySelector<HTMLElement>("#cabin")!;
  const page = document.createElement("div");
  page.id = "store";
  page.hidden = true;
  const shopUrl = URL.createObjectURL(
    new Blob(
      [Uint8Array.from(atob(art.split(",")[1]), (c) => c.charCodeAt(0))],
      { type: "image/png" },
    ),
  );
  root.style.setProperty("--shop-art", "url(" + shopUrl + ")");
  page.style.backgroundImage = "var(--shop-art)";
  page.innerHTML = `
 <style>
 #store{position:relative;width:min(100vw,177.777778dvh);aspect-ratio:16/9;background-size:100% 100%;container-type:inline-size}
 #store button{position:absolute;border:0;padding:0;background:transparent;cursor:pointer;border-radius:1cqw;transition:box-shadow .16s,background .16s}
 #store button:hover,#store button:focus-visible{outline:.16cqw solid #ffde78;box-shadow:0 0 1cqw #ffd45b,inset 0 0 1.3cqw #ffe79780;background:#fff1}
 #store button:active{background:#ffdc5a45}
 #store .value{position:absolute;top:7.15%;height:3.9%;display:grid;place-items:center;background:linear-gradient(#90552f,#824827);font:800 1.49cqw Arial;text-shadow:0 .12cqw .14cqw #482008;color:#fff7e4;border-radius:.45cqw}
 #store .buy{height:55%;width:19.5%;top:31.9%;border-radius:1.6cqw}
 #store .buy::after{content:"";position:absolute;bottom:0;left:19.5%;width:61%;height:12%;border-radius:1cqw}
 #store .buy:hover::after{box-shadow:0 0 1.4cqw #faff81,inset 0 0 .8cqw #fff9}
 #store .category{left:0;width:10.7%;height:12.6%}
 #store .plus{top:6.8%;height:4.7%;width:2.65%;border-radius:.6cqw}
 </style>
 <span class="value" style="left:73.45%;width:5.1%"></span>
 <span class="value" style="left:85.8%;width:3.45%"></span>
 <button class="plus" style="left:78.5%" aria-label="Nhận thêm vàng"></button>
 <button class="plus" style="left:89.2%" aria-label="Nhận thêm kim cương"></button>
 <button id="storeBack" style="left:92.6%;top:5.5%;width:5.5%;height:13%" aria-label="Quay lại"></button>
 <button id="chestTab" class="category" style="top:26.9%;width:12.4%" aria-label="Rương"></button>
 <button id="skinTab" class="category" style="top:41.3%" aria-label="Trang phục"></button>
 <button id="itemTab" class="category" style="top:55.6%" aria-label="Vật phẩm"></button>
 ${chests.map((c, i) => '<button class="buy" style="left:' + (33.52 + i * 20.88) + '%" aria-label="' + c.name + " · " + c.price + ' kim cương"></button>').join("")}`;
  root.append(page);
  const btn = (id: string) => page.querySelector<HTMLButtonElement>("#" + id)!;
  const values = page.querySelectorAll<HTMLElement>(".value");
  function update() {
    values[0].textContent = fmt(data.gold);
    values[1].textContent = fmt(data.gems);
    values.forEach((el) => {
      el.style.fontSize =
        el.textContent!.length > 8
          ? ".82cqw"
          : el.textContent!.length > 5
            ? "1.12cqw"
            : "1.49cqw";
    });
  }
  function show(visible: boolean) {
    cabin.hidden = visible;
    page.hidden = !visible;
    syncFox();
    update();
    if (!visible)
      cabin
        .querySelector<HTMLButtonElement>("#shop")!
        .focus({ preventScroll: true });
  }
  cabin.querySelector<HTMLButtonElement>("#shop")!.onclick = () => show(true);
  btn("storeBack").onclick = () => show(false);
  btn("skinTab").onclick = skins;
  btn("itemTab").onclick = () => {
    const inventory = state.slots
      .map(
        (w, i) =>
          "QWE"[i] +
          " · " +
          (weaponName(foxSlots[i]) + (w ? "" : " · Chưa nhặt")),
      )
      .join("<br>");
    open(
      "Vật phẩm trong trận",
      inventory +
        "<br><br>Hộp máu trong túi · " +
        state.medkits +
        "/" +
        cfg.medkitLimit +
        "<br>Nhặt vũ khí và hộp máu trên đảo.",
    );
  };
  btn("chestTab").onclick = () =>
    open(
      "Rương kim cương",
      "Chọn một trong ba rương để xem giá và phần thưởng. Mỗi rương có ba mức vàng với cơ hội như nhau.",
    );
  page
    .querySelectorAll<HTMLButtonElement>(".plus")
    .forEach((button, i) => (button.onclick = () => reward(i)));
  page.querySelectorAll<HTMLButtonElement>(".buy").forEach((button, i) => {
    const c = chests[i];
    button.onclick = () => {
      if (data.gems < c.price) {
        open(
          c.name,
          "Bạn cần thêm " +
            (c.price - data.gems) +
            " kim cương để mở rương này.",
        );
        option("Xem rương bạc", () => reward(1));
        return;
      }
      open(
        c.name,
        "Giá mở · " +
          fmt(c.price) +
          " kim cương<br>Nhận ngẫu nhiên " +
          c.coins.map(fmt).join(" / ") +
          " vàng và " +
          storeShards[i] +
          " mảnh Cáo.<br>Số dư sau khi mở · " +
          fmt(data.gems - c.price) +
          " kim cương",
      );
      option("Xác nhận mở rương", () => {
        if (data.gems < c.price) return;
        const prize = c.coins[Math.floor(Math.random() * c.coins.length)];
        data.gems -= c.price;
        data.gold += prize;
        data.fox.shards += storeShards[i];
        refresh();
        open(
          "Đã mở " + c.name.toLowerCase(),
          "Bạn nhận được " +
            fmt(prize) +
            " vàng và " +
            storeShards[i] +
            " mảnh Cáo.<br>Còn lại " +
            fmt(data.gems) +
            " kim cương.",
        );
      });
    };
  });
  return { update, back: () => show(false), visible: () => !page.hidden };
}

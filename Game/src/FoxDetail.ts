import { mountUpgrade } from "./Upgrade";
import {
  fmt,
  cap,
  costs,
  foxHealth,
  foxDamage,
  foxSpeed,
  buckHealth,
  buckDamage,
  buckSpeed,
  gorillaHealth,
  gorillaDamage,
  gorillaCosts,
  gorillaSpeed,
  spent,
  completed,
  price,
  goldCosts,
  gearLevels,
  instinctLevel,
  milestone,
  points,
  improve,
  promote,
  required,
  type Progress,
  type UpgradeMenu,
} from "./Progress";
import art from "./fox-detail.png?inline";
import bullImg from "./buffalo.png?inline";
import apeImg from "./gorilla.png?inline";
import foxImg from "./fox.png?inline";
import characters from "../characters.json";
import cfg from "../weapons.json";
import { foxSlots, state, type Kind } from "./GameState";
import { grades, type Grade, totalDamage } from "./Quality";
import {
  heroId as activeHero,
  spear,
  gorillaSpear,
  charge,
  slam,
  type HeroId,
} from "./HeroKit";
import { keyOutCreamBg } from "./LobbyFox";

const { hero } = characters;

const isHeavy = (id: HeroId) => id === "buffalo" || id === "gorilla";
const heroLabel = (id: HeroId) =>
  id === "gorilla" ? "Khỉ đột" : id === "buffalo" ? "Trâu" : "Cáo";

function heroRange(id: HeroId, k: Kind, g: Grade) {
  const step = grades[g].step;
  if (id === "gorilla") {
    if (k === "Bow") return gorillaSpear.range + step * gorillaSpear.rangeStep;
    const base =
      k === "Bomb"
        ? cfg.player.gorilla.bombRange
        : cfg.player.gorilla.shotRange;
    return base * (1 + step * cfg.rangeStep);
  }
  if (id === "buffalo") {
    if (k === "Bomb") return cfg.player.buffalo.rollRanges[g];
    const base = k === "Bow" ? spear.range : cfg.player.buffalo.shotRange;
    return base * (1 + step * cfg.rangeStep);
  }
  if (k === "Bow") return cfg.player.fox.bowRange + step * cfg.player.fox.bowStep;
  if (k === "Shotgun")
    return cfg.player.fox.shotRange + step * cfg.player.fox.shotStep;
  return cfg.types.Bomb.range * (1 + step * cfg.rangeStep);
}

function heroDamage(id: HeroId, k: Kind, g: Grade, rank: number) {
  if (isHeavy(id) && k === "Bow")
    return spear.damage + cfg.damageStep * grades[g].step;
  return totalDamage(k, g, isHeavy(id) ? 1 : rank);
}

function heroWeaponLabel(id: HeroId, k: Kind) {
  if (isHeavy(id) && k === "Bow") return "Giáo";
  if (id === "buffalo" && k === "Bomb") return "Bom lăn";
  return cfg.types[k].name;
}

function heroCooldown(id: HeroId, k: Kind) {
  return isHeavy(id) && k === "Bow" ? spear.cooldown : cfg.types[k].cooldown;
}

export function mountFoxDetail(
  root: HTMLElement,
  roster: HTMLElement,
  menu: UpgradeMenu,
  data: { fox: Progress; gold: number; gems: number },
  open: (title: string, content: string) => void,
  reward: (i: number) => void,
  skins: () => void,
  selectHero: (target: HeroId) => void,
) {
  let viewing: HeroId = activeHero;
  const page = document.createElement("div");
  page.id = "foxDetail";
  page.hidden = true;
  page.dataset.hero = viewing;
  page.setAttribute("aria-label", "Thông tin nhân vật");
  const url = URL.createObjectURL(
    new Blob(
      [Uint8Array.from(atob(art.split(",")[1]), (c) => c.charCodeAt(0))],
      { type: "image/png" },
    ),
  );
  page.style.backgroundImage = "url(" + url + ")";
  page.style.setProperty("--foxArt", page.style.backgroundImage);
  page.innerHTML = `<style>
 #foxDetail{position:relative;width:min(100cqw,177.777778cqh);height:min(100cqh,56.25cqw);aspect-ratio:16/9;container-type:inline-size;background-size:100% 100%;color:#fff3cd;font-family:"Segoe UI",Arial,sans-serif;text-shadow:0 .13cqw .18cqw #43200a}
 #foxDetail [hidden]{display:none!important}
 #foxDetail .stageRoom{position:absolute;left:41.3%;top:17.8%;width:24.45%;height:55.2%;border-radius:43% 43% 7% 7% / 16% 16% 4% 4%;background:var(--art) 32% 55%/410% 165%;box-shadow:inset 0 0 0 .65cqw #603217,inset 0 0 1.3cqw 1cqw #32160688,0 0 0 .24cqw #ad7042}
 #foxDetail .foxDance{left:53.5%!important;top:14%!important;width:21.9cqw!important;z-index:1}
 #foxDetail .foxShadow{left:46%!important;top:70%!important;width:15%!important;z-index:1}
 #foxDetail .heroStage{position:absolute;left:53.5%;top:17%;height:60%;transform:translateX(-50%);pointer-events:none;z-index:2;filter:drop-shadow(0 .4cqw .5cqw #2e120588)}
 #foxDetail .foxStatic{position:absolute;left:53.5%;top:22%;width:18.5cqw;aspect-ratio:1;transform:translateX(-50%);border-radius:16%;border:.32cqw solid #f0bc6b;box-shadow:0 .4cqw .9cqw #28100499;object-fit:cover;object-position:50% 12%;pointer-events:none;z-index:2}
 #foxDetail .heroBanner{position:absolute;left:18.1%;top:11.6%;width:22.4%;height:15.2%;border-radius:1cqw;background:linear-gradient(180deg,#8d522c,#69381a);border:.2cqw solid #c78b4d;box-shadow:inset 0 .14cqw 0 #ffe09e55,0 .3cqw .6cqw #2b120677;display:grid;align-content:center;padding:0 1.1cqw;box-sizing:border-box;pointer-events:none;z-index:2}
 #foxDetail .heroBanner strong{font:900 2.15cqw/1.05 "Segoe UI",Arial,sans-serif;color:#ffe494;letter-spacing:.03cqw}
 #foxDetail .heroBanner span{font:700 1.12cqw/1.25 "Segoe UI",Arial,sans-serif;color:#f8dbb0;margin-top:.25cqw}
 #foxDetail::before{content:"";position:absolute;top:0;left:0;width:8%;height:15%;background:var(--foxArt) -12.1cqw top/149cqw 56.25cqw}
 #foxDetail #foxDetailBack{left:86.3%!important;top:1.6%!important;width:13.7%!important;height:9.7%!important;background:linear-gradient(120deg,#784426,#4c2613);font:bold 1.15cqw "Segoe UI",Arial,sans-serif;grid-template-columns:42% 58%;box-shadow:inset 0 0 0 .15cqw #a66c3d,0 .2cqw .55cqw #2b1309}
 .shopArrow{display:block;width:4cqw;height:3.95cqw;border-radius:.8cqw;background:var(--shop-art) -93.37cqw -3.2cqw/100cqw 56.25cqw}
 #foxDetail button,#foxDetail .value{position:absolute;padding:0;box-sizing:border-box;border:0;border-radius:.55cqw;display:grid;place-items:center;background:transparent;font:bold 1.45cqw "Segoe UI",Arial,sans-serif;color:inherit;text-shadow:inherit}
 #foxDetail button{cursor:pointer}
 #foxDetail button:hover,#foxDetail button:focus-visible{outline:.18cqw solid #fff2a6;box-shadow:0 0 .9cqw #ffc954,inset 0 0 1.2cqw #ffcb5555}
 #foxDetail .value{background:linear-gradient(#794526,#58301a);pointer-events:none}
 #foxDetail .paper{color:#603513;background:linear-gradient(100deg,#f8dfaf,#f6e4bf);font-size:1.18cqw;text-shadow:none;justify-content:start;padding-left:.3cqw}
 #foxDetail .stat{font:900 1.54cqw "Segoe UI",Arial,sans-serif;justify-content:end;padding-right:.36cqw}
 #foxDetail .weapon{background:linear-gradient(115deg,#764223,#a8683a 54%,#784124);box-shadow:inset 0 0 .42cqw #512811;border:.14cqw solid #d59b63;grid-template-rows:58% 21% 18%;font:900 1.25cqw "Segoe UI",Arial,sans-serif}
 #foxDetail .weapon i{background-position:center;background-repeat:no-repeat;background-size:contain;width:90%;height:98%;filter:drop-shadow(0 .2cqw .12cqw #321805aa)}
 #foxDetail .weapon small{font-size:.95cqw;color:#ffda95}
 #foxDetail #selectAction.pick{border:.24cqw solid #5a3410;border-radius:1.15cqw;background:linear-gradient(#ffcb53,#f4881e 72%,#d76114);box-shadow:inset 0 0 0 .22cqw #ffed87,0 .3cqw .6cqw #2e120499;color:#fffdf4;font:900 1.8cqw/1.05 "Segoe UI",Arial,sans-serif;text-shadow:0 .14cqw .2cqw #7c350c;align-content:center}
 #foxDetail #selectAction.pick small{font:700 1.02cqw/1 "Segoe UI",Arial,sans-serif;color:#fff2c2;margin-top:.2cqw}
 #panel p b{color:#346423}#panel p small{color:#754221;font:13px "Segoe UI",Arial,sans-serif;letter-spacing:normal}
 #panel:has(#miniUpgrades){width:min(385px,84vw);padding:14px;max-height:83dvh;overflow:auto}
 #panel:has(#miniUpgrades) h2{font-size:20px;margin:0}
 #panel:has(#miniUpgrades) p{margin:5px 0}
 #miniUpgrades strong{color:#693817;font:bold 18px "Segoe UI",Arial,sans-serif;letter-spacing:normal}
 #miniUpgrades .miniRow{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:4px 0}
 #panel .miniRow button{margin:0;padding:5px 2px;font:bold 13px/1.45 "Segoe UI",Arial,sans-serif}
 #panel .miniRow button span{color:#ffe19d}
 #panel .miniRow button.done{background:#326835;filter:none}
 #panel .miniRow i{display:block;height:46px;background:center/contain no-repeat}
 .miniNote{font-size:13px;margin:6px auto}
 @media(max-height:500px) and (orientation:landscape){
 #panel:has(#miniUpgrades){width:min(760px,90vw);max-width:none;display:grid;grid-template-columns:42% 58%;align-items:center;box-sizing:border-box;padding:10px}
 #panel:has(#miniUpgrades):not([open]){display:none}
 #panel:has(#miniUpgrades)>:not(#miniUpgrades){grid-column:1;margin:3px auto}
 #miniUpgrades{grid-column:2;grid-row:1/6;padding:0 8px}
 #panel:has(#miniUpgrades)>button{padding:6px}
 }
 #panel .statsTable{width:100%;font-size:14px;line-height:1.9;border-collapse:collapse}
 #panel .statsTable td{border-top:1px solid #ab753b66}
 #foxDetail .emptyGear{background:linear-gradient(165deg,#ac7545,#82512d 52%,#694024);border:.21cqw solid #593015;box-shadow:inset 0 0 0 .13cqw #dfa562,inset 0 0 1.2cqw #47210d,0 .2cqw .45cqw #47210d77;border-radius:1cqw;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:.3cqw 1cqw}
 #foxDetail .emptyGear i{width:25%;height:44%;display:grid;place-items:center;background:linear-gradient(#ffdf89,#aa6425 55%,#f8bd53);clip-path:polygon(50% 0,100% 24%,100% 76%,50% 100%,0 76%,0 24%)}
 #foxDetail .emptyGear i::before{content:"";width:89%;height:89%;clip-path:inherit;background:linear-gradient(#432311,#724325)}
 </style><div class="stageRoom"></div><div class="heroBanner" hidden><strong></strong><span></span></div>`;
  root.append(page);

  function makeStageCanvas(src: string) {
    const canvas = document.createElement("canvas");
    canvas.className = "heroStage";
    canvas.width = 864;
    canvas.height = 1152;
    canvas.hidden = true;
    const loader = new Image();
    loader.onload = () => keyOutCreamBg(canvas, loader, 864, 1152);
    loader.src = src;
    page.append(canvas);
    return canvas;
  }
  const bullStage = makeStageCanvas(bullImg);
  const apeStage = makeStageCanvas(apeImg);

  const foxStatic = document.createElement("img");
  foxStatic.className = "foxStatic";
  foxStatic.alt = "Cáo";
  foxStatic.src = foxImg;
  foxStatic.hidden = true;
  page.append(foxStatic);

  const heroBanner = page.querySelector<HTMLElement>(".heroBanner")!;
  const bannerTitle = heroBanner.querySelector("strong")!;
  const bannerSub = heroBanner.querySelector("span")!;

  // Tọa độ trên ảnh 1344 × 756, vùng chạm và chữ co giãn cùng ảnh.
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    action?: () => void,
    cls = "",
  ) {
    const el = document.createElement(action ? "button" : "div");
    el.className = (action ? "" : "value ") + cls;
    el.style.cssText = `left:${(100 * x) / 1344}%;top:${(100 * y) / 756}%;width:${(100 * w) / 1344}%;height:${(100 * h) / 756}%`;
    if (action) {
      el.setAttribute("aria-label", label);
      el.onclick = action;
    } else el.textContent = label;
    page.append(el);
    return el;
  }
  function back() {
    page.hidden = true;
    roster.hidden = false;
    roster
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  }
  const exit = box(0, 25, 104, 78, "Quay lại danh sách", back);
  exit.id = "foxDetailBack";
  exit.innerHTML = '<i class="shopArrow"></i><span>QUAY LẠI<br>BACK</span>';
  const coins = box(876, 31, 68, 32, ""),
    gems = box(1044, 31, 70, 32, "");
  box(943, 25, 42, 45, "Nhận thêm vàng", () => reward(0));
  box(1114, 25, 40, 45, "Nhận thêm kim cương", () => reward(1));
  const summary = () => {
    if (viewing === "gorilla") {
      open(
        "Khỉ đột · Cấp 1",
        `Máu · <b>${fmt(gorillaHealth[1])}</b>　|　Sát thương · <b>${fmt(gorillaDamage[1])}</b>　|　Tốc độ · <b>${gorillaSpeed}</b><br>Giáo lao tới, Bom ném gần nổ ngay (nửa đường kính Cáo), Shotgun 72° giống Trâu. Nội tại Da dày giảm ${Math.round(characters.gorilla.armor * 100)}% sát thương.<br><small>Trong trận đấu hiện tại: ${characters.gorilla.hp} HP · ${characters.gorilla.speed} ô/giây trên cạn.</small>`,
      );
      menu.option("Xem bảng chỉ số Khỉ đột · Cấp 1 – 20", showGorillaTable);
      return;
    }
    if (viewing === "buffalo") {
      open(
        "Trâu (Buck) · Cấp 1",
        `Máu · <b>${fmt(buckHealth[1])}</b>　|　Sát thương · <b>${fmt(buckDamage[1])}</b>　|　Tốc độ · <b>${buckSpeed}</b><br>Đánh trúng địch để kích hoạt Hưng phấn: chạy nhanh hơn và giảm hồi chiêu vũ khí.<br><small>Trong trận đấu hiện tại: 100 HP · ${characters.buffalo.speed} ô/giây (${characters.buffalo.frenzySpeed} ô/giây khi Hưng phấn).</small>`,
      );
      menu.option("Xem bảng chỉ số Buck · Cấp 1 – 20", showBuckTable);
      return;
    }
    open(
      "Cáo · Cấp " + data.fox.level,
      `Máu · <b>${fmt(foxHealth[data.fox.level])}</b>　|　Sát thương · <b>${fmt(foxDamage[data.fox.level])}</b>　|　Tốc độ · <b>${foxSpeed}</b><br>Nhặt nhanh cả vũ khí và hộp máu. Bấm từng vũ khí để xem các phẩm chất.<br><small>Trong trận đấu hiện tại: 100 HP · 4 ô/giây trên cạn · 2 ô/giây dưới nước.</small>`,
    );
  };
  const stat = (
    k: Kind,
    g: Grade,
    rank = data.fox.weapons[k],
    target: HeroId = viewing,
  ) =>
    heroDamage(target, k, g, rank).toLocaleString("vi-VN", {
      maximumFractionDigits: 1,
    });
  const showBuckTable = () => {
    open(
      "Chỉ số Trâu (Buck) · Cấp 1 – 20",
      '<div style="max-height:46dvh;overflow:auto"><table class="statsTable"><tr><th>Cấp</th><th>Máu</th><th>ST</th><th>Tốc</th><th>Mảnh</th></tr>' +
        costs
          .slice(1)
          .map(
            (n, i) =>
              '<tr style="' +
              (i === 0 ? "background:#dcf5c6;font-weight:bold" : "") +
              '"><td>' +
              (i + 1) +
              (i + 1 >= 17 ? "*" : "") +
              "</td><td>" +
              fmt(buckHealth[i + 1]) +
              "</td><td>" +
              fmt(buckDamage[i + 1]) +
              "</td><td>" +
              buckSpeed +
              "</td><td>" +
              fmt(n) +
              "</td></tr>",
          )
          .join("") +
        "</table></div><small>* Cấp 17–20 là chỉ số ước tính.</small>",
    );
    menu.option("Quay lại", upgrade);
  };
  const showGorillaTable = () => {
    open(
      "Chỉ số Khỉ đột · Cấp 1 – 20",
      '<div style="max-height:46dvh;overflow:auto"><table class="statsTable"><tr><th>Cấp</th><th>Máu</th><th>ST</th><th>Tốc</th><th>Mảnh</th></tr>' +
        gorillaCosts
          .slice(1)
          .map(
            (n, i) =>
              '<tr style="' +
              (i === 0 ? "background:#dcf5c6;font-weight:bold" : "") +
              '"><td>' +
              (i + 1) +
              "</td><td>" +
              fmt(gorillaHealth[i + 1]) +
              "</td><td>" +
              fmt(gorillaDamage[i + 1]) +
              "</td><td>" +
              gorillaSpeed +
              "</td><td>" +
              fmt(n) +
              "</td></tr>",
          )
          .join("") +
        "</table></div>",
    );
    menu.option("Quay lại", upgrade);
  };
  const upgrade = () => {
    if (viewing !== "fox") {
      open(
        heroLabel(viewing) + " · Nâng cấp",
        "Lộ trình nâng cấp cho " +
          heroLabel(viewing) +
          " sẽ sớm ra mắt.<br>Hiện tại bạn có thể nâng cấp Cáo từ cấp 1 đến cấp 20.",
      );
      if (viewing === "buffalo")
        menu.option("Xem bảng chỉ số Buck · Cấp 1 – 20", showBuckTable);
      else
        menu.option("Xem bảng chỉ số Khỉ đột · Cấp 1 – 20", showGorillaTable);
      return;
    }
    const p = data.fox,
      level = p.level,
      cost = required(p);
    const missing = Math.max(0, cost - p.shards);
    const header = cost
      ? "Cáo · Cấp " + level + " → " + (level + 1)
      : "Cáo · Cấp tối đa " + cap;
    const ratio = cost ? Math.min(100, (100 * p.shards) / cost) : 100;
    open(
      header,
      "<b>" +
        fmt(p.shards) +
        " mảnh Cáo</b>" +
        (cost ? " / " + fmt(cost) + " cần dùng" : "") +
        '<span style="display:block;width:260px;max-width:100%;height:12px;border-radius:10px;background:#6d3921;overflow:hidden;margin:9px auto"><span style="display:block;height:100%;background:linear-gradient(#b4ee62,#4d9624);width:' +
        ratio +
        '%"></span></span>' +
        (missing
          ? "Còn thiếu " +
            fmt(missing) +
            " mảnh. Mở rương ở sảnh hoặc cửa hàng để nhận thêm."
          : cost
            ? "Sau nâng cấp còn " + fmt(p.shards - cost) + " mảnh."
            : "Đã đạt cấp cao nhất.") +
        "<br><small>Tổng chi phí từ cấp 1 đến cấp " +
        level +
        " · " +
        fmt(spent(level)) +
        " mảnh</small>",
    );
    if (cost) {
      const panel = root.querySelector<HTMLDialogElement>("#panel")!;
      const wrap = document.createElement("div");
      wrap.id = "miniUpgrades";
      const count = completed(p);
      const remaining = foxSlots.reduce((sum, k) => sum + price(p, k), 0);
      const note =
        remaining > data.gold
          ? "Thiếu " + fmt(remaining - data.gold) + " vàng để nâng đủ 3 món."
          : remaining
            ? "Còn cần " + fmt(remaining) + " vàng. Bấm từng món để nâng."
            : missing
              ? "Đã nâng đủ vũ khí. Cần thêm mảnh Cáo."
              : "Đã đủ điều kiện nâng cấp Cáo.";
      wrap.innerHTML =
        "<strong>Vũ khí · " +
        count +
        '/3</strong><div style="font-weight:bold;color:#814007">Ví · ' +
        fmt(data.gold) +
        ' vàng</div><div class="miniRow"></div><div class="miniNote">' +
        note +
        "<br>Điểm kỹ năng · " +
        points(level) +
        (milestone(level + 1)
          ? "　|　Cấp " + (level + 1) + " · " + milestone(level + 1)
          : "") +
        "</div>";
      for (const [i, k] of foxSlots.entries()) {
        const done = p.weapons[k] > level,
          g = state.slots[i]?.grade ?? "gold";
        const button = document.createElement("button");
        button.dataset.weapon = k;
        const amount = price(p, k);
        button.disabled = done || data.gold < amount;
        button.classList.toggle("done", done);
        button.innerHTML =
          '<i style="background-image:var(--' +
          k +
          "-" +
          g +
          ')"></i>' +
          cfg.types[k].name +
          " · C" +
          p.weapons[k] +
          "<br><span>" +
          stat(k, g, p.weapons[k], "fox") +
          (done ? " ST" : " → " + stat(k, g, level + 1, "fox")) +
          "</span><br>" +
          (done ? "✓ Đã nâng" : fmt(amount) + " vàng");
        button.onclick = () => {
          if (improve(data, k, level)) {
            menu.refresh();
            upgrade();
          }
        };
        wrap.querySelector(".miniRow")!.append(button);
      }
      panel.insertBefore(wrap, panel.querySelector("button"));
      menu.option(
        "Dùng " + fmt(cost) + " mảnh để nâng cấp",
        () => {
          if (!promote(p, level)) return;
          menu.refresh();
          open(
            "Cáo đã lên cấp " + p.level,
            "Máu · <b>" +
              fmt(foxHealth[p.level]) +
              "</b>　|　Sát thương · <b>" +
              fmt(foxDamage[p.level]) +
              "</b>　|　Tốc độ · <b>" +
              foxSpeed +
              "</b><br>Còn " +
              fmt(p.shards) +
              " mảnh Cáo." +
              (milestone(p.level) ? "<br>" + milestone(p.level) : "") +
              (p.level === cap ? " Đã đạt cấp tối đa." : ""),
          );
          if (p.level < cap) menu.option("Xem cấp tiếp theo", upgrade);
        },
        !!missing || count < 3,
      );
    }
    menu.option("Xem bảng chỉ số & chi phí", () => {
      open(
        "Chỉ số Cáo · Cấp 1 – 20",
        '<div style="max-height:46dvh;overflow:auto"><table class="statsTable"><tr><th>Cấp</th><th>Máu</th><th>ST</th><th>Tốc</th><th>Mảnh</th><th>Vàng</th></tr>' +
          costs
            .slice(1)
            .map(
              (n, i) =>
                '<tr style="' +
                (i + 1 === level + 1
                  ? "background:#ffe49b;font-weight:bold"
                  : i + 1 === level
                    ? "background:#dcf5c6;font-weight:bold"
                    : "") +
                '"><td>' +
                (i + 1) +
                (i + 1 >= 17 ? "*" : "") +
                "</td><td>" +
                fmt(foxHealth[i + 1]) +
                "</td><td>" +
                fmt(foxDamage[i + 1]) +
                "</td><td>" +
                foxSpeed +
                "</td><td>" +
                fmt(n) +
                "</td><td>" +
                fmt(goldCosts[i + 1]) +
                "</td></tr>",
            )
            .join("") +
          "</table></div><small>* Cấp 17–20 là chỉ số ước tính. Tổng mảnh · " +
          fmt(spent(cap)) +
          " · Tổng vàng · " +
          fmt(goldCosts.reduce<number>((a, b) => a + b, 0)) +
          "</small>",
      );
      menu.option("Quay lại", upgrade);
    });
  };
  const items = () => {
    const level = viewing === "fox" ? data.fox.level : 1;
    open(
      "Vật phẩm",
      `Hộp máu đang mang · ${state.medkits}/${cfg.medkitLimit}<br>Mỗi hộp hồi tối đa ${cfg.heal} HP. Có thể dùng khi đang di chuyển.<br>Đã mở ${gearLevels.filter((n) => level >= n).length}/4 ô trang bị. Các ô vẫn để trống.<br>Điểm kỹ năng · ${points(level)}`,
    );
  };
  const weapons = () =>
    open(
      "Vũ khí của " + heroLabel(viewing),
      foxSlots
        .map(
          (k, i) =>
            `${i + 1} · ${heroWeaponLabel(viewing, k)} · ${
              viewing === activeHero && state.slots[i]
                ? grades[state.slots[i]!.grade].name
                : "Mặc định Vàng"
            }`,
        )
        .join("<br>") + "<br><br>Chạm thẻ vũ khí bên phải để so sánh chỉ số.",
    );
  const tree = mountUpgrade(
    root,
    page,
    data,
    menu,
    open,
    reward,
    upgrade,
    items,
    weapons,
    skins,
  );
  const openUpgradeScreen = () => (viewing === "fox" ? tree.show() : upgrade());
  [summary, openUpgradeScreen, items, weapons, skins].forEach((fn, i) =>
    box(
      22,
      144 + i * 120,
      144,
      109,
      ["Thông tin", "Nâng cấp", "Vật phẩm", "Vũ khí", "Trang phục"][i],
      fn,
    ),
  );
  const lv = box(322, 219, 32, 27, "");
  lv.style.background = "#814121";
  const meter = box(362, 217, 143, 25, "");
  meter.style.fontSize = "1.06cqw";
  const bonus = Math.round((hero.pickupSpeed - 1) * 100);
  const passiveBox = box(
    360,
    293,
    145,
    51,
    "NỘI TẠI\nNhanh tay",
    undefined,
    "paper",
  );
  passiveBox.style.whiteSpace = "pre-line";
  const skillBox = box(
    360,
    369,
    145,
    51,
    "KỸ NĂNG\nLướt",
    undefined,
    "paper",
  );
  skillBox.style.whiteSpace = "pre-line";
  box(310, 287, 230, 65, "Nội tại", () => {
    if (viewing === "gorilla") {
      open(
        "Nội tại · Da dày",
        `Giảm ${Math.round(characters.gorilla.armor * 100)}% sát thương nhận vào từ mọi nguồn, giúp trụ vững trong giao tranh cận chiến.`,
      );
      return;
    }
    if (viewing === "buffalo") {
      open(
        "Nội tại · Hưng phấn",
        `Đánh trúng kẻ địch kích hoạt Hưng phấn trong ${characters.buffalo.frenzyDuration} giây.<br>Tăng tốc độ chạy từ ${characters.buffalo.speed} lên ${characters.buffalo.frenzySpeed} ô/giây và tăng tốc hồi chiêu vũ khí ${Math.round((characters.buffalo.frenzyCooldownRate - 1) * 100)}% (~giảm ${Math.round((1 - 1 / characters.buffalo.frenzyCooldownRate) * 100)}% hồi chiêu).`,
      );
      return;
    }
    open(
      "Nội tại · Nhanh tay",
      `Tốc độ nhặt đồ +${bonus}%.<br>Nhặt vũ khí và hộp máu trong ${(cfg.channelSeconds / hero.pickupSpeed).toFixed(2)} giây. Có thể nhặt nhiều món cùng lúc.`,
    );
  });
  box(310, 362, 230, 65, "Kỹ năng", () => {
    if (viewing === "gorilla") {
      open(
        "Kỹ năng · Nhảy dậm",
        `Lao tới ${slam.range} ô rồi giậm xuống gây ${slam.damage} sát thương, đẩy lùi và hất tung kẻ địch trong bán kính ${slam.radius} ô (bằng bom của Cáo).<br>Hồi ${slam.cooldown} giây. Nhấn R hoặc kéo nút Nhảy dậm. Không dùng được dưới nước.`,
      );
      return;
    }
    if (viewing === "buffalo") {
      open(
        "Kỹ năng · Húc",
        `Lấy đà ${charge.windup} giây rồi húc ${charge.range} ô, gây ${charge.damage} sát thương và hất tung kẻ địch.<br>Hồi ${charge.cooldown} giây. Nhấn R hoặc kéo nút Húc. Không dùng được dưới nước.`,
      );
      return;
    }
    open(
      "Kỹ năng · Lướt",
      `Lướt ${hero.dash.range} ô · Hồi ${hero.dash.cooldown} giây.<br>Nhấn R hoặc kéo và thả nút lướt. Không thể lướt dưới nước.`,
    );
  });
  // Năm vị trí dự phòng, chưa gắn vật phẩm hoặc hành động.
  const slots = box(225, 445, 302, 195, "", undefined, "emptyGear");
  slots.setAttribute("aria-label", "5 ô trang bị trống");
  const primal = box(1000, 414, 242, 31, "");
  primal.style.fontSize = "1.09cqw";
  const stageBadge = box(626, 578, 182, 32, "ĐANG SỬ DỤNG");
  stageBadge.style.fontSize = "1.12cqw";
  box(490, 655, 68, 74, "Đổi màu vòng chân", skins);
  const selectBtn = box(578, 650, 273, 83, "Chọn nhân vật", () =>
    selectHero(viewing),
  );
  selectBtn.id = "selectAction";
  const damageText = box(1007, 208, 277, 34, "", undefined, "stat");
  const health = box(1184, 121, 100, 34, "100", undefined, "stat");
  const speed = box(1184, 295, 100, 34, "4 ô/s", undefined, "stat");
  health.style.color = "#b8f2ff";
  damageText.style.color = "#ffb4a6";
  speed.style.color = "#d1fc82";
  box(912, 115, 382, 80, "Máu tối đa", summary);
  box(912, 203, 382, 80, "Sát thương", weapons);
  box(912, 291, 382, 80, "Tốc độ", summary);
  box(905, 379, 388, 80, "Bản năng", () =>
    open(
      "Bản năng",
      viewing === "fox" && data.fox.level >= instinctLevel
        ? "Đã mở ô nội tại phụ. Chưa có kỹ năng gắn vào ô này."
        : "Mở ô nội tại phụ ở cấp 12.",
    ),
  );
  function info(k: Kind) {
    const id = viewing;
    const hvy = isHeavy(id);
    const rows = (Object.keys(grades) as Grade[])
      .map(
        (g) =>
          `<tr><td>${grades[g].name}</td><td>${stat(k, g, data.fox.weapons[k], id)}</td><td>${+heroRange(id, k, g).toFixed(1)} ô</td></tr>`,
      )
      .join("");
    const desc =
      k === "Shotgun"
        ? `Tổng khi trúng đủ 7 viên ở cự ly gần (góc ${hvy ? cfg.player.buffalo.arc : cfg.player.fox.arc}°).`
        : k === "Bomb"
          ? id === "gorilla"
            ? `Bom ném gần nổ ngay khi chạm đất, đường kính nổ ${cfg.player.gorilla.bombRadius * 2} ô (bằng 1/2 bom của Cáo).`
            : id === "buffalo"
              ? `Bom lăn tốc độ ${cfg.player.buffalo.rollSpeed} ô/giây, nổ ngay khi chạm địch hoặc hết tầm, đường kính nổ ${cfg.player.buffalo.bombRadius * 2} ô (bằng 1/2 bom của Cáo).`
              : "Sát thương tối đa tại tâm vụ nổ."
          : id === "gorilla"
            ? "Cầm giáo lao thẳng tới mục tiêu trong tầm, dừng và gây sát thương + đẩy lùi khi trúng địch."
            : id === "buffalo"
              ? "Xoay giáo 360° quanh Trâu, gây sát thương và đẩy lùi mục tiêu trong tầm."
              : "Mũi tên dừng khi trúng mục tiêu đầu tiên.";
    open(
      heroWeaponLabel(id, k) +
        " · Cấp " +
        (hvy ? 1 : data.fox.weapons[k]) +
        " · Hồi " +
        heroCooldown(id, k) +
        " giây",
      `<table class="statsTable"><tr><th>Phẩm chất</th><th>Sát thương</th><th>Tầm</th></tr>${rows}</table>` +
        desc,
    );
  }
  const cards = foxSlots.map((k, i) =>
    box(
      916 + 139 * i,
      504,
      112,
      115,
      cfg.types[k].name,
      () => info(k),
      "weapon",
    ),
  );
  const tag = box(1190, 635, 119, 31, "");
  tag.style.fontSize = "1.12cqw";
  box(1070, 634, 240, 100, "Nâng cấp nhân vật", openUpgradeScreen);
  function update() {
    tree.update();
    const id = viewing;
    const hvy = isHeavy(id);
    const isCurrent = id === activeHero;
    page.dataset.hero = id;
    heroBanner.hidden = id === "fox";
    if (id === "buffalo") {
      bannerTitle.textContent = "TRÂU / BUFFALO";
      bannerSub.textContent = "Chiến Binh / Iron Charger";
    } else if (id === "gorilla") {
      bannerTitle.textContent = "KHỈ ĐỘT / GORILLA";
      bannerSub.textContent = "Đấu Sĩ / Ground Breaker";
    }
    bullStage.hidden = id !== "buffalo";
    apeStage.hidden = id !== "gorilla";
    foxStatic.hidden = id !== "fox" || activeHero === "fox";
    const p = data.fox,
      level = id === "fox" ? p.level : 1,
      cost = id === "fox" ? required(p) : 0;
    lv.textContent = String(level);
    passiveBox.textContent =
      id === "gorilla"
        ? "NỘI TẠI\nDa dày"
        : id === "buffalo"
          ? "NỘI TẠI\nHưng phấn"
          : "NỘI TẠI\nNhanh tay";
    skillBox.textContent =
      id === "gorilla"
        ? "KỸ NĂNG\nNhảy dậm"
        : id === "buffalo"
          ? "KỸ NĂNG\nHúc"
          : "KỸ NĂNG\nLướt";
    health.textContent =
      id === "gorilla"
        ? fmt(gorillaHealth[1])
        : id === "buffalo"
          ? fmt(buckHealth[1])
          : fmt(foxHealth[level]);
    speed.textContent =
      id === "gorilla"
        ? String(gorillaSpeed)
        : id === "buffalo"
          ? String(buckSpeed)
          : String(foxSpeed);
    stageBadge.textContent = isCurrent ? "ĐANG SỬ DỤNG" : "CHƯA CHỌN";
    stageBadge.style.background = isCurrent
      ? "linear-gradient(#53852d,#32591b)"
      : "linear-gradient(#794526,#58301a)";
    selectBtn.classList.toggle("pick", !isCurrent);
    selectBtn.innerHTML = isCurrent ? "" : "CHỌN NHÂN VẬT<small>SELECT</small>";
    selectBtn.setAttribute(
      "aria-label",
      isCurrent ? "Đã chọn · Quay về sảnh" : "Chọn nhân vật " + heroLabel(id),
    );
    const unlocks = [...gearLevels, instinctLevel];
    const text = unlocks.map(
      (n, i) =>
        (i === 4 ? "Bản năng" : "Ô " + (i + 1)) +
        (level >= n ? " đã mở" : " mở ở cấp " + n),
    );
    slots.setAttribute("aria-label", text.join(", "));
    slots.innerHTML = unlocks
      .map(
        (n, i) =>
          '<i title="' +
          text[i] +
          '" style="opacity:' +
          (level >= n ? 1 : 0.5) +
          '"></i>',
      )
      .join("");
    primal.textContent =
      id !== "fox"
        ? "KHÓA · CẤP 12"
        : p.level >= instinctLevel
          ? "ĐÃ MỞ · Ô TRỐNG"
          : "KHÓA · CẤP 12";
    tag.textContent =
      id !== "fox"
        ? "SẮP RA MẮT"
        : cost
          ? completed(p) < 3
            ? "Vũ khí " + completed(p) + "/3"
            : "Cấp " + p.level + " → " + (p.level + 1)
          : "TỐI ĐA";
    meter.textContent =
      id !== "fox"
        ? "CẤP 1"
        : cost
          ? fmt(p.shards) + " / " + fmt(cost)
          : "TỐI ĐA";
    meter.style.background =
      id !== "fox"
        ? "#633515"
        : "linear-gradient(90deg,#528925 " +
          (cost ? Math.min(100, (100 * p.shards) / cost) : 100) +
          "%,#633515 0)";
    tag.style.background =
      id === "fox" && cost && completed(p) === 3 ? "#43731b" : "#794526";
    [coins, gems].forEach((el, i) => {
      el.textContent = fmt(i ? data.gems : data.gold);
      el.style.fontSize =
        el.textContent.length > 8
          ? ".79cqw"
          : el.textContent.length > 5
            ? "1.06cqw"
            : "1.43cqw";
    });
    const values = foxSlots.map((k, i) => {
      const g = isCurrent ? (state.slots[i]?.grade ?? "gold") : "gold";
      const dmg = stat(k, g, p.weapons[k], id);
      const artKey = hvy && k === "Bow" ? "Spear-" + g : k + "-" + g;
      const rankLabel = hvy ? "C1" : "C" + p.weapons[k];
      cards[i].innerHTML =
        `<i style="background-image:var(--${artKey})"></i>${heroWeaponLabel(id, k).toUpperCase()}<small>${rankLabel} · ${dmg} ST</small>`;
      cards[i].setAttribute("aria-label", heroWeaponLabel(id, k));
      return dmg;
    });
    damageText.textContent =
      id === "fox"
        ? fmt(foxDamage[level])
        : id === "buffalo"
          ? fmt(buckDamage[1])
          : fmt(gorillaDamage[1]);
    damageText.style.fontSize = "1.54cqw";
    damageText.style.justifyContent = "end";
  }
  return {
    back: () => (tree.visible() ? tree.back() : back()),
    update,
    visible: () => !page.hidden || tree.visible(),
    show(target: HeroId = activeHero) {
      viewing = target;
      roster.hidden = true;
      page.hidden = false;
      update();
      exit.focus({ preventScroll: true });
    },
  };
}

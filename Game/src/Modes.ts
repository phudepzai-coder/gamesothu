import sheet from "./modes.png?inline";

const choices = [
  ["SOLO", "1 người", "Sinh tồn cá nhân", 774, 344],
  ["DUO", "2 người", "Phối hợp cùng đồng đội", 933, 344],
  ["TEAM 4", "4 người", "Sinh tồn theo đội", 1094, 344],
] as const;

export function mountModes(root: HTMLElement) {
  const cabin = root.querySelector("#cabin")!;
  const toggle = document.createElement("button");
  toggle.id = "chooseMode";
  toggle.setAttribute("aria-haspopup", "dialog");
  cabin.querySelector("#east")!.append(toggle);
  const dialog = document.createElement("dialog");
  dialog.id = "modes";
  dialog.setAttribute("aria-labelledby", "modeTitle");
  root.append(dialog);
  dialog.innerHTML = `
 <style>
 #cabin #chooseMode{right:2.8%;bottom:2.5%;width:20.9%;height:14.3%;border:.22cqw solid #542810;background:linear-gradient(#be8352,#824823 37%,#663418);box-shadow:inset 0 0 0 .14cqw #e1a461,0 .3cqw .5cqw #32180380;display:grid;grid-template-columns:1fr 1fr;align-items:center;padding:.25cqw .55cqw .52cqw;gap:.24cqw;text-shadow:0 .12cqw .16cqw #562509;font:bold 1.32cqw Arial}
 #chooseMode span{grid-column:1/3}
 #chooseMode b,#chooseMode i{font:800 1.16cqw Arial;display:grid;align-content:center;height:100%;margin:0;border-radius:.6cqw}
 #chooseMode b{color:#522b14;background:#ffe5b9;text-shadow:none;box-shadow:inset 0 0 .4cqw #aa642e}
 #chooseMode i{background:linear-gradient(#ffcb55,#f68c1c);border:.12cqw solid #ffe991;box-shadow:0 .2cqw .15cqw #61320c}
 #modes{width:min(84vw,139dvh,850px);max-width:94vw;max-height:95dvh;padding:0;border:none;border-radius:1.35em;background:none;container-type:inline-size;color:#fff7e7;overflow:visible}
 #modes::backdrop{background:#1f0c03a8}
 #modes article{margin:0 .8cqw;border-radius:2.3cqw;background:repeating-linear-gradient(4deg,#ffffff04 0 2px,transparent 2px 15px),linear-gradient(120deg,#995c33,#7d4420 55%,#9a5b2f);box-shadow:0 .8cqw 2cqw #1f080593,inset 0 0 0 .37cqw #542711,inset 0 0 0 .7cqw #bb7b49;padding-bottom:3.6cqw}
 #modes h2{position:relative;text-align:center;margin:0 -.8cqw;padding:1.8cqw 0 1.4cqw;font:900 3.5cqw Arial;text-shadow:0 .24cqw .2cqw #552807;background:linear-gradient(#bb8050,#9c5d33);border-radius:2cqw;border:.4cqw solid #653419;box-shadow:inset 0 0 0 .3cqw #dea26a,0 .6cqw .75cqw #47200888}
 #modes small{color:#ffda9e;font:bold 1.9cqw Arial;letter-spacing:.24cqw;margin:.35cqw 0 0}
 #modes button{cursor:pointer;font-family:"Segoe UI",Arial,sans-serif;border:0}
 #modes #closeModes{position:absolute;right:1.9cqw;top:1.2cqw;background:none;font:bold 6cqw/1 Arial;color:#592b12;text-shadow:0 .2cqw #eeb87c}
 #modes nav{display:grid;grid-template-columns:repeat(3,1fr);gap:2.8cqw;margin:4.5cqw 4.2cqw 3.8cqw}
 #modes .choice{position:relative;background:linear-gradient(#fff1d7,#f8e7c9);color:#442711;border-radius:2cqw;padding:1cqw 1cqw 1.8cqw;box-shadow:0 .55cqw .7cqw #35150988,inset 0 0 0 .26cqw #ffe9be;font-size:1.64cqw;transition:transform .15s}
 #modes .choice:hover{transform:translateY(-.5cqw)}
 #modes .choice[aria-pressed=true]{background:linear-gradient(#ffd266,#ffeaac);outline:.45cqw solid #fff4a3;box-shadow:0 0 2.4cqw #ffb522,inset 0 0 0 .4cqw #f7a12d}
 .choice .art{display:block;aspect-ratio:131/136;background-size:1025.955% auto;border-radius:1.4cqw;box-shadow:inset 0 0 0 .2cqw #a16a3880}
 #modes .choice b{display:block;margin:1.45cqw 0 .65cqw;color:inherit;font-size:2.32cqw}
 .choice em{position:absolute;top:-.75cqw;left:16%;width:68%;background:linear-gradient(#fff2ac,#ffb62c);border:.2cqw solid #be741b;padding:1.2cqw 0;border-radius:.85cqw;font:bold 1.6cqw Arial}
 #modes .controls{position:relative;display:flex;justify-content:center;align-items:center}
 #modes #confirmMode{font:bold 2.85cqw Arial;color:white;background:linear-gradient(#86d44e,#329637);border-radius:1.6cqw;border:.38cqw solid #245816;box-shadow:inset 0 0 0 .28cqw #a2e57b,0 .55cqw #47220d99;text-shadow:0 .2cqw #27511c;padding:1.6cqw 5.4cqw}
 #modes #confirmMode:hover{filter:brightness(1.14)}
 #modes label{position:absolute;right:4cqw;display:flex;align-items:center;font:bold 1.96cqw Arial;gap:.7cqw;cursor:pointer}
 #modes input{width:3.6cqw;height:3.6cqw;accent-color:#499737;margin:0}
 #modes label:has(:disabled){opacity:.55}
 @media(max-aspect-ratio:1/1){#modes{width:94vw}}
 </style>
 <article>
 <h2 id="modeTitle">CHỌN CHẾ ĐỘ CHƠI<small>SELECT GAME MODE</small><button id="closeModes" aria-label="Đóng">×</button></h2>
 <nav>${choices.map(([name, size, desc, x, y], i) => `<button class="choice"><span class="art" style="background-position:${(100 * x) / (1344 - 131)}% ${(100 * y) / (756 - 136)}%"></span>${i === 2 ? "<em>KHUYÊN DÙNG</em>" : ""}<b>${name} · ${size}</b>${desc}</button>`).join("")}</nav>
 <div class="controls"><button id="confirmMode">XÁC NHẬN</button><label><input type="checkbox">Tự động ghép đội</label></div>
 </article>`;
  const cards = Array.from(
    dialog.querySelectorAll<HTMLButtonElement>(".choice"),
  );
  const auto = dialog.querySelector("input")!;
  const key = "island-mode-v1";
  let saved = 0,
    fill = false,
    current = 0;
  try {
    const data = JSON.parse(localStorage.getItem(key) || "{}");
    if (Number.isInteger(data.mode) && choices[data.mode]) {
      saved = data.mode;
      fill = !!data.fill;
    }
  } catch {}
  function render() {
    toggle.innerHTML =
      "<span>CHẾ ĐỘ / MODE</span><b>" +
      choices[saved][0] +
      "</b><i>ĐỔI CHẾ ĐỘ</i>";
  }
  function select(i: number) {
    current = i;
    cards.forEach((card, j) =>
      card.setAttribute("aria-pressed", String(i === j)),
    );
    auto.disabled = i === 0;
    if (!i) auto.checked = false;
  }
  cards.forEach((card, i) => {
    card.querySelector<HTMLElement>(".art")!.style.backgroundImage =
      "url(" + sheet + ")";
    card.onclick = () => select(i);
  });
  toggle.onclick = () => {
    auto.checked = fill;
    select(saved);
    dialog.showModal();
    cards[saved].focus({ preventScroll: true });
  };
  dialog.querySelector<HTMLButtonElement>("#closeModes")!.onclick = () =>
    dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  dialog.querySelector<HTMLButtonElement>("#confirmMode")!.onclick = () => {
    saved = current;
    fill = auto.checked && !auto.disabled;
    try {
      localStorage.setItem(key, JSON.stringify({ mode: saved, fill }));
    } catch {}
    render();
    dialog.close();
  };
  render();
}


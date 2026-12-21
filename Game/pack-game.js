import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
const tag =
  /<script type="module" crossorigin src="\/(assets\/[^"]+\.js)"><\/script>/;
const js = readFileSync("dist/" + html.match(tag)[1], "utf8");
mkdirSync("../Run Game", { recursive: true });
writeFileSync(
  "../Run Game/game.webmanifest",
  JSON.stringify(
    {
      name: "Đảo Bình Minh",
      short_name: "Đảo Bình Minh",
      lang: "vi",
      start_url: "./Choi%20Game.html",
      scope: "./",
      display: "fullscreen",
      orientation: "landscape",
      background_color: "#103533",
      theme_color: "#103533",
    },
    null,
    2,
  ),
);
writeFileSync(
  "../Run Game/Choi Game.html",
  html
    .replace(
      '<meta charset="utf-8" />',
      '<link rel="manifest" href="./game.webmanifest">',
    )
    .replace(
      tag,
      () =>
        '<meta charset="utf-8"><script type="module">' +
        js.replace(/<\/script/gi, "<\\/script") +
        "</script>",
    ),
);

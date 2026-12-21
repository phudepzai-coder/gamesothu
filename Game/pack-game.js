import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
const tag =
  /<script type="module" crossorigin src="\/(assets\/[^"]+\.js)"><\/script>/;
const js = readFileSync("dist/" + html.match(tag)[1], "utf8");
mkdirSync("../Run Game", { recursive: true });
writeFileSync(
  "../Run Game/Choi Game.html",
  html
    .replace('<meta charset="utf-8" />', "")
    .replace(
      tag,
      () =>
        '<meta charset="utf-8"><script type="module">' +
        js.replace(/<\/script/gi, "<\\/script") +
        "</script>",
    ),
);


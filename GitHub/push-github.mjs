import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const repo = "https://github.com/phudepzai-coder/gamesothu.git";
const root = process.cwd().replaceAll("\\", "/");
const options = ["-c", "safe.directory=" + root, "-c", "core.safecrlf=false"];
function run(exe, args, read = false, allowed = [0]) {
  const r = spawnSync(exe, args, {
    encoding: "utf8",
    stdio: read ? ["inherit", "pipe", "inherit"] : "inherit",
  });
  if (r.error) throw r.error;
  if (!allowed.includes(r.status))
    throw Error(exe + " không chạy thành công. Không ép ghi đè lịch sử.");
  return r.stdout?.trim() || "";
}
const git = (...args) => run("git", [...options, ...args]);
const query = (...args) => run("git", [...options, ...args], true);
const config = (k) =>
  run("git", [...options, "config", "--get", k], true, [0, 1]);
const npm = (...args) =>
  run("cmd.exe", ["/d", "/c", "npm.cmd", "--prefix", "Game", ...args]);

function publish() {
  console.log("Đảo Bình Minh → " + repo + " · main");
  if (!existsSync(".git")) git("init", "-b", "main");
  if (
    resolve(query("rev-parse", "--show-toplevel")) !== process.cwd() ||
    query("branch", "--show-current") !== "main"
  )
    throw Error("Hãy mở đúng dự án trên nhánh main.");
  if (!query("remote").split(/\s+/).includes("origin"))
    git("remote", "add", "origin", repo);
  if (
    config("remote.origin.url") !== repo ||
    config("remote.origin.pushurl") ||
    config("remote.origin.mirror") === "true"
  )
    throw Error("Địa chỉ origin đã thay đổi. Kiểm tra lại trước khi push.");
  for (const f of [
    "MERGE_HEAD",
    "CHERRY_PICK_HEAD",
    "REVERT_HEAD",
    "rebase-apply",
    "rebase-merge",
  ])
    if (existsSync(query("rev-parse", "--git-path", f)))
      throw Error("Cần hoàn tất thao tác Git đang dở.");
  if (!existsSync("Game/node_modules/.bin/vite.cmd")) npm("ci");
  npm("test");
  npm("run", "build");
  // Chỉ lấy mã nguồn, dữ liệu, ảnh và bản offline của dự án.
  const paths = [
    "Game/src",
    "Game/.gitignore",
    "Game/.gitattributes",
    "Game/index.html",
    "Game/package.json",
    "Game/package-lock.json",
    "Game/characters.json",
    "Game/weapons.json",
    "Game/map.txt",
    "Game/generate-map.js",
    "Game/pack-game.js",
    "Game/vite.config.js",
    "Game/tsconfig.json",
    "Game/test-bush.mjs",
    "Game/test-buffalo.mjs",
    "Game/test-gorilla.mjs",
    "Game/test-weapons.mjs",
    "Images/.gitignore",
    "Images/Lobby.jpg",
    "Images/Mobile.jpg",
    "Images/Modes.jpg",
    "Images/Store.jpg",
    "GitHub/Push GitHub.cmd",
    "GitHub/push-github.mjs",
    "GitHub/.gitattributes",
    "Run Game/Choi Game.html",
    "Run Game/game.webmanifest",
    "Run Game/.gitattributes",
    "README.md",
    "index.html",
  ];
  git("add", "-A", "--", ...paths);
  const staged = query("diff", "--cached", "--name-only", "-z")
    .split("\0")
    .filter(Boolean);
  for (const path of staged) {
    if (
      /(^|\/)(\.env[^/]*|node_modules|\.test|\.git|dist)(\/|$)|\.(key|pem|pfx|zip)$|(^|\/)(credentials|secrets?)\.json$/i.test(
        path,
      )
    )
      throw Error("Kiểm tra tệp đang chờ commit: " + path);
  }
  const identity = [];
  if (!config("user.name")) identity.push("-c", "user.name=Dao Binh Minh");
  if (!config("user.email"))
    identity.push("-c", "user.email=game@users.invalid");
  if (staged.length) {
    git(
      ...identity,
      "commit",
      "-m",
      "Cập nhật Đảo Bình Minh · " + new Date().toISOString(),
    );
  }
  // Kiểm tra trước khi gộp để không để lại tệp xung đột trong thư mục game.
  if (query("ls-remote", "--heads", "origin", "refs/heads/main")) {
    git(
      "fetch",
      "--no-tags",
      "origin",
      "refs/heads/main:refs/remotes/origin/main",
    );
    if (query("rev-list", "--count", "HEAD..origin/main") !== "0") {
      console.log("GitHub có cập nhật mới. Đang kiểm tra xung đột...");
      const check = spawnSync(
        "git",
        [
          ...options,
          ...identity,
          "merge-tree",
          "--write-tree",
          "HEAD",
          "origin/main",
        ],
        { encoding: "utf8" },
      );
      if (check.status !== 0) {
        console.error(check.stdout, check.stderr);
        throw Error(
          "Không thể tự gộp thay đổi. Đã giữ nguyên các commit, chưa push.",
        );
      }
      git(...identity, "merge", "--no-edit", "--ff", "origin/main");
    }
  }
  // Vẫn thử push nếu lần trước đã commit nhưng mạng bị gián đoạn.
  git("push", "--set-upstream", "origin", "main:main");
  console.log("Đã đồng bộ GitHub · " + query("rev-parse", "--short", "HEAD"));
}
try {
  publish();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}

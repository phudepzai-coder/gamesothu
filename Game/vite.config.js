import { defineConfig } from "vite";

// Khi mở bằng file://, index.html dùng bản offline. Vite thay bằng mã nguồn.
export default defineConfig({
  plugins: [{
    name: "game-entry",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html.replace(/<script id="offline-entry">[\s\S]*?<\/script>/,
          '<script type="module" src="/src/GameManager.ts"></script>');
      }
    }
  }]
});


// node build.js → 產生 index.html（GitHub Pages 用），以及本機用的記憶版（同 index.html，也用於 Claude 成品頁）與初始版（每次開啟都是初始畫面，同 ?test）
const fs = require("fs");
const p = (f) => require("path").join(__dirname, f);
let html = fs.readFileSync(p("src/template.html"), "utf8");
html = html
  .replace("/*__TOPO__*/null", () => fs.readFileSync(p("src/data/japan.topojson"), "utf8").trim())
  .replace("/*__REAL__*/null", () => JSON.stringify({ rivers: JSON.parse(fs.readFileSync(p("src/data/rivers.json"), "utf8")), lakes: JSON.parse(fs.readFileSync(p("src/data/lakes.json"), "utf8"))}))
  .replace("/*__PRECISE__*/null", () => fs.readFileSync(p("src/data/precise.topojson"), "utf8").trim())
  .replace("/*__PREFS__*/null", () => fs.readFileSync(p("src/data/prefs.json"), "utf8").trim())
  // 起伏圖不內嵌（約佔首次傳輸量 6 成），勾選時才從同一資料夾載入
  .replace("/*__RELIEF__*/null", () => JSON.stringify({
    ...JSON.parse(fs.readFileSync(p("src/data/relief.json"), "utf8")),
    img: "relief.png", imgGray: "relief_gray.png",
  }))
  // 日語讀音音檔（tools/voice.js 產生）：索引內嵌，MP3 放在 voice/ 點到時才下載
  .replace("/*__VOICE__*/null", () => fs.readFileSync(p("src/data/voice/voice.json"), "utf8").trim())
  .replace("/*__TERRAIN__*/", () => fs.readFileSync(p("src/terrain.js"), "utf8"))
  // d3、topojson 內嵌：學校或公司網路擋外部 CDN 時也能開（src/vendor/，ISC／BSD 授權）
  .replace("/*__D3__*/", () => fs.readFileSync(p("src/vendor/d3.min.js"), "utf8"))
  .replace("/*__TOPOJSON__*/", () => fs.readFileSync(p("src/vendor/topojson.min.js"), "utf8"));
for (const f of ["relief.png", "relief_gray.png"]) fs.copyFileSync(p("src/data/" + f), p(f));
fs.mkdirSync(p("voice"), { recursive: true });
for (const f of fs.readdirSync(p("src/data/voice"))) if (f.endsWith(".mp3")) fs.copyFileSync(p("src/data/voice/" + f), p("voice/" + f));

// 一般網頁版：補上 doctype、語系與手機 viewport（template 第一行已有 charset）
const page = `<!doctype html>
<html lang="zh-Hant">
${html.replace(/<meta charset="utf-8">\r?\n/, `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="勾選日本教材常見地形，在附縣界的地圖上顯示範圍與振假名地名，點名稱可聽讀音，並可輸出成圖片。">
`)}
</html>
`;
fs.writeFileSync(p("index.html"), page);
fs.writeFileSync(p("日本地形地圖_記憶版.html"), page);
const TEST_LINE = "const TEST_MODE = /[?&]test\\b/.test(location.search);";
if (!page.includes(TEST_LINE)) throw new Error("找不到 TEST_MODE，初始版無法產生");
fs.writeFileSync(p("日本地形地圖_初始版.html"), page.replace(TEST_LINE, () => "const TEST_MODE = true;"));
console.log("index.html / 日本地形地圖_記憶版.html / 日本地形地圖_初始版.html", (html.length / 1024).toFixed(0) + " KB");

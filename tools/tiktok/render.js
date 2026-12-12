// スライドを 1080x1920 の PNG に書き出す
//   node tools/tiktok/render.js                 → 学生向け（docs/tiktok）
//   node tools/tiktok/render.js university      → 大学向け（docs/tiktok-university）
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");
const SETS = {
  students: { html: "slides.html", out: "../../docs/tiktok" },
  university: { html: "university.html", out: "../../docs/tiktok-university" },
};
(async () => {
  const set = SETS[process.argv[2] || "students"];
  const out = path.join(__dirname, set.out);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto("file://" + path.join(__dirname, set.html));
  await p.evaluate(() => document.fonts.ready);
  const ids = await p.$$eval(".slide", els => els.map(e => e.id));
  for (const [i, id] of ids.entries()) {
    await p.locator("#" + id).screenshot({ path: path.join(out, `slide-${String(i + 1).padStart(2, "0")}.png`) });
  }
  await b.close();
  console.log(ids.length + " slides → " + out);
})();

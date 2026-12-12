// slides.html を 1080x1920 の PNG に書き出す: node tools/tiktok/render.js
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const out = path.join(__dirname, "../../docs/tiktok");
  require("fs").mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto("file://" + path.join(__dirname, "slides.html"));
  await p.evaluate(() => document.fonts.ready);
  const ids = await p.$$eval(".slide", els => els.map(e => e.id));
  for (const [i, id] of ids.entries()) {
    await p.locator("#" + id).screenshot({ path: path.join(out, `slide-${String(i + 1).padStart(2, "0")}.png`) });
  }
  await b.close();
  console.log(ids.length + " slides");
})();

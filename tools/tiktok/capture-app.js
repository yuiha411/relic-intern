// スライド用に、見栄えのよいデータを入れた状態でアプリ画面を撮影する
//   node tools/tiktok/capture-app.js   → docs/screens/*.png
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const H = 3600e3, D = 24 * H;
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
let n = 0;
const task = (title, subject, dueMs, status = "todo") => ({
  id: "t" + (++n), title, subject, deadline: iso(now + dueMs), status,
  completedAt: status === "done" ? iso(now - 2 * H) : null, createdAt: iso(now - 5 * D),
});
const tasks = [
  task("社会学レポート第3回", "社会学概論", 6 * H),
  task("英語エッセイ（500語）", "英語II", 30 * H, "doing"),
  task("統計学 演習問題5", "統計学", 3 * D),
  task("ゼミ発表スライド", "基礎ゼミ", 6 * D),
  task("心理学 小テスト振り返り", "心理学入門", -20 * H, "done"),
];
// 直近12日のうち9日分の提出記録
const history = [0, 1, 2, 3, 4, 6, 7, 9, 11].map((d, i) => ({
  taskId: "h" + i, title: "課題" + i, at: iso(now - d * D - 3 * H), onTime: true, early: i % 2 === 0, points: 20,
}));
const state = {
  profile: { name: "ゆいは", charName: "めばえ" },
  tasks, history, coins: 185, earned: 365, affection: 130, bought: 3,
  owned: ["color-white", "hat-none", "glasses-none", "bg-room", "color-peach", "hat-ribbon", "glasses-round", "bg-sakura"],
  equipped: { color: "color-peach", hat: "hat-ribbon", glasses: "glasses-none", bg: "bg-sakura" },
  notify: { enabled: false, asked: true, sent: {} },
};

(async () => {
  const out = path.join(__dirname, "../../docs/screens");
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.goto("file://" + path.join(__dirname, "../../src/index.html"));
  await p.evaluate((s) => localStorage.setItem("kadai-quest.state.v2", JSON.stringify(s)), state);
  await p.reload();
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: "*{animation:none!important}" });
  await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(out, "home.png") });
  for (const tab of ["dress", "record", "ranking"]) {
    await p.click(`.tabbar [data-tab=${tab}]`);
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(out, tab + ".png") });
  }
  await b.close();
  console.log("saved to " + out);
})();

// 実際のアプリを自動で操作して、その画面を TikTok 用の縦動画にする（手やカーソルは映さない）
//   node tools/tiktok/record-demo.js   → docs/tiktok-demo/video.mp4
// 画面は Chrome の画面配信（CDP screencast）でコマごとに受け取り、時刻どおりに並べて動画にする。
const path = require("path");
const fs = require("fs");
const os = require("os");
const { execFileSync } = require("child_process");
const { chromium } = require("playwright");

const W = 432, H = 768, DSF = 2.5; // 1080x1920
const OUT_DIR = path.join(__dirname, "../../docs/tiktok-demo");
const APP = "file://" + path.join(__dirname, "../../src/index.html");
const URL_TEXT = "relic-intern-chi.vercel.app";

// ---- 見栄えのよい初期データ（capture-app.js と同じ考え方） ----
const HR = 3600e3, D = 24 * HR, now = Date.now();
const iso = (ms) => new Date(ms).toISOString();
let n = 0;
const task = (title, subject, dueMs, status = "todo") => ({
  id: "t" + (++n), title, subject, deadline: iso(now + dueMs), status,
  completedAt: null, createdAt: iso(now - 5 * D),
});
const state = {
  profile: { name: "ゆいは", charName: "めばえ" },
  tasks: [
    task("社会学レポート第3回", "社会学概論", 2 * D + 5 * HR),
    task("英語エッセイ（500語）", "英語II", 30 * HR, "doing"),
    task("ゼミ発表スライド", "基礎ゼミ", 6 * D),
  ],
  // 9件提出済み → あと1件で植物が「こぎ」に育つ
  history: [0, 1, 2, 3, 4, 6, 7, 9, 11].map((d, i) => ({
    taskId: "h" + i, title: "課題" + i, at: iso(now - (d + 1) * D), onTime: true, early: i % 2 === 0, points: 20,
  })),
  coins: 85, earned: 365, affection: 120, bought: 3,
  owned: ["color-white", "hat-none", "glasses-none", "bg-room", "color-peach", "hat-ribbon", "bg-sakura"],
  equipped: { color: "color-peach", hat: "hat-ribbon", glasses: "glasses-none", bg: "bg-sakura" },
  notify: { enabled: false, asked: true, sent: {} },
};

// ---- 画面に重ねる字幕とタップの波紋（操作の場所がわかるように。手は描かない） ----
const OVERLAY_CSS = `
.toast-layer{top:150px!important}
#tt-cap{position:fixed;left:50%;top:92px;transform:translate(-50%,-12px) scale(.96);z-index:9999;pointer-events:none;
  max-width:380px;padding:12px 20px;border-radius:18px;background:rgba(90,70,54,.92);color:#fff;
  font:800 21px/1.4 "M PLUS Rounded 1c",sans-serif;text-align:center;opacity:0;transition:.35s cubic-bezier(.2,.9,.3,1.3);
  box-shadow:0 8px 24px rgba(90,70,54,.3);white-space:nowrap}
#tt-cap.show{opacity:1;transform:translate(-50%,0) scale(1)}
#tt-cap b{color:#ffd166}
.tt-tap{position:fixed;z-index:9998;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
  background:rgba(255,143,171,.35);border:3px solid rgba(255,143,171,.9);animation:tt-tap .55s ease-out forwards}
@keyframes tt-tap{from{transform:scale(.4);opacity:1}to{transform:scale(1.5);opacity:0}}
#tt-end{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
  background:linear-gradient(160deg,#fff8ef,#ffe3ec);opacity:0;transition:opacity .5s;pointer-events:none;
  font-family:"M PLUS Rounded 1c",sans-serif;color:#5a4636;text-align:center}
#tt-end.show{opacity:1}
#tt-end .t1{font-size:24px;font-weight:800}
#tt-end .t2{font-size:44px;font-weight:800}
#tt-end .t3{font-size:19px;font-weight:700;background:#fff;padding:10px 18px;border-radius:999px;box-shadow:0 4px 14px rgba(160,120,90,.2)}
#tt-end .t4{font-size:17px;font-weight:700;color:#a08f80}
`;

(async () => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kq-demo-"));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, isMobile: true, hasTouch: false, locale: "ja-JP" });
  const p = await ctx.newPage();
  p.on("dialog", (d) => setTimeout(() => d.accept(), 300)); // 「買いますか？」の確認は自動でOK
  await p.goto(APP);
  await p.evaluate((s) => localStorage.setItem("kadai-quest.state.v2", JSON.stringify(s)), state);
  await p.reload();
  await p.evaluate(() => document.fonts.ready);
  await p.addStyleTag({ content: OVERLAY_CSS });
  await p.evaluate(() => {
    const c = document.createElement("div"); c.id = "tt-cap"; document.body.appendChild(c);
    document.addEventListener("pointerdown", (e) => {
      const r = document.createElement("div"); r.className = "tt-tap";
      r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px";
      document.body.appendChild(r); setTimeout(() => r.remove(), 600);
    }, true);
  });
  await p.waitForTimeout(600);

  // ---- 画面配信でコマを集める ----
  const cdp = await ctx.newCDPSession(p);
  const frames = [];
  let rec = true;
  cdp.on("Page.screencastFrame", async (f) => {
    if (rec) {
      const file = path.join(tmp, String(frames.length).padStart(5, "0") + ".jpg");
      fs.writeFileSync(file, Buffer.from(f.data, "base64"));
      frames.push({ file, t: f.metadata.timestamp });
    }
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W * DSF, maxHeight: H * DSF, everyNthFrame: 1 });

  const wait = (ms) => p.waitForTimeout(ms);
  const cap = async (html) => {
    await p.evaluate((h) => { const c = document.getElementById("tt-cap"); c.classList.remove("show"); if (h) setTimeout(() => { c.innerHTML = h; c.classList.add("show"); }, 180); }, html);
    await wait(250);
  };
  // ゆっくり移動してからタップ（カーソルは映らない）
  const tap = async (sel) => {
    const el = p.locator(sel).first();
    await el.scrollIntoViewIfNeeded();
    const box = await el.boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
    await p.mouse.down(); await wait(90); await p.mouse.up();
  };
  const scroll = async (dy, ms = 900) => {
    const steps = Math.round(ms / 16);
    for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, dy / steps); await wait(16); }
  };

  // ===== 1. ホーム =====
  await cap("課題、<b>ためてない？</b>");
  await wait(2200);

  // ===== 2. 課題を追加 =====
  await cap("課題が出たら <b>すぐ登録</b>");
  await wait(700);
  await tap(".fab");
  await wait(700);
  await tap("#add-form [name=title]");
  await p.keyboard.type("統計学 演習問題5", { delay: 110 });
  await wait(250);
  await tap("#add-form [name=subject]");
  await p.keyboard.type("統計学", { delay: 110 });
  await wait(300);
  const d = new Date(now + 4 * D); const pad = (x) => String(x).padStart(2, "0");
  await tap("#add-form [name=deadline]");
  await wait(200);
  await p.fill("#add-form [name=deadline]", `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T17:00`);
  await wait(600);
  await tap("#add-form button[type=submit]");
  await wait(1600);

  // ===== 3. 提出してコインゲット =====
  await cap("終わったら <b>チェック✓</b>");
  await wait(1000);
  await tap('.task:has-text("社会学レポート第3回") .check');
  await wait(400);
  await cap("早く出すほど <b>コイン多め🪙</b>");
  await wait(2600);
  await tap(".celebrate [data-action=close]");
  await wait(900);

  // ===== 4. きせかえ =====
  await cap("コインで <b>きせかえ👕</b>");
  await tap('.tabbar [data-tab=dress]');
  await wait(1000);
  await tap('[data-action=shop-cat][data-cat=glasses]');
  await wait(700);
  await tap('[data-action=item][data-id=glasses-round]');
  await wait(1800);
  await tap('[data-action=snack]');
  await wait(1600);

  // ===== 5. きろく =====
  await cap("提出するほど <b>植物が育つ🌳</b>");
  await tap('.tabbar [data-tab=record]');
  await wait(1500);
  await scroll(420, 1200);
  await wait(900);

  // ===== 6. ランキング =====
  await cap("全国の大学生と <b>ランキング🏆</b>");
  await tap('.tabbar [data-tab=ranking]');
  await wait(1800);
  await scroll(300, 900);
  await wait(800);

  // ===== 7. おわり =====
  await cap("");
  await p.evaluate((u) => {
    const e = document.createElement("div"); e.id = "tt-end";
    e.innerHTML = `<div class="t1">先延ばし、やめよう。</div><div class="t2">🌱 課題クエスト</div><div class="t3">${u}</div><div class="t4">無料・ブラウザですぐ使える</div>`;
    document.body.appendChild(e); requestAnimationFrame(() => e.classList.add("show"));
  }, URL_TEXT);
  await wait(3200);

  rec = false;
  await cdp.send("Page.stopScreencast");
  await b.close();

  // ---- コマを時刻どおりに並べて MP4 にする ----
  const t0 = frames[0].t;
  let list = "";
  frames.forEach((f, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].t : f.t + 0.5;
    list += `file '${f.file}'\nduration ${(next - f.t).toFixed(4)}\n`;
  });
  list += `file '${frames[frames.length - 1].file}'\n`;
  fs.writeFileSync(path.join(tmp, "list.txt"), list);
  const out = path.join(OUT_DIR, "video.mp4");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(tmp, "list.txt"),
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
    "-vf", `scale=${W * DSF}:${H * DSF}:flags=lanczos,fps=30,format=yuv420p`, "-shortest",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-r", "30",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out], { stdio: "inherit" });
  console.log(`${frames.length} frames, ${(frames[frames.length - 1].t - t0).toFixed(1)}s → ${out}`);
  fs.rmSync(tmp, { recursive: true, force: true });
})();

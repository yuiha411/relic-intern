// アニメーション付きのスライドを1コマずつ撮影して、TikTok 用の縦動画にする
//   node tools/tiktok/record-video.js   → docs/tiktok-university/video.mp4
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn, execFileSync } = require("child_process");
const { chromium } = require("playwright");

const FPS = 30;
const XF = 0.35; // スライドの切り替え（秒）
const TRANS = ["smoothleft", "smoothup", "smoothleft", "circleopen", "smoothup", "smoothleft"];
const OUT = path.join(__dirname, "../../docs/tiktok-university/video.mp4");

function encode(file) {
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", file], { stdio: ["pipe", "inherit", "inherit"] });
  return ff;
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kq-video-"));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto("file://" + path.join(__dirname, "university.html") + "?motion");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const ids = await p.evaluate(() => MOTION.ids);
  const clips = [], durs = [];
  for (const id of ids) {
    const dur = await p.evaluate((id) => { MOTION.show(id); return MOTION.duration(id); }, id);
    await p.waitForTimeout(100);
    const file = path.join(tmp, id + ".mp4");
    const ff = encode(file);
    const n = Math.round(dur * FPS);
    for (let f = 0; f < n; f++) {
      await p.evaluate((t) => MOTION.seek(t), f / FPS);
      const buf = await p.screenshot({ type: "jpeg", quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
    await new Promise(r => ff.on("close", r));
    clips.push(file); durs.push(dur);
    console.log(`${id}: ${n} frames`);
  }
  await b.close();

  // クリップをつなぐ
  const args = ["-y", "-loglevel", "error"];
  clips.forEach(c => args.push("-i", c));
  args.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100");
  let filter = "", prev = "0:v", offset = 0;
  for (let k = 1; k < clips.length; k++) {
    offset += durs[k - 1] - XF;
    const out = k === clips.length - 1 ? "vout" : `x${k}`;
    filter += `[${prev}][${k}:v]xfade=transition=${TRANS[(k - 1) % TRANS.length]}:duration=${XF}:offset=${offset.toFixed(3)}[${out}];`;
    prev = out;
  }
  args.push("-filter_complex", filter.replace(/;$/, ""), "-map", "[vout]", "-map", `${clips.length}:a`, "-shortest",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", OUT);
  execFileSync("ffmpeg", args, { stdio: "inherit" });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("saved: " + OUT);
})();

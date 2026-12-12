// アニメーション付きのスライドを1コマずつ撮影して、TikTok 用の縦動画にする
//   node tools/tiktok/record-video.js   → docs/tiktok-university/video.mp4
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn, execFileSync } = require("child_process");
const { chromium } = require("playwright");

const FPS = 30;
const XF = 0.6; // スライドの切り替え（秒）
const TRANS = ["smoothleft", "smoothup", "smoothleft", "circleopen", "smoothup", "smoothleft"];
const OUT = path.join(__dirname, "../../docs/tiktok-university/video.mp4");
const NARR = path.join(__dirname, "narration"); // make.sh で作ったナレーション（あれば使う）
const LEAD = 0.25, TAIL = 0.7; // ナレーションの前後のすき間（秒）
const narrLen = (id) => {
  const f = path.join(NARR, id + ".wav");
  if (!fs.existsSync(f)) return 0;
  return parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
};

function encode(file) {
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", file], { stdio: ["pipe", "inherit", "inherit"] });
  return ff;
}

(async () => {
  const reuse = process.env.CLIPS;
  const tmp = reuse || fs.mkdtempSync(path.join(os.tmpdir(), "kq-video-"));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto("file://" + path.join(__dirname, "university.html") + "?motion");
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const ids = await p.evaluate(() => MOTION.ids);
  const clips = [], durs = [];
  for (const id of ids) {
    const anim = await p.evaluate((id) => { MOTION.show(id); return MOTION.duration(id); }, id);
    const nl = narrLen(id);
    const dur = Math.max(anim, nl ? LEAD + nl + TAIL + XF : 0);
    await p.waitForTimeout(100);
    const file = path.join(tmp, id + ".mp4");
    if (reuse && fs.existsSync(file)) { clips.push(file); durs.push(dur); continue; }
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
  const audioIdx = clips.length;
  let filter = "", prev = "0:v", offset = 0;
  // ナレーションを各スライドの開始位置に置く
  const voices = [];
  let start = 0;
  ids.forEach((id, k) => {
    const f = path.join(NARR, id + ".wav");
    if (fs.existsSync(f)) {
      args.push("-i", f);
      const ms = Math.round((start + LEAD) * 1000);
      filter += `[${audioIdx + 1 + voices.length}:a]aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${k}];`;
      voices.push(`[v${k}]`);
    }
    start += durs[k] - XF;
  });
  const total = durs.reduce((a, b) => a + b, 0) - XF * (clips.length - 1);
  filter += `[${audioIdx}:a]atrim=0:${total.toFixed(3)}[sil];`; // 無音を動画の長さで止める
  if (voices.length) filter += `[sil]${voices.join("")}amix=inputs=${voices.length + 1}:normalize=0[aout];`;
  for (let k = 1; k < clips.length; k++) {
    offset += durs[k - 1] - XF;
    const out = k === clips.length - 1 ? "vout" : `x${k}`;
    filter += `[${prev}][${k}:v]xfade=transition=${TRANS[(k - 1) % TRANS.length]}:duration=${XF}:offset=${offset.toFixed(3)}[${out}];`;
    prev = out;
  }
  args.push("-filter_complex", filter.replace(/;$/, ""), "-map", "[vout]", "-map", voices.length ? "[aout]" : "[sil]",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", OUT);
  execFileSync("ffmpeg", args, { stdio: "inherit" });
  if (!reuse) fs.rmSync(tmp, { recursive: true, force: true });
  console.log("saved: " + OUT);
})();

// 動画用のアニメーション（university.html?motion で読み込む）
// すべて Web Animations API で作り、一時停止したまま window.seek(t) で時刻を指定して撮影する
(function () {
  const SLOW = 1.6; // 全体の動きをゆっくりにする倍率
  const DUR = { u1: 4.0, u2: 5.0, u3: 4.8, u4: 5.6, u5: 4.8, u6: 4.6, u7: 4.8 };
  const EASE = "cubic-bezier(.2,.9,.25,1)";
  const BOUNCE = "cubic-bezier(.34,1.56,.64,1)";
  const $ = (root, sel) => root.querySelector(sel);
  const $$ = (root, sel) => [...root.querySelectorAll(sel)];

  function anim(el, frames, delay = 0, dur = 0.5, easing = EASE, extra = {}) {
    if (!el) return;
    el.animate(frames, { delay: delay * 1000 * SLOW, duration: dur * 1000 * SLOW, easing, fill: "both", ...extra }).pause();
  }
  const popUp = (el, d, dur = 0.5) => anim(el, [{ opacity: 0, translate: "0 60px" }, { opacity: 1, translate: "0 0" }], d, dur);
  const pop = (el, d) => anim(el, [{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], d, 0.45, BOUNCE);
  const fromLeft = (el, d) => anim(el, [{ opacity: 0, translate: "-140px 0" }, { opacity: 1, translate: "0 0" }], d, 0.45);
  const fromBottom = (el, d, dist = 900, dur = 0.8) => anim(el, [{ translate: `0 ${dist}px` }, { translate: "0 0" }], d, dur, EASE);
  const write = (el, d, dur = 0.9) => anim(el, [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)" }], d, dur, "linear");
  const float = (el, d) => anim(el, [{ translate: "0 0" }, { translate: "0 -14px" }, { translate: "0 0" }], d, 2.4, "ease-in-out", { iterations: Infinity });
  function draw(svg, d, dur = 0.6) {
    $$(svg, "path").forEach((p, i) => {
      p.setAttribute("pathLength", "1");
      p.style.strokeDasharray = "1";
      anim(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], d + i * dur * 0.8, dur, "ease-out");
    });
  }
  // 見出しを1行ずつ出せるように分ける
  function lines(h) {
    h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(s => `<span class="ln" style="display:inline-block">${s}</span>`).join("<br>");
    return $$(h, ".ln");
  }
  const title = (slide, d = 0.15, step = 0.16) => {
    const h = $(slide, "h1, h2");
    lines(h).forEach((ln, i) => popUp(ln, d + i * step));
    return d + lines.length * step;
  };
  const chrome = (s) => { anim($(s, ".mono"), [{ opacity: 0 }, { opacity: 1 }], 0, 0.3); anim($(s, ".brand"), [{ opacity: 0 }, { opacity: 1 }], 0, 0.3); };

  const SCENES = {
    u1(s) {
      chrome(s);
      pop($(s, ".pill"), 0.05);
      lines($(s, "h1")).forEach((ln, i) => popUp(ln, 0.25 + i * 0.16));
      anim($(s, ".circled svg"), [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], 1.1, 0.5, "ease-out");
      const ph = $(s, "[data-phone]");
      fromBottom(ph, 0.5, 1100, 0.9); float(ph, 1.4);
      write($(s, ".note"), 1.6, 0.6);
      draw($(s, ".arrow"), 2.1, 0.4);
    },
    u2(s) {
      chrome(s);
      title(s, 0.1);
      $$(s, ".list .row").forEach((r, i) => fromLeft(r, 0.45 + i * 0.4));
      const red = $(s, ".row.red");
      anim(red, [{ rotate: "0deg" }, { rotate: "-1.5deg" }, { rotate: "1.5deg" }, { rotate: "0deg" }], 2.2, 0.4, "linear", { iterations: 2 });
      write($(s, ".hand"), 2.9, 1.1);
    },
    u3(s) {
      chrome(s);
      title(s, 0.1);
      anim($(s, ".small"), [{ opacity: 0 }, { opacity: 1 }], 0.55, 0.4);
      const [l, c, r] = $$(s, "[data-phone]");
      anim(c, [{ translate: "0 1100px" }, { translate: "0 0" }], 0.7, 0.8);
      anim(l, [{ translate: "-900px 200px", rotate: "-25deg" }, { translate: "0 0", rotate: "0deg" }], 1.0, 0.8);
      anim(r, [{ translate: "900px 200px", rotate: "25deg" }, { translate: "0 0", rotate: "0deg" }], 1.15, 0.8);
      $$(s, ".sticker").forEach((st, i) => pop(st, 1.8 + i * 0.15));
      float(c, 2.0);
    },
    u4(s) {
      chrome(s);
      title(s, 0.1);
      const ph = $(s, "[data-phone]");
      anim(ph, [{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], 0.3, 0.6, BOUNCE);
      const notes = $$(s, ".note"), arrows = $$(s, ".arrow");
      write(notes[0], 1.0, 0.5); draw(arrows[0], 1.4, 0.35);
      write(notes[1], 2.0, 0.6); draw(arrows[1], 2.5, 0.35);
      // 画面の課題をタップしてチェック → コイン
      const scr = $(ph, ".screen");
      scr.insertAdjacentHTML("beforeend", `
        <div class="tap"></div>
        <div class="chk">✓</div>
        <div class="coin-pop">+25 🪙</div>`);
      anim($(scr, ".tap"), [{ opacity: 0, scale: 1.6 }, { opacity: .9, scale: 1, offset: .35 }, { opacity: .9, scale: 0.85, offset: .6 }, { opacity: 0, scale: 1.4 }], 3.1, 0.7, "ease-out");
      anim($(scr, ".chk"), [{ opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1 }], 3.45, 0.35, BOUNCE);
      anim($(scr, ".coin-pop"), [{ opacity: 0, translate: "0 0", scale: .6 }, { opacity: 1, translate: "0 -50px", scale: 1.1, offset: .3 }, { opacity: 1, translate: "0 -110px", scale: 1, offset: .8 }, { opacity: 0, translate: "0 -140px", scale: 1 }], 3.55, 1.4, "ease-out");
    },
    u5(s) {
      chrome(s);
      title(s, 0.1);
      $$(s, ".list .row").forEach((r, i) => {
        fromLeft(r, 0.45 + i * 0.45);
        pop($(r, ".n"), 0.5 + i * 0.45);
      });
    },
    u6(s) {
      chrome(s);
      title(s, 0.1);
      const [a, b] = $$(s, ".flow .box");
      pop(a, 0.45);
      const arr = $(s, ".flow svg");
      arr.querySelectorAll("path").forEach(p => p.setAttribute("pathLength", "1"));
      draw(arr, 0.8, 0.35);
      pop(b, 1.15);
      popUp($(s, ".slide > .box, :scope > .box"), 1.5);
      write($(s, ".hand"), 1.9, 1.0);
      const ph = $(s, "[data-phone]");
      fromBottom(ph, 2.2, 900, 0.8);
    },
    u7(s) {
      chrome(s);
      const h = $(s, "h1");
      lines(h).forEach((ln, i) => popUp(ln, 0.15 + i * 0.18));
      anim($(s, ".under"), [{ backgroundSize: "0% 100%" }, { backgroundSize: "100% 100%" }], 0.9, 0.5, "ease-out");
      anim($(s, ".small"), [{ opacity: 0 }, { opacity: 1 }], 1.1, 0.4);
      pop($(s, ":scope > .box"), 1.5);
      const av = $(s, ".avatar-mini");
      anim(av, [{ opacity: 0, translate: "0 200px" }, { opacity: 1, translate: "0 0" }], 1.9, 0.5, BOUNCE);
      anim(av, [{ translate: "0 0" }, { translate: "0 -40px", offset: .3 }, { translate: "0 0", offset: .6 }, { translate: "0 0" }], 2.6, 0.9, "ease-in-out", { iterations: Infinity, composite: "add" });
      write($(s, ".hand"), 2.4, 0.8);
    },
  };

  const style = document.createElement("style");
  style.textContent = `
    body { background: #000; }
    .slide { margin: 0 !important; }
    .under { background-repeat: no-repeat; background-size: 100% 100%; }
    .tap { position: absolute; left: 33px; top: 715px; width: 80px; height: 80px; border-radius: 50%; background: rgba(0,0,0,.25); border: 4px solid rgba(255,255,255,.9); z-index: 6; }
    .chk { position: absolute; left: 44px; top: 727px; width: 58px; height: 58px; border-radius: 50%; background: #7fd8be; border: 4px solid #5dbf9f; color: #fff; font: 800 36px/50px "M PLUS Rounded 1c", sans-serif; text-align: center; z-index: 7; }
    .coin-pop { position: absolute; left: 120px; top: 700px; z-index: 8; font: 800 44px "M PLUS Rounded 1c", sans-serif; color: #e0a800; text-shadow: 0 3px 0 #fff, 0 0 10px #fff; white-space: nowrap; }
  `;
  document.head.appendChild(style);

  window.MOTION = {
    ids: Object.keys(DUR),
    duration: (id) => DUR[id] * SLOW,
    // id のスライドだけを表示して、アニメーションを準備する
    show(id) {
      document.getAnimations().forEach(a => a.cancel());
      document.querySelectorAll(".slide").forEach(s => { s.style.display = s.id === id ? "flex" : "none"; });
      const s = document.getElementById(id);
      if (!s.dataset.ready) { SCENES[id](s); s.dataset.ready = "1"; }
      else { /* 2回目以降は作り直さない */ }
    },
    seek(t) { document.getAnimations().forEach(a => { a.pause(); a.currentTime = t * 1000; }); },
  };
})();

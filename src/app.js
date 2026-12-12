// 画面の表示と操作
(function () {
  const T = window.Tasks, G = window.Game, A = window.Art, C = window.Community;
  const KEY = "kadai-quest.state.v2";
  const OLD_KEY = "kadai-quest.tasks.v1";
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ================= 状態 =================
  function defaults() {
    return {
      profile: { name: "", charName: "めばえ" },
      tasks: [],
      history: [],          // 提出の記録 {taskId, title, at, onTime, early, points}
      coins: 0,             // いま持っているコイン
      earned: 0,            // これまでに獲得したコイン合計
      affection: 0,         // なかよし度（アバターのレベル）
      bought: 0,
      owned: [...G.DEFAULT_OWNED],
      equipped: { ...G.DEFAULT_EQUIPPED },
      notify: { enabled: false, sent: {} },
    };
  }

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s) return { ...defaults(), ...s };
    } catch { /* 壊れたデータは無視 */ }
    const d = defaults();
    try { // 以前のバージョン（課題だけ）のデータを引き継ぐ
      const old = JSON.parse(localStorage.getItem(OLD_KEY));
      if (Array.isArray(old)) d.tasks = old;
    } catch { /* noop */ }
    return d;
  }

  let state = load();
  const ui = { tab: "home", rankKey: "weekly", shopCat: "color", showDone: false };

  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  // ================= 計算 =================
  function ctx(now = new Date()) {
    const st = G.stats(state.history, now);
    return { ...st, bought: state.bought };
  }
  function lvl() { return G.charLevel(state.affection); }
  function form() { return G.charForm(lvl().level).id; }
  function mood(now = new Date()) {
    if (state.tasks.some(t => T.urgency(t, now) === "overdue")) return "worried";
    if (state.tasks.every(t => t.status === "done")) return "happy";
    return "normal";
  }
  function previewReward(task, now = new Date()) {
    const hist = [...state.history, { at: now.toISOString() }];
    return G.reward(task, now, G.streak(hist, now));
  }

  function speech(now = new Date()) {
    const name = state.profile.name ? state.profile.name + "、" : "";
    const active = state.tasks.filter(t => t.status !== "done");
    const overdue = active.filter(t => T.urgency(t, now) === "overdue");
    const today = active.filter(t => T.isDueToday(t, now));
    const urgent = active.filter(t => T.urgency(t, now) === "urgent");
    if (!state.tasks.length) return `${name}はじめまして！下の「＋ 課題を追加」から課題を登録してね`;
    if (overdue.length) return `期限をすぎた課題が${overdue.length}件あるよ…いっしょに片づけよ！`;
    if (today.length) return `今日しめきりが${today.length}件！終わらせてコインをゲットしよ✨`;
    if (urgent.length) return `「${urgent[0].title}」がもうすぐしめきりだよ`;
    if (!active.length) return `${name}のこりの課題はゼロ！えらすぎる〜🎉`;
    const r = previewReward(T.sortByDeadline(active)[0], now);
    return `いま終わらせると +${r.points}コイン！早いほどたくさんもらえるよ`;
  }

  // ================= 共通パーツ =================
  function formatDeadline(iso) {
    const d = new Date(iso);
    const w = "日月火水木金土"[d.getDay()];
    return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  const BADGE = { overdue: "期限切れ", urgent: "24時間以内", soon: "3日以内" };

  function progressBar(p, cls = "") {
    return `<div class="bar ${cls}"><div style="width:${Math.round(Math.min(1, Math.max(0, p)) * 100)}%"></div></div>`;
  }

  function taskCard(t, now) {
    const level = T.urgency(t, now);
    const done = t.status === "done";
    const reward = done ? null : previewReward(t, now);
    const today = !done && T.isDueToday(t, now);
    return `<li class="task lv-${level}" data-id="${t.id}">
      <button class="check ${done ? "on" : ""}" data-action="${done ? "undo" : "complete"}" aria-label="${done ? "提出済みを取り消す" : "提出した"}">${done ? "✓" : ""}</button>
      <div class="task-body">
        <div class="task-title">${esc(t.title)}</div>
        <div class="task-meta">
          ${t.subject ? `<span class="tag">${esc(t.subject)}</span>` : ""}
          <span>⏰ ${formatDeadline(t.deadline)}${done ? "" : `（${T.remainingText(t, now)}）`}</span>
        </div>
        <div class="task-meta">
          ${today ? `<span class="badge today">今日まで</span>` : ""}
          ${BADGE[level] ? `<span class="badge b-${level}">${BADGE[level]}</span>` : ""}
          ${done ? `<span class="badge b-done">提出済み</span>` : `
          <button class="status-chip s-${t.status}" data-action="cycle-status">${T.STATUS_LABELS[t.status]}</button>
          <span class="reward-preview">🪙+${reward.points}</span>`}
        </div>
      </div>
      <button class="del" data-action="delete" aria-label="削除">✕</button>
    </li>`;
  }

  // ================= ホーム =================
  function renderHome(now) {
    const lv = lvl();
    const st = ctx(now);
    const active = T.sortByDeadline(state.tasks.filter(t => t.status !== "done"));
    const done = T.filterTasks(state.tasks, "done");
    const warn = T.warningTasks(state.tasks, now);
    const counts = { overdue: 0, urgent: 0 };
    warn.forEach(t => { const u = T.urgency(t, now); if (u in counts) counts[u]++; });
    const showNotifyAsk = "Notification" in window && Notification.permission === "default" && !state.notify.asked;

    return `
    <section class="stage">
      <div class="scene">${A.scene(state.equipped.bg)}</div>
      <div class="stage-top">
        <div class="nameplate"><span class="lv">Lv.${lv.level}</span>${esc(state.profile.charName)}</div>
      </div>
      <div class="bubble">${esc(speech(now))}</div>
      <div class="avatar-wrap big" id="home-avatar">${A.avatar({ equipped: state.equipped, form: form(), mood: mood(now) })}</div>
      <button class="mini-plant" data-tab="record" aria-label="植物を見る">
        ${A.plant(st.plant.index)}
        <span>${st.plant.name}</span>
      </button>
      <div class="stage-bottom">
        <div class="aff-label">なかよし ${progressBar(lv.progress, "pink")}<small>あと${lv.toNext}</small></div>
      </div>
    </section>

    ${counts.overdue ? `<div class="alert a-overdue">⚠️ 期限をすぎた課題が ${counts.overdue} 件あります</div>` : ""}
    ${counts.urgent ? `<div class="alert a-urgent">🚨 24時間以内にしめきりの課題が ${counts.urgent} 件あります</div>` : ""}
    ${showNotifyAsk ? `<div class="alert a-info">🔔 期限が近づいたら通知でお知らせできます
      <button class="btn small" data-action="enable-notify">通知をオンにする</button></div>` : ""}

    <section class="panel">
      <div class="panel-head">
        <h2>📝 のこりの課題 <span class="count">${active.length}</span></h2>
        <small>早く終わらせるほどコインが多いよ</small>
      </div>
      ${active.length ? `<ul class="task-list">${active.map(t => taskCard(t, now)).join("")}</ul>`
        : `<div class="empty">${state.tasks.length ? "🎉 ぜんぶ提出ずみ！おつかれさま！" : "まだ課題がありません。「＋ 課題を追加」から登録しよう"}</div>`}
    </section>

    ${done.length ? `<section class="panel">
      <button class="panel-toggle" data-action="toggle-done">✅ 提出した課題 ${done.length}件 ${ui.showDone ? "▲" : "▼"}</button>
      ${ui.showDone ? `<ul class="task-list">${done.map(t => taskCard(t, now)).join("")}</ul>` : ""}
    </section>` : ""}`;
  }

  // ================= きせかえ =================
  function renderDress() {
    const lv = lvl();
    const f = G.charForm(lv.level);
    const items = G.SHOP_ITEMS.filter(i => i.cat === ui.shopCat);
    return `
    <section class="stage small">
      <div class="scene">${A.scene(state.equipped.bg)}</div>
      <div class="stage-top"><div class="nameplate"><span class="lv">Lv.${lv.level}</span>${esc(state.profile.charName)}</div>
        <span class="form-tag">${f.name}</span></div>
      <div class="avatar-wrap" id="dress-avatar">${A.avatar({ equipped: state.equipped, form: f.id, mood: "happy" })}</div>
    </section>

    <section class="panel">
      <div class="grow-row">
        <div>
          <div class="aff-label">なかよし ${progressBar(lv.progress, "pink")}<small>次のLvまで ${lv.toNext}</small></div>
          <p class="hint">Lv.3で「はっぱ」、Lv.6で「おはな」フォームに進化するよ</p>
        </div>
        <button class="btn pink" data-action="snack" ${state.coins < G.SNACK_COST ? "disabled" : ""}>🍪 おやつ<br><small>🪙${G.SNACK_COST}</small></button>
      </div>
    </section>

    <section class="panel">
      <div class="seg">${G.SHOP_CATEGORIES.map(c =>
        `<button class="${c.id === ui.shopCat ? "on" : ""}" data-action="shop-cat" data-cat="${c.id}">${c.name}</button>`).join("")}</div>
      <div class="shop-grid">
        ${items.map(it => {
          const owned = state.owned.includes(it.id);
          const on = state.equipped[it.cat] === it.id;
          const eq = { ...state.equipped, [it.cat]: it.id };
          const thumb = it.cat === "bg"
            ? `<div class="thumb bg">${A.scene(it.id)}</div>`
            : `<div class="thumb">${A.avatar({ equipped: eq, form: f.id, mood: "normal" })}</div>`;
          return `<button class="item ${on ? "equipped" : ""} ${owned ? "owned" : ""}" data-action="item" data-id="${it.id}">
            ${thumb}
            <div class="item-name">${it.name}</div>
            <div class="item-price">${on ? "そうび中" : owned ? "もってる" : `🪙${it.price}`}</div>
          </button>`;
        }).join("")}
      </div>
    </section>`;
  }

  // ================= きろく =================
  function renderRecord(now) {
    const st = ctx(now);
    const p = st.plant;
    const days = G.dailyCounts(state.history, now, 28);
    const unlocked = new Set(G.unlockedAchievements(st));
    return `
    <section class="panel plant-panel">
      <div class="plant-big">${A.plant(p.index)}</div>
      <div class="plant-info">
        <div class="plant-name">${p.name}</div>
        <p>${p.msg}</p>
        ${p.next ? `${progressBar(p.progress, "green")}<small>あと${p.remaining}件提出で「${p.next.name}」に成長</small>` : `<small>最高段階まで育ったよ！</small>`}
      </div>
    </section>

    <section class="stat-grid">
      <div class="stat"><b>${st.total}</b><span>累計提出</span></div>
      <div class="stat"><b>${st.weekly}</b><span>今週の提出</span></div>
      <div class="stat"><b>${st.streak}<small>日</small></b><span>連続提出</span></div>
      <div class="stat"><b>${st.bestStreak}<small>日</small></b><span>最高連続</span></div>
      <div class="stat"><b>${st.onTimeRate}<small>%</small></b><span>期限内率</span></div>
      <div class="stat"><b>${state.earned}</b><span>獲得コイン</span></div>
    </section>

    <section class="panel">
      <h2>📅 最近4週間</h2>
      <div class="calendar">
        ${["月", "火", "水", "木", "金", "土", "日"].map(w => `<div class="cal-w">${w}</div>`).join("")}
        ${Array.from({ length: (days[0].date.getDay() + 6) % 7 }, () => `<div></div>`).join("")}
        ${days.map(d => `<div class="cal-d c${Math.min(3, d.count)}" title="${d.date.getMonth() + 1}/${d.date.getDate()} ${d.count}件">${d.date.getDate()}</div>`).join("")}
      </div>
      <div class="cal-legend">少 <i class="c0"></i><i class="c1"></i><i class="c2"></i><i class="c3"></i> 多</div>
    </section>

    <section class="panel">
      <h2>🏅 実績 <span class="count">${unlocked.size}/${G.ACHIEVEMENTS.length}</span></h2>
      <div class="badges">
        ${G.ACHIEVEMENTS.map(a => `<div class="ach ${unlocked.has(a.id) ? "on" : ""}" title="${a.desc}">
          <div class="ach-icon">${unlocked.has(a.id) ? a.icon : "🔒"}</div>
          <div class="ach-name">${a.name}</div><div class="ach-desc">${a.desc}</div></div>`).join("")}
      </div>
    </section>`;
  }

  // ================= ランキング =================
  function renderRanking(now) {
    const st = ctx(now);
    const me = {
      id: "me", isMe: true, name: state.profile.name || "あなた", school: "あなたの記録",
      weekly: st.weekly, total: st.total, coins: state.earned, equipped: state.equipped, form: form(),
    };
    const KEYS = [["weekly", "今週の提出数", "件"], ["total", "累計提出数", "件"], ["coins", "獲得コイン", "枚"]];
    const unit = KEYS.find(k => k[0] === ui.rankKey)[2];
    const list = G.rank([...C.DEMO_USERS, me], ui.rankKey);
    const myRank = list.find(u => u.isMe).rank;
    const top = list.slice(0, 3);
    const order = [top[1], top[0], top[2]].filter(Boolean);
    return `
    <section class="panel">
      <div class="seg">${KEYS.map(([k, label]) =>
        `<button class="${k === ui.rankKey ? "on" : ""}" data-action="rank-key" data-key="${k}">${label}</button>`).join("")}</div>
      <p class="my-rank">あなたは <b>${myRank}位</b> / ${list.length}人</p>
      <div class="podium">
        ${order.map(u => `<div class="pod p${u.rank} ${u.isMe ? "me" : ""}">
          <div class="pod-avatar">${A.avatar({ equipped: u.equipped, form: u.form, mood: "happy" })}</div>
          <div class="pod-name">${esc(u.name)}</div>
          <div class="pod-block">${["", "🥇", "🥈", "🥉"][u.rank] || u.rank}<br><b>${u.value}</b>${unit}</div>
        </div>`).join("")}
      </div>
      <ol class="rank-list">
        ${list.map(u => `<li class="${u.isMe ? "me" : ""}">
          <span class="r">${u.rank}</span>
          <span class="r-avatar">${A.avatar({ equipped: u.equipped, form: u.form, mood: "normal" })}</span>
          <span class="r-name">${esc(u.name)}${u.isMe ? "（あなた）" : ""}<small>${esc(u.school)}</small></span>
          <span class="r-val"><b>${u.value}</b>${unit}</span>
        </li>`).join("")}
      </ol>
      <p class="hint">アバターが豪華な人ほど、たくさん課題を提出しています。<br>※ 試作版のため、ほかの大学生はサンプルユーザーです。</p>
    </section>`;
  }

  // ================= 描画 =================
  function render() {
    const now = new Date();
    const views = { home: renderHome, dress: renderDress, record: renderRecord, ranking: renderRanking };
    $("view").innerHTML = views[ui.tab](now);
    $("hud-coins").textContent = state.coins;
    $("hud-streak").textContent = G.streak(state.history, now);
    document.querySelectorAll(".tabbar button").forEach(b => b.classList.toggle("active", b.dataset.tab === ui.tab));
    document.querySelector(".fab").hidden = ui.tab !== "home";
    const n = state.tasks.filter(t => t.status !== "done").length;
    document.title = (n ? `(${n}) ` : "") + "課題クエスト";
  }

  // ================= モーダル・トースト =================
  function openModal(html) {
    $("modal-body").innerHTML = html;
    $("modal").hidden = false;
    const first = $("modal-body").querySelector("input");
    if (first) setTimeout(() => first.focus(), 50);
  }
  function closeModal() { $("modal").hidden = true; $("modal-body").innerHTML = ""; }

  function toast(text, cls = "") {
    const el = document.createElement("div");
    el.className = "toast " + cls;
    el.textContent = text;
    $("toast-layer").appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }

  function coinBurst(fromEl, amount) {
    const r = fromEl ? fromEl.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    const el = document.createElement("div");
    el.className = "coin-burst";
    el.textContent = `+${amount}🪙`;
    el.style.left = r.left + r.width / 2 + "px";
    el.style.top = r.top + "px";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
    const hud = document.querySelector(".chip.coin");
    hud.classList.remove("pulse"); void hud.offsetWidth; hud.classList.add("pulse");
  }

  function confetti() {
    const layer = document.createElement("div");
    layer.className = "confetti";
    layer.innerHTML = Array.from({ length: 28 }, (_, i) =>
      `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * 0.08}s;background:${["#ff8fab", "#ffd166", "#7fd8be", "#a0c4ff", "#cdb4db"][i % 5]}"></i>`).join("");
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 2200);
  }

  function addTaskForm() {
    const d = new Date(); const pad = (n) => String(n).padStart(2, "0");
    const def = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
    return `<h2>📝 課題を追加</h2>
      <form id="add-form" class="form">
        <label><span>課題名 <em>*</em></span><input name="title" required maxlength="100" placeholder="例：社会学レポート第3回"></label>
        <label><span>授業名</span><input name="subject" maxlength="50" placeholder="例：社会学概論"></label>
        <label><span>提出期限 <em>*</em></span><input name="deadline" type="datetime-local" required value="${def}"></label>
        <div class="form-actions">
          <button type="button" class="btn ghost" data-action="close">やめる</button>
          <button type="submit" class="btn primary">追加する</button>
        </div>
      </form>`;
  }

  function settingsForm() {
    const perm = "Notification" in window ? Notification.permission : "unsupported";
    const permText = { granted: "オン", denied: "ブロック中（ブラウザの設定から許可してください）", default: "オフ", unsupported: "このブラウザは非対応" }[perm];
    return `<h2>⚙️ 設定</h2>
      <form id="settings-form" class="form">
        <label><span>あなたのニックネーム</span><input name="name" maxlength="20" value="${esc(state.profile.name)}"></label>
        <label><span>アバターの名前</span><input name="charName" maxlength="12" value="${esc(state.profile.charName)}"></label>
        <div class="setting-row"><span>🔔 通知：${permText}</span>
          ${perm === "default" || (perm === "granted" && !state.notify.enabled) ? `<button type="button" class="btn small" data-action="enable-notify">オンにする</button>` : ""}
          ${perm === "granted" && state.notify.enabled ? `<button type="button" class="btn small ghost" data-action="disable-notify">オフにする</button>` : ""}
        </div>
        <p class="hint">通知は、このページを開いている間（タブがうしろにあってもOK）に届きます。期限の24時間前・1時間前と、毎日20時に「のこりの課題」をお知らせします。</p>
        <div class="form-actions">
          <button type="button" class="btn danger small" data-action="reset">データをすべて消す</button>
          <button type="submit" class="btn primary">保存</button>
        </div>
      </form>`;
  }

  function welcomeForm() {
    return `<div class="welcome">
      <div class="avatar-wrap">${A.avatar({ equipped: state.equipped, form: "sprout", mood: "happy" })}</div>
      <h2>課題クエストへようこそ！</h2>
      <p>課題を終わらせるたびにコインがもらえて、アバターと植物が育つよ。早く終わらせるほどコインが多い！</p>
      <form id="welcome-form" class="form">
        <label><span>あなたのニックネーム</span><input name="name" maxlength="20" required placeholder="例：ゆいは"></label>
        <label><span>アバターの名前</span><input name="charName" maxlength="12" value="${esc(state.profile.charName)}"></label>
        <button type="submit" class="btn primary wide">はじめる</button>
      </form></div>`;
  }

  // ================= 操作 =================
  function findTask(el) {
    const li = el.closest(".task");
    return li ? state.tasks.find(t => t.id === li.dataset.id) : null;
  }

  function completeTask(task, el) {
    const now = new Date();
    if (state.history.some(h => h.taskId === task.id)) return;
    const before = { plant: G.plantStage(state.history.length).index, level: lvl().level, ach: new Set(G.unlockedAchievements(ctx(now))) };
    const r = previewReward(task, now);
    state.tasks = state.tasks.map(t => t.id === task.id ? T.setStatus(t, "done") : t);
    state.history.push({ taskId: task.id, title: task.title, at: now.toISOString(), onTime: r.onTime, early: r.early, points: r.points });
    state.coins += r.points;
    state.earned += r.points;
    state.affection += G.AFFECTION.submit;
    save();
    coinBurst(el, r.points);

    const after = { plant: G.plantStage(state.history.length), level: lvl().level, ach: G.unlockedAchievements(ctx(now)) };
    const newAch = G.ACHIEVEMENTS.filter(a => after.ach.includes(a.id) && !before.ach.has(a.id));
    const events = [];
    if (after.plant.index > before.plant) events.push(`🌱 植物が「${after.plant.name}」に育った！`);
    if (after.level > before.level) events.push(`💗 ${esc(state.profile.charName)}が Lv.${after.level} になった！`);
    if (G.charForm(after.level).id !== G.charForm(before.level).id) events.push(`✨ 「${G.charForm(after.level).name}」に進化！`);
    newAch.forEach(a => events.push(`${a.icon} 実績「${a.name}」を獲得！`));

    setTimeout(() => {
      render();
      const av = document.getElementById("home-avatar");
      if (av) av.classList.add("jump");
      if (events.length) {
        confetti();
        openModal(`<div class="celebrate">
          <div class="avatar-wrap">${A.avatar({ equipped: state.equipped, form: form(), mood: "happy" })}</div>
          <h2>🎉 提出おつかれさま！</h2>
          <ul class="reward-list">${r.items.map(([l, p]) => `<li><span>${l}</span><b>+${p}</b></li>`).join("")}
            <li class="sum"><span>合計</span><b>🪙+${r.points}</b></li></ul>
          <ul class="events">${events.map(e => `<li>${e}</li>`).join("")}</ul>
          <button class="btn primary wide" data-action="close">やったー！</button></div>`);
      } else {
        toast(`🎉 提出おつかれさま！ ${r.items.map(([l, p]) => `${l}+${p}`).join(" / ")}`, "good");
      }
    }, 350);
  }

  function undoTask(task, status = "todo") {
    const h = state.history.find(x => x.taskId === task.id);
    if (h) {
      state.history = state.history.filter(x => x !== h);
      state.coins = Math.max(0, state.coins - h.points);
      state.earned = Math.max(0, state.earned - h.points);
      state.affection = Math.max(0, state.affection - G.AFFECTION.submit);
    }
    state.tasks = state.tasks.map(t => t.id === task.id ? T.setStatus(t, status) : t);
    save();
    render();
    if (h) toast(`提出を取り消しました（🪙-${h.points}）`);
  }

  const actions = {
    complete: (el) => { const t = findTask(el); if (t) { el.classList.add("on"); el.textContent = "✓"; completeTask(t, el); } },
    undo: (el) => { const t = findTask(el); if (t && confirm(`「${t.title}」の提出を取り消しますか？`)) undoTask(t); },
    "cycle-status": (el) => {
      const t = findTask(el); if (!t) return;
      state.tasks = state.tasks.map(x => x.id === t.id ? T.setStatus(x, t.status === "todo" ? "doing" : "todo") : x);
      save(); render();
    },
    delete: (el) => {
      const t = findTask(el);
      if (t && confirm(`「${t.title}」を削除しますか？`)) {
        state.tasks = state.tasks.filter(x => x.id !== t.id);
        save(); render();
      }
    },
    "toggle-done": () => { ui.showDone = !ui.showDone; render(); },
    "open-add": () => openModal(addTaskForm()),
    "open-settings": () => openModal(settingsForm()),
    close: () => closeModal(),
    "shop-cat": (el) => { ui.shopCat = el.dataset.cat; render(); },
    "rank-key": (el) => { ui.rankKey = el.dataset.key; render(); },
    item: (el) => {
      const it = G.findItem(el.dataset.id); if (!it) return;
      if (!state.owned.includes(it.id)) {
        if (state.coins < it.price) { toast(`コインが足りないよ（あと🪙${it.price - state.coins}）`, "bad"); return; }
        if (!confirm(`「${it.name}」を🪙${it.price}で買いますか？`)) return;
        state.coins -= it.price;
        state.owned.push(it.id);
        state.bought++;
        toast(`「${it.name}」を手に入れた！`, "good");
      }
      state.equipped[it.cat] = it.id;
      save(); render();
    },
    snack: () => {
      if (state.coins < G.SNACK_COST) return;
      const before = lvl().level;
      state.coins -= G.SNACK_COST;
      state.affection += G.AFFECTION.snack;
      save(); render();
      const av = document.getElementById("dress-avatar");
      if (av) av.classList.add("jump");
      toast(lvl().level > before ? `💗 Lv.${lvl().level} になった！` : "🍪 もぐもぐ…おいしい！", "good");
    },
    "enable-notify": async () => {
      state.notify.asked = true;
      if (!("Notification" in window)) return;
      const p = await Notification.requestPermission();
      state.notify.enabled = p === "granted";
      save(); closeModal(); render();
      toast(p === "granted" ? "🔔 通知をオンにしました" : "通知は許可されませんでした");
      checkNotifications();
    },
    "disable-notify": () => { state.notify.enabled = false; save(); closeModal(); toast("通知をオフにしました"); },
    reset: () => {
      if (confirm("課題・コイン・アバターなど、すべてのデータを消します。よろしいですか？")) {
        localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY);
        state = defaults(); closeModal(); render(); openModal(welcomeForm());
      }
    },
  };

  document.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-tab]");
    if (tab) { ui.tab = tab.dataset.tab; render(); window.scrollTo(0, 0); return; }
    const a = e.target.closest("[data-action]");
    if (a && actions[a.dataset.action]) { actions[a.dataset.action](a); return; }
    if (e.target === $("modal") && !document.getElementById("welcome-form")) closeModal();
  });

  document.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (e.target.id === "add-form") {
      try {
        state.tasks.push(T.createTask({ title: f.get("title"), subject: f.get("subject"), deadline: f.get("deadline") }));
        save(); closeModal(); ui.tab = "home"; render();
        toast("📝 課題を追加しました");
      } catch (err) { toast(err.message, "bad"); }
    } else if (e.target.id === "settings-form" || e.target.id === "welcome-form") {
      state.profile.name = String(f.get("name") || "").trim();
      state.profile.charName = String(f.get("charName") || "").trim() || "めばえ";
      save(); closeModal(); render();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("modal").hidden && !document.getElementById("welcome-form")) closeModal();
  });

  // ================= 通知 =================
  function notify(key, title, body) {
    if (state.notify.sent[key]) return;
    state.notify.sent[key] = Date.now();
    save();
    try { new Notification(title, { body, tag: key }); } catch { /* 一部ブラウザはページからの通知に非対応 */ }
  }

  function checkNotifications() {
    if (!state.notify.enabled || !("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date();
    const active = state.tasks.filter(t => t.status !== "done");
    active.forEach(t => {
      const diff = new Date(t.deadline) - now;
      if (diff > 0 && diff <= 60 * 60 * 1000) notify(`h1-${t.id}`, "⏰ しめきりまで1時間！", `「${t.title}」のしめきりが近いよ`);
      else if (diff > 0 && diff <= 24 * 60 * 60 * 1000) notify(`h24-${t.id}`, "📌 しめきりまで24時間", `「${t.title}」は ${formatDeadline(t.deadline)} までだよ`);
    });
    const dayKey = `daily-${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    if (active.length && now.getHours() >= 20) {
      notify(dayKey, `📝 課題があるよー`, `のこりの課題が${active.length}件。終わらせてコインをゲットしよう！`);
    }
    // 古い送信記録を掃除（30日より前）
    const limit = Date.now() - 30 * 24 * 60 * 60 * 1000;
    Object.keys(state.notify.sent).forEach(k => { if (state.notify.sent[k] < limit) delete state.notify.sent[k]; });
  }

  // ================= 起動 =================
  render();
  if (!state.profile.name) openModal(welcomeForm());
  checkNotifications();
  setInterval(() => {
    checkNotifications();
    if ($("modal").hidden) render(); // 残り時間・警告を更新
  }, 60 * 1000);
})();

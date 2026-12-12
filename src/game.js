// ゲーム要素のロジック（ポイント・植物の成長・連続記録・実績・キャラ育成・ショップ）
// DOM に依存しない純粋な関数群
(function (global) {
  const DAY = 24 * 60 * 60 * 1000;

  // ---- 植物の成長段階（提出数で成長） ----
  const PLANT_STAGES = [
    { min: 0, name: "たね", msg: "課題を提出すると芽が出るよ" },
    { min: 1, name: "めばえ", msg: "小さな芽が出たよ！" },
    { min: 3, name: "ふたば", msg: "ふたばが開いたよ" },
    { min: 6, name: "わかば", msg: "葉っぱが増えてきた！" },
    { min: 10, name: "こぎ", msg: "小さな木になったよ" },
    { min: 15, name: "おおきな木", msg: "立派な木に育ったね" },
    { min: 21, name: "花さく木", msg: "花が咲いたよ！" },
    { min: 30, name: "実りの木", msg: "実がなった！最高の習慣だね" },
  ];

  function plantStage(count) {
    let index = 0;
    PLANT_STAGES.forEach((s, i) => { if (count >= s.min) index = i; });
    const cur = PLANT_STAGES[index];
    const next = PLANT_STAGES[index + 1] || null;
    const progress = next ? (count - cur.min) / (next.min - cur.min) : 1;
    return { index, ...cur, next, progress, remaining: next ? next.min - count : 0 };
  }

  // ---- 日付ユーティリティ ----
  function dayKey(d) {
    d = new Date(d);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function startOfDay(d) {
    d = new Date(d);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function startOfWeek(d) { // 月曜始まり
    const s = startOfDay(d);
    const diff = (s.getDay() + 6) % 7;
    s.setDate(s.getDate() - diff);
    return s;
  }

  // 連続提出日数（今日 or 昨日から遡って、1件以上提出した日が続いている日数）
  function streak(history, now = new Date()) {
    const days = new Set(history.map(h => dayKey(h.at)));
    const d = startOfDay(now);
    if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function bestStreak(history) {
    const days = [...new Set(history.map(h => startOfDay(h.at).getTime()))].sort((a, b) => a - b);
    let best = 0, cur = 0, prev = null;
    days.forEach(t => {
      // 夏時間でも1日差を判定できるよう丸める
      cur = prev !== null && Math.round((t - prev) / DAY) === 1 ? cur + 1 : 1;
      best = Math.max(best, cur);
      prev = t;
    });
    return best;
  }

  function weeklyCount(history, now = new Date()) {
    const s = startOfWeek(now).getTime();
    return history.filter(h => new Date(h.at).getTime() >= s).length;
  }

  // 直近 n 日の日別提出数（古い順）
  function dailyCounts(history, now = new Date(), n = 28) {
    const map = {};
    history.forEach(h => { const k = dayKey(h.at); map[k] = (map[k] || 0) + 1; });
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = startOfDay(now);
      d.setDate(d.getDate() - i);
      out.push({ date: d, count: map[dayKey(d)] || 0 });
    }
    return out;
  }

  // ---- ポイント ----
  // 提出: 10 / 期限内: +5 / 24時間以上前: +5 / 3日以上前: さらに+10 / 連続ボーナス: 2×連続日数(最大10日)
  // 早く終わらせるほど多くのコインがもらえる
  const POINTS = { base: 10, onTime: 5, early: 5, veryEarly: 10, streakPer: 2, streakMax: 10, late: 5 };

  function reward(task, at = new Date(), streakDays = 0) {
    const diff = new Date(task.deadline).getTime() - new Date(at).getTime();
    const onTime = diff >= 0;
    const early = diff >= DAY;
    const veryEarly = diff >= 3 * DAY;
    const items = [];
    if (onTime) {
      items.push(["提出ボーナス", POINTS.base]);
      items.push(["期限内に提出", POINTS.onTime]);
      if (early) items.push(["1日以上前に提出", POINTS.early]);
      if (veryEarly) items.push(["3日以上前に提出", POINTS.veryEarly]);
    } else {
      items.push(["遅れても提出えらい！", POINTS.late]);
    }
    const sb = Math.min(streakDays, POINTS.streakMax) * POINTS.streakPer;
    if (streakDays >= 2 && sb > 0) items.push([`${streakDays}日連続ボーナス`, sb]);
    const points = items.reduce((s, [, p]) => s + p, 0);
    return { points, onTime, early, veryEarly, items };
  }

  // ---- 統計 ----
  function stats(history, now = new Date()) {
    const total = history.length;
    const onTime = history.filter(h => h.onTime).length;
    return {
      total,
      onTime,
      early: history.filter(h => h.early).length,
      onTimeRate: total ? Math.round((onTime / total) * 100) : 0,
      streak: streak(history, now),
      bestStreak: bestStreak(history),
      weekly: weeklyCount(history, now),
      plant: plantStage(total),
    };
  }

  // ---- 実績バッジ ----
  const ACHIEVEMENTS = [
    { id: "first", icon: "🌱", name: "はじめの一歩", desc: "はじめて課題を提出", test: c => c.total >= 1 },
    { id: "total5", icon: "📗", name: "コツコツ5件", desc: "累計5件提出", test: c => c.total >= 5 },
    { id: "total10", icon: "📚", name: "10件達成", desc: "累計10件提出", test: c => c.total >= 10 },
    { id: "total30", icon: "🏅", name: "課題マスター", desc: "累計30件提出", test: c => c.total >= 30 },
    { id: "streak3", icon: "🔥", name: "3日連続", desc: "3日連続で提出", test: c => c.bestStreak >= 3 },
    { id: "streak7", icon: "💎", name: "1週間連続", desc: "7日連続で提出", test: c => c.bestStreak >= 7 },
    { id: "early5", icon: "⏰", name: "余裕の人", desc: "締切24時間前までに5回提出", test: c => c.early >= 5 },
    { id: "ontime10", icon: "🎯", name: "期限まもる人", desc: "期限内に10回提出", test: c => c.onTime >= 10 },
    { id: "tree", icon: "🌳", name: "木を育てた", desc: "植物が「こぎ」に成長", test: c => c.total >= 10 },
    { id: "fruit", icon: "🍎", name: "実りの木", desc: "植物が最終段階に成長", test: c => c.total >= 30 },
    { id: "dress", icon: "🎀", name: "おしゃれさん", desc: "はじめて着せ替えアイテムを買う", test: c => c.bought >= 1 },
  ];

  function unlockedAchievements(ctx) {
    return ACHIEVEMENTS.filter(a => a.test(ctx)).map(a => a.id);
  }

  // ---- キャラクター育成 ----
  const AFFECTION = { submit: 10, snack: 15 };
  const SNACK_COST = 20;
  const LEVEL_STEP = 50;

  function charLevel(affection) {
    const level = 1 + Math.floor(affection / LEVEL_STEP);
    return { level, progress: (affection % LEVEL_STEP) / LEVEL_STEP, toNext: LEVEL_STEP - (affection % LEVEL_STEP) };
  }
  function charForm(level) {
    if (level >= 6) return { id: "flower", name: "おはなフォーム" };
    if (level >= 3) return { id: "leaf", name: "はっぱフォーム" };
    return { id: "sprout", name: "めばえフォーム" };
  }

  // ---- ショップ ----
  const SHOP_CATEGORIES = [
    { id: "color", name: "からだ" },
    { id: "hat", name: "ぼうし" },
    { id: "glasses", name: "めがね" },
    { id: "bg", name: "はいけい" },
  ];
  const SHOP_ITEMS = [
    { id: "color-white", cat: "color", name: "おもち", price: 0 },
    { id: "color-peach", cat: "color", name: "もも", price: 30 },
    { id: "color-sky", cat: "color", name: "そら", price: 30 },
    { id: "color-lemon", cat: "color", name: "レモン", price: 30 },
    { id: "color-mint", cat: "color", name: "ミント", price: 50 },
    { id: "hat-none", cat: "hat", name: "なし", price: 0 },
    { id: "hat-ribbon", cat: "hat", name: "リボン", price: 40 },
    { id: "hat-beret", cat: "hat", name: "ベレー帽", price: 60 },
    { id: "hat-grad", cat: "hat", name: "角帽", price: 100 },
    { id: "hat-crown", cat: "hat", name: "おうかん", price: 200 },
    { id: "glasses-none", cat: "glasses", name: "なし", price: 0 },
    { id: "glasses-round", cat: "glasses", name: "まるめがね", price: 40 },
    { id: "glasses-sun", cat: "glasses", name: "サングラス", price: 80 },
    { id: "bg-room", cat: "bg", name: "おへや", price: 0 },
    { id: "bg-library", cat: "bg", name: "図書館", price: 60 },
    { id: "bg-sakura", cat: "bg", name: "さくら", price: 80 },
    { id: "bg-night", cat: "bg", name: "星空", price: 120 },
  ];
  const DEFAULT_OWNED = SHOP_ITEMS.filter(i => i.price === 0).map(i => i.id);
  const DEFAULT_EQUIPPED = { color: "color-white", hat: "hat-none", glasses: "glasses-none", bg: "bg-room" };

  function findItem(id) { return SHOP_ITEMS.find(i => i.id === id) || null; }

  // ---- ランキング ----
  function rank(users, key) {
    const sorted = [...users].sort((a, b) => b[key] - a[key] || (a.isMe ? -1 : b.isMe ? 1 : 0));
    let prev = null, r = 0;
    return sorted.map((u, i) => {
      if (u[key] !== prev) { r = i + 1; prev = u[key]; }
      return { ...u, rank: r, value: u[key] };
    });
  }

  global.Game = {
    PLANT_STAGES, plantStage, streak, bestStreak, weeklyCount, dailyCounts, startOfWeek,
    POINTS, reward, stats, ACHIEVEMENTS, unlockedAchievements,
    AFFECTION, SNACK_COST, charLevel, charForm,
    SHOP_CATEGORIES, SHOP_ITEMS, DEFAULT_OWNED, DEFAULT_EQUIPPED, findItem, rank,
  };
  if (typeof module !== "undefined") module.exports = global.Game;
})(typeof window !== "undefined" ? window : globalThis);

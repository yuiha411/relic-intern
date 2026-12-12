// オープンチャット・ランキングのデモデータ
// ※ 現在はサーバーがないため、他のユーザーは端末内のサンプルユーザーです
(function (global) {
  const DEMO_USERS = [
    { id: "u1", name: "ゆい", tag: "文学部2年", color: "#ffb4a2", weekly: 6, total: 42, points: 610 },
    { id: "u2", name: "けんた", tag: "工学部3年", color: "#a0c4ff", weekly: 4, total: 35, points: 480 },
    { id: "u3", name: "さき", tag: "経済学部1年", color: "#ffd97d", weekly: 5, total: 18, points: 260 },
    { id: "u4", name: "はると", tag: "法学部2年", color: "#9bdeac", weekly: 2, total: 27, points: 350 },
    { id: "u5", name: "みお", tag: "教育学部4年", color: "#cdb4db", weekly: 3, total: 12, points: 170 },
    { id: "u6", name: "そうま", tag: "理学部1年", color: "#ffc6ff", weekly: 1, total: 8, points: 95 },
    { id: "u7", name: "あおい", tag: "看護学部2年", color: "#bde0fe", weekly: 3, total: 21, points: 300 },
  ];

  const ROOMS = [
    { id: "question", name: "質問・相談", icon: "🙋", desc: "課題のわからないところを聞いてみよう" },
    { id: "progress", name: "進捗シェア", icon: "📈", desc: "今日の進み具合を報告しよう" },
    { id: "cheer", name: "はげまし", icon: "📣", desc: "おたがいに応援しあおう" },
  ];

  const STAMPS = ["がんばれ〜！📣", "えらい！✨", "いっしょにがんばろ💪", "おつかれさま☕", "ナイス提出！🎉"];

  const MIN = 60 * 1000;
  function seedMessages(now = Date.now()) {
    const m = (id, room, user, text, ago, likes) => ({
      id, room, userId: user, text, at: new Date(now - ago * MIN).toISOString(), likes, liked: false,
    });
    return [
      m("s1", "question", "u3", "レポートの参考文献ってみんな何冊くらい入れてる？", 180, 2),
      m("s2", "question", "u1", "私は3〜5冊くらい！先生の指定がなければ本と論文を混ぜてるよ", 170, 4),
      m("s3", "question", "u6", "統計学の課題、t検定の使いどころがよく分からない…", 60, 1),
      m("s4", "question", "u2", "2つのグループの平均を比べたいときに使うよ！教科書5章がわかりやすい", 45, 3),
      m("s5", "progress", "u4", "今日はゼミの発表資料を半分まで作った📝", 240, 2),
      m("s6", "progress", "u1", "英語エッセイ提出完了！今週3件目🎉", 90, 5),
      m("s7", "progress", "u7", "実習記録あと2日分…がんばる", 30, 2),
      m("s8", "cheer", "u5", "卒論つらいけどみんなと一緒ならがんばれる！", 300, 6),
      m("s9", "cheer", "u2", "期末まであと少し、みんなファイト🔥", 120, 4),
      m("s10", "cheer", "u3", "今日も1件提出できた！木が育ってうれしい🌳", 20, 3),
    ];
  }

  const REPLIES = {
    question: ["いい質問！私も気になってた", "先生のオフィスアワーで聞くのもアリだよ", "シラバスに書いてあるかも！", "わかったら教えてね〜"],
    progress: ["おつかれさま！えらい✨", "その調子〜！", "私もがんばろ…！", "ナイス進捗🎉"],
    cheer: ["いっしょにがんばろ💪", "応援してるよ📣", "ありがと〜！元気でた", "今日もえらい！"],
  };

  function botReply(room, seed = Math.random()) {
    const list = REPLIES[room] || REPLIES.cheer;
    const user = DEMO_USERS[Math.floor(seed * DEMO_USERS.length) % DEMO_USERS.length];
    const text = list[Math.floor(seed * 997) % list.length];
    return { userId: user.id, text };
  }

  function findUser(id) { return DEMO_USERS.find(u => u.id === id) || null; }

  global.Community = { DEMO_USERS, ROOMS, STAMPS, seedMessages, botReply, findUser };
  if (typeof module !== "undefined") module.exports = global.Community;
})(typeof window !== "undefined" ? window : globalThis);

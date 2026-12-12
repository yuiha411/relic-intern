// 全国ランキングのデモデータ
// ※ 今はサーバーがないため、ほかの大学生はこの端末内のサンプルユーザーです
(function (global) {
  const DEMO_USERS = [
    { id: "u1", name: "ゆい", school: "北海道の大学・文学部2年", weekly: 9, total: 42, coins: 820,
      equipped: { color: "color-peach", hat: "hat-crown", glasses: "glasses-round", bg: "bg-sakura" }, form: "flower" },
    { id: "u2", name: "けんた", school: "東京の大学・工学部3年", weekly: 7, total: 35, coins: 640,
      equipped: { color: "color-sky", hat: "hat-grad", glasses: "glasses-sun", bg: "bg-night" }, form: "flower" },
    { id: "u3", name: "あおい", school: "大阪の大学・看護学部2年", weekly: 6, total: 27, coins: 470,
      equipped: { color: "color-mint", hat: "hat-beret", glasses: "glasses-none", bg: "bg-library" }, form: "leaf" },
    { id: "u4", name: "はると", school: "福岡の大学・法学部2年", weekly: 4, total: 21, coins: 360,
      equipped: { color: "color-lemon", hat: "hat-ribbon", glasses: "glasses-none", bg: "bg-room" }, form: "leaf" },
    { id: "u5", name: "さき", school: "愛知の大学・経済学部1年", weekly: 3, total: 12, coins: 190,
      equipped: { color: "color-white", hat: "hat-ribbon", glasses: "glasses-none", bg: "bg-room" }, form: "sprout" },
    { id: "u6", name: "そうま", school: "宮城の大学・理学部1年", weekly: 1, total: 6, coins: 80,
      equipped: { color: "color-white", hat: "hat-none", glasses: "glasses-none", bg: "bg-room" }, form: "sprout" },
  ];

  global.Community = { DEMO_USERS };
  if (typeof module !== "undefined") module.exports = global.Community;
})(typeof window !== "undefined" ? window : globalThis);

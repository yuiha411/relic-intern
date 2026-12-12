const test = require("node:test");
const assert = require("node:assert");
const G = require("../src/game.js");

const D = (y, m, d, h = 12) => new Date(y, m - 1, d, h);
const now = D(2026, 12, 12, 10);

test("植物は提出数で成長する", () => {
  assert.equal(G.plantStage(0).name, "たね");
  assert.equal(G.plantStage(1).name, "めばえ");
  assert.equal(G.plantStage(2).remaining, 1);
  assert.equal(G.plantStage(30).name, "実りの木");
  assert.equal(G.plantStage(100).next, null);
});

test("早く提出するほどコインが多い", () => {
  const task = (deadline) => ({ deadline: deadline.toISOString() });
  const late = G.reward(task(D(2026, 12, 11)), now, 0).points;
  const justInTime = G.reward(task(D(2026, 12, 12, 20)), now, 0).points;
  const oneDay = G.reward(task(D(2026, 12, 14)), now, 0).points;
  const threeDays = G.reward(task(D(2026, 12, 20)), now, 0).points;
  assert.deepEqual([late, justInTime, oneDay, threeDays], [5, 15, 20, 30]);
});

test("連続ボーナスは2日以上で付く", () => {
  const t = { deadline: D(2026, 12, 12, 20).toISOString() };
  assert.equal(G.reward(t, now, 1).points, 15);
  assert.equal(G.reward(t, now, 3).points, 21);
  assert.equal(G.reward(t, now, 50).points, 35); // 上限10日分
});

test("連続提出日数", () => {
  const h = (...ds) => ds.map(d => ({ at: d.toISOString() }));
  assert.equal(G.streak(h(D(2026, 12, 12), D(2026, 12, 11), D(2026, 12, 10)), now), 3);
  assert.equal(G.streak(h(D(2026, 12, 11), D(2026, 12, 10)), now), 2); // 今日まだでも続いている
  assert.equal(G.streak(h(D(2026, 12, 9)), now), 0);
  assert.equal(G.bestStreak(h(D(2026, 12, 1), D(2026, 12, 2), D(2026, 12, 3), D(2026, 12, 9))), 3);
});

test("今週（月曜始まり）の提出数", () => {
  const h = [D(2026, 12, 7), D(2026, 12, 12), D(2026, 12, 6)].map(d => ({ at: d.toISOString() }));
  assert.equal(G.weeklyCount(h, now), 2);
});

test("アバターのレベルと進化", () => {
  assert.equal(G.charLevel(0).level, 1);
  assert.equal(G.charLevel(100).level, 3);
  assert.equal(G.charForm(1).id, "sprout");
  assert.equal(G.charForm(3).id, "leaf");
  assert.equal(G.charForm(6).id, "flower");
});

test("ランキングは同点を同順位にする", () => {
  const r = G.rank([{ id: "a", v: 3 }, { id: "b", v: 5 }, { id: "c", v: 3 }], "v");
  assert.deepEqual(r.map(u => [u.id, u.rank]), [["b", 1], ["a", 2], ["c", 2]]);
});

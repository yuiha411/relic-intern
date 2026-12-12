const test = require("node:test");
const assert = require("node:assert");
const T = require("../src/tasks.js");

const now = new Date(2026, 11, 12, 10, 0);
const mk = (title, deadline, status = "todo") =>
  ({ ...T.createTask({ title, deadline }), status });

test("createTask はタイトル・期限を検証する", () => {
  assert.throws(() => T.createTask({ title: " ", deadline: now }));
  assert.throws(() => T.createTask({ title: "a", deadline: "xx" }));
  assert.equal(T.createTask({ title: " レポート ", deadline: now }).title, "レポート");
});

test("urgency の判定", () => {
  assert.equal(T.urgency(mk("a", new Date(2026, 11, 12, 9)), now), "overdue");
  assert.equal(T.urgency(mk("a", new Date(2026, 11, 13, 9)), now), "urgent");
  assert.equal(T.urgency(mk("a", new Date(2026, 11, 14, 9)), now), "soon");
  assert.equal(T.urgency(mk("a", new Date(2026, 11, 20)), now), "normal");
  assert.equal(T.urgency(mk("a", new Date(2026, 11, 1), "done"), now), "done");
});

test("todayTasks は今日締切と期限切れの未提出のみ", () => {
  const tasks = [
    mk("今日", new Date(2026, 11, 12, 23, 59)),
    mk("昨日", new Date(2026, 11, 11, 23, 59)),
    mk("明日", new Date(2026, 11, 13, 9)),
    mk("今日済", new Date(2026, 11, 12, 23), "done"),
  ];
  assert.deepEqual(T.todayTasks(tasks, now).map(t => t.title), ["昨日", "今日"]);
});

test("setStatus で完了日時が記録・解除される", () => {
  const t = T.setStatus(mk("a", now), "done");
  assert.ok(t.completedAt);
  assert.equal(T.setStatus(t, "doing").completedAt, null);
  assert.throws(() => T.setStatus(t, "xxx"));
});

test("remainingText", () => {
  assert.equal(T.remainingText(mk("a", new Date(2026, 11, 12, 13)), now), "あと3時間");
  assert.equal(T.remainingText(mk("a", new Date(2026, 11, 10, 10)), now), "2日超過");
});

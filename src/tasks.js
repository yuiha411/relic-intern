// 課題データのロジック（DOMに依存しない純粋な関数群）
(function (global) {
  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;

  // 警告レベルのしきい値
  const URGENT_MS = DAY;      // 24時間以内 → 緊急
  const SOON_MS = 3 * DAY;    // 3日以内   → 注意

  const STATUS_LABELS = { todo: "未着手", doing: "作業中", done: "提出済み" };

  function createTask({ title, subject, deadline }) {
    const t = String(title || "").trim();
    if (!t) throw new Error("課題名を入力してください");
    const d = new Date(deadline);
    if (isNaN(d.getTime())) throw new Error("提出期限を正しく入力してください");
    return {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      title: t,
      subject: String(subject || "").trim(),
      deadline: d.toISOString(),
      status: "todo",
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
  }

  function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  // 警告レベル: done / overdue / urgent / soon / normal
  function urgency(task, now = new Date()) {
    if (task.status === "done") return "done";
    const diff = new Date(task.deadline).getTime() - now.getTime();
    if (diff < 0) return "overdue";
    if (diff <= URGENT_MS) return "urgent";
    if (diff <= SOON_MS) return "soon";
    return "normal";
  }

  function isDueToday(task, now = new Date()) {
    return isSameDay(new Date(task.deadline), now);
  }

  // 今日提出するべき課題（今日締切で未提出 + 期限切れの未提出）
  function todayTasks(tasks, now = new Date()) {
    return sortByDeadline(tasks.filter(t =>
      t.status !== "done" && (isDueToday(t, now) || urgency(t, now) === "overdue")
    ));
  }

  function warningTasks(tasks, now = new Date()) {
    return sortByDeadline(tasks.filter(t => {
      const u = urgency(t, now);
      return u === "overdue" || u === "urgent" || u === "soon";
    }));
  }

  function sortByDeadline(tasks) {
    return [...tasks].sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  }

  function filterTasks(tasks, filter) {
    if (filter === "done") return tasks.filter(t => t.status === "done")
      .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));
    if (filter === "active") return sortByDeadline(tasks.filter(t => t.status !== "done"));
    return sortByDeadline(tasks);
  }

  function setStatus(task, status) {
    if (!STATUS_LABELS[status]) throw new Error("不正な状態です: " + status);
    return {
      ...task,
      status,
      completedAt: status === "done" ? (task.completedAt || new Date().toISOString()) : null,
    };
  }

  // 「あと3時間」「2日超過」のような残り時間表示
  function remainingText(task, now = new Date()) {
    const diff = new Date(task.deadline).getTime() - now.getTime();
    const abs = Math.abs(diff);
    let text;
    if (abs < HOUR) text = Math.max(1, Math.floor(abs / 60000)) + "分";
    else if (abs < DAY) text = Math.floor(abs / HOUR) + "時間";
    else text = Math.floor(abs / DAY) + "日";
    return diff < 0 ? text + "超過" : "あと" + text;
  }

  global.Tasks = {
    STATUS_LABELS, createTask, urgency, isDueToday, todayTasks,
    warningTasks, filterTasks, setStatus, remainingText, sortByDeadline,
  };
  if (typeof module !== "undefined") module.exports = global.Tasks;
})(typeof window !== "undefined" ? window : globalThis);

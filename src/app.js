// 画面表示と操作
(function () {
  const STORAGE_KEY = "kadai-quest.tasks.v1";
  const T = window.Tasks;
  let tasks = load();
  let currentFilter = "active";

  const $ = (id) => document.getElementById(id);
  const template = $("task-template");

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function formatDeadline(iso) {
    const d = new Date(iso);
    const w = "日月火水木金土"[d.getDay()];
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${hh}:${mm}`;
  }

  const BADGE = {
    overdue: "期限切れ",
    urgent: "24時間以内",
    soon: "3日以内",
    done: "提出済み",
    normal: "",
  };

  function renderTask(task, now) {
    const node = template.content.firstElementChild.cloneNode(true);
    const level = T.urgency(task, now);
    node.dataset.id = task.id;
    node.classList.add("level-" + level);
    node.querySelector(".task-title").textContent = task.title;
    node.querySelector(".task-subject").textContent = task.subject;
    node.querySelector(".task-subject").hidden = !task.subject;
    node.querySelector(".task-deadline").textContent =
      "⏰ " + formatDeadline(task.deadline) +
      (task.status === "done" ? "" : "（" + T.remainingText(task, now) + "）");
    const badge = node.querySelector(".badge");
    badge.textContent = BADGE[level];
    badge.hidden = !BADGE[level];
    node.querySelector(".status-select").value = task.status;
    node.querySelector(".complete").hidden = task.status === "done";
    return node;
  }

  function renderList(listEl, emptyEl, items, now) {
    listEl.replaceChildren(...items.map(t => renderTask(t, now)));
    emptyEl.hidden = items.length > 0;
  }

  function renderAlerts(now) {
    const warn = T.warningTasks(tasks, now);
    const box = $("alerts");
    box.replaceChildren();
    if (!warn.length) return;
    const counts = { overdue: 0, urgent: 0, soon: 0 };
    warn.forEach(t => counts[T.urgency(t, now)]++);
    const msgs = [];
    if (counts.overdue) msgs.push(["overdue", `⚠️ 期限を過ぎた課題が ${counts.overdue} 件あります！`]);
    if (counts.urgent) msgs.push(["urgent", `🚨 24時間以内に締切の課題が ${counts.urgent} 件あります`]);
    if (counts.soon) msgs.push(["soon", `⏳ 3日以内に締切の課題が ${counts.soon} 件あります`]);
    msgs.forEach(([level, text]) => {
      const div = document.createElement("div");
      div.className = "alert alert-" + level;
      div.textContent = text;
      box.appendChild(div);
    });
  }

  function render() {
    const now = new Date();
    $("today").textContent = "今日は " + formatDeadline(now.toISOString()).split(" ")[0];
    renderAlerts(now);
    renderList($("today-list"), $("today-empty"), T.todayTasks(tasks, now), now);
    renderList($("all-list"), $("all-empty"), T.filterTasks(tasks, currentFilter), now);
  }

  function update(id, fn) {
    tasks = tasks.map(t => (t.id === id ? fn(t) : t));
    save();
    render();
  }

  // 登録
  $("task-form").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
      tasks.push(T.createTask({
        title: $("title").value,
        subject: $("subject").value,
        deadline: $("deadline").value,
      }));
      save();
      e.target.reset();
      render();
    } catch (err) {
      alert(err.message);
    }
  });

  // 一覧内の操作（イベント委譲）
  document.addEventListener("click", (e) => {
    const li = e.target.closest(".task");
    if (li && e.target.closest(".complete")) {
      update(li.dataset.id, t => T.setStatus(t, "done"));
      celebrate();
    } else if (li && e.target.closest(".delete")) {
      const task = tasks.find(t => t.id === li.dataset.id);
      if (task && confirm(`「${task.title}」を削除しますか？`)) {
        tasks = tasks.filter(t => t.id !== task.id);
        save();
        render();
      }
    }
    const f = e.target.closest(".filter");
    if (f) {
      currentFilter = f.dataset.filter;
      document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === f));
      render();
    }
  });

  document.addEventListener("change", (e) => {
    if (!e.target.matches(".status-select")) return;
    const li = e.target.closest(".task");
    update(li.dataset.id, t => T.setStatus(t, e.target.value));
  });

  function celebrate() {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = "🎉 提出完了！おつかれさま！";
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
  }

  // 初期値：期限欄に今日の23:59をセット
  function defaultDeadline() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
  }
  $("deadline").value = defaultDeadline();
  $("task-form").addEventListener("reset", () =>
    setTimeout(() => ($("deadline").value = defaultDeadline())));

  render();
  // 残り時間・警告を1分ごとに更新
  setInterval(render, 60 * 1000);
})();

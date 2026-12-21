import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { createTask, deleteTask as removeTask, getTasks, updateTask } from "../services/studyService";
import { CheckIcon, PlusIcon, SearchIcon, SparkIcon } from "../components/Icons";

const EMPTY_TASK = { title: "", description: "", course: "", dueDate: "", dueTime: "", priority: "Medium", status: "To Do", reminderEnabled: false, reminderChoice: "30", reminderAt: "" };
const FILTERS = ["All", "Today", "Upcoming", "Overdue", "In Progress", "Completed"];
const PRIORITIES = ["Low", "Medium", "High", "Urgent"];
const REMINDER_CHOICES = [{ value: "0", label: "At the deadline" }, { value: "10", label: "10 minutes before" }, { value: "30", label: "30 minutes before" }, { value: "60", label: "1 hour before" }, { value: "1440", label: "1 day before" }, { value: "custom", label: "Choose a custom time" }];

function todayValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
function isOverdue(task) { return !task.completed && task.dueDateValue && task.dueDateValue < todayValue(); }
function isToday(task) { return !task.completed && task.dueDateValue === todayValue(); }
function isUpcoming(task) { return !task.completed && task.dueDateValue > todayValue(); }
function dateLabel(task) {
  if (!task.dueDateValue) return "No deadline";
  const date = new Date(`${task.dueDateValue}T00:00:00`);
  const label = date.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
  return `${label}${task.dueTime ? ` · ${task.dueTime}` : ""}`;
}
function toISO(date, time) {
  if (!date) return null;
  const localDateTime = new Date(`${date}T${time || "23:59"}:00`);
  return Number.isNaN(localDateTime.getTime()) ? null : localDateTime.toISOString();
}

function Tasks() {
  const location = useLocation();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("due");
  const [editor, setEditor] = useState(null);
  const [selectedTaskOverride, setSelectedTaskOverride] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [todayLabel] = useState(() => new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }));

  useEffect(() => {
    let active = true;
    getTasks().then((saved) => { if (active) setTasks(saved); })
      .catch((error) => { if (active) setLoadError(error.message || "Tasks are unavailable."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, []);

  const counts = useMemo(() => ({
    total: tasks.length,
    today: tasks.filter(isToday).length,
    upcoming: tasks.filter(isUpcoming).length,
    completed: tasks.filter((task) => task.completed).length,
    overdue: tasks.filter(isOverdue).length,
  }), [tasks]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = tasks.filter((task) => {
      const matchesSearch = !query || `${task.title} ${task.course} ${task.description || ""}`.toLowerCase().includes(query);
      const matchesFilter = filter === "All" || (filter === "Today" && isToday(task)) || (filter === "Upcoming" && isUpcoming(task)) || (filter === "Overdue" && isOverdue(task)) || (filter === "In Progress" && task.status === "In Progress") || (filter === "Completed" && task.completed);
      return matchesSearch && matchesFilter;
    });
    return filtered.sort((a, b) => {
      if (sortBy === "priority") return PRIORITIES.indexOf(b.priority) - PRIORITIES.indexOf(a.priority);
      if (sortBy === "created") return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sortBy === "updated") return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
      return (a.dueDate ? new Date(a.dueDate).getTime() : Infinity) - (b.dueDate ? new Date(b.dueDate).getTime() : Infinity);
    });
  }, [tasks, filter, search, sortBy]);

  const taskIdFromUrl = new URLSearchParams(location.search).get("task");
  const selectedTaskId = selectedTaskOverride === null ? taskIdFromUrl : selectedTaskOverride;
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);
  const openCreate = () => { setForm(EMPTY_TASK); setEditor("create"); };
  const openEdit = (task) => {
    setSelectedTaskOverride("");
    setForm({ ...EMPTY_TASK, ...task, dueDate: task.dueDateValue || "", dueTime: task.dueTime || "", reminderChoice: task.reminderOffsetMinutes == null ? "custom" : String(task.reminderOffsetMinutes), reminderAt: task.reminderLocal || "", reminderEnabled: Boolean(task.reminderEnabled) });
    setEditor("edit");
  };
  const closeEditor = () => { setEditor(null); setForm(EMPTY_TASK); };
  const updateForm = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const toggleTask = async (task) => {
    try {
      const saved = await updateTask(task.id, { completed: !task.completed });
      setTasks((previous) => previous.map((item) => item.id === task.id ? saved : item));
      setNotice(saved.completed ? "Task completed." : "Task reopened.");
    } catch (error) { setNotice(error.message || "Could not update this task."); }
  };

  const saveTask = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) { setNotice("Add a task title to continue."); return; }
    if (!form.course.trim()) { setNotice("Add a subject or course to continue."); return; }
    const dueDate = toISO(form.dueDate, form.dueTime);
    let reminderAt = null;
    let reminderOffsetMinutes = null;
    if (form.reminderEnabled) {
      if (form.reminderChoice === "custom") reminderAt = form.reminderAt ? new Date(form.reminderAt).toISOString() : null;
      else {
        reminderOffsetMinutes = Number(form.reminderChoice);
        reminderAt = dueDate ? new Date(new Date(dueDate).getTime() - reminderOffsetMinutes * 60000).toISOString() : null;
      }
      if (!reminderAt) { setNotice("Set a deadline or choose a custom reminder time."); return; }
      if (new Date(reminderAt).getTime() <= Date.now()) { setNotice("Choose a reminder time in the future."); return; }
    }
    const payload = { title: form.title.trim(), description: form.description.trim(), course: form.course.trim(), dueDate, dueTime: form.dueTime, priority: form.priority, status: form.status, reminderEnabled: Boolean(form.reminderEnabled), reminderAt, reminderOffsetMinutes, reminderTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" };
    setSaving(true);
    try {
      if (editor === "edit" && form.id) {
        const saved = await updateTask(form.id, payload);
        setTasks((previous) => previous.map((item) => item.id === saved.id ? saved : item));
        setNotice("Task updated.");
      } else {
        const saved = await createTask(payload);
        setTasks((previous) => [saved, ...previous]);
        setNotice("Task added to your list.");
      }
      closeEditor();
    } catch (error) { setNotice(error.message || "Could not save this task."); }
    finally { setSaving(false); }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return;
    try {
      await removeTask(task.id);
      setTasks((previous) => previous.filter((item) => item.id !== task.id));
      setSelectedTaskOverride("");
      setNotice("Task deleted.");
    } catch (error) { setNotice(error.message || "Could not delete this task."); }
  };

  const renderTask = (task) => (
    <article className={`todo-card ${task.completed ? "is-completed" : ""} ${isOverdue(task) ? "is-overdue" : ""}`} key={task.id}>
      <button className={`task-checkbox ${task.completed ? "checked" : ""}`} aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => toggleTask(task)}>
        {task.completed ? <CheckIcon size={13} /> : ""}
      </button>
      <button className="todo-card-main" onClick={() => setSelectedTaskOverride(task.id)}>
        <span className="todo-card-title">{task.title}</span>
        <span className="todo-card-description">{task.description || task.course || "No description"}</span>
      </button>
      <span className="todo-course">{task.course || "General"}</span>
      <span className={`todo-due ${isOverdue(task) ? "overdue" : ""}`}>{dateLabel(task)}</span>
      {task.reminderEnabled && <span className="reminder-tag"><span aria-hidden="true">◷</span> Reminder</span>}
      <span className={`priority-badge ${task.priority.toLowerCase()}`}>{task.priority}</span>
      <select className="todo-status-select" aria-label={`Status for ${task.title}`} value={task.status === "Pending" ? "To Do" : task.status} onChange={async (event) => {
        try { const saved = await updateTask(task.id, { status: event.target.value }); setTasks((previous) => previous.map((item) => item.id === task.id ? saved : item)); }
        catch (error) { setNotice(error.message || "Could not update status."); }
      }}>
        <option>To Do</option><option>In Progress</option><option>Completed</option>
      </select>
      <div className="todo-actions"><button type="button" aria-label={`Edit ${task.title}`} onClick={() => openEdit(task)}>Edit</button><button type="button" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task)}>Delete</button></div>
    </article>
  );

  return (
    <div className="inner-page todo-page">
      <section className="page-intro-row todo-heading">
        <div><span className="page-eyebrow">STUDENT PRODUCTIVITY</span><h2>Plan your day. Achieve your goals.</h2><p>Manage your assignments, study plans, deadlines and reminders in one place.</p></div>
        <button className="primary-button" onClick={openCreate}><PlusIcon size={15} /> Add Task</button>
      </section>

      {notice && <div className="todo-notice" role="status"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}
      {loadError && <div className="form-error" role="alert">Could not load tasks: {loadError}</div>}

      <section className="todo-stats-grid" aria-label="Task summary">
        {[{ label: "Total Tasks", value: counts.total, hint: "Across your list", tone: "indigo", icon: <SparkIcon size={18} /> }, { label: "Due Today", value: counts.today, hint: "Needs attention today", tone: "blue", icon: <SearchIcon size={18} /> }, { label: "Upcoming", value: counts.upcoming, hint: "Scheduled ahead", tone: "teal", icon: <SparkIcon size={18} /> }, { label: "Completed", value: counts.completed, hint: "Goals achieved", tone: "green", icon: <CheckIcon size={18} /> }, { label: "Overdue", value: counts.overdue, hint: "Past due date", tone: "red", icon: <SearchIcon size={18} /> }].map((item) => <article className={`todo-stat ${item.tone}`} key={item.label}><span className="todo-stat-icon">{item.icon}</span><div><span>{item.label}</span><strong>{isLoading ? "—" : item.value}</strong><small>{item.hint}</small></div></article>)}
      </section>

      <section className="todo-planner-panel">
        <div className="todo-section-heading"><div><span className="panel-eyebrow">DAILY PLANNER</span><h3>Today’s plan</h3></div><span>{todayLabel}</span></div>
        {tasks.filter(isToday).length ? <div className="today-agenda">{tasks.filter(isToday).sort((a, b) => (a.dueTime || "23:59").localeCompare(b.dueTime || "23:59")).map((task) => <div className="agenda-item" key={task.id}><time>{task.dueTime || "All day"}</time><span className={`agenda-dot ${task.priority.toLowerCase()}`} /><button onClick={() => setSelectedTaskOverride(task.id)}>{task.title}</button><span>{task.course}</span></div>)}</div> : <div className="todo-agenda-empty"><span>✓</span><p>No deadlines today. Add a task or enjoy the breathing room.</p></div>}
      </section>

      <section className="todo-list-panel">
        <div className="todo-section-heading"><div><span className="panel-eyebrow">YOUR WORKSPACE</span><h3>To-do list</h3></div><span className="todo-result-count">{filteredTasks.length} {filteredTasks.length === 1 ? "task" : "tasks"}</span></div>
        <div className="todo-controls"><label className="todo-search"><SearchIcon size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks, subjects, or notes" aria-label="Search tasks" /></label><label className="todo-sort">Sort by<select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="due">Due date</option><option value="priority">Priority</option><option value="created">Recently created</option><option value="updated">Recently updated</option></select></label></div>
        <div className="todo-filter-tabs" role="tablist" aria-label="Task filters">{FILTERS.map((item) => <button role="tab" aria-selected={filter === item} key={item} className={filter === item ? "active" : ""} onClick={() => setFilter(item)}>{item}{item === "Overdue" && counts.overdue > 0 && <b>{counts.overdue}</b>}</button>)}</div>
        <div className="todo-list-heading"><span>Task</span><span>Subject</span><span>Due</span><span>Reminder</span><span>Priority</span><span>Status</span><span>Actions</span></div>
      <div className="todo-task-list">{isLoading && <div className="todo-empty">Loading your to-do list…</div>}{!isLoading && filteredTasks.map(renderTask)}{!isLoading && !filteredTasks.length && <div className="todo-empty"><span>✓</span><strong>{search || filter !== "All" ? "No matching tasks" : "Your list is clear"}</strong><p>{search || filter !== "All" ? "Try another filter or search." : "Add an assignment, study goal, or reminder to get started."}</p>{filter === "All" && !search && <button className="secondary-button" onClick={openCreate}>Add your first task</button>}</div>}</div>
      </section>

      {selectedTask && <div className="modal-backdrop" onClick={() => setSelectedTaskOverride("")}><section className="modal-card todo-detail-modal" role="dialog" aria-modal="true" aria-labelledby="todo-detail-title" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="page-eyebrow">TASK DETAILS</span><h3 id="todo-detail-title">{selectedTask.title}</h3></div><button className="modal-close" aria-label="Close details" onClick={() => setSelectedTaskOverride("")}>×</button></div><div className="todo-detail-content"><p>{selectedTask.description || "No description added."}</p><dl><div><dt>Subject</dt><dd>{selectedTask.course}</dd></div><div><dt>Due</dt><dd>{dateLabel(selectedTask)}</dd></div><div><dt>Priority</dt><dd><span className={`priority-badge ${selectedTask.priority.toLowerCase()}`}>{selectedTask.priority}</span></dd></div><div><dt>Status</dt><dd>{selectedTask.completed ? "Completed" : selectedTask.status}</dd></div><div><dt>Reminder</dt><dd>{selectedTask.reminderEnabled && selectedTask.reminderAt ? new Date(selectedTask.reminderAt).toLocaleString() : "No reminder set"}</dd></div><div><dt>Created</dt><dd>{selectedTask.createdAt ? new Date(selectedTask.createdAt).toLocaleString() : "—"}</dd></div></dl></div><div className="modal-actions"><button className="secondary-button" onClick={() => openEdit(selectedTask)}>Edit</button><button className="secondary-button" onClick={() => toggleTask(selectedTask)}>{selectedTask.completed ? "Reopen task" : "Mark complete"}</button><button className="danger-button" onClick={() => deleteTask(selectedTask)}>Delete</button></div></section></div>}

      {editor && <div className="modal-backdrop" onClick={closeEditor}><section className="modal-card todo-editor-modal" role="dialog" aria-modal="true" aria-labelledby="todo-editor-title" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="page-eyebrow">TO-DO & REMINDER</span><h3 id="todo-editor-title">{editor === "edit" ? "Update task" : "Add a task"}</h3></div><button className="modal-close" aria-label="Close task form" onClick={closeEditor}>×</button></div><form className="todo-form" onSubmit={saveTask}><label>Task title<input autoFocus required maxLength={200} name="title" value={form.title} onChange={updateForm} placeholder="e.g. Prepare database systems assignment" /></label><div className="todo-form-row"><label>Subject or course<input required maxLength={120} name="course" value={form.course} onChange={updateForm} placeholder="e.g. Database Systems" /></label><label>Priority<select name="priority" value={form.priority} onChange={updateForm}>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select></label></div><label>Description<textarea rows={3} maxLength={5000} name="description" value={form.description} onChange={updateForm} placeholder="Add helpful details (optional)" /></label><div className="todo-form-row"><label>Due date<input type="date" name="dueDate" value={form.dueDate || ""} onChange={updateForm} /></label><label>Due time<input type="time" name="dueTime" value={form.dueTime || ""} onChange={updateForm} /></label></div>{editor === "edit" && <label>Status<select name="status" value={form.status === "Pending" ? "To Do" : form.status} onChange={updateForm}><option>To Do</option><option>In Progress</option><option>Completed</option></select></label>}<label className="todo-reminder-toggle"><input type="checkbox" name="reminderEnabled" checked={form.reminderEnabled} onChange={updateForm} /><span><strong>Set an in-app reminder</strong><small>VivaMate checks reminders while the app is open.</small></span></label>{form.reminderEnabled && <div className="todo-form-row"><label>Reminder timing<select name="reminderChoice" value={form.reminderChoice} onChange={updateForm}>{REMINDER_CHOICES.map((choice) => <option value={choice.value} key={choice.value}>{choice.label}</option>)}</select></label>{form.reminderChoice === "custom" && <label>Custom reminder<input type="datetime-local" name="reminderAt" value={form.reminderAt || ""} onChange={updateForm} /></label>}</div>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={closeEditor}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving…" : editor === "edit" ? "Save changes" : "Add Task"}</button></div></form></section></div>}
    </div>
  );
}

export default Tasks;

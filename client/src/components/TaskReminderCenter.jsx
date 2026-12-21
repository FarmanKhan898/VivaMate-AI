import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { acknowledgeTaskReminder, claimDueTaskReminders, getUnacknowledgedTaskReminders } from "../services/studyService";
import { BellIcon } from "./Icons";

function TaskReminderCenter() {
  const navigate = useNavigate();
  const [reminders, setReminders] = useState([]);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const saved = await getUnacknowledgedTaskReminders();
      setReminders(saved);
      const claimed = await claimDueTaskReminders();
      if (claimed.length) setReminders((current) => [...claimed, ...current.filter((item) => !claimed.some((newItem) => newItem.id === item.id))]);
    } catch {
      // Task reminders remain in MongoDB and can be retrieved after the API returns.
    }
  }, []);

  useEffect(() => {
    const initialCheck = window.setTimeout(refresh, 0);
    const interval = window.setInterval(refresh, 30_000);
    return () => { window.clearTimeout(initialCheck); window.clearInterval(interval); };
  }, [refresh]);

  const acknowledge = async (task) => {
    try {
      await acknowledgeTaskReminder(task.id);
      setReminders((current) => current.filter((item) => item.id !== task.id));
    } catch {
      // Keep it visible so the user can retry the acknowledgement.
    }
  };

  const openTask = async (task) => {
    await acknowledge(task);
    setOpen(false);
    navigate(`/tasks?task=${encodeURIComponent(task.id)}`);
  };

  return (
    <div className="task-reminder-center">
      <button className="topbar-action-button reminder-center-button" type="button" aria-label={`Task reminders${reminders.length ? `, ${reminders.length} unread` : ""}`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <BellIcon size={16} />
        {reminders.length > 0 && <span className="reminder-count">{reminders.length > 9 ? "9+" : reminders.length}</span>}
      </button>
      {open && <section className="task-reminder-popover" aria-label="Task reminder notifications">
        <header><div><span className="panel-eyebrow">REMINDERS</span><h3>Task notifications</h3></div><button type="button" aria-label="Close reminders" onClick={() => setOpen(false)}>×</button></header>
        {reminders.length ? <div className="task-reminder-items">{reminders.map((task) => <article className="task-reminder-item" key={task.id}><span className="task-reminder-item-icon"><BellIcon size={15} /></span><button className="task-reminder-item-main" type="button" onClick={() => openTask(task)}><strong>{task.title}</strong><span>{task.course} · Due {task.dueDate ? new Date(task.dueDate).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "time not set"}</span></button><button type="button" className="task-reminder-dismiss" onClick={() => acknowledge(task)} aria-label={`Dismiss reminder for ${task.title}`}>Dismiss</button></article>)}</div> : <div className="task-reminder-empty"><span>✓</span><strong>You’re all caught up</strong><p>Due reminders will appear here while VivaMate is open.</p></div>}
        <footer>Reminders are checked while the app is open.</footer>
      </section>}
    </div>
  );
}

export default TaskReminderCenter;

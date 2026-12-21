import { apiRequest } from "./api";

export const getSubjects = async () => (await apiRequest("/subjects")).subjects || [];
export const createSubject = async (subject) => (await apiRequest("/subjects", { method: "POST", body: subject })).subject;
export const updateSubject = async (id, subject) => (await apiRequest(`/subjects/${id}`, { method: "PATCH", body: subject })).subject;
export const deleteSubject = (id) => apiRequest(`/subjects/${id}`, { method: "DELETE" });

export const getFlashcardDecks = async () => (await apiRequest("/flashcard-decks")).decks || [];
export const saveFlashcardDeck = async (deck) => (await apiRequest("/flashcard-decks", { method: "POST", body: deck })).deck;
export const updateFlashcardDeck = async (id, updates) => (await apiRequest(`/flashcard-decks/${id}`, { method: "PATCH", body: updates })).deck;
export const deleteFlashcardDeck = (id) => apiRequest(`/flashcard-decks/${id}`, { method: "DELETE" });

function normalizeTask(task) {
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const localDate = (date) => date && !Number.isNaN(date.getTime())
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    : "";
  const localDateTime = (date) => date && !Number.isNaN(date.getTime())
    ? `${localDate(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
    : "";
  return {
    ...task,
    course: task.course || "General",
    priority: task.priority || "Medium",
    status: task.status === "Pending" ? "To Do" : task.status || "To Do",
    due: dueDate && !Number.isNaN(dueDate.getTime()) ? dueDate.toLocaleDateString() : "No deadline",
    dueDateValue: localDate(dueDate),
    dueTime: task.dueTime || "",
    reminderLocal: localDateTime(task.reminderAt ? new Date(task.reminderAt) : null),
    completed: task.status === "Completed",
  };
}

export const getTasks = async () => ((await apiRequest("/tasks")).tasks || []).map(normalizeTask);
export const createTask = async (task) => normalizeTask((await apiRequest("/tasks", {
  method: "POST",
  body: { title: task.title, course: task.course, description: task.description || "", dueDate: task.dueDate || null, dueTime: task.dueTime || "", priority: task.priority, status: task.status || "To Do", reminderEnabled: Boolean(task.reminderEnabled), reminderAt: task.reminderAt || null, reminderOffsetMinutes: task.reminderOffsetMinutes ?? null, reminderTimezone: task.reminderTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" },
})).task);
export const updateTask = async (id, updates) => normalizeTask((await apiRequest(`/tasks/${id}`, {
  method: "PATCH",
  body: {
    ...(updates.completed === undefined ? {} : { status: updates.completed ? "Completed" : "To Do" }),
    ...(updates.status === undefined ? {} : { status: updates.status }),
    ...(updates.title === undefined ? {} : { title: updates.title }),
    ...(updates.course === undefined ? {} : { course: updates.course }),
    ...(updates.description === undefined ? {} : { description: updates.description }),
    ...(updates.dueDate === undefined ? {} : { dueDate: updates.dueDate }),
    ...(updates.dueTime === undefined ? {} : { dueTime: updates.dueTime }),
    ...(updates.priority === undefined ? {} : { priority: updates.priority }),
    ...(updates.reminderEnabled === undefined ? {} : { reminderEnabled: updates.reminderEnabled }),
    ...(updates.reminderAt === undefined ? {} : { reminderAt: updates.reminderAt }),
    ...(updates.reminderOffsetMinutes === undefined ? {} : { reminderOffsetMinutes: updates.reminderOffsetMinutes }),
    ...(updates.reminderTimezone === undefined ? {} : { reminderTimezone: updates.reminderTimezone }),
  },
})).task);
export const deleteTask = (id) => apiRequest(`/tasks/${id}`, { method: "DELETE" });
export const claimDueTaskReminders = async () => (await apiRequest("/tasks/reminders/claim", { method: "POST" })).reminders || [];
export const getUnacknowledgedTaskReminders = async () => (await apiRequest("/tasks/reminders")).reminders || [];
export const acknowledgeTaskReminder = (id) => apiRequest(`/tasks/${id}/reminder/acknowledge`, { method: "PATCH" });

export const getQuizHistory = async () => (await apiRequest("/quiz-history")).history || [];
export const saveQuizAttempt = async (attempt) => (await apiRequest("/quiz-history", {
  method: "POST",
  body: {
    subject: attempt.subject,
    activityType: attempt.activityType || "Mock Viva",
    score: attempt.score,
    answers: attempt.answers || [],
  },
})).history;

export const generatePracticeSet = async (settings) => (await apiRequest("/ai/practice-set", {
  method: "POST",
  body: settings,
})).practiceSet;
export const getQuizSets = async () => (await apiRequest("/quiz-sets")).sets || [];
export const saveQuizSet = async (set) => (await apiRequest("/quiz-sets", { method: "POST", body: set })).set;
export const deleteQuizSet = (id) => apiRequest(`/quiz-sets/${id}`, { method: "DELETE" });

export const evaluateVivaAnswer = async (question, expectedAnswer, answer) => (await apiRequest("/ai/evaluate-answer", {
  method: "POST",
  body: { question, expectedAnswer, answer },
})).evaluation;

export const generateStudyMaterial = async (settings) => (await apiRequest("/ai/study-material", {
  method: "POST",
  body: settings,
})).material;
export const generateFlashcards = async (settings) => (await apiRequest("/ai/flashcards", {
  method: "POST",
  body: settings,
})).cards;
export const askDocumentQuestion = async (settings) => (await apiRequest("/ai/document-question", {
  method: "POST",
  body: settings,
})).answer;

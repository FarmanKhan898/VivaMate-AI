export const SESSION_KEYS = {
  isLoggedIn: "isLoggedIn",
  token: "vivaMateToken",
  userId: "vivaMateUserId",
  userName: "vivaMateUserName",
  userEmail: "vivaMateUserEmail",
  university: "vivaMateUniversity",
  program: "vivaMateProgram",
  semester: "vivaMateSemester",
  theme: "vivaMateTheme",
  tasks: "vivaMateTasks",
  courses: "vivaMateCourses",
  chat: "vivaMateChatMessages",
};

function isTokenExpired(token) {
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return true;
    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    return typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function isUserLoggedIn() {
  const token = localStorage.getItem(SESSION_KEYS.token);
  if (!token) return false;
  if (isTokenExpired(token)) {
    clearUserSession();
    return false;
  }
  return true;
}

export function saveUserSession({ token, user }) {
  if (!token || !user?.email) {
    throw new Error("The server did not return a valid sign-in session. Please try again.");
  }

  localStorage.setItem(SESSION_KEYS.isLoggedIn, "true");
  localStorage.setItem(SESSION_KEYS.token, token);
  if (user.id) localStorage.setItem(SESSION_KEYS.userId, user.id);
  localStorage.setItem(SESSION_KEYS.userEmail, user.email);
  if (user.name) localStorage.setItem(SESSION_KEYS.userName, user.name);
}

export function updateStoredUserId(user) {
  if (user?.id) localStorage.setItem(SESSION_KEYS.userId, user.id);
}

export function readStoredJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function clearUserSession() {
  Object.values(SESSION_KEYS).forEach((key) => {
    localStorage.removeItem(key);
  });
}

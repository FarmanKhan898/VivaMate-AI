export const STORAGE_KEYS = Object.freeze({
  isLoggedIn: "isLoggedIn",
  token: "vivaMateToken",
  user: "vivaMateUser",
  userName: "vivaMateUserName",
  userEmail: "vivaMateUserEmail",
  university: "vivaMateUniversity",
  program: "vivaMateProgram",
  semester: "vivaMateSemester",
  theme: "vivaMateTheme",
  tasks: "vivaMateTasks",
  courses: "vivaMateCourses",
  chat: "vivaMateChatMessages",
});

export function readStorage(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    const normalizedValue = typeof value === "string" ? value : JSON.stringify(value);
    localStorage.setItem(key, normalizedValue);
    return true;
  } catch {
    return false;
  }
}

export function readJsonStorage(key, fallback = null) {
  const rawValue = readStorage(key, null);

  if (!rawValue) {
    return fallback;
  }

  try {
    return JSON.parse(rawValue);
  } catch {
    return fallback;
  }
}

export function getStoredUser() {
  const rawUser = readStorage(STORAGE_KEYS.user, null);

  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser);
  } catch {
    return null;
  }
}

function sanitizeUserForStorage(user) {
  if (!user || typeof user !== "object") {
    return null;
  }

  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export function saveUserSession({ token, user }) {
  const safeUser = sanitizeUserForStorage(user || getStoredUser());
  const safeToken = token || readStorage(STORAGE_KEYS.token, "");

  writeStorage(STORAGE_KEYS.token, safeToken || "");
  writeStorage(STORAGE_KEYS.isLoggedIn, Boolean(safeToken && safeUser));

  if (safeUser) {
    writeStorage(STORAGE_KEYS.user, safeUser);

    if (safeUser.name) {
      writeStorage(STORAGE_KEYS.userName, safeUser.name);
    }

    if (safeUser.email) {
      writeStorage(STORAGE_KEYS.userEmail, safeUser.email);
    }
  }

  return {
    token: safeToken,
    user: safeUser,
    isAuthenticated: Boolean(safeToken && safeUser),
  };
}

export function clearUserSession() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage access errors so the app can degrade gracefully.
    }
  });
}

export function getAuthState() {
  const token = readStorage(STORAGE_KEYS.token, "");
  const user = getStoredUser();
  let tokenIsValid = false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1] || ""));
    tokenIsValid = Number.isFinite(payload.exp) && payload.exp * 1000 > Date.now();
  } catch {
    tokenIsValid = false;
  }

  return {
    token: tokenIsValid ? token : "",
    user: tokenIsValid ? user : null,
    isAuthenticated: Boolean(tokenIsValid && user),
  };
}

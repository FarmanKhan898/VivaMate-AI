export {
  STORAGE_KEYS as SESSION_KEYS,
  clearUserSession,
  getAuthState,
  readJsonStorage,
  readStorage,
  saveUserSession,
  writeStorage,
} from "./storage";

function isTokenExpired(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

export function isUserLoggedIn() {
  const { token, isAuthenticated } = getAuthState();
  if (!token || !isAuthenticated) return false;
  if (isTokenExpired(token)) {
    clearUserSession();
    return false;
  }
  return true;
}

export function readStoredJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

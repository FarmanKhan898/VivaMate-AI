import { clearUserSession, getAuthState } from "../utils/storage";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const { token } = getAuthState();
  const isAiRequest = path.startsWith("/ai/");
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: signal || AbortSignal.timeout(isAiRequest ? 75000 : 30000),
    });
  } catch (error) {
    if (error.name === "TimeoutError") throw new Error("The request took too long. Please try again.");
    throw new Error("Could not reach VivaMate. Check your connection and try again.");
  }

  if (response.status === 401) {
    clearUserSession();
    window.dispatchEvent(new Event("vivamate:session-expired"));
  }
  if (response.status === 204) return null;
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || `The server could not complete this request (HTTP ${response.status}). Please try again.`);
  return result;
}

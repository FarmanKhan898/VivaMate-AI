import { saveUserSession } from "../utils/storage";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");

async function authRequest(path, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    if (error.name === "TimeoutError") throw new Error("The sign-in service took too long. Please try again.");
    throw new Error("Could not reach VivaMate. Check that the backend is running and try again.");
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Authentication failed. Please try again.");
  if (!result.token || !result.user) throw new Error("The server returned an incomplete sign-in response.");
  return saveUserSession(result);
}

export function loginUser(credentials) {
  return authRequest("login", {
    email: credentials.email?.trim().toLowerCase(),
    password: credentials.password,
  });
}

export function signupUser(payload) {
  return authRequest("signup", {
    name: payload.name?.trim(),
    email: payload.email?.trim().toLowerCase(),
    password: payload.password,
  });
}

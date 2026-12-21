import { useEffect, useMemo, useState } from "react";
import ThemeContext from "./themeContextStore";
const THEME_KEY = "vivaMateTheme";

function readPreference() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return ["light", "dark", "night", "system"].includes(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function applyTheme(preference) {
  const systemDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const effective = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  document.body.classList.toggle("dark-theme", effective === "dark" || effective === "night");
  document.body.classList.toggle("night-theme", effective === "night");
  document.documentElement.dataset.theme = effective;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readPreference);

  useEffect(() => {
    applyTheme(theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* Keep the current session usable if storage is blocked. */ }
  }, [theme]);

  useEffect(() => {
    if (theme !== "system") return undefined;
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return undefined;
    const handleChange = () => applyTheme("system");
    media.addEventListener?.("change", handleChange);
    return () => media.removeEventListener?.("change", handleChange);
  }, [theme]);

  const setTheme = (nextTheme) => {
    if (["light", "dark", "night", "system"].includes(nextTheme)) setThemeState(nextTheme);
  };
  const value = useMemo(() => ({ theme, setTheme }), [theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}


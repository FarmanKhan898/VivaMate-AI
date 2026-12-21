import { useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

const DEFAULT_PREFERENCES = { language: "English", studyFocus: "Viva preparation" };

function readPreferences(key) {
  try {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(localStorage.getItem(key) || "{}") };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function Settings() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const preferencesKey = `vivaMatePreferences:${user?.id || "guest"}`;
  const [preferences, setPreferences] = useState(() => readPreferences(preferencesKey));
  const [saved, setSaved] = useState(false);

  const updatePreference = (key, value) => {
    setSaved(false);
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  const saveSettings = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(preferencesKey, JSON.stringify(preferences));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };

  const resetSettings = () => {
    setTheme("system");
    setPreferences(DEFAULT_PREFERENCES);
    try { localStorage.removeItem(preferencesKey); } catch { /* Ignore blocked browser storage. */ }
    setSaved(false);
  };

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">ACCOUNT SETTINGS</span>
          <h2>Preferences</h2>
          <p>Choose the appearance and study defaults for this browser account.</p>
        </div>
      </section>

      <section className="settings-panel">
        <form className="profile-form" onSubmit={saveSettings}>
          <div className="profile-form-grid">
            <label>
              Appearance
              <select value={theme} onChange={(event) => setTheme(event.target.value)}>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="night">Night</option>
                <option value="system">Use device setting</option>
              </select>
            </label>

            <label>
              Preferred study language
              <select value={preferences.language} onChange={(event) => updatePreference("language", event.target.value)}>
                <option>English</option>
                <option>Urdu</option>
                <option>Hindi</option>
                <option>Roman Urdu</option>
              </select>
            </label>
          </div>

          <div className="profile-form-divider" />

          <div className="profile-preference-row">
            <div>
              <strong>Default study focus</strong>
              <p>Used as a preference when preparing study material.</p>
            </div>
            <select value={preferences.studyFocus} onChange={(event) => updatePreference("studyFocus", event.target.value)}>
              <option>Viva preparation</option>
              <option>Interview prep</option>
              <option>Project defense</option>
              <option>Quiz review</option>
            </select>
          </div>

          {saved && <p className="settings-saved-message" role="status">Preferences saved on this device.</p>}

          <div className="profile-form-actions">
            <button type="button" className="secondary-button" onClick={resetSettings}>Reset preferences</button>
            <button type="submit" className="primary-button">Save Preferences</button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Settings;

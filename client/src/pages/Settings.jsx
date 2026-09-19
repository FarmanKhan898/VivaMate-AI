import { useState } from "react";

function Settings() {
  const [theme, setTheme] = useState(localStorage.getItem("vivaMateTheme") || "light");
  const [notifications, setNotifications] = useState(true);
  const [language, setLanguage] = useState("English");
  const [studyFocus, setStudyFocus] = useState("Viva preparation");

  const saveSettings = (event) => {
    event.preventDefault();
    localStorage.setItem("vivaMateTheme", theme);
    if (theme === "dark") {
      document.body.classList.add("dark-theme");
    } else {
      document.body.classList.remove("dark-theme");
    }
  };

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">ACCOUNT SETTINGS</span>
          <h2>Preferences</h2>
          <p>Adjust the app to match your study style and workflow.</p>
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
                <option value="system">System</option>
              </select>
            </label>

            <label>
              Language
              <select value={language} onChange={(event) => setLanguage(event.target.value)}>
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
              <strong>Notifications</strong>
              <p>Stay updated on tasks, quizzes, and study reminders.</p>
            </div>
            <label className="switch">
              <input type="checkbox" checked={notifications} onChange={() => setNotifications((value) => !value)} />
              <span />
            </label>
          </div>

          <div className="profile-preference-row">
            <div>
              <strong>Study focus</strong>
              <p>Keep the app aligned with your current preparation goal.</p>
            </div>
            <select value={studyFocus} onChange={(event) => setStudyFocus(event.target.value)}>
              <option>Viva preparation</option>
              <option>Interview prep</option>
              <option>Project defense</option>
              <option>Quiz review</option>
            </select>
          </div>

          <div className="profile-form-actions">
            <button type="button" className="secondary-button" onClick={() => window.location.reload()}>
              Reset
            </button>
            <button type="submit" className="primary-button">
              Save Preferences
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default Settings;

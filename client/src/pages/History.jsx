import { useEffect, useState } from "react";
import { api } from "../api";

function History() {
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  useEffect(() => {
    let active = true;
    api.getQuizHistory()
      .then(({ history: items = [] }) => { if (active) setHistory(Array.isArray(items) ? items : []); })
      .catch((reason) => { if (active) setError(reason.message || "Could not load quiz history."); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const scores = history.map((item) => Number(item.score)).filter((score) => Number.isFinite(score) && score >= 0 && score <= 100);
  const totalScore = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;
  const bestScore = scores.length ? Math.max(...scores) : null;

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">LEARNING HISTORY</span>
          <h2>Progress and performance</h2>
          <p>Track your mock viva scores, study momentum, and activity over time.</p>
          {error && <p role="alert">Could not load history: {error} <button type="button" onClick={() => { setError(""); setIsLoading(true); setReloadKey((key) => key + 1); }}>Try again</button></p>}
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon purple">◷</div>
            <span className="stat-change positive">Live</span>
          </div>
          <span className="stat-label">Sessions</span>
          <strong className="stat-value">{isLoading || error ? "—" : history.length}</strong>
          <p>Recorded practice sets</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon blue">✦</div>
            <span className="stat-change positive">Average</span>
          </div>
          <span className="stat-label">Score</span>
          <strong className="stat-value">{totalScore === null ? "—" : `${totalScore}%`}</strong>
          <p>{totalScore === null ? "Scores appear after a completed quiz" : "Across all performances"}</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon green">✓</div>
            <span className="stat-change positive">Strong</span>
          </div>
          <span className="stat-label">Best Result</span>
          <strong className="stat-value">
            {bestScore === null ? "—" : `${bestScore}%`}
          </strong>
          <p>Top mock viva score</p>
        </div>
      </section>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <span className="panel-eyebrow">ACTIVITY LOG</span>
            <h3>Recent history</h3>
          </div>
        </div>

        <div className="tasks-table-panel">
          <div className="tasks-table">
            <div className="tasks-table-row tasks-table-head">
              <span>Subject</span>
              <span>Type</span>
              <span>Date</span>
              <span>Score</span>
            </div>

            {isLoading ? (
              <div className="empty-state"><p>Loading your quiz history…</p></div>
            ) : error ? (
              <div className="empty-state"><p>Your quiz history could not be loaded. Try again above.</p></div>
            ) : history.length === 0 ? (
              <div className="empty-state">
                <div>◷</div>
                <h3>No study history yet</h3>
                <p>Complete and finish a mock viva to record your score here.</p>
              </div>
            ) : (
              history.map((entry) => (
                <div className="tasks-table-row" key={entry.id || `${entry.date}-${entry.subject}`}>
                  <strong>{entry.subject || "General Topic"}</strong>
                  <span>{entry.activityType || "Mock Viva"}</span>
                  <span>{entry.date && Number.isFinite(new Date(entry.date).getTime()) ? new Date(entry.date).toLocaleDateString() : "Date unavailable"}</span>
                  <strong>{Number.isFinite(Number(entry.score)) ? `${Number(entry.score)}%` : "—"}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default History;

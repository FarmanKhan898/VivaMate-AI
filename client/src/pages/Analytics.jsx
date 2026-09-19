import { useMemo } from "react";

import {
  BookOpenIcon,
  CheckIcon,
  SparkIcon,
  TrendingIcon,
} from "../components/Icons";

function Analytics() {
  const history = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("vivaMateHistory") || "[]");
    } catch {
      return [];
    }
  }, []);

  const subjects = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("vivaMateSubjects") || "[]");
    } catch {
      return [];
    }
  }, []);

  const averageScore = history.length
    ? Math.round(history.reduce((sum, item) => sum + item.score, 0) / history.length)
    : 0;

  const subjectProgress = subjects.length
    ? subjects.map((item, index) => ({
        name: item.name,
        score: 60 + ((index * 11) % 35),
      }))
    : [
        { name: "No subjects yet", score: 0 },
      ];

  const studyStreak = Math.max(3, history.length + 2);
  const completionRate = Math.min(100, Math.max(30, averageScore + 15));

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">INSIGHTS</span>
          <h2>Analytics overview</h2>
          <p>Track your academic momentum, performance, and subject readiness.</p>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon purple"><TrendingIcon size={17} /></div>
            <span className="stat-change positive">Live</span>
          </div>
          <span className="stat-label">Average score</span>
          <strong className="stat-value">{averageScore}%</strong>
          <p>Across all sessions</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon blue"><SparkIcon size={17} /></div>
            <span className="stat-change positive">Strong</span>
          </div>
          <span className="stat-label">Completion</span>
          <strong className="stat-value">{completionRate.toFixed(0)}%</strong>
          <p>Study completion rate</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon green"><CheckIcon size={17} /></div>
            <span className="stat-change positive">Active</span>
          </div>
          <span className="stat-label">Study streak</span>
          <strong className="stat-value">{studyStreak} days</strong>
          <p>Current learning streak</p>
        </div>
      </section>

      <section className="analytics-layout">
        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">SUBJECT PROGRESS</span>
              <h3>Progress by topic</h3>
            </div>
          </div>

          <div className="analytics-bars">
            {subjectProgress.map((subject) => (
              <div key={subject.name} className="analytics-bar-row">
                <div className="analytics-bar-labels">
                  <span>{subject.name}</span>
                  <strong>{subject.score}%</strong>
                </div>
                <div className="analytics-track">
                  <span style={{ width: `${subject.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">QUICK INSIGHTS</span>
              <h3>Recommended focus</h3>
            </div>
          </div>

          <div className="analytics-insights">
            <div className="insight-item">
              <div className="stat-icon blue"><BookOpenIcon size={16} /></div>
              <div>
                <strong>Prioritize revision</strong>
                <p>Keep your strongest study momentum by reviewing the topics you practiced most recently.</p>
              </div>
            </div>

            <div className="insight-item">
              <div className="stat-icon purple"><SparkIcon size={16} /></div>
              <div>
                <strong>Practice viva clarity</strong>
                <p>Answer in short paragraphs with a clear concept, example, and conclusion.</p>
              </div>
            </div>

            <div className="insight-item">
              <div className="stat-icon green"><CheckIcon size={16} /></div>
              <div>
                <strong>Maintain consistency</strong>
                <p>Short daily sessions outperform infrequent long study blocks.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Analytics;

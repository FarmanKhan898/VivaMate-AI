import { useEffect, useState } from "react";
import { getQuizHistory, getSubjects, getTasks } from "../services/studyService";

import {
  BookOpenIcon,
  CheckIcon,
  SparkIcon,
  TrendingIcon,
} from "../components/Icons";

function Analytics() {
  const [history, setHistory] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getQuizHistory(), getSubjects(), getTasks()])
      .then(([savedHistory, savedSubjects, savedTasks]) => {
        if (!active) return;
        setHistory(savedHistory);
        setSubjects(savedSubjects);
        setTasks(savedTasks);
      })
      .catch((error) => active && setLoadError(error.message))
      .finally(() => active && setIsLoading(false));
    return () => { active = false; };
  }, []);

  const averageScore = history.length
    ? Math.round(history.reduce((sum, item) => sum + item.score, 0) / history.length)
    : 0;

  const subjectProgress = subjects.map((subject) => {
    const attempts = history.filter((item) => item.subject === subject.name);
    return {
      name: subject.name,
      score: attempts.length
        ? Math.round(attempts.reduce((sum, item) => sum + item.score, 0) / attempts.length)
        : null,
    };
  });
  const completedTasks = tasks.filter((task) => task.completed).length;
  const completionRate = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const activeDates = new Set(history.map((item) => new Date(item.date).toLocaleDateString("en-CA")));
  let studyStreak = 0;
  const cursor = new Date();
  if (!activeDates.has(cursor.toLocaleDateString("en-CA"))) cursor.setDate(cursor.getDate() - 1);
  while (activeDates.has(cursor.toLocaleDateString("en-CA"))) {
    studyStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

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
            <span className="stat-change neutral">{history.length} sessions</span>
          </div>
          <span className="stat-label">Average score</span>
          <strong className="stat-value">{averageScore}%</strong>
          <p>Across all sessions</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon blue"><SparkIcon size={17} /></div>
            <span className="stat-change neutral">{tasks.length} tasks</span>
          </div>
          <span className="stat-label">Completion</span>
          <strong className="stat-value">{completionRate.toFixed(0)}%</strong>
          <p>Study completion rate</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon green"><CheckIcon size={17} /></div>
            <span className="stat-change neutral">Current</span>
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
            {!isLoading && loadError && <div className="form-error" role="alert">Could not load analytics: {loadError}</div>}
            {!isLoading && subjectProgress.length === 0 && <p>No subjects to analyze yet.</p>}
            {subjectProgress.map((subject) => (
              <div key={subject.name} className="analytics-bar-row">
                <div className="analytics-bar-labels">
                  <span>{subject.name}</span>
                  <strong>{subject.score === null ? "No attempts" : `${subject.score}%`}</strong>
                </div>
                <div className="analytics-track">
                  <span style={{ width: `${subject.score ?? 0}%` }} />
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

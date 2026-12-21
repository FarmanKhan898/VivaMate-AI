import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getQuizHistory, getSubjects, getTasks } from "../services/studyService";

import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  SparkIcon,
  TrendingIcon,
} from "../components/Icons";

function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userName = user?.name || "Student";
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getTasks(), getQuizHistory(), getSubjects()])
      .then(([savedTasks, savedHistory, savedSubjects]) => {
        if (!active) return;
        setTasks(savedTasks);
        setHistory(savedHistory);
        setSubjects(savedSubjects);
      })
      .catch((error) => active && setLoadError(error.message));
    return () => { active = false; };
  }, []);

  const completedTasks = tasks.filter((task) => task.completed).length;
  const averageScore = history.length
    ? Math.round(history.reduce((total, item) => total + item.score, 0) / history.length)
    : 0;
  const progress = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const activityDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const dateKey = date.toLocaleDateString();
    return {
      label: date.toLocaleDateString(undefined, { weekday: "short" }),
      count: history.filter((item) => new Date(item.date).toLocaleDateString() === dateKey).length,
    };
  });
  const maxActivity = Math.max(...activityDays.map((day) => day.count), 1);

  return (
    <div className="dashboard-page">
      <section className="dashboard-welcome-card">
        <div>
          <span className="welcome-label">YOUR LEARNING SPACE</span>
          <h2>
            Keep moving forward,
            <br />
            {userName.split(" ")[0]}.
          </h2>
          <p>
            Small consistent steps lead to meaningful progress.
          </p>

          <button
            className="primary-button"
            onClick={() => navigate("/assistant")}
          >
            Ask VivaMate AI <span><SparkIcon size={15} /></span>
          </button>
        </div>

        <div className="welcome-illustration">
          <div className="illustration-orbit orbit-one" />
          <div className="illustration-orbit orbit-two" />
          <div className="illustration-core"><SparkIcon size={32} /></div>
          <span className="illustration-star star-one"><SparkIcon size={16} /></span>
          <span className="illustration-star star-two"><CheckIcon size={14} /></span>
          <span className="illustration-star star-three"><TrendingIcon size={12} /></span>
        </div>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon purple"><TrendingIcon size={17} /></div>
            <span className="stat-change neutral">All time</span>
          </div>
          <span className="stat-label">Practice Sessions</span>
          <strong className="stat-value">{history.length}</strong>
          <p>Saved quiz and viva attempts</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon blue"><CheckIcon size={17} /></div>
            <span className="stat-change neutral">All time</span>
          </div>
          <span className="stat-label">Completed Tasks</span>
          <strong className="stat-value">{completedTasks}</strong>
          <p>Across all courses</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon orange"><BookOpenIcon size={17} /></div>
            <span className="stat-change neutral">Active</span>
          </div>
          <span className="stat-label">Active Subjects</span>
          <strong className="stat-value">{subjects.length}</strong>
          <p>Currently enrolled</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div className="stat-icon green"><SparkIcon size={17} /></div>
            <span className="stat-change neutral">{history.length ? `${history.length} attempts` : "No attempts"}</span>
          </div>
          <span className="stat-label">Average Score</span>
          <strong className="stat-value">{averageScore}%</strong>
          <p>Mock viva progress</p>
        </div>
      </section>

      <section className="dashboard-main-grid">
        <div className="dashboard-panel progress-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">PERFORMANCE</span>
              <h3>Weekly Activity</h3>
            </div>

            <span className="dashboard-period-label">Last 7 days</span>
          </div>

          <div className="chart-summary">
            <div>
              <strong>{progress}%</strong>
              <span>Overall progress</span>
            </div>

            <div className="chart-legend">
              <span><i className="legend-dot purple-dot" />Practice sessions</span>
            </div>
          </div>

          <div className="activity-chart">
            <div className="chart-y-axis">
              <span>{maxActivity}</span>
              <span>{Math.ceil(maxActivity * 0.75)}</span>
              <span>{Math.ceil(maxActivity * 0.5)}</span>
              <span>{Math.ceil(maxActivity * 0.25)}</span>
              <span>0</span>
            </div>

            <div className="chart-area">
              <div className="chart-grid-line line-one" />
              <div className="chart-grid-line line-two" />
              <div className="chart-grid-line line-three" />
              <div className="chart-grid-line line-four" />
              <div className="chart-grid-line line-five" />

              <div className="chart-bars">
                {activityDays.map((day, index) => (
                  <div className="bar-column" key={`${day.label}-${index}`}>
                    <div className="bar-value" title={`${day.count} sessions`} style={{ height: `${day.count ? Math.max(8, day.count / maxActivity * 100) : 2}%` }} />
                    <span>{day.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-panel goal-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">YOUR GOAL</span>
              <h3>Study Progress</h3>
            </div>
            <span className="panel-menu">•••</span>
          </div>

          <div className="circular-progress">
            <div className="circular-progress-inner">
              <strong>{progress}%</strong>
              <span>Completed</span>
            </div>
          </div>

          <div className="goal-details">
            <div>
              <span className="goal-detail-dot purple-dot" />
              <span>Completed tasks</span>
              <strong>{completedTasks}</strong>
            </div>
            <div>
              <span className="goal-detail-dot blue-dot" />
              <span>History sessions</span>
              <strong>{history.length}</strong>
            </div>
          </div>

          <button
            className="outline-full-button"
            onClick={() => navigate("/courses")}
          >
            View Course Progress
          </button>
        </div>
      </section>

      <section className="dashboard-bottom-grid">
        <div className="dashboard-panel tasks-preview-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">STAY ORGANIZED</span>
              <h3>To-Do & Reminders</h3>
            </div>

            <button
              className="text-button"
              onClick={() => navigate("/tasks")}
            >
              View all <ArrowRightIcon size={14} />
            </button>
          </div>

          <div className="dashboard-task-list">
            {loadError && <div className="form-error" role="alert">Could not load dashboard data: {loadError}</div>}
            {tasks.slice(0, 3).map((task) => (
              <div className="dashboard-task-item" key={task.id}>
                <div
                  className={`task-status-icon ${
                    task.completed ? "completed" : ""
                  }`}
                >
                  {task.completed ? <CheckIcon size={14} /> : <TrendingIcon size={14} />}
                </div>

                <div className="dashboard-task-content">
                  <strong>{task.title}</strong>
                  <span>
                    {task.course} • Due {task.due}
                  </span>
                </div>

                <span
                  className={`priority-badge ${task.priority.toLowerCase()}`}
                >
                  {task.priority}
                </span>
              </div>
            ))}
            {!loadError && tasks.length === 0 && <p>No tasks yet. Add one to get started.</p>}
          </div>
        </div>

        <div className="dashboard-panel courses-preview-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">CONTINUE LEARNING</span>
              <h3>Recent Subjects</h3>
            </div>

            <button
              className="text-button"
              onClick={() => navigate("/courses")}
            >
              View all <ArrowRightIcon size={14} />
            </button>
          </div>

          <div className="recent-course-list">
            {subjects.slice(0, 3).map((subject, index) => (
              <div className="recent-course-item" key={subject.id || index}>
                <div className={`course-color-icon ${index % 3 === 0 ? 'purple-bg' : index % 3 === 1 ? 'blue-bg' : 'orange-bg'}`}>
                  {subject.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="recent-course-info">
                  <strong>{subject.name}</strong>
                  <span>{subject.description || "No description"}</span>
                </div>
                <strong className="course-percent">{history.some((item) => item.subject === subject.name) ? "Practiced" : "New"}</strong>
              </div>
            ))}
            {subjects.length === 0 && <p>No subjects yet. Add one to start.</p>}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;

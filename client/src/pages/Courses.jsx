import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

const colorMap = ["purple", "blue", "orange", "green", "pink", "indigo"];

function Courses() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [isLoadingSubjects, setIsLoadingSubjects] = useState(true);
  const [subjectsError, setSubjectsError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [deletingSubjectId, setDeletingSubjectId] = useState(null);
  const [subjectForm, setSubjectForm] = useState({
    name: "",
    description: "",
    level: "Easy",
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { subjects: saved } = await api.getSubjects();
        if (!active) return;
        if (saved.length) {
          setSubjects(saved.map((subject) => ({ ...subject, level: subject.level === "Hard" || subject.level === "Advanced" ? "Hard" : "Easy" })));
          const userKey = localStorage.getItem("vivaMateUserId") || localStorage.getItem("vivaMateUserEmail") || "current-user";
          localStorage.setItem(`vivaMateSubjectsMigrated:${userKey}`, "true");
        } else {
          const userKey = localStorage.getItem("vivaMateUserId") || localStorage.getItem("vivaMateUserEmail") || "current-user";
          const migrationKey = `vivaMateSubjectsMigrated:${userKey}`;
          const legacyValue = localStorage.getItem("vivaMateSubjects");
          let legacy = [];
          if (legacyValue && localStorage.getItem(migrationKey) !== "true") {
            try {
              const parsed = JSON.parse(legacyValue);
              legacy = Array.isArray(parsed) ? parsed : [];
            } catch { legacy = []; }
          }
          const migrated = [];
          for (const item of legacy) {
            const normalizedItem = { ...item, level: item.level === "Hard" || item.level === "Advanced" ? "Hard" : "Easy" };
            try { migrated.push((await api.createSubject(normalizedItem)).subject); } catch { /* Skip duplicates. */ }
          }
          if (active) {
            setSubjects(migrated.map((subject) => ({ ...subject, level: subject.level === "Hard" ? "Hard" : "Easy" })));
            localStorage.setItem(migrationKey, "true");
          }
        }
      } catch (error) { if (active) setSubjectsError(error.message); }
      finally { if (active) setIsLoadingSubjects(false); }
    })();
    return () => { active = false; };
  }, []);

  const filteredSubjects = useMemo(() => {
    return subjects.filter((subject) => {
      const matchesSearch =
        subject.name.toLowerCase().includes(search.toLowerCase()) ||
        (subject.description || "").toLowerCase().includes(search.toLowerCase());

      const matchesFilter = filter === "All" || subject.level === filter;

      return matchesSearch && matchesFilter;
    });
  }, [subjects, search, filter]);

  const handleSubjectChange = (event) => {
    const { name, value } = event.target;
    setSubjectForm((previous) => ({ ...previous, [name]: value }));
  };

  const resetSubjectForm = () => {
    setSubjectForm({ name: "", description: "", level: "Easy" });
    setShowForm(false);
  };

  const saveSubject = async (event) => {
    event.preventDefault();

    if (!subjectForm.name.trim()) {
      window.alert("Please enter a course name.");
      return;
    }

    const payload = { name: subjectForm.name.trim(), description: subjectForm.description.trim(), level: subjectForm.level };
    try {
      const result = await api.createSubject(payload);
      const subject = result.subject;
      setSubjects((previous) => [{ ...subject, level: subject.level === "Hard" ? "Hard" : "Easy" }, ...previous]);
      resetSubjectForm();
    } catch (error) { window.alert(error.message); }
  };

  const deleteSubject = async (subject) => {
    if (deletingSubjectId) return;
    const shouldDelete = window.confirm(`Permanently remove “${subject.name}” from My Courses? This cannot be undone.`);

    if (!shouldDelete) return;

    setDeletingSubjectId(subject.id);
    try {
      await api.deleteSubject(subject.id);
      setSubjects((previous) => previous.filter((item) => item.id !== subject.id));
    } catch (error) {
      window.alert(error.message || "Could not remove this subject.");
    } finally {
      setDeletingSubjectId(null);
    }
  };

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">YOUR LEARNING LIBRARY</span>
          <h2>Manage your courses</h2>
          <p>Add and organize your courses. You can remove a course whenever you need.</p>
        </div>

        <button className="primary-button" onClick={() => setShowForm(true)}>
          <span>+</span>
          Add Course
        </button>
      </section>

      {isLoadingSubjects && <p role="status">Loading your courses…</p>}
      {subjectsError && <p role="alert">Could not load your courses: {subjectsError}</p>}

      <section className="course-toolbar">
        <div className="page-search-box">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search courses..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="filter-tabs">
          {["All", "Easy", "Hard"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <section className="courses-grid">
        {filteredSubjects.map((subject, index) => (
          <article className="course-card" key={subject.id}>
            <div className={`course-card-cover ${colorMap[index % colorMap.length]}`}>
              <div className="course-card-cover-top">
                <span className="course-code">{subject.level.slice(0, 1).toUpperCase()}</span>
              </div>

              <div className="large-course-icon">{subject.name.slice(0, 2).toUpperCase()}</div>
              <div className="course-cover-pattern" />
            </div>

            <div className="course-card-body">
              <span className="course-status">{subject.level}</span>
              <h3>{subject.name}</h3>
              <p>{subject.description}</p>

              <div className="subject-actions">
                <button
                  type="button"
                  className="course-continue-button"
                  onClick={() => navigate("/quizzes", { state: { course: subject } })}
                >
                  Start Quiz
                  <span>→</span>
                </button>
                <button
                  type="button"
                  className="delete-task-button"
                  onClick={() => deleteSubject(subject)}
                  disabled={deletingSubjectId === subject.id}
                  title={deletingSubjectId === subject.id ? "Removing subject…" : "Permanently remove subject"}
                  aria-label={`Permanently remove ${subject.name}`}
                >
                  ×
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {filteredSubjects.length === 0 && (
        <div className="empty-state">
          <div>⌕</div>
          <h3>No subjects found</h3>
          <p>Add a course to start building your learning library.</p>
        </div>
      )}

      {showForm && (
        <div className="modal-backdrop" onClick={resetSubjectForm}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="page-eyebrow">COURSE SETUP</span>
                <h3>Add Course</h3>
              </div>

              <button className="modal-close" onClick={resetSubjectForm}>×</button>
            </div>

            <form className="modal-form" onSubmit={saveSubject}>
              <label>
                Course name
                <input
                  type="text"
                  name="name"
                  value={subjectForm.name}
                  onChange={handleSubjectChange}
                  placeholder="e.g. Database Systems"
                />
              </label>

              <label>
                Description
                <input
                  type="text"
                  name="description"
                  value={subjectForm.description}
                  onChange={handleSubjectChange}
                  placeholder="Short overview of the topic"
                />
              </label>

              <label>
                Level
                <select name="level" value={subjectForm.level} onChange={handleSubjectChange}>
                  <option>Easy</option>
                  <option>Hard</option>
                </select>
              </label>

              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={resetSubjectForm}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Add Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Courses;

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowRightIcon,
  PencilIcon,
  SearchIcon,
} from "../components/Icons";
import { apiRequest } from "../services/api";

const colorMap = ["purple", "blue", "orange", "green", "pink", "indigo"];

function Courses() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [subjectForm, setSubjectForm] = useState({
    name: "",
    description: "",
    level: "Beginner",
  });

  useEffect(() => {
    let active = true;
    apiRequest("/subjects")
      .then(({ subjects: savedSubjects = [] }) => {
        if (!active) return;
        setSubjects(savedSubjects);
        setSelectedSubjectId(savedSubjects[0]?.id ?? null);
      })
      .catch((error) => active && setLoadError(error.message))
      .finally(() => active && setIsLoading(false));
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

  const selectedSubject = useMemo(
    () => subjects.find((subject) => subject.id === selectedSubjectId) || subjects[0] || null,
    [subjects, selectedSubjectId]
  );

  const handleSubjectChange = (event) => {
    const { name, value } = event.target;
    setSubjectForm((previous) => ({ ...previous, [name]: value }));
  };

  const resetSubjectForm = () => {
    setSubjectForm({ name: "", description: "", level: "Beginner" });
    setEditingId(null);
    setShowForm(false);
  };

  const saveSubject = async (event) => {
    event.preventDefault();

    if (!subjectForm.name.trim()) {
      window.alert("Please enter a subject name.");
      return;
    }

    const payload = {
      name: subjectForm.name.trim(),
      description: subjectForm.description.trim(),
      level: subjectForm.level,
    };
    try {
      const result = editingId
        ? await apiRequest(`/subjects/${editingId}`, { method: "PATCH", body: payload })
        : await apiRequest("/subjects", { method: "POST", body: payload });
      const savedSubject = result.subject;
      setSubjects((previous) => editingId
        ? previous.map((subject) => subject.id === editingId ? savedSubject : subject)
        : [savedSubject, ...previous]);
      setSelectedSubjectId(savedSubject.id);
      resetSubjectForm();
    } catch (error) {
      window.alert(error.message);
    }
  };

  const deleteSubject = async (id) => {
    const shouldDelete = window.confirm("Delete this subject? Tasks, quiz sets, and flashcard decks are managed separately and will remain.");

    if (!shouldDelete) return;

    try {
      await apiRequest(`/subjects/${id}`, { method: "DELETE" });
      setSubjects((previous) => previous.filter((subject) => subject.id !== id));
      if (selectedSubjectId === id) setSelectedSubjectId(null);
    } catch (error) {
      window.alert(error.message);
    }
  };

  const openEditForm = (subject) => {
    setEditingId(subject.id);
    setSubjectForm({
      name: subject.name,
      description: subject.description,
      level: subject.level,
    });
    setShowForm(true);
  };

  return (
    <div className="inner-page">
      <section className="page-intro-row">
        <div>
          <span className="page-eyebrow">YOUR LEARNING LIBRARY</span>
          <h2>Manage your subjects</h2>
          <p>Create topics, prepare viva prompts, and generate study material.</p>
        </div>

        <button className="primary-button" onClick={() => setShowForm(true)}>
          <span>+</span>
          Add Subject
        </button>
      </section>

      <section className="viva-generator-panel"><div className="generator-heading"><div><span className="page-eyebrow">PRACTICE</span><h3>Build and manage quizzes in one place</h3><p>Generated sets are saved to your account in Quiz Center.</p></div><button type="button" className="primary-button" onClick={() => navigate("/quizzes")}>Open Quiz Center</button></div></section>

      <section className="course-toolbar">
        <div className="page-search-box">
          <span><SearchIcon size={15} /></span>
          <input
            type="text"
            placeholder="Search subjects..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="filter-tabs">
          {["All", "Beginner", "Intermediate", "Advanced"].map((item) => (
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

      {selectedSubject && (
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <span className="panel-eyebrow">ACTIVE SUBJECT</span>
              <h3>{selectedSubject.name}</h3>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Difficulty</span>
              <strong className="stat-value">{selectedSubject.level}</strong>
              <p>Preparation level</p>
            </div>

            <div className="stat-card">
              <span className="stat-label">Focus</span>
              <strong className="stat-value">{selectedSubject.name}</strong>
              <p>Current study area</p>
            </div>

            <div className="stat-card">
              <span className="stat-label">Description</span>
              <strong className="stat-value">{selectedSubject.description}</strong>
              <p>Subject overview</p>
            </div>
          </div>
        </section>
      )}

      <section className="courses-grid">
        {filteredSubjects.map((subject, index) => (
          <article className="course-card" key={subject.id}>
            <div className={`course-card-cover ${colorMap[index % colorMap.length]}`}>
              <div className="course-card-cover-top">
                <span className="course-code">{subject.level.slice(0, 2).toUpperCase()}</span>
                <button
                  className="course-more-button"
                  onClick={() => openEditForm(subject)}
                  title="Edit subject"
                >
                  <PencilIcon size={12} />
                </button>
              </div>

              <div className="large-course-icon">{subject.name.slice(0, 2).toUpperCase()}</div>
              <div className="course-cover-pattern" />
            </div>

            <div className="course-card-body">
              <span className="course-status">{subject.level}</span>
              <h3>{subject.name}</h3>
              <p>{subject.description}</p>

              <div className="course-progress-header">
                <span>Practice material</span>
                <strong>Groq</strong>
              </div>

              <div className="subject-actions">
                <button
                  className="course-continue-button"
                  onClick={() => navigate(`/quizzes?subject=${encodeURIComponent(subject.name)}&topic=${encodeURIComponent(subject.name)}`)}
                >
                  Generate Questions
                  <span><ArrowRightIcon size={14} /></span>
                </button>

                <button
                  type="button"
                  className="delete-task-button"
                  onClick={() => deleteSubject(subject.id)}
                  title="Delete subject"
                >
                  ×
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {isLoading && <div className="empty-state"><p>Loading your subjects…</p></div>}
      {loadError && <div className="form-error" role="alert">Could not load subjects: {loadError}</div>}
      {!isLoading && filteredSubjects.length === 0 && !loadError && (
        <div className="empty-state">
          <div><SearchIcon size={18} /></div>
          <h3>No subjects found</h3>
          <p>Create a new subject and generate viva content.</p>
        </div>
      )}

      {showForm && (
        <div className="modal-backdrop" onClick={resetSubjectForm}>
          <div className="modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="page-eyebrow">SUBJECT SETUP</span>
                <h3>{editingId ? "Edit Subject" : "Create Subject"}</h3>
              </div>

              <button className="modal-close" onClick={resetSubjectForm}>×</button>
            </div>

            <form className="modal-form" onSubmit={saveSubject}>
              <label>
                Subject name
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
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </label>

              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={resetSubjectForm}>
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  {editingId ? "Save Changes" : "Create Subject"}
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

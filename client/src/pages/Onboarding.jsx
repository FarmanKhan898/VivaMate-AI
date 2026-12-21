import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { ArrowRightIcon, CheckIcon, LogoMark } from "../components/Icons";
import { useAuth } from "../hooks/useAuth";
import { apiRequest } from "../services/api";
import { getSubjects, createSubject } from "../services/studyService";

const steps = [
  {
    title: "Welcome to VivaMate AI",
    description: "Set up your academic workspace and start learning with clarity.",
  },
  {
    title: "Your academic profile",
    description: "Choose your university, program, and semester to personalize your study journey.",
  },
  {
    title: "Your subjects",
    description: "Select the courses you are currently preparing for and reviewing.",
  },
  {
    title: "Study goals",
    description: "Pick the study habits and goals that matter most to your semester.",
  },
  {
    title: "All set",
    description: "Your VivaMate workspace is ready. Let’s begin your preparation flow.",
  },
];

const subjectOptions = [
  "Database Systems",
  "Operating Systems",
  "Software Engineering",
  "Machine Learning",
  "Algorithms",
  "Networking",
];

function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stepIndex, setStepIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [form, setForm] = useState({
    university: "",
    program: "",
    semester: "6th Semester",
    goals: "Viva preparation",
    subjects: [],
    language: "English",
  });

  const currentStep = steps[stepIndex];
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const toggleSubject = (subject) => {
    setForm((current) => {
      const selected = current.subjects.includes(subject)
        ? current.subjects.filter((item) => item !== subject)
        : [...current.subjects, subject];

      return { ...current, subjects: selected };
    });
  };

  const nextStep = async () => {
    if (stepIndex < steps.length - 1) {
      setStepIndex((value) => value + 1);
      return;
    }
    setIsSaving(true);
    setSaveError("");
    try {
      await apiRequest("/profile", {
        method: "PATCH",
        body: { name: user?.name || "Student", email: user?.email || "", university: form.university, program: form.program, semester: form.semester },
      });
      const existingSubjects = await getSubjects();
      for (const subject of form.subjects) {
        if (!existingSubjects.some((item) => item.name.toLowerCase() === subject.toLowerCase())) {
          await createSubject({ name: subject, level: "Beginner" });
        }
      }
      const preferencesKey = `vivaMatePreferences:${user?.id || "guest"}`;
      localStorage.setItem(preferencesKey, JSON.stringify({ language: form.language, studyFocus: form.goals }));
      localStorage.setItem(`vivaMateOnboardingComplete:${user?.id || "guest"}`, "true");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setSaveError(error.message || "Your setup could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const skip = () => {
    localStorage.setItem(`vivaMateOnboardingComplete:${user?.id || "guest"}`, "skipped");
    navigate("/dashboard", { replace: true });
  };

  return (
    <div className="auth-page onboarding-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <div className="onboarding-shell">
        <div className="onboarding-header">
          <div className="brand-link">
            <div className="brand-symbol"><LogoMark size={20} /></div>
            <div className="brand-details">
              <strong>Viva<span>Mate</span></strong>
              <small>AI Learning Companion</small>
            </div>
          </div>

          <button type="button" className="text-button" onClick={skip}>Skip</button>
        </div>

        <div className="onboarding-card">
          <div className="onboarding-progress">
            <div className="onboarding-progress-bar" style={{ width: `${progress}%` }} />
          </div>

          <div className="onboarding-step-meta">
            <span className="auth-eyebrow">STEP {stepIndex + 1} OF {steps.length}</span>
            <h1>{currentStep.title}</h1>
            <p>{currentStep.description}</p>
          </div>

          {saveError && <div className="form-error" role="alert">{saveError}</div>}

          {stepIndex === 0 && (
            <div className="onboarding-hero">
              <div className="onboarding-hero-badge">Academic workspace ready</div>
              <p>Build a focused study system for documents, quizzes, viva prep, flashcards, and performance tracking.</p>
            </div>
          )}

          {stepIndex === 1 && (
            <div className="onboarding-grid two-col">
              <label>
                University
                <input value={form.university} onChange={(event) => setForm({ ...form, university: event.target.value })} placeholder="Enter your university" />
              </label>
              <label>
                Program
                <input value={form.program} onChange={(event) => setForm({ ...form, program: event.target.value })} placeholder="e.g. Computer Science" />
              </label>
              <label>
                Semester
                <select value={form.semester} onChange={(event) => setForm({ ...form, semester: event.target.value })}>
                  <option>1st Semester</option>
                  <option>2nd Semester</option>
                  <option>3rd Semester</option>
                  <option>4th Semester</option>
                  <option>5th Semester</option>
                  <option>6th Semester</option>
                  <option>7th Semester</option>
                  <option>8th Semester</option>
                </select>
              </label>
              <label>
                Preferred language
                <select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value })}>
                  <option>English</option>
                  <option>Urdu</option>
                  <option>Hindi</option>
                </select>
              </label>
            </div>
          )}

          {stepIndex === 2 && (
            <div className="subject-chip-grid">
              {subjectOptions.map((subject) => (
                <button
                  type="button"
                  key={subject}
                  className={`subject-chip ${form.subjects.includes(subject) ? "selected" : ""}`}
                  onClick={() => toggleSubject(subject)}
                >
                  {form.subjects.includes(subject) && <CheckIcon size={12} />}
                  {subject}
                </button>
              ))}
            </div>
          )}

          {stepIndex === 3 && (
            <div className="onboarding-grid single-col">
              <label>
                Study goal
                <select value={form.goals} onChange={(event) => setForm({ ...form, goals: event.target.value })}>
                  <option>Viva preparation</option>
                  <option>Interview prep</option>
                  <option>Quiz mastery</option>
                  <option>Project defense</option>
                  <option>Exam revision</option>
                </select>
              </label>
            </div>
          )}

          {stepIndex === 4 && (
            <div className="onboarding-hero success-state">
              <div className="success-mark"><CheckIcon size={18} /></div>
              <p>Your VivaMate workspace is ready. You can now upload documents, generate practice material, and begin your study flow.</p>
            </div>
          )}

          <div className="onboarding-actions">
            <button type="button" className="secondary-button" onClick={() => setStepIndex((value) => Math.max(value - 1, 0))} disabled={stepIndex === 0}>
              Back
            </button>
            <button type="button" className="primary-button" onClick={nextStep} disabled={isSaving}>
              {isSaving ? "Saving setup…" : stepIndex === steps.length - 1 ? "Go to Dashboard" : "Continue"}
              <span><ArrowRightIcon size={14} /></span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Onboarding;
